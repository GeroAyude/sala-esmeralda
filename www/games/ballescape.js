import { ico } from "../core/icons.js";
import { sfx } from "../core/audio.js";
import { hashSeed, mulberry32 } from "../core/rng.js";
import {
  getExtraState,
  getState,
  isLevelDone,
  markLevelDone,
  setBestScore,
  setExtraState,
} from "../core/storage.js";
import { launchConfetti, renderLevelStrip, showToast, showVictory } from "../core/hub.js";

const RING_THEMES = [
  { name: "Cámara Pastel", colors: ["#E66E5A", "#EEAB3F", "#42B883", "#4D9BE6", "#8E7CC3", "#EB7A9E", "#2B5876"] },
  { name: "Cristal Boreal", colors: ["#4D9BE6", "#42B883", "#8E7CC3", "#EB7A9E", "#EEAB3F", "#E66E5A", "#2B5876"] },
  { name: "Órbita Solar", colors: ["#EEAB3F", "#E07A35", "#E66E5A", "#EB7A9E", "#8E7CC3", "#4D9BE6", "#42B883"] },
  { name: "Prisma Zen", colors: ["#8E7CC3", "#4D9BE6", "#2B5876", "#42B883", "#EEAB3F", "#E66E5A", "#EB7A9E"] },
];

const W = 340;
const H = 368;
const CX = W / 2;
const CY = H / 2;
const BALL_R = 7.5;

function upgCost(lv, base = 12) {
  return Math.round(base * Math.pow(1.48, lv - 1));
}

export function getLevel(idx) {
  const rng = mulberry32(hashSeed("ballescape", idx));
  const theme = RING_THEMES[idx % RING_THEMES.length];
  const ringCount = Math.min(7, 3 + Math.floor(idx / 3));
  const maxAllowedR = 154;
  const startR = 44;
  const stepR = ringCount > 1 ? Math.floor((maxAllowedR - startR) / (ringCount - 1)) : 28;
  const rings = [];

  for (let ri = 0; ri < ringCount; ri++) {
    const r = startR + ri * Math.min(28, stepR);
    const segCount = ri % 2 === 0 ? 6 : 8;
    const baseHp = Math.max(1, Math.round((2 + ri * 1.35) * (1 + idx * 0.22)));
    const preOpen = idx < 4 || ri === 0 ? Math.floor(rng() * segCount) : -1;
    const segments = [];
    for (let si = 0; si < segCount; si++) {
      segments.push({
        hp: si === preOpen ? 0 : baseHp,
        maxHp: baseHp,
        flash: 0,
      });
    }
    const dir = ri % 2 === 0 ? 1 : -1;
    const omega = dir * (0.55 + (ri % 3) * 0.25 + Math.min(0.8, idx * 0.02));
    rings.push({
      r,
      thick: 10,
      color: theme.colors[ri % theme.colors.length],
      angle: rng() * Math.PI * 2,
      omega,
      segments,
    });
  }

  return {
    name: `${theme.name}`,
    rings,
    maxR: rings[rings.length - 1].r,
  };
}

function normAngle(a) {
  const tau = Math.PI * 2;
  return ((a % tau) + tau) % tau;
}

export function mountBallEscape(ctx) {
  let lvlIdx = Math.max(0, ctx.initialLevel || 0);
  let activeLvl = null;
  let rings = [];
  let balls = [];
  let particles = [];
  let ripples = [];
  let escaped = false;
  let brokenTotal = 0;
  let totalSegs = 0;
  let bounceTotal = 0;
  let frenzyCharge = 0;
  let frenzyTimer = 0;
  let coinsDirty = false;
  let lastCoinFlush = 0;
  let levelAlreadyDone = false;

  const defaultSave = { coins: 0, dmgLv: 1, spdLv: 1, multiLv: 1 };
  let prog = getExtraState("ballescape", defaultSave);

  let stripSlot = null;
  let canvas = null;
  let c2d = null;
  let hudEl = null;
  let upgEl = null;
  let rafId = 0;
  let lastTs = 0;

  function saveProg() {
    setExtraState("ballescape", prog);
  }

  function spawnBalls() {
    const count = Math.min(4, prog.multiLv);
    const baseSpeed = 165 + (prog.spdLv - 1) * 16;
    balls = [];
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI / 2 + (i - (count - 1) / 2) * 0.65 + (Math.random() - 0.5) * 0.2;
      balls.push({
        x: CX + Math.cos(ang) * 8,
        y: CY + Math.sin(ang) * 8,
        vx: Math.cos(ang) * baseSpeed,
        vy: Math.sin(ang) * baseSpeed,
        turbo: 0,
        noHitTimer: 0,
        trail: [],
      });
    }
  }

  function updateHud() {
    if (!hudEl) return;
    const bestLvl = Math.max(getState().best.ballescape || 0, lvlIdx + 1);
    const frenzyTxt = frenzyTimer > 0 ? `${ico("bolt")} FRENESÍ x2` : `${ico("flame")} ${Math.min(100, Math.round(frenzyCharge))}%`;
    hudEl.innerHTML = `
      <span>${ico("ring")} ${rings.filter((rg) => rg.segments.some((s) => s.hp > 0)).length}/${rings.length}</span>
      <span>${frenzyTxt}</span>
      <span>${ico("redRupee")} ${prog.coins}</span>
      <span>${ico("trophy")} ${bestLvl}</span>
    `;
  }

  function buyUpgrade(key, base) {
    const cost = upgCost(prog[key], base);
    if (prog.coins < cost) {
      sfx.error();
      showToast(`Faltan ${cost - prog.coins} rupias rojas`);
      return;
    }
    prog.coins -= cost;
    prog[key]++;
    saveProg();
    if (key === "multiLv" && balls.length < Math.min(4, prog.multiLv)) {
      spawnBalls();
    }
    sfx.clear(1);
    updateHud();
    updateUpgradesUi();
  }

  function updateUpgradesUi() {
    if (!upgEl) return;
    const defs = [
      { key: "dmgLv", base: 10, icon: ico("burst"), name: "Fuerza", stat: `${(1 + (prog.dmgLv - 1) * 0.9).toFixed(1)} daño` },
      { key: "spdLv", base: 12, icon: ico("bolt"), name: "Rebote", stat: `Nv.${prog.spdLv} vel` },
      { key: "multiLv", base: 24, icon: ico("orb"), name: "Multibola", stat: `${Math.min(4, prog.multiLv)} esf. / +rupia` },
    ];
    upgEl.innerHTML = "";
    defs.forEach((d) => {
      const cost = upgCost(prog[d.key], d.base);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tr-upg-btn";
      btn.disabled = prog.coins < cost;
      btn.innerHTML = `<span>${d.icon} <strong>${d.name}</strong></span><small>${d.stat}</small><span class="cost">${ico("redRupee")} ${cost}</span>`;
      btn.addEventListener("click", () => buyUpgrade(d.key, d.base));
      upgEl.appendChild(btn);
    });
  }

  function refreshLevelStrip() {
    if (!stripSlot) return;
    stripSlot.innerHTML = "";
    renderLevelStrip(stripSlot, "ballescape", Infinity, lvlIdx, initLevel);
  }

  function resetStage() {
    levelAlreadyDone = isLevelDone("ballescape", lvlIdx);
    activeLvl = getLevel(lvlIdx);
    rings = activeLvl.rings.map((rg) => ({
      ...rg,
      segments: rg.segments.map((s) => ({ ...s })),
    }));
    totalSegs = rings.reduce((a, rg) => a + rg.segments.filter((s) => s.hp > 0).length, 0);
    brokenTotal = 0;
    bounceTotal = 0;
    frenzyCharge = 0;
    frenzyTimer = 0;
    particles = [];
    ripples = [];
    escaped = false;
    spawnBalls();
    ctx.setMeta(`Etapa ${lvlIdx + 1}: ${activeLvl.name}`);
    updateHud();
    updateUpgradesUi();
  }

  function initLevel(idx) {
    lvlIdx = Math.max(0, idx);
    refreshLevelStrip();
    resetStage();
  }

  function spawnBurst(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 50 + Math.random() * 130;
      particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.45, color, r: 2.5 + Math.random() * 2.5 });
    }
  }

  function onStageEscape() {
    if (escaped) return;
    escaped = true;
    const bonus = levelAlreadyDone ? 0 : 10 + lvlIdx * 4 + Math.max(0, prog.multiLv - 1) * 3;
    if (bonus > 0) {
      prog.coins += bonus;
      coinsDirty = false;
      saveProg();
    }
    markLevelDone("ballescape", lvlIdx, ctx.isDaily);
    setBestScore("ballescape", lvlIdx + 1);
    updateHud();
    updateUpgradesUi();
    launchConfetti();
    sfx.win();

    showVictory({
      emoji: "🔮",
      title: `¡Escapaste de la Etapa ${lvlIdx + 1}!`,
      msg: levelAlreadyDone
        ? "Superaste nuevamente esta etapa (los niveles ya completados no otorgan rupias rojas)."
        : `Rompiste anillos y ganaste +${bonus} rupias extra para mejorar tu esfera.`,
      nextLabel: "Siguiente laberinto →",
      onNext: () => initLevel(lvlIdx + 1),
      onHub: ctx.onExit,
    });
  }

  function stepPhysics(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.life -= dt;
      rp.r += 110 * dt;
      if (rp.life <= 0) ripples.splice(i, 1);
    }

    rings.forEach((rg) => {
      rg.angle = normAngle(rg.angle + rg.omega * dt);
      rg.segments.forEach((s) => {
        if (s.flash > 0) s.flash = Math.max(0, s.flash - dt * 5);
      });
    });

    if (escaped) return;

    if (frenzyTimer > 0) {
      frenzyTimer = Math.max(0, frenzyTimer - dt);
      if (frenzyTimer === 0) updateHud();
    }

    const sub = 3;
    const sdt = dt / sub;
    const grav = 205 + (prog.spdLv - 1) * 14;
    const minRebound = 175 + (prog.spdLv - 1) * 18;
    const baseDmg = 1 + (prog.dmgLv - 1) * 0.9;
    const coinPerBreak = 1 + Math.floor((prog.multiLv - 1) * 0.6);

    for (const ball of balls) {
      if (ball.turbo > 0) ball.turbo = Math.max(0, ball.turbo - dt);
      ball.noHitTimer += dt;
      if (ball.noHitTimer > 2.5) {
        ball.noHitTimer = 0;
        const dxC = CX - ball.x;
        const dyC = CY - ball.y;
        const dC = Math.hypot(dxC, dyC) || 1;
        ball.vx += (dxC / dC) * 45 + (Math.random() - 0.5) * 60;
        ball.vy += (dyC / dC) * 45 - 60;
      }

      for (let st = 0; st < sub; st++) {
        const prevDist = Math.hypot(ball.x - CX, ball.y - CY);
        ball.vy += grav * sdt;
        ball.x += ball.vx * sdt;
        ball.y += ball.vy * sdt;

        const dx = ball.x - CX;
        const dy = ball.y - CY;
        const dist = Math.hypot(dx, dy) || 0.001;
        const nx = dx / dist;
        const ny = dy / dist;

        // Comprobar colisión contra cada anillo concéntrico
        for (let ri = 0; ri < rings.length; ri++) {
          const rg = rings[ri];
          const halfT = rg.thick / 2 + BALL_R;
          const crossesRing =
            Math.abs(dist - rg.r) <= halfT ||
            (prevDist < rg.r && dist >= rg.r) ||
            (prevDist > rg.r && dist <= rg.r);
          if (!crossesRing) continue;

          const relAng = normAngle(Math.atan2(dy, dx) - rg.angle);
          const nSeg = rg.segments.length;
          const segSpan = (Math.PI * 2) / nSeg;
          const segIdx = Math.floor(relAng / segSpan) % nSeg;
          const seg = rg.segments[segIdx];
          if (!seg || seg.hp <= 0) continue;

          // Determinar de qué lado vino la pelota para rebotar hacia afuera del muro sin atravesarlo
          const pushSign = prevDist <= rg.r ? -1 : 1;
          const targetDist = rg.r + pushSign * (halfT + 0.6);
          ball.x = CX + nx * targetDist;
          ball.y = CY + ny * targetDist;

          const vDotN = ball.vx * nx + ball.vy * ny;
          if ((pushSign < 0 && vDotN > 0) || (pushSign > 0 && vDotN < 0)) {
            ball.vx -= 2 * vDotN * nx;
            ball.vy -= 2 * vDotN * ny;
          } else {
            ball.vx += pushSign * nx * 40;
            ball.vy += pushSign * ny * 40;
          }

          // Pequeña variación tangencial para mantener movimiento vivo
          const tangKick = (Math.random() - 0.5) * 44;
          ball.vx += -ny * tangKick;
          ball.vy += nx * tangKick;

          const curSpd = Math.hypot(ball.vx, ball.vy);
          const clampMax = 370 + (prog.spdLv - 1) * 20;
          if (curSpd < minRebound) {
            const sc = minRebound / Math.max(1, curSpd);
            ball.vx *= sc;
            ball.vy *= sc;
          } else if (curSpd > clampMax) {
            const sc = clampMax / curSpd;
            ball.vx *= sc;
            ball.vy *= sc;
          }

          const dmg = baseDmg * (ball.turbo > 0 ? 1.65 : 1) * (frenzyTimer > 0 ? 2 : 1);
          seg.hp = Math.max(0, seg.hp - dmg);
          seg.flash = 1;
          ball.noHitTimer = 0;
          bounceTotal++;
          if (seg.hp <= 0) {
            brokenTotal++;
            if (!levelAlreadyDone) {
              prog.coins += coinPerBreak;
              coinsDirty = true;
            }
            if (frenzyTimer <= 0) {
              frenzyCharge += 18;
              if (frenzyCharge >= 100) {
                frenzyCharge = 0;
                frenzyTimer = 4.2;
                sfx.combo(2);
                showToast("¡FRENESÍ x2 activado!");
              }
            }
            updateHud();
            updateUpgradesUi();
            sfx.bubble(brokenTotal);
            spawnBurst(ball.x, ball.y, rg.color, 9);
            if (rg.segments.every((s) => s.hp <= 0)) {
              ripples.push({ x: CX, y: CY, r: rg.r, life: 0.48 });
              sfx.combo(2);
            }
          } else {
            sfx.note(ri + bounceTotal);
          }
          break;
        }

        // Escape logrado al cruzar fuera del anillo exterior
        if (Math.hypot(ball.x - CX, ball.y - CY) > activeLvl.maxR + 18) {
          onStageEscape();
          return;
        }
      }

      ball.trail.push([ball.x, ball.y]);
      if (ball.trail.length > 7) ball.trail.shift();
    }
  }

  function drawScene() {
    if (!c2d) return;
    c2d.clearRect(0, 0, W, H);

    // Fondo radial suave
    const grad = c2d.createRadialGradient(CX, CY, 16, CX, CY, 185);
    grad.addColorStop(0, "rgba(142, 124, 195, 0.14)");
    grad.addColorStop(1, "rgba(45, 35, 28, 0.04)");
    c2d.fillStyle = grad;
    c2d.fillRect(0, 0, W, H);

    // Anillo guía exterior de meta
    c2d.strokeStyle = "rgba(66, 184, 131, 0.25)";
    c2d.setLineDash([6, 8]);
    c2d.lineWidth = 2;
    c2d.beginPath();
    c2d.arc(CX, CY, activeLvl.maxR + 18, 0, Math.PI * 2);
    c2d.stroke();
    c2d.setLineDash([]);

    // Dibujar anillos rotatorios y sus segmentos intactos
    for (const rg of rings) {
      const nSeg = rg.segments.length;
      const segSpan = (Math.PI * 2) / nSeg;
      const gap = 0.065;
      c2d.lineCap = "round";
      c2d.lineWidth = rg.thick;

      for (let si = 0; si < nSeg; si++) {
        const seg = rg.segments[si];
        if (seg.hp <= 0) continue;
        const a0 = rg.angle + si * segSpan + gap / 2;
        const a1 = rg.angle + (si + 1) * segSpan - gap / 2;
        const hpRatio = Math.max(0.28, seg.hp / seg.maxHp);

        c2d.globalAlpha = seg.flash > 0 ? 1 : 0.4 + 0.6 * hpRatio;
        c2d.strokeStyle = seg.flash > 0.4 ? "#FFFFFF" : rg.color;
        c2d.beginPath();
        c2d.arc(CX, CY, rg.r, a0, a1);
        c2d.stroke();
      }
    }
    c2d.globalAlpha = 1;

    // Ondas de toque
    for (const rp of ripples) {
      c2d.strokeStyle = `rgba(142, 124, 195, ${Math.max(0, rp.life * 2.2)})`;
      c2d.lineWidth = 2.5;
      c2d.beginPath();
      c2d.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      c2d.stroke();
    }

    // Estela y esferas
    for (const ball of balls) {
      for (let ti = 0; ti < ball.trail.length; ti++) {
        const [tx, ty] = ball.trail[ti];
        const frac = (ti + 1) / (ball.trail.length + 1);
        const isHot = ball.turbo > 0 || frenzyTimer > 0;
        c2d.fillStyle = isHot ? `rgba(238, 171, 63, ${frac * 0.45})` : `rgba(142, 124, 195, ${frac * 0.35})`;
        c2d.beginPath();
        c2d.arc(tx, ty, BALL_R * frac * 0.85, 0, Math.PI * 2);
        c2d.fill();
      }

      const isHot = ball.turbo > 0 || frenzyTimer > 0;
      c2d.fillStyle = isHot ? "#EEAB3F" : "#FFFFFF";
      c2d.beginPath();
      c2d.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
      c2d.fill();
      c2d.strokeStyle = "#8E7CC3";
      c2d.lineWidth = 2.5;
      c2d.stroke();
    }

    // Partículas de ruptura ASMR
    for (const p of particles) {
      c2d.globalAlpha = Math.max(0, p.life * 2.2);
      c2d.fillStyle = p.color;
      c2d.beginPath();
      c2d.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      c2d.fill();
    }
    c2d.globalAlpha = 1;
  }

  function loop(ts) {
    if (!canvas || !canvas.isConnected) {
      if (coinsDirty) saveProg();
      return;
    }
    if (coinsDirty && ts - lastCoinFlush > 800) {
      coinsDirty = false;
      lastCoinFlush = ts;
      saveProg();
    }
    if (document.hidden) {
      lastTs = ts;
      rafId = requestAnimationFrame(loop);
      return;
    }
    const dt = Math.min(0.04, Math.max(0.004, (ts - lastTs) / 1000 || 0.016));
    lastTs = ts;
    stepPhysics(dt);
    drawScene();
    rafId = requestAnimationFrame(loop);
  }

  function render() {
    if (rafId) cancelAnimationFrame(rafId);
    const body = ctx.body;
    body.innerHTML = "";

    stripSlot = document.createElement("div");
    stripSlot.className = "be-strip-slot";
    body.appendChild(stripSlot);
    refreshLevelStrip();

    hudEl = document.createElement("div");
    hudEl.className = "panel tr-hud";
    body.appendChild(hudEl);

    const note = document.createElement("div");
    note.className = "game-note";
    note.textContent = "Rebota sola o tocá la pantalla para darle impulso turbo y romper anillos";
    body.appendChild(note);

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

    canvas.addEventListener("pointerdown", (ev) => {
      ev.preventDefault();
      if (escaped) return;
      const rect = canvas.getBoundingClientRect();
      const tx = ((ev.clientX - rect.left) / rect.width) * W;
      const ty = ((ev.clientY - rect.top) / rect.height) * H;
      ripples.push({ x: tx, y: ty, r: 8, life: 0.42 });
      const boost = 210 + (prog.spdLv - 1) * 18;
      for (const b of balls) {
        const dx = tx - b.x;
        const dy = ty - b.y;
        const d = Math.hypot(dx, dy) || 1;
        b.vx = b.vx * 0.35 + (dx / d) * boost;
        b.vy = b.vy * 0.35 + (dy / d) * boost - 55;
        b.turbo = 0.4;
      }
      sfx.tap();
    });

    resetStage();
    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  ctx.setTools([
    {
      label: "↻",
      title: "Reiniciar etapa",
      onClick: () => {
        sfx.tap();
        resetStage();
      },
    },
  ]);

  render();
}
