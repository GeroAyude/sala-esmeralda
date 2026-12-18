import { sfx } from "../core/audio.js";
import {
  addRupees,
  equipItem,
  getEquipped,
  getExtraState,
  hasItem,
  setBestScore,
  setExtraState,
} from "../core/storage.js";
import { getSnakePalette, RUPEE_SVG, SNAKE_SKINS } from "../core/rupees.js";
import { launchConfetti, showToast } from "../core/hub.js";

const MODES = [
  { id: "classic", label: "Clásico", mult: 1.0, desc: "Paredes sólidas" },
  { id: "wrap", label: "Sin paredes", mult: 0.85, desc: "Atravesás bordes" },
  { id: "walls", label: "Obstáculos", mult: 1.35, desc: "Bloques al comer" },
  { id: "portals", label: "Portales", mult: 1.25, desc: "Teletransporte" },
  { id: "turbo", label: "Acelerado", mult: 1.35, desc: "Cada fruta acelera" },
];

const SPEEDS = [
  { id: "slow", label: "Lenta", ms: 165, mult: 0.85 },
  { id: "normal", label: "Normal", ms: 122, mult: 1.0 },
  { id: "fast", label: "Rápida", ms: 86, mult: 1.35 },
];

const SIZES = [
  { id: "sm", label: "11×11", n: 11 },
  { id: "md", label: "15×15", n: 15 },
  { id: "lg", label: "19×19", n: 19 },
];

const FRUIT_COUNTS = [1, 3, 5];

const DIRS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export function mountSnake(ctx) {
  const saved = getExtraState("snake", {
    mode: "classic",
    speed: "normal",
    size: "md",
    fruits: 1,
    dpad: true,
    bests: {},
  });

  let opts = {
    mode: MODES.some((m) => m.id === saved.mode) ? saved.mode : "classic",
    speed: SPEEDS.some((s) => s.id === saved.speed) ? saved.speed : "normal",
    size: SIZES.some((s) => s.id === saved.size) ? saved.size : "md",
    fruits: FRUIT_COUNTS.includes(saved.fruits) ? saved.fruits : 1,
    dpad: saved.dpad !== false,
    bests: saved.bests && typeof saved.bests === "object" ? { ...saved.bests } : {},
  };

  let showOptsPanel = false;
  let phase = "ready"; // ready | playing | paused | over | won
  let gridN = 15;
  let snake = [];
  let prevSnake = [];
  let dir = { x: 1, y: 0 };
  let dirQueue = [];
  let fruits = [];
  let walls = [];
  let portals = [];
  let particles = [];
  let score = 0;
  let stepMs = 122;
  let accumMs = 0;
  let lastTs = 0;
  let rafId = 0;
  let mounted = true;
  let lastAwardText = "";

  let canvas = null;
  let g2d = null;
  let hudScoreEl = null;
  let hudBestEl = null;
  let overlayEl = null;
  let optsPanelEl = null;
  let dpadWrapEl = null;

  function persist() {
    setExtraState("snake", opts);
  }

  function bestKey() {
    return `${opts.mode}_${opts.size}_${opts.speed}`;
  }

  function getCurrentBest() {
    return Number(opts.bests[bestKey()] || 0);
  }

  function getModeObj() {
    return MODES.find((m) => m.id === opts.mode) || MODES[0];
  }

  function getSpeedObj() {
    return SPEEDS.find((s) => s.id === opts.speed) || SPEEDS[1];
  }

  function getSizeObj() {
    return SIZES.find((s) => s.id === opts.size) || SIZES[1];
  }

  function cellOccupied(x, y, includeFruits = true) {
    if (snake.some((s) => s.x === x && s.y === y)) return true;
    if (walls.some((w) => w.x === x && w.y === y)) return true;
    if (portals.some((p) => p.x === x && p.y === y)) return true;
    if (includeFruits && fruits.some((f) => f.x === x && f.y === y)) return true;
    return false;
  }

  function randomFreeCell(minDistFromHead = 0) {
    const free = [];
    const head = snake[0];
    for (let y = 0; y < gridN; y++) {
      for (let x = 0; x < gridN; x++) {
        if (cellOccupied(x, y, true)) continue;
        if (head && minDistFromHead > 0) {
          const d = Math.abs(x - head.x) + Math.abs(y - head.y);
          if (d < minDistFromHead) continue;
        }
        free.push({ x, y });
      }
    }
    if (!free.length) return null;
    return free[Math.floor(Math.random() * free.length)];
  }

  function spawnFruits() {
    while (fruits.length < opts.fruits) {
      const c = randomFreeCell(0);
      if (!c) break;
      fruits.push({ x: c.x, y: c.y, born: performance.now() });
    }
  }

  function spawnPortals() {
    portals = [];
    if (opts.mode !== "portals") return;
    const p1 = randomFreeCell(3);
    if (!p1) return;
    portals.push({ x: p1.x, y: p1.y, color: "#38BDF8" });
    const p2 = randomFreeCell(3);
    if (p2) portals.push({ x: p2.x, y: p2.y, color: "#A855F7" });
    else portals = [];
  }

  function resetGame(startImmediately = false) {
    gridN = getSizeObj().n;
    const midY = Math.floor(gridN / 2);
    const startX = Math.max(3, Math.floor(gridN * 0.3));
    snake = [
      { x: startX, y: midY },
      { x: startX - 1, y: midY },
      { x: startX - 2, y: midY },
    ];
    prevSnake = snake.map((s) => ({ ...s }));
    dir = { x: 1, y: 0 };
    dirQueue = [];
    fruits = [];
    walls = [];
    portals = [];
    particles = [];
    score = 0;
    lastAwardText = "";
    stepMs = getSpeedObj().ms;
    accumMs = 0;
    phase = startImmediately ? "playing" : "ready";

    // Fruta inicial alineada delante de la serpiente (clásico de Google Snake)
    const firstFruitX = Math.min(gridN - 2, startX + Math.max(3, Math.floor(gridN * 0.35)));
    fruits.push({ x: firstFruitX, y: midY, born: performance.now() });
    spawnFruits();
    spawnPortals();

    updateHud();
    updateOverlay();
    ctx.setMeta(`${getModeObj().label} · ${getSizeObj().label}`);
  }

  function queueDir(dName) {
    const next = DIRS[dName];
    if (!next) return;
    if (phase === "ready") {
      // No arrancar hacia atrás directo sobre el cuerpo
      if (next.x === -dir.x && next.y === -dir.y) return;
      dir = next;
      phase = "playing";
      showOptsPanel = false;
      renderOptsPanel();
      updateOverlay();
      return;
    }
    if (phase !== "playing") return;
    const ref = dirQueue.length ? dirQueue[dirQueue.length - 1] : dir;
    if (next.x === ref.x && next.y === ref.y) return;
    if (next.x === -ref.x && next.y === -ref.y) return;
    if (dirQueue.length < 2) dirQueue.push(next);
  }

  function burstParticles(gx, gy, color) {
    for (let i = 0; i < 10; i++) {
      const ang = (Math.PI * 2 * i) / 10 + Math.random() * 0.4;
      const spd = 1.6 + Math.random() * 2.4;
      particles.push({
        x: gx + 0.5,
        y: gy + 0.5,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 1,
        color,
      });
    }
  }

  function finishRun(won = false) {
    phase = won ? "won" : "over";
    const prevBest = getCurrentBest();
    let brokeRecord = false;
    if (score > prevBest) {
      opts.bests[bestKey()] = score;
      persist();
      brokeRecord = prevBest > 0;
    }
    setBestScore("snake", score);

    // Recompensa proporcional a frutas y dificultad (mínimo 3 frutas para evitar farmeo)
    const mult = getModeObj().mult * getSpeedObj().mult;
    let earned = score >= 3 ? Math.max(1, Math.round((score / 3) * mult)) : 0;
    if (won) earned += 25;
    if (brokeRecord && score >= 6) earned += 6;
    if (earned > 0) {
      addRupees(earned, false);
      lastAwardText = `+${earned} rupias`;
    } else {
      lastAwardText = "";
    }

    if (won) {
      sfx.win();
      launchConfetti();
    } else {
      sfx.error();
    }
    updateHud();
    updateOverlay();
  }

  function stepLogic() {
    prevSnake = snake.map((s) => ({ ...s }));
    if (dirQueue.length) {
      dir = dirQueue.shift();
    }

    let nx = snake[0].x + dir.x;
    let ny = snake[0].y + dir.y;

    if (opts.mode === "wrap") {
      nx = (nx + gridN) % gridN;
      ny = (ny + gridN) % gridN;
    } else if (nx < 0 || nx >= gridN || ny < 0 || ny >= gridN) {
      finishRun(false);
      return;
    }

    // Teletransporte por portales
    if (opts.mode === "portals" && portals.length === 2) {
      const hitIdx = portals.findIndex((p) => p.x === nx && p.y === ny);
      if (hitIdx !== -1) {
        const exit = portals[1 - hitIdx];
        nx = exit.x + dir.x;
        ny = exit.y + dir.y;
        if (nx < 0 || nx >= gridN || ny < 0 || ny >= gridN) {
          finishRun(false);
          return;
        }
        sfx.tap();
      }
    }

    if (walls.some((w) => w.x === nx && w.y === ny)) {
      finishRun(false);
      return;
    }

    const fruitIdx = fruits.findIndex((f) => f.x === nx && f.y === ny);
    const willGrow = fruitIdx !== -1;

    // Verificar auto-colisión (la última cola se libera si no crece)
    const checkLen = willGrow ? snake.length : snake.length - 1;
    for (let i = 0; i < checkLen; i++) {
      if (snake[i].x === nx && snake[i].y === ny) {
        finishRun(false);
        return;
      }
    }

    snake.unshift({ x: nx, y: ny });
    if (willGrow) {
      const eaten = fruits.splice(fruitIdx, 1)[0];
      score++;
      const pal = getSnakePalette(getEquipped("snakeSkin"));
      burstParticles(eaten.x, eaten.y, pal.fruit);
      sfx.note(score);

      if (opts.mode === "turbo") {
        stepMs = Math.max(58, Math.round(getSpeedObj().ms - score * 2.2));
      }
      if (opts.mode === "walls" && score % 2 === 0) {
        const wCell = randomFreeCell(3);
        if (wCell) walls.push(wCell);
      }
      if (opts.mode === "portals" && score % 4 === 0) {
        spawnPortals();
      }

      spawnFruits();
      updateHud();

      if (snake.length + walls.length >= gridN * gridN) {
        finishRun(true);
      }
    } else {
      snake.pop();
    }
  }

  function drawFrame(now) {
    if (!mounted) return;
    if (!lastTs) lastTs = now;
    const dt = Math.min(60, now - lastTs);
    lastTs = now;

    if (phase === "playing") {
      accumMs += dt;
      while (accumMs >= stepMs && phase === "playing") {
        accumMs -= stepMs;
        stepLogic();
      }
    }

    const t = phase === "playing" ? Math.min(1, accumMs / stepMs) : 1;
    renderCanvas(t, now);
    rafId = requestAnimationFrame(drawFrame);
  }

  function renderCanvas(t, now) {
    if (!canvas || !g2d) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    const cssSize = Math.max(220, Math.floor(rect.width));
    if (canvas.width !== cssSize * dpr || canvas.height !== cssSize * dpr) {
      canvas.width = cssSize * dpr;
      canvas.height = cssSize * dpr;
    }

    const ctx2 = g2d;
    ctx2.save();
    ctx2.scale(dpr, dpr);

    const cell = cssSize / gridN;
    const isDark = document.body.classList.contains("dark");
    const pal = getSnakePalette(getEquipped("snakeSkin"));
    const colA = isDark ? pal.boardDarkA : pal.boardA;
    const colB = isDark ? pal.boardDarkB : pal.boardB;

    // Tablero damero estilo Google Snake
    for (let y = 0; y < gridN; y++) {
      for (let x = 0; x < gridN; x++) {
        ctx2.fillStyle = (x + y) % 2 === 0 ? colA : colB;
        ctx2.fillRect(x * cell, y * cell, cell + 0.5, cell + 0.5);
      }
    }

    // Obstáculos
    walls.forEach((w) => {
      const pad = cell * 0.1;
      ctx2.fillStyle = pal.wall;
      roundRect(ctx2, w.x * cell + pad, w.y * cell + pad, cell - pad * 2, cell - pad * 2, cell * 0.22);
      ctx2.fill();
      ctx2.fillStyle = "rgba(255,255,255,0.18)";
      roundRect(ctx2, w.x * cell + pad * 1.4, w.y * cell + pad * 1.3, cell - pad * 2.8, cell * 0.25, cell * 0.1);
      ctx2.fill();
    });

    // Portales
    portals.forEach((p, idx) => {
      const cx = (p.x + 0.5) * cell;
      const cy = (p.y + 0.5) * cell;
      const pulse = 0.85 + Math.sin(now * 0.006 + idx * Math.PI) * 0.12;
      ctx2.save();
      ctx2.beginPath();
      ctx2.arc(cx, cy, cell * 0.42 * pulse, 0, Math.PI * 2);
      ctx2.fillStyle = p.color;
      ctx2.globalAlpha = 0.26;
      ctx2.fill();
      ctx2.globalAlpha = 0.95;
      ctx2.lineWidth = Math.max(2, cell * 0.12);
      ctx2.strokeStyle = p.color;
      ctx2.beginPath();
      ctx2.arc(cx, cy, cell * 0.3 * pulse, 0, Math.PI * 2);
      ctx2.stroke();
      ctx2.restore();
    });

    // Frutas (manzanas brillantes con hojita)
    fruits.forEach((f) => {
      const cx = (f.x + 0.5) * cell;
      const cy = (f.y + 0.54) * cell;
      const r = cell * 0.36;
      const bob = Math.sin(now * 0.005 + f.x + f.y) * cell * 0.03;

      ctx2.fillStyle = "rgba(0,0,0,0.16)";
      ctx2.beginPath();
      ctx2.ellipse(cx, cy + r * 0.85, r * 0.72, r * 0.26, 0, 0, Math.PI * 2);
      ctx2.fill();

      ctx2.fillStyle = pal.fruit;
      ctx2.beginPath();
      ctx2.arc(cx, cy + bob, r, 0, Math.PI * 2);
      ctx2.fill();

      ctx2.fillStyle = pal.fruitHi;
      ctx2.beginPath();
      ctx2.arc(cx - r * 0.28, cy + bob - r * 0.28, r * 0.26, 0, Math.PI * 2);
      ctx2.fill();

      // Hojita verde
      ctx2.fillStyle = "#2E9E5B";
      ctx2.beginPath();
      ctx2.ellipse(cx + r * 0.24, cy + bob - r * 0.92, r * 0.34, r * 0.17, -0.45, 0, Math.PI * 2);
      ctx2.fill();
    });

    // Serpiente interpolada
    const interp = snake.map((seg, i) => {
      const prev = prevSnake[i] || prevSnake[prevSnake.length - 1] || seg;
      let dx = seg.x - prev.x;
      let dy = seg.y - prev.y;
      // Si cruzó borde o portal (salto > 1 celda), no interpolar a través del mapa
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
        return { x: seg.x, y: seg.y };
      }
      return { x: prev.x + dx * t, y: prev.y + dy * t };
    });

    // Cuerpo continuo de cola a cabeza
    for (let i = interp.length - 1; i >= 0; i--) {
      const p = interp[i];
      const cx = (p.x + 0.5) * cell;
      const cy = (p.y + 0.5) * cell;
      const ratio = i / Math.max(1, interp.length - 1);
      const radius = cell * (i === 0 ? 0.45 : 0.43 - ratio * 0.11);

      ctx2.fillStyle = i === 0 ? pal.head : i % 2 === 0 ? pal.bodyA : pal.bodyB;
      ctx2.beginPath();
      ctx2.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx2.fill();

      // Conector suave hacia el segmento anterior si están contiguos
      if (i > 0) {
        const nextP = interp[i - 1];
        if (Math.hypot(nextP.x - p.x, nextP.y - p.y) <= 1.25) {
          ctx2.strokeStyle = i % 2 === 0 ? pal.bodyA : pal.bodyB;
          ctx2.lineWidth = radius * 1.92;
          ctx2.lineCap = "round";
          ctx2.beginPath();
          ctx2.moveTo(cx, cy);
          ctx2.lineTo((nextP.x + 0.5) * cell, (nextP.y + 0.5) * cell);
          ctx2.stroke();
        }
      }
    }

    // Ojos de la cabeza orientados hacia la fruta más cercana
    if (interp.length) {
      const h = interp[0];
      const hx = (h.x + 0.5) * cell;
      const hy = (h.y + 0.5) * cell;
      const perpX = -dir.y;
      const perpY = dir.x;
      const eyeFwd = cell * 0.14;
      const eyeSide = cell * 0.2;
      const eyeR = cell * 0.13;

      let lookX = dir.x;
      let lookY = dir.y;
      if (fruits.length) {
        let bestF = fruits[0];
        let bestD = Infinity;
        for (const f of fruits) {
          const d = Math.hypot(f.x - h.x, f.y - h.y);
          if (d < bestD) {
            bestD = d;
            bestF = f;
          }
        }
        const len = Math.max(0.01, Math.hypot(bestF.x - h.x, bestF.y - h.y));
        lookX = (bestF.x - h.x) / len;
        lookY = (bestF.y - h.y) / len;

        // Lengüita al acercarse a una fruta
        if (bestD < 2.2 && phase === "playing") {
          ctx2.strokeStyle = "#EF4444";
          ctx2.lineWidth = Math.max(1.5, cell * 0.08);
          ctx2.lineCap = "round";
          ctx2.beginPath();
          ctx2.moveTo(hx + dir.x * cell * 0.4, hy + dir.y * cell * 0.4);
          ctx2.lineTo(hx + dir.x * cell * 0.64, hy + dir.y * cell * 0.64);
          ctx2.stroke();
        }
      }

      [-1, 1].forEach((side) => {
        const ex = hx + dir.x * eyeFwd + perpX * eyeSide * side;
        const ey = hy + dir.y * eyeFwd + perpY * eyeSide * side;
        ctx2.fillStyle = "#FFFFFF";
        ctx2.beginPath();
        ctx2.arc(ex, ey, eyeR, 0, Math.PI * 2);
        ctx2.fill();

        ctx2.fillStyle = "#111827";
        ctx2.beginPath();
        ctx2.arc(ex + lookX * eyeR * 0.35, ey + lookY * eyeR * 0.35, eyeR * 0.55, 0, Math.PI * 2);
        ctx2.fill();
      });
    }

    // Partículas al comer
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * 0.025;
      pt.y += pt.vy * 0.025;
      pt.life -= 0.045;
      if (pt.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx2.globalAlpha = pt.life;
      ctx2.fillStyle = pt.color;
      ctx2.beginPath();
      ctx2.arc(pt.x * cell, pt.y * cell, cell * 0.14 * pt.life, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.globalAlpha = 1;
    }

    ctx2.restore();
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function updateHud() {
    if (hudScoreEl) hudScoreEl.textContent = String(score);
    if (hudBestEl) hudBestEl.textContent = String(getCurrentBest());
  }

  function updateOverlay() {
    if (!overlayEl) return;
    if (phase === "playing") {
      overlayEl.classList.remove("show");
      return;
    }
    overlayEl.classList.add("show");
    if (phase === "ready") {
      overlayEl.innerHTML = `
        <div class="snk-ov-card">
          <div class="snk-ov-title">Snake · ${getModeObj().label}</div>
          <p class="snk-ov-sub">${getModeObj().desc} · ${getSizeObj().label} · ${getSpeedObj().label}</p>
          <button type="button" class="primary-btn snk-start-btn">Jugar ahora</button>
          <small class="snk-ov-hint">Deslizá en la pantalla o usá flechas / WASD</small>
        </div>
      `;
      overlayEl.querySelector(".snk-start-btn").addEventListener("click", () => {
        sfx.tap();
        showOptsPanel = false;
        renderOptsPanel();
        phase = "playing";
        updateOverlay();
      });
    } else if (phase === "paused") {
      overlayEl.innerHTML = `
        <div class="snk-ov-card">
          <div class="snk-ov-title">Pausa</div>
          <button type="button" class="primary-btn snk-resume-btn">Continuar</button>
        </div>
      `;
      overlayEl.querySelector(".snk-resume-btn").addEventListener("click", () => {
        sfx.tap();
        phase = "playing";
        updateOverlay();
      });
    } else {
      overlayEl.innerHTML = `
        <div class="snk-ov-card">
          <div class="snk-ov-title">${phase === "won" ? "¡Tablero perfecto!" : "Fin de la partida"}</div>
          <p class="snk-ov-sub">Frutas: <b>${score}</b> · Récord: <b>${getCurrentBest()}</b></p>
          ${lastAwardText ? `<div class="vic-rupee-badge" style="display:inline-flex">${RUPEE_SVG}<span>${lastAwardText}</span></div>` : ""}
          <button type="button" class="primary-btn snk-again-btn">Jugar de nuevo</button>
        </div>
      `;
      overlayEl.querySelector(".snk-again-btn").addEventListener("click", () => {
        sfx.tap();
        resetGame(true);
      });
    }
  }

  function renderOptsPanel() {
    if (!optsPanelEl) return;
    optsPanelEl.classList.toggle("open", showOptsPanel);
    if (!showOptsPanel) {
      optsPanelEl.innerHTML = "";
      return;
    }

    const ownedSkins = SNAKE_SKINS.filter((s) => hasItem("gameSkins", s.id, "snake"));
    const curSkin = getEquipped("snakeSkin");

    optsPanelEl.innerHTML = `
      <div class="snk-opt-row">
        <span class="snk-opt-lbl">Modo</span>
        <div class="snk-pills" data-group="mode">
          ${MODES.map((m) => `<button type="button" class="chip ${opts.mode === m.id ? "active" : ""}" data-val="${m.id}">${m.label}</button>`).join("")}
        </div>
      </div>
      <div class="snk-opt-row">
        <span class="snk-opt-lbl">Velocidad</span>
        <div class="snk-pills" data-group="speed">
          ${SPEEDS.map((s) => `<button type="button" class="chip ${opts.speed === s.id ? "active" : ""}" data-val="${s.id}">${s.label}</button>`).join("")}
        </div>
      </div>
      <div class="snk-opt-row">
        <span class="snk-opt-lbl">Tablero</span>
        <div class="snk-pills" data-group="size">
          ${SIZES.map((s) => `<button type="button" class="chip ${opts.size === s.id ? "active" : ""}" data-val="${s.id}">${s.label}</button>`).join("")}
        </div>
      </div>
      <div class="snk-opt-row">
        <span class="snk-opt-lbl">Frutas</span>
        <div class="snk-pills" data-group="fruits">
          ${FRUIT_COUNTS.map((f) => `<button type="button" class="chip ${opts.fruits === f ? "active" : ""}" data-val="${f}">${f} 🍎</button>`).join("")}
        </div>
      </div>
      <div class="snk-opt-row">
        <span class="snk-opt-lbl">Aspecto</span>
        <div class="snk-pills" data-group="skin">
          ${ownedSkins.map((s) => `<button type="button" class="chip ${curSkin === s.id ? "active" : ""}" data-val="${s.id}">${s.name}</button>`).join("")}
        </div>
      </div>
    `;

    optsPanelEl.querySelectorAll(".snk-pills").forEach((grp) => {
      const key = grp.dataset.group;
      grp.querySelectorAll("button").forEach((btn) => {
        btn.addEventListener("click", () => {
          sfx.tap();
          const val = btn.dataset.val;
          if (key === "skin") {
            equipItem("snakeSkin", val);
            renderOptsPanel();
            return;
          }
          opts[key] = key === "fruits" ? Number(val) : val;
          persist();
          resetGame(false);
          renderOptsPanel();
        });
      });
    });
  }

  function renderDpad() {
    if (!dpadWrapEl) return;
    dpadWrapEl.style.display = opts.dpad ? "grid" : "none";
  }

  // Construir DOM
  ctx.body.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.className = "snk-wrap";

  const hud = document.createElement("div");
  hud.className = "snk-hud panel";
  hud.innerHTML = `
    <div class="snk-stat"><span>🍎</span><strong id="snk-score">0</strong></div>
    <div class="snk-stat"><span>🏆</span><strong id="snk-best">0</strong></div>
    <div class="snk-hud-actions">
      <button type="button" class="chip snk-btn-opts">⚙ Opciones</button>
      <button type="button" class="chip snk-btn-dpad">${opts.dpad ? "✚ Pad" : "✚ Pad off"}</button>
    </div>
  `;
  wrap.appendChild(hud);
  hudScoreEl = hud.querySelector("#snk-score");
  hudBestEl = hud.querySelector("#snk-best");

  optsPanelEl = document.createElement("div");
  optsPanelEl.className = "snk-opts panel";
  wrap.appendChild(optsPanelEl);

  hud.querySelector(".snk-btn-opts").addEventListener("click", () => {
    sfx.tap();
    if (phase === "playing") {
      phase = "paused";
      updateOverlay();
    }
    showOptsPanel = !showOptsPanel;
    renderOptsPanel();
  });

  const dpadBtn = hud.querySelector(".snk-btn-dpad");
  dpadBtn.addEventListener("click", () => {
    sfx.tap();
    opts.dpad = !opts.dpad;
    persist();
    dpadBtn.textContent = opts.dpad ? "✚ Pad" : "✚ Pad off";
    renderDpad();
  });

  const stage = document.createElement("div");
  stage.className = "snk-board-wrap";
  canvas = document.createElement("canvas");
  canvas.className = "snk-canvas";
  g2d = canvas.getContext("2d");
  stage.appendChild(canvas);

  overlayEl = document.createElement("div");
  overlayEl.className = "snk-overlay";
  stage.appendChild(overlayEl);
  wrap.appendChild(stage);

  dpadWrapEl = document.createElement("div");
  dpadWrapEl.className = "snk-dpad";
  dpadWrapEl.innerHTML = `
    <button type="button" class="snk-pad-btn up" data-dir="up" aria-label="Arriba">▲</button>
    <button type="button" class="snk-pad-btn left" data-dir="left" aria-label="Izquierda">◀</button>
    <button type="button" class="snk-pad-btn down" data-dir="down" aria-label="Abajo">▼</button>
    <button type="button" class="snk-pad-btn right" data-dir="right" aria-label="Derecha">▶</button>
  `;
  dpadWrapEl.querySelectorAll("button").forEach((b) => {
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      queueDir(b.dataset.dir);
    });
  });
  wrap.appendChild(dpadWrapEl);
  renderDpad();

  ctx.body.appendChild(wrap);

  // Gestos swipe sobre el tablero
  let touchStart = null;
  stage.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    touchStart = { x: e.clientX, y: e.clientY };
  });
  stage.addEventListener("pointermove", (e) => {
    if (!touchStart) return;
    const dx = e.clientX - touchStart.x;
    const dy = e.clientY - touchStart.y;
    if (Math.hypot(dx, dy) < 18) return;
    if (Math.abs(dx) > Math.abs(dy)) queueDir(dx > 0 ? "right" : "left");
    else queueDir(dy > 0 ? "down" : "up");
    touchStart = { x: e.clientX, y: e.clientY };
  });
  const endSwipe = () => {
    touchStart = null;
  };
  stage.addEventListener("pointerup", endSwipe);
  stage.addEventListener("pointercancel", endSwipe);

  // Teclado PC
  const onKeyDown = (e) => {
    const map = {
      ArrowUp: "up",
      KeyW: "up",
      ArrowDown: "down",
      KeyS: "down",
      ArrowLeft: "left",
      KeyA: "left",
      ArrowRight: "right",
      KeyD: "right",
    };
    if (map[e.code]) {
      e.preventDefault();
      queueDir(map[e.code]);
    } else if (e.code === "Space") {
      e.preventDefault();
      if (phase === "playing") {
        phase = "paused";
        updateOverlay();
      } else if (phase === "paused") {
        phase = "playing";
        updateOverlay();
      } else if (phase === "over" || phase === "won") {
        resetGame(true);
      } else if (phase === "ready") {
        phase = "playing";
        updateOverlay();
      }
    }
  };
  window.addEventListener("keydown", onKeyDown);

  ctx.setTools([
    {
      label: "⏸",
      title: "Pausar / Reanudar",
      onClick: () => {
        if (phase === "playing") {
          phase = "paused";
          updateOverlay();
        } else if (phase === "paused") {
          phase = "playing";
          updateOverlay();
        }
        sfx.tap();
      },
    },
    {
      label: "↻",
      title: "Reiniciar partida",
      onClick: () => {
        sfx.tap();
        resetGame(false);
      },
    },
  ]);

  const onAutoPause = () => {
    if (phase === "playing") {
      phase = "paused";
      updateOverlay();
    }
  };
  const onVisChange = () => {
    if (document.hidden) onAutoPause();
  };
  const onNativeVis = (ev) => {
    if (ev.detail && ev.detail.visible === false) onAutoPause();
  };
  document.addEventListener("visibilitychange", onVisChange);
  window.addEventListener("mente:visibility", onNativeVis);

  resetGame(false);
  rafId = requestAnimationFrame(drawFrame);

  ctx.onCleanup?.(() => {
    mounted = false;
    cancelAnimationFrame(rafId);
    window.removeEventListener("keydown", onKeyDown);
    document.removeEventListener("visibilitychange", onVisChange);
    window.removeEventListener("mente:visibility", onNativeVis);
  });
}
