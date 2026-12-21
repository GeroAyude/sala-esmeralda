import { sfx } from "../core/audio.js";
import { hashSeed, mulberry32, shuffleWithRng } from "../core/rng.js";
import { consumeHintToken, getExtraState, getHintTokens, markLevelDone, setExtraState, spendRupees } from "../core/storage.js";
import { renderLevelStrip, showToast, showVictory } from "../core/hub.js";

const FILTERS = [
  { id: "auto", label: "Mix ∞" },
  { id: "express6", label: "6×6 Express" },
  { id: "easy9", label: "9×9 Suave" },
  { id: "hard9", label: "9×9 Desafío" },
];

export function generateSudoku(size, boxR, boxC, removeCount, rng) {
  const digits = shuffleWithRng(Array.from({ length: size }, (_, i) => i + 1), rng);
  const pattern = (r, c) => (boxC * (r % boxR) + Math.floor(r / boxR) + c) % size;

  const bandRows = shuffleWithRng(Array.from({ length: size / boxR }, (_, b) => b), rng).flatMap((b) =>
    shuffleWithRng(Array.from({ length: boxR }, (_, i) => b * boxR + i), rng)
  );
  const stackCols = shuffleWithRng(Array.from({ length: size / boxC }, (_, s) => s), rng).flatMap((s) =>
    shuffleWithRng(Array.from({ length: boxC }, (_, i) => s * boxC + i), rng)
  );

  const solution = bandRows.map((r) => stackCols.map((c) => digits[pattern(r, c)]));
  const puzzle = solution.map((row) => [...row]);

  function countSolutions(board, limit = 2) {
    let best = null;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (board[r][c] !== 0) continue;
        const used = new Set();
        for (let k = 0; k < size; k++) {
          if (board[r][k]) used.add(board[r][k]);
          if (board[k][c]) used.add(board[k][c]);
        }
        const br = Math.floor(r / boxR) * boxR;
        const bc = Math.floor(c / boxC) * boxC;
        for (let dr = 0; dr < boxR; dr++) {
          for (let dc = 0; dc < boxC; dc++) {
            if (board[br + dr][bc + dc]) used.add(board[br + dr][bc + dc]);
          }
        }
        const cands = [];
        for (let v = 1; v <= size; v++) if (!used.has(v)) cands.push(v);
        if (!cands.length) return 0;
        if (!best || cands.length < best.cands.length) best = { r, c, cands };
      }
    }
    if (!best) return 1;
    let total = 0;
    for (const v of best.cands) {
      board[best.r][best.c] = v;
      total += countSolutions(board, limit - total);
      board[best.r][best.c] = 0;
      if (total >= limit) break;
    }
    return total;
  }

  const cells = shuffleWithRng(Array.from({ length: size * size }, (_, i) => [Math.floor(i / size), i % size]), rng);
  let removed = 0;
  for (const [r, c] of cells) {
    if (removed >= removeCount) break;
    const saved = puzzle[r][c];
    puzzle[r][c] = 0;
    if (countSolutions(puzzle.map((x) => [...x]), 2) !== 1) {
      puzzle[r][c] = saved;
    } else {
      removed++;
    }
  }
  return { solution, puzzle };
}

export function resolveSpec(idx, filter = "auto") {
  let type = filter;
  if (filter === "auto") {
    if (idx < 2) type = "express6";
    else {
      const cycle = ["easy9", "express6", "med9", "hard9"];
      type = cycle[(idx - 2) % cycle.length];
    }
  }
  if (type === "express6") {
    return { label: "Express 6×6", size: 6, boxR: 2, boxC: 3, remove: Math.min(18, 14 + Math.floor(idx / 8)) };
  }
  if (type === "easy9") {
    return { label: "9×9 Suave", size: 9, boxR: 3, boxC: 3, remove: 34 };
  }
  if (type === "med9") {
    return { label: "9×9 Medio", size: 9, boxR: 3, boxC: 3, remove: 41 };
  }
  return { label: "9×9 Desafío", size: 9, boxR: 3, boxC: 3, remove: 47 };
}

export function getLevel(idx, filter = "auto") {
  const spec = resolveSpec(idx, filter);
  const filterSalt = FILTERS.findIndex((f) => f.id === filter);
  const rng = mulberry32(hashSeed("sudoku", idx, filterSalt + 1));
  const gen = generateSudoku(spec.size, spec.boxR, spec.boxC, spec.remove, rng);
  return { ...spec, ...gen };
}

export function mountSudoku(ctx) {
  let lvlIdx = Math.max(0, ctx.initialLevel || 0);
  let activeFilter = "auto";
  let spec = null;
  let solution = [];
  let givens = [];
  let board = [];
  let notes = [];
  let noteMode = false;
  let selected = [0, 0];
  let history = [];

  function pushHistory() {
    history.push({
      board: board.map((r) => [...r]),
      notes: notes.map((row) => row.map((s) => [...s])),
    });
  }

  function saveWip() {
    setExtraState("sudoku_wip", {
      lvlIdx,
      activeFilter,
      board: board.map((r) => [...r]),
      notes: notes.map((row) => row.map((s) => [...s])),
    });
  }

  function clearWip() {
    setExtraState("sudoku_wip", { lvlIdx: -1 });
  }

  function startLevel(idx, resetWip = false) {
    lvlIdx = Math.max(0, idx);
    const gen = getLevel(lvlIdx, activeFilter);
    spec = gen;
    solution = gen.solution;
    givens = gen.puzzle.map((row) => row.map((v) => v !== 0));
    board = gen.puzzle.map((row) => [...row]);
    notes = Array.from({ length: spec.size }, () => Array.from({ length: spec.size }, () => new Set()));

    if (!resetWip && !ctx.isDaily) {
      const wip = getExtraState("sudoku_wip", { lvlIdx: -1 });
      if (
        wip.lvlIdx === lvlIdx &&
        wip.activeFilter === activeFilter &&
        Array.isArray(wip.board) &&
        wip.board.length === spec.size
      ) {
        board = wip.board.map((row, r) =>
          Array.isArray(row) && row.length === spec.size
            ? row.map((v, c) => (givens[r][c] ? gen.puzzle[r][c] : Number(v) || 0))
            : [...gen.puzzle[r]]
        );
        if (Array.isArray(wip.notes) && wip.notes.length === spec.size) {
          notes = wip.notes.map((row) =>
            Array.isArray(row) && row.length === spec.size
              ? row.map((arr) => new Set(Array.isArray(arr) ? arr : []))
              : Array.from({ length: spec.size }, () => new Set())
          );
        }
      }
    }

    history = [];
    selected = [0, 0];
    ctx.setMeta(`Nivel ${lvlIdx + 1} · ${spec.label}`);
    render();
  }

  function clearPeerNotes(r, c, num) {
    for (let k = 0; k < spec.size; k++) {
      notes[r][k].delete(num);
      notes[k][c].delete(num);
    }
    const br = Math.floor(r / spec.boxR) * spec.boxR;
    const bc = Math.floor(c / spec.boxC) * spec.boxC;
    for (let dr = 0; dr < spec.boxR; dr++) {
      for (let dc = 0; dc < spec.boxC; dc++) {
        notes[br + dr][bc + dc].delete(num);
      }
    }
  }

  function hasConflict(r, c, val) {
    if (!val) return false;
    for (let k = 0; k < spec.size; k++) {
      if (k !== c && board[r][k] === val) return true;
      if (k !== r && board[k][c] === val) return true;
    }
    const br = Math.floor(r / spec.boxR) * spec.boxR;
    const bc = Math.floor(c / spec.boxC) * spec.boxC;
    for (let dr = 0; dr < spec.boxR; dr++) {
      for (let dc = 0; dc < spec.boxC; dc++) {
        const rr = br + dr;
        const cc = bc + dc;
        if ((rr !== r || cc !== c) && board[rr][cc] === val) return true;
      }
    }
    return false;
  }

  function checkWin() {
    for (let r = 0; r < spec.size; r++) {
      for (let c = 0; c < spec.size; c++) {
        if (board[r][c] !== solution[r][c]) return false;
      }
    }
    clearWip();
    markLevelDone("sudoku", lvlIdx, ctx.isDaily);
    showVictory({
      emoji: "🔢",
      title: `¡Sudoku #${lvlIdx + 1} completo!`,
      msg: `Terminaste ${spec.label} sin errores.`,
      nextLabel: "Siguiente tablero →",
      onNext: () => startLevel(lvlIdx + 1),
      onHub: ctx.onExit,
    });
    return true;
  }

  function enterNumber(num) {
    const [r, c] = selected;
    if (givens[r][c]) {
      sfx.tap();
      return;
    }
    if (num === 0) {
      if (board[r][c] === 0 && notes[r][c].size === 0) return;
      pushHistory();
      board[r][c] = 0;
      notes[r][c].clear();
      saveWip();
      sfx.tap();
      render();
      return;
    }
    if (noteMode) {
      if (board[r][c] !== 0) return;
      pushHistory();
      if (notes[r][c].has(num)) notes[r][c].delete(num);
      else notes[r][c].add(num);
      saveWip();
      sfx.tap();
      render();
      return;
    }
    pushHistory();
    board[r][c] = num;
    notes[r][c].clear();
    if (hasConflict(r, c, num)) {
      sfx.error();
    } else {
      clearPeerNotes(r, c, num);
      sfx.place();
    }
    saveWip();
    render();
    checkWin();
  }

  function giveHint() {
    const [sr, sc] = selected;
    let target = !givens[sr][sc] && board[sr][sc] !== solution[sr][sc] ? [sr, sc] : null;
    if (!target) {
      for (let r = 0; r < spec.size && !target; r++) {
        for (let c = 0; c < spec.size; c++) {
          if (board[r][c] !== solution[r][c]) {
            target = [r, c];
            break;
          }
        }
      }
    }
    if (!target) return;
    const usedToken = consumeHintToken();
    if (!usedToken && !spendRupees(80)) {
      sfx.error();
      showToast("Necesitás 1 pista de la tienda o 80 rupias");
      return;
    }
    pushHistory();
    const [tr, tc] = target;
    board[tr][tc] = solution[tr][tc];
    notes[tr][tc].clear();
    clearPeerNotes(tr, tc, solution[tr][tc]);
    selected = [tr, tc];
    saveWip();
    sfx.clear(1);
    showToast(usedToken ? `✦ Pista aplicada (quedan ${getHintTokens()})` : "✦ Pista aplicada (-80 rupias)");
    render();
    checkWin();
  }

  function render() {
    const body = ctx.body;
    body.innerHTML = "";

    renderLevelStrip(body, "sudoku", Infinity, lvlIdx, startLevel);

    const modeStrip = document.createElement("div");
    modeStrip.className = "level-strip";
    FILTERS.forEach((f) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `lvl-pill ${f.id === activeFilter ? "active" : ""}`;
      b.textContent = f.label;
      b.addEventListener("click", () => {
        activeFilter = f.id;
        sfx.tap();
        startLevel(lvlIdx);
      });
      modeStrip.appendChild(b);
    });
    body.appendChild(modeStrip);

    const [sr, sc] = selected;
    const selVal = board[sr][sc];

    const gridEl = document.createElement("div");
    gridEl.className = "sd-grid";
    gridEl.style.gridTemplateColumns = `repeat(${spec.size}, 1fr)`;

    for (let r = 0; r < spec.size; r++) {
      for (let c = 0; c < spec.size; c++) {
        const cell = document.createElement("div");
        const val = board[r][c];
        const isSel = r === sr && c === sc;
        const isRel =
          r === sr ||
          c === sc ||
          (Math.floor(r / spec.boxR) === Math.floor(sr / spec.boxR) && Math.floor(c / spec.boxC) === Math.floor(sc / spec.boxC));
        const sameNum = selVal > 0 && val === selVal && !isSel;
        const conf = val > 0 && !givens[r][c] && hasConflict(r, c, val);

        cell.className = `sd-cell ${givens[r][c] ? "given" : ""} ${isRel ? "related" : ""} ${sameNum ? "same-num" : ""} ${isSel ? "selected" : ""} ${conf ? "conflict" : ""}`;
        if ((c + 1) % spec.boxC === 0 && c + 1 < spec.size) cell.style.borderRight = "2.5px solid var(--fg)";
        if ((r + 1) % spec.boxR === 0 && r + 1 < spec.size) cell.style.borderBottom = "2.5px solid var(--fg)";

        if (val > 0) {
          cell.textContent = String(val);
        } else if (notes[r][c].size > 0) {
          const nWrap = document.createElement("div");
          nWrap.className = "sd-notes";
          for (let d = 1; d <= spec.size; d++) {
            const sp = document.createElement("span");
            sp.textContent = notes[r][c].has(d) ? String(d) : "";
            nWrap.appendChild(sp);
          }
          cell.appendChild(nWrap);
        }

        cell.addEventListener("click", () => {
          selected = [r, c];
          sfx.tap();
          render();
        });
        gridEl.appendChild(cell);
      }
    }
    body.appendChild(gridEl);

    const digitCounts = new Array(spec.size + 1).fill(0);
    for (let r = 0; r < spec.size; r++) {
      for (let c = 0; c < spec.size; c++) {
        const v = board[r][c];
        if (v > 0 && !hasConflict(r, c, v)) digitCounts[v]++;
      }
    }

    const pad = document.createElement("div");
    pad.className = "sd-numpad";
    for (let d = 1; d <= spec.size; d++) {
      const rem = spec.size - digitCounts[d];
      const b = document.createElement("button");
      b.type = "button";
      b.className = `sd-num-btn ${rem <= 0 ? "done" : ""}`;
      b.innerHTML = `${d}<small>${rem > 0 ? rem : "✓"}</small>`;
      b.addEventListener("click", () => enterNumber(d));
      pad.appendChild(b);
    }
    const noteBtn = document.createElement("button");
    noteBtn.type = "button";
    noteBtn.className = `chip ${noteMode ? "active" : ""}`;
    noteBtn.textContent = noteMode ? "✎ Notas ON" : "✎ Notas";
    noteBtn.addEventListener("click", () => {
      noteMode = !noteMode;
      sfx.tap();
      render();
    });
    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "chip";
    delBtn.textContent = "⌫";
    delBtn.addEventListener("click", () => enterNumber(0));
    pad.appendChild(noteBtn);
    pad.appendChild(delBtn);
    body.appendChild(pad);
  }

  const onKeyDown = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key >= "1" && e.key <= String(spec.size)) {
      e.preventDefault();
      enterNumber(Number(e.key));
    } else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") {
      e.preventDefault();
      enterNumber(0);
    }
  };
  window.addEventListener("keydown", onKeyDown);
  ctx.onCleanup?.(() => window.removeEventListener("keydown", onKeyDown));

  ctx.setTools([
    {
      label: "↩",
      title: "Deshacer",
      onClick: () => {
        if (!history.length) return;
        const prev = history.pop();
        board = prev.board;
        notes = prev.notes.map((row) => row.map((arr) => new Set(arr)));
        saveWip();
        sfx.tap();
        render();
      },
    },
    {
      label: "✦",
      title: "Pista (usa 1 pista o 80 rupias)",
      onClick: giveHint,
    },
    {
      label: "↻",
      title: "Reiniciar tablero",
      onClick: () => {
        clearWip();
        sfx.tap();
        startLevel(lvlIdx, true);
      },
    },
  ]);

  startLevel(lvlIdx);
}
