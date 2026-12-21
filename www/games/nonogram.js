import { sfx } from "../core/audio.js";
import {
  consumeHintToken,
  getActiveLevel,
  getExtraState,
  getHintTokens,
  getRupees,
  markLevelDone,
  setExtraState,
  spendRupees,
} from "../core/storage.js";
import { renderLevelStrip, showToast, showVictory } from "../core/hub.js";
import { RUPEE_SVG } from "../core/rupees.js";
import { getNonogramLevel } from "./nonogram-bank.js";

const DIFFS = [
  { id: "5", size: 5, label: "Fácil 5×5", reward: 10 },
  { id: "10", size: 10, label: "Media 10×10", reward: 20 },
  { id: "15", size: 15, label: "Difícil 15×15", reward: 36 },
];

export function mountNonogram(ctx) {
  const saved = getExtraState("nonogram", { diffId: "5" });
  let diff = DIFFS.find((d) => d.id === saved.diffId) || DIFFS[0];
  let lvlIdx = Math.max(0, ctx.initialLevel || getActiveLevel(`nonogram_${diff.id}`) || 0);
  let level = null;
  let board = []; // 0 = vacío, 1 = pintado, 2 = X
  let tool = "fill"; // "fill" | "cross"
  let lives = 3;
  let mistakes = 0;
  let solved = false;
  let failed = false;

  // Estado de arrastre continuo bloqueado al eje
  let drag = {
    active: false,
    pointerId: null,
    startR: -1,
    startC: -1,
    axis: null, // "row" | "col"
    paintVal: 1,
  };

  function gameKey() {
    return `nonogram_${diff.id}`;
  }

  function wipKey() {
    return `nonogram_wip_${diff.id}`;
  }

  function saveWip() {
    if (solved || failed) return;
    setExtraState(wipKey(), {
      lvlIdx,
      board: board.map((row) => [...row]),
      lives,
      mistakes,
    });
  }

  function clearWip() {
    setExtraState(wipKey(), null);
  }

  function initLevel(idx, forceReset = false) {
    lvlIdx = Math.max(0, idx);
    level = getNonogramLevel(diff.size, lvlIdx);
    board = Array.from({ length: diff.size }, () => Array(diff.size).fill(0));
    lives = 3;
    mistakes = 0;
    solved = false;
    failed = false;
    if (!forceReset) {
      const wip = getExtraState(wipKey(), null);
      if (
        wip &&
        wip.lvlIdx === lvlIdx &&
        Array.isArray(wip.board) &&
        wip.board.length === diff.size &&
        wip.board.every((r) => Array.isArray(r) && r.length === diff.size)
      ) {
        board = wip.board.map((row) => row.map((v) => (v === 1 || v === 2 ? v : 0)));
        lives = Math.max(1, Math.min(3, Number(wip.lives || 3)));
        mistakes = Math.max(0, Number(wip.mistakes || 0));
      }
    } else {
      clearWip();
    }
    ctx.setMeta(`${diff.label} · Nv. ${lvlIdx + 1}`);
    render();
  }

  function isRowComplete(r) {
    for (let c = 0; c < level.size; c++) {
      if (level.grid[r][c] === 1 && board[r][c] !== 1) return false;
    }
    return true;
  }

  function isColComplete(c) {
    for (let r = 0; r < level.size; r++) {
      if (level.grid[r][c] === 1 && board[r][c] !== 1) return false;
    }
    return true;
  }

  function autoCrossCompletedLines(r, c) {
    if (isRowComplete(r)) {
      for (let j = 0; j < level.size; j++) {
        if (board[r][j] === 0 && level.grid[r][j] === 0) board[r][j] = 2;
      }
    }
    if (isColComplete(c)) {
      for (let i = 0; i < level.size; i++) {
        if (board[i][c] === 0 && level.grid[i][c] === 0) board[i][c] = 2;
      }
    }
  }

  function isBoardSolved() {
    for (let r = 0; r < level.size; r++) {
      for (let c = 0; c < level.size; c++) {
        if (level.grid[r][c] === 1 && board[r][c] !== 1) return false;
      }
    }
    return true;
  }

  function applyCell(r, c, modeOverride = null) {
    if (solved || failed) return;
    if (r < 0 || c < 0 || r >= level.size || c >= level.size) return;
    const cur = board[r][c];
    const mode = modeOverride || tool;

    if (mode === "fill") {
      if (cur === 1 || cur === 2) return;
      if (level.grid[r][c] === 1) {
        board[r][c] = 1;
        autoCrossCompletedLines(r, c);
        sfx.place();
        saveWip();
        checkWin();
      } else {
        // Error estilo nonogram.com: resta 1 corazón y marca la X automáticamente
        board[r][c] = 2;
        lives = Math.max(0, lives - 1);
        mistakes++;
        sfx.error();
        if (lives === 0) {
          failed = true;
          drag.active = false;
          clearWip();
        } else {
          saveWip();
          showToast(`✕ Celda vacía · Te quedan ${lives} ❤️`);
        }
      }
      render();
    } else {
      // Modo X: marcar o quitar X (nunca borra una celda pintada correcta)
      if (cur === 1) return;
      const targetVal = drag.active ? drag.paintVal : cur === 2 ? 0 : 2;
      if (cur === targetVal) return;
      board[r][c] = targetVal;
      sfx.tap();
      saveWip();
      render();
    }
  }

  function checkWin() {
    if (!isBoardSolved()) return;
    solved = true;
    clearWip();
    // Rellenar todas las vacías con X para vista limpia
    for (let r = 0; r < level.size; r++) {
      for (let c = 0; c < level.size; c++) {
        if (board[r][c] === 0) board[r][c] = 2;
      }
    }
    const { awarded } = markLevelDone(gameKey(), lvlIdx, ctx.isDaily, diff.reward);
    markLevelDone("nonogram", lvlIdx, false, 0); // registro general sin duplicar rupias
    setTimeout(() => {
      showVictory({
        emoji: "🧩",
        title: `¡${level.name}!`,
        msg: `Nonograma ${diff.label} resuelto${mistakes === 0 ? " sin errores" : ` con ${mistakes} error${mistakes === 1 ? "" : "es"}`}.`,
        rupees: awarded,
        nextLabel: "Siguiente nivel →",
        onNext: () => initLevel(lvlIdx + 1),
        onHub: ctx.onExit,
      });
    }, 260);
  }

  function useHint() {
    if (solved || failed) return;
    const pending = [];
    for (let r = 0; r < level.size; r++) {
      for (let c = 0; c < level.size; c++) {
        if (level.grid[r][c] === 1 && board[r][c] !== 1) pending.push([r, c]);
      }
    }
    if (!pending.length) return;

    const usedToken = consumeHintToken();
    if (!usedToken) {
      if (!spendRupees(120)) {
        sfx.error();
        showToast("Sin pistas disponibles (necesitás 120 rupias o comprá en la Tienda)");
        return;
      }
    }
    const [r, c] = pending[Math.floor(Math.random() * pending.length)];
    board[r][c] = 1;
    autoCrossCompletedLines(r, c);
    sfx.clear(1);
    saveWip();
    showToast(usedToken ? `✦ Pista aplicada (quedan ${getHintTokens()})` : "✦ Pista aplicada (-120 rupias)");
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
      b.innerHTML = `${d.label} (+${d.reward} ${RUPEE_SVG})`;
      b.addEventListener("click", () => {
        if (diff.id === d.id) return;
        diff = d;
        setExtraState("nonogram", { diffId: d.id });
        sfx.tap();
        initLevel(getActiveLevel(gameKey()) || 0);
      });
      diffBar.appendChild(b);
    });
    body.appendChild(diffBar);

    renderLevelStrip(body, gameKey(), Infinity, lvlIdx, initLevel);

    const status = document.createElement("div");
    status.className = "ng-status";
    const hearts = "❤️".repeat(lives) + "🖤".repeat(3 - lives);
    status.innerHTML = `
      <span class="ng-hearts" aria-label="Vidas">${hearts}</span>
      <span class="ng-hint-info">✦ Pistas: ${getHintTokens()}</span>
    `;
    body.appendChild(status);

    const wrap = document.createElement("div");
    wrap.className = `panel ng-board-panel size-${level.size}`;

    const maxColClues = Math.max(...level.cols.map((c) => c.length));
    const table = document.createElement("div");
    table.className = "ng-layout";
    table.style.setProperty("--ng-n", String(level.size));
    table.style.setProperty("--ng-col-h", String(maxColClues));

    // Esquina superior izquierda
    const corner = document.createElement("div");
    corner.className = "ng-corner";
    table.appendChild(corner);

    // Pistas de columnas
    const colHeader = document.createElement("div");
    colHeader.className = "ng-col-clues";
    level.cols.forEach((clues, ci) => {
      const el = document.createElement("div");
      const done = isColComplete(ci);
      el.className = `ng-clue-col ${done ? "done" : ""} ${(ci + 1) % 5 === 0 && ci < level.size - 1 ? "sep-r" : ""}`;
      el.innerHTML = clues.map((n) => `<span>${n}</span>`).join("");
      colHeader.appendChild(el);
    });
    table.appendChild(colHeader);

    // Pistas de filas
    const rowHeader = document.createElement("div");
    rowHeader.className = "ng-row-clues";
    level.rows.forEach((clues, ri) => {
      const el = document.createElement("div");
      const done = isRowComplete(ri);
      el.className = `ng-clue-row ${done ? "done" : ""} ${(ri + 1) % 5 === 0 && ri < level.size - 1 ? "sep-b" : ""}`;
      el.innerHTML = clues.map((n) => `<span>${n}</span>`).join("");
      rowHeader.appendChild(el);
    });
    table.appendChild(rowHeader);

    // Grilla interactiva
    const gridEl = document.createElement("div");
    gridEl.className = "ng-grid";
    for (let r = 0; r < level.size; r++) {
      for (let c = 0; c < level.size; c++) {
        const val = board[r][c];
        const cell = document.createElement("div");
        cell.className = `ng-cell ${val === 1 ? "filled" : val === 2 ? "crossed" : ""} ${
          (c + 1) % 5 === 0 && c < level.size - 1 ? "sep-r" : ""
        } ${(r + 1) % 5 === 0 && r < level.size - 1 ? "sep-b" : ""}`;
        cell.dataset.r = String(r);
        cell.dataset.c = String(c);
        if (val === 1 && solved) {
          cell.style.background = level.color;
        } else if (val === 2) {
          cell.textContent = "✕";
        }
        gridEl.appendChild(cell);
      }
    }

    const cellAtPoint = (x, y) => {
      const el = document.elementFromPoint(x, y)?.closest?.(".ng-cell");
      if (!el || !gridEl.contains(el)) return null;
      return { r: Number(el.dataset.r), c: Number(el.dataset.c) };
    };

    gridEl.addEventListener("pointerdown", (e) => {
      if (solved || failed) return;
      const hit = cellAtPoint(e.clientX, e.clientY);
      if (!hit) return;
      e.preventDefault();
      gridEl.setPointerCapture?.(e.pointerId);
      drag = {
        active: true,
        pointerId: e.pointerId,
        startR: hit.r,
        startC: hit.c,
        axis: null,
        paintVal: tool === "cross" ? (board[hit.r][hit.c] === 2 ? 0 : 2) : 1,
      };
      applyCell(hit.r, hit.c);
    });

    gridEl.addEventListener("pointermove", (e) => {
      if (!drag.active || e.pointerId !== drag.pointerId) return;
      const hit = cellAtPoint(e.clientX, e.clientY);
      if (!hit) return;
      if (!drag.axis && (hit.r !== drag.startR || hit.c !== drag.startC)) {
        drag.axis = Math.abs(hit.r - drag.startR) >= Math.abs(hit.c - drag.startC) ? "col" : "row";
      }
      if (drag.axis === "row" && hit.r !== drag.startR) return;
      if (drag.axis === "col" && hit.c !== drag.startC) return;
      applyCell(hit.r, hit.c);
    });

    const stopDrag = () => {
      drag.active = false;
    };
    gridEl.addEventListener("pointerup", stopDrag);
    gridEl.addEventListener("pointercancel", stopDrag);

    table.appendChild(gridEl);
    wrap.appendChild(table);

    if (failed) {
      const ov = document.createElement("div");
      ov.className = "ng-fail-overlay";
      ov.innerHTML = `
        <div class="snk-ov-card">
          <div class="snk-ov-title">Sin vidas ❤️</div>
          <p class="snk-ov-sub">¿Querés reintentar el nivel o seguir con +1 corazón?</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
            <button type="button" class="primary-btn ng-cont-btn">Seguir (100 ${RUPEE_SVG})</button>
            <button type="button" class="soft-btn ng-retry-btn">Reintentar</button>
          </div>
        </div>
      `;
      ov.querySelector(".ng-cont-btn").addEventListener("click", () => {
        if (!spendRupees(100)) {
          sfx.error();
          showToast(`Necesitás ${100 - getRupees()} rupias más`);
          return;
        }
        lives = 1;
        failed = false;
        sfx.clear(1);
        render();
      });
      ov.querySelector(".ng-retry-btn").addEventListener("click", () => {
        sfx.tap();
        initLevel(lvlIdx);
      });
      wrap.appendChild(ov);
    }

    body.appendChild(wrap);

    // Toggle grande Pintar / Descartar (X) estilo nonogram.com
    const controls = document.createElement("div");
    controls.className = "ng-tool-toggle";
    controls.innerHTML = `
      <button type="button" class="ng-mode-btn ${tool === "fill" ? "active" : ""}" data-tool="fill">■ Pintar</button>
      <button type="button" class="ng-mode-btn ${tool === "cross" ? "active" : ""}" data-tool="cross">✕ Descartar</button>
    `;
    controls.querySelectorAll("button").forEach((b) => {
      b.addEventListener("click", () => {
        tool = b.dataset.tool;
        sfx.tap();
        render();
      });
    });
    body.appendChild(controls);
  }

  ctx.setTools([
    { label: "✦", title: "Pista (usa 1 pista o 120 rupias)", onClick: useHint },
    {
      label: "↻",
      title: "Reiniciar nivel",
      onClick: () => {
        sfx.tap();
        initLevel(lvlIdx, true);
      },
    },
  ]);

  initLevel(lvlIdx);
}
