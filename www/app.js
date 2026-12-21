import {
  exportProgressJson,
  getActiveLevel,
  getCompletedCount,
  getEquipped,
  getHintTokens,
  getRupees,
  getState,
  importProgressJson,
  resetAllProgress,
  saveState,
  todayStr,
} from "./core/storage.js";
import { sfx } from "./core/audio.js";
import { showToast } from "./core/hub.js";
import { applyUiSkin, RUPEE_SVG } from "./core/rupees.js";
import { renderShopDrawer } from "./core/shop-ui.js";
import { getGameArtSvg } from "./core/arts.js";
import {
  DOCK_ICONS,
  getBotanicalCornerSvg,
  getSlytherinBackdropSvg,
  getStampSealSvg,
  getTabWingSvg,
  getTopographicHaloSvg,
  getZeldaLogoSvg,
} from "./core/brand-svg.js";
import { mountRoomSort } from "./games/roomsort.js";
import { mountBlockBlast } from "./games/blockblast.js";
import { mountBusJam } from "./games/busjam.js";
import { mountCrossword } from "./games/crossword.js";
import { mountSudoku } from "./games/sudoku.js";
import { mountFlow } from "./games/flow.js";
import { mountTinyRide } from "./games/tinyride.js";
import { mountNutSort } from "./games/nutsort.js";
import { mountBear3D } from "./games/bear3d.js";
import { mountBallEscape } from "./games/ballescape.js";
import { mountWow } from "./games/wow.js";
import { mountSnake } from "./games/snake.js";
import { mountNonogram } from "./games/nonogram.js";
import { mountWordSearch } from "./games/wordsearch.js";
import { mountMinesweeper } from "./games/minesweeper.js";
import { mountMemotest } from "./games/memotest.js";

const CATALOG = [
  {
    id: "blockblast",
    title: "Blokis",
    desc: "Encajá tríos de piezas para limpiar filas y columnas en combo.",
    collection: "TABLERO & COMBOS",
    tags: ["Encaje", "Puntuación"],
    toneIdx: 1,
    tabPos: "pos-mid-left",
    tint: "#2E7D6B",
    timeCat: "5",
    timeLabel: "5 min",
    isScore: true,
    mount: mountBlockBlast,
  },
  {
    id: "roomsort",
    title: "Orden de Cuarto",
    desc: "Guardá cada objeto en su caja temática sin llenar las ranuras libres.",
    collection: "ORDEN & ESPACIO",
    tags: ["Clasificar", "Cajas"],
    toneIdx: 0,
    tabPos: "pos-right",
    tint: "#1E7A56",
    timeCat: "2",
    timeLabel: "2 min",
    infinite: true,
    mount: mountRoomSort,
  },
  {
    id: "busjam",
    title: "Estación Once",
    desc: "Sacá los vehículos en secuencia para que suban los pasajeros de cada color.",
    collection: "LÓGICA & TRÁFICO",
    tags: ["Secuencia", "Colores"],
    toneIdx: 2,
    tabPos: "pos-left",
    tint: "#C66B7D",
    timeCat: "2",
    timeLabel: "2 min",
    infinite: true,
    mount: mountBusJam,
  },
  {
    id: "crossword",
    title: "Crucigrama",
    desc: "Palabras cruzadas temáticas en español con pistas breves e ingeniosas.",
    collection: "LETRAS & PISTAS",
    tags: ["Vocabulario", "Español"],
    toneIdx: 4,
    tabPos: "pos-left",
    tint: "#7C679E",
    timeCat: "5",
    timeLabel: "5 min",
    infinite: true,
    mount: mountCrossword,
  },
  {
    id: "sudoku",
    title: "Sudoku",
    desc: "Tableros Express 6×6 o clásico 9×9 con notas en lápiz y ayuda guiada.",
    collection: "NÚMEROS & CALMA",
    tags: ["6×6 y 9×9", "Notas"],
    toneIdx: 5,
    tabPos: "pos-right",
    tint: "#C76B88",
    timeCat: "relax",
    timeLabel: "Sin prisa",
    infinite: true,
    mount: mountSudoku,
  },
  {
    id: "flow",
    title: "Cables",
    desc: "Conectá cada par de puntos cubriendo todo el tablero sin cruzar trazos.",
    collection: "TRAZOS & CAMINOS",
    tags: ["Conexión", "Sin cruces"],
    toneIdx: 0,
    tabPos: "pos-mid-left",
    tint: "#1E845B",
    timeCat: "relax",
    timeLabel: "Sin prisa",
    infinite: true,
    mount: mountFlow,
  },
  {
    id: "tinyride",
    title: "Tiny Ride",
    desc: "Lanzá tu autito con resortera entre objetos gigantes, juntá rupias rojas y mejoralo.",
    collection: "IMPULSO & FÍSICA",
    tags: ["Resortera", "Mejoras"],
    toneIdx: 1,
    tabPos: "pos-right",
    tint: "#C57938",
    timeCat: "2",
    timeLabel: "2 min",
    infinite: true,
    mount: mountTinyRide,
  },
  {
    id: "nutsort",
    title: "Tuercas",
    desc: "Ordená las tuercas por color en cada tornillo hasta completar las torres.",
    collection: "TORRES & ORDEN",
    tags: ["Apilar", "Deducción"],
    toneIdx: 2,
    tabPos: "pos-left",
    tint: "#3B7EA1",
    timeCat: "relax",
    timeLabel: "Sin prisa",
    infinite: true,
    mount: mountNutSort,
  },
  {
    id: "bear3d",
    title: "Osito",
    desc: "Explorá pilares de mazmorra en 3D, esquivá abejas y rescatá a los ositos.",
    collection: "AVENTURA 3D",
    tags: ["Mazmorra", "Pilares 3D"],
    toneIdx: 3,
    tabPos: "pos-mid-right",
    tint: "#A86C38",
    timeCat: "5",
    timeLabel: "5 min",
    infinite: true,
    mount: mountBear3D,
  },
  {
    id: "ballescape",
    title: "DopamineMaxxing",
    desc: "Rebotá entre anillos giratorios, abrí brechas y multiplicá tus esferas.",
    collection: "ANILLOS & PULSO",
    tags: ["Rebote", "Multibola"],
    toneIdx: 4,
    tabPos: "pos-left",
    tint: "#6D639E",
    timeCat: "2",
    timeLabel: "2 min",
    infinite: true,
    mount: mountBallEscape,
  },
  {
    id: "wow",
    title: "Termograma",
    desc: "Uní letras en la rueda para revelar palabras ocultas en cada santuario Sheikah.",
    collection: "SANTUARIOS & LETRAS",
    tags: ["Anagramas", "Cofres"],
    toneIdx: 5,
    tabPos: "pos-right",
    tint: "#1E7A56",
    timeCat: "5",
    timeLabel: "5 min",
    infinite: true,
    mount: mountWow,
  },
  {
    id: "snake",
    title: "Snake",
    desc: "Elegí modo, tablero, velocidad y frutas al estilo Google Snake.",
    collection: "ARCADE & OPCIONES",
    tags: ["Opciones", "Arcade"],
    toneIdx: 0,
    tabPos: "pos-mid-left",
    tint: "#1E7A56",
    timeCat: "2",
    timeLabel: "Libre",
    infinite: false,
    isScore: true,
    mount: mountSnake,
  },
  {
    id: "nonogram",
    title: "Nonograma",
    desc: "Descubrí la figura oculta siguiendo las pistas numéricas de cada fila y columna.",
    collection: "LÓGICA VISUAL",
    tags: ["5×5 a 15×15", "3 Vidas"],
    toneIdx: 1,
    tabPos: "pos-right",
    tint: "#2D7FA8",
    timeCat: "5",
    timeLabel: "5 min",
    infinite: true,
    mount: mountNonogram,
  },
  {
    id: "wordsearch",
    title: "Sopa de Letras",
    desc: "Buscá palabras temáticas con 4 dificultades, de Fácil hasta Experto.",
    collection: "PALABRAS & OBSERVACIÓN",
    tags: ["4 Dificultades", "8 Ejes"],
    toneIdx: 2,
    tabPos: "pos-left",
    tint: "#8E7CC3",
    timeCat: "5",
    timeLabel: "3–8 min",
    infinite: true,
    mount: mountWordSearch,
  },
  {
    id: "minesweeper",
    title: "Buscaminas",
    desc: "Despejá el tablero usando pistas numéricas y banderas sin detonar ninguna mina.",
    collection: "DEDUCCIÓN CLÁSICA",
    tags: ["3 Dificultades", "Banderas"],
    toneIdx: 3,
    tabPos: "pos-mid-right",
    tint: "#B85C42",
    timeCat: "5",
    timeLabel: "2–6 min",
    infinite: true,
    mount: mountMinesweeper,
  },
  {
    id: "memotest",
    title: "Memotest",
    desc: "Encontrá grupos iguales de 2, 3, 4 o más cartas en tableros que crecen nivel a nivel.",
    collection: "MEMORIA & PATRONES",
    tags: ["Pares y Tríos", "Creciente"],
    toneIdx: 4,
    tabPos: "pos-left",
    tint: "#249A6C",
    timeCat: "2",
    timeLabel: "2–5 min",
    infinite: true,
    mount: mountMemotest,
  },
];

const GAME_RULES = {
  roomsort: "Tocá un objeto para pasarlo a su caja temática o a una ranura libre. Completá todas las cajas sin quedarte sin espacio.",
  blockblast: "Arrastrá las 3 piezas al tablero 8×8 para completar filas o columnas y sumar combos. El trío siempre tiene solución.",
  busjam: "Tocá los vehículos con salida libre para estacionarlos en la parada y subir a los pasajeros del mismo color.",
  crossword: "Tocá una casilla para ver su pista y escribí la palabra. Usá ✦ si necesitás revelar una letra.",
  sudoku: "Completá cada fila, columna y bloque sin repetir números. Alterná el modo lápiz para anotar candidatos o usá ✦.",
  flow: "Deslizá desde cada punto hasta su pareja del mismo color cubriendo todo el tablero sin cruzar cables.",
  tinyride: "Estirá la resortera para lanzar el auto, juntá rupias rojas en vuelo y mejorá resortera, motor y control entre intentos.",
  nutsort: "Pasá tuercas del mismo color a otro tornillo con espacio libre hasta agrupar cada color completo. Usá ✦ para sugerir un movimiento.",
  bear3d: "Mové al osito con el joystick virtual y saltá para recoger todas las estrellas del nivel. Tocá ◎ para centrar la cámara.",
  ballescape: "La esfera rebota sola y rompe anillos al chocar. Tocá la pantalla para darle impulso turbo y mejorá su potencia con rupias rojas.",
  wow: "Deslizá sobre la rueda de letras para formar las palabras del tablero. Las palabras extra suman rupias rojas para pistas.",
  snake: "Deslizá (o usá flechas) para comer frutas sin chocar. Antes de empezar podés elegir modo, velocidad, tamaño y cantidad de frutas.",
  nonogram: "Los números indican grupos consecutivos de celdas pintadas en cada fila y columna. Alterná ■ Pintar y ✕ Descartar sin perder tus 3 corazones.",
  wordsearch: "Deslizá en línea recta (horizontal, vertical o diagonal) para marcar las palabras de la lista. Mayor dificultad otorga más rupias.",
  minesweeper: "El primer toque siempre es seguro. Cada número indica cuántas minas hay alrededor. Alterná ⛏ Revelar y 🚩 Bandera (o mantené apretado) y tocá un número satisfecho para abrir rápido.",
  memotest: "Volteá cartas para encontrar grupos iguales. Empezás con pares y al avanzar se suman tríos, cuartetos y tableros más grandes. Usá ✦ para espiar las cartas un instante.",
};

// Arranca desplegada la última ficha jugada (o la 1.ª ficha "blockblast" la primera vez)
let expandedGameId = (() => {
  const last = getState().lastGameId;
  return CATALOG.some((g) => g.id === last) ? last : "blockblast";
})();
let currentGame = null;
let activeCleanup = null;
let scrollAnimRaf = 0;

function initStaticBrandArt() {
  const logoSlot = document.getElementById("brand-logo-slot");
  if (logoSlot) logoSlot.innerHTML = getZeldaLogoSvg();

  const bgSlot = document.getElementById("slytherin-backdrop-slot");
  if (bgSlot) bgSlot.innerHTML = getSlytherinBackdropSvg();

  const icoDaily = document.getElementById("ico-daily");
  if (icoDaily) icoDaily.innerHTML = DOCK_ICONS.daily;

  const icoArchive = document.getElementById("ico-archive");
  if (icoArchive) icoArchive.innerHTML = DOCK_ICONS.archive;
}

function todaySeedNumber() {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

function getDailyChallenge() {
  const seed = todaySeedNumber();
  const game = CATALOG[seed % CATALOG.length];
  const lvl = game.infinite ? 20 + ((seed >> 2) % 400) : 0;
  return { game, lvl };
}

function applyThemeAndAudioUi() {
  const st = getState();
  const isDark = st.theme === "dark";
  document.body.classList.toggle("dark", isDark);
  const bgHex = isDark ? "#0F1914" : "#EFE8DC";
  document.getElementById("meta-theme")?.setAttribute("content", bgHex);

  const icoTheme = document.getElementById("ico-theme");
  const lblTheme = document.getElementById("lbl-theme");
  if (icoTheme) icoTheme.innerHTML = isDark ? DOCK_ICONS.sun : DOCK_ICONS.moon;
  if (lblTheme) lblTheme.textContent = isDark ? "Día" : "Noche";

  const icoSound = document.getElementById("ico-sound");
  const lblSound = document.getElementById("lbl-sound");
  const btnSound = document.getElementById("btn-sound");
  if (icoSound) icoSound.innerHTML = st.sound ? DOCK_ICONS.soundOn : DOCK_ICONS.soundOff;
  if (lblSound) lblSound.textContent = st.sound ? "Sonido" : "Mudo";
  if (btnSound) btnSound.classList.toggle("is-on", Boolean(st.sound));

  const btnHaptics = document.getElementById("btn-toggle-haptics");
  if (btnHaptics) {
    const on = st.haptics !== false;
    btnHaptics.textContent = on ? "Vibración háptica: Activada" : "Vibración háptica: Desactivada";
  }

  applyUiSkin(getEquipped("uiSkin"));

  if (window.MenteNative?.setThemeColors) {
    window.MenteNative.setThemeColors(bgHex, !isDark);
  }
}

function setExpandedFolder(newId) {
  const grid = document.getElementById("games-grid");
  const prevId = expandedGameId;
  expandedGameId = newId;
  if (!grid) return;

  if (scrollAnimRaf) {
    cancelAnimationFrame(scrollAnimRaf);
    scrollAnimRaf = 0;
  }

  const cards = Array.from(grid.querySelectorAll(".folder-card"));
  const prevCard = cards.find((c) => c.dataset.game === prevId);
  const nextCard = cards.find((c) => c.dataset.game === newId);
  const prevIdx = prevCard ? cards.indexOf(prevCard) : -1;
  const nextIdx = nextCard ? cards.indexOf(nextCard) : -1;

  // Si la carpeta que se pliega estaba ARRIBA de la nueva, medimos su altura frame a frame
  // para compensar scrollTop y que la solapa recién tocada no salte bajo el pulgar.
  const prevIsAbove = prevCard && nextCard && prevIdx >= 0 && prevIdx < nextIdx;
  let lastPrevHeight = prevIsAbove ? prevCard.getBoundingClientRect().height : 0;

  cards.forEach((card) => {
    const isExp = card.dataset.game === newId;
    card.classList.toggle("expanded", isExp);
    card.classList.toggle("collapsed", !isExp);
    const tab = card.querySelector(".folder-tab");
    const cov = card.querySelector(".folder-cover");
    const cap = card.querySelector(".meter-caption");
    if (tab) {
      tab.setAttribute("aria-expanded", String(isExp));
      tab.title = isExp ? "Cerrar portada" : "Desplegar portada";
    }
    if (cov) cov.setAttribute("tabindex", isExp ? "0" : "-1");
    if (cap) {
      cap.textContent = isExp ? "TOCÁ LA PÁGINA PARA ENTRAR · SOLAPA PARA CERRAR" : "";
    }
  });

  if (!nextCard) return;

  const startTs = performance.now();
  const trackDuration = 280;

  const stepTrack = (now) => {
    if (prevIsAbove && prevCard) {
      const curH = prevCard.getBoundingClientRect().height;
      const delta = curH - lastPrevHeight;
      if (Math.abs(delta) > 0.2) {
        grid.scrollTop += delta;
        lastPrevHeight = curH;
      }
    }

    // Encuadrar suavemente la tarjeta abierta dentro de la zona cómoda del pulgar
    const gridRect = grid.getBoundingClientRect();
    const cardRect = nextCard.getBoundingClientRect();
    const topPad = 12;
    const botPad = 24;

    if (cardRect.top < gridRect.top + topPad) {
      const diff = cardRect.top - (gridRect.top + topPad);
      grid.scrollTop += diff * 0.28;
    } else if (cardRect.bottom > gridRect.bottom - botPad) {
      const maxDown = cardRect.top - (gridRect.top + topPad);
      const needed = cardRect.bottom - (gridRect.bottom - botPad);
      const move = Math.min(needed, Math.max(0, maxDown));
      grid.scrollTop += move * 0.24;
    }

    if (now - startTs < trackDuration) {
      scrollAnimRaf = requestAnimationFrame(stepTrack);
    } else {
      scrollAnimRaf = 0;
    }
  };

  scrollAnimRaf = requestAnimationFrame(stepTrack);
}

function renderHub(scrollToExpanded = false) {
  applyThemeAndAudioUi();
  const st = getState();
  const daily = getDailyChallenge();
  const dailyDone = st.dailyDoneDate === todayStr();

  const dailyBtn = document.getElementById("btn-play-daily");
  const dailyLabel = document.getElementById("daily-btn-label");
  if (dailyLabel) dailyLabel.textContent = dailyDone ? "Hecho" : "Hoy";
  if (dailyBtn) {
    dailyBtn.classList.toggle("is-done", dailyDone);
    dailyBtn.title = `${daily.game.title} · Reto del día`;
    dailyBtn.onclick = () => {
      sfx.tap();
      openGame(daily.game, daily.lvl, true);
    };
  }

  const sealBtn = document.getElementById("streak-pill");
  if (sealBtn) {
    sealBtn.onclick = () => {
      sfx.tap();
      showToast(`Racha: ${st.streak || 0} día(s) · Reto de hoy: ${daily.game.title}`);
    };
  }

  const visibleGames = CATALOG;
  if (!visibleGames.some((g) => g.id === expandedGameId) && visibleGames.length > 0) {
    expandedGameId = visibleGames[0].id;
  }

  const grid = document.getElementById("games-grid");
  grid.innerHTML = "";
  const wingLeft = getTabWingSvg("left");
  const wingRight = getTabWingSvg("right");
  const topoHalo = getTopographicHaloSvg();
  const BOTANICAL_MAP = {
    roomsort: 0,
    busjam: 0,
    crossword: 1,
    bear3d: 1,
    wow: 1,
    blockblast: 2,
    sudoku: 2,
    flow: 2,
    tinyride: 3,
    nutsort: 3,
    ballescape: 3,
    snake: 0,
    nonogram: 2,
    wordsearch: 1,
    minesweeper: 3,
    memotest: 2,
  };

  visibleGames.forEach((g, idx) => {
    const isExpanded = g.id === expandedGameId;
    const isLast = idx === visibleGames.length - 1;
    const nextLvl = g.infinite ? getActiveLevel(g.id) : 0;
    const doneCount = g.infinite ? getCompletedCount(g.id) : 0;
    const bestScore = Number(st.best[g.id] || 0);
    const hasPlayed = doneCount > 0 || bestScore > 0;
    const botanicalSvg = getBotanicalCornerSvg(BOTANICAL_MAP[g.id] ?? (idx % 4));

    const progMetric = g.isScore ? `${bestScore}` : `NV. ${nextLvl + 1}`;
    const progCaption = g.isScore ? "MEJOR MARCA" : "NIVEL ACTUAL";
    const statusLine = g.isScore
      ? (bestScore > 0 ? `Récord personal de ${bestScore} pts` : "Tablero libre sin límite de tiempo")
      : (doneCount > 0 ? `${doneCount} nivel${doneCount === 1 ? "" : "es"} resuelto${doneCount === 1 ? "" : "s"}` : "Listo para estrenar desde Nivel 1");

    // Porcentaje visual para la barra editorial (cicla cada 25 niveles o sobre 2000 pts)
    const barPct = g.isScore
      ? Math.min(92, Math.max(14, Math.round((bestScore / 2000) * 100)))
      : Math.min(92, Math.max(14, ((doneCount % 25) * 4) || 16));

    // Alternancia limpia de solapas para que dos vecinas nunca compartan columna
    const posCycle = ["pos-mid-left", "pos-right", "pos-left", "pos-mid-right"];
    const tabPosClass = posCycle[idx % posCycle.length];

    const folder = document.createElement("article");
    folder.className = `folder-card tone-${g.toneIdx} ${tabPosClass} ${isExpanded ? "expanded" : "collapsed"}`;
    folder.dataset.game = g.id;
    folder.style.setProperty("--folder-accent", g.tint);
    folder.style.setProperty("--stack-z", String(idx + 1));

    const tagsHtml = g.tags.map((t) => `<span class="cover-pill">${t}</span>`).join("");

    folder.innerHTML = `
      <div class="folder-tab-row">
        <button class="folder-tab" type="button" aria-expanded="${isExpanded}" title="${isExpanded ? "Cerrar portada" : "Desplegar portada"}">
          ${wingLeft}
          <span class="folder-tab-title">${g.title}</span>
          ${hasPlayed ? '<span class="folder-tab-gem" aria-hidden="true">✦</span>' : ""}
          ${wingRight}
        </button>
      </div>
      <div class="folder-shoulder">
        <div class="folder-cover-clip">
          <div class="folder-cover" role="button" tabindex="${isExpanded || isLast ? "0" : "-1"}" aria-label="Entrar a ${g.title}">
            <div class="cover-head">
              <h2 class="cover-title">${g.title}</h2>
              <div class="cover-art">
                ${topoHalo}
                <div class="cover-art-fg">${getGameArtSvg(g.id)}</div>
              </div>
            </div>

            <div class="cover-meta-cols">
              <div class="meta-col">
                <span class="meta-kicker">${g.collection}</span>
              </div>
              <div class="meta-col meta-right">
                <span class="meta-kicker">${progCaption}</span>
                <strong class="meta-val">${progMetric}</strong>
              </div>
            </div>

            <div class="cover-specs">
              <div class="spec-row">${g.desc}</div>
              <div class="spec-row">Ritmo · ${g.timeLabel}</div>
              <div class="spec-row">${statusLine}</div>
              <div class="editorial-meter" aria-hidden="true">
                <span class="meter-fill" style="width:${barPct}%"></span>
                <span class="meter-tick" style="left:${barPct}%"></span>
              </div>
              <div class="meter-caption">${isExpanded ? "TOCÁ LA PÁGINA PARA ENTRAR · SOLAPA PARA CERRAR" : isLast ? "TOCÁ LA PÁGINA PARA ENTRAR AL JUEGO" : ""}</div>
            </div>

            <div class="cover-foot">
              <div class="cover-tags-block">
                <span class="meta-kicker">ESTILO</span>
                <div class="cover-pills">${tagsHtml}</div>
              </div>
              <div class="cover-botanical">${botanicalSvg}</div>
            </div>
          </div>
        </div>
      </div>
    `;

    const tabBtn = folder.querySelector(".folder-tab");
    const shoulder = folder.querySelector(".folder-shoulder");
    const cover = folder.querySelector(".folder-cover");

    // Solapa con nombre: si ya está abierta, cierra la página; si está cerrada, la despliega
    tabBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      sfx.tap();
      if (expandedGameId === g.id) {
        setExpandedFolder(null);
      } else {
        setExpandedFolder(g.id);
      }
    });

    // Página/portada: si está desplegada entra al juego; si está plegada la despliega
    shoulder.addEventListener("click", () => {
      sfx.tap();
      if (expandedGameId === g.id) {
        openGame(g, nextLvl, false);
      } else {
        setExpandedFolder(g.id);
      }
    });

    cover.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        sfx.tap();
        openGame(g, nextLvl, false);
      }
    });

    grid.appendChild(folder);
  });

  // Menú de Tienda desplegable al final del scroll del fichero
  renderShopDrawer(grid, {
    onUpdate: () => {
      renderHub(false);
    },
  });

  if (scrollToExpanded) {
    requestAnimationFrame(() => {
      const activeEl = grid.querySelector(`.folder-card[data-game="${expandedGameId}"]`);
      activeEl?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }
}

function exitToHub() {
  if (activeCleanup) {
    try {
      activeCleanup();
    } catch {
      // ignore cleanup errors
    }
    activeCleanup = null;
  }
  currentGame = null;
  document.getElementById("stage-body").innerHTML = "";
  document.getElementById("stage-tools").innerHTML = "";
  document.getElementById("stage-screen").classList.remove("active");
  document.getElementById("hub-screen").classList.add("active");
  renderHub(false);
}

function openGame(game, initialLevel = 0, isDaily = false) {
  if (activeCleanup) {
    try {
      activeCleanup();
    } catch {
      // ignore cleanup errors
    }
    activeCleanup = null;
  }
  currentGame = game;
  expandedGameId = game.id;
  const stLast = getState();
  if (stLast.lastGameId !== game.id) {
    stLast.lastGameId = game.id;
    saveState();
  }
  document.getElementById("hub-screen").classList.remove("active");
  document.getElementById("stage-screen").classList.add("active");
  document.getElementById("stage-title").textContent = game.title;

  const body = document.getElementById("stage-body");
  const tools = document.getElementById("stage-tools");
  const mountTools = (items = []) => {
    tools.innerHTML = "";
    const helpBtn = document.createElement("button");
    helpBtn.type = "button";
    helpBtn.className = "icon-pill";
    helpBtn.title = "Cómo jugar";
    helpBtn.setAttribute("aria-label", "Cómo jugar");
    helpBtn.textContent = "?";
    helpBtn.addEventListener("click", () => {
      sfx.tap();
      openRulesModal(game);
    });
    tools.appendChild(helpBtn);

    items.forEach((it) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "icon-pill";
      b.title = it.title || "";
      const cleanLabel = String(it.label || "")
        .replace("💡", "✦")
        .replace("🔀", "⇄")
        .replace("🗑️", "✕");
      b.textContent = cleanLabel;
      b.addEventListener("click", it.onClick);
      tools.appendChild(b);
    });
  };
  mountTools([]);

  game.mount({
    body,
    initialLevel,
    isDaily,
    onExit: exitToHub,
    onCleanup: (fn) => {
      activeCleanup = typeof fn === "function" ? fn : null;
    },
    setMeta: (txt) => {
      document.getElementById("stage-meta").textContent = txt;
    },
    setTools: mountTools,
  });
}

// Eventos generales
document.getElementById("btn-back-hub").addEventListener("click", () => {
  sfx.tap();
  exitToHub();
});

document.getElementById("btn-sound").addEventListener("click", () => {
  const st = getState();
  st.sound = !st.sound;
  saveState();
  applyThemeAndAudioUi();
  if (st.sound) sfx.tap();
});

document.getElementById("btn-theme").addEventListener("click", () => {
  const st = getState();
  st.theme = st.theme === "dark" ? "light" : "dark";
  saveState();
  applyThemeAndAudioUi();
  sfx.tap();
});

// Modal Reglas Breves
const rulesModal = document.getElementById("rules-modal");
function openRulesModal(game) {
  if (!rulesModal || !game) return;
  document.getElementById("rules-title").textContent = game.title;
  document.getElementById("rules-body").textContent = GAME_RULES[game.id] || game.desc || "";
  rulesModal.classList.add("open");
  rulesModal.setAttribute("aria-hidden", "false");
}
function closeRulesModal() {
  if (!rulesModal) return;
  rulesModal.classList.remove("open");
  rulesModal.setAttribute("aria-hidden", "true");
}
document.getElementById("btn-close-rules")?.addEventListener("click", closeRulesModal);
document.getElementById("btn-ok-rules")?.addEventListener("click", () => {
  sfx.tap();
  closeRulesModal();
});
rulesModal?.addEventListener("click", (e) => {
  if (e.target === rulesModal) closeRulesModal();
});

function renderStatsNotebook() {
  const el = document.getElementById("stats-notebook");
  if (!el) return;
  const st = getState();
  const totalLevels = CATALOG.reduce((acc, g) => acc + getCompletedCount(g.id), 0);
  const playedGames = CATALOG.filter((g) => {
    if (getCompletedCount(g.id) > 0) return true;
    if (g.id === "blockblast") return Number(st.best?.blockblast || 0) > 0;
    if (g.id === "snake") {
      const bests = st.extra?.snake?.bests || {};
      return Object.values(bests).some((v) => Number(v) > 0);
    }
    return false;
  }).length;
  const bestBlokis = Number(st.best?.blockblast || 0);
  const snakeBests = Object.values(st.extra?.snake?.bests || {}).map((v) => Number(v) || 0);
  const bestSnake = snakeBests.length ? Math.max(...snakeBests) : 0;
  const inv = st.inventory || {};
  const unlockedCount =
    (inv.uiSkins?.length || 1) +
    (inv.hats?.length || 1) +
    Object.values(inv.gameSkins || {}).reduce((acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0), 0);

  el.innerHTML = `
    <div class="stat-tile"><span>Niveles</span><strong>${totalLevels}</strong></div>
    <div class="stat-tile"><span>Racha</span><strong>${st.streak || 0} d</strong></div>
    <div class="stat-tile"><span>Juegos</span><strong>${playedGames}/${CATALOG.length}</strong></div>
    <div class="stat-tile"><span>Rupias / Pistas</span><strong>${getRupees()} ${RUPEE_SVG} · ${getHintTokens()} ✦</strong></div>
    <div class="stat-tile"><span>Récord Blokis</span><strong>${bestBlokis}</strong></div>
    <div class="stat-tile"><span>Récord Snake</span><strong>${bestSnake}</strong></div>
    <div class="stat-tile stat-tile-wide"><span>Colección de la Tienda</span><strong>${unlockedCount} desbloqueados</strong></div>
  `;
}

// Modal Perfil / Backup
const backupModal = document.getElementById("backup-modal");
const dedicationBtn = document.getElementById("btn-dedication");
const dedicationCard = document.getElementById("dedication-card");
const btnResetProgress = document.getElementById("btn-reset-progress");
const resetStep1 = document.getElementById("reset-step-1");
const resetStep2 = document.getElementById("reset-step-2");

function resetProgressConfirmUi() {
  if (resetStep1) resetStep1.hidden = true;
  if (resetStep2) resetStep2.hidden = true;
  if (btnResetProgress) btnResetProgress.hidden = false;
}

btnResetProgress?.addEventListener("click", () => {
  sfx.tap();
  btnResetProgress.hidden = true;
  if (resetStep2) resetStep2.hidden = true;
  if (resetStep1) {
    resetStep1.hidden = false;
    requestAnimationFrame(() => {
      resetStep1.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }
});

document.getElementById("btn-reset-step1-no")?.addEventListener("click", () => {
  sfx.tap();
  resetProgressConfirmUi();
});

document.getElementById("btn-reset-step1-yes")?.addEventListener("click", () => {
  sfx.tap();
  if (resetStep1) resetStep1.hidden = true;
  if (resetStep2) {
    resetStep2.hidden = false;
    requestAnimationFrame(() => {
      resetStep2.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }
});

document.getElementById("btn-reset-step2-no")?.addEventListener("click", () => {
  sfx.tap();
  resetProgressConfirmUi();
});

document.getElementById("btn-reset-confirm-final")?.addEventListener("click", () => {
  resetAllProgress();
  expandedGameId = "blockblast";
  resetProgressConfirmUi();
  backupModal.classList.remove("open");
  backupModal.setAttribute("aria-hidden", "true");
  applyThemeAndAudioUi();
  renderHub(false);
  showToast("Progreso borrado por completo");
});

dedicationBtn?.addEventListener("click", () => {
  if (!dedicationCard) return;
  const willShow = dedicationCard.hidden;
  dedicationCard.hidden = !willShow;
  dedicationBtn.setAttribute("aria-expanded", String(willShow));
  if (willShow) {
    sfx.note(5);
    requestAnimationFrame(() => {
      dedicationCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  } else {
    sfx.tap();
  }
});
document.getElementById("btn-toggle-haptics")?.addEventListener("click", () => {
  const st = getState();
  st.haptics = st.haptics === false;
  saveState();
  applyThemeAndAudioUi();
  if (st.haptics) sfx.tap();
});
document.getElementById("btn-backup").addEventListener("click", () => {
  const ver = window.MenteNative?.getVersion ? window.MenteNative.getVersion() : "3.1.0";
  document.getElementById("backup-meta").textContent = `Sala Esmeralda v${ver} · Listo para exportar`;
  renderStatsNotebook();
  resetProgressConfirmUi();
  if (dedicationCard && dedicationBtn) {
    dedicationCard.hidden = true;
    dedicationBtn.setAttribute("aria-expanded", "false");
  }
  const scrollBox = backupModal.querySelector(".archive-scroll");
  if (scrollBox) scrollBox.scrollTop = 0;
  backupModal.classList.add("open");
  backupModal.setAttribute("aria-hidden", "false");
  sfx.tap();
});
document.getElementById("btn-close-backup").addEventListener("click", () => {
  resetProgressConfirmUi();
  backupModal.classList.remove("open");
  backupModal.setAttribute("aria-hidden", "true");
});
backupModal.addEventListener("click", (e) => {
  if (e.target === backupModal) {
    resetProgressConfirmUi();
    backupModal.classList.remove("open");
    backupModal.setAttribute("aria-hidden", "true");
  }
});

function downloadProgressFile(json, filename = "sala-esmeralda-progreso.json") {
  const blob = new Blob([json], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
}

document.getElementById("btn-share-progress")?.addEventListener("click", async () => {
  const json = exportProgressJson();
  const filename = "sala-esmeralda-progreso.json";
  sfx.tap();

  if (window.MenteNative?.shareProgressFile) {
    window.MenteNative.shareProgressFile(filename, json);
    return;
  }

  try {
    const file = new File([json], filename, { type: "application/json" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: "Progreso de Sala Esmeralda",
        text: "Copia de respaldo de mi progreso en Sala Esmeralda.",
        files: [file],
      });
      return;
    }
  } catch (err) {
    if (err?.name === "AbortError") return;
  }

  if (window.MenteNative?.shareText) {
    window.MenteNative.shareText("Progreso Sala Esmeralda", json);
    return;
  }

  downloadProgressFile(json, filename);
  showToast("Archivo descargado · Listo para subir a WhatsApp o Drive");
});

document.getElementById("btn-export-json").addEventListener("click", () => {
  const json = exportProgressJson();
  sfx.tap();
  if (window.MenteNative?.shareProgressFile) {
    window.MenteNative.shareProgressFile("sala-esmeralda-progreso.json", json);
    return;
  }
  downloadProgressFile(json);
  showToast("Copia guardada (sala-esmeralda-progreso.json)");
});

document.getElementById("inp-import-file").addEventListener("change", async (e) => {
  const f = e.target.files?.[0];
  if (!f) return;
  try {
    importProgressJson(await f.text());
    backupModal.classList.remove("open");
    renderHub(false);
    showToast("¡Progreso restaurado!");
  } catch {
    showToast("Ese archivo no corresponde a Sala Esmeralda");
  }
  e.target.value = "";
});

document.getElementById("btn-paste-json").addEventListener("click", () => {
  const txt = prompt("Pegá aquí el contenido JSON exportado:");
  if (!txt) return;
  try {
    importProgressJson(txt);
    backupModal.classList.remove("open");
    renderHub(false);
    showToast("¡Progreso importado!");
  } catch {
    showToast("Texto JSON inválido");
  }
});

// Botón atrás físico de Android
window.__MENTE_BACK__ = () => {
  if (rulesModal?.classList.contains("open")) {
    closeRulesModal();
    return "handled";
  }
  const vic = document.getElementById("victory-modal");
  if (vic.classList.contains("open")) {
    vic.classList.remove("open");
    return "handled";
  }
  if (backupModal.classList.contains("open")) {
    resetProgressConfirmUi();
    backupModal.classList.remove("open");
    backupModal.setAttribute("aria-hidden", "true");
    return "handled";
  }
  if (currentGame) {
    exitToHub();
    return "handled";
  }
  return "exit";
};

window.__MENTE_DEBUG__ = {
  catalog: () => CATALOG.map((g) => g.id),
  expand: (id) => {
    setExpandedFolder(id);
  },
  open: (id, lvlIdx = 0) => {
    const g = CATALOG.find((x) => x.id === id);
    if (g) openGame(g, lvlIdx, false);
  },
  home: exitToHub,
};

initStaticBrandArt();
renderHub(false);

// Soporte de arrastre tipo dedo con mouse en escritorio (sin tocar el pan-y nativo táctil)
(() => {
  const stack = document.getElementById("games-grid");
  if (!stack) return;
  let down = false;
  let startY = 0;
  let startScroll = 0;
  let moved = false;

  stack.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    down = true;
    moved = false;
    startY = e.clientY;
    startScroll = stack.scrollTop;
  });

  window.addEventListener("pointermove", (e) => {
    if (!down || e.pointerType !== "mouse") return;
    const dy = e.clientY - startY;
    if (Math.abs(dy) > 7) moved = true;
    if (moved) stack.scrollTop = startScroll - dy;
  });

  window.addEventListener("pointerup", () => {
    if (!down) return;
    down = false;
    if (moved) {
      const suppress = (ev) => {
        ev.stopPropagation();
        ev.preventDefault();
      };
      stack.addEventListener("click", suppress, { capture: true, once: true });
      setTimeout(() => stack.removeEventListener("click", suppress, { capture: true }), 80);
    }
  });
})();
