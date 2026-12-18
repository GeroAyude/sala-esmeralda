import { ico } from "../core/icons.js";
import { sfx } from "../core/audio.js";
import { hashSeed, mulberry32, shuffleWithRng } from "../core/rng.js";
import { markLevelDone } from "../core/storage.js";
import { renderLevelStrip, showToast, showVictory } from "../core/hub.js";

const BOX_CATALOG = [
  { id: "papel", title: "Papelería", icon: "📒", items: [["✏️", "Lápiz"], ["📎", "Clip"], ["📏", "Regla"]] },
  { id: "tech", title: "Compu", icon: "💻", items: [["🖱️", "Mouse"], ["🎧", "Auris"], ["🔌", "Cable"]] },
  { id: "cafe", title: "Merienda", icon: "☕", items: [["☕", "Café"], ["🥐", "Medialuna"], ["🍪", "Galleta"]] },
  { id: "planta", title: "Deco", icon: "🪴", items: [["🪴", "Planta"], ["🕯️", "Vela"], ["🖼️", "Cuadro"]] },
  { id: "frutas", title: "Frutera", icon: "🍓", items: [["🍓", "Frutilla"], ["🍋", "Limón"], ["🍑", "Durazno"]] },
  { id: "pastel", title: "Repostería", icon: "🧁", items: [["🧁", "Muffin"], ["🥣", "Bowl"], ["🧈", "Manteca"]] },
  { id: "te", title: "Hora del Té", icon: "🫖", items: [["🫖", "Tetera"], ["🍯", "Miel"], ["🍵", "Taza"]] },
  { id: "vajilla", title: "Alacena", icon: "🍽️", items: [["🍽️", "Plato"], ["🥄", "Cuchara"], ["🧂", "Salero"]] },
  { id: "piel", title: "Skincare", icon: "🧴", items: [["🧴", "Crema"], ["💧", "Sérum"], ["🧼", "Limpiador"]] },
  { id: "pelo", title: "Cabello", icon: "🪮", items: [["🪮", "Peine"], ["🎀", "Colita"], ["🌸", "Broche"]] },
  { id: "makeup", title: "Maquillaje", icon: "💄", items: [["💄", "Labial"], ["🪞", "Espejo"], ["🖌️", "Brocha"]] },
  { id: "joyas", title: "Alhajero", icon: "💍", items: [["💍", "Anillo"], ["📿", "Collar"], ["⌚", "Reloj"]] },
  { id: "docs", title: "Documentos", icon: "🛂", items: [["🛂", "Pasaporte"], ["🎫", "Pasaje"], ["🗺️", "Mapa"]] },
  { id: "ropa", title: "Valija", icon: "🧳", items: [["🕶️", "Lentes"], ["🧢", "Gorra"], ["🧣", "Bufanda"]] },
  { id: "foto", title: "Recuerdos", icon: "📷", items: [["📷", "Cámara"], ["🔋", "Cargador"], ["📔", "Diario"]] },
  { id: "boti", title: "Botiquín", icon: "🩹", items: [["🩹", "Curitas"], ["🪥", "Cepillo"], ["💊", "Vitaminas"]] },
  { id: "snack", title: "Camino", icon: "🥨", items: [["🥨", "Snack"], ["🧃", "Jugo"], ["🍎", "Manzana"]] },
  { id: "libros", title: "Biblioteca", icon: "📚", items: [["📘", "Novela"], ["📙", "Poesía"], ["🔖", "Señalador"]] },
  { id: "abrigo", title: "Sillón", icon: "🛋️", items: [["🧶", "Manta"], ["🧦", "Medias"], ["🛋️", "Almohadón"]] },
  { id: "luz", title: "Luz Cálida", icon: "💡", items: [["💡", "Lámpara"], ["🕯️", "Aroma"], ["🕰️", "Reloj"]] },
  { id: "infu", title: "Infusión", icon: "🧉", items: [["🧉", "Mate"], ["🥖", "Tostada"], ["🍫", "Choco"]] },
  { id: "notas", title: "Apuntes", icon: "✍️", items: [["📓", "Libreta"], ["🖊️", "Lapicera"], ["📌", "Pin"]] },
  { id: "pintura", title: "Acuarelas", icon: "🎨", items: [["🎨", "Paleta"], ["🖌️", "Pincel"], ["💦", "Agua"]] },
  { id: "manual", title: "Manualidad", icon: "✂️", items: [["✂️", "Tijera"], ["📐", "Escuadra"], ["📄", "Hoja"]] },
  { id: "textil", title: "Costura", icon: "🧵", items: [["🧵", "Hilo"], ["🪡", "Aguja"], ["🔘", "Botón"]] },
  { id: "ceramica", title: "Cerámica", icon: "🏺", items: [["🏺", "Jarrón"], ["🪵", "Base"], ["✨", "Barniz"]] },
  { id: "jardin", title: "Balcón", icon: "🌻", items: [["🌻", "Girasol"], ["🌱", "Brote"], ["🚿", "Regadera"]] },
  { id: "mascotas", title: "Mascotas", icon: "🐾", items: [["🦴", "Huesito"], ["🧶", "Ovillo"], ["🥣", "Platito"]] },
  { id: "gym", title: "Entreno", icon: "🧘", items: [["🧘", "Mat"], ["👟", "Zapas"], ["🧴", "Botella"]] },
  { id: "cine", title: "Noche Peli", icon: "🎬", items: [["🍿", "Pochoclo"], ["🎟️", "Entrada"], ["🥤", "Vaso"]] },
  { id: "playa", title: "Verano", icon: "🏖️", items: [["⛱️", "Sombrilla"], ["🩴", "Ojotas"], ["🐚", "Caracol"]] },
  { id: "musica", title: "Música", icon: "🎵", items: [["🎸", "Guitarra"], ["🎙️", "Micro"], ["🎼", "Partitura"]] },
];

const ROOM_THEMES = [
  "Estudio Luminoso",
  "Cabaña de Fin de Semana",
  "Rincón de Diseño",
  "Loft Ordenado",
  "Terraza y Sol",
  "Camarote de Viaje",
  "Sábado de Café",
  "Taller Creativo",
  "Casa de Campo",
  "Mañana Serena",
  "Placard Estacional",
  "Rincón Minimal",
];

const BOX_MAP = Object.fromEntries(BOX_CATALOG.map((b) => [b.id, b]));

export const LEVELS = [
  { name: "Escritorio Acogedor", seed: 101, traySize: 4, boxes: ["papel", "tech", "cafe", "planta"].map((id) => BOX_MAP[id]) },
  { name: "Cocina Pastel", seed: 202, traySize: 4, boxes: ["frutas", "pastel", "te", "vajilla"].map((id) => BOX_MAP[id]) },
  { name: "Tocador y Skincare", seed: 303, traySize: 4, boxes: ["piel", "pelo", "makeup", "joyas"].map((id) => BOX_MAP[id]) },
  { name: "Mochila de Viaje", seed: 404, traySize: 4, boxes: ["docs", "ropa", "foto", "boti", "snack"].map((id) => BOX_MAP[id]) },
  { name: "Rincón de Lectura", seed: 505, traySize: 4, boxes: ["libros", "abrigo", "luz", "infu", "notas"].map((id) => BOX_MAP[id]) },
  { name: "Cafetería de Barrio", seed: 606, traySize: 4, boxes: ["cafe", "pastel", "te", "vajilla", "frutas"].map((id) => BOX_MAP[id]) },
  { name: "Balcón y Relax", seed: 707, traySize: 4, boxes: ["jardin", "piel", "luz", "mascotas", "infu"].map((id) => BOX_MAP[id]) },
  { name: "Taller de Arte", seed: 808, traySize: 4, boxes: ["pintura", "manual", "textil", "ceramica", "papel"].map((id) => BOX_MAP[id]) },
];

const BOX_COLORS = [
  "#E66E5A", "#4D9BE6", "#EEAB3F", "#42B883", "#EB7A9E", "#8E7CC3", "#E07A35", "#3E8E7E",
];

function boxColor(boxIdx) {
  return BOX_COLORS[boxIdx % BOX_COLORS.length];
}

export function isPilesSolvable(boxes, piles, traySize) {
  const nBoxes = boxes.length;
  const cols = piles.length;
  const maxPos = piles.map((p) => p.length);
  const idToIdx = Object.fromEntries(boxes.map((b, i) => [b.id, i]));
  const totalStates = new Set();

  function stepState(pos) {
    const picked = new Array(nBoxes).fill(0);
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < pos[c]; r++) {
        picked[idToIdx[piles[c][r].cat]]++;
      }
    }
    const collected = new Array(nBoxes).fill(0);
    const active = [];
    let nextBox = 0;
    while (active.length < 2 && nextBox < nBoxes) active.push(nextBox++);

    // Simular absorción determinista de cartas ya sacadas en las cajas que van abriendo
    const trayPool = [...picked];
    let progress = true;
    while (progress) {
      progress = false;
      for (let slot = 0; slot < active.length; slot++) {
        const bi = active[slot];
        const take = Math.min(3 - collected[bi], trayPool[bi]);
        if (take > 0) {
          collected[bi] += take;
          trayPool[bi] -= take;
          progress = true;
        }
        if (collected[bi] >= 3) {
          if (nextBox < nBoxes) active[slot] = nextBox++;
          else {
            active.splice(slot, 1);
            slot--;
          }
          progress = true;
        }
      }
    }
    const trayLen = trayPool.reduce((a, b) => a + b, 0);
    return { trayLen, active };
  }

  let found = false;
  function dfs(pos) {
    if (found) return;
    if (pos.every((v, c) => v === maxPos[c])) {
      found = true;
      return;
    }
    const key = pos.join(",");
    if (totalStates.has(key)) return;
    totalStates.add(key);
    if (totalStates.size > 1800) return;

    const { trayLen, active } = stepState(pos);
    if (trayLen >= traySize) return;

    // Priorizar sacar cartas que van directo a una caja abierta
    const nextMoves = [];
    for (let c = 0; c < cols; c++) {
      if (pos[c] >= maxPos[c]) continue;
      const card = piles[c][pos[c]];
      const bi = idToIdx[card.cat];
      nextMoves.push({ c, direct: active.includes(bi) ? 1 : 0 });
    }
    nextMoves.sort((a, b) => b.direct - a.direct);

    for (const m of nextMoves) {
      const next = [...pos];
      next[m.c]++;
      dfs(next);
      if (found) return;
    }
  }

  dfs(new Array(cols).fill(0));
  return found;
}

export function buildPiles(lvl, depthMix = 5) {
  const pool = [];
  lvl.boxes.forEach((box, boxIdx) => {
    box.items.forEach(([emoji, label]) => {
      pool.push({ cat: box.id, emoji, label, boxIdx });
    });
  });

  const cols = lvl.boxes.length >= 6 ? 5 : 4;
  for (let attempt = 0; attempt < 48; attempt++) {
    const rng = mulberry32(hashSeed("rs_piles", lvl.seed, attempt));
    const cards = [...pool];
    const spanLimit = attempt < 28 ? Math.min(cards.length - 1, depthMix + Math.floor(attempt / 4)) : Math.min(cards.length - 1, 6);
    for (let i = 0; i < cards.length; i++) {
      const span = Math.min(cards.length - 1, i + spanLimit);
      const j = i + Math.floor(rng() * (span - i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    const piles = Array.from({ length: cols }, () => []);
    cards.forEach((c, idx) => piles[idx % cols].push(c));
    if (isPilesSolvable(lvl.boxes, piles, lvl.traySize)) {
      return piles;
    }
  }
  // Fallback con ventana chica garantizada
  const piles = Array.from({ length: cols }, () => []);
  pool.forEach((c, idx) => piles[idx % cols].push(c));
  return piles;
}

export function getLevel(idx) {
  if (idx < LEVELS.length) return { ...LEVELS[idx], mix: 7 + Math.min(3, Math.floor(idx / 2)) };
  const rng = mulberry32(hashSeed("roomsort_lvl", idx));
  const boxCount = idx < 16 ? 5 : idx < 45 ? 6 : 7;
  const picked = shuffleWithRng(BOX_CATALOG, rng).slice(0, boxCount);
  const mix = Math.min(14, 8 + Math.floor((idx - 6) / 5));
  return {
    name: `${ROOM_THEMES[idx % ROOM_THEMES.length]}`,
    seed: hashSeed("roomsort_seed", idx),
    traySize: 4,
    boxes: picked,
    mix,
  };
}

export function mountRoomSort(ctx) {
  let lvlIdx = Math.max(0, ctx.initialLevel || 0);
  let state = null;
  let history = [];
  let hintCol = -1;

  function initLevel(idx) {
    lvlIdx = Math.max(0, idx);
    hintCol = -1;
    const lvl = getLevel(lvlIdx);
    const boxes = lvl.boxes.map((b, bi) => ({ ...b, color: boxColor(bi), collected: [] }));
    const activeBoxes = [0, 1].filter((i) => i < boxes.length);
    state = {
      lvl,
      boxes,
      activeBoxes,
      nextBoxIdx: 2,
      traySize: lvl.traySize,
      extraSlotUsed: false,
      tray: [],
      piles: buildPiles(lvl, lvl.mix || 7),
    };
    history = [];
    ctx.setMeta(`Nivel ${lvlIdx + 1}: ${lvl.name}`);
    render();
  }

  function cloneState(s) {
    return JSON.parse(JSON.stringify(s));
  }

  function pullFromTrayIntoOpenBoxes() {
    let moved = true;
    while (moved) {
      moved = false;
      for (let t = state.tray.length - 1; t >= 0; t--) {
        const card = state.tray[t];
        const targetIdx = state.activeBoxes.find((bi) => state.boxes[bi].id === card.cat && state.boxes[bi].collected.length < 3);
        if (targetIdx !== undefined) {
          state.tray.splice(t, 1);
          state.boxes[targetIdx].collected.push(card);
          moved = true;
          advanceBoxes();
        }
      }
    }
  }

  function advanceBoxes() {
    for (let slot = 0; slot < state.activeBoxes.length; slot++) {
      const bi = state.activeBoxes[slot];
      if (state.boxes[bi].collected.length >= 3) {
        sfx.clear(2);
        if (state.nextBoxIdx < state.boxes.length) {
          state.activeBoxes[slot] = state.nextBoxIdx++;
        } else {
          state.activeBoxes.splice(slot, 1);
          slot--;
        }
      }
    }
  }

  function hasAnyDirectMatchTop() {
    return state.piles.some((pile) => {
      if (!pile.length) return false;
      const cat = pile[0].cat;
      return state.activeBoxes.some((bi) => state.boxes[bi].id === cat && state.boxes[bi].collected.length < 3);
    });
  }

  function checkEnd() {
    const allEmpty = state.piles.every((p) => p.length === 0) && state.tray.length === 0;
    if (allEmpty) {
      markLevelDone("roomsort", lvlIdx, ctx.isDaily);
      showVictory({
        emoji: "📦",
        title: `¡Nivel ${lvlIdx + 1} ordenado!`,
        msg: `${state.lvl.name}: cada cosa en su lugar.`,
        nextLabel: "Siguiente cuarto →",
        onNext: () => initLevel(lvlIdx + 1),
        onHub: ctx.onExit,
      });
      return;
    }
    if (state.tray.length >= state.traySize && !hasAnyDirectMatchTop()) {
      sfx.error();
      showToast("Bandeja llena — usá +1 ranura, Deshacer o Reiniciar");
    }
  }

  function pickTopCard(colIdx) {
    const pile = state.piles[colIdx];
    if (!pile || !pile.length) return;
    const peekCard = pile[0];
    const directSlot = state.activeBoxes.find((bi) => state.boxes[bi].id === peekCard.cat && state.boxes[bi].collected.length < 3);
    if (directSlot === undefined && state.tray.length >= state.traySize) {
      sfx.error();
      showToast("Bandeja llena — guardá directo en caja abierta o usá Deshacer");
      return;
    }
    history.push(cloneState({
      boxes: state.boxes,
      activeBoxes: state.activeBoxes,
      nextBoxIdx: state.nextBoxIdx,
      traySize: state.traySize,
      extraSlotUsed: state.extraSlotUsed,
      tray: state.tray,
      piles: state.piles,
    }));
    hintCol = -1;
    const card = pile.shift();
    const boxSlot = state.activeBoxes.find((bi) => state.boxes[bi].id === card.cat && state.boxes[bi].collected.length < 3);
    if (boxSlot !== undefined) {
      state.boxes[boxSlot].collected.push(card);
      sfx.place();
      advanceBoxes();
      pullFromTrayIntoOpenBoxes();
    } else {
      state.tray.push(card);
      sfx.tap();
    }
    render();
    checkEnd();
  }

  function addExtraSlot() {
    if (state.extraSlotUsed) return;
    history.push(cloneState({
      boxes: state.boxes,
      activeBoxes: state.activeBoxes,
      nextBoxIdx: state.nextBoxIdx,
      traySize: state.traySize,
      extraSlotUsed: state.extraSlotUsed,
      tray: state.tray,
      piles: state.piles,
    }));
    state.extraSlotUsed = true;
    state.traySize++;
    sfx.clear(1);
    render();
  }

  function render() {
    const body = ctx.body;
    body.innerHTML = "";

    renderLevelStrip(body, "roomsort", Infinity, lvlIdx, initLevel);

    const openCats = new Set(state.activeBoxes.map((bi) => state.boxes[bi].id));
    const remainingBoxes = state.boxes.filter((b) => b.collected.length < 3).length;
    const nextUp = state.nextBoxIdx < state.boxes.length ? state.boxes[state.nextBoxIdx] : null;

    const info = document.createElement("div");
    info.className = "game-note rs-info-row";
    info.innerHTML = `<span>${ico("box")} Restan ${remainingBoxes} cajas</span>${nextUp ? `<span class="rs-next-pill">Próx: ${nextUp.icon} ${nextUp.title}</span>` : `<span class="rs-next-pill">¡Últimas cajas!</span>`}`;
    body.appendChild(info);

    const boxesEl = document.createElement("div");
    boxesEl.className = "rs-boxes";
    state.activeBoxes.forEach((bi) => {
      const b = state.boxes[bi];
      const boxDiv = document.createElement("div");
      boxDiv.className = "rs-box";
      boxDiv.style.borderColor = b.color;
      boxDiv.innerHTML = `<div class="rs-box-title">${b.icon} ${b.title} <small>(${b.collected.length}/3)</small></div>`;
      const slots = document.createElement("div");
      slots.className = "rs-box-slots";
      for (let i = 0; i < 3; i++) {
        const sl = document.createElement("div");
        sl.className = `rs-slot ${b.collected[i] ? "filled pop-in" : ""}`;
        if (b.collected[i]) sl.style.borderColor = b.color;
        sl.textContent = b.collected[i] ? b.collected[i].emoji : "";
        slots.appendChild(sl);
      }
      boxDiv.appendChild(slots);
      boxesEl.appendChild(boxDiv);
    });
    body.appendChild(boxesEl);

    const trayWrap = document.createElement("div");
    trayWrap.className = `rs-tray ${state.tray.length >= state.traySize ? "full" : ""}`;
    for (let i = 0; i < state.traySize; i++) {
      const sl = document.createElement("div");
      const item = state.tray[i];
      sl.className = `rs-slot ${item ? "pop-in" : ""}`;
      sl.textContent = item ? item.emoji : "";
      if (item) sl.title = item.label;
      trayWrap.appendChild(sl);
    }
    body.appendChild(trayWrap);

    const pilesEl = document.createElement("div");
    pilesEl.className = "rs-piles panel";
    pilesEl.style.gridTemplateColumns = `repeat(${state.piles.length}, 1fr)`;
    state.piles.forEach((pile, colIdx) => {
      const col = document.createElement("div");
      col.className = "rs-pile";
      pile.forEach((card, posIdx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        const isHidden = posIdx >= 2;
        const isHinted = posIdx === 0 && hintCol === colIdx;
        btn.className = `rs-item ${posIdx > 0 ? "locked" : ""} ${isHidden ? "mystery" : ""} ${isHinted ? "hint-pulse" : ""}`;
        if (isHidden) {
          btn.innerHTML = `<span class="rs-mystery-mark">?</span><small>Oculto</small>`;
        } else {
          btn.innerHTML = `<span>${card.emoji}</span><small>${card.label}</small>`;
        }
        if (posIdx === 0) {
          btn.addEventListener("click", () => pickTopCard(colIdx));
        }
        col.appendChild(btn);
      });
      pilesEl.appendChild(col);
    });
    body.appendChild(pilesEl);

    const foot = document.createElement("div");
    foot.style.cssText = "display:flex;justify-content:center;";
    const slotBtn = document.createElement("button");
    slotBtn.type = "button";
    slotBtn.className = "chip";
    slotBtn.disabled = state.extraSlotUsed;
    slotBtn.textContent = state.extraSlotUsed ? "Ranura extra activada" : "+ Ranura libre";
    slotBtn.addEventListener("click", addExtraSlot);
    foot.appendChild(slotBtn);
    body.appendChild(foot);
  }

  function showHint() {
    const openCats = new Set(state.activeBoxes.map((bi) => state.boxes[bi].id));
    let bestCol = state.piles.findIndex((p) => p.length && openCats.has(p[0].cat));
    if (bestCol === -1) {
      bestCol = state.piles.findIndex((p) => p.length > 1 && openCats.has(p[1].cat));
    }
    if (bestCol === -1) {
      bestCol = state.piles.findIndex((p) => p.length > 0);
    }
    if (bestCol === -1) return;
    hintCol = bestCol;
    sfx.tap();
    showToast("Pista: probá levantar la columna marcada");
    render();
  }

  ctx.setTools([
    {
      label: "✦",
      title: "Pista",
      onClick: showHint,
    },
    {
      label: "↩",
      title: "Deshacer",
      onClick: () => {
        if (!history.length) return showToast("Nada para deshacer");
        const prev = history.pop();
        state = { ...state, ...prev };
        hintCol = -1;
        sfx.tap();
        render();
      },
    },
    {
      label: "↻",
      title: "Reiniciar nivel",
      onClick: () => {
        sfx.tap();
        initLevel(lvlIdx);
      },
    },
  ]);

  initLevel(lvlIdx);
}
