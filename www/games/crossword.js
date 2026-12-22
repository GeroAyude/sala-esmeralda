import { sfx } from "../core/audio.js";
import { hashSeed, mulberry32, shuffleWithRng } from "../core/rng.js";
import { consumeHintToken, getExtraState, getHintTokens, markLevelDone, setExtraState, spendRupees } from "../core/storage.js";
import { renderLevelStrip, showToast, showVictory } from "../core/hub.js";
import { CROSSWORD_THEMES } from "./crossword-bank.js";

export const LEVELS = [
  {
    name: "Café y Mañana",
    rows: 9,
    cols: 9,
    words: [
      { word: "MEDIALUNA", clue: "Clásica factura curva de panadería", r: 4, c: 0, dir: "H" },
      { word: "DESAYUNO", clue: "Primera comida del día", r: 1, c: 4, dir: "V" },
      { word: "TOSTADA", clue: "Pan doradito para untar", r: 0, c: 8, dir: "V" },
      { word: "AZUCAR", clue: "Endulza el té o el café", r: 2, c: 6, dir: "V" },
      { word: "CAFE", clue: "Bebida aromática bien caliente", r: 1, c: 1, dir: "V" },
      { word: "MIEL", clue: "Dulce natural hecho por abejas", r: 4, c: 0, dir: "V" },
      { word: "JUGO", clue: "Bebida exprimida de naranja", r: 8, c: 1, dir: "H" },
    ],
  },
  {
    name: "Viajes y Rutas",
    rows: 9,
    cols: 9,
    words: [
      { word: "PASAPORTE", clue: "Documento para cruzar fronteras", r: 4, c: 0, dir: "H" },
      { word: "VALIJA", clue: "Equipaje con ruedas para viajar", r: 3, c: 1, dir: "V" },
      { word: "BOLETO", clue: "Ticket para subir al tren o colectivo", r: 0, c: 7, dir: "V" },
      { word: "AVION", clue: "Transporte aéreo rápido", r: 1, c: 5, dir: "V" },
      { word: "PLAYA", clue: "Costa de arena junto al mar", r: 0, c: 3, dir: "V" },
      { word: "MAPA", clue: "Dibujo de calles o caminos", r: 0, c: 1, dir: "H" },
    ],
  },
  {
    name: "Cine y Series",
    rows: 8,
    cols: 9,
    words: [
      { word: "PANTALLA", clue: "Superficie grande donde se proyecta", r: 3, c: 0, dir: "H" },
      { word: "ESTRENO", clue: "Primera proyección de una película", r: 1, c: 3, dir: "V" },
      { word: "POPCORN", clue: "Pochoclo clásico de la sala", r: 1, c: 0, dir: "V" },
      { word: "CORTINA", clue: "Telón que abre antes del show", r: 7, c: 2, dir: "H" },
      { word: "CAMARA", clue: "Aparato que filma cada escena", r: 0, c: 7, dir: "V" },
    ],
  },
  {
    name: "Naturaleza Viva",
    rows: 7,
    cols: 8,
    words: [
      { word: "CASCADA", clue: "Caída de agua entre piedras", r: 3, c: 0, dir: "H" },
      { word: "SENDERO", clue: "Caminito para caminar en la sierra", r: 0, c: 5, dir: "V" },
      { word: "BOSQUE", clue: "Zona llena de árboles altos", r: 1, c: 2, dir: "V" },
      { word: "RIO", clue: "Corriente de agua dulce hacia el mar", r: 5, c: 5, dir: "H" },
      { word: "SOL", clue: "Estrella que nos da luz y calor", r: 4, c: 7, dir: "V" },
    ],
  },
  {
    name: "Hogar Acogedor",
    rows: 9,
    cols: 9,
    words: [
      { word: "ALMOHADA", clue: "Apoyo blando para la cabeza", r: 4, c: 0, dir: "H" },
      { word: "LAMPARA", clue: "Objeto que ilumina una mesa o cuarto", r: 0, c: 0, dir: "V" },
      { word: "VENTANA", clue: "Abertura con vidrio hacia el exterior", r: 0, c: 5, dir: "V" },
      { word: "COCINA", clue: "Ambiente donde se preparan platos", r: 3, c: 3, dir: "V" },
      { word: "PUERTA", clue: "Se abre con picaporte o llave", r: 1, c: 3, dir: "H" },
      { word: "MANTA", clue: "Tela suave para abrigarse mirando pelis", r: 3, c: 7, dir: "V" },
    ],
  },
  {
    name: "Música y Ritmo",
    rows: 8,
    cols: 8,
    words: [
      { word: "GUITARRA", clue: "Instrumento de seis cuerdas", r: 4, c: 0, dir: "H" },
      { word: "BATERIA", clue: "Conjunto de tambores y platillos", r: 0, c: 5, dir: "V" },
      { word: "CANTAR", clue: "Hacer música con la voz", r: 0, c: 7, dir: "V" },
      { word: "PIANO", clue: "Tiene teclas blancas y negras", r: 3, c: 2, dir: "V" },
      { word: "CORO", clue: "Grupo de voces cantando juntas", r: 7, c: 1, dir: "H" },
    ],
  },
  {
    name: "Cocina Argentina",
    rows: 8,
    cols: 8,
    words: [
      { word: "EMPANADA", clue: "Masa rellena con repulgue", r: 4, c: 0, dir: "H" },
      { word: "MILANESA", clue: "Carne rebozada dorada con limón", r: 0, c: 4, dir: "V" },
      { word: "ALFAJOR", clue: "Dos tapitas rellenas y bañadas", r: 1, c: 7, dir: "V" },
      { word: "ASADO", clue: "Clásico encuentro alrededor de la parrilla", r: 6, c: 3, dir: "H" },
      { word: "DULCE", clue: "Sabor favorito para postres y alfajores", r: 0, c: 0, dir: "V" },
      { word: "CHIPA", clue: "Pancito esponjoso de queso y mandioca", r: 1, c: 2, dir: "V" },
    ],
  },
  {
    name: "Universo Curioso",
    rows: 8,
    cols: 9,
    words: [
      { word: "ASTEROIDE", clue: "Roca espacial girando por el sistema", r: 4, c: 0, dir: "H" },
      { word: "PLANETA", clue: "Cuerpo celeste que orbita una estrella", r: 0, c: 3, dir: "V" },
      { word: "GALAXIA", clue: "Enorme conjunto de miles de millones de estrellas", r: 1, c: 0, dir: "V" },
      { word: "COMETA", clue: "Astro viajero con cola brillante", r: 1, c: 8, dir: "V" },
      { word: "ORBITA", clue: "Camino curvo alrededor del Sol", r: 1, c: 6, dir: "V" },
    ],
  },
];

const ALL_ENTRIES = (() => {
  const seen = new Set();
  const list = [];
  CROSSWORD_THEMES.forEach((t, ti) => {
    t.items.forEach(([word, clue]) => {
      if (seen.has(word)) return;
      seen.add(word);
      list.push({ word, clue, themeIdx: ti });
    });
  });
  return list;
})();

function tryPlaceWord(grid, dirs, word, r, c, dir, size) {
  const dr = dir === "V" ? 1 : 0;
  const dc = dir === "H" ? 1 : 0;
  const pr = dir === "H" ? 1 : 0;
  const pc = dir === "V" ? 1 : 0;
  const len = word.length;

  if (r < 0 || c < 0 || r + dr * (len - 1) >= size || c + dc * (len - 1) >= size) return -1;

  // Celdas inmediatas antes y después de la palabra deben estar libres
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
      // Evitar adyacencia paralela accidental entre letras de distintas palabras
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
  if (idx < LEVELS.length) return LEVELS[idx];
  const size = 9;
  const themeIdx = idx % CROSSWORD_THEMES.length;
  const partnerIdx = (idx * 5 + 3) % CROSSWORD_THEMES.length;
  const targetWords = idx < 22 ? 6 : 7;

  for (let attempt = 0; attempt < 24; attempt++) {
    const rng = mulberry32(hashSeed("crossword", idx, attempt));
    const grid = Array.from({ length: size }, () => Array(size).fill(null));
    const dirs = Array.from({ length: size }, () => Array(size).fill(null));

    const prioritized = [
      ...shuffleWithRng(ALL_ENTRIES.filter((e) => e.themeIdx === themeIdx), rng),
      ...shuffleWithRng(ALL_ENTRIES.filter((e) => e.themeIdx === partnerIdx && e.themeIdx !== themeIdx), rng),
      ...shuffleWithRng(ALL_ENTRIES.filter((e) => e.themeIdx !== themeIdx && e.themeIdx !== partnerIdx), rng),
    ];

    const usedWords = new Set();
    const placed = [];

    // Elegir palabra ancla dentro del tema principal según idx
    const themeAnchors = prioritized.filter((e) => e.themeIdx === themeIdx && e.word.length >= 6 && e.word.length <= 9);
    const poolAnchors = themeAnchors.length ? themeAnchors : prioritized.filter((e) => e.word.length >= 6);
    const lead = poolAnchors[(idx + attempt) % poolAnchors.length] || prioritized[0];
    const leadDir = (idx + attempt) % 2 === 0 ? "H" : "V";
    const lr = leadDir === "H" ? 4 : Math.floor((size - lead.word.length) / 2);
    const lc = leadDir === "V" ? 4 : Math.floor((size - lead.word.length) / 2);
    commitWord(grid, dirs, lead.word, lr, lc, leadDir);
    placed.push({ word: lead.word, clue: lead.clue, r: lr, c: lc, dir: leadDir });
    usedWords.add(lead.word);

    for (let pass = 0; pass < 3 && placed.length < targetWords; pass++) {
      for (const entry of prioritized) {
        if (placed.length >= targetWords) break;
        if (usedWords.has(entry.word)) continue;
        const hCount = placed.filter((w) => w.dir === "H").length;
        const vCount = placed.filter((w) => w.dir === "V").length;

        let best = null;
        const scanDirs = hCount <= vCount ? ["H", "V"] : ["V", "H"];
        for (const dir of scanDirs) {
          for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
              const crosses = tryPlaceWord(grid, dirs, entry.word, r, c, dir, size);
              if (crosses <= 0) continue;
              const themeBonus = entry.themeIdx === themeIdx ? 2 : entry.themeIdx === partnerIdx ? 1 : 0;
              const balBonus = (dir === "H" && hCount < vCount) || (dir === "V" && vCount < hCount) ? 1.5 : 0;
              const score = crosses * 4 + themeBonus + balBonus + rng() * 0.6;
              if (!best || score > best.score) {
                best = { r, c, dir, score };
              }
            }
          }
        }
        if (best) {
          commitWord(grid, dirs, entry.word, best.r, best.c, best.dir);
          placed.push({ word: entry.word, clue: entry.clue, r: best.r, c: best.c, dir: best.dir });
          usedWords.add(entry.word);
        }
      }
    }

    const hTotal = placed.filter((w) => w.dir === "H").length;
    const vTotal = placed.filter((w) => w.dir === "V").length;
    if (placed.length < 5 || hTotal < 2 || vTotal < 2) continue;

    // Recortar bordes vacíos
    let minR = size;
    let maxR = -1;
    let minC = size;
    let maxC = -1;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c] !== null) {
          if (r < minR) minR = r;
          if (r > maxR) maxR = r;
          if (c < minC) minC = c;
          if (c > maxC) maxC = c;
        }
      }
    }

    return {
      name: CROSSWORD_THEMES[themeIdx].name,
      rows: maxR - minR + 1,
      cols: maxC - minC + 1,
      words: placed.map((w) => ({ ...w, r: w.r - minR, c: w.c - minC })),
    };
  }

  return LEVELS[idx % LEVELS.length];
}

const KEY_ROWS = [
  ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L", "Ñ"],
  ["Z", "X", "C", "V", "B", "N", "M", "⌫"],
];

export function mountCrossword(ctx) {
  let lvlIdx = Math.max(0, ctx.initialLevel || 0);
  let activeLvl = null;
  let solution = [];
  let userGrid = [];
  let cellWords = [];
  let wordNums = [];
  let activeWordIdx = 0;
  let activeCell = [0, 0];
  let showClues = false;
  let useNativeKbd = true;
  let nativeInputEl = null;
  let contentWrap = null;

  const stageScreen = document.getElementById("stage-screen");
  let maxVh = window.innerHeight;
  let sawViewportShrink = false;
  let focusRafId = 0;
  let vpRafId = 0;

  if (stageScreen) {
    stageScreen.style.setProperty("--cw-full-vh", `${maxVh}px`);
  }

  function syncKbdViewport(fromFocusEvent = false) {
    const vv = window.visualViewport;
    if (window.innerHeight > maxVh) {
      maxVh = window.innerHeight;
      stageScreen?.style.setProperty("--cw-full-vh", `${maxVh}px`);
    }
    const isFocused = Boolean(nativeInputEl && document.activeElement === nativeInputEl);
    const vvShrunk = Boolean(vv && vv.height < maxVh * 0.8);
    if (vvShrunk) sawViewportShrink = true;

    let kbdOpen = false;
    if (vvShrunk) {
      kbdOpen = true;
    } else if (sawViewportShrink && !fromFocusEvent) {
      sawViewportShrink = false;
      kbdOpen = false;
      if (isFocused) nativeInputEl?.blur();
    } else if (isFocused && useNativeKbd) {
      kbdOpen = true;
    } else {
      sawViewportShrink = false;
      kbdOpen = false;
    }

    if (stageScreen) {
      stageScreen.classList.toggle("cw-kbd-open", kbdOpen);
    }
    if (kbdOpen) {
      window.scrollTo(0, 0);
      if (vpRafId) cancelAnimationFrame(vpRafId);
      vpRafId = requestAnimationFrame(() => {
        vpRafId = 0;
        window.scrollTo(0, 0);
      });
    }
  }

  const onViewportChange = () => syncKbdViewport(false);
  const onNativeFocus = () => syncKbdViewport(true);
  const onNativeBlur = () => {
    sawViewportShrink = false;
    syncKbdViewport(false);
  };

  function normalizeChar(raw) {
    if (!raw) return "";
    const map = { Á: "A", É: "E", Í: "I", Ó: "O", Ú: "U", Ü: "U" };
    const up = raw.toUpperCase();
    const mapped = map[up] || up;
    return /^[A-ZÑ]$/.test(mapped) ? mapped : "";
  }

  function resetNativeSentinel() {
    if (!nativeInputEl) return;
    nativeInputEl.value = " ";
    if (document.activeElement === nativeInputEl) {
      try {
        nativeInputEl.setSelectionRange(1, 1);
      } catch {
        // ignore selection errors
      }
    }
  }

  function ensurePersistentShell() {
    if (!contentWrap || !ctx.body.contains(contentWrap)) {
      if (nativeInputEl) {
        nativeInputEl.removeEventListener("focus", onNativeFocus);
        nativeInputEl.removeEventListener("blur", onNativeBlur);
      }
      ctx.body.innerHTML = "";
      contentWrap = document.createElement("div");
      contentWrap.className = "cw-stage-wrap";
      ctx.body.appendChild(contentWrap);

      const hidden = document.createElement("input");
      hidden.type = "text";
      hidden.className = "cw-native-input";
      hidden.setAttribute("inputmode", "text");
      hidden.setAttribute("enterkeyhint", "next");
      hidden.setAttribute("autocomplete", "off");
      hidden.setAttribute("autocorrect", "off");
      hidden.setAttribute("autocapitalize", "characters");
      hidden.setAttribute("spellcheck", "false");
      hidden.setAttribute("aria-label", "Escribir letra del crucigrama");
      hidden.value = " ";
      hidden.addEventListener("focus", onNativeFocus);
      hidden.addEventListener("blur", onNativeBlur);
      hidden.addEventListener("input", (e) => {
        const val = hidden.value;
        const isDelete =
          e.inputType === "deleteContentBackward" ||
          e.inputType === "deleteWordBackward" ||
          val.length === 0;
        const letters = val.replace(/\s+/g, "");
        resetNativeSentinel();
        if (letters.length > 0) {
          for (const ch of letters) {
            const norm = normalizeChar(ch);
            if (norm) typeLetter(norm);
          }
        } else if (isDelete) {
          typeLetter("⌫");
        }
      });
      hidden.addEventListener("keydown", (e) => {
        if (e.key === "Backspace") {
          e.preventDefault();
          resetNativeSentinel();
          typeLetter("⌫");
        } else if (e.key === "Enter") {
          e.preventDefault();
          focusWord((activeWordIdx + 1) % activeLvl.words.length);
          sfx.tap();
          render();
          focusNativeInput();
        }
      });
      nativeInputEl = hidden;
      ctx.body.appendChild(hidden);
    }
  }

  function focusNativeInput() {
    if (!useNativeKbd || !nativeInputEl) return;
    const stageBody = ctx.body;
    const prevScroll = stageBody ? stageBody.scrollTop : 0;
    nativeInputEl.focus({ preventScroll: true });
    resetNativeSentinel();
    if (stageBody) stageBody.scrollTop = prevScroll;
    window.scrollTo(0, 0);
    if (focusRafId) cancelAnimationFrame(focusRafId);
    focusRafId = requestAnimationFrame(() => {
      focusRafId = 0;
      if (stageBody) stageBody.scrollTop = prevScroll;
      window.scrollTo(0, 0);
    });
  }

  function saveWip() {
    setExtraState("crossword_wip", {
      lvlIdx,
      userGrid: userGrid.map((r) => [...r]),
    });
  }

  function clearWip() {
    setExtraState("crossword_wip", { lvlIdx: -1 });
  }

  function initLevel(idx, resetWip = false) {
    lvlIdx = Math.max(0, idx);
    activeLvl = getLevel(lvlIdx);
    const lvl = activeLvl;
    solution = Array.from({ length: lvl.rows }, () => Array(lvl.cols).fill(null));
    userGrid = Array.from({ length: lvl.rows }, () => Array(lvl.cols).fill(""));
    cellWords = Array.from({ length: lvl.rows }, () => Array.from({ length: lvl.cols }, () => []));
    wordNums = Array.from({ length: lvl.rows }, () => Array(lvl.cols).fill(0));

    let num = 1;
    lvl.words.forEach((w, wi) => {
      const dr = w.dir === "V" ? 1 : 0;
      const dc = w.dir === "H" ? 1 : 0;
      if (!wordNums[w.r][w.c]) wordNums[w.r][w.c] = num++;
      for (let i = 0; i < w.word.length; i++) {
        const rr = w.r + dr * i;
        const cc = w.c + dc * i;
        solution[rr][cc] = w.word[i];
        cellWords[rr][cc].push(wi);
      }
    });

    if (!resetWip && !ctx.isDaily) {
      const wip = getExtraState("crossword_wip", { lvlIdx: -1 });
      if (wip.lvlIdx === lvlIdx && Array.isArray(wip.userGrid) && wip.userGrid.length === lvl.rows) {
        userGrid = wip.userGrid.map((row, r) =>
          Array.isArray(row) && row.length === lvl.cols
            ? row.map((ch, c) => (solution[r][c] && typeof ch === "string" ? ch.slice(0, 1) : ""))
            : Array(lvl.cols).fill("")
        );
      }
    }

    const firstOpen = lvl.words.findIndex((_, wi) => !wordCells(wi).every(([r, c]) => userGrid[r][c] === solution[r][c]));
    activeWordIdx = firstOpen !== -1 ? firstOpen : 0;
    showClues = false;
    const startCells = wordCells(activeWordIdx);
    activeCell = startCells.find(([r, c]) => !userGrid[r][c]) || startCells[0];
    ctx.setMeta(`Tema ${lvlIdx + 1}: ${lvl.name}`);
    render();
  }

  function wordCells(wi) {
    const w = activeLvl.words[wi];
    const dr = w.dir === "V" ? 1 : 0;
    const dc = w.dir === "H" ? 1 : 0;
    return Array.from({ length: w.word.length }, (_, i) => [w.r + dr * i, w.c + dc * i]);
  }

  function isWordComplete(wi) {
    return wordCells(wi).every(([r, c]) => userGrid[r][c] === solution[r][c]);
  }

  function isWordFullWrong(wi) {
    const cells = wordCells(wi);
    return cells.every(([r, c]) => userGrid[r][c]) && !isWordComplete(wi);
  }

  function checkWin() {
    const lvl = activeLvl;
    for (let r = 0; r < lvl.rows; r++) {
      for (let c = 0; c < lvl.cols; c++) {
        if (solution[r][c] && userGrid[r][c] !== solution[r][c]) return false;
      }
    }
    clearWip();
    markLevelDone("crossword", lvlIdx, ctx.isDaily);
    showVictory({
      emoji: "📝",
      title: `¡Crucigrama #${lvlIdx + 1} resuelto!`,
      msg: `${lvl.name}: completaste todas las palabras.`,
      nextLabel: "Siguiente tema →",
      onNext: () => initLevel(lvlIdx + 1),
      onHub: ctx.onExit,
    });
    return true;
  }

  function focusWord(wi) {
    activeWordIdx = wi;
    const cells = wordCells(wi);
    const firstEmpty = cells.find(([r, c]) => !userGrid[r][c]) || cells[0];
    activeCell = firstEmpty;
  }

  function typeLetter(ch) {
    const [r, c] = activeCell;
    if (!solution[r][c]) return;
    if (ch === "⌫") {
      if (userGrid[r][c]) {
        userGrid[r][c] = "";
        sfx.tap();
      } else {
        const cells = wordCells(activeWordIdx);
        const pos = cells.findIndex(([rr, cc]) => rr === r && cc === c);
        if (pos > 0) {
          const [pr, pc] = cells[pos - 1];
          activeCell = [pr, pc];
          userGrid[pr][pc] = "";
          sfx.tap();
        }
      }
      saveWip();
      render();
      return;
    }

    userGrid[r][c] = ch;
    const cells = wordCells(activeWordIdx);
    const pos = cells.findIndex(([rr, cc]) => rr === r && cc === c);
    const completedNow = isWordComplete(activeWordIdx);
    if (completedNow) {
      sfx.clear(2);
    } else if (isWordFullWrong(activeWordIdx)) {
      sfx.error();
    } else {
      sfx.place();
    }

    if (completedNow) {
      const nextOpen = activeLvl.words.findIndex((_, wi) => !isWordComplete(wi));
      if (nextOpen !== -1) focusWord(nextOpen);
    } else {
      const nextEmpty = cells.slice(pos + 1).find(([rr, cc]) => !userGrid[rr][cc]) || cells.find(([rr, cc]) => !userGrid[rr][cc]);
      if (nextEmpty) activeCell = nextEmpty;
      else if (pos + 1 < cells.length) activeCell = cells[pos + 1];
    }
    saveWip();
    render();
    checkWin();
  }

  function giveHint() {
    const cells = wordCells(activeWordIdx);
    const target = (userGrid[activeCell[0]]?.[activeCell[1]] !== solution[activeCell[0]]?.[activeCell[1]] ? activeCell : null)
      || cells.find(([r, c]) => userGrid[r][c] !== solution[r][c])
      || activeCell;
    const [r, c] = target;
    if (!solution[r][c] || userGrid[r][c] === solution[r][c]) return;
    const usedToken = consumeHintToken();
    if (!usedToken && !spendRupees(80)) {
      sfx.error();
      showToast("Necesitás 1 pista de la tienda o 80 rupias");
      return;
    }
    userGrid[r][c] = solution[r][c];
    activeCell = [r, c];
    saveWip();
    sfx.clear(1);
    showToast(usedToken ? `✦ Letra revelada (quedan ${getHintTokens()} pistas)` : "✦ Letra revelada (-80 rupias)");
    render();
    checkWin();
  }

  function selectCell(r, c) {
    const list = cellWords[r][c];
    if (!list.length) return;
    if (activeCell[0] === r && activeCell[1] === c && list.length > 1) {
      const nextPos = (list.indexOf(activeWordIdx) + 1) % list.length;
      activeWordIdx = list[nextPos];
    } else if (!list.includes(activeWordIdx)) {
      activeWordIdx = list[0];
    }
    activeCell = [r, c];
    sfx.tap();
    render();
    focusNativeInput();
  }

  function render() {
    ensurePersistentShell();
    const lvl = activeLvl;
    const body = contentWrap;
    body.innerHTML = "";

    renderLevelStrip(body, "crossword", Infinity, lvlIdx, initLevel);

    const w = lvl.words[activeWordIdx];
    const doneWords = lvl.words.filter((_, i) => isWordComplete(i)).length;
    const clueBar = document.createElement("div");
    clueBar.className = "cw-clue-bar";
    clueBar.innerHTML = `<span><strong class="cw-dir-tag">${w.dir === "H" ? "H →" : "V ↓"}</strong> ${w.clue} (${w.word.length})</span>`;

    const barBtns = document.createElement("div");
    barBtns.style.cssText = "display:flex;gap:5px;flex-shrink:0;";

    const listBtn = document.createElement("button");
    listBtn.type = "button";
    listBtn.className = `lvl-pill ${showClues ? "active" : ""}`;
    listBtn.textContent = `${doneWords}/${lvl.words.length} ▾`;
    listBtn.title = "Ver todas las pistas";
    listBtn.addEventListener("click", () => {
      showClues = !showClues;
      sfx.tap();
      render();
    });

    const nextClue = document.createElement("button");
    nextClue.type = "button";
    nextClue.className = "lvl-pill";
    nextClue.textContent = "Sig. ↻";
    nextClue.addEventListener("click", () => {
      focusWord((activeWordIdx + 1) % lvl.words.length);
      sfx.tap();
      render();
    });

    barBtns.appendChild(listBtn);
    barBtns.appendChild(nextClue);
    clueBar.appendChild(barBtns);
    body.appendChild(clueBar);

    if (showClues) {
      const drawer = document.createElement("div");
      drawer.className = "panel cw-clue-list";
      lvl.words.forEach((wordObj, wi) => {
        const row = document.createElement("button");
        row.type = "button";
        const done = isWordComplete(wi);
        row.className = `cw-clue-item ${wi === activeWordIdx ? "active" : ""} ${done ? "done" : ""}`;
        row.textContent = `${done ? "✓" : wordObj.dir === "H" ? "H →" : "V ↓"} ${wordObj.clue} (${wordObj.word.length})`;
        row.addEventListener("click", () => {
          focusWord(wi);
          showClues = false;
          sfx.tap();
          render();
        });
        drawer.appendChild(row);
      });
      body.appendChild(drawer);
    }

    const activeSet = new Set(wordCells(activeWordIdx).map(([r, c]) => `${r},${c}`));
    const gridEl = document.createElement("div");
    gridEl.className = "cw-grid";
    gridEl.style.gridTemplateColumns = `repeat(${lvl.cols}, 1fr)`;

    for (let r = 0; r < lvl.rows; r++) {
      for (let c = 0; c < lvl.cols; c++) {
        const cell = document.createElement("div");
        if (!solution[r][c]) {
          cell.className = "cw-cell block";
        } else {
          const isAct = activeCell[0] === r && activeCell[1] === c;
          const inWord = activeSet.has(`${r},${c}`);
          const anyDone = cellWords[r][c].some((wi) => isWordComplete(wi));
          const anyWrong = !anyDone && cellWords[r][c].some((wi) => isWordFullWrong(wi));
          cell.className = `cw-cell letter ${inWord ? "in-word" : ""} ${isAct ? "active" : ""} ${anyDone ? "correct" : ""} ${anyWrong ? "wrong-word" : ""}`;
          if (wordNums[r][c]) {
            const numSpan = document.createElement("span");
            numSpan.className = "cw-num";
            numSpan.textContent = String(wordNums[r][c]);
            cell.appendChild(numSpan);
          }
          const chSpan = document.createElement("span");
          chSpan.textContent = userGrid[r][c] || "";
          cell.appendChild(chSpan);
          cell.addEventListener("click", () => selectCell(r, c));
        }
        gridEl.appendChild(cell);
      }
    }
    body.appendChild(gridEl);

    if (useNativeKbd) {
      const hintBar = document.createElement("div");
      hintBar.className = "cw-native-banner";
      hintBar.innerHTML = `<span>Tocá una casilla para escribir con el teclado</span>`;
      const openBtn = document.createElement("button");
      openBtn.type = "button";
      openBtn.className = "lvl-pill active";
      openBtn.textContent = "⌨ Teclado";
      openBtn.addEventListener("click", () => focusNativeInput());
      hintBar.appendChild(openBtn);
      body.appendChild(hintBar);
    } else {
      const kbd = document.createElement("div");
      kbd.className = "kbd-wrap";
      KEY_ROWS.forEach((row) => {
        const rEl = document.createElement("div");
        rEl.className = "kbd-row";
        row.forEach((key) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = `kbd-key ${key === "⌫" ? "wide" : ""}`;
          b.textContent = key;
          b.addEventListener("click", () => typeLetter(key));
          rEl.appendChild(b);
        });
        kbd.appendChild(rEl);
      });
      body.appendChild(kbd);
    }
  }

  const onKeyDown = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (nativeInputEl && document.activeElement === nativeInputEl) return;
    if (e.key === "Backspace") {
      e.preventDefault();
      typeLetter("⌫");
      return;
    }
    if (e.key === "Tab") {
      e.preventDefault();
      focusWord((activeWordIdx + 1) % activeLvl.words.length);
      sfx.tap();
      render();
      return;
    }
    const ch = normalizeChar(e.key);
    if (ch) {
      e.preventDefault();
      typeLetter(ch);
    }
  };
  window.addEventListener("keydown", onKeyDown);
  const visualViewport = window.visualViewport;
  if (visualViewport) {
    visualViewport.addEventListener("resize", onViewportChange);
    visualViewport.addEventListener("scroll", onViewportChange);
  }
  ctx.onCleanup?.(() => {
    window.removeEventListener("keydown", onKeyDown);
    if (visualViewport) {
      visualViewport.removeEventListener("resize", onViewportChange);
      visualViewport.removeEventListener("scroll", onViewportChange);
    }
    if (nativeInputEl) {
      nativeInputEl.removeEventListener("focus", onNativeFocus);
      nativeInputEl.removeEventListener("blur", onNativeBlur);
    }
    if (focusRafId) {
      cancelAnimationFrame(focusRafId);
      focusRafId = 0;
    }
    if (vpRafId) {
      cancelAnimationFrame(vpRafId);
      vpRafId = 0;
    }
    if (stageScreen) {
      stageScreen.classList.remove("cw-kbd-open");
      stageScreen.style.removeProperty("--cw-full-vh");
    }
  });

  ctx.setTools([
    {
      label: "⌨",
      title: "Alternar teclado del teléfono",
      onClick: () => {
        useNativeKbd = !useNativeKbd;
        if (!useNativeKbd && nativeInputEl && document.activeElement === nativeInputEl) {
          nativeInputEl.blur();
        }
        sfx.tap();
        render();
        if (useNativeKbd) setTimeout(() => focusNativeInput(), 30);
      },
    },
    {
      label: "✦",
      title: "Revelar una letra (usa 1 pista o 80 rupias)",
      onClick: giveHint,
    },
    {
      label: "↻",
      title: "Reiniciar crucigrama",
      onClick: () => {
        clearWip();
        sfx.tap();
        initLevel(lvlIdx, true);
      },
    },
  ]);

  initLevel(lvlIdx);
}
