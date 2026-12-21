import { sfx } from "../core/audio.js";
import { hashSeed, mulberry32, shuffleWithRng } from "../core/rng.js";
import {
  consumeHintToken,
  getActiveLevel,
  getExtraState,
  getHintTokens,
  markLevelDone,
  setExtraState,
  spendRupees,
} from "../core/storage.js";
import { renderLevelStrip, showToast, showVictory } from "../core/hub.js";
import { RUPEE_SVG } from "../core/rupees.js";
import { WS_CATEGORIES } from "./wordsearch-bank.js";

const DIFFS = [
  {
    id: "easy",
    label: "Fácil",
    size: 9,
    wordCount: 7,
    minLen: 4,
    maxLen: 8,
    reward: 8,
    dirs: [[0, 1], [1, 0], [1, 1]],
    decoyRate: 0.15,
  },
  {
    id: "medium",
    label: "Media",
    size: 11,
    wordCount: 10,
    minLen: 5,
    maxLen: 9,
    reward: 15,
    dirs: [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1]],
    decoyRate: 0.35,
  },
  {
    id: "hard",
    label: "Difícil",
    size: 13,
    wordCount: 13,
    minLen: 5,
    maxLen: 11,
    reward: 24,
    dirs: [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]],
    decoyRate: 0.6,
  },
  {
    id: "expert",
    label: "Experto",
    size: 14,
    wordCount: 16,
    minLen: 6,
    maxLen: 12,
    reward: 38,
    dirs: [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]],
    decoyRate: 0.85,
  },
];

const WORD_PALETTE = [
  "rgba(30, 122, 86, 0.30)",
  "rgba(45, 127, 168, 0.30)",
  "rgba(200, 147, 51, 0.32)",
  "rgba(142, 124, 195, 0.32)",
  "rgba(216, 116, 142, 0.30)",
  "rgba(217, 119, 87, 0.30)",
];

const ALPHABET = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";

function generatePuzzle(diff, lvlIdx) {
  const rng = mulberry32(hashSeed("wordsearch", diff.id, lvlIdx));
  const cat = WS_CATEGORIES[(lvlIdx + DIFFS.indexOf(diff) * 3) % WS_CATEGORIES.length];
  const n = diff.size;

  // Filtrar candidatas que entren en la grilla y ordenadas de más largas a más cortas
  const pool = shuffleWithRng(
    cat.words.filter((w) => w.length >= diff.minLen && w.length <= Math.min(diff.maxLen, n)),
    rng
  );
  // Complementar con palabras de otra categoría si en Experto faltan palabras largas
  if (pool.length < diff.wordCount + 3) {
    const extraCat = WS_CATEGORIES[(lvlIdx + 5) % WS_CATEGORIES.length];
    extraCat.words.forEach((w) => {
      if (w.length >= diff.minLen && w.length <= Math.min(diff.maxLen, n) && !pool.includes(w)) {
        pool.push(w);
      }
    });
  }

  const grid = Array.from({ length: n }, () => Array(n).fill(""));
  const placed = [];

  for (const word of pool) {
    if (placed.length >= diff.wordCount) break;
    const dirs = shuffleWithRng(diff.dirs, rng);
    let best = null;
    let bestScore = -1;

    for (let attempt = 0; attempt < 90; attempt++) {
      const [dr, dc] = dirs[attempt % dirs.length];
      const r0 = Math.floor(rng() * n);
      const c0 = Math.floor(rng() * n);
      const rEnd = r0 + dr * (word.length - 1);
      const cEnd = c0 + dc * (word.length - 1);
      if (rEnd < 0 || rEnd >= n || cEnd < 0 || cEnd >= n) continue;

      let ok = true;
      let overlaps = 0;
      for (let i = 0; i < word.length; i++) {
        const ch = grid[r0 + dr * i][c0 + dc * i];
        if (ch !== "" && ch !== word[i]) {
          ok = false;
          break;
        }
        if (ch === word[i]) overlaps++;
      }
      if (!ok) continue;

      // En dificultades altas, premiar cruces para una grilla más densa y exigente
      const score = overlaps * 5 + (dr !== 0 && dc !== 0 ? 2 : 0) + (dr < 0 || dc < 0 ? 2 : 0) + rng();
      if (score > bestScore) {
        bestScore = score;
        best = { word, r0, c0, dr, dc };
      }
    }

    if (best) {
      const cells = [];
      for (let i = 0; i < best.word.length; i++) {
        const r = best.r0 + best.dr * i;
        const c = best.c0 + best.dc * i;
        grid[r][c] = best.word[i];
        cells.push(`${r},${c}`);
      }
      placed.push({ ...best, cells, color: WORD_PALETTE[placed.length % WORD_PALETTE.length] });
    }
  }

  // En Difícil/Experto: sembrar falsos inicios de 2-3 letras para subir exigencia real
  const letterBag = placed.map((p) => p.word).join("") || ALPHABET;
  if (diff.decoyRate >= 0.6) {
    const decoyTries = diff.id === "expert" ? 26 : 12;
    for (let t = 0; t < decoyTries; t++) {
      const w = placed[Math.floor(rng() * placed.length)]?.word;
      if (!w || w.length < 4) continue;
      const stub = w.slice(0, 2 + (rng() < 0.4 ? 1 : 0));
      const [dr, dc] = diff.dirs[Math.floor(rng() * diff.dirs.length)];
      const r0 = Math.floor(rng() * n);
      const c0 = Math.floor(rng() * n);
      const rEnd = r0 + dr * (stub.length - 1);
      const cEnd = c0 + dc * (stub.length - 1);
      if (rEnd < 0 || rEnd >= n || cEnd < 0 || cEnd >= n) continue;
      let canPut = true;
      for (let i = 0; i < stub.length; i++) {
        if (grid[r0 + dr * i][c0 + dc * i] !== "") {
          canPut = false;
          break;
        }
      }
      if (canPut) {
        for (let i = 0; i < stub.length; i++) {
          grid[r0 + dr * i][c0 + dc * i] = stub[i];
        }
      }
    }
  }

  // Rellenar celdas vacías (usando letras de las palabras según decoyRate)
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c] === "") {
        if (rng() < diff.decoyRate) {
          grid[r][c] = letterBag[Math.floor(rng() * letterBag.length)];
        } else {
          grid[r][c] = ALPHABET[Math.floor(rng() * ALPHABET.length)];
        }
      }
    }
  }

  return {
    category: cat.name,
    size: n,
    grid,
    words: placed,
  };
}

export function mountWordSearch(ctx) {
  const saved = getExtraState("wordsearch", { diffId: "easy" });
  let diff = DIFFS.find((d) => d.id === saved.diffId) || DIFFS[0];
  let lvlIdx = Math.max(0, ctx.initialLevel || getActiveLevel(`wordsearch_${diff.id}`) || 0);
  let puzzle = null;
  let foundWords = new Set();
  let hintCellKey = null;

  let sel = {
    active: false,
    pointerId: null,
    r0: -1,
    c0: -1,
    cells: [],
  };

  function gameKey() {
    return `wordsearch_${diff.id}`;
  }

  function wipKey() {
    return `wordsearch_wip_${diff.id}`;
  }

  function saveWip() {
    setExtraState(wipKey(), {
      lvlIdx,
      found: Array.from(foundWords),
    });
  }

  function clearWip() {
    setExtraState(wipKey(), null);
  }

  function initLevel(idx, forceReset = false) {
    lvlIdx = Math.max(0, idx);
    puzzle = generatePuzzle(diff, lvlIdx);
    foundWords = new Set();
    if (!forceReset) {
      const wip = getExtraState(wipKey(), null);
      if (wip && wip.lvlIdx === lvlIdx && Array.isArray(wip.found)) {
        const valid = new Set(puzzle.words.map((w) => w.word));
        wip.found.forEach((w) => {
          if (valid.has(w)) foundWords.add(w);
        });
      }
    } else {
      clearWip();
    }
    hintCellKey = null;
    sel = { active: false, pointerId: null, r0: -1, c0: -1, cells: [] };
    ctx.setMeta(`${diff.label} (${puzzle.size}×${puzzle.size}) · ${puzzle.category}`);
    render();
  }

  function lineCells(r0, c0, r1, c1) {
    const dr = r1 - r0;
    const dc = c1 - c0;
    if (dr === 0 && dc === 0) return [[r0, c0]];
    const adR = Math.abs(dr);
    const adC = Math.abs(dc);
    let stepR = 0;
    let stepC = 0;
    let len = 0;

    // Snap limpio a las 8 direcciones (horizontal, vertical o 45°)
    if (adR * 2 < adC) {
      stepC = Math.sign(dc);
      len = adC;
    } else if (adC * 2 < adR) {
      stepR = Math.sign(dr);
      len = adR;
    } else {
      stepR = Math.sign(dr);
      stepC = Math.sign(dc);
      len = Math.max(adR, adC);
    }

    const out = [];
    for (let i = 0; i <= len; i++) {
      const r = r0 + stepR * i;
      const c = c0 + stepC * i;
      if (r < 0 || c < 0 || r >= puzzle.size || c >= puzzle.size) break;
      out.push([r, c]);
    }
    return out;
  }

  function commitSelection() {
    if (sel.cells.length < 2) return;
    const fwd = sel.cells.map(([r, c]) => puzzle.grid[r][c]).join("");
    const rev = [...fwd].reverse().join("");
    const match = puzzle.words.find(
      (w) => !foundWords.has(w.word) && (w.word === fwd || w.word === rev)
    );

    if (match) {
      foundWords.add(match.word);
      if (hintCellKey && match.cells.includes(hintCellKey)) hintCellKey = null;
      sfx.note(foundWords.size);
      if (foundWords.size === puzzle.words.length) {
        clearWip();
        const { awarded } = markLevelDone(gameKey(), lvlIdx, ctx.isDaily, diff.reward);
        markLevelDone("wordsearch", lvlIdx, false, 0);
        setTimeout(() => {
          showVictory({
            emoji: "🔎",
            title: `¡Sopa ${diff.label} completa!`,
            msg: `Encontraste las ${puzzle.words.length} palabras de ${puzzle.category}.`,
            rupees: awarded,
            nextLabel: "Siguiente sopa →",
            onNext: () => initLevel(lvlIdx + 1),
            onHub: ctx.onExit,
          });
        }, 260);
      } else {
        saveWip();
      }
    } else if (sel.cells.length >= 3) {
      sfx.tap();
    }
  }

  function useHint() {
    const pending = puzzle.words.filter((w) => !foundWords.has(w.word));
    if (!pending.length) return;
    const usedToken = consumeHintToken();
    if (!usedToken) {
      if (!spendRupees(100)) {
        sfx.error();
        showToast("Sin pistas disponibles (necesitás 100 rupias o comprá en la Tienda)");
        return;
      }
    }
    const pick = pending[0];
    hintCellKey = pick.cells[0];
    sfx.clear(1);
    showToast(usedToken ? `✦ Primera letra de "${pick.word}" (quedan ${getHintTokens()})` : `✦ Primera letra de "${pick.word}" (-100 rupias)`);
    render();
  }

  function render() {
    const body = ctx.body;
    body.innerHTML = "";

    const diffBar = document.createElement("div");
    diffBar.className = "ws-diff-bar";
    DIFFS.forEach((d) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `chip ${diff.id === d.id ? "active" : ""}`;
      b.innerHTML = `${d.label} (+${d.reward} ${RUPEE_SVG})`;
      b.addEventListener("click", () => {
        if (diff.id === d.id) return;
        diff = d;
        setExtraState("wordsearch", { diffId: d.id });
        sfx.tap();
        initLevel(getActiveLevel(gameKey()) || 0);
      });
      diffBar.appendChild(b);
    });
    body.appendChild(diffBar);

    renderLevelStrip(body, gameKey(), Infinity, lvlIdx, initLevel);

    const note = document.createElement("div");
    note.className = "game-note";
    note.textContent = `${puzzle.category} · ${foundWords.size}/${puzzle.words.length} palabras · ✦ Pistas: ${getHintTokens()}`;
    body.appendChild(note);

    // Precalcular mapa de celdas ya encontradas
    const cellBgMap = new Map();
    puzzle.words.forEach((w) => {
      if (!foundWords.has(w.word)) return;
      w.cells.forEach((k) => {
        if (!cellBgMap.has(k)) cellBgMap.set(k, w.color);
      });
    });

    const boardPanel = document.createElement("div");
    boardPanel.className = `panel ws-board-panel size-${puzzle.size}`;

    const gridEl = document.createElement("div");
    gridEl.className = "ws-grid";
    gridEl.style.setProperty("--ws-n", String(puzzle.size));

    const cellEls = new Map();
    for (let r = 0; r < puzzle.size; r++) {
      for (let c = 0; c < puzzle.size; c++) {
        const key = `${r},${c}`;
        const cell = document.createElement("div");
        cell.className = `ws-cell ${cellBgMap.has(key) ? "found" : ""} ${hintCellKey === key ? "hint" : ""}`;
        cell.dataset.r = String(r);
        cell.dataset.c = String(c);
        cell.textContent = puzzle.grid[r][c];
        if (cellBgMap.has(key)) cell.style.background = cellBgMap.get(key);
        gridEl.appendChild(cell);
        cellEls.set(key, cell);
      }
    }

    const previewEl = document.createElement("div");
    previewEl.className = "ws-preview-word";
    previewEl.textContent = "Deslizá sobre las letras para marcar una palabra";

    const paintSelection = () => {
      cellEls.forEach((el) => el.classList.remove("selecting"));
      if (!sel.cells.length) {
        previewEl.textContent = "Deslizá sobre las letras para marcar una palabra";
        return;
      }
      const txt = sel.cells.map(([r, c]) => puzzle.grid[r][c]).join("");
      previewEl.textContent = txt;
      sel.cells.forEach(([r, c]) => {
        cellEls.get(`${r},${c}`)?.classList.add("selecting");
      });
    };

    const hitCell = (x, y) => {
      const el = document.elementFromPoint(x, y)?.closest?.(".ws-cell");
      if (!el || !gridEl.contains(el)) return null;
      return { r: Number(el.dataset.r), c: Number(el.dataset.c) };
    };

    gridEl.addEventListener("pointerdown", (e) => {
      const h = hitCell(e.clientX, e.clientY);
      if (!h) return;
      e.preventDefault();
      gridEl.setPointerCapture?.(e.pointerId);
      sel = { active: true, pointerId: e.pointerId, r0: h.r, c0: h.c, cells: [[h.r, h.c]] };
      paintSelection();
    });

    gridEl.addEventListener("pointermove", (e) => {
      if (!sel.active || e.pointerId !== sel.pointerId) return;
      const h = hitCell(e.clientX, e.clientY);
      if (!h) return;
      sel.cells = lineCells(sel.r0, sel.c0, h.r, h.c);
      paintSelection();
    });

    const finishSel = () => {
      if (!sel.active) return;
      sel.active = false;
      commitSelection();
      sel.cells = [];
      render();
    };
    gridEl.addEventListener("pointerup", finishSel);
    gridEl.addEventListener("pointercancel", finishSel);

    boardPanel.appendChild(gridEl);
    boardPanel.appendChild(previewEl);
    body.appendChild(boardPanel);

    // Banco de palabras
    const bank = document.createElement("div");
    bank.className = "ws-word-bank panel";
    puzzle.words.forEach((w) => {
      const chip = document.createElement("span");
      chip.className = `ws-word-chip ${foundWords.has(w.word) ? "found" : ""}`;
      chip.textContent = w.word;
      bank.appendChild(chip);
    });
    body.appendChild(bank);
  }

  ctx.setTools([
    { label: "✦", title: "Pista (usa 1 pista o 100 rupias)", onClick: useHint },
    {
      label: "↻",
      title: "Nueva sopa de esta dificultad",
      onClick: () => {
        sfx.tap();
        initLevel(lvlIdx + 1, true);
      },
    },
  ]);

  initLevel(lvlIdx);
}
