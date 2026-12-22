import { sfx } from "../core/audio.js";
import { addRupees, getEquipped, getExtraState, getState, setBestScore, setExtraState } from "../core/storage.js";
import { getBlockBlastColors } from "../core/rupees.js";
import { launchConfetti, showToast, showVictory } from "../core/hub.js";

function getColors() {
  return getBlockBlastColors(getEquipped("blockblastSkin"));
}
const SHAPES = [
  [[1]],
  [[1, 1]],
  [[1], [1]],
  [[1, 1, 1]],
  [[1], [1], [1]],
  [[1, 1, 1, 1]],
  [[1], [1], [1], [1]],
  [[1, 1], [1, 1]],
  [[1, 0], [1, 1]],
  [[0, 1], [1, 1]],
  [[1, 1], [1, 0]],
  [[1, 1, 1], [0, 1, 0]],
  [[1, 1, 1], [1, 0, 0]],
  [[1, 1, 1], [0, 0, 1]],
  [[1, 1, 1], [1, 1, 1], [1, 1, 1]],
];

export function mountBlockBlast(ctx) {
  let grid = Array.from({ length: 8 }, () => Array(8).fill(null));
  let dock = [null, null, null];
  let score = 0;
  let combo = 0;
  let selectedDockIdx = null;
  let dailyGoalHit = false;
  let clearFlashCells = new Set();
  let clearFlashDelays = new Map();
  let justPlacedCells = new Set();
  let clearFlashTimer = 0;
  let placedPopTimer = 0;
  let shakeTimer = 0;
  let boardEl = null;
  let dockEl = null;
  let scoreEl = null;

  function saveRun() {
    setExtraState("blockblast_run", { grid, dock, score, combo, dailyGoalHit });
  }

  function clearSavedRun() {
    setExtraState("blockblast_run", { grid: null });
  }

  function canPlace(shape, r0, c0) {
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[0].length; c++) {
        if (!shape[r][c]) continue;
        const gr = r0 + r;
        const gc = c0 + c;
        if (gr < 0 || gr >= 8 || gc < 0 || gc >= 8 || grid[gr][gc] !== null) return false;
      }
    }
    return true;
  }

  function wouldClearLines(shape, r0, c0) {
    if (!canPlace(shape, r0, c0)) return { rows: [], cols: [] };
    const placed = new Set();
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[0].length; c++) {
        if (shape[r][c]) placed.add(`${r0 + r},${c0 + c}`);
      }
    }
    const rows = [];
    const cols = [];
    for (let r = 0; r < 8; r++) {
      let ok = true;
      for (let c = 0; c < 8; c++) {
        if (grid[r][c] === null && !placed.has(`${r},${c}`)) {
          ok = false;
          break;
        }
      }
      if (ok) rows.push(r);
    }
    for (let c = 0; c < 8; c++) {
      let ok = true;
      for (let r = 0; r < 8; r++) {
        if (grid[r][c] === null && !placed.has(`${r},${c}`)) {
          ok = false;
          break;
        }
      }
      if (ok) cols.push(c);
    }
    return { rows, cols };
  }

  function anyMoveExists(pieces) {
    for (const p of pieces) {
      if (!p) continue;
      for (let r = 0; r <= 8 - p.shape.length; r++) {
        for (let c = 0; c <= 8 - p.shape[0].length; c++) {
          if (canPlace(p.shape, r, c)) return true;
        }
      }
    }
    return false;
  }

  function boardFillRatio() {
    let filled = 0;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (grid[r][c] !== null) filled++;
    return filled / 64;
  }

  function gridToBits() {
    const bits = new Uint8Array(64);
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (grid[r][c] !== null) bits[r * 8 + c] = 1;
      }
    }
    return bits;
  }

  function canPlaceBits(bits, shape, r0, c0) {
    const h = shape.length;
    const w = shape[0].length;
    if (r0 < 0 || c0 < 0 || r0 + h > 8 || c0 + w > 8) return false;
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        if (shape[r][c] && bits[(r0 + r) * 8 + (c0 + c)]) return false;
      }
    }
    return true;
  }

  function applyBits(bits, shape, r0, c0) {
    const next = new Uint8Array(bits);
    const h = shape.length;
    const w = shape[0].length;
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        if (shape[r][c]) next[(r0 + r) * 8 + (c0 + c)] = 1;
      }
    }
    const fullRows = [];
    const fullCols = [];
    for (let r = 0; r < 8; r++) {
      let ok = true;
      for (let c = 0; c < 8; c++) if (!next[r * 8 + c]) { ok = false; break; }
      if (ok) fullRows.push(r);
    }
    for (let c = 0; c < 8; c++) {
      let ok = true;
      for (let r = 0; r < 8; r++) if (!next[r * 8 + c]) { ok = false; break; }
      if (ok) fullCols.push(c);
    }
    for (const r of fullRows) for (let c = 0; c < 8; c++) next[r * 8 + c] = 0;
    for (const c of fullCols) for (let r = 0; r < 8; r++) next[r * 8 + c] = 0;
    return { next, cleared: fullRows.length + fullCols.length };
  }

  // Verifica que exista al menos una secuencia válida para colocar las 3 piezas (simulando limpieza de líneas)
  function isTrioSolvable(startBits, shapes) {
    let budget = 420;
    function dfs(bits, remaining) {
      if (remaining.length === 0) return true;
      if (budget <= 0) return false;
      for (let i = 0; i < remaining.length; i++) {
        const shape = remaining[i];
        const rest = remaining.filter((_, idx) => idx !== i);
        const h = shape.length;
        const w = shape[0].length;
        const placements = [];
        for (let r = 0; r <= 8 - h; r++) {
          for (let c = 0; c <= 8 - w; c++) {
            if (!canPlaceBits(bits, shape, r, c)) continue;
            const sim = applyBits(bits, shape, r, c);
            placements.push({ next: sim.next, cleared: sim.cleared });
          }
        }
        if (!placements.length) continue;
        // Priorizar colocaciones que limpian líneas (abren espacio para las piezas siguientes)
        placements.sort((a, b) => b.cleared - a.cleared);
        const limit = Math.min(placements.length, remaining.length === 1 ? 1 : 6);
        for (let k = 0; k < limit; k++) {
          budget--;
          if (dfs(placements[k].next, rest)) return true;
          if (budget <= 0) return false;
        }
      }
      return false;
    }
    return dfs(startBits, shapes);
  }

  // Fallback constructivo: simula 3 colocaciones reales paso a paso para garantizar un trío resoluble
  function buildGuaranteedTrio(startBits) {
    let cur = new Uint8Array(startBits);
    const chosen = [];
    for (let step = 0; step < 3; step++) {
      const order = SHAPES.map((s) => s).sort(() => Math.random() - 0.5);
      let picked = null;
      for (const shape of order) {
        const valid = [];
        for (let r = 0; r <= 8 - shape.length; r++) {
          for (let c = 0; c <= 8 - shape[0].length; c++) {
            if (canPlaceBits(cur, shape, r, c)) valid.push([r, c]);
          }
        }
        if (valid.length) {
          // Preferir un movimiento que limpie línea si existe
          let bestMove = valid[Math.floor(Math.random() * valid.length)];
          let bestClr = -1;
          for (const [r, c] of valid) {
            const sim = applyBits(cur, shape, r, c);
            if (sim.cleared > bestClr) {
              bestClr = sim.cleared;
              bestMove = [r, c];
              if (bestClr > 0) break;
            }
          }
          cur = applyBits(cur, shape, bestMove[0], bestMove[1]).next;
          picked = shape;
          break;
        }
      }
      chosen.push(picked || SHAPES[0]);
    }
    // Mezclar el orden de las 3 piezas en la bandeja para que el jugador deba deducir la secuencia
    return chosen.sort(() => Math.random() - 0.5);
  }

  function dealPieces() {
    const bits = gridToBits();
    const busy = boardFillRatio() > 0.52;
    const palette = getColors();
    const pickColor = () => palette[Math.floor(Math.random() * palette.length)];
    const pickShape = (smallBias = false) => {
      const pool = smallBias ? SHAPES.slice(0, 12) : SHAPES;
      return pool[Math.floor(Math.random() * pool.length)];
    };

    let chosenShapes = null;
    for (let attempt = 0; attempt < 55; attempt++) {
      const small = busy || attempt >= 28;
      const cand = [pickShape(small), pickShape(attempt >= 38), pickShape(small)];
      if (isTrioSolvable(bits, cand)) {
        chosenShapes = cand;
        break;
      }
    }

    if (!chosenShapes) {
      chosenShapes = buildGuaranteedTrio(bits);
    }

    dock = chosenShapes.map((shape) => ({ shape, color: pickColor() }));
    selectedDockIdx = null;
  }

  function placePiece(dockIdx, r0, c0) {
    const piece = dock[dockIdx];
    if (!piece || !canPlace(piece.shape, r0, c0)) return false;

    justPlacedCells = new Set();
    let cellsPlaced = 0;
    for (let r = 0; r < piece.shape.length; r++) {
      for (let c = 0; c < piece.shape[0].length; c++) {
        if (piece.shape[r][c]) {
          grid[r0 + r][c0 + c] = piece.color;
          justPlacedCells.add(`${r0 + r},${c0 + c}`);
          cellsPlaced++;
        }
      }
    }
    dock[dockIdx] = null;
    selectedDockIdx = null;

    const fullRows = [];
    const fullCols = [];
    for (let r = 0; r < 8; r++) {
      if (grid[r].every((v) => v !== null)) fullRows.push(r);
    }
    for (let c = 0; c < 8; c++) {
      if (grid.every((row) => row[c] !== null)) fullCols.push(c);
    }

    const clearedLines = fullRows.length + fullCols.length;
    clearFlashCells = new Set();
    clearFlashDelays = new Map();
    let bonus = 0;
    if (clearedLines > 0) {
      combo++;
      fullRows.forEach((r) => {
        for (let c = 0; c < 8; c++) {
          grid[r][c] = null;
          const k = `${r},${c}`;
          clearFlashCells.add(k);
          const delay = c * 15;
          if (!clearFlashDelays.has(k) || delay < clearFlashDelays.get(k)) {
            clearFlashDelays.set(k, delay);
          }
        }
      });
      fullCols.forEach((c) => {
        for (let r = 0; r < 8; r++) {
          grid[r][c] = null;
          const k = `${r},${c}`;
          clearFlashCells.add(k);
          const delay = r * 15;
          if (!clearFlashDelays.has(k) || delay < clearFlashDelays.get(k)) {
            clearFlashDelays.set(k, delay);
          }
        }
      });
      bonus = clearedLines * 100 * combo + (clearedLines >= 2 ? clearedLines * 40 : 0);
      score += cellsPlaced * 10 + bonus;
      if (clearedLines >= 2 || combo >= 2) {
        sfx.combo(clearedLines + combo - 1);
        const tag = clearedLines >= 3 ? "¡Triple!" : clearedLines === 2 ? "¡Doble!" : "";
        showToast(`${tag ? tag + " " : ""}Combo x${combo} (+${bonus})`);
      } else {
        sfx.clear(combo);
      }
    } else {
      combo = 0;
      score += cellsPlaced * 10;
      sfx.place();
    }

    const prevBest = Number(getState().best?.blockblast || 0);
    setBestScore("blockblast", score);
    if (clearedLines > 0) {
      addRupees(clearedLines >= 2 ? clearedLines * 2 : 1, false);
    }
    if (score > prevBest && prevBest > 0) {
      addRupees(5, false);
    }

    if (dock.every((p) => p === null)) {
      dealPieces();
    }
    saveRun();
    renderAll();

    if (clearedLines > 0 && boardEl) {
      const floatEl = document.createElement("div");
      floatEl.className = "bb-float-score";
      floatEl.textContent = combo >= 2 ? `COMBO ×${combo}  +${bonus}` : `+${cellsPlaced * 10 + bonus}`;
      boardEl.appendChild(floatEl);
      setTimeout(() => floatEl.remove(), 750);

      if (clearedLines >= 2 || combo >= 2) {
        boardEl.classList.remove("combo-shake");
        void boardEl.offsetWidth;
        boardEl.classList.add("combo-shake");
        clearTimeout(shakeTimer);
        shakeTimer = setTimeout(() => boardEl?.classList.remove("combo-shake"), 260);
      }
    }

    if (ctx.isDaily && !dailyGoalHit && score >= 450) {
      dailyGoalHit = true;
      saveRun();
      launchConfetti();
      showVictory({
        emoji: "🧱",
        title: "¡Meta diaria lograda!",
        msg: `Alcanzaste ${score} puntos. Podés seguir jugando o volver al menú.`,
        nextLabel: "Seguir jugando →",
        onNext: () => {},
        onHub: ctx.onExit,
      });
      return true;
    }

    if (!anyMoveExists(dock)) {
      clearSavedRun();
      setTimeout(() => {
        showVictory({
          emoji: "🧱",
          title: "¡Buena partida!",
          msg: `Puntaje final: ${score} · Récord: ${getState().best.blockblast || score}`,
          nextLabel: "Jugar otra →",
          onNext: resetGame,
          onHub: ctx.onExit,
        });
      }, 240);
    }
    return true;
  }

  function resetGame() {
    grid = Array.from({ length: 8 }, () => Array(8).fill(null));
    score = 0;
    combo = 0;
    dailyGoalHit = false;
    clearFlashCells = new Set();
    clearFlashDelays = new Map();
    justPlacedCells = new Set();
    dealPieces();
    saveRun();
    renderAll();
  }

  function restoreOrStart() {
    const saved = getExtraState("blockblast_run", { grid: null });
    if (Array.isArray(saved.grid) && saved.grid.length === 8 && Array.isArray(saved.dock) && saved.dock.some((p) => p)) {
      grid = saved.grid;
      dock = saved.dock;
      score = Number(saved.score || 0);
      combo = Number(saved.combo || 0);
      dailyGoalHit = Boolean(saved.dailyGoalHit);
      renderAll();
      return;
    }
    resetGame();
  }

  function previewAt(shape, r0, c0) {
    const cells = boardEl.querySelectorAll(".bb-cell");
    cells.forEach((c) => c.classList.remove("preview-ok", "preview-bad", "preview-clear"));
    if (r0 === null || c0 === null) return;
    const valid = canPlace(shape, r0, c0);
    if (valid) {
      const { rows, cols } = wouldClearLines(shape, r0, c0);
      rows.forEach((rr) => {
        for (let cc = 0; cc < 8; cc++) cells[rr * 8 + cc].classList.add("preview-clear");
      });
      cols.forEach((cc) => {
        for (let rr = 0; rr < 8; rr++) cells[rr * 8 + cc].classList.add("preview-clear");
      });
    }
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[0].length; c++) {
        if (!shape[r][c]) continue;
        const gr = r0 + r;
        const gc = c0 + c;
        if (gr >= 0 && gr < 8 && gc >= 0 && gc < 8) {
          cells[gr * 8 + gc].classList.add(valid ? "preview-ok" : "preview-bad");
        }
      }
    }
  }

  function startDrag(ev, idx) {
    const piece = dock[idx];
    if (!piece) return;
    ev.preventDefault();
    const prevSel = selectedDockIdx;
    selectedDockIdx = idx;

    const isTouch = ev.pointerType === "touch";
    const boardRect0 = boardEl.getBoundingClientRect();
    const cellPx = Math.max(24, Math.min(42, Math.round((boardRect0.width - 10 - 14) / 8)));
    const pieceH = piece.shape.length * cellPx;
    const yOffset = isTouch
      ? -Math.round(cellPx * 3.8 + pieceH * 0.55)
      : -Math.round(cellPx * 2.1 + pieceH * 0.45);

    const skinId = getEquipped("blockblastSkin") || "classic";
    const ghost = document.createElement("div");
    ghost.className = "bb-drag-ghost";
    ghost.dataset.bbSkin = skinId;
    ghost.style.gridTemplateColumns = `repeat(${piece.shape[0].length}, ${cellPx}px)`;
    piece.shape.forEach((row) => {
      row.forEach((v) => {
        const d = document.createElement("div");
        d.className = v ? "bb-ghost-cell bb-filled" : "bb-ghost-cell";
        d.style.width = `${cellPx}px`;
        d.style.height = `${cellPx}px`;
        d.style.borderRadius = "5px";
        if (v) d.style.backgroundColor = piece.color;
        else d.style.backgroundColor = "transparent";
        ghost.appendChild(d);
      });
    });
    document.body.appendChild(ghost);

    let lastTarget = null;
    let lastValidTarget = null;
    let lastValidPt = null;
    let moved = false;
    const startX = ev.clientX;
    const startY = ev.clientY;

    const findBestValid = (centerRow, centerCol, maxDist) => {
      const rRound = Math.round(centerRow);
      const cRound = Math.round(centerCol);
      if (canPlace(piece.shape, rRound, cRound)) return [rRound, cRound];
      let bestDist = maxDist;
      let bestPos = null;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const nr = rRound + dr;
          const nc = cRound + dc;
          if (!canPlace(piece.shape, nr, nc)) continue;
          const d = Math.hypot(nr - centerRow, nc - centerCol);
          if (d < bestDist) {
            bestDist = d;
            bestPos = [nr, nc];
          }
        }
      }
      return bestPos;
    };

    const updatePos = (cx, cy) => {
      const gx = cx;
      const minTop = Math.max(12, boardRect0.top - cellPx * 0.6);
      const gy = Math.max(minTop, cy + yOffset);
      ghost.style.left = `${gx}px`;
      ghost.style.top = `${gy}px`;

      const rect = boardEl.getBoundingClientRect();
      const pad = 5;
      const innerW = rect.width - pad * 2;
      const innerH = rect.height - pad * 2;
      const cellW = innerW / 8;
      const cellH = innerH / 8;
      const centerRow = (gy - (rect.top + pad)) / cellH - piece.shape.length / 2;
      const centerCol = (gx - (rect.left + pad)) / cellW - piece.shape[0].length / 2;
      const margin = cellW * 1.15;

      if (gx >= rect.left - margin && gx <= rect.right + margin && gy >= rect.top - margin && gy <= rect.bottom + margin) {
        const snapped = findBestValid(centerRow, centerCol, 1.35);
        if (snapped) {
          lastTarget = snapped;
          lastValidTarget = snapped;
          lastValidPt = [gx, gy];
          previewAt(piece.shape, snapped[0], snapped[1]);
        } else if (lastValidTarget && lastValidPt && Math.hypot(gx - lastValidPt[0], gy - lastValidPt[1]) < cellW * 0.45 && canPlace(piece.shape, lastValidTarget[0], lastValidTarget[1])) {
          // Micro-deslizamiento al soltar: conservar el último encaje válido visible
          lastTarget = lastValidTarget;
          previewAt(piece.shape, lastValidTarget[0], lastValidTarget[1]);
        } else {
          lastTarget = null;
          lastValidTarget = null;
          const rRaw = Math.max(0, Math.min(8 - piece.shape.length, Math.round(centerRow)));
          const cRaw = Math.max(0, Math.min(8 - piece.shape[0].length, Math.round(centerCol)));
          previewAt(piece.shape, rRaw, cRaw);
        }
      } else {
        lastTarget = null;
        lastValidTarget = null;
        previewAt(piece.shape, null, null);
      }
    };

    updatePos(ev.clientX, ev.clientY);

    const onMove = (me) => {
      if (Math.hypot(me.clientX - startX, me.clientY - startY) > 6) moved = true;
      updatePos(me.clientX, me.clientY);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      ghost.remove();
      previewAt(piece.shape, null, null);
      if (moved && lastTarget && placePiece(idx, lastTarget[0], lastTarget[1])) {
        return;
      }
      if (!moved && prevSel === idx) {
        selectedDockIdx = null;
      }
      renderDock();
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }

  function renderBoard() {
    const skinId = getEquipped("blockblastSkin") || "classic";
    boardEl.dataset.bbSkin = skinId;
    boardEl.innerHTML = "";
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = document.createElement("div");
        const key = `${r},${c}`;
        const isFilled = Boolean(grid[r][c]);
        const isClearing = clearFlashCells.has(key);
        const isPlaced = isFilled && !isClearing && justPlacedCells.has(key);
        cell.className = `bb-cell ${isFilled ? "bb-filled" : ""} ${isClearing ? "clear-flash" : ""} ${isPlaced ? "placed-pop" : ""}`;
        if (isClearing) {
          cell.style.setProperty("--clr-delay", `${clearFlashDelays.get(key) || 0}ms`);
        }
        if (isFilled) {
          cell.style.backgroundColor = grid[r][c];
          cell.style.borderColor = "rgba(0,0,0,0.14)";
        }
        cell.addEventListener("click", () => {
          if (selectedDockIdx === null) return;
          const p = dock[selectedDockIdx];
          if (!p) return;
          const rTry = Math.min(r, 8 - p.shape.length);
          const cTry = Math.min(c, 8 - p.shape[0].length);
          if (!placePiece(selectedDockIdx, r, c) && !placePiece(selectedDockIdx, rTry, cTry)) {
            sfx.error();
          }
        });
        boardEl.appendChild(cell);
      }
    }
    if (justPlacedCells.size) {
      clearTimeout(placedPopTimer);
      placedPopTimer = setTimeout(() => {
        justPlacedCells = new Set();
        boardEl?.querySelectorAll(".placed-pop").forEach((el) => el.classList.remove("placed-pop"));
      }, 180);
    }
    if (clearFlashCells.size) {
      clearTimeout(clearFlashTimer);
      clearFlashTimer = setTimeout(() => {
        clearFlashCells = new Set();
        clearFlashDelays = new Map();
        boardEl?.querySelectorAll(".clear-flash").forEach((el) => el.classList.remove("clear-flash"));
      }, 380);
    }
  }

  function renderDock() {
    const skinId = getEquipped("blockblastSkin") || "classic";
    dockEl.dataset.bbSkin = skinId;
    dockEl.innerHTML = "";
    dock.forEach((p, idx) => {
      const slot = document.createElement("div");
      slot.className = `bb-piece-slot ${selectedDockIdx === idx ? "selected" : ""}`;
      if (p) {
        const mini = document.createElement("div");
        mini.className = "bb-mini-grid";
        mini.style.gridTemplateColumns = `repeat(${p.shape[0].length}, 14px)`;
        p.shape.forEach((row) => {
          row.forEach((v) => {
            const c = document.createElement("div");
            c.className = v ? "bb-mini-cell bb-filled" : "bb-mini-cell";
            c.style.backgroundColor = v ? p.color : "transparent";
            mini.appendChild(c);
          });
        });
        slot.appendChild(mini);
        slot.addEventListener("pointerdown", (ev) => startDrag(ev, idx));
      }
      dockEl.appendChild(slot);
    });
  }

  function renderAll() {
    const best = getState().best.blockblast || 0;
    scoreEl.innerHTML = `<span>Puntos: ${score}</span><span>Récord: ${best}</span>`;
    ctx.setMeta(`Puntos: ${score}`);
    renderBoard();
    renderDock();
  }

  const body = ctx.body;
  body.innerHTML = "";
  const statsCard = document.createElement("div");
  statsCard.className = "panel bb-stats";
  scoreEl = statsCard;
  body.appendChild(statsCard);

  const hint = document.createElement("div");
  hint.className = "game-note";
  hint.textContent = "Arrastrá cualquier bloque al tablero (o tocá pieza + casilla) para completar filas y columnas.";
  body.appendChild(hint);

  boardEl = document.createElement("div");
  boardEl.className = "bb-board";
  body.appendChild(boardEl);

  dockEl = document.createElement("div");
  dockEl.className = "bb-dock";
  body.appendChild(dockEl);

  ctx.onCleanup?.(() => {
    clearTimeout(clearFlashTimer);
    clearTimeout(placedPopTimer);
    clearTimeout(shakeTimer);
  });

  ctx.setTools([
    {
      label: "↻",
      title: "Nueva partida",
      onClick: () => {
        sfx.tap();
        resetGame();
      },
    },
  ]);

  restoreOrStart();
}
