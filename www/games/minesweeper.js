import { sfx } from "../core/audio.js";
import {
  addRupees,
  consumeHintToken,
  getExtraState,
  getHintTokens,
  getRupees,
  markLevelDone,
  setExtraState,
  spendRupees,
} from "../core/storage.js";
import { showToast, showVictory } from "../core/hub.js";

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
      const [r, c] = q.shift();
      if (!inBounds(r, c) || state[r][c] !== 0) continue;
      if (mines[r][c]) continue;
      state[r][c] = 1;
      opened++;
      if (adj[r][c] === 0) {
        for (const [dr, dc] of DIRS) {
          const nr = r + dr;
          const nc = c + dc;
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
    if (!usedToken && !spendRupees(10)) {
      sfx.error();
      showToast("Sin pistas disponibles (necesitás 10 rupias o comprá en la Tienda)");
      return;
    }
    const [hr, hc] = safeCells[Math.floor(Math.random() * safeCells.length)];
    floodReveal(hr, hc);
    sfx.clear(1);
    saveWip();
    showToast(usedToken ? `✦ Casilla segura revelada (quedan ${getHintTokens()})` : "✦ Casilla segura revelada (-10 rupias)");
    checkWin();
    render();
  }

  function render() {
    const body = ctx.body;
    body.innerHTML = "";

    const diffBar = document.createElement("div");
    diffBar.className = "ng-diff-bar";
    DIFFS.forEach((d) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `chip ${diff.id === d.id ? "active" : ""}`;
      b.textContent = `${d.label} (+${d.reward}💎)`;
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
    statusBar.className = "ms-status";
    const minesLeft = diff.mines - flagsCount();
    const best = bestTimes[diff.id] ? ` · Récord ${formatTime(bestTimes[diff.id])}` : "";
    statusBar.innerHTML = `
      <span class="ms-counter">🚩 ${minesLeft}</span>
      <span class="ms-timer">⏱ <b id="ms-timer-val">${formatTime(elapsedSec)}</b>${best}</span>
      <span class="ms-hints">✦ ${getHintTokens()}</span>
    `;
    timerEl = statusBar.querySelector("#ms-timer-val");
    body.appendChild(statusBar);

    const wrap = document.createElement("div");
    wrap.className = `panel ms-board-panel size-${diff.cols}`;

    const gridEl = document.createElement("div");
    gridEl.className = "ms-grid";
    gridEl.style.setProperty("--ms-cols", String(diff.cols));
    gridEl.style.setProperty("--ms-rows", String(diff.rows));

    for (let r = 0; r < diff.rows; r++) {
      for (let c = 0; c < diff.cols; c++) {
        const cell = document.createElement("button");
        cell.type = "button";
        const st = state[r][c];
        const isMine = mines[r][c];
        const isBoom = exploded && exploded[0] === r && exploded[1] === c;
        let cls = "ms-cell";
        let txt = "";

        if (status === "lost") {
          if (isBoom) {
            cls += " revealed boom";
            txt = "💣";
          } else if (isMine && st !== 2) {
            cls += " revealed mine";
            txt = "💣";
          } else if (!isMine && st === 2) {
            cls += " revealed wrong-flag";
            txt = "✕";
          } else if (st === 1) {
            cls += ` revealed n${adj[r][c]}`;
            txt = adj[r][c] > 0 ? String(adj[r][c]) : "";
          } else if (st === 2) {
            cls += " flagged";
            txt = "🚩";
          }
        } else {
          if (st === 1) {
            cls += ` revealed n${adj[r][c]}`;
            txt = adj[r][c] > 0 ? String(adj[r][c]) : "";
          } else if (st === 2) {
            cls += " flagged";
            txt = "🚩";
          }
        }

        cell.className = cls;
        cell.textContent = txt;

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

    wrap.appendChild(gridEl);

    if (status === "lost") {
      const ov = document.createElement("div");
      ov.className = "ng-fail-overlay";
      ov.innerHTML = `
        <div class="snk-ov-card">
          <div class="snk-ov-title">¡Bum! 💣</div>
          <p class="snk-ov-sub">Pisaste una mina en ${formatTime(elapsedSec)}.</p>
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
    controls.className = "ng-tool-toggle";
    controls.innerHTML = `
      <button type="button" class="ng-mode-btn ${mode === "dig" ? "active" : ""}" data-mode="dig">⛏ Revelar</button>
      <button type="button" class="ng-mode-btn ${mode === "flag" ? "active" : ""}" data-mode="flag">🚩 Bandera</button>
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
    { label: "✦", title: "Pista (usa 1 pista o 10 rupias)", onClick: useHint },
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
