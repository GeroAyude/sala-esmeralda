import { sfx } from "../core/audio.js";
import { hashSeed, mulberry32 } from "../core/rng.js";
import { consumeHintToken, getExtraState, getHintTokens, markLevelDone, setExtraState, spendRupees } from "../core/storage.js";
import { renderLevelStrip, showToast, showVictory } from "../core/hub.js";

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
      const cutPos = paths[owner].findIndex(([pr, pc]) => pr === r && pc === c);
      if (cutPos >= 0) paths[owner] = paths[owner].slice(0, cutPos);
    }

    path.push([r, c]);
    if (isPairComplete(activePair)) sfx.clear(1);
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
      // Puente suave en diagonales rápidas para tacto móvil fluido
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
    if (changed) paintBoard();
  }

  function paintBoard() {
    const lvl = activeLvl;
    const cells = boardEl.querySelectorAll(".fl-cell");
    for (let r = 0; r < lvl.size; r++) {
      for (let c = 0; c < lvl.size; c++) {
        const cell = cells[r * lvl.size + c];
        cell.innerHTML = "";
        cell.style.background = "var(--card)";
        const owner = cellOwner(r, c);
        if (owner !== -1) {
          cell.style.background = `${lvl.pairs[owner].color}22`;
        }
        const ep = endpointAt(r, c);
        if (ep !== -1) {
          const dot = document.createElement("div");
          const done = isPairComplete(ep);
          dot.className = `fl-dot ${done ? "done" : ""}`;
          dot.style.background = lvl.pairs[ep].color;
          cell.appendChild(dot);
        }
      }
    }
    if (pipeSvg) {
      pipeSvg.innerHTML = "";
      paths.forEach((p, pi) => {
        if (p.length < 2) return;
        const d = p.map(([r, c], i) => `${i === 0 ? "M" : "L"} ${c + 0.5} ${r + 0.5}`).join(" ");
        const el = document.createElementNS("http://www.w3.org/2000/svg", "path");
        el.setAttribute("d", d);
        el.setAttribute("fill", "none");
        el.setAttribute("stroke", lvl.pairs[pi].color);
        el.setAttribute("stroke-width", "0.34");
        el.setAttribute("stroke-linecap", "round");
        el.setAttribute("stroke-linejoin", "round");
        pipeSvg.appendChild(el);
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

    renderLevelStrip(body, "flow", Infinity, lvlIdx, initLevel);

    const note = document.createElement("div");
    note.className = "game-note";
    note.textContent = "Deslizá el dedo para unir cada par de color cubriendo todo el tablero.";
    body.appendChild(note);

    boardEl = document.createElement("div");
    boardEl.className = "fl-board";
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
    if (!usedToken && !spendRupees(10)) {
      sfx.error();
      showToast("Necesitás 1 pista de la tienda o 10 rupias");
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
    showToast(usedToken ? `✦ Cable conectado (quedan ${getHintTokens()} pistas)` : "✦ Cable conectado (-10 rupias)");
    paintBoard();
    checkWin();
  }

  ctx.setTools([
    {
      label: "✦",
      title: "Pista (usa 1 pista o 10 rupias)",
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
