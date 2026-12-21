import { ico } from "../core/icons.js";
import { sfx } from "../core/audio.js";
import { hashSeed, mulberry32, shuffleWithRng } from "../core/rng.js";
import {
  consumeHintToken,
  getExtraState,
  getHintTokens,
  markLevelDone,
  setExtraState,
  spendRupees,
} from "../core/storage.js";
import { launchConfetti, renderLevelStrip, showToast, showVictory } from "../core/hub.js";
import { getShrineDestination, WOW_DICT, WOW_SEEDS } from "./wow-dict.js";

const CLEAN_WORDS = (() => {
  const seen = new Set();
  const out = [];
  for (const raw of WOW_DICT) {
    const w = raw.trim().toUpperCase();
    if (!/^[A-ZÑ]{3,8}$/.test(w) || seen.has(w)) continue;
    seen.add(w);
    out.push(w);
  }
  return out;
})();

const CLEAN_SET = new Set(CLEAN_WORDS);

function countLetters(str) {
  const map = new Map();
  for (const ch of str) map.set(ch, (map.get(ch) || 0) + 1);
  return map;
}

function canSpellFrom(word, bagMap) {
  if (word.length > 7) return false;
  const need = countLetters(word);
  for (const [ch, cnt] of need) {
    if ((bagMap.get(ch) || 0) < cnt) return false;
  }
  return true;
}

function tryPlaceWord(grid, dirs, word, r, c, dir, size) {
  const dr = dir === "V" ? 1 : 0;
  const dc = dir === "H" ? 1 : 0;
  const pr = dir === "H" ? 1 : 0;
  const pc = dir === "V" ? 1 : 0;
  const len = word.length;
  if (r < 0 || c < 0 || r + dr * (len - 1) >= size || c + dc * (len - 1) >= size) return -1;

  const br = r - dr;
  const bc = c - dc;
  if (br >= 0 && br < size && bc >= 0 && bc < size && grid[br][bc] !== null) return -1;
  const ar = r + dr * len;
  const ac = c + dc * len;
  if (ar >= 0 && ar < size && ac >= 0 && ac < size && grid[ar][ac] !== null) return -1;

  let crosses = 0;
  for (let i = 0; i < len; i++) {
    const rr = r + dr * i;
    const cc = c + dc * i;
    const cur = grid[rr][cc];
    if (cur !== null) {
      if (cur !== word[i]) return -1;
      if (dirs[rr][cc] === dir || dirs[rr][cc] === "B") return -1;
      crosses++;
    } else {
      const n1r = rr - pr;
      const n1c = cc - pc;
      if (n1r >= 0 && n1r < size && n1c >= 0 && n1c < size && grid[n1r][n1c] !== null) return -1;
      const n2r = rr + pr;
      const n2c = cc + pc;
      if (n2r >= 0 && n2r < size && n2c >= 0 && n2c < size && grid[n2r][n2c] !== null) return -1;
    }
  }
  return crosses;
}

function commitWord(grid, dirs, word, r, c, dir) {
  const dr = dir === "V" ? 1 : 0;
  const dc = dir === "H" ? 1 : 0;
  for (let i = 0; i < word.length; i++) {
    const rr = r + dr * i;
    const cc = c + dc * i;
    if (grid[rr][cc] === null) {
      grid[rr][cc] = word[i];
      dirs[rr][cc] = dir;
    } else {
      dirs[rr][cc] = "B";
    }
  }
}

export function getLevel(idx) {
  const dest = getShrineDestination(idx);
  const targetCount = idx < 4 ? 4 : idx < 22 ? 5 : 6;
  const maxGrid = 8;

  const introPool = WOW_SEEDS.filter((w) => w.length === 5);
  const fullPool = WOW_SEEDS.filter((w) => w.length >= 6);

  for (let attempt = 0; attempt < 36; attempt++) {
    const rng = mulberry32(hashSeed("wow", idx, attempt));
    const seedPool = idx < 3 && introPool.length ? introPool : fullPool.length ? fullPool : WOW_SEEDS;
    let seedWord = seedPool[(idx + attempt * 7) % seedPool.length];
    if (seedWord.length > 7) seedWord = seedWord.slice(0, 7);

    const bag = countLetters(seedWord);
    const subwords = CLEAN_WORDS.filter((w) => w.length <= seedWord.length && canSpellFrom(w, bag));
    if (subwords.length < 4) continue;

    // Priorizar palabras largas + mezcla determinista para variedad infinita incluso repitiendo raíces
    const longFirst = subwords.filter((w) => w.length >= 4);
    const shortSubs = subwords.filter((w) => w.length === 3);
    const pool = [
      ...shuffleWithRng(longFirst, rng),
      ...shuffleWithRng(shortSubs, rng),
    ];

    const grid = Array.from({ length: maxGrid }, () => Array(maxGrid).fill(null));
    const dirs = Array.from({ length: maxGrid }, () => Array(maxGrid).fill(null));
    const placed = [];
    const used = new Set();

    const anchor = pool[0];
    const anchorDir = (idx + attempt) % 2 === 0 ? "H" : "V";
    const ar = anchorDir === "H" ? Math.floor(maxGrid / 2) : Math.floor((maxGrid - anchor.length) / 2);
    const ac = anchorDir === "V" ? Math.floor(maxGrid / 2) : Math.floor((maxGrid - anchor.length) / 2);
    commitWord(grid, dirs, anchor, ar, ac, anchorDir);
    placed.push({ word: anchor, r: ar, c: ac, dir: anchorDir });
    used.add(anchor);

    for (let pass = 0; pass < 3 && placed.length < targetCount; pass++) {
      for (const w of pool) {
        if (placed.length >= targetCount) break;
        if (used.has(w)) continue;
        const hCnt = placed.filter((x) => x.dir === "H").length;
        const vCnt = placed.filter((x) => x.dir === "V").length;
        const scanDirs = hCnt <= vCnt ? ["H", "V"] : ["V", "H"];

        let best = null;
        for (const dir of scanDirs) {
          for (let r = 0; r < maxGrid; r++) {
            for (let c = 0; c < maxGrid; c++) {
              const crosses = tryPlaceWord(grid, dirs, w, r, c, dir, maxGrid);
              if (crosses <= 0) continue;
              const score = crosses * 4 + (w.length >= 4 ? 1.5 : 0) + rng() * 0.8;
              if (!best || score > best.score) best = { r, c, dir, score };
            }
          }
        }
        if (best) {
          commitWord(grid, dirs, w, best.r, best.c, best.dir);
          placed.push({ word: w, r: best.r, c: best.c, dir: best.dir });
          used.add(w);
        }
      }
    }

    const hTot = placed.filter((x) => x.dir === "H").length;
    const vTot = placed.filter((x) => x.dir === "V").length;
    if (placed.length < 4 || hTot < 1 || vTot < 1) continue;

    // Recortar grilla exactamente al contenido
    let minR = maxGrid;
    let maxR = -1;
    let minC = maxGrid;
    let maxC = -1;
    for (let r = 0; r < maxGrid; r++) {
      for (let c = 0; c < maxGrid; c++) {
        if (grid[r][c] !== null) {
          if (r < minR) minR = r;
          if (r > maxR) maxR = r;
          if (c < minC) minC = c;
          if (c > maxC) maxC = c;
        }
      }
    }

    // Mínimo conjunto de letras para cubrir todas las palabras colocadas + raíz
    const letters = shuffleWithRng([...seedWord], rng);
    const bonusWords = new Set(subwords.filter((w) => !used.has(w)));

    return {
      dest,
      letters,
      rows: maxR - minR + 1,
      cols: maxC - minC + 1,
      words: placed.map((w) => ({ ...w, r: w.r - minR, c: w.c - minC })),
      bonusWords,
    };
  }

  // Fallback limpio garantizado (MARTES)
  return {
    dest,
    letters: ["M", "A", "R", "T", "E", "S"],
    rows: 5,
    cols: 6,
    words: [
      { word: "MARTES", r: 2, c: 0, dir: "H" },
      { word: "ARTE", r: 1, c: 1, dir: "V" },
      { word: "TRES", r: 2, c: 3, dir: "V" },
      { word: "MAR", r: 2, c: 0, dir: "V" },
    ],
    bonusWords: new Set(["MARES", "META", "TEMA", "MASA", "MESA", "SER", "RES", "MAS", "MES"]),
  };
}

export function mountWow(ctx) {
  let lvlIdx = Math.max(0, ctx.initialLevel || 0);
  let activeLvl = null;
  let letters = [];
  let solGrid = [];
  let revealed = [];
  let foundWords = new Set();
  let foundBonus = new Set();
  let showBonusList = false;
  let selectedCell = null;
  let kbIndices = [];
  let chain = [];
  let dragging = false;
  let pointerPos = null;
  let nodeCoords = [];
  let promptExpired = false;
  let shakeTimer = null;
  const promptTimer = setTimeout(() => {
    promptExpired = true;
    paintWheel();
  }, 10000);

  const defaultSave = { coins: 30 };
  let prog = getExtraState("wow", defaultSave);

  let wheelEl = null;
  let svgEl = null;
  let pillEl = null;
  let nodeEls = [];
  let gridEl = null;
  let topInfoEl = null;

  function saveProg() {
    setExtraState("wow", prog);
  }

  function saveWip() {
    if (ctx.isDaily) return;
    setExtraState("wow_wip", {
      lvlIdx,
      foundWords: [...foundWords],
      foundBonus: [...foundBonus],
      revealed: revealed.map((r) => [...r]),
    });
  }

  function clearWip() {
    setExtraState("wow_wip", { lvlIdx: -1 });
  }

  function initLevel(idx, resetWip = false) {
    lvlIdx = Math.max(0, idx);
    activeLvl = getLevel(lvlIdx);
    letters = [...activeLvl.letters];
    solGrid = Array.from({ length: activeLvl.rows }, () => Array(activeLvl.cols).fill(null));
    revealed = Array.from({ length: activeLvl.rows }, () => Array(activeLvl.cols).fill(false));
    foundWords = new Set();
    foundBonus = new Set();
    showBonusList = false;
    selectedCell = null;
    kbIndices = [];
    chain = [];
    dragging = false;
    pointerPos = null;

    activeLvl.words.forEach((w) => {
      const dr = w.dir === "V" ? 1 : 0;
      const dc = w.dir === "H" ? 1 : 0;
      for (let i = 0; i < w.word.length; i++) {
        solGrid[w.r + dr * i][w.c + dc * i] = w.word[i];
      }
    });

    if (!resetWip && !ctx.isDaily) {
      const wip = getExtraState("wow_wip", { lvlIdx: -1 });
      if (wip.lvlIdx === lvlIdx && Array.isArray(wip.revealed) && wip.revealed.length === activeLvl.rows) {
        revealed = wip.revealed.map((row, r) =>
          Array.isArray(row) && row.length === activeLvl.cols
            ? row.map((v, c) => Boolean(v && solGrid[r][c]))
            : Array(activeLvl.cols).fill(false)
        );
        if (Array.isArray(wip.foundWords)) wip.foundWords.forEach((w) => foundWords.add(w));
        if (Array.isArray(wip.foundBonus)) wip.foundBonus.forEach((w) => foundBonus.add(w));
      }
    }

    ctx.setMeta(`Santuario ${lvlIdx + 1}: ${activeLvl.dest.name}`);
    render();
  }

  function revealWord(wObj) {
    const dr = wObj.dir === "V" ? 1 : 0;
    const dc = wObj.dir === "H" ? 1 : 0;
    for (let i = 0; i < wObj.word.length; i++) {
      revealed[wObj.r + dr * i][wObj.c + dc * i] = true;
    }
    foundWords.add(wObj.word);
  }

  function checkVictory() {
    for (let r = 0; r < activeLvl.rows; r++) {
      for (let c = 0; c < activeLvl.cols; c++) {
        if (solGrid[r][c] && !revealed[r][c]) return false;
      }
    }
    prog.coins += 10;
    saveProg();
    clearWip();
    markLevelDone("wow", lvlIdx, ctx.isDaily);
    launchConfetti();
    sfx.win();
    showVictory({
      emoji: activeLvl.dest.emoji,
      keepEmoji: true,
      title: `¡Santuario ${activeLvl.dest.name} superado!`,
      msg: `Descubriste todas las palabras del santuario ${lvlIdx + 1} y ganaste +10 rupias.`,
      nextLabel: "Siguiente santuario →",
      onNext: () => initLevel(lvlIdx + 1),
      onHub: ctx.onExit,
    });
    return true;
  }

  function submitChain(word) {
    if (word.length < 3) {
      if (word.length === 2) sfx.tap();
      return;
    }
    const target = activeLvl.words.find((w) => w.word === word);
    if (target) {
      if (foundWords.has(word)) {
        sfx.tap();
        showToast("Ya estaba en el tablero ✓");
        return;
      }
      revealWord(target);
      saveWip();
      sfx.clear(2);
      paintGridAndHud();
      checkVictory();
      return;
    }

    if (activeLvl.bonusWords.has(word) || CLEAN_SET.has(word)) {
      if (foundBonus.has(word)) {
        sfx.tap();
        showToast("Palabra extra ya sumada");
      } else {
        foundBonus.add(word);
        const chest = foundBonus.size % 5 === 0 ? 5 : 0;
        prog.coins += 2 + chest;
        saveProg();
        if (chest > 0) {
          sfx.combo(2);
          showToast(`¡Cofre x5 extras! +${2 + chest} rupias (${word})`);
        } else {
          sfx.snap(foundBonus.size);
          showToast(`+2 rupias · Extra: ${word}`);
        }
        paintGridAndHud();
      }
      return;
    }

    sfx.error();
    if (pillEl) {
      pillEl.textContent = word;
      pillEl.style.visibility = "visible";
      pillEl.classList.remove("shake");
      void pillEl.offsetWidth;
      pillEl.classList.add("shake");
      clearTimeout(shakeTimer);
      shakeTimer = setTimeout(() => {
        if (pillEl) pillEl.classList.remove("shake");
        if (!chain.length) paintWheel();
      }, 320);
    }
  }

  function paintWheel() {
    if (!svgEl || !pillEl) return;
    nodeEls.forEach((el, i) => {
      el.classList.toggle("active", chain.includes(i));
    });
    const txt = chain.map((i) => letters[i]).join("");
    const idleText = promptExpired ? "" : "Deslizá sobre las letras";
    pillEl.textContent = txt || idleText;
    pillEl.style.visibility = txt || !promptExpired ? "visible" : "hidden";

    svgEl.innerHTML = "";
    if (!chain.length) return;
    const pts = chain.map((idx) => nodeCoords[idx]);
    const pathParts = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x} ${y}`);
    if (pointerPos && dragging) {
      pathParts.push(`L ${pointerPos[0]} ${pointerPos[1]}`);
    }
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", pathParts.join(" "));
    path.setAttribute("stroke", activeLvl.dest.color);
    path.setAttribute("stroke-width", "9");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    path.setAttribute("fill", "none");
    path.setAttribute("opacity", "0.75");
    svgEl.appendChild(path);
  }

  function paintGridAndHud() {
    if (topInfoEl) {
      topInfoEl.innerHTML = "";
      const leftSpan = document.createElement("span");
      leftSpan.textContent = `${activeLvl.dest.emoji} ${foundWords.size}/${activeLvl.words.length} palabras`;

      const bonusBtn = document.createElement("button");
      bonusBtn.type = "button";
      bonusBtn.className = "wow-bonus-chip";
      const nextChest = 5 - (foundBonus.size % 5);
      bonusBtn.innerHTML = `${ico("gift")} ${foundBonus.size} (falta ${nextChest})`;
      bonusBtn.title = "Ver palabras extra encontradas";
      bonusBtn.addEventListener("click", () => {
        showBonusList = !showBonusList;
        sfx.tap();
        render();
      });

      const coinSpan = document.createElement("span");
      coinSpan.innerHTML = `${ico("redRupee")} ${prog.coins}`;

      topInfoEl.append(leftSpan, bonusBtn, coinSpan);
    }
    if (!gridEl) return;
    const cells = gridEl.querySelectorAll(".wow-cell");
    for (let r = 0; r < activeLvl.rows; r++) {
      for (let c = 0; c < activeLvl.cols; c++) {
        const cell = cells[r * activeLvl.cols + c];
        if (!solGrid[r][c]) continue;
        const shown = revealed[r][c];
        const isTargeted = !shown && selectedCell && selectedCell[0] === r && selectedCell[1] === c;
        cell.className = `wow-cell slot ${shown ? "shown" : ""} ${isTargeted ? "targeted" : ""}`;
        cell.textContent = shown ? solGrid[r][c] : "";
      }
    }
  }

  function giveHint() {
    const hidden = [];
    for (let r = 0; r < activeLvl.rows; r++) {
      for (let c = 0; c < activeLvl.cols; c++) {
        if (solGrid[r][c] && !revealed[r][c]) hidden.push([r, c]);
      }
    }
    if (!hidden.length) return;
    const usedToken = consumeHintToken();
    let paidFrom = usedToken ? "token" : null;
    if (!paidFrom && prog.coins >= 10) {
      prog.coins -= 10;
      saveProg();
      paidFrom = "local";
    }
    if (!paidFrom && spendRupees(100)) {
      paidFrom = "rupees";
    }
    if (!paidFrom) {
      sfx.error();
      showToast("Necesitás 1 pista o 100 rupias");
      return;
    }
    let target = hidden[0];
    if (selectedCell && solGrid[selectedCell[0]]?.[selectedCell[1]] && !revealed[selectedCell[0]][selectedCell[1]]) {
      target = selectedCell;
    }
    const [hr, hc] = target;
    revealed[hr][hc] = true;
    selectedCell = null;
    // Si toda una palabra se completó con pistas, marcarla encontrada
    activeLvl.words.forEach((w) => {
      const dr = w.dir === "V" ? 1 : 0;
      const dc = w.dir === "H" ? 1 : 0;
      let full = true;
      for (let i = 0; i < w.word.length; i++) {
        if (!revealed[w.r + dr * i][w.c + dc * i]) full = false;
      }
      if (full) foundWords.add(w.word);
    });
    sfx.clear(1);
    if (paidFrom === "token") {
      showToast(`✦ Letra revelada (quedan ${getHintTokens()} pistas)`);
    } else if (paidFrom === "rupees") {
      showToast("✦ Letra revelada (-100 rupias)");
    }
    saveWip();
    paintGridAndHud();
    checkVictory();
  }

  function shuffleWheel() {
    const rng = mulberry32((Date.now() ^ (lvlIdx * 97)) >>> 0);
    letters = shuffleWithRng(letters, rng);
    sfx.tap();
    render();
  }

  function render() {
    const body = ctx.body;
    body.innerHTML = "";

    renderLevelStrip(body, "wow", Infinity, lvlIdx, initLevel);

    topInfoEl = document.createElement("div");
    topInfoEl.className = "panel wow-top-row";
    body.appendChild(topInfoEl);

    if (showBonusList) {
      const box = document.createElement("div");
      box.className = "panel wow-bonus-box";
      box.textContent = foundBonus.size
        ? `Palabras extra (+2 rupias c/u · +5 cada 5): ${[...foundBonus].join(" · ")}`
        : "Todavía no sumaste palabras extra válidas en este tablero.";
      body.appendChild(box);
    }

    gridEl = document.createElement("div");
    gridEl.className = "wow-grid";
    const maxCell = Math.min(42, Math.floor(210 / activeLvl.rows), Math.floor(320 / activeLvl.cols));
    gridEl.style.width = `${activeLvl.cols * maxCell + (activeLvl.cols - 1) * 4}px`;
    gridEl.style.gridTemplateColumns = `repeat(${activeLvl.cols}, 1fr)`;
    for (let r = 0; r < activeLvl.rows; r++) {
      for (let c = 0; c < activeLvl.cols; c++) {
        const cell = document.createElement("div");
        cell.className = solGrid[r][c] ? "wow-cell slot" : "wow-cell empty";
        if (maxCell < 34) cell.style.fontSize = "0.82rem";
        if (solGrid[r][c]) {
          cell.addEventListener("click", () => {
            if (revealed[r][c]) return;
            selectedCell = selectedCell && selectedCell[0] === r && selectedCell[1] === c ? null : [r, c];
            sfx.tap();
            paintGridAndHud();
          });
        }
        gridEl.appendChild(cell);
      }
    }
    body.appendChild(gridEl);

    const pillWrap = document.createElement("div");
    pillWrap.style.cssText = "display:flex;justify-content:center;";
    pillEl = document.createElement("div");
    pillEl.className = "wow-pill";
    pillWrap.appendChild(pillEl);
    body.appendChild(pillWrap);

    const wWrap = document.createElement("div");
    wWrap.className = "wow-wheel-wrap";

    const shufBtn = document.createElement("button");
    shufBtn.type = "button";
    shufBtn.className = "icon-pill";
    shufBtn.title = "Mezclar letras";
    shufBtn.textContent = "⇄";
    shufBtn.addEventListener("click", shuffleWheel);
    wWrap.appendChild(shufBtn);

    wheelEl = document.createElement("div");
    wheelEl.className = "wow-wheel";
    svgEl = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svgEl.setAttribute("viewBox", "0 0 194 194");
    wheelEl.appendChild(svgEl);

    nodeCoords = [];
    nodeEls = [];
    const n = letters.length;
    const rad = n >= 7 ? 66 : 62;
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / n;
      const nx = 97 + Math.cos(ang) * rad;
      const ny = 97 + Math.sin(ang) * rad;
      nodeCoords.push([nx, ny]);

      const node = document.createElement("div");
      node.className = "wow-node";
      node.style.left = `${nx}px`;
      node.style.top = `${ny}px`;
      node.textContent = letters[i];
      wheelEl.appendChild(node);
      nodeEls.push(node);
    }

    const toWheelPt = (ev) => {
      const rect = wheelEl.getBoundingClientRect();
      return [
        ((ev.clientX - rect.left) / rect.width) * 194,
        ((ev.clientY - rect.top) / rect.height) * 194,
      ];
    };

    const hitNode = (px, py) => {
      let best = -1;
      let bestDist = 27;
      for (let i = 0; i < nodeCoords.length; i++) {
        const [nx, ny] = nodeCoords[i];
        const d = Math.hypot(px - nx, py - ny);
        if (d <= bestDist) {
          bestDist = d;
          best = i;
        }
      }
      return best;
    };

    const onMove = (ev) => {
      if (!dragging) return;
      const [px, py] = toWheelPt(ev);
      pointerPos = [px, py];
      const hit = hitNode(px, py);
      if (hit !== -1) {
        if (chain.length >= 2 && hit === chain[chain.length - 2]) {
          chain.pop();
          sfx.tap();
        } else if (!chain.includes(hit)) {
          chain.push(hit);
          sfx.bubble(chain.length);
        }
      }
      paintWheel();
    };

    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      pointerPos = null;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      const word = chain.map((i) => letters[i]).join("");
      chain = [];
      paintWheel();
      submitChain(word);
    };

    wheelEl.addEventListener("pointerdown", (ev) => {
      ev.preventDefault();
      const [px, py] = toWheelPt(ev);
      const hit = hitNode(px, py);
      if (hit === -1) return;
      dragging = true;
      chain = [hit];
      pointerPos = [px, py];
      sfx.bubble(1);
      paintWheel();
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    });

    wWrap.appendChild(wheelEl);

    const hintBtn = document.createElement("button");
    hintBtn.type = "button";
    hintBtn.className = "icon-pill";
    hintBtn.title = "Revelar una letra (-100 rupias)";
    hintBtn.textContent = "✦";
    hintBtn.addEventListener("click", giveHint);
    wWrap.appendChild(hintBtn);

    body.appendChild(wWrap);

    paintGridAndHud();
    paintWheel();
  }

  const onKeyDown = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || !activeLvl) return;
    if (e.key === "Backspace") {
      e.preventDefault();
      kbIndices.pop();
      chain = [...kbIndices];
      paintWheel();
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const word = kbIndices.map((i) => letters[i]).join("");
      kbIndices = [];
      chain = [];
      paintWheel();
      submitChain(word);
      return;
    }
    const ch = e.key.toUpperCase();
    if (/^[A-ZÑ]$/.test(ch)) {
      const idx = letters.findIndex((l, i) => l === ch && !kbIndices.includes(i));
      if (idx !== -1) {
        kbIndices.push(idx);
        chain = [...kbIndices];
        sfx.bubble(chain.length);
        paintWheel();
      }
    }
  };
  window.addEventListener("keydown", onKeyDown);
  ctx.onCleanup?.(() => {
    clearTimeout(promptTimer);
    clearTimeout(shakeTimer);
    window.removeEventListener("keydown", onKeyDown);
  });

  ctx.setTools([
    {
      label: "✦",
      title: "Pista (-100 rupias)",
      onClick: giveHint,
    },
    {
      label: "⇄",
      title: "Mezclar rueda",
      onClick: shuffleWheel,
    },
  ]);

  initLevel(lvlIdx);
}
