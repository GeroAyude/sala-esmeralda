import { ico } from "../core/icons.js";
import { sfx } from "../core/audio.js";
import { hashSeed, mulberry32 } from "../core/rng.js";
import {
  getExtraState,
  getState,
  markLevelDone,
  setBestScore,
  setExtraState,
} from "../core/storage.js";
import { launchConfetti, renderLevelStrip, showToast, showVictory } from "../core/hub.js";

const ENVIRONMENTS = [
  { name: "Living de Madera", floor: "#EFE2CF", stripe: "#E4D3B9", line: "#D4BEA0", obs: ["📚", "🧸", "🪴", "🛋️"] },
  { name: "Cocina Soleada", floor: "#F6ECE0", stripe: "#EAE0D0", line: "#D8CCBA", obs: ["☕", "🥣", "🍎", "🧈"] },
  { name: "Patio Verde", floor: "#DCEBD3", stripe: "#CEE0C3", line: "#BDD2B0", obs: ["🪨", "🪴", "🌷", "🪣"] },
  { name: "Escritorio Gigante", floor: "#EAE6DF", stripe: "#DDD8CE", line: "#CEC8BC", obs: ["✏️", "📎", "📓", "🎧"] },
  { name: "Dormitorio Pastel", floor: "#F3E6EB", stripe: "#E6D5DC", line: "#D6C0CA", obs: ["🧶", "🧴", "🕶️", "🎁"] },
];

const W = 340;
const H = 390;
const PX_PER_M = 14;
const SLING_Y = H - 84;

function upgradeCost(lv) {
  return Math.round(14 * Math.pow(1.42, lv - 1));
}

export function getLevel(idx) {
  const env = ENVIRONMENTS[idx % ENVIRONMENTS.length];
  const targetMeters = 90 + Math.round(440 * (1 - Math.exp(-idx / 16))) + (idx % 5) * 14;
  return {
    name: `${env.name}`,
    env,
    targetMeters,
  };
}

export function generateRowEntities(lvlIdx, bucketIdx) {
  const rng = mulberry32(hashSeed("tinyride_row", lvlIdx, bucketIdx));
  const env = ENVIRONMENTS[lvlIdx % ENVIRONMENTS.length];
  const distM = 16 + bucketIdx * 13.5;
  const items = [];

  // Dificultad moderada y pista limpia: menos objetos en pantalla y boosts escasos
  const dense = Math.min(0.64, 0.36 + lvlIdx * 0.018 + Math.min(0.14, distM / 2200));
  const laneCenters = [54, 114, 170, 226, 286];

  // Elegir una columna garantizada libre (o con rupia roja / rampa / boost ocasional)
  const safeLane = Math.floor(rng() * laneCenters.length);

  laneCenters.forEach((cx, lane) => {
    if (lane === safeLane) {
      const r = rng();
      if (r < 0.09) {
        items.push({ type: "boost", x: cx, distM, w: 38, hit: false });
      } else if (r < 0.25) {
        items.push({ type: "ramp", x: cx, distM, w: 40, hit: false });
        items.push({ type: "coin", x: cx, distM: distM + 4.4, w: 22, taken: false, air: true });
      } else if (r < 0.62) {
        items.push({ type: "coin", x: cx, distM, w: 22, taken: false });
      }
      return;
    }

    const roll = rng();
    if (roll < dense * 0.38) {
      items.push({
        type: "obs",
        x: cx + (rng() - 0.5) * 10,
        distM: distM + (rng() - 0.5) * 2.2,
        w: 36,
        emoji: env.obs[Math.floor(rng() * env.obs.length)],
        cooldown: 0,
      });
    } else if (roll < dense * 0.38 + 0.16) {
      items.push({
        type: "coin",
        x: cx,
        distM: distM + (rng() - 0.5) * 2,
        w: 22,
        taken: false,
      });
    } else if (roll < dense * 0.38 + 0.175) {
      items.push({ type: "boost", x: cx, distM, w: 38, hit: false });
    }
  });

  return { nextDistM: distM, items };
}

export function mountTinyRide(ctx) {
  let lvlIdx = Math.max(0, ctx.initialLevel || 0);
  let activeLvl = getLevel(lvlIdx);

  const defaultSave = { coins: 0, slingLv: 1, aeroLv: 1, steerLv: 1 };
  let prog = getExtraState("tinyride", defaultSave);

  let phase = "aim"; // "aim" | "drive" | "done"
  let car = null;
  let entities = [];
  let maxRowBucket = -1;
  let particles = [];
  let runCoins = 0;
  let crossedGoal = false;
  let shake = 0;
  let pull = { active: false, pointerId: null, dx: 0, dy: 0 };
  let steerInput = { active: false, pointerId: null, anchorTouchX: W / 2, anchorCarX: W / 2, targetX: W / 2, velX: 0, lastTouchX: W / 2 };

  let canvas = null;
  let c2d = null;
  let hudEl = null;
  let upgEl = null;
  let rafId = 0;
  let lastTs = 0;

  function persistProg() {
    setExtraState("tinyride", prog);
  }

  function ensureEntitiesUpTo(limitDistM) {
    while ((16 + (maxRowBucket + 1) * 13.5) <= limitDistM) {
      maxRowBucket++;
      const row = generateRowEntities(lvlIdx, maxRowBucket);
      entities.push(...row.items);
    }
    // Limpiar objetos ya superados atrás de cámara
    const minKeep = Math.max(0, (car?.distM || 0) - 18);
    if (entities.length > 90) {
      entities = entities.filter((e) => e.distM >= minKeep);
    }
  }

  function resetRun() {
    activeLvl = getLevel(lvlIdx);
    phase = "aim";
    car = {
      x: W / 2,
      vx: 0,
      distM: 0,
      v: 0, // m/s
      airZ: 0,
      airVz: 0,
      tilt: 0,
      turboTimer: 0,
      steered: false,
    };
    entities = [];
    maxRowBucket = -1;
    particles = [];
    runCoins = 0;
    crossedGoal = false;
    shake = 0;
    pull = { active: false, pointerId: null, dx: 0, dy: 0 };
    steerInput = { active: false, pointerId: null, anchorTouchX: W / 2, anchorCarX: W / 2, targetX: W / 2, velX: 0, lastTouchX: W / 2 };
    ensureEntitiesUpTo(80);
    ctx.setMeta(`Etapa ${lvlIdx + 1}: ${activeLvl.name} (${activeLvl.targetMeters}m)`);
    updateHud();
    updateUpgradesUi();
  }

  function initLevel(idx) {
    lvlIdx = Math.max(0, idx);
    resetRun();
  }

  function spawnParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 110;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        life: 0.45 + Math.random() * 0.25,
        color,
        r: 3 + Math.random() * 3.5,
      });
    }
  }

  function updateHud() {
    if (!hudEl || !car) return;
    const bestDist = Math.round(getState().best.tinyride || 0);
    const dist = Math.round(car.distM);
    const spd = Math.round(car.v * 3.6);
    hudEl.innerHTML = `
      <span>${ico("flag")} ${dist}m / ${activeLvl.targetMeters}m</span>
      <span>${ico("bolt")} ${spd} km/h</span>
      <span>${ico("redRupee")} ${prog.coins}${runCoins > 0 ? ` (+${runCoins})` : ""}</span>
      <span>${ico("trophy")} ${bestDist}m</span>
    `;
  }

  function buyUpgrade(key) {
    const cost = upgradeCost(prog[key]);
    if (prog.coins < cost) {
      sfx.error();
      showToast(`Faltan ${cost - prog.coins} rupias rojas`);
      return;
    }
    prog.coins -= cost;
    prog[key]++;
    persistProg();
    sfx.clear(1);
    updateHud();
    updateUpgradesUi();
  }

  function updateUpgradesUi() {
    if (!upgEl) return;
    const defs = [
      { key: "slingLv", icon: ico("target"), name: "Resortera", stat: `+Fuerza Nv.${prog.slingLv}` },
      { key: "aeroLv", icon: ico("bolt"), name: "Motor", stat: `+Alcance Nv.${prog.aeroLv}` },
      { key: "steerLv", icon: ico("ring"), name: "Giro/Imán", stat: `+Control Nv.${prog.steerLv}` },
    ];
    upgEl.innerHTML = "";
    defs.forEach((d) => {
      const cost = upgradeCost(prog[d.key]);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tr-upg-btn";
      btn.disabled = prog.coins < cost || phase === "drive";
      btn.innerHTML = `<span>${d.icon} <strong>${d.name}</strong></span><small>${d.stat}</small><span class="cost">${ico("redRupee")} ${cost}</span>`;
      btn.addEventListener("click", () => buyUpgrade(d.key));
      upgEl.appendChild(btn);
    });
  }

  function finishRun() {
    if (phase === "done") return;
    phase = "done";
    const finalDist = Math.round(car.distM);
    const distBonus = Math.floor(finalDist / 9);
    const earned = runCoins + distBonus + (crossedGoal ? 12 : 0);
    prog.coins += earned;
    persistProg();
    setBestScore("tinyride", finalDist);
    updateHud();
    updateUpgradesUi();

    if (crossedGoal) {
      showVictory({
        emoji: "🏎️",
        title: `¡Etapa ${lvlIdx + 1} superada!`,
        msg: `Recorriste ${finalDist}m en ${activeLvl.name} y ganaste +${earned} rupias para mejorar tu autito.`,
        nextLabel: "Siguiente pista →",
        onNext: () => initLevel(lvlIdx + 1),
        onHub: ctx.onExit,
      });
    } else {
      showToast(`Llegaste a ${finalDist}m · +${earned} rupias ¡Mejorá o tirá de nuevo!`);
    }
  }

  function launchCar() {
    const pullMag = Math.hypot(pull.dx, pull.dy);
    if (pullMag < 16 || pull.dy < 8) {
      pull = { active: false, dx: 0, dy: 0 };
      showToast("Tirá hacia abajo la resortera y soltá 🏎️");
      return;
    }
    const powerFrac = Math.min(1, pullMag / 76);
    const baseLaunch = 24 + (prog.slingLv - 1) * 4.5;
    car.v = baseLaunch * (0.45 + 0.55 * powerFrac);
    car.vx = (-pull.dx / Math.max(1, pullMag)) * (70 + prog.steerLv * 12);
    car.turboTimer = 0.55;
    pull = { active: false, pointerId: null, dx: 0, dy: 0 };
    steerInput = { active: false, pointerId: null, anchorTouchX: car.x, anchorCarX: car.x, targetX: car.x, velX: 0, lastTouchX: car.x };
    phase = "drive";
    sfx.clear(1);
    spawnParticles(car.x, SLING_Y, "#E07A35", 14);
    updateUpgradesUi();
  }

  function stepPhysics(dt) {
    if (shake > 0) shake = Math.max(0, shake - dt * 24);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    if (phase !== "drive") return;

    if (car.turboTimer > 0) {
      car.turboTimer = Math.max(0, car.turboTimer - dt);
      if (Math.random() < 0.6) {
        particles.push({
          x: car.x + (Math.random() - 0.5) * 10,
          y: SLING_Y + 18,
          vx: (Math.random() - 0.5) * 30,
          vy: 75 + Math.random() * 55,
          life: 0.25,
          color: "#4D9BE6",
          r: 3.5,
        });
      }
    }

    // Control lateral fluido, proporcional a la velocidad + asistencia predictiva justa
    const speedScale = 1 + Math.max(0, car.v - 18) * 0.036;
    const steerMax = (240 + (prog.steerLv - 1) * 24) * speedScale;

    // Asistencia predictiva mirando adelante según velocidad actual
    let assistBias = 0;
    const lookAheadM = Math.max(4.5, Math.min(13, car.v * 0.34));
    const userDir = steerInput.active
      ? Math.sign(steerInput.velX) || Math.sign(steerInput.targetX - car.x)
      : Math.sign(car.vx);

    for (const ent of entities) {
      const aheadM = ent.distM - car.distM;
      if (aheadM < 0.4 || aheadM > lookAheadM) continue;
      const dx = ent.x - car.x;
      const urgency = 1 - aheadM / lookAheadM; // 0 lejos .. 1 muy cerca

      if (ent.type === "obs" && car.airZ < 0.35 && ent.cooldown <= 0) {
        // Si el jugador está por rozar el borde de un obstáculo, ayudar suavemente a esquivar hacia el lado más libre
        const absDx = Math.abs(dx);
        if (absDx >= 10 && absDx < 30) {
          let dodgeDir = dx > 0 ? -1 : 1;
          if (userDir !== 0 && Math.sign(userDir) !== Math.sign(dx)) {
            dodgeDir = userDir;
          }
          // Evitar empujar contra los bordes de la pista
          if (car.x < 52 && dodgeDir < 0) dodgeDir = 1;
          if (car.x > W - 52 && dodgeDir > 0) dodgeDir = -1;
          assistBias += dodgeDir * (95 + urgency * 125) * urgency;
        }
      } else if ((ent.type === "boost" || ent.type === "ramp") && !ent.hit && car.airZ < 0.25) {
        // Si se acerca a una rampa/boost y no está esquivándola activamente, centrar suavemente
        const absDx = Math.abs(dx);
        if (absDx > 4 && absDx < 36 && (userDir === 0 || Math.sign(userDir) === Math.sign(dx))) {
          assistBias += Math.sign(dx) * (68 * urgency);
        }
      }
    }

    if (steerInput.active) {
      // Seguimiento suave y predecible del targetX relativo + leve anticipación por velocidad del dedo
      const leadX = Math.max(26, Math.min(W - 26, steerInput.targetX + steerInput.velX * 0.045));
      const diff = leadX - car.x;
      const desiredVx = Math.max(-steerMax, Math.min(steerMax, diff * (9.5 * Math.min(1.45, speedScale)) + assistBias));
      car.vx += (desiredVx - car.vx) * Math.min(1, dt * 18);
      steerInput.velX *= Math.exp(-16 * dt);
    } else {
      car.vx = (car.vx + assistBias * dt * 2.2) * Math.exp(-6.5 * dt);
    }

    car.x += car.vx * dt;
    if (car.x < 26) {
      car.x = 26;
      car.vx = Math.max(0, car.vx * 0.2);
    } else if (car.x > W - 26) {
      car.x = W - 26;
      car.vx = Math.min(0, car.vx * 0.2);
    }
    car.tilt = Math.max(-0.34, Math.min(0.34, car.vx / (260 * Math.sqrt(speedScale))));

    // Física vertical de saltos (rampas)
    if (car.airZ > 0 || car.airVz > 0) {
      car.airZ += car.airVz * dt;
      car.airVz -= 21 * dt;
      if (car.airZ <= 0) {
        car.airZ = 0;
        car.airVz = 0;
        spawnParticles(car.x, SLING_Y, "#D2B48C", 6);
      }
    }

    // Avance longitudinal y fricción reducida por motor/aerodinámica
    const baseDrag = Math.max(1.45, 3.15 - (prog.aeroLv - 1) * 0.17);
    const drag = car.airZ > 0 ? baseDrag * 0.45 : baseDrag;
    car.v = Math.max(0, car.v - drag * dt);
    car.distM += car.v * dt;

    ensureEntitiesUpTo(car.distM + 70);

    // Meta alcanzada
    if (!crossedGoal && car.distM >= activeLvl.targetMeters) {
      crossedGoal = true;
      markLevelDone("tinyride", lvlIdx, ctx.isDaily);
      sfx.win();
      launchConfetti();
      showToast(`🏁 ¡Meta de ${activeLvl.targetMeters}m alcanzada!`);
    }

    // Colisiones con entidades en rango
    const magnetRange = 28 + (prog.steerLv - 1) * 6;
    for (const ent of entities) {
      if (ent.cooldown > 0) ent.cooldown -= dt;
      const dyPx = Math.abs((car.distM - ent.distM) * PX_PER_M);
      if (dyPx > 40) continue;
      const dxPx = ent.x - car.x;

      if (ent.type === "coin" && !ent.taken) {
        if ((!ent.air || car.airZ >= 0.2) && Math.hypot(dxPx, dyPx) <= magnetRange + (ent.air ? 10 : 0)) {
          ent.taken = true;
          runCoins += ent.air ? 3 : 2;
          sfx.note(ent.air ? 6 : 3);
          spawnParticles(ent.x, SLING_Y - (ent.distM - car.distM) * PX_PER_M, "#EF4444", 7);
        }
      } else if (ent.type === "boost" && !ent.hit) {
        if (car.airZ < 0.3 && Math.abs(dxPx) < 30 && dyPx < 20) {
          ent.hit = true;
          car.v = Math.min(34 + prog.slingLv * 2.2, car.v + 4.2 + (prog.aeroLv - 1) * 0.25);
          car.turboTimer = 0.55;
          sfx.clear(2);
          spawnParticles(car.x, SLING_Y, "#4D9BE6", 10);
        }
      } else if (ent.type === "ramp" && !ent.hit) {
        if (car.airZ < 0.25 && Math.abs(dxPx) < 32 && dyPx < 20) {
          ent.hit = true;
          car.airVz = 9.8;
          car.v += 1.6;
          sfx.tap();
          spawnParticles(car.x, SLING_Y, "#FFFFFF", 8);
        }
      } else if (ent.type === "obs" && ent.cooldown <= 0) {
        if (car.airZ >= 0.35 && !ent.trickGiven && Math.abs(dxPx) < 30 && dyPx < 18) {
          ent.trickGiven = true;
          runCoins += 3;
          sfx.note(7);
          spawnParticles(car.x, SLING_Y - 12, "#EF4444", 9);
          showToast("✨ ¡Salto limpio! +3 rupias rojas");
        } else if (car.airZ < 0.35 && Math.abs(dxPx) < 20 && dyPx < 18) {
          ent.cooldown = 0.65;
          car.v *= 0.62;
          car.vx = (car.x < ent.x ? -1 : 1) * 110;
          // Re-anclar suavemente el dedo si estaba apoyado para no desincronizar la dirección tras el golpe
          if (steerInput.active) {
            steerInput.anchorCarX = car.x;
            steerInput.anchorTouchX = steerInput.lastTouchX;
            steerInput.targetX = car.x;
          }
          shake = 5;
          sfx.error();
          spawnParticles(car.x, SLING_Y, "#E66E5A", 12);
        }
      }
    }

    updateHud();

    if (car.v <= 0.35 && car.airZ <= 0) {
      finishRun();
    }
  }

  function drawScene() {
    if (!c2d) return;
    const env = activeLvl.env;
    c2d.save();
    if (shake > 0) {
      c2d.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }

    // Fondo y piso animado en perspectiva cercana
    c2d.fillStyle = env.floor;
    c2d.fillRect(0, 0, W, H);

    const scrollPx = (car.distM * PX_PER_M) % 60;
    c2d.fillStyle = env.stripe;
    for (let y = scrollPx - 60; y < H; y += 60) {
      c2d.fillRect(0, y, W, 28);
    }

    // Carriles suaves
    c2d.strokeStyle = env.line;
    c2d.lineWidth = 2;
    c2d.setLineDash([12, 16]);
    c2d.lineDashOffset = -((car.distM * PX_PER_M) % 28);
    for (const lx of [84, 142, 198, 256]) {
      c2d.beginPath();
      c2d.moveTo(lx, 0);
      c2d.lineTo(lx, H);
      c2d.stroke();
    }
    c2d.setLineDash([]);

    // Línea de meta 🏁
    const goalY = SLING_Y - (activeLvl.targetMeters - car.distM) * PX_PER_M;
    if (goalY > -30 && goalY < H + 30) {
      for (let c = 0; c < 17; c++) {
        c2d.fillStyle = c % 2 === 0 ? "#2D231C" : "#FFFBF4";
        c2d.fillRect(c * 20, goalY - 8, 20, 8);
        c2d.fillStyle = c % 2 === 1 ? "#2D231C" : "#FFFBF4";
        c2d.fillRect(c * 20, goalY, 20, 8);
      }
      c2d.fillStyle = "#E66E5A";
      c2d.font = "bold 12px sans-serif";
      c2d.textAlign = "center";
      c2d.fillText(`META ${activeLvl.targetMeters}m`, W / 2, goalY - 14);
    }

    // Dibujar entidades visibles
    for (const ent of entities) {
      const y = SLING_Y - (ent.distM - car.distM) * PX_PER_M;
      if (y < -45 || y > H + 45) continue;

      if (ent.type === "coin" && !ent.taken) {
        const cy = ent.air ? y - 14 : y;
        if (ent.air) {
          c2d.fillStyle = "rgba(220, 38, 38, 0.24)";
          c2d.beginPath();
          c2d.arc(ent.x, cy, 15, 0, Math.PI * 2);
          c2d.fill();
        }
        // Rupia roja local
        c2d.save();
        c2d.translate(ent.x, cy);
        c2d.beginPath();
        c2d.moveTo(0, -11);
        c2d.lineTo(8, -5);
        c2d.lineTo(8, 5);
        c2d.lineTo(0, 11);
        c2d.lineTo(-8, 5);
        c2d.lineTo(-8, -5);
        c2d.closePath();
        c2d.fillStyle = "#DC2626";
        c2d.fill();
        c2d.lineWidth = 1.6;
        c2d.strokeStyle = "#7F1D1D";
        c2d.stroke();

        c2d.beginPath();
        c2d.moveTo(0, -7);
        c2d.lineTo(4.6, -3.2);
        c2d.lineTo(4.6, 3.2);
        c2d.lineTo(0, 7);
        c2d.lineTo(-4.6, 3.2);
        c2d.lineTo(-4.6, -3.2);
        c2d.closePath();
        c2d.fillStyle = "#F87171";
        c2d.fill();
        c2d.restore();
      } else if (ent.type === "boost") {
        c2d.fillStyle = ent.hit ? "rgba(77,155,230,0.45)" : "#4D9BE6";
        c2d.fillRect(ent.x - 16, y - 14, 32, 28);
        c2d.fillStyle = "#FFF";
        c2d.font = "bold 16px sans-serif";
        c2d.textAlign = "center";
        c2d.textBaseline = "middle";
        c2d.fillText("⏫", ent.x, y);
      } else if (ent.type === "ramp") {
        c2d.fillStyle = "#C07B3A";
        c2d.fillRect(ent.x - 18, y - 12, 36, 24);
        c2d.fillStyle = "#FDE68A";
        c2d.fillRect(ent.x - 15, y - 9, 30, 5);
        c2d.font = "14px sans-serif";
        c2d.textAlign = "center";
        c2d.textBaseline = "middle";
        c2d.fillText("📐", ent.x, y + 3);
      } else if (ent.type === "obs") {
        c2d.fillStyle = "rgba(0,0,0,0.14)";
        c2d.beginPath();
        c2d.arc(ent.x + 2, y + 5, 19, 0, Math.PI * 2);
        c2d.fill();
        c2d.fillStyle = "rgba(255,255,255,0.75)";
        c2d.beginPath();
        c2d.arc(ent.x, y, 18, 0, Math.PI * 2);
        c2d.fill();
        c2d.font = "22px sans-serif";
        c2d.textAlign = "center";
        c2d.textBaseline = "middle";
        c2d.fillText(ent.emoji, ent.x, y + 1);
      }
    }

    // Resortera (visible al apuntar y recién al soltar)
    if (car.distM < 8) {
      const slingBaseY = SLING_Y + car.distM * PX_PER_M;
      const carDrawX = car.x + (phase === "aim" ? pull.dx : 0);
      const carDrawY = slingBaseY + (phase === "aim" ? pull.dy : 0);

      // Postes de madera de la resortera
      c2d.strokeStyle = "#8C5835";
      c2d.lineWidth = 7;
      c2d.lineCap = "round";
      c2d.beginPath();
      c2d.moveTo(W / 2 - 42, slingBaseY - 12);
      c2d.lineTo(W / 2 - 34, slingBaseY + 26);
      c2d.moveTo(W / 2 + 42, slingBaseY - 12);
      c2d.lineTo(W / 2 + 34, slingBaseY + 26);
      c2d.stroke();

      // Elásticos estirados
      c2d.strokeStyle = "#E66E5A";
      c2d.lineWidth = 4;
      c2d.beginPath();
      c2d.moveTo(W / 2 - 42, slingBaseY - 12);
      c2d.lineTo(carDrawX, carDrawY + 12);
      c2d.lineTo(W / 2 + 42, slingBaseY - 12);
      c2d.stroke();

      // Línea guía de puntería
      if (phase === "aim" && Math.hypot(pull.dx, pull.dy) >= 12) {
        const mag = Math.hypot(pull.dx, pull.dy);
        const ux = -pull.dx / mag;
        const uy = -pull.dy / mag;
        c2d.fillStyle = "rgba(230, 110, 90, 0.72)";
        for (let k = 1; k <= 5; k++) {
          c2d.beginPath();
          c2d.arc(carDrawX + ux * k * 24, carDrawY + uy * k * 24, 4.5 - k * 0.5, 0, Math.PI * 2);
          c2d.fill();
        }
      }
    }

    // Dibujar autito RC con sombra proporcional a su altura airZ
    const carX = car.x + (phase === "aim" ? pull.dx : 0);
    const carY = SLING_Y + (phase === "aim" ? pull.dy : 0) - car.airZ * 18;
    const scale = 1 + car.airZ * 0.14;

    c2d.fillStyle = "rgba(0,0,0,0.2)";
    c2d.beginPath();
    c2d.ellipse(carX, SLING_Y + (phase === "aim" ? pull.dy : 0) + 12, 13, 7, 0, 0, Math.PI * 2);
    c2d.fill();

    c2d.save();
    c2d.translate(carX, carY);
    c2d.rotate(car.tilt);
    c2d.scale(scale, scale);

    // Rueditas
    c2d.fillStyle = "#222";
    c2d.fillRect(-14, -14, 5, 9);
    c2d.fillRect(9, -14, 5, 9);
    c2d.fillRect(-14, 5, 5, 9);
    c2d.fillRect(9, 5, 5, 9);

    // Aura de imán si steerLv >= 2 (en coordenadas locales ya trasladadas al auto)
    if (prog.steerLv >= 2 && phase === "drive") {
      c2d.strokeStyle = "rgba(238, 171, 63, 0.28)";
      c2d.lineWidth = 2;
      c2d.beginPath();
      c2d.arc(0, 0, 24 + Math.min(18, prog.steerLv * 3), 0, Math.PI * 2);
      c2d.stroke();
    }

    // Carrocería deportiva coral/blanca + alerón según nivel
    c2d.fillStyle = "#E66E5A";
    c2d.beginPath();
    c2d.roundRect(-11, -18, 22, 36, 7);
    c2d.fill();
    c2d.fillStyle = "#FFFBF4";
    c2d.fillRect(-3, -16, 6, 32);
    c2d.fillStyle = "#2B5876";
    c2d.fillRect(-8, -7, 16, 10);
    if (prog.aeroLv >= 2) {
      c2d.fillStyle = "#2D231C";
      c2d.fillRect(-13, 13, 26, 4);
    }
    c2d.restore();

    // Partículas
    for (const p of particles) {
      c2d.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
      c2d.fillStyle = p.color;
      c2d.beginPath();
      c2d.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      c2d.fill();
    }
    c2d.globalAlpha = 1;

    // Indicador visual cuando está listo en resortera
    if (phase === "aim") {
      const pct = Math.round(Math.min(100, (Math.hypot(pull.dx, pull.dy) / 76) * 100));
      c2d.fillStyle = "rgba(45, 35, 28, 0.78)";
      c2d.beginPath();
      c2d.roundRect(W / 2 - 110, 14, 220, 30, 15);
      c2d.fill();
      c2d.fillStyle = "#FFF";
      c2d.font = "bold 12px sans-serif";
      c2d.textAlign = "center";
      c2d.textBaseline = "middle";
      c2d.fillText(
        pull.active && pct > 10 ? `Potencia de lanzamiento: ${pct}%` : "Tirá del autito hacia abajo para lanzar",
        W / 2,
        29
      );
    }

    if (phase === "drive" && !car.steered && car.distM < 28) {
      c2d.fillStyle = "rgba(45, 35, 28, 0.72)";
      c2d.beginPath();
      c2d.roundRect(W / 2 - 115, 14, 230, 26, 13);
      c2d.fill();
      c2d.fillStyle = "#FFF";
      c2d.font = "bold 11px sans-serif";
      c2d.textAlign = "center";
      c2d.textBaseline = "middle";
      c2d.fillText("◀ Deslizá para esquivar y agarrar rampas ▶", W / 2, 27);
    }

    // Banner inferior si frenó antes de la meta (permitir reintento rápido)
    if (phase === "done" && !crossedGoal) {
      c2d.fillStyle = "rgba(45, 35, 28, 0.84)";
      c2d.beginPath();
      c2d.roundRect(38, H / 2 - 44, W - 76, 88, 18);
      c2d.fill();
      c2d.fillStyle = "#FFF";
      c2d.font = "bold 15px sans-serif";
      c2d.textAlign = "center";
      c2d.fillText(`Llegaste a ${Math.round(car.distM)}m de ${activeLvl.targetMeters}m`, W / 2, H / 2 - 10);
      c2d.fillStyle = "#FDE68A";
      c2d.font = "bold 13px sans-serif";
      c2d.fillText("Tocá la pista para tirar otra vez 🔄", W / 2, H / 2 + 18);
    }

    c2d.restore();
  }

  function loop(ts) {
    if (!canvas || !canvas.isConnected) return;
    const dt = Math.min(0.045, Math.max(0.004, (ts - lastTs) / 1000 || 0.016));
    lastTs = ts;
    stepPhysics(dt);
    drawScene();
    rafId = requestAnimationFrame(loop);
  }

  function toLocalCoords(ev) {
    const rect = canvas.getBoundingClientRect();
    return [
      ((ev.clientX - rect.left) / rect.width) * W,
      ((ev.clientY - rect.top) / rect.height) * H,
    ];
  }

  function render() {
    if (rafId) cancelAnimationFrame(rafId);
    const body = ctx.body;
    body.innerHTML = "";

    renderLevelStrip(body, "tinyride", Infinity, lvlIdx, initLevel);

    hudEl = document.createElement("div");
    hudEl.className = "panel tr-hud";
    body.appendChild(hudEl);

    const wrap = document.createElement("div");
    wrap.className = "tr-canvas-wrap";

    canvas = document.createElement("canvas");
    canvas.className = "tr-canvas";
    canvas.width = W * 2;
    canvas.height = H * 2;
    c2d = canvas.getContext("2d");
    c2d.scale(2, 2);
    wrap.appendChild(canvas);
    body.appendChild(wrap);

    upgEl = document.createElement("div");
    upgEl.className = "tr-upgrades";
    body.appendChild(upgEl);

    const STEER_GAIN = 1.24;

    const onMove = (ev) => {
      const [x, y] = toLocalCoords(ev);
      if (phase === "aim" && pull.active && ev.pointerId === pull.pointerId) {
        let dx = x - W / 2;
        let dy = Math.max(0, y - SLING_Y);
        const mag = Math.hypot(dx, dy);
        if (mag > 76) {
          dx = (dx / mag) * 76;
          dy = (dy / mag) * 76;
        }
        pull.dx = dx;
        pull.dy = dy;
      } else if (phase === "drive") {
        // Si el dedo principal seguía moviéndose tras un micro-corte, recuperar control sin obligar a levantar el dedo
        if (!steerInput.active) {
          if (ev.buttons === 0 && ev.pointerType === "mouse") return;
          steerInput = {
            active: true,
            pointerId: ev.pointerId,
            anchorTouchX: x,
            anchorCarX: car.x,
            targetX: car.x,
            velX: 0,
            lastTouchX: x,
          };
          car.steered = true;
          return;
        }
        if (ev.pointerId !== steerInput.pointerId) return;
        const deltaTouch = x - steerInput.lastTouchX;
        steerInput.velX = steerInput.velX * 0.45 + (deltaTouch * 38) * 0.55;
        steerInput.lastTouchX = x;

        const rawTarget = steerInput.anchorCarX + (x - steerInput.anchorTouchX) * STEER_GAIN;
        if (rawTarget < 26) {
          steerInput.targetX = 26;
          steerInput.anchorCarX = 26;
          steerInput.anchorTouchX = x;
        } else if (rawTarget > W - 26) {
          steerInput.targetX = W - 26;
          steerInput.anchorCarX = W - 26;
          steerInput.anchorTouchX = x;
        } else {
          steerInput.targetX = rawTarget;
        }
        car.steered = true;
      }
    };

    const onUp = (ev) => {
      if (phase === "aim" && pull.active && ev.pointerId === pull.pointerId) {
        try { canvas.releasePointerCapture(ev.pointerId); } catch {}
        launchCar();
      }
      if (steerInput.active && ev.pointerId === steerInput.pointerId) {
        try { canvas.releasePointerCapture(ev.pointerId); } catch {}
        steerInput.active = false;
        steerInput.pointerId = null;
        steerInput.velX = 0;
      }
    };

    canvas.addEventListener("pointerdown", (ev) => {
      ev.preventDefault();
      if (phase === "done") {
        resetRun();
        return;
      }
      try { canvas.setPointerCapture(ev.pointerId); } catch {}
      const [x, y] = toLocalCoords(ev);
      if (phase === "aim") {
        pull = {
          active: true,
          pointerId: ev.pointerId,
          dx: Math.max(-60, Math.min(60, x - W / 2)),
          dy: Math.max(8, y - SLING_Y),
        };
      } else if (phase === "drive") {
        // Control relativo inmediato desde la posición actual del auto (sin tirones)
        steerInput = {
          active: true,
          pointerId: ev.pointerId,
          anchorTouchX: x,
          anchorCarX: car.x,
          targetX: car.x,
          velX: 0,
          lastTouchX: x,
        };
        car.steered = true;
      }
    });
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("lostpointercapture", onUp);

    resetRun();
    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  ctx.setTools([
    {
      label: "↻",
      title: "Reiniciar etapa",
      onClick: () => {
        sfx.tap();
        resetRun();
      },
    },
  ]);

  render();
}
