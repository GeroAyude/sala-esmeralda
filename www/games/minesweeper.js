import { sfx } from "../core/audio.js";
import {
  addRupees,
  consumeHintToken,
  getEquipped,
  getExtraState,
  getHintTokens,
  getRupees,
  markLevelDone,
  setExtraState,
  spendRupees,
} from "../core/storage.js";
import { RUPEE_SVG } from "../core/rupees.js";
import { showToast, showVictory } from "../core/hub.js";

const MS_GARDEN_MUSHROOM_SVG = `<svg class="ms-ico ms-ico-mine" viewBox="0 0 24 24" width="76%" height="76%" fill="none" aria-hidden="true"><ellipse cx="12" cy="20.5" rx="6" ry="1.8" fill="#1F2937" fill-opacity="0.22"/><path d="M9.5 12.5 C9.2 16 8.8 18.8 10 20 C11 20.8 13 20.8 14 20 C15.2 18.8 14.8 16 14.5 12.5 Z" fill="#F6E9D2" stroke="#6B4F35" stroke-width="1.4" stroke-linejoin="round"/><path d="M4 13 C4 7.4 7.6 3.5 12 3.5 C16.4 3.5 20 7.4 20 13 C17.5 14.4 6.5 14.4 4 13 Z" fill="#E11D48" stroke="#7F1D1D" stroke-width="1.4" stroke-linejoin="round"/><circle cx="9" cy="8.2" r="1.5" fill="#FFFDF9"/><circle cx="14.8" cy="7.4" r="1.35" fill="#FFFDF9"/><circle cx="12.2" cy="10.8" r="1.15" fill="#FFFDF9"/><circle cx="6.8" cy="11.2" r="0.95" fill="#FFFDF9"/><circle cx="17.2" cy="10.9" r="0.95" fill="#FFFDF9"/></svg>`;

const MS_GARDEN_BEE_SVG = `<svg class="ms-ico ms-ico-boom" viewBox="0 0 24 24" width="78%" height="78%" fill="none" aria-hidden="true"><ellipse cx="9.2" cy="7.6" rx="3.4" ry="2.2" transform="rotate(-24 9.2 7.6)" fill="#E0F2FE" fill-opacity="0.92" stroke="#0369A1" stroke-width="1.1"/><ellipse cx="14.8" cy="7.6" rx="3.4" ry="2.2" transform="rotate(24 14.8 7.6)" fill="#E0F2FE" fill-opacity="0.92" stroke="#0369A1" stroke-width="1.1"/><ellipse cx="12" cy="14" rx="6.6" ry="4.7" fill="#FACC15" stroke="#1E1B18" stroke-width="1.5"/><path d="M9.6 9.6 V18.4 M13.2 9.4 V18.6" stroke="#1E1B18" stroke-width="1.9"/><polygon points="18.4,14 21.6,13.2 21.6,14.8" fill="#1E1B18"/><circle cx="7.4" cy="13" r="1" fill="#1E1B18"/><path d="M6.2 10.6 L4.6 8.6 M7.8 10.2 L7.2 8" stroke="#1E1B18" stroke-width="1.2" stroke-linecap="round"/></svg>`;

const MS_GARDEN_FLAG_SVG = `<svg class="ms-ico ms-ico-flag" viewBox="0 0 24 24" width="76%" height="76%" fill="none" aria-hidden="true"><path d="M12 20.5 V11.5" stroke="#3F6212" stroke-width="2" stroke-linecap="round"/><path d="M12 17.5 C9.2 17.2 7.8 15.6 7.5 14 C9.5 14 11.2 15.2 12 17.5 Z" fill="#65A30D" stroke="#365314" stroke-width="1"/><path d="M12 16.5 C14.8 16.2 16.2 14.6 16.5 13 C14.5 13 12.8 14.2 12 16.5 Z" fill="#65A30D" stroke="#365314" stroke-width="1"/><circle cx="12" cy="5.4" r="2.4" fill="#FFFDF7" stroke="#92400E" stroke-width="1"/><circle cx="15.4" cy="7.8" r="2.4" fill="#FFFDF7" stroke="#92400E" stroke-width="1"/><circle cx="14.1" cy="11.6" r="2.4" fill="#FFFDF7" stroke="#92400E" stroke-width="1"/><circle cx="9.9" cy="11.6" r="2.4" fill="#FFFDF7" stroke="#92400E" stroke-width="1"/><circle cx="8.6" cy="7.8" r="2.4" fill="#FFFDF7" stroke="#92400E" stroke-width="1"/><circle cx="12" cy="8.9" r="2.5" fill="#F59E0B" stroke="#92400E" stroke-width="1.1"/></svg>`;

const MS_GARDEN_WRONG_SVG = `<svg class="ms-ico ms-ico-wrong" viewBox="0 0 24 24" width="68%" height="68%" fill="none" aria-hidden="true"><path d="M6 6 L18 18 M18 6 L6 18" stroke="#DC2626" stroke-width="2.6" stroke-linecap="round"/></svg>`;

const MS_NOTEBOOK_FLAG_SVG = `<svg class="ms-ico ms-ico-flag" viewBox="0 0 24 24" width="76%" height="76%" fill="none" aria-hidden="true"><path d="M7.5 20.2 C7.8 14.5 7.4 9 7.9 4.2" stroke="#1D4ED8" stroke-width="1.9" stroke-linecap="round"/><path d="M5.2 20.4 C7.4 19.8 10 20 11.8 20.3" stroke="#1D4ED8" stroke-width="1.6" stroke-linecap="round"/><path d="M8.1 4.8 C11.8 4.4 15.4 6.2 18.8 7.8 C15.2 9.4 11.7 11.4 8 12.1 Z" fill="#DC2626" fill-opacity="0.22" stroke="#DC2626" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.2 6.8 L14.8 8.2 M9.8 9.4 L13.4 9.1" stroke="#DC2626" stroke-width="1.2" stroke-linecap="round"/></svg>`;

const MS_NOTEBOOK_MINE_SVG = `<svg class="ms-ico ms-ico-mine" viewBox="0 0 24 24" width="76%" height="76%" fill="none" aria-hidden="true"><path d="M12.2 6.8 C15.4 6.6 17.5 9.2 17.3 12.3 C17.1 15.5 14.8 17.6 11.8 17.4 C8.7 17.2 6.6 14.9 6.8 11.8 C7 8.9 9.2 7 12.2 6.8 Z" fill="#1D4ED8" fill-opacity="0.16" stroke="#1D4ED8" stroke-width="1.8" stroke-linecap="round"/><path d="M12 3.2 L12.3 6.5 M12.2 17.6 L11.9 20.8 M3.3 12.1 L6.6 11.9 M17.5 12.2 L20.7 12 M5.9 6.1 L8.2 8.2 M15.9 15.9 L18.2 18.1 M18.1 5.8 L15.7 8.2 M8.1 15.8 L5.7 18.3" stroke="#1D4ED8" stroke-width="1.7" stroke-linecap="round"/><path d="M9.6 10.6 C10.4 9.7 11.5 9.6 12.2 10.1" stroke="#1D4ED8" stroke-width="1.3" stroke-linecap="round"/></svg>`;

const MS_NOTEBOOK_BOOM_SVG = `<svg class="ms-ico ms-ico-boom" viewBox="0 0 24 24" width="80%" height="80%" fill="none" aria-hidden="true"><path d="M12 2.8 L14 8.2 L19.8 5.4 L16.2 10.6 L21.4 13 L15.8 14.6 L18.4 20.2 L13 16.6 L10.6 21.4 L9.6 15.8 L3.8 18.2 L7.6 13.2 L2.8 10.4 L8.4 9.4 L6.4 4 L10.8 7.8 Z" fill="#DC2626" fill-opacity="0.24" stroke="#DC2626" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.2" fill="#DC2626"/></svg>`;

const MS_NOTEBOOK_WRONG_SVG = `<svg class="ms-ico ms-ico-wrong" viewBox="0 0 24 24" width="70%" height="70%" fill="none" aria-hidden="true"><path d="M5.5 5.8 C9.8 9.9 14.2 14.1 18.6 18.4 M18.3 5.5 C14.1 10.1 9.9 14.4 5.7 18.6" stroke="#DC2626" stroke-width="2.2" stroke-linecap="round"/></svg>`;

function inlineMiniSvg(svgMarkup) {
  return svgMarkup
    .replace('class="ms-ico', 'class="ms-status-ico')
    .replace(/width="[^"]+"/, 'width="15"')
    .replace(/height="[^"]+"/, 'height="15"');
}

const DIFFS = [
  { id: "easy", label: "Fácil 8×8", rows: 8, cols: 8, mines: 10, reward: 10 },
  { id: "med", label: "Media 10×10", rows: 10, cols: 10, mines: 18, reward: 20 },
  { id: "hard", label: "Difícil 12×12", rows: 12, cols: 12, mines: 30, reward: 36 },
];

const DIRS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];

export function mountMinesweeper(ctx) {
  const savedCfg = getExtraState("minesweeper", { diffId: "easy", wins: 0, bestTimes: {} });
  let diff = DIFFS.find((d) => d.id === savedCfg.diffId) || DIFFS[0];
  let bestTimes = { ...(savedCfg.bestTimes || {}) };
  let wins = Number(savedCfg.wins || 0);

  let mines = [];     // boolean[][]
  let adj = [];       // number[][]
  let state = [];     // 0 = oculta, 1 = revelada, 2 = bandera
  let placed = false;
  let mode = "dig";   // "dig" | "flag"
  let status = "playing"; // "playing" | "won" | "lost"
  let exploded = null; // [r, c] | null
  let elapsedSec = 0;
  let timerId = 0;
  let timerEl = null;
  let longPressTimer = 0;
  let longPressTriggered = false;
  let justOpenedDelays = new Map();

  function wipKey() {
    return `minesweeper_wip_${diff.id}`;
  }

  function saveCfg() {
    setExtraState("minesweeper", { diffId: diff.id, wins, bestTimes });
  }

  function saveWip() {
    if (status !== "playing" || !placed) return;
    setExtraState(wipKey(), {
      mines,
      adj,
      state,
      elapsedSec,
    });
  }

  function clearWip() {
    setExtraState(wipKey(), null);
  }

  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = 0;
    }
  }

  function startTimer() {
    stopTimer();
    timerId = setInterval(() => {
      if (status !== "playing" || !placed || document.hidden) return;
      elapsedSec++;
      if (timerEl) timerEl.textContent = formatTime(elapsedSec);
    }, 1000);
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function inBounds(r, c) {
    return r >= 0 && r < diff.rows && c >= 0 && c < diff.cols;
  }

  function computeAdj() {
    adj = Array.from({ length: diff.rows }, () => Array(diff.cols).fill(0));
    for (let r = 0; r < diff.rows; r++) {
      for (let c = 0; c < diff.cols; c++) {
        if (mines[r][c]) {
          adj[r][c] = -1;
          continue;
        }
        let n = 0;
        for (const [dr, dc] of DIRS) {
          const nr = r + dr;
          const nc = c + dc;
          if (inBounds(nr, nc) && mines[nr][nc]) n++;
        }
        adj[r][c] = n;
      }
    }
  }

  function placeMines(safeR, safeC) {
    mines = Array.from({ length: diff.rows }, () => Array(diff.cols).fill(false));
    const safeZone = new Set([`${safeR},${safeC}`]);
    for (const [dr, dc] of DIRS) {
      const nr = safeR + dr;
      const nc = safeC + dc;
      if (inBounds(nr, nc)) safeZone.add(`${nr},${nc}`);
    }
    const pool = [];
    for (let r = 0; r < diff.rows; r++) {
      for (let c = 0; c < diff.cols; c++) {
        if (!safeZone.has(`${r},${c}`)) pool.push([r, c]);
      }
    }
    // Mezcla Fisher-Yates
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const count = Math.min(diff.mines, pool.length);
    for (let i = 0; i < count; i++) {
      const [mr, mc] = pool[i];
      mines[mr][mc] = true;
    }
    computeAdj();
    placed = true;
    startTimer();
  }

  function initBoard(forceReset = false) {
    stopTimer();
    status = "playing";
    exploded = null;
    elapsedSec = 0;
    placed = false;
    justOpenedDelays = new Map();
    mines = Array.from({ length: diff.rows }, () => Array(diff.cols).fill(false));
    adj = Array.from({ length: diff.rows }, () => Array(diff.cols).fill(0));
    state = Array.from({ length: diff.rows }, () => Array(diff.cols).fill(0));

    if (!forceReset) {
      const wip = getExtraState(wipKey(), null);
      if (
        wip &&
        Array.isArray(wip.mines) &&
        wip.mines.length === diff.rows &&
        Array.isArray(wip.state) &&
        wip.state.length === diff.rows &&
        wip.state.every((row) => Array.isArray(row) && row.length === diff.cols)
      ) {
        mines = wip.mines.map((r) => r.map(Boolean));
        state = wip.state.map((r) => r.map((v) => (v === 1 || v === 2 ? v : 0)));
        elapsedSec = Math.max(0, Number(wip.elapsedSec || 0));
        computeAdj();
        placed = true;
        startTimer();
      }
    } else {
      clearWip();
    }

    ctx.setMeta(`${diff.label} · ${diff.mines} minas`);
    render();
  }

  function flagsCount() {
    let n = 0;
    for (let r = 0; r < diff.rows; r++) {
      for (let c = 0; c < diff.cols; c++) {
        if (state[r][c] === 2) n++;
      }
    }
    return n;
  }

  function floodReveal(startR, startC) {
    const q = [[startR, startC]];
    let opened = 0;
    while (q.length) {
      const [cr, cc] = q.shift();
      if (!inBounds(cr, cc) || state[cr][cc] !== 0) continue;
      if (mines[cr][cc]) continue;
      state[cr][cc] = 1;
      justOpenedDelays.set(`${cr},${cc}`, Math.min(180, (Math.abs(cr - startR) + Math.abs(cc - startC)) * 14));
      opened++;
      if (adj[cr][cc] === 0) {
        for (const [dr, dc] of DIRS) {
          const nr = cr + dr;
          const nc = cc + dc;
          if (inBounds(nr, nc) && state[nr][nc] === 0) q.push([nr, nc]);
        }
      }
    }
    return opened;
  }

  function checkWin() {
    for (let r = 0; r < diff.rows; r++) {
      for (let c = 0; c < diff.cols; c++) {
        if (!mines[r][c] && state[r][c] !== 1) return false;
      }
    }
    status = "won";
    stopTimer();
    clearWip();
    // Marcar todas las minas con bandera automáticamente
    for (let r = 0; r < diff.rows; r++) {
      for (let c = 0; c < diff.cols; c++) {
        if (mines[r][c]) state[r][c] = 2;
      }
    }
    wins++;
    if (!bestTimes[diff.id] || elapsedSec < bestTimes[diff.id]) {
      bestTimes[diff.id] = elapsedSec;
    }
    saveCfg();

    // Recompensa de rupias verdes proporcional a la dificultad (permite repetir dificultades como Sopa de Letras)
    const { awarded } = markLevelDone(`minesweeper_${diff.id}`, wins - 1, ctx.isDaily, diff.reward);
    markLevelDone("minesweeper", wins - 1, false, 0);
    const totalAward = awarded > 0 ? awarded : addRupees(diff.reward);

    setTimeout(() => {
      showVictory({
        emoji: "🚩",
        title: "¡Campo despejado!",
        msg: `Buscaminas ${diff.label} en ${formatTime(elapsedSec)}.`,
        rupees: totalAward,
        nextLabel: "Nueva partida →",
        onNext: () => initBoard(true),
        onHub: ctx.onExit,
      });
    }, 220);
    return true;
  }

  function triggerLoss(r, c) {
    status = "lost";
    exploded = [r, c];
    justOpenedDelays = new Map();
    stopTimer();
    clearWip();
    sfx.error();
    render();
  }

  function revealCell(r, c) {
    if (status !== "playing") return;
    if (!placed) placeMines(r, c);
    if (state[r][c] === 2) return; // Proteger banderas

    // Chording: si ya está revelada y tiene número > 0, abrir vecinas si coinciden las banderas
    if (state[r][c] === 1) {
      const target = adj[r][c];
      if (target <= 0) return;
      let fCount = 0;
      const hiddenNeighbors = [];
      for (const [dr, dc] of DIRS) {
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        if (state[nr][nc] === 2) fCount++;
        else if (state[nr][nc] === 0) hiddenNeighbors.push([nr, nc]);
      }
      if (fCount !== target || !hiddenNeighbors.length) return;
      let hitMine = null;
      let openedAny = false;
      justOpenedDelays = new Map();
      for (const [nr, nc] of hiddenNeighbors) {
        if (mines[nr][nc]) {
          hitMine = [nr, nc];
          break;
        }
        if (floodReveal(nr, nc) > 0) openedAny = true;
      }
      if (hitMine) {
        triggerLoss(hitMine[0], hitMine[1]);
        return;
      }
      if (openedAny) {
        sfx.place();
        saveWip();
        checkWin();
        render();
      }
      return;
    }

    if (mines[r][c]) {
      triggerLoss(r, c);
      return;
    }

    justOpenedDelays = new Map();
    floodReveal(r, c);
    sfx.place();
    saveWip();
    checkWin();
    render();
  }

  function toggleFlag(r, c) {
    if (status !== "playing") return;
    if (state[r][c] === 1) return;
    state[r][c] = state[r][c] === 2 ? 0 : 2;
    sfx.tap();
    saveWip();
    render();
  }

  function useHint() {
    if (status !== "playing") return;
    if (!placed) {
      revealCell(Math.floor(diff.rows / 2), Math.floor(diff.cols / 2));
      return;
    }
    const safeCells = [];
    for (let r = 0; r < diff.rows; r++) {
      for (let c = 0; c < diff.cols; c++) {
        if (!mines[r][c] && state[r][c] === 0) safeCells.push([r, c]);
      }
    }
    if (!safeCells.length) return;
    const usedToken = consumeHintToken();
    if (!usedToken && !spendRupees(100)) {
      sfx.error();
      showToast("Sin pistas disponibles (necesitás 100 rupias o comprá en la Tienda)");
      return;
    }
    const [hr, hc] = safeCells[Math.floor(Math.random() * safeCells.length)];
    justOpenedDelays = new Map();
    floodReveal(hr, hc);
    sfx.clear(1);
    saveWip();
    showToast(usedToken ? `✦ Casilla segura revelada (quedan ${getHintTokens()})` : "✦ Casilla segura revelada (-100 rupias)");
    checkWin();
    render();
  }

  function renderCellContent(skinId, kind, numVal) {
    if (skinId === "garden") {
      if (kind === "boom") return { html: MS_GARDEN_BEE_SVG };
      if (kind === "mine") return { html: MS_GARDEN_MUSHROOM_SVG };
      if (kind === "flag") return { html: MS_GARDEN_FLAG_SVG };
      if (kind === "wrong") return { html: MS_GARDEN_WRONG_SVG };
      if (kind === "revealed") return { text: numVal > 0 ? String(numVal) : "" };
      return { text: "" };
    }
    if (skinId === "terminal") {
      if (kind === "boom") return { text: "*" };
      if (kind === "mine") return { text: "*" };
      if (kind === "flag") return { text: "F" };
      if (kind === "wrong") return { text: "X" };
      if (kind === "revealed") {
        return numVal > 0 ? { text: String(numVal) } : { html: `<span class="ms-term-dot">.</span>` };
      }
      return { text: "#" };
    }
    if (skinId === "notebook") {
      if (kind === "boom") return { html: MS_NOTEBOOK_BOOM_SVG };
      if (kind === "mine") return { html: MS_NOTEBOOK_MINE_SVG };
      if (kind === "flag") return { html: MS_NOTEBOOK_FLAG_SVG };
      if (kind === "wrong") return { html: MS_NOTEBOOK_WRONG_SVG };
      if (kind === "revealed") return { text: numVal > 0 ? String(numVal) : "" };
      return { text: "" };
    }
    // classic
    if (kind === "boom") return { text: "💣" };
    if (kind === "mine") return { text: "💣" };
    if (kind === "flag") return { text: "🚩" };
    if (kind === "wrong") return { text: "✕" };
    if (kind === "revealed") return { text: numVal > 0 ? String(numVal) : "" };
    return { text: "" };
  }

  function render() {
    const body = ctx.body;
    body.innerHTML = "";
    const skinId = getEquipped("minesweeperSkin") || "classic";

    const diffBar = document.createElement("div");
    diffBar.className = "ng-diff-bar";
    DIFFS.forEach((d) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `chip ${diff.id === d.id ? "active" : ""}`;
      b.innerHTML = `${d.label} (+${d.reward} ${RUPEE_SVG})`;
      b.addEventListener("click", () => {
        if (diff.id === d.id) return;
        diff = d;
        saveCfg();
        sfx.tap();
        initBoard(false);
      });
      diffBar.appendChild(b);
    });
    body.appendChild(diffBar);

    const statusBar = document.createElement("div");
    statusBar.className = `ms-status skin-${skinId}`;
    statusBar.dataset.msSkin = skinId;
    const minesLeft = diff.mines - flagsCount();
    const best = bestTimes[diff.id] ? ` · Récord ${formatTime(bestTimes[diff.id])}` : "";
    if (skinId === "terminal") {
      statusBar.innerHTML = `
        <span class="ms-counter">[F:${minesLeft}]</span>
        <span class="ms-timer">T:<b id="ms-timer-val">${formatTime(elapsedSec)}</b>${best}</span>
        <span class="ms-hints">[?:${getHintTokens()}]</span>
      `;
    } else if (skinId === "garden") {
      statusBar.innerHTML = `
        <span class="ms-counter">${inlineMiniSvg(MS_GARDEN_FLAG_SVG)} ${minesLeft}</span>
        <span class="ms-timer">⏱ <b id="ms-timer-val">${formatTime(elapsedSec)}</b>${best}</span>
        <span class="ms-hints">✦ ${getHintTokens()}</span>
      `;
    } else if (skinId === "notebook") {
      statusBar.innerHTML = `
        <span class="ms-counter">${inlineMiniSvg(MS_NOTEBOOK_FLAG_SVG)} ${minesLeft}</span>
        <span class="ms-timer">⏱ <b id="ms-timer-val">${formatTime(elapsedSec)}</b>${best}</span>
        <span class="ms-hints">✦ ${getHintTokens()}</span>
      `;
    } else {
      statusBar.innerHTML = `
        <span class="ms-counter">🚩 ${minesLeft}</span>
        <span class="ms-timer">⏱ <b id="ms-timer-val">${formatTime(elapsedSec)}</b>${best}</span>
        <span class="ms-hints">✦ ${getHintTokens()}</span>
      `;
    }
    timerEl = statusBar.querySelector("#ms-timer-val");
    body.appendChild(statusBar);

    const wrap = document.createElement("div");
    wrap.className = `panel ms-board-panel size-${diff.cols} skin-${skinId}`;
    wrap.dataset.msSkin = skinId;

    const gridEl = document.createElement("div");
    gridEl.className = "ms-grid";
    gridEl.style.setProperty("--ms-cols", String(diff.cols));
    gridEl.style.setProperty("--ms-rows", String(diff.rows));

    const animateFlood = justOpenedDelays.size > 1;
    for (let r = 0; r < diff.rows; r++) {
      for (let c = 0; c < diff.cols; c++) {
        const cell = document.createElement("button");
        cell.type = "button";
        const st = state[r][c];
        const isMine = mines[r][c];
        const isBoom = exploded && exploded[0] === r && exploded[1] === c;
        let cls = (r + c) % 2 === 1 ? "ms-cell alt" : "ms-cell";
        let kind = "hidden";

        if (status === "lost") {
          if (isBoom) {
            cls += " revealed boom";
            kind = "boom";
          } else if (isMine && st !== 2) {
            cls += " revealed mine";
            kind = "mine";
          } else if (!isMine && st === 2) {
            cls += " revealed wrong-flag";
            kind = "wrong";
          } else if (st === 1) {
            cls += ` revealed n${adj[r][c]}`;
            kind = "revealed";
          } else if (st === 2) {
            cls += " flagged";
            kind = "flag";
          }
        } else {
          if (st === 1) {
            cls += ` revealed n${adj[r][c]}`;
            kind = "revealed";
          } else if (st === 2) {
            cls += " flagged";
            kind = "flag";
          }
        }

        if (animateFlood && kind === "revealed" && justOpenedDelays.has(`${r},${c}`)) {
          cls += " just-opened";
          cell.style.setProperty("--ms-delay", `${justOpenedDelays.get(`${r},${c}`)}ms`);
        }

        cell.className = cls;
        if (skinId === "notebook" && kind === "revealed" && adj[r][c] > 0) {
          const deg = ((r * 7 + c * 13) % 7) - 3;
          cell.style.setProperty("--nb-rot", `${deg}deg`);
        }
        const content = renderCellContent(skinId, kind, adj[r][c]);
        if (content.html !== undefined) {
          cell.innerHTML = content.html;
        } else {
          cell.textContent = content.text;
        }

        cell.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          toggleFlag(r, c);
        });

        cell.addEventListener("pointerdown", (e) => {
          if (e.button === 2 || status !== "playing") return;
          longPressTriggered = false;
          clearTimeout(longPressTimer);
          if (mode === "dig" && state[r][c] !== 1) {
            longPressTimer = setTimeout(() => {
              longPressTriggered = true;
              toggleFlag(r, c);
            }, 320);
          }
        });

        const cancelLong = () => clearTimeout(longPressTimer);
        cell.addEventListener("pointerup", cancelLong);
        cell.addEventListener("pointerleave", cancelLong);
        cell.addEventListener("pointercancel", cancelLong);

        cell.addEventListener("click", () => {
          if (longPressTriggered) {
            longPressTriggered = false;
            return;
          }
          if (mode === "flag" && state[r][c] !== 1) {
            toggleFlag(r, c);
          } else {
            revealCell(r, c);
          }
        });

        gridEl.appendChild(cell);
      }
    }

    justOpenedDelays.clear();
    wrap.appendChild(gridEl);

    if (status === "lost") {
      const ov = document.createElement("div");
      ov.className = "ng-fail-overlay";
      const failTitle =
        skinId === "garden"
          ? "¡Hongo venenoso!"
          : skinId === "terminal"
            ? "BOOM [*]"
            : skinId === "notebook"
              ? "¡Tachón!"
              : "¡Bum! 💣";
      const failSub =
        skinId === "garden"
          ? `Despertaste una abeja del jardín en ${formatTime(elapsedSec)}.`
          : skinId === "terminal"
            ? `Proceso detenido por mina en ${formatTime(elapsedSec)}.`
            : `Pisaste una mina en ${formatTime(elapsedSec)}.`;
      ov.innerHTML = `
        <div class="snk-ov-card">
          <div class="snk-ov-title">${failTitle}</div>
          <p class="snk-ov-sub">${failSub}</p>
          <button type="button" class="primary-btn ms-retry-btn">Jugar otra vez</button>
        </div>
      `;
      ov.querySelector(".ms-retry-btn").addEventListener("click", () => {
        sfx.tap();
        initBoard(true);
      });
      wrap.appendChild(ov);
    }

    body.appendChild(wrap);

    const controls = document.createElement("div");
    controls.className = `ng-tool-toggle ms-controls skin-${skinId}`;
    controls.dataset.msSkin = skinId;
    const digLabel =
      skinId === "terminal"
        ? "[#] REVELAR"
        : skinId === "garden"
          ? "🌱 Revelar"
          : skinId === "notebook"
            ? "✏️ Revelar"
            : "⛏ Revelar";
    const flagLabel =
      skinId === "terminal"
        ? "[F] BANDERA"
        : skinId === "garden"
          ? `${inlineMiniSvg(MS_GARDEN_FLAG_SVG)} Bandera`
          : skinId === "notebook"
            ? `${inlineMiniSvg(MS_NOTEBOOK_FLAG_SVG)} Bandera`
            : "🚩 Bandera";
    controls.innerHTML = `
      <button type="button" class="ng-mode-btn ${mode === "dig" ? "active" : ""}" data-mode="dig">${digLabel}</button>
      <button type="button" class="ng-mode-btn ${mode === "flag" ? "active" : ""}" data-mode="flag">${flagLabel}</button>
    `;
    controls.querySelectorAll("button").forEach((b) => {
      b.addEventListener("click", () => {
        mode = b.dataset.mode;
        sfx.tap();
        render();
      });
    });
    body.appendChild(controls);
  }

  ctx.onCleanup?.(() => {
    stopTimer();
    clearTimeout(longPressTimer);
  });

  ctx.setTools([
    { label: "✦", title: "Pista (usa 1 pista o 100 rupias)", onClick: useHint },
    {
      label: "↻",
      title: "Nueva partida",
      onClick: () => {
        sfx.tap();
        initBoard(true);
      },
    },
  ]);

  initBoard(false);
}
