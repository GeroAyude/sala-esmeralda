import { sfx } from "../core/audio.js";
import { hashSeed, mulberry32, shuffleWithRng } from "../core/rng.js";
import {
  consumeHintToken,
  getActiveLevel,
  getHintTokens,
  markLevelDone,
  spendRupees,
} from "../core/storage.js";
import { renderLevelStrip, showToast, showVictory } from "../core/hub.js";
import { RUPEE_SVG } from "../core/rupees.js";

const HINT_COST_RUPEES = 100;
const CONTINUE_COST_RUPEES = 100;
const CONTINUE_BONUS_MISTAKES = 4;
const HINT_PEEK_MS = 1200;
const SWAP_HIGHLIGHT_MS = 650;
const EXP_STYLE_ID = "mm-exp-styles";

const GROUP_META = {
  2: { label: "Parejas (×2)", noun: "parejas", singular: "pareja" },
  3: { label: "Tríos (×3)", noun: "tríos", singular: "trío" },
  4: { label: "Cuartetos (×4)", noun: "cuartetos", singular: "cuarteto" },
  5: { label: "Quintetos (×5)", noun: "quintetos", singular: "quinteto" },
  6: { label: "Sextetos (×6)", noun: "sextetos", singular: "sexteto" },
  7: { label: "Septetos (×7)", noun: "septetos", singular: "septeto" },
  8: { label: "Octetos (×8)", noun: "octetos", singular: "octeto" },
};

// Curva: Niveles 1–3 fáciles (6, 8, 12 cartas) y escalado exponencial desde Nivel 4 (idx >= 3)
const LEVEL_SPECS = [
  // Nv 1–3 (idx 0..2): fáciles y amables
  { rows: 2, cols: 3, groupSize: 2 }, // Nv 1: 6 cartas (3 parejas)
  { rows: 2, cols: 4, groupSize: 2 }, // Nv 2: 8 cartas (4 parejas)
  { rows: 3, cols: 4, groupSize: 2 }, // Nv 3: 12 cartas (6 parejas)

  // Nv 4–12 (idx 3..11): escalado exponencial sin retroceder a tableros chicos
  { rows: 5, cols: 4, groupSize: 2 }, // Nv 4: 20 cartas (10 parejas)
  { rows: 6, cols: 4, groupSize: 3 }, // Nv 5: 24 cartas (8 tríos)
  { rows: 6, cols: 5, groupSize: 3 }, // Nv 6: 30 cartas (10 tríos)
  { rows: 7, cols: 4, groupSize: 4 }, // Nv 7: 28 cartas (7 cuartetos)
  { rows: 6, cols: 6, groupSize: 4 }, // Nv 8: 36 cartas (9 cuartetos)
  { rows: 7, cols: 5, groupSize: 5 }, // Nv 9: 35 cartas (7 quintetos)
  { rows: 8, cols: 5, groupSize: 5 }, // Nv 10: 40 cartas (8 quintetos)
  { rows: 7, cols: 6, groupSize: 6 }, // Nv 11: 42 cartas (7 sextetos)
  { rows: 8, cols: 6, groupSize: 6 }, // Nv 12: 48 cartas (8 sextetos)
];

// Nv 13+ (idx >= 12): rotación determinística (idx - 12) % 3
const ENDLESS_SPECS = [
  { rows: 7, cols: 6, groupSize: 7 }, // 42 cartas (6 septetos)
  { rows: 8, cols: 6, groupSize: 6 }, // 48 cartas (8 sextetos)
  { rows: 8, cols: 6, groupSize: 8 }, // 48 cartas (6 octetos)
];

// Paletas cromáticas para cada modo de señuelo
const DISTINCT_PALETTES = [
  { main: "#DC2626", light: "#FCA5A5", dark: "#991B1B" }, // Rubí
  { main: "#2563EB", light: "#93C5FD", dark: "#1E40AF" }, // Azul
  { main: "#16A34A", light: "#86EFAC", dark: "#166534" }, // Verde
  { main: "#D97706", light: "#FDE68A", dark: "#92400E" }, // Ámbar
  { main: "#9333EA", light: "#D8B4FE", dark: "#6B21A8" }, // Violeta
  { main: "#0891B2", light: "#A5F3FC", dark: "#155E75" }, // Turquesa
];

const PAIRED_PALETTES = [
  { main: "#1E7A56", light: "#77D9AE", dark: "#0E4731" }, // Esmeralda
  { main: "#C87A19", light: "#F6C873", dark: "#784407" }, // Ámbar
  { main: "#3B5BDB", light: "#91A7FF", dark: "#1E3078" }, // Índigo
  { main: "#C93B5B", light: "#F598AE", dark: "#751C31" }, // Carmín
];

const DUOTONE_PALETTES = [
  { main: "#1E7A56", light: "#77D9AE", dark: "#0E4731" }, // Esmeralda
  { main: "#B85C2A", light: "#F0AE84", dark: "#6B3011" }, // Terracota
];

const MONOCHROME_PALETTE = {
  main: "#1E7A56",
  light: "#77D9AE",
  dark: "#0E4731",
};

const CARD_BACK_SVG = `<svg class="mm-back-mark" viewBox="0 0 32 32" fill="none" aria-hidden="true">
  <polygon points="16,4 25,11 25,21 16,28 7,21 7,11" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="currentColor" fill-opacity="0.12"/>
  <polygon points="16,9 21,13.2 21,18.8 16,23 11,18.8 11,13.2" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" fill="none" opacity="0.7"/>
  <circle cx="16" cy="16" r="2.2" fill="currentColor"/>
</svg>`;

// 18 símbolos SVG bien diferenciados por silueta, parametrizados por paleta { main, light, dark }
const SYMBOLS = [
  {
    id: "sun",
    name: "Sol",
    palette: { main: "#E08E1B", light: "#FDE68A", dark: "#9A5B09" },
    render: (p) => `<svg class="mm-sym-svg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <circle cx="16" cy="16" r="6" fill="${p.main}"/>
      <path d="M16 3.5V7M16 25V28.5M3.5 16H7M25 16H28.5M7.2 7.2L9.7 9.7M22.3 22.3L24.8 24.8M24.8 7.2L22.3 9.7M9.7 22.3L7.2 24.8" stroke="${p.main}" stroke-width="2.6" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: "moon",
    name: "Luna",
    palette: { main: "#535CC8", light: "#9FA6F5", dark: "#2F3682" },
    render: (p) => `<svg class="mm-sym-svg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M22.6 19.8A9.6 9.6 0 0 1 12.2 9.4c0-1.6.4-3.1 1.1-4.4A10.2 10.2 0 1 0 27 18.7c-1.3.7-2.8 1.1-4.4 1.1Z" fill="${p.main}"/>
      <path d="M22.5 7.5L23.5 10L26 11L23.5 12L22.5 14.5L21.5 12L19 11L21.5 10Z" fill="${p.light}"/>
    </svg>`,
  },
  {
    id: "star",
    name: "Estrella",
    palette: { main: "#D97706", light: "#FDE68A", dark: "#9A4E04" },
    render: (p) => `<svg class="mm-sym-svg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <polygon points="16,3.8 19.6,11.3 27.9,12.4 21.8,18.2 23.3,26.4 16,22.4 8.7,26.4 10.2,18.2 4.1,12.4 12.4,11.3" fill="${p.main}" stroke="${p.dark}" stroke-width="1.3" stroke-linejoin="round"/>
    </svg>`,
  },
  {
    id: "heart",
    name: "Corazón",
    palette: { main: "#E11D48", light: "#FDA4AF", dark: "#9F1239" },
    render: (p) => `<svg class="mm-sym-svg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M16 26.8C15.4 26.4 5.5 20.1 5.5 12.6C5.5 8.8 8.4 6 11.9 6C13.9 6 15.2 7 16 8.3C16.8 7 18.1 6 20.1 6C23.6 6 26.5 8.8 26.5 12.6C26.5 20.1 16.6 26.4 16 26.8Z" fill="${p.main}"/>
      <path d="M9.6 11.6C9.6 9.8 11 8.8 12.4 8.8" stroke="${p.light}" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: "leaf",
    name: "Hoja",
    palette: { main: "#16A34A", light: "#BBF7D0", dark: "#166534" },
    render: (p) => `<svg class="mm-sym-svg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M25.5 6.5C15.5 6.5 7.5 12 7.5 21.2C7.5 23.4 8.5 24.5 10.8 24.5C20 24.5 25.5 16.5 25.5 6.5Z" fill="${p.main}"/>
      <path d="M7.5 25.5C11.5 21.5 16.5 16.5 22 11" stroke="${p.light}" stroke-width="2" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: "drop",
    name: "Gota",
    palette: { main: "#0284C7", light: "#BAE6FD", dark: "#075985" },
    render: (p) => `<svg class="mm-sym-svg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M16 4.2C16 4.2 7.2 14.3 7.2 19.6A8.8 8.8 0 0 0 24.8 19.6C24.8 14.3 16 4.2 16 4.2Z" fill="${p.main}"/>
      <path d="M11.8 19.6A4.2 4.2 0 0 0 15.2 23.7" stroke="${p.light}" stroke-width="2.1" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: "bolt",
    name: "Rayo",
    palette: { main: "#CA8A04", light: "#FEF08A", dark: "#854D0E" },
    render: (p) => `<svg class="mm-sym-svg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <polygon points="18.2,3.5 7.8,17.4 15.2,17.4 13.4,28.5 24.2,14.2 16.8,14.2" fill="${p.main}" stroke="${p.dark}" stroke-width="1.4" stroke-linejoin="round"/>
    </svg>`,
  },
  {
    id: "gem",
    name: "Gema",
    palette: { main: "#0D9488", light: "#5EEAD4", dark: "#115E59" },
    render: (p) => `<svg class="mm-sym-svg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <polygon points="16,3.5 25,10.5 25,21.5 16,28.5 7,21.5 7,10.5" fill="${p.main}" stroke="${p.dark}" stroke-width="1.4" stroke-linejoin="round"/>
      <polygon points="16,7.8 21,12 21,20 16,24.2 11,20 11,12" fill="${p.light}" fill-opacity="0.55"/>
    </svg>`,
  },
  {
    id: "flower",
    name: "Flor",
    palette: { main: "#DB2777", light: "#FDE047", dark: "#831843" },
    render: (p) => `<svg class="mm-sym-svg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <circle cx="16" cy="8.8" r="4.3" fill="${p.main}"/>
      <circle cx="22.8" cy="13.8" r="4.3" fill="${p.main}" fill-opacity="0.88"/>
      <circle cx="20.2" cy="21.8" r="4.3" fill="${p.main}"/>
      <circle cx="11.8" cy="21.8" r="4.3" fill="${p.main}" fill-opacity="0.88"/>
      <circle cx="9.2" cy="13.8" r="4.3" fill="${p.main}"/>
      <circle cx="16" cy="16" r="4.2" fill="${p.light}" stroke="${p.dark}" stroke-width="1.2"/>
    </svg>`,
  },
  {
    id: "crown",
    name: "Corona",
    palette: { main: "#B45309", light: "#FEF08A", dark: "#78350F" },
    render: (p) => `<svg class="mm-sym-svg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M5.5 23.5L7.5 10.5L13 15.5L16 8.5L19 15.5L24.5 10.5L26.5 23.5H5.5Z" fill="${p.main}" stroke="${p.dark}" stroke-width="1.4" stroke-linejoin="round"/>
      <rect x="6" y="23.5" width="20" height="3.2" rx="1.4" fill="${p.dark}"/>
      <circle cx="16" cy="18.2" r="1.8" fill="${p.light}"/>
    </svg>`,
  },
  {
    id: "anchor",
    name: "Ancla",
    palette: { main: "#1D4ED8", light: "#93C5FD", dark: "#1E3A8A" },
    render: (p) => `<svg class="mm-sym-svg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <circle cx="16" cy="7.5" r="2.8" stroke="${p.main}" stroke-width="2.4"/>
      <path d="M16 10.5V25.5M11 14H21M7.5 18.5C7.5 23.2 11.3 26.2 16 26.2C20.7 26.2 24.5 23.2 24.5 18.5" stroke="${p.main}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M5.8 20L7.6 17.8L10 19.6M26.2 20L24.4 17.8L22 19.6" stroke="${p.main}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
  },
  {
    id: "key",
    name: "Llave",
    palette: { main: "#7C3AED", light: "#DDD6FE", dark: "#4C1D95" },
    render: (p) => `<svg class="mm-sym-svg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <circle cx="11" cy="14" r="5.5" stroke="${p.main}" stroke-width="3"/>
      <path d="M16 14H27.2M23 14V19M26.8 14V18.2" stroke="${p.main}" stroke-width="3" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: "bell",
    name: "Campana",
    palette: { main: "#EA580C", light: "#FED7AA", dark: "#9A3412" },
    render: (p) => `<svg class="mm-sym-svg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M16 5.5C11.4 5.5 8.8 9.2 8.8 14.2V19.2L6.5 22.5H25.5L23.2 19.2V14.2C23.2 9.2 20.6 5.5 16 5.5Z" fill="${p.main}"/>
      <circle cx="16" cy="25.2" r="2.6" fill="${p.dark}"/>
      <path d="M12.2 11.2C12.8 9.4 14.1 8.5 15.6 8.3" stroke="${p.light}" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: "flame",
    name: "Llama",
    palette: { main: "#DC2626", light: "#FBBF24", dark: "#991B1B" },
    render: (p) => `<svg class="mm-sym-svg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M16.5 4.2C16.5 4.2 24.5 10.6 24.5 18.2A8.5 8.5 0 0 1 7.5 18.2C7.5 14.2 10 11 11.5 9.6C11.3 12.2 12.8 13.5 13.4 13.5C13 9.5 16.5 4.2 16.5 4.2Z" fill="${p.main}"/>
      <path d="M16 14.2C16 14.2 20 17.4 20 20.8A4 4 0 0 1 12 20.8C12 18.5 14.2 16 16 14.2Z" fill="${p.light}"/>
    </svg>`,
  },
  {
    id: "note",
    name: "Música",
    palette: { main: "#9333EA", light: "#E9D5FF", dark: "#581C87" },
    render: (p) => `<svg class="mm-sym-svg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M12.5 22.5V9.5L24.5 6.8V19.8" stroke="${p.main}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      <ellipse cx="9.8" cy="23.2" rx="3.4" ry="2.6" fill="${p.main}"/>
      <ellipse cx="21.8" cy="20.4" rx="3.4" ry="2.6" fill="${p.main}"/>
    </svg>`,
  },
  {
    id: "clover",
    name: "Trébol",
    palette: { main: "#15803D", light: "#86EFAC", dark: "#14532D" },
    render: (p) => `<svg class="mm-sym-svg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <circle cx="12.2" cy="11.2" r="4.6" fill="${p.main}"/>
      <circle cx="19.8" cy="11.2" r="4.6" fill="${p.main}" fill-opacity="0.88"/>
      <circle cx="12.2" cy="18.6" r="4.6" fill="${p.main}" fill-opacity="0.88"/>
      <circle cx="19.8" cy="18.6" r="4.6" fill="${p.main}"/>
      <path d="M16 19.5V27.5" stroke="${p.dark}" stroke-width="2.6" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: "paw",
    name: "Huella",
    palette: { main: "#C026D3", light: "#F5D0FE", dark: "#701A75" },
    render: (p) => `<svg class="mm-sym-svg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <ellipse cx="16" cy="20.5" rx="6.2" ry="5" fill="${p.main}"/>
      <circle cx="8.8" cy="14.2" r="2.6" fill="${p.main}"/>
      <circle cx="13.2" cy="9.8" r="2.7" fill="${p.main}"/>
      <circle cx="18.8" cy="9.8" r="2.7" fill="${p.main}"/>
      <circle cx="23.2" cy="14.2" r="2.6" fill="${p.main}"/>
    </svg>`,
  },
  {
    id: "hourglass",
    name: "Reloj",
    palette: { main: "#0F766E", light: "#5EEAD4", dark: "#134E4A" },
    render: (p) => `<svg class="mm-sym-svg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M8.5 5.5H23.5M8.5 26.5H23.5" stroke="${p.dark}" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M10.5 6.5V10.5C10.5 13.4 13.4 15.2 16 16C18.6 15.2 21.5 13.4 21.5 10.5V6.5H10.5Z" fill="${p.light}"/>
      <path d="M10.5 25.5V21.5C10.5 18.6 13.4 16.8 16 16C18.6 16.8 21.5 18.6 21.5 21.5V25.5H10.5Z" fill="${p.main}"/>
    </svg>`,
  },
];

function ensureExpStyles() {
  if (typeof document === "undefined" || !document.head) return;
  if (document.getElementById(EXP_STYLE_ID)) return;

  const style = document.createElement("style");
  style.id = EXP_STYLE_ID;
  style.textContent = `
@keyframes mmSwapPulse {
  0% {
    transform: scale(1);
    box-shadow: 0 0 0 0 rgba(224, 168, 59, 0.78), 0 0 0 0 rgba(30, 122, 86, 0.55);
  }
  35% {
    transform: scale(1.07);
    box-shadow: 0 0 0 3px rgba(224, 168, 59, 0.94), 0 0 12px rgba(30, 122, 86, 0.62);
  }
  70% {
    transform: scale(0.97);
    box-shadow: 0 0 0 2px rgba(30, 122, 86, 0.85), 0 0 8px rgba(224, 168, 59, 0.45);
  }
  100% {
    transform: scale(1);
    box-shadow: 0 0 0 0 rgba(224, 168, 59, 0);
  }
}

.mm-card.mm-swapped .mm-card-back {
  border-color: #E0A83B;
  animation: mmSwapPulse 650ms ease-out;
}

.mm-stat-val.mm-stat-danger {
  color: var(--danger, #DC2626);
}

.mm-gameover-bar {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 11px;
  margin-bottom: 8px;
  border-radius: 12px;
  background: color-mix(in srgb, var(--danger, #DC2626) 10%, var(--open-paper, #FBF8F2));
  border: 1.5px solid color-mix(in srgb, var(--danger, #DC2626) 52%, var(--border, #D6CFC2));
  text-align: center;
}

body.dark .mm-gameover-bar {
  background: color-mix(in srgb, var(--danger, #DC2626) 18%, var(--card, #1A241F));
}

.mm-gameover-bar[hidden] {
  display: none;
}

.mm-gameover-msg {
  font-family: "EditorialMono", monospace;
  font-size: 0.75rem;
  font-weight: 800;
  color: var(--fg);
  line-height: 1.3;
}

.mm-gameover-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.mm-go-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 8px 10px;
  border-radius: 10px;
  font-family: "EditorialMono", monospace;
  font-size: 0.73rem;
  font-weight: 800;
  cursor: pointer;
  transition: transform 110ms ease;
}

.mm-go-btn:active {
  transform: scale(0.97);
}

.mm-go-retry {
  background: var(--surface);
  color: var(--fg);
  border: 1.5px solid var(--border);
}

.mm-go-continue {
  background: var(--accent);
  color: var(--accent-fg, #FFFFFF);
  border: 1.5px solid transparent;
}

.mm-go-btn .rupee-ico {
  width: 14px;
  height: 14px;
  display: inline-block;
  vertical-align: middle;
  flex-shrink: 0;
}

.mm-grid.mm-board-locked {
  opacity: 0.52;
  pointer-events: none;
}

.mm-board-panel[data-mm-dense="1"] {
  padding: 5px;
}

.mm-grid[data-mm-dense="1"] {
  gap: 3px;
}

.mm-grid[data-mm-dense="1"] .mm-card {
  aspect-ratio: 1 / 0.88;
  max-height: 58px;
}

.mm-board-panel[data-mm-dense="1"][data-rows="8"] .mm-card {
  max-height: 52px;
}

.mm-grid[data-mm-dense="1"] .mm-card-inner,
.mm-grid[data-mm-dense="1"] .mm-card-back,
.mm-grid[data-mm-dense="1"] .mm-card-front {
  border-radius: 6px;
}

.mm-grid[data-mm-dense="1"] .mm-card-back::before {
  inset: 2px;
  border-radius: 4px;
}

.mm-grid[data-mm-dense="1"] .mm-card-front {
  padding: 7%;
}

.mm-grid[data-mm-dense="1"] .mm-card-front svg,
.mm-grid[data-mm-dense="1"] .mm-sym-svg {
  max-width: 88%;
  max-height: 88%;
}

.mm-card-back { transform: rotateY(0deg); }
.mm-card:not(.flipped):not(.matched):not(.hint-peek) .mm-card-front {
  opacity: 0;
  visibility: hidden;
  transition: opacity 0ms 120ms, visibility 0ms 120ms;
}
.mm-card.flipped .mm-card-front,
.mm-card.matched .mm-card-front,
.mm-card.hint-peek .mm-card-front {
  opacity: 1;
  visibility: visible;
  transition: opacity 0ms 80ms, visibility 0ms 80ms;
}

@media (prefers-reduced-motion: reduce) {
  .mm-card.mm-swapped .mm-card-back {
    animation: none;
    box-shadow: 0 0 0 2px #E0A83B;
  }
}
`;
  document.head.appendChild(style);
}

function resolveSpec(idx) {
  const safeIdx = Math.max(0, Math.floor(Number(idx) || 0));
  if (safeIdx < LEVEL_SPECS.length) {
    return LEVEL_SPECS[safeIdx];
  }
  const endlessIdx = (safeIdx - LEVEL_SPECS.length) % ENDLESS_SPECS.length;
  return ENDLESS_SPECS[endlessIdx];
}

function resolvePreviewMs() {
  return 0;
}

function resolveMismatchDelayMs(safeIdx) {
  if (safeIdx === 0) return 850;
  if (safeIdx === 1) return 820;
  if (safeIdx === 2) return 780;
  return Math.max(380, Math.round(760 * Math.pow(0.92, safeIdx - 3)));
}

function resolveMaxMistakes(safeIdx, totalCards) {
  if (safeIdx < 3) return null;
  return (
    Math.ceil(totalCards * 0.62) +
    Math.max(2, Math.round(totalCards * 0.65 * Math.pow(0.88, safeIdx - 3)))
  );
}

function resolveColorMode(safeIdx) {
  if (safeIdx <= 2) return "distinct";
  if (safeIdx <= 5) return "paired";
  if (safeIdx <= 9) return "duotone";
  return "monochrome";
}

function resolveSwapEveryMistakes(safeIdx) {
  if (safeIdx < 7) return 0;
  if (safeIdx <= 9) return 3;
  if (safeIdx <= 12) return 2;
  return 1;
}

function resolveReward(safeIdx, groupSize) {
  return 10 + groupSize * 4 + Math.min(24, Math.floor(safeIdx * 1.5));
}

function resolveGroupPalettes(safeIdx, colorMode, chosenSymbols, rng) {
  if (colorMode === "distinct") {
    const distinctPool = shuffleWithRng(DISTINCT_PALETTES, rng);
    return chosenSymbols.map((sym, i) =>
      i < distinctPool.length ? distinctPool[i] : sym.palette
    );
  }
  if (colorMode === "paired") {
    const colorCount = safeIdx === 3 ? 4 : 3;
    const decoyPool = shuffleWithRng(PAIRED_PALETTES, rng).slice(0, colorCount);
    return chosenSymbols.map((_, i) => decoyPool[i % decoyPool.length]);
  }
  if (colorMode === "duotone") {
    return chosenSymbols.map((_, i) => DUOTONE_PALETTES[i % 2]);
  }
  return chosenSymbols.map(() => MONOCHROME_PALETTE);
}

export function getLevel(idx) {
  const safeIdx = Math.max(0, Math.floor(Number(idx) || 0));
  const spec = resolveSpec(safeIdx);
  const { rows, cols, groupSize } = spec;
  const totalCards = rows * cols;
  const groupCount = totalCards / groupSize;
  const meta = GROUP_META[groupSize] || {
    label: `Grupos (×${groupSize})`,
    noun: "grupos",
    singular: "grupo",
  };

  const previewMs = resolvePreviewMs(safeIdx);
  const maxMistakes = resolveMaxMistakes(safeIdx, totalCards);
  const mismatchDelayMs = resolveMismatchDelayMs(safeIdx);
  const colorMode = resolveColorMode(safeIdx);
  const swapEveryMistakes = resolveSwapEveryMistakes(safeIdx);
  const reward = resolveReward(safeIdx, groupSize);

  const rng = mulberry32(hashSeed("memotest", safeIdx));
  const chosenSymbols = shuffleWithRng(SYMBOLS, rng).slice(0, groupCount);
  const groupPalettes = resolveGroupPalettes(safeIdx, colorMode, chosenSymbols, rng);

  const deck = [];
  for (let g = 0; g < chosenSymbols.length; g++) {
    const sym = chosenSymbols[g];
    const palette = groupPalettes[g];
    const svg = sym.render(palette);
    for (let copy = 0; copy < groupSize; copy++) {
      deck.push({
        symbolId: sym.id,
        name: sym.name,
        color: palette.main,
        svg,
      });
    }
  }

  const cards = shuffleWithRng(deck, rng).map((card, index) => ({
    ...card,
    index,
  }));

  return {
    idx: safeIdx,
    levelNumber: safeIdx + 1,
    rows,
    cols,
    totalCards,
    groupSize,
    groupCount,
    groupLabel: meta.label,
    groupNoun: meta.noun,
    groupSingular: meta.singular,
    previewMs,
    maxMistakes,
    mismatchDelayMs,
    colorMode,
    swapEveryMistakes,
    reward,
    cards,
  };
}

export function mountMemotest(ctx) {
  ensureExpStyles();

  let lvlIdx = Math.max(
    0,
    Number.isFinite(ctx.initialLevel) ? Math.floor(ctx.initialLevel) : getActiveLevel("memotest")
  );
  let level = null;
  let matchedSet = new Set();
  let currentHand = [];
  let moves = 0;
  let mistakes = 0;
  let currentMaxMistakes = null;
  let streak = 0;
  let bestStreak = 0;
  let locked = false;
  let solved = false;
  let gameOver = false;
  let destroyed = false;
  let swapRng = null;
  let swapToastShown = false;
  let lastSwappedIndices = [];

  let previewTimer = 0;
  let mismatchTimer = 0;
  let hintTimer = 0;
  let swapTimer = 0;
  let victoryTimer = 0;

  let cardEls = [];
  let gridEl = null;
  let gameOverBarEl = null;
  let groupsValEl = null;
  let marginValEl = null;
  let movesValEl = null;
  let streakValEl = null;

  function clearSwappedHighlight() {
    for (const idx of lastSwappedIndices) {
      cardEls[idx]?.classList.remove("mm-swapped");
    }
    lastSwappedIndices = [];
  }

  function clearTimers() {
    if (previewTimer) {
      clearTimeout(previewTimer);
      previewTimer = 0;
    }
    if (mismatchTimer) {
      clearTimeout(mismatchTimer);
      mismatchTimer = 0;
    }
    if (hintTimer) {
      clearTimeout(hintTimer);
      hintTimer = 0;
    }
    if (swapTimer) {
      clearTimeout(swapTimer);
      swapTimer = 0;
    }
    if (victoryTimer) {
      clearTimeout(victoryTimer);
      victoryTimer = 0;
    }
  }

  function updateStatus() {
    const solvedGroups = matchedSet.size / level.groupSize;
    if (groupsValEl) groupsValEl.textContent = `${solvedGroups}/${level.groupCount}`;
    if (marginValEl) {
      if (currentMaxMistakes === null) {
        marginValEl.textContent = "Sin límite";
        marginValEl.classList.remove("mm-stat-danger");
      } else {
        const remaining = Math.max(0, currentMaxMistakes - mistakes);
        marginValEl.textContent = String(remaining);
        marginValEl.classList.toggle("mm-stat-danger", remaining <= 3);
      }
    }
    if (movesValEl) movesValEl.textContent = String(moves);
    if (streakValEl) streakValEl.textContent = String(streak);
  }

  function setGameOverState(active) {
    gameOver = active;
    locked = active;
    if (gameOverBarEl) gameOverBarEl.hidden = !active;
    if (gridEl) gridEl.classList.toggle("mm-board-locked", active);
  }

  function performHiddenSwap() {
    const eligible = [];
    for (let i = 0; i < level.cards.length; i++) {
      if (matchedSet.has(i) || currentHand.includes(i)) continue;
      const el = cardEls[i];
      if (!el) continue;
      if (el.classList.contains("flipped") || el.classList.contains("hint-peek")) continue;
      eligible.push(i);
    }

    if (eligible.length < 2) return;

    const pickA = Math.floor(swapRng() * eligible.length);
    const idxA = eligible[pickA];
    const symA = level.cards[idxA].symbolId;

    const candidatesB = eligible.filter(
      (i) => i !== idxA && level.cards[i].symbolId !== symA
    );
    if (candidatesB.length === 0) return;

    const pickB = Math.floor(swapRng() * candidatesB.length);
    const idxB = candidatesB[pickB];

    const cardA = level.cards[idxA];
    const cardB = level.cards[idxB];

    level.cards[idxA] = {
      index: idxA,
      symbolId: cardB.symbolId,
      name: cardB.name,
      color: cardB.color,
      svg: cardB.svg,
    };
    level.cards[idxB] = {
      index: idxB,
      symbolId: cardA.symbolId,
      name: cardA.name,
      color: cardA.color,
      svg: cardA.svg,
    };

    if (swapTimer) {
      clearTimeout(swapTimer);
      swapTimer = 0;
    }
    clearSwappedHighlight();

    for (const idx of [idxA, idxB]) {
      const updated = level.cards[idx];
      const el = cardEls[idx];
      if (!el) continue;
      el.style.setProperty("--mm-accent", updated.color);
      el.dataset.symbol = updated.symbolId;
      const front = el.querySelector(".mm-card-front");
      if (front) front.innerHTML = updated.svg;
      // Reiniciar animación si volviera a tocar la misma carta
      el.classList.remove("mm-swapped");
      void el.offsetWidth;
      el.classList.add("mm-swapped");
    }

    lastSwappedIndices = [idxA, idxB];

    if (!swapToastShown) {
      swapToastShown = true;
      showToast("⇄ Dos cartas ocultas cambiaron de lugar");
    }

    swapTimer = setTimeout(() => {
      swapTimer = 0;
      if (destroyed) return;
      clearSwappedHighlight();
    }, SWAP_HIGHLIGHT_MS);
  }

  function handleContinueWithRupees() {
    if (destroyed || solved || !gameOver) return;
    if (!spendRupees(CONTINUE_COST_RUPEES)) {
      sfx.error();
      showToast(`Necesitás ${CONTINUE_COST_RUPEES} rupias`);
      return;
    }
    currentMaxMistakes = (currentMaxMistakes ?? mistakes) + CONTINUE_BONUS_MISTAKES;
    setGameOverState(false);
    updateStatus();
    sfx.note(2);
    showToast(`+${CONTINUE_BONUS_MISTAKES} de margen · ¡Seguí jugando!`);
  }

  function handleWin() {
    solved = true;
    locked = true;
    const reward = resolveReward(lvlIdx, level.groupSize);
    const { awarded } = markLevelDone("memotest", lvlIdx, ctx.isDaily, reward);
    victoryTimer = setTimeout(() => {
      victoryTimer = 0;
      if (destroyed) return;
      showVictory({
        emoji: "🃏",
        title: `¡Memotest #${lvlIdx + 1} completado!`,
        msg: `Resolviste ${level.groupCount} ${level.groupNoun} (${level.rows}×${level.cols}) en ${moves} movs${bestStreak >= 2 ? ` · Racha máx. ${bestStreak}` : ""}.`,
        rupees: awarded,
        nextLabel: "Siguiente nivel →",
        onNext: () => initLevel(lvlIdx + 1),
        onHub: ctx.onExit,
      });
    }, 320);
  }

  function onCardClick(cardIdx) {
    if (destroyed || solved || locked || gameOver) return;
    if (matchedSet.has(cardIdx) || currentHand.includes(cardIdx)) return;

    const card = level.cards[cardIdx];
    const el = cardEls[cardIdx];
    if (!card || !el) return;

    currentHand.push(cardIdx);
    el.classList.remove("hint-peek");
    el.classList.add("flipped");
    el.setAttribute("aria-pressed", "true");
    el.setAttribute("aria-label", card.name);

    const firstCard = level.cards[currentHand[0]];
    const isSameSymbol = card.symbolId === firstCard.symbolId;

    if (isSameSymbol) {
      if (currentHand.length < level.groupSize) {
        sfx.note(currentHand.length - 1);
        return;
      }

      // Grupo completo encontrado
      moves += 1;
      streak += 1;
      if (streak > bestStreak) bestStreak = streak;

      for (const idx of currentHand) {
        matchedSet.add(idx);
        const cEl = cardEls[idx];
        if (cEl) {
          cEl.classList.remove("hint-peek", "mismatch", "mm-swapped");
          cEl.classList.add("flipped", "matched");
          cEl.disabled = true;
        }
      }
      currentHand = [];
      sfx.clear(streak);
      updateStatus();

      if (matchedSet.size === level.totalCards) {
        handleWin();
      }
      return;
    }

    // No coincide con la mano actual
    moves += 1;
    mistakes += 1;
    streak = 0;
    locked = true;
    sfx.error();
    updateStatus();

    const handSnapshot = [...currentHand];
    for (const idx of handSnapshot) {
      cardEls[idx]?.classList.add("mismatch");
    }

    mismatchTimer = setTimeout(() => {
      mismatchTimer = 0;
      if (destroyed) return;
      for (const idx of handSnapshot) {
        const cEl = cardEls[idx];
        if (cEl && !matchedSet.has(idx)) {
          cEl.classList.remove("flipped", "mismatch");
          cEl.setAttribute("aria-pressed", "false");
          cEl.setAttribute("aria-label", "Carta oculta");
        }
      }
      currentHand = [];

      const outOfMistakes =
        currentMaxMistakes !== null &&
        mistakes >= currentMaxMistakes &&
        matchedSet.size < level.totalCards;

      if (outOfMistakes) {
        setGameOverState(true);
        return;
      }

      if (
        level.swapEveryMistakes > 0 &&
        mistakes % level.swapEveryMistakes === 0
      ) {
        performHiddenSwap();
      }

      locked = false;
    }, level.mismatchDelayMs);
  }

  function useHint() {
    if (destroyed || solved || locked || gameOver || hintTimer) return;

    // Prioriza el grupo ya iniciado por el jugador, o el primer grupo pendiente
    let targetSymbolId = null;
    if (currentHand.length > 0) {
      const candidate = level.cards[currentHand[0]]?.symbolId;
      const hasUnflipped = level.cards.some(
        (c, i) => c.symbolId === candidate && !matchedSet.has(i) && !currentHand.includes(i)
      );
      if (hasUnflipped) targetSymbolId = candidate;
    }

    if (!targetSymbolId) {
      for (let i = 0; i < level.cards.length; i++) {
        if (!matchedSet.has(i)) {
          targetSymbolId = level.cards[i].symbolId;
          break;
        }
      }
    }

    if (!targetSymbolId) return;

    const usedToken = consumeHintToken();
    if (!usedToken && !spendRupees(HINT_COST_RUPEES)) {
      sfx.error();
      showToast(`Necesitás 1 pista de la tienda o ${HINT_COST_RUPEES} rupias`);
      return;
    }

    const peekIndices = [];
    for (let i = 0; i < level.cards.length; i++) {
      if (level.cards[i].symbolId === targetSymbolId && !matchedSet.has(i)) {
        peekIndices.push(i);
        cardEls[i]?.classList.add("hint-peek");
      }
    }

    sfx.note(0);
    showToast(
      usedToken
        ? `✦ Pista aplicada (quedan ${getHintTokens()})`
        : `✦ Pista aplicada (-${HINT_COST_RUPEES} rupias)`
    );

    hintTimer = setTimeout(() => {
      hintTimer = 0;
      if (destroyed) return;
      for (const idx of peekIndices) {
        cardEls[idx]?.classList.remove("hint-peek");
      }
    }, HINT_PEEK_MS);
  }

  function renderBoard() {
    const body = ctx.body;
    body.innerHTML = "";
    cardEls = [];
    gridEl = null;
    gameOverBarEl = null;

    renderLevelStrip(body, "memotest", Infinity, lvlIdx, initLevel);

    // Barra de estado (.panel.mm-status)
    const status = document.createElement("div");
    status.className = "panel mm-status";

    const goalBadge = document.createElement("span");
    goalBadge.className = "mm-goal-badge";
    goalBadge.textContent = level.groupLabel;
    status.appendChild(goalBadge);

    const statsWrap = document.createElement("div");
    statsWrap.className = "mm-stats";

    const makeStat = (label, initialVal) => {
      const item = document.createElement("div");
      item.className = "mm-stat";
      const lbl = document.createElement("span");
      lbl.className = "mm-stat-label";
      lbl.textContent = label;
      const val = document.createElement("strong");
      val.className = "mm-stat-val";
      val.textContent = initialVal;
      item.appendChild(lbl);
      item.appendChild(val);
      statsWrap.appendChild(item);
      return val;
    };

    groupsValEl = makeStat("Grupos", `0/${level.groupCount}`);
    marginValEl = makeStat(
      "Margen",
      currentMaxMistakes === null ? "Sin límite" : String(currentMaxMistakes)
    );
    movesValEl = makeStat("Movs", "0");
    streakValEl = makeStat("Racha", "0");

    status.appendChild(statsWrap);
    body.appendChild(status);

    // Panel del tablero (.panel.mm-board-panel)
    const boardPanel = document.createElement("div");
    boardPanel.className = "panel mm-board-panel";
    boardPanel.dataset.cols = String(level.cols);
    boardPanel.dataset.rows = String(level.rows);
    boardPanel.dataset.groupSize = String(level.groupSize);

    const isDense = level.rows >= 7;
    if (isDense) {
      boardPanel.dataset.mmDense = "1";
    }

    // Barra de game over dentro del panel (.mm-gameover-bar)
    const goBar = document.createElement("div");
    goBar.className = "mm-gameover-bar";
    goBar.setAttribute("role", "alert");
    goBar.hidden = true;

    const goMsg = document.createElement("div");
    goMsg.className = "mm-gameover-msg";
    goMsg.textContent = "Te quedaste sin margen de errores";
    goBar.appendChild(goMsg);

    const goActions = document.createElement("div");
    goActions.className = "mm-gameover-actions";

    const retryBtn = document.createElement("button");
    retryBtn.type = "button";
    retryBtn.className = "mm-go-btn mm-go-retry";
    retryBtn.textContent = "Reintentar";
    retryBtn.addEventListener("click", () => {
      sfx.tap();
      initLevel(lvlIdx);
    });

    const continueBtn = document.createElement("button");
    continueBtn.type = "button";
    continueBtn.className = "mm-go-btn mm-go-continue";
    continueBtn.innerHTML = `Seguir (+${CONTINUE_BONUS_MISTAKES} · ${CONTINUE_COST_RUPEES} ${RUPEE_SVG})`;
    continueBtn.addEventListener("click", handleContinueWithRupees);

    goActions.appendChild(retryBtn);
    goActions.appendChild(continueBtn);
    goBar.appendChild(goActions);
    boardPanel.appendChild(goBar);
    gameOverBarEl = goBar;

    const grid = document.createElement("div");
    grid.className = "mm-grid";
    grid.style.setProperty("--mm-cols", String(level.cols));
    grid.style.setProperty("--mm-rows", String(level.rows));
    if (isDense) {
      grid.dataset.mmDense = "1";
    }

    const startFlipped = level.previewMs > 0;

    for (let i = 0; i < level.cards.length; i++) {
      const card = level.cards[i];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = startFlipped ? "mm-card flipped" : "mm-card";
      btn.style.setProperty("--mm-accent", card.color);
      btn.dataset.index = String(i);
      btn.dataset.symbol = card.symbolId;
      btn.setAttribute("aria-pressed", startFlipped ? "true" : "false");
      btn.setAttribute("aria-label", startFlipped ? card.name : "Carta oculta");

      const inner = document.createElement("div");
      inner.className = "mm-card-inner";

      // Dorso oculto (visible cuando la carta está boca abajo)
      const back = document.createElement("div");
      back.className = "mm-card-back";
      back.innerHTML = CARD_BACK_SVG;

      // Cara revelada con el símbolo SVG (visible con .flipped, .matched o .hint-peek)
      const front = document.createElement("div");
      front.className = "mm-card-front";
      front.innerHTML = card.svg;

      inner.appendChild(back);
      inner.appendChild(front);
      btn.appendChild(inner);

      btn.addEventListener("click", () => onCardClick(i));
      grid.appendChild(btn);
      cardEls.push(btn);
    }

    boardPanel.appendChild(grid);
    gridEl = grid;
    body.appendChild(boardPanel);
  }

  function initLevel(idx) {
    clearTimers();
    lvlIdx = Math.max(0, Math.floor(Number(idx) || 0));
    level = getLevel(lvlIdx);
    matchedSet = new Set();
    currentHand = [];
    moves = 0;
    mistakes = 0;
    currentMaxMistakes = level.maxMistakes;
    streak = 0;
    bestStreak = 0;
    locked = level.previewMs > 0;
    solved = false;
    gameOver = false;
    swapRng = mulberry32(hashSeed("memotest-swap", lvlIdx));
    swapToastShown = false;
    lastSwappedIndices = [];

    ctx.setMeta(`Nivel ${lvlIdx + 1} · ${level.groupLabel} · ${level.rows}×${level.cols}`);
    renderBoard();
    updateStatus();

    if (level.previewMs > 0) {
      previewTimer = setTimeout(() => {
        previewTimer = 0;
        if (destroyed) return;
        for (let i = 0; i < cardEls.length; i++) {
          const el = cardEls[i];
          if (el && !matchedSet.has(i)) {
            el.classList.remove("flipped");
            el.setAttribute("aria-pressed", "false");
            el.setAttribute("aria-label", "Carta oculta");
          }
        }
        locked = false;
      }, level.previewMs);
    }
  }

  ctx.setTools([
    {
      label: "✦",
      title: `Pista (revela un grupo · 1 pista o ${HINT_COST_RUPEES} rupias)`,
      onClick: useHint,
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

  ctx.onCleanup?.(() => {
    destroyed = true;
    clearTimers();
  });

  initLevel(lvlIdx);
}
