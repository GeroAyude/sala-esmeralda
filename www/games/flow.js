import { sfx } from "../core/audio.js";
import { hashSeed, mulberry32 } from "../core/rng.js";
import {
  consumeHintToken,
  getEquipped,
  getExtraState,
  getHintTokens,
  markLevelDone,
  setExtraState,
  spendRupees,
} from "../core/storage.js";
import { renderLevelStrip, showToast, showVictory } from "../core/hub.js";

const SVG_NS = "http://www.w3.org/2000/svg";

function createSvgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function buildFlowDotSvg(skinId, color, done) {
  if (skinId === "watercolor") {
    const doneRing = done
      ? `<circle cx="20" cy="20" r="16.8" fill="none" stroke="#FFFDF9" stroke-width="2" stroke-opacity="0.92"/>`
      : "";
    return `<svg class="fl-dot-svg fl-dot-svg-watercolor" viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true">
      <path d="M20 2.5 C27 1.8 34.8 6.4 36.8 13.8 C38.7 20.8 35.8 29.8 29.5 34.4 C23.2 38.9 13.6 38.2 7.8 32.5 C2.2 27 1.8 17.5 6.4 10.6 C10.2 5 14.8 3 20 2.5 Z" fill="${color}" fill-opacity="0.28"/>
      <path d="M20 5.6 C25.6 5.2 31.6 8.6 33.4 14.4 C35.2 20.1 33.1 27.2 28 31.2 C22.9 35.1 15.2 35.2 10.2 30.8 C5.3 26.5 4.8 18.8 8.2 12.9 C10.9 8.2 15.3 5.9 20 5.6 Z" fill="${color}" stroke="rgba(30,20,15,0.22)" stroke-width="1.2"/>
      <circle cx="20" cy="20" r="9.4" fill="none" stroke="rgba(255,255,255,0.42)" stroke-width="1.5"/>
      <path d="M14.2 13.5 C16.4 11.2 20.2 10.6 23.2 11.6" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="20" cy="20" r="2.8" fill="rgba(255,255,255,0.34)"/>
      ${doneRing}
    </svg>`;
  }
  if (skinId === "botanical") {
    const petals = [0, 72, 144, 216, 288]
      .map((deg) => {
        const rad = ((deg - 90) * Math.PI) / 180;
        const px = (20 + Math.cos(rad) * 8.2).toFixed(2);
        const py = (20 + Math.sin(rad) * 8.2).toFixed(2);
        return `<circle cx="${px}" cy="${py}" r="6.6" fill="${color}" stroke="rgba(28,42,24,0.28)" stroke-width="1.1"/>`;
      })
      .join("");
    const doneGlow = done
      ? `<circle cx="20" cy="20" r="17.2" fill="none" stroke="#FFFBEB" stroke-width="1.8" stroke-opacity="0.9"/>`
      : "";
    return `<svg class="fl-dot-svg fl-dot-svg-botanical" viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true">
      <path d="M7 29 C4.5 24 6.5 19.5 12 20.5 C11.5 25 9.8 27.8 7 29 Z" fill="#3E7C47" stroke="#22492A" stroke-width="0.9"/>
      <path d="M33 29 C35.5 24 33.5 19.5 28 20.5 C28.5 25 30.2 27.8 33 29 Z" fill="#3E7C47" stroke="#22492A" stroke-width="0.9"/>
      ${petals}
      <circle cx="20" cy="20" r="5.6" fill="#FEF3C7" stroke="#B45309" stroke-width="1.2"/>
      <circle cx="20" cy="20" r="2.5" fill="#F59E0B"/>
      ${doneGlow}
    </svg>`;
  }
  if (skinId === "pcb") {
    const doneRing = done
      ? `<circle cx="20" cy="20" r="18" fill="none" stroke="${color}" stroke-width="2" stroke-opacity="0.9"/>`
      : "";
    return `<svg class="fl-dot-svg fl-dot-svg-pcb" viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true">
      <polygon points="13.5,4 26.5,4 36,13.5 36,26.5 26.5,36 13.5,36 4,26.5 4,13.5" fill="#D4AF37" stroke="#8C6B14" stroke-width="1.6" stroke-linejoin="round"/>
      <circle cx="20" cy="20" r="12.6" fill="#F4D35E" stroke="#9A7616" stroke-width="0.9"/>
      <circle cx="20" cy="20" r="9.8" fill="#0F2117"/>
      <circle cx="20" cy="20" r="7.4" fill="${color}" stroke="${done ? "#FFFFFF" : "rgba(255,255,255,0.45)"}" stroke-width="${done ? "1.6" : "1"}"/>
      <circle cx="17.6" cy="17.4" r="2.1" fill="#FFFFFF" fill-opacity="0.82"/>
      ${doneRing}
    </svg>`;
  }
  return "";
}

const FLOW_COLORS = [
  "#E66E5A",
  "#42B883",
  "#4D9BE6",
  "#EEAB3F",
  "#8E7CC3",
  "#EB7A9E",
  "#2B5876",
  "#D96B27",
];

const FLOW_NAMES = [
  "Trama Suave",
  "Corriente Viva",
  "Nudo Pastel",
  "Circuito Ágil",
  "Senderos Unidos",
  "Puente de Color",
  "Red Serena",
  "Mosaico Infinito",
];

export const LEVELS = [
  {
    name: "Pulso Inicial",
    size: 5,
    pairs: [
      { color: "#E66E5A", a: [0, 2], b: [2, 2] },
      { color: "#42B883", a: [2, 1], b: [3, 1] },
      { color: "#4D9BE6", a: [3, 2], b: [2, 4] },
      { color: "#EEAB3F", a: [1, 4], b: [3, 3] },
    ],
  },
  {
    name: "Lazos Cruzados",
    size: 5,
    pairs: [
      { color: "#E66E5A", a: [2, 2], b: [0, 2] },
      { color: "#42B883", a: [1, 2], b: [1, 4] },
      { color: "#4D9BE6", a: [2, 4], b: [4, 4] },
      { color: "#EEAB3F", a: [4, 3], b: [4, 1] },
      { color: "#8E7CC3", a: [4, 0], b: [0, 0] },
    ],
  },
  {
    name: "Laberinto Suave",
    size: 5,
    pairs: [
      { color: "#E66E5A", a: [2, 4], b: [4, 3] },
      { color: "#42B883", a: [4, 2], b: [3, 1] },
      { color: "#4D9BE6", a: [3, 2], b: [1, 0] },
      { color: "#EEAB3F", a: [1, 1], b: [1, 4] },
      { color: "#8E7CC3", a: [0, 4], b: [0, 0] },
    ],
  },
  {
    name: "Espiral Pastel",
    size: 5,
    pairs: [
      { color: "#E66E5A", a: [4, 4], b: [1, 3] },
      { color: "#42B883", a: [1, 2], b: [2, 1] },
      { color: "#4D9BE6", a: [3, 1], b: [2, 3] },
      { color: "#EEAB3F", a: [3, 3], b: [4, 0] },
      { color: "#8E7CC3", a: [3, 0], b: [0, 0] },
    ],
  },
  {
    name: "Tablero 6×6 I",
    size: 6,
    pairs: [
      { color: "#E66E5A", a: [2, 4], b: [0, 1] },
      { color: "#42B883", a: [0, 2], b: [3, 5] },
      { color: "#4D9BE6", a: [4, 5], b: [3, 4] },
      { color: "#EEAB3F", a: [3, 3], b: [2, 0] },
      { color: "#8E7CC3", a: [3, 0], b: [4, 1] },
    ],
  },
  {
    name: "Tablero 6×6 II",
    size: 6,
    pairs: [
      { color: "#E66E5A", a: [0, 0], b: [2, 3] },
      { color: "#42B883", a: [2, 2], b: [3, 2] },
      { color: "#4D9BE6", a: [4, 2], b: [5, 2] },
      { color: "#EEAB3F", a: [5, 3], b: [4, 3] },
      { color: "#8E7CC3", a: [3, 3], b: [1, 4] },
      { color: "#EB7A9E", a: [1, 5], b: [0, 1] },
    ],
  },
  {
    name: "Circuito Largo",
    size: 6,
    pairs: [
      { color: "#E66E5A", a: [4, 4], b: [3, 3] },
      { color: "#42B883", a: [4, 3], b: [5, 5] },
      { color: "#4D9BE6", a: [4, 5], b: [0, 4] },
      { color: "#EEAB3F", a: [1, 4], b: [1, 2] },
      { color: "#8E7CC3", a: [1, 1], b: [2, 0] },
      { color: "#EB7A9E", a: [3, 0], b: [4, 1] },
    ],
  },
  {
    name: "Desafío Curado",
    size: 6,
    pairs: [
      { color: "#E66E5A", a: [1, 3], b: [0, 2] },
      { color: "#42B883", a: [1, 2], b: [4, 5] },
      { color: "#4D9BE6", a: [5, 5], b: [5, 0] },
      { color: "#EEAB3F", a: [4, 0], b: [3, 4] },
      { color: "#8E7CC3", a: [3, 3], b: [2, 0] },
      { color: "#EB7A9E", a: [1, 0], b: [2, 1] },
    ],
  },
];

function buildHamiltonianPath(size, rng) {
  let path = [];
  for (let r = 0; r < size; r++) {
    for (let i = 0; i < size; i++) {
      const c = r % 2 === 0 ? i : size - 1 - i;
      path.push([r, c]);
    }
  }
  const n = path.length;
  const steps = size * size * 18;
  for (let s = 0; s < steps; s++) {
    const fromHead = rng() < 0.5;
    const [er, ec] = fromHead ? path[0] : path[n - 1];
    const adjIndices = [];
    for (let i = 1; i < n - 1; i++) {
      const [r, c] = path[i];
      if (Math.abs(r - er) + Math.abs(c - ec) === 1) {
        if (fromHead && i > 1) adjIndices.push(i);
        else if (!fromHead && i < n - 2) adjIndices.push(i);
      }
    }
    if (!adjIndices.length) continue;
    const k = adjIndices[Math.floor(rng() * adjIndices.length)];
    if (fromHead) {
      // Invertir [0 .. k-1] conecta el extremo antiguo con path[k]
      const head = path.slice(0, k).reverse();
      path = head.concat(path.slice(k));
    } else {
      const tail = path.slice(k + 1).reverse();
      path = path.slice(0, k + 1).concat(tail);
    }
  }
  return path;
}

export function getLevel(idx) {
  if (idx < LEVELS.length) return LEVELS[idx];
  const size = idx < 20 ? (idx % 2 === 0 ? 5 : 6) : idx < 55 ? (idx % 3 === 0 ? 7 : 6) : idx % 3 === 0 ? 8 : 7;
  const targetPairs = size === 5 ? 5 : size === 6 ? 6 : size === 7 ? 7 : 8;
  const rng = mulberry32(hashSeed("flow", idx));
  const path = buildHamiltonianPath(size, rng);
  const total = path.length;

  let bestSegs = null;
  let bestScore = -1;
  for (let t = 0; t < 28; t++) {
    const lens = new Array(targetPairs).fill(3);
    let rem = total - targetPairs * 3;
    while (rem > 0) {
      const j = Math.floor(rng() * targetPairs);
      if (lens[j] < Math.ceil(total / targetPairs) + 5) {
        lens[j]++;
        rem--;
      }
    }
    const segs = [];
    let pos = 0;
    let score = 0;
    for (let i = 0; i < targetPairs; i++) {
      const a = path[pos];
      const b = path[pos + lens[i] - 1];
      const dist = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
      if (dist >= 2) score += 2;
      segs.push({ a, b, cells: path.slice(pos, pos + lens[i]) });
      pos += lens[i];
    }
    if (score > bestScore) {
      bestScore = score;
      bestSegs = segs;
    }
  }

  return {
    name: `${FLOW_NAMES[idx % FLOW_NAMES.length]} ${size}×${size}`,
    size,
    pairs: bestSegs.map((s, i) => ({
      color: FLOW_COLORS[i % FLOW_COLORS.length],
      a: s.a,
      b: s.b,
    })),
    solution: bestSegs.map((s) => s.cells.map(([r, c]) => [r, c])),
  };
}

const SOLVED_CACHE = new Map();

function solveCuratedFlow(lvl, cacheKey) {
  if (lvl.solution) return lvl.solution;
  if (SOLVED_CACHE.has(cacheKey)) return SOLVED_CACHE.get(cacheKey);
  const n = lvl.size;
  const total = n * n;
  const grid = new Int8Array(total).fill(-1);
  const pairs = lvl.pairs;
  pairs.forEach((p, idx) => {
    grid[p.a[0] * n + p.a[1]] = idx;
    grid[p.b[0] * n + p.b[1]] = idx;
  });
  const order = pairs
    .map((p, idx) => ({ idx, d: Math.abs(p.a[0] - p.b[0]) + Math.abs(p.a[1] - p.b[1]) }))
    .sort((x, y) => x.d - y.d)
    .map((x) => x.idx);
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const sol = Array.from({ length: pairs.length }, () => []);
  let steps = 0;
  const MAX_STEPS = 120000;

  function dfs(ordIdx, r, c, curPath, filled) {
    if (++steps > MAX_STEPS) return false;
    const pi = order[ordIdx];
    const [tr, tc] = pairs[pi].b;
    if (Math.abs(r - tr) + Math.abs(c - tc) === 1) {
      curPath.push([tr, tc]);
      sol[pi] = curPath.map((pt) => [pt[0], pt[1]]);
      let ok = false;
      if (ordIdx + 1 === order.length) {
        ok = filled === total;
      } else {
        const nextP = pairs[order[ordIdx + 1]];
        ok = dfs(ordIdx + 1, nextP.a[0], nextP.a[1], [[nextP.a[0], nextP.a[1]]], filled);
      }
      if (ok) return true;
      curPath.pop();
    }
    const cands = [];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;
      if (grid[nr * n + nc] !== -1) continue;
      cands.push([nr, nc, Math.abs(nr - tr) + Math.abs(nc - tc)]);
    }
    cands.sort((a, b) => a[2] - b[2]);
    for (const [nr, nc] of cands) {
      grid[nr * n + nc] = pi;
      curPath.push([nr, nc]);
      if (dfs(ordIdx, nr, nc, curPath, filled + 1)) return true;
      curPath.pop();
      grid[nr * n + nc] = -1;
    }
    return false;
  }

  const first = pairs[order[0]];
  const ok = dfs(0, first.a[0], first.a[1], [[first.a[0], first.a[1]]], pairs.length * 2);
  const result = ok ? sol : null;
  SOLVED_CACHE.set(cacheKey, result);
  return result;
}

export function mountFlow(ctx) {
  let lvlIdx = Math.max(0, ctx.initialLevel || 0);
  let activeLvl = null;
  let paths = [];
  let history = [];
  let activePair = null;
  let dragging = false;
  let boardEl = null;
  let pipeSvg = null;
  let activeSkin = "classic";

  function spawnPcbSparks(r, c, pairColor, count = 6) {
    if (activeSkin !== "pcb" || !boardEl) return;
    const cellEl = boardEl.querySelector(`.fl-cell[data-r="${r}"][data-c="${c}"]`);
    if (!cellEl) return;
    const cx = cellEl.offsetLeft + cellEl.offsetWidth / 2;
    const cy = cellEl.offsetTop + cellEl.offsetHeight / 2;
    const sparkPalette = ["#FFE066", "#FF9F1C", "#FFF7CC", pairColor];
    for (let i = 0; i < count; i++) {
      const spark = document.createElement("span");
      spark.className = "pcb-spark";
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
      const dist = 14 + Math.random() * 18;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist;
      const deg = Math.round((angle * 180) / Math.PI);
      const color = sparkPalette[i % sparkPalette.length];
      spark.style.left = `${cx}px`;
      spark.style.top = `${cy}px`;
      spark.style.setProperty("--dx", `${dx.toFixed(1)}px`);
      spark.style.setProperty("--dy", `${dy.toFixed(1)}px`);
      spark.style.setProperty("--spark-rot", `${deg}deg`);
      spark.style.setProperty("--spark-color", color);
      const cleanup = () => spark.remove();
      spark.addEventListener("animationend", cleanup, { once: true });
      setTimeout(cleanup, 550);
      boardEl.appendChild(spark);
    }
  }

  function pushHistory() {
    history.push(paths.map((p) => p.map(([r, c]) => [r, c])));
    if (history.length > 30) history.shift();
  }

  function saveWip() {
    if (ctx.isDaily) return;
    setExtraState("flow_wip", {
      lvlIdx,
      paths: paths.map((p) => p.map(([r, c]) => [r, c])),
    });
  }

  function clearWip() {
    setExtraState("flow_wip", { lvlIdx: -1 });
  }

  function initLevel(idx, resetWip = false) {
    lvlIdx = Math.max(0, idx);
    activeLvl = getLevel(lvlIdx);
    paths = activeLvl.pairs.map(() => []);
    if (!resetWip && !ctx.isDaily) {
      const wip = getExtraState("flow_wip", { lvlIdx: -1 });
      if (wip.lvlIdx === lvlIdx && Array.isArray(wip.paths) && wip.paths.length === activeLvl.pairs.length) {
        paths = wip.paths.map((p) =>
          Array.isArray(p)
            ? p.filter((pt) => Array.isArray(pt) && pt.length === 2 && pt[0] >= 0 && pt[0] < activeLvl.size && pt[1] >= 0 && pt[1] < activeLvl.size)
            : []
        );
      }
    }
    history = [];
    activePair = null;
    dragging = false;
    ctx.setMeta(`Tablero ${lvlIdx + 1}: ${activeLvl.name}`);
    render();
  }

  function endpointAt(r, c) {
    const lvl = activeLvl;
    for (let i = 0; i < lvl.pairs.length; i++) {
      const p = lvl.pairs[i];
      if ((p.a[0] === r && p.a[1] === c) || (p.b[0] === r && p.b[1] === c)) return i;
    }
    return -1;
  }

  function cellOwner(r, c) {
    for (let i = 0; i < paths.length; i++) {
      if (paths[i].some(([pr, pc]) => pr === r && pc === c)) return i;
    }
    return -1;
  }

  function isPairComplete(pi) {
    const path = paths[pi];
    if (path.length < 2) return false;
    const p = activeLvl.pairs[pi];
    const [r0, c0] = path[0];
    const [r1, c1] = path[path.length - 1];
    return (
      (r0 === p.a[0] && c0 === p.a[1] && r1 === p.b[0] && c1 === p.b[1]) ||
      (r0 === p.b[0] && c0 === p.b[1] && r1 === p.a[0] && c1 === p.a[1])
    );
  }

  function checkWin() {
    const lvl = activeLvl;
    const allPaired = lvl.pairs.every((_, i) => isPairComplete(i));
    if (!allPaired) return false;
    const covered = paths.reduce((acc, p) => acc + p.length, 0);
    if (covered === lvl.size * lvl.size) {
      clearWip();
      markLevelDone("flow", lvlIdx, ctx.isDaily);
      showVictory({
        emoji: "🌈",
        title: `¡Tablero ${lvlIdx + 1} conectado!`,
        msg: "Uniste todos los colores usando todo el tablero.",
        nextLabel: "Siguiente tablero →",
        onNext: () => initLevel(lvlIdx + 1),
        onHub: ctx.onExit,
      });
      return true;
    }
    return false;
  }

  function tryPushCell(r, c) {
    if (activePair === null) return false;
    const path = paths[activePair];
    if (!path.length) return false;
    const [lr, lc] = path[path.length - 1];
    if (lr === r && lc === c) return false;
    if (Math.abs(lr - r) + Math.abs(lc - c) !== 1) return false;

    const existingIdx = path.findIndex(([pr, pc]) => pr === r && pc === c);
    if (existingIdx >= 0) {
      paths[activePair] = path.slice(0, existingIdx + 1);
      sfx.tap();
      return true;
    }

    if (isPairComplete(activePair)) return false;

    const endIdx = endpointAt(r, c);
    if (endIdx !== -1 && endIdx !== activePair) return false;

    const owner = cellOwner(r, c);
    if (owner !== -1 && owner !== activePair) {
      if (isPairComplete(owner)) return false;
      const cutPos = paths[owner].findIndex(([pr, pc]) => pr === r && pc === c);
      if (cutPos >= 0) paths[owner] = paths[owner].slice(0, cutPos);
    }

    path.push([r, c]);
    const completedNow = isPairComplete(activePair);
    if (activeSkin === "pcb") {
      spawnPcbSparks(r, c, activeLvl.pairs[activePair].color, completedNow ? 9 : 6);
    }
    if (completedNow) sfx.clear(1);
    else sfx.note(path.length);
    return true;
  }

  function stepInto(r, c) {
    if (activePair === null) return;
    const path = paths[activePair];
    if (!path.length) return;
    const [lr, lc] = path[path.length - 1];
    const dr = Math.abs(lr - r);
    const dc = Math.abs(lc - c);
    if (dr === 0 && dc === 0) return;

    let changed = false;
    if (dr + dc === 1) {
      changed = tryPushCell(r, c);
    } else if ((dr === 0 && dc > 1 && dc <= 4) || (dc === 0 && dr > 1 && dr <= 4)) {
      // Interpolación ortogonal rápida para swipes veloces en pantalla táctil
      const stepR = Math.sign(r - lr);
      const stepC = Math.sign(c - lc);
      const steps = Math.max(dr, dc);
      for (let s = 1; s <= steps; s++) {
        if (!tryPushCell(lr + stepR * s, lc + stepC * s)) break;
        changed = true;
      }
    } else if (dr === 1 && dc === 1 && !isPairComplete(activePair)) {
      // Puente suave en diagonales rápidas para tacto móvil fluido (sin cortar pares ya completos)
      const targetEp = endpointAt(r, c);
      const targetOwner = cellOwner(r, c);
      const targetBlocked =
        (targetEp !== -1 && targetEp !== activePair) ||
        (targetOwner !== -1 && targetOwner !== activePair && isPairComplete(targetOwner));
      if (!targetBlocked) {
        const cands = [[lr, c], [r, lc]];
        for (const [mr, mc] of cands) {
          const ep = endpointAt(mr, mc);
          if ((ep === -1 || ep === activePair) && cellOwner(mr, mc) === -1) {
            if (tryPushCell(mr, mc)) {
              tryPushCell(r, c);
              changed = true;
              break;
            }
          }
        }
      }
    }
    if (changed) paintBoard();
  }

  function paintBoard() {
    const lvl = activeLvl;
    const skinId = activeSkin;
    const cells = boardEl.querySelectorAll(".fl-cell");
    for (let r = 0; r < lvl.size; r++) {
      for (let c = 0; c < lvl.size; c++) {
        const cell = cells[r * lvl.size + c];
        cell.innerHTML = "";
        const owner = cellOwner(r, c);
        const ownerColor = owner !== -1 ? lvl.pairs[owner].color : "";
        cell.classList.toggle("occupied", owner !== -1);
        if (ownerColor) cell.style.setProperty("--fl-pair-color", ownerColor);
        else cell.style.removeProperty("--fl-pair-color");

        if (skinId === "classic") {
          cell.style.background = owner !== -1 ? `${ownerColor}22` : "var(--card)";
        } else {
          cell.style.background = "";
        }

        const ep = endpointAt(r, c);
        if (ep !== -1) {
          const dot = document.createElement("div");
          const done = isPairComplete(ep);
          const color = lvl.pairs[ep].color;
          dot.className = skinId === "classic"
            ? `fl-dot ${done ? "done" : ""}`
            : `fl-dot fl-dot-${skinId}${done ? " done" : ""}`;
          dot.style.setProperty("--fl-pair-color", color);
          if (skinId === "classic") {
            dot.style.background = color;
          } else {
            dot.innerHTML = buildFlowDotSvg(skinId, color, done);
          }
          cell.appendChild(dot);
        }
      }
    }
    if (pipeSvg) {
      pipeSvg.innerHTML = "";
      if (skinId === "watercolor") {
        const defs = createSvgEl("defs");
        const filter = createSvgEl("filter", {
          id: "fl-wc-brush",
          filterUnits: "userSpaceOnUse",
          x: -1,
          y: -1,
          width: lvl.size + 2,
          height: lvl.size + 2,
        });
        filter.appendChild(
          createSvgEl("feTurbulence", {
            type: "fractalNoise",
            baseFrequency: "1.6",
            numOctaves: "2",
            seed: "7",
            result: "wcNoise",
          })
        );
        filter.appendChild(
          createSvgEl("feDisplacementMap", {
            in: "SourceGraphic",
            in2: "wcNoise",
            scale: "0.075",
            xChannelSelector: "R",
            yChannelSelector: "G",
          })
        );
        defs.appendChild(filter);
        pipeSvg.appendChild(defs);
      }

      if (skinId !== "classic") {
        const tintOpacity = skinId === "pcb" ? "0.13" : "0.15";
        paths.forEach((p, pi) => {
          const color = lvl.pairs[pi].color;
          for (const [r, c] of p) {
            pipeSvg.appendChild(
              createSvgEl("rect", {
                x: c + 0.06,
                y: r + 0.06,
                width: 0.88,
                height: 0.88,
                rx: skinId === "pcb" ? 0.12 : 0.18,
                fill: color,
                "fill-opacity": tintOpacity,
              })
            );
          }
        });
      }

      paths.forEach((p, pi) => {
        if (p.length < 2) return;
        const color = lvl.pairs[pi].color;
        const done = isPairComplete(pi);
        const d = p.map(([r, c], i) => `${i === 0 ? "M" : "L"} ${c + 0.5} ${r + 0.5}`).join(" ");

        if (skinId === "watercolor") {
          pipeSvg.appendChild(
            createSvgEl("path", {
              d,
              fill: "none",
              stroke: color,
              "stroke-width": "0.54",
              "stroke-opacity": "0.24",
              "stroke-linecap": "round",
              "stroke-linejoin": "round",
              filter: "url(#fl-wc-brush)",
            })
          );
          pipeSvg.appendChild(
            createSvgEl("path", {
              d,
              fill: "none",
              stroke: color,
              "stroke-width": "0.33",
              "stroke-opacity": "0.88",
              "stroke-linecap": "round",
              "stroke-linejoin": "round",
              filter: "url(#fl-wc-brush)",
            })
          );
          pipeSvg.appendChild(
            createSvgEl("path", {
              d,
              fill: "none",
              stroke: "#FFFFFF",
              "stroke-width": "0.08",
              "stroke-opacity": "0.28",
              "stroke-linecap": "round",
              "stroke-linejoin": "round",
            })
          );
        } else if (skinId === "botanical") {
          pipeSvg.appendChild(
            createSvgEl("path", {
              d,
              fill: "none",
              stroke: "#2B5B35",
              "stroke-width": "0.33",
              "stroke-opacity": "0.82",
              "stroke-linecap": "round",
              "stroke-linejoin": "round",
            })
          );
          pipeSvg.appendChild(
            createSvgEl("path", {
              d,
              fill: "none",
              stroke: color,
              "stroke-width": "0.19",
              "stroke-opacity": "0.96",
              "stroke-linecap": "round",
              "stroke-linejoin": "round",
            })
          );
          pipeSvg.appendChild(
            createSvgEl("path", {
              d,
              fill: "none",
              stroke: "#FFFFFF",
              "stroke-width": "0.045",
              "stroke-opacity": "0.34",
              "stroke-linecap": "round",
              "stroke-linejoin": "round",
            })
          );
          for (let k = 0; k < p.length - 1; k++) {
            const [r0, c0] = p[k];
            const [r1, c1] = p[k + 1];
            const mx = (c0 + c1) / 2 + 0.5;
            const my = (r0 + r1) / 2 + 0.5;
            const deg = (Math.atan2(r1 - r0, c1 - c0) * 180) / Math.PI;
            const side = (k + pi) % 2 === 0 ? 1 : -1;
            const g = createSvgEl("g", {
              class: "fl-vine-leaf",
              transform: `translate(${mx.toFixed(3)} ${my.toFixed(3)}) rotate(${(deg + side * 44).toFixed(1)})`,
            });
            g.appendChild(
              createSvgEl("path", {
                d: "M 0 0 C 0.07 -0.13 0.22 -0.13 0.28 0 C 0.22 0.13 0.07 0.13 0 0 Z",
                fill: "#4F9150",
                stroke: "#214B29",
                "stroke-width": "0.025",
              })
            );
            g.appendChild(
              createSvgEl("line", {
                x1: "0.03",
                y1: "0",
                x2: "0.23",
                y2: "0",
                stroke: "#A7E3A0",
                "stroke-width": "0.018",
                "stroke-linecap": "round",
              })
            );
            if (k % 2 === 1) {
              g.appendChild(
                createSvgEl("circle", {
                  cx: "0.09",
                  cy: (-side * 0.11).toFixed(2),
                  r: "0.044",
                  fill: color,
                  stroke: "#FFFFFF",
                  "stroke-width": "0.015",
                })
              );
            }
            pipeSvg.appendChild(g);
          }
        } else if (skinId === "pcb") {
          pipeSvg.appendChild(
            createSvgEl("path", {
              d,
              fill: "none",
              stroke: "#B85D1F",
              "stroke-width": "0.38",
              "stroke-linecap": "round",
              "stroke-linejoin": "bevel",
            })
          );
          pipeSvg.appendChild(
            createSvgEl("path", {
              d,
              fill: "none",
              stroke: "#F4A261",
              "stroke-width": "0.28",
              "stroke-linecap": "round",
              "stroke-linejoin": "bevel",
            })
          );
          pipeSvg.appendChild(
            createSvgEl("path", {
              d,
              fill: "none",
              stroke: color,
              "stroke-width": "0.15",
              "stroke-linecap": "round",
              "stroke-linejoin": "bevel",
            })
          );
          if (done) {
            pipeSvg.appendChild(
              createSvgEl("path", {
                d,
                fill: "none",
                stroke: "#FFFFFF",
                "stroke-width": "0.042",
                "stroke-opacity": "0.55",
                "stroke-linecap": "round",
                "stroke-linejoin": "bevel",
              })
            );
          }
          for (let k = 1; k < p.length - 1; k++) {
            const [rPrev, cPrev] = p[k - 1];
            const [rCur, cCur] = p[k];
            const [rNext, cNext] = p[k + 1];
            const isCorner = rCur - rPrev !== rNext - rCur || cCur - cPrev !== cNext - cCur;
            if (!isCorner) continue;
            pipeSvg.appendChild(
              createSvgEl("circle", {
                cx: cCur + 0.5,
                cy: rCur + 0.5,
                r: "0.13",
                fill: "#D4AF37",
                stroke: "#7C5B10",
                "stroke-width": "0.028",
              })
            );
            pipeSvg.appendChild(
              createSvgEl("circle", {
                cx: cCur + 0.5,
                cy: rCur + 0.5,
                r: "0.058",
                fill: color,
              })
            );
          }
        } else {
          pipeSvg.appendChild(
            createSvgEl("path", {
              d,
              fill: "none",
              stroke: color,
              "stroke-width": "0.34",
              "stroke-linecap": "round",
              "stroke-linejoin": "round",
            })
          );
        }
      });
    }
    const noteEl = ctx.body.querySelector(".game-note");
    if (noteEl) {
      const doneCount = lvl.pairs.filter((_, i) => isPairComplete(i)).length;
      const covered = paths.reduce((acc, p) => acc + p.length, 0);
      const pct = Math.round((covered / (lvl.size * lvl.size)) * 100);
      noteEl.textContent = `Pares: ${doneCount}/${lvl.pairs.length} · Tablero cubierto: ${pct}%`;
    }
  }

  function render() {
    const lvl = activeLvl;
    const body = ctx.body;
    body.innerHTML = "";
    activeSkin = getEquipped("flowSkin") || "classic";

    renderLevelStrip(body, "flow", Infinity, lvlIdx, initLevel);

    const note = document.createElement("div");
    note.className = "game-note";
    note.textContent = "Deslizá el dedo para unir cada par de color cubriendo todo el tablero.";
    body.appendChild(note);

    boardEl = document.createElement("div");
    boardEl.className = `fl-board skin-${activeSkin}`;
    boardEl.dataset.flSkin = activeSkin;
    boardEl.style.gridTemplateColumns = `repeat(${lvl.size}, 1fr)`;
    if (lvl.size >= 7) boardEl.style.gap = "3px";

    pipeSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    pipeSvg.setAttribute("viewBox", `0 0 ${lvl.size} ${lvl.size}`);
    pipeSvg.setAttribute("class", "fl-pipe-svg");
    boardEl.appendChild(pipeSvg);

    for (let r = 0; r < lvl.size; r++) {
      for (let c = 0; c < lvl.size; c++) {
        const cell = document.createElement("div");
        cell.className = "fl-cell";
        if (lvl.size >= 7) cell.style.borderRadius = "7px";
        cell.dataset.r = String(r);
        cell.dataset.c = String(c);
        boardEl.appendChild(cell);
      }
    }

    const onMove = (ev) => {
      if (!dragging || activePair === null) return;
      const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest(".fl-cell");
      if (!el) return;
      stepInto(Number(el.dataset.r), Number(el.dataset.c));
    };

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      activePair = null;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);
      saveWip();
      checkWin();
    };

    const attachDrag = () => {
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", endDrag);
      window.addEventListener("pointercancel", endDrag);
    };

    boardEl.addEventListener("pointerdown", (ev) => {
      const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest(".fl-cell");
      if (!el) return;
      const r = Number(el.dataset.r);
      const c = Number(el.dataset.c);
      const ep = endpointAt(r, c);
      if (ep !== -1) {
        pushHistory();
        activePair = ep;
        paths[ep] = [[r, c]];
        dragging = true;
        attachDrag();
        sfx.tap();
        paintBoard();
        return;
      }
      const owner = cellOwner(r, c);
      if (owner !== -1) {
        pushHistory();
        activePair = owner;
        const idx = paths[owner].findIndex(([pr, pc]) => pr === r && pc === c);
        paths[owner] = paths[owner].slice(0, idx + 1);
        dragging = true;
        attachDrag();
        sfx.tap();
        paintBoard();
      }
    });

    body.appendChild(boardEl);
    paintBoard();
  }

  function giveHint() {
    const sol = solveCuratedFlow(activeLvl, lvlIdx);
    if (!sol) {
      showToast("No se pudo calcular pista para este tablero");
      return;
    }
    let targetIdx = -1;
    for (let i = 0; i < activeLvl.pairs.length; i++) {
      if (!isPairComplete(i)) {
        targetIdx = i;
        break;
      }
    }
    if (targetIdx === -1) {
      for (let i = 0; i < activeLvl.pairs.length; i++) {
        const cur = paths[i];
        const want = sol[i];
        if (!want || cur.length !== want.length || cur.some(([r, c], k) => r !== want[k][0] || c !== want[k][1])) {
          targetIdx = i;
          break;
        }
      }
    }
    if (targetIdx === -1) return;
    const usedToken = consumeHintToken();
    if (!usedToken && !spendRupees(100)) {
      sfx.error();
      showToast("Necesitás 1 pista de la tienda o 100 rupias");
      return;
    }
    pushHistory();
    const hintPath = sol[targetIdx].map(([r, c]) => [r, c]);
    const occupied = new Set(hintPath.map(([r, c]) => `${r},${c}`));
    for (let i = 0; i < paths.length; i++) {
      if (i === targetIdx) continue;
      if (paths[i].some(([r, c]) => occupied.has(`${r},${c}`))) {
        paths[i] = [];
      }
    }
    paths[targetIdx] = hintPath;
    saveWip();
    sfx.clear(2);
    showToast(usedToken ? `✦ Cable conectado (quedan ${getHintTokens()} pistas)` : "✦ Cable conectado (-100 rupias)");
    paintBoard();
    checkWin();
  }

  ctx.setTools([
    {
      label: "✦",
      title: "Pista (usa 1 pista o 100 rupias)",
      onClick: giveHint,
    },
    {
      label: "↩",
      title: "Deshacer trazo",
      onClick: () => {
        if (!history.length) return showToast("Nada para deshacer");
        paths = history.pop();
        saveWip();
        sfx.tap();
        paintBoard();
      },
    },
    {
      label: "↻",
      title: "Reiniciar tablero",
      onClick: () => {
        clearWip();
        sfx.tap();
        initLevel(lvlIdx, true);
      },
    },
  ]);

  initLevel(lvlIdx);
}
