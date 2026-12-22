import { sfx } from "../core/audio.js";
import { hashSeed, mulberry32, shuffleWithRng } from "../core/rng.js";
import { consumeHintToken, getEquipped, getHintTokens, markLevelDone, spendRupees } from "../core/storage.js";
import { RUPEE_SVG } from "../core/rupees.js";
import { renderLevelStrip, showToast, showVictory } from "../core/hub.js";

const PALETTE = {
  coral: { bg: "#E66E5A", name: "Coral" },
  sky: { bg: "#4D9BE6", name: "Celeste" },
  mint: { bg: "#42B883", name: "Menta" },
  gold: { bg: "#EEAB3F", name: "Dorado" },
  lav: { bg: "#8E7CC3", name: "Lila" },
};
const DOG_PALETTE = {
  coral: {
    name: "Blanco",
    fur: "#F5F2EB",
    ear: "#DDD6C8",
    snout: "#EBE5D8",
    stroke: "rgba(52,44,36,0.52)",
    collar: "#7A6958",
    eyeFill: "#1F2937",
    eyeRing: null,
    nose: "#1F2937",
    lightCoat: true,
    paxBg: "radial-gradient(circle at 32% 28%, #FFFFFF 0%, #F5F2EB 58%, #DDD6C8 100%)",
    paxBorder: "rgba(52,44,36,0.46)",
    paxColor: "#231F20",
  },
  sky: {
    name: "Negro",
    fur: "#252830",
    ear: "#15171C",
    snout: "#3E434F",
    stroke: "rgba(10,12,16,0.72)",
    collar: "#D8CFC0",
    eyeFill: "#0B0D12",
    eyeRing: "#E5E7EB",
    nose: "#0E1015",
    lightCoat: false,
    paxBg: "radial-gradient(circle at 32% 28%, #3E434F 0%, #252830 58%, #15171C 100%)",
    paxBorder: "rgba(255,255,255,0.34)",
    paxColor: "#FFFFFF",
  },
  mint: {
    name: "Marrón",
    fur: "#8B532C",
    ear: "#563016",
    snout: "#C6946D",
    stroke: "rgba(42,22,10,0.52)",
    collar: "#EFE4D2",
    eyeFill: "#1F1612",
    eyeRing: null,
    nose: "#1C130E",
    lightCoat: false,
    paxBg: "radial-gradient(circle at 32% 28%, #B2764B 0%, #8B532C 56%, #563016 100%)",
    paxBorder: "rgba(42,22,10,0.42)",
    paxColor: "#FFFFFF",
  },
  gold: {
    name: "Manchado",
    fur: "#F7F4EE",
    ear: "#231F20",
    earAlt: "#F7F4EE",
    spot: "#231F20",
    snout: "#ECE7DD",
    stroke: "rgba(35,31,32,0.54)",
    collar: "#7A6958",
    eyeFill: "#1F2937",
    eyeRing: null,
    nose: "#1F2937",
    lightCoat: true,
    spotted: true,
    paxBg: [
      "radial-gradient(circle at 26% 30%, #231F20 0 18%, transparent 20%)",
      "radial-gradient(ellipse 25% 19% at 75% 32%, #231F20 0 88%, transparent 100%)",
      "radial-gradient(circle at 66% 74%, #231F20 0 19%, transparent 21%)",
      "radial-gradient(circle at 26% 74%, #231F20 0 13%, transparent 15%)",
      "#F7F4EE",
    ].join(", "),
    paxBorder: "rgba(35,31,32,0.52)",
    paxColor: "#1F2937",
  },
  lav: {
    name: "Canela",
    fur: "#D69847",
    ear: "#9E6823",
    snout: "#F3DFC1",
    stroke: "rgba(68,42,12,0.48)",
    collar: "#FFFBEB",
    eyeFill: "#1F1612",
    eyeRing: null,
    nose: "#1F1612",
    lightCoat: false,
    paxBg: "radial-gradient(circle at 32% 28%, #EBB76E 0%, #D69847 56%, #9E6823 100%)",
    paxBorder: "rgba(86,54,14,0.44)",
    paxColor: "#FFFFFF",
  },
};
const FISH_PALETTE = {
  coral: {
    name: "Payaso",
    body: "#FF6B1A",
    accent: "#FFF7ED",
    fin: "#FF6B1A",
    finTip: "#FFF7ED",
    tail: "#FF6B1A",
    pattern: "clown",
    paxBg: "linear-gradient(125deg, #FF6B1A 0 32%, #FFF7ED 32% 45%, #FF6B1A 45% 68%, #FFF7ED 68% 78%, #FF6B1A 78% 100%)",
    paxBorder: "rgba(124,45,18,0.42)",
    paxColor: "#FFFFFF",
  },
  sky: {
    name: "Cirujano",
    body: "#0077FF",
    accent: "#FFD60A",
    dorsal: "#003D99",
    fin: "#0062D6",
    finTip: "#FFD60A",
    tail: "#FFD60A",
    pattern: "tang",
    paxBg: "linear-gradient(135deg, #0077FF 0 64%, #FFD60A 64% 100%)",
    paxBorder: "rgba(7,35,56,0.38)",
    paxColor: "#FFFFFF",
  },
  mint: {
    name: "Arrecife",
    body: "#00C9A7",
    accent: "#BEF264",
    fin: "#00B394",
    finTip: "#BEF264",
    tail: "#00C9A7",
    pattern: "reef",
    paxBg: "radial-gradient(circle at 30% 28%, #BEF264 0 26%, transparent 56%), linear-gradient(135deg, #00C9A7 0 62%, #BEF264 100%)",
    paxBorder: "rgba(6,78,59,0.38)",
    paxColor: "#FFFFFF",
  },
  gold: {
    name: "Ángel",
    body: "#FFB703",
    accent: "#FB5607",
    fin: "#FFA200",
    finTip: "#FB5607",
    tail: "#FFB703",
    pattern: "angel",
    paxBg: "linear-gradient(130deg, #FFB703 0 34%, #FB5607 34% 46%, #FFB703 46% 70%, #FB5607 70% 82%, #FFB703 82% 100%)",
    paxBorder: "rgba(124,45,18,0.4)",
    paxColor: "#FFFFFF",
  },
  lav: {
    name: "Coralino",
    body: "#EC38BC",
    accent: "#7303C0",
    shimmer: "#38BDF8",
    fin: "#7303C0",
    finTip: "#38BDF8",
    tail: "#7303C0",
    pattern: "coral",
    paxBg: "linear-gradient(135deg, #EC38BC 0 56%, #7303C0 56% 86%, #38BDF8 100%)",
    paxBorder: "rgba(74,4,78,0.42)",
    paxColor: "#FFFFFF",
  },
};
const COLOR_KEYS = Object.keys(PALETTE);
let svgUid = 0;
const DIR_ARROW = { U: "↑", D: "↓", L: "←", R: "→" };
const STATION_NAMES = [
  "Estación Central",
  "Cruce del Parque",
  "Terminal Oeste",
  "Andén Sur",
  "Playa de Maniobras",
  "Rotonda Norte",
  "Paso del Puente",
  "Corredor Este",
  "Parada Jardín",
  "Centro Trasbordo",
];

export const LEVELS = [
  {
    name: "Primer Despegue",
    rows: 4,
    cols: 4,
    cars: [
      { id: "a", r: 0, c: 0, len: 2, dir: "U", color: "coral", cap: 2 },
      { id: "b", r: 1, c: 2, len: 2, dir: "L", color: "sky", cap: 2 },
      { id: "c", r: 2, c: 0, len: 2, dir: "D", color: "mint", cap: 2 },
      { id: "d", r: 0, c: 2, len: 2, dir: "R", color: "gold", cap: 2 },
    ],
    passengers: ["coral", "coral", "sky", "sky", "mint", "mint", "gold", "gold"],
  },
  {
    name: "Cruce de Esquina",
    rows: 4,
    cols: 4,
    cars: [
      { id: "a", r: 0, c: 1, len: 2, dir: "U", color: "sky", cap: 2 },
      { id: "b", r: 2, c: 0, len: 2, dir: "R", color: "coral", cap: 2 },
      { id: "c", r: 1, c: 2, len: 2, dir: "D", color: "mint", cap: 2 },
      { id: "d", r: 3, c: 1, len: 2, dir: "L", color: "gold", cap: 2 },
      { id: "e", r: 0, c: 0, len: 1, dir: "L", color: "coral", cap: 2 },
    ],
    passengers: ["coral", "coral", "sky", "sky", "coral", "coral", "mint", "mint", "gold", "gold"],
  },
  {
    name: "Parada Céntrica",
    rows: 4,
    cols: 5,
    cars: [
      { id: "a", r: 0, c: 0, len: 2, dir: "L", color: "mint", cap: 3 },
      { id: "b", r: 0, c: 2, len: 2, dir: "U", color: "coral", cap: 2 },
      { id: "c", r: 1, c: 1, len: 2, dir: "D", color: "sky", cap: 2 },
      { id: "d", r: 2, c: 2, len: 2, dir: "R", color: "gold", cap: 3 },
      { id: "e", r: 1, c: 4, len: 2, dir: "U", color: "lav", cap: 2 },
      { id: "f", r: 3, c: 0, len: 2, dir: "L", color: "coral", cap: 2 },
    ],
    passengers: ["coral", "coral", "mint", "mint", "mint", "sky", "sky", "gold", "gold", "gold", "lav", "lav", "coral", "coral"],
  },
  {
    name: "Hora Pico",
    rows: 5,
    cols: 5,
    cars: [
      { id: "a", r: 2, c: 0, len: 2, dir: "L", color: "sky", cap: 3 },
      { id: "b", r: 0, c: 1, len: 2, dir: "U", color: "coral", cap: 2 },
      { id: "c", r: 1, c: 2, len: 2, dir: "U", color: "mint", cap: 3 },
      { id: "d", r: 2, c: 3, len: 2, dir: "R", color: "gold", cap: 2 },
      { id: "e", r: 3, c: 1, len: 2, dir: "D", color: "lav", cap: 3 },
      { id: "f", r: 0, c: 3, len: 2, dir: "R", color: "coral", cap: 2 },
      { id: "g", r: 4, c: 2, len: 2, dir: "L", color: "sky", cap: 2 },
    ],
    passengers: [
      "coral", "coral", "sky", "sky", "sky", "mint", "mint", "mint",
      "gold", "gold", "coral", "coral", "lav", "lav", "lav", "sky", "sky",
    ],
  },
  {
    name: "Avenida Sur",
    rows: 5,
    cols: 5,
    cars: [
      { id: "a", r: 0, c: 0, len: 2, dir: "U", color: "gold", cap: 2 },
      { id: "b", r: 0, c: 2, len: 2, dir: "R", color: "coral", cap: 3 },
      { id: "c", r: 1, c: 1, len: 2, dir: "L", color: "mint", cap: 2 },
      { id: "d", r: 2, c: 0, len: 2, dir: "D", color: "sky", cap: 3 },
      { id: "e", r: 2, c: 2, len: 2, dir: "U", color: "lav", cap: 2 },
      { id: "f", r: 3, c: 3, len: 2, dir: "R", color: "mint", cap: 3 },
      { id: "g", r: 4, c: 1, len: 2, dir: "L", color: "gold", cap: 2 },
      { id: "h", r: 1, c: 4, len: 2, dir: "D", color: "coral", cap: 2 },
    ],
    passengers: [
      "coral", "coral", "coral", "gold", "gold", "mint", "mint", "sky", "sky", "sky",
      "lav", "lav", "coral", "coral", "mint", "mint", "mint", "gold", "gold",
    ],
  },
  {
    name: "Terminal Norte",
    rows: 5,
    cols: 5,
    cars: [
      { id: "a", r: 0, c: 1, len: 2, dir: "L", color: "lav", cap: 3 },
      { id: "b", r: 0, c: 3, len: 2, dir: "R", color: "sky", cap: 2 },
      { id: "c", r: 1, c: 0, len: 2, dir: "D", color: "coral", cap: 3 },
      { id: "d", r: 1, c: 2, len: 2, dir: "U", color: "mint", cap: 2 },
      { id: "e", r: 2, c: 3, len: 2, dir: "U", color: "gold", cap: 3 },
      { id: "f", r: 3, c: 1, len: 2, dir: "R", color: "sky", cap: 3 },
      { id: "g", r: 4, c: 0, len: 2, dir: "L", color: "mint", cap: 2 },
      { id: "h", r: 3, c: 4, len: 2, dir: "D", color: "coral", cap: 2 },
    ],
    passengers: [
      "mint", "mint", "lav", "lav", "lav", "sky", "sky", "coral", "coral", "coral",
      "gold", "gold", "gold", "sky", "sky", "sky", "mint", "mint", "coral", "coral",
    ],
  },
];

export function carCells(car) {
  const out = [];
  const vert = car.dir === "U" || car.dir === "D";
  for (let i = 0; i < car.len; i++) {
    out.push([car.r + (vert ? i : 0), car.c + (vert ? 0 : i)]);
  }
  return out;
}

function exitRayCells(car, rows, cols) {
  const dr = car.dir === "U" ? -1 : car.dir === "D" ? 1 : 0;
  const dc = car.dir === "L" ? -1 : car.dir === "R" ? 1 : 0;
  const cells = carCells(car);
  let [r, c] = car.dir === "D" || car.dir === "R" ? cells[cells.length - 1] : cells[0];
  const ray = [];
  while (true) {
    r += dr;
    c += dc;
    if (r < 0 || r >= rows || c < 0 || c >= cols) return ray;
    ray.push([r, c]);
  }
}

export function isCarFree(car, activeCars, rows, cols) {
  const occ = new Set();
  for (const other of activeCars) {
    if (other.id === car.id) continue;
    for (const [r, c] of carCells(other)) occ.add(`${r},${c}`);
  }
  for (const [r, c] of exitRayCells(car, rows, cols)) {
    if (occ.has(`${r},${c}`)) return false;
  }
  return true;
}

function seatDots(filled, cap) {
  return "●".repeat(filled) + "○".repeat(Math.max(0, cap - filled));
}

function carTopDownSvg(car, { pax = 0, mini = false, wanted = false, skin = "classic" } = {}) {
  if (skin === "fish") return fishTopDownSvg(car, { pax, mini, wanted });
  if (skin === "dogs") return dogTopDownSvg(car, { pax, mini, wanted });
  const col = PALETTE[car.color]?.bg || "#4D9BE6";
  const isMini = mini || car.len === 1;
  const w = 80;
  const h = isMini ? 82 : 150;
  const rot = mini ? 90 : car.dir === "R" ? 90 : car.dir === "D" ? 180 : car.dir === "L" ? 270 : 0;
  const vbW = !mini && (car.dir === "L" || car.dir === "R") ? h : w;
  const vbH = !mini && (car.dir === "L" || car.dir === "R") ? w : h;

  // Coordenadas base dibujadas apuntando hacia arriba ("U"), luego rotadas según dir
  const bodyY = 8;
  const bodyH = h - 16;
  const bodyW = 54;
  const bodyX = (w - bodyW) / 2;
  const wheelW = 7;
  const wheelH = isMini ? 15 : 21;
  const frontWheelY = bodyY + 10;
  const rearWheelY = bodyY + bodyH - wheelH - 10;

  const isBus = car.cap >= 4;
  const isVan = car.cap === 3;
  const roofY = isBus ? bodyY + 16 : isVan ? bodyY + 20 : bodyY + (isMini ? 18 : 32);
  const roofH = isBus ? bodyH - 28 : isVan ? bodyH - 34 : bodyH - (isMini ? 32 : 52);
  const roofX = bodyX + 6;
  const roofW = bodyW - 12;

  let seats = "";
  if (isMini && !mini) {
    const gap = 11;
    const sx0 = w / 2 - ((car.cap - 1) * gap) / 2;
    const sy = roofY + roofH - 8;
    seats = Array.from({ length: car.cap }, (_, i) => {
      const filled = i < pax;
      return `<circle cx="${sx0 + i * gap}" cy="${sy}" r="3.4" fill="${filled ? "#FFFFFF" : "rgba(15,23,42,0.45)"}" stroke="rgba(255,255,255,0.7)" stroke-width="1"/>`;
    }).join("");
  } else {
    const seatGap = 10;
    const centerY = mini ? roofY + roofH / 2 : roofY + roofH * 0.68;
    const startY = centerY - ((car.cap - 1) * seatGap) / 2;
    seats = Array.from({ length: car.cap }, (_, i) => {
      const sy = startY + i * seatGap;
      const filled = i < pax;
      return `<circle cx="${w / 2}" cy="${sy}" r="3.4" fill="${filled ? "#FFFFFF" : "rgba(15,23,42,0.45)"}" stroke="rgba(255,255,255,0.7)" stroke-width="1"/>`;
    }).join("");
  }

  const arrowY = isMini ? roofY + 13 : roofY + 20;
  const arrowSvg = mini
    ? ""
    : `<g>
        <path d="M${w / 2} ${arrowY - 10} L${w / 2 + 10} ${arrowY + 1} H${w / 2 + 4} V${arrowY + 10} H${w / 2 - 4} V${arrowY + 1} H${w / 2 - 10} Z"
          fill="#FFFFFF" stroke="rgba(15,23,42,0.45)" stroke-width="1.4" stroke-linejoin="round"/>
      </g>`;

  const glow = wanted ? `filter:drop-shadow(0 0 6px rgba(255,255,255,0.7));` : "";

  return `<svg viewBox="0 0 ${vbW} ${vbH}" style="width:100%;height:100%;display:block;${glow}" xmlns="http://www.w3.org/2000/svg">
    <g transform="translate(${vbW / 2},${vbH / 2}) rotate(${rot}) translate(${-w / 2},${-h / 2})">
      <!-- Ruedas -->
      <rect x="${bodyX - 4}" y="${frontWheelY}" width="${wheelW}" height="${wheelH}" rx="3" fill="#0F172A"/>
      <rect x="${bodyX + bodyW - 3}" y="${frontWheelY}" width="${wheelW}" height="${wheelH}" rx="3" fill="#0F172A"/>
      <rect x="${bodyX - 4}" y="${rearWheelY}" width="${wheelW}" height="${wheelH}" rx="3" fill="#0F172A"/>
      <rect x="${bodyX + bodyW - 3}" y="${rearWheelY}" width="${wheelW}" height="${wheelH}" rx="3" fill="#0F172A"/>
      <!-- Carrocería -->
      <rect x="${bodyX}" y="${bodyY}" width="${bodyW}" height="${bodyH}" rx="${isBus ? 11 : 16}" fill="${col}" stroke="rgba(0,0,0,0.28)" stroke-width="2"/>
      <!-- Faros delanteros -->
      <rect x="${bodyX + 8}" y="${bodyY + 1}" width="11" height="4.5" rx="2" fill="${wanted ? "#FEF08A" : "#F8FAFC"}"/>
      <rect x="${bodyX + bodyW - 19}" y="${bodyY + 1}" width="11" height="4.5" rx="2" fill="${wanted ? "#FEF08A" : "#F8FAFC"}"/>
      <!-- Luces traseras -->
      <rect x="${bodyX + 9}" y="${bodyY + bodyH - 5}" width="10" height="4" rx="2" fill="#EF4444"/>
      <rect x="${bodyX + bodyW - 19}" y="${bodyY + bodyH - 5}" width="10" height="4" rx="2" fill="#EF4444"/>
      <!-- Parabrisas delantero -->
      <rect x="${bodyX + 7}" y="${bodyY + 10}" width="${bodyW - 14}" height="${isMini ? 10 : 17}" rx="6" fill="#0F172A" fill-opacity="0.72"/>
      <!-- Luneta trasera -->
      <rect x="${bodyX + 9}" y="${bodyY + bodyH - 15}" width="${bodyW - 18}" height="7" rx="4" fill="#0F172A" fill-opacity="0.58"/>
      <!-- Techo + flecha + asientos -->
      <rect x="${roofX}" y="${roofY}" width="${roofW}" height="${roofH}" rx="8" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.22)" stroke-width="1"/>
      ${arrowSvg}
      ${seats}
    </g>
  </svg>`;
}

function fishTopDownSvg(car, { pax = 0, mini = false, wanted = false } = {}) {
  const fish = FISH_PALETTE[car.color] || FISH_PALETTE.sky;
  const uid = ++svgUid;
  const clipId = `fish-body-${uid}`;
  const isMini = mini || car.len === 1;
  const w = 80;
  const h = isMini ? 82 : 150;
  const rot = mini ? 90 : car.dir === "R" ? 90 : car.dir === "D" ? 180 : car.dir === "L" ? 270 : 0;
  const vbW = !mini && (car.dir === "L" || car.dir === "R") ? h : w;
  const vbH = !mini && (car.dir === "L" || car.dir === "R") ? w : h;

  const headY = 12;
  const tailBaseY = h - 24;
  const midY = (headY + tailBaseY) / 2;
  const bodyRx = 22;
  const bodyRy = (tailBaseY - headY) / 2;

  const seatGap = 10;
  const seatsCenterY = mini ? midY + 2 : midY + (isMini ? 9 : 18);
  const startY = seatsCenterY - ((car.cap - 1) * seatGap) / 2;
  const seats = Array.from({ length: car.cap }, (_, i) => {
    const sy = startY + i * seatGap;
    const filled = i < pax;
    return `<circle cx="${w / 2}" cy="${sy}" r="3.4" fill="${filled ? "#FFFFFF" : "rgba(7,35,56,0.52)"}" stroke="rgba(7,35,56,0.72)" stroke-width="1.2"/>`;
  }).join("");

  const arrowY = isMini ? headY + 18 : headY + 34;
  const arrowSvg = mini
    ? ""
    : `<path d="M${w / 2} ${arrowY - 9} L${w / 2 + 9} ${arrowY + 1} H${w / 2 + 3.5} V${arrowY + 9} H${w / 2 - 3.5} V${arrowY + 1} H${w / 2 - 9} Z"
        fill="#FFFFFF" stroke="rgba(7,35,56,0.72)" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke fill"/>`;

  let bodyMarkings = "";
  let tailAccent = "";
  if (fish.pattern === "clown") {
    const band1Y = headY + bodyRy * 0.78;
    const band2Y = headY + bodyRy * 1.38;
    bodyMarkings = `
      <rect x="${w / 2 - bodyRx - 2}" y="${band1Y - 5}" width="${bodyRx * 2 + 4}" height="10" rx="4" fill="${fish.accent}" stroke="rgba(15,23,42,0.34)" stroke-width="1.2"/>
      ${isMini ? "" : `<rect x="${w / 2 - bodyRx - 2}" y="${band2Y - 4.5}" width="${bodyRx * 2 + 4}" height="9" rx="4" fill="${fish.accent}" stroke="rgba(15,23,42,0.32)" stroke-width="1.2"/>`}
    `;
    tailAccent = `<path d="M${w / 2 - 14} ${h - 9} Q${w / 2} ${h - 15} ${w / 2 + 14} ${h - 9}" fill="none" stroke="${fish.accent}" stroke-width="3.2" stroke-linecap="round"/>`;
  } else if (fish.pattern === "tang") {
    bodyMarkings = `
      <ellipse cx="${w / 2}" cy="${midY + 4}" rx="${bodyRx * 0.56}" ry="${bodyRy * 0.58}" fill="${fish.dorsal}" fill-opacity="0.72"/>
      <path d="M${w / 2 - 14} ${tailBaseY - 12} Q${w / 2} ${tailBaseY - 4} ${w / 2 + 14} ${tailBaseY - 12}" fill="none" stroke="${fish.accent}" stroke-width="4.5" stroke-linecap="round"/>
    `;
  } else if (fish.pattern === "reef") {
    bodyMarkings = `
      <path d="M${w / 2 - 18} ${midY - bodyRy * 0.24} Q${w / 2} ${midY - bodyRy * 0.44} ${w / 2 + 18} ${midY - bodyRy * 0.24}" fill="none" stroke="${fish.accent}" stroke-width="4.2" stroke-linecap="round" stroke-opacity="0.92"/>
      <path d="M${w / 2 - 16} ${midY + bodyRy * 0.22} Q${w / 2} ${midY + bodyRy * 0.04} ${w / 2 + 16} ${midY + bodyRy * 0.22}" fill="none" stroke="${fish.accent}" stroke-width="3.8" stroke-linecap="round" stroke-opacity="0.88"/>
    `;
    tailAccent = `<path d="M${w / 2 - 13} ${h - 10} Q${w / 2} ${h - 15} ${w / 2 + 13} ${h - 10}" fill="none" stroke="${fish.accent}" stroke-width="3" stroke-linecap="round"/>`;
  } else if (fish.pattern === "angel") {
    const s1 = headY + bodyRy * 0.78;
    const s2 = headY + bodyRy * 1.22;
    const s3 = headY + bodyRy * 1.58;
    bodyMarkings = `
      <path d="M${w / 2 - bodyRx} ${s1} Q${w / 2} ${s1 + 7} ${w / 2 + bodyRx} ${s1}" fill="none" stroke="${fish.accent}" stroke-width="5.2" stroke-linecap="round"/>
      <path d="M${w / 2 - bodyRx} ${s2} Q${w / 2} ${s2 + 7} ${w / 2 + bodyRx} ${s2}" fill="none" stroke="${fish.accent}" stroke-width="4.8" stroke-linecap="round"/>
      ${isMini ? "" : `<path d="M${w / 2 - bodyRx} ${s3} Q${w / 2} ${s3 + 6} ${w / 2 + bodyRx} ${s3}" fill="none" stroke="${fish.accent}" stroke-width="4.2" stroke-linecap="round"/>`}
    `;
    tailAccent = `<path d="M${w / 2 - 14} ${h - 9} Q${w / 2} ${h - 15} ${w / 2 + 14} ${h - 9}" fill="none" stroke="${fish.accent}" stroke-width="3.2" stroke-linecap="round"/>`;
  } else {
    bodyMarkings = `
      <path d="M${w / 2 - 17} ${midY - bodyRy * 0.18} Q${w / 2} ${midY - bodyRy * 0.36} ${w / 2 + 17} ${midY - bodyRy * 0.18}" fill="none" stroke="${fish.accent}" stroke-width="4.6" stroke-linecap="round" stroke-opacity="0.88"/>
      <path d="M${w / 2 - 15} ${midY + bodyRy * 0.28} Q${w / 2} ${midY + bodyRy * 0.12} ${w / 2 + 15} ${midY + bodyRy * 0.28}" fill="none" stroke="${fish.shimmer}" stroke-width="3.2" stroke-linecap="round" stroke-opacity="0.82"/>
    `;
    tailAccent = `<path d="M${w / 2 - 13} ${h - 10} Q${w / 2} ${h - 15} ${w / 2 + 13} ${h - 10}" fill="none" stroke="${fish.shimmer}" stroke-width="2.6" stroke-linecap="round"/>`;
  }

  const glow = wanted ? `filter:drop-shadow(0 0 6px rgba(186,230,253,0.9));` : "";

  return `<svg viewBox="0 0 ${vbW} ${vbH}" style="width:100%;height:100%;display:block;${glow}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <clipPath id="${clipId}">
        <ellipse cx="${w / 2}" cy="${midY}" rx="${bodyRx}" ry="${bodyRy}"/>
      </clipPath>
    </defs>
    <g transform="translate(${vbW / 2},${vbH / 2}) rotate(${rot}) translate(${-w / 2},${-h / 2})">
      <!-- Aletas pectorales -->
      <path d="M${w / 2 - 18} ${headY + 22} Q${w / 2 - 35} ${headY + 30} ${w / 2 - 22} ${headY + 46} Z" fill="${fish.fin}" fill-opacity="0.92" stroke="rgba(7,35,56,0.36)" stroke-width="1.4"/>
      <path d="M${w / 2 - 26} ${headY + 30} Q${w / 2 - 32} ${headY + 34} ${w / 2 - 24} ${headY + 41}" fill="none" stroke="${fish.finTip}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M${w / 2 + 18} ${headY + 22} Q${w / 2 + 35} ${headY + 30} ${w / 2 + 22} ${headY + 46} Z" fill="${fish.fin}" fill-opacity="0.92" stroke="rgba(7,35,56,0.36)" stroke-width="1.4"/>
      <path d="M${w / 2 + 26} ${headY + 30} Q${w / 2 + 32} ${headY + 34} ${w / 2 + 24} ${headY + 41}" fill="none" stroke="${fish.finTip}" stroke-width="2.4" stroke-linecap="round"/>
      <!-- Aleta caudal -->
      <path d="M${w / 2} ${tailBaseY - 4} L${w / 2 - 18} ${h - 6} Q${w / 2} ${h - 14} ${w / 2 + 18} ${h - 6} Z" fill="${fish.tail}" stroke="rgba(7,35,56,0.38)" stroke-width="1.6" stroke-linejoin="round"/>
      ${tailAccent}
      <!-- Cuerpo del pez -->
      <ellipse cx="${w / 2}" cy="${midY}" rx="${bodyRx}" ry="${bodyRy}" fill="${fish.body}" stroke="rgba(7,35,56,0.38)" stroke-width="2"/>
      <!-- Franjas y acentos tropicales -->
      <g clip-path="url(#${clipId})">
        ${bodyMarkings}
        <ellipse cx="${w / 2}" cy="${midY - 3}" rx="${bodyRx * 0.5}" ry="${bodyRy * 0.62}" fill="rgba(255,255,255,0.16)"/>
      </g>
      <!-- Contorno limpio sobre franjas -->
      <ellipse cx="${w / 2}" cy="${midY}" rx="${bodyRx}" ry="${bodyRy}" fill="none" stroke="rgba(7,35,56,0.38)" stroke-width="2"/>
      <!-- Ojos -->
      <circle cx="${w / 2 - 10}" cy="${headY + 12}" r="4.2" fill="#F8FAFC" stroke="rgba(7,35,56,0.44)" stroke-width="1"/>
      <circle cx="${w / 2 + 10}" cy="${headY + 12}" r="4.2" fill="#F8FAFC" stroke="rgba(7,35,56,0.44)" stroke-width="1"/>
      <circle cx="${w / 2 - 10}" cy="${headY + 11}" r="2.2" fill="#0F172A"/>
      <circle cx="${w / 2 + 10}" cy="${headY + 11}" r="2.2" fill="#0F172A"/>
      ${arrowSvg}
      ${seats}
    </g>
  </svg>`;
}

function dogTopDownSvg(car, { pax = 0, mini = false, wanted = false } = {}) {
  const coat = DOG_PALETTE[car.color] || DOG_PALETTE.lav;
  const uid = ++svgUid;
  const bodyClipId = `dog-body-${uid}`;
  const headClipId = `dog-head-${uid}`;
  const isMini = mini || car.len === 1;
  const w = 80;
  const h = isMini ? 82 : 150;
  const rot = mini ? 90 : car.dir === "R" ? 90 : car.dir === "D" ? 180 : car.dir === "L" ? 270 : 0;
  const vbW = !mini && (car.dir === "L" || car.dir === "R") ? h : w;
  const vbH = !mini && (car.dir === "L" || car.dir === "R") ? w : h;

  const headCy = 25;
  const bodyTop = 32;
  const bodyH = h - 50;
  const bodyW = 42;
  const bodyX = (w - bodyW) / 2;

  const seatGap = 10;
  const seatsCenterY = mini ? bodyTop + bodyH * 0.52 : bodyTop + bodyH * 0.68;
  const startY = seatsCenterY - ((car.cap - 1) * seatGap) / 2;
  const seatFilledFill = coat.lightCoat ? "#231F20" : "#FFFFFF";
  const seatEmptyFill = coat.lightCoat ? "rgba(35,31,32,0.16)" : "rgba(255,255,255,0.18)";
  const seatStroke = coat.lightCoat ? "rgba(35,31,32,0.78)" : "rgba(255,255,255,0.82)";
  const seats = Array.from({ length: car.cap }, (_, i) => {
    const sy = startY + i * seatGap;
    const filled = i < pax;
    return `<circle cx="${w / 2}" cy="${sy}" r="3.4" fill="${filled ? seatFilledFill : seatEmptyFill}" stroke="${seatStroke}" stroke-width="1.2"/>`;
  }).join("");

  const arrowY = isMini ? bodyTop + 14 : bodyTop + 28;
  const arrowFill = coat.lightCoat ? "#231F20" : "#FFFFFF";
  const arrowStroke = coat.lightCoat ? "rgba(255,255,255,0.9)" : "rgba(20,14,10,0.68)";
  const arrowSvg = mini
    ? ""
    : `<path d="M${w / 2} ${arrowY - 9} L${w / 2 + 9} ${arrowY + 1} H${w / 2 + 3.5} V${arrowY + 9} H${w / 2 - 3.5} V${arrowY + 1} H${w / 2 - 9} Z"
        fill="${arrowFill}" stroke="${arrowStroke}" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke fill"/>`;

  const bodySpots = coat.spotted
    ? `<g clip-path="url(#${bodyClipId})">
        <ellipse cx="${bodyX + 10}" cy="${bodyTop + bodyH * 0.26}" rx="8.5" ry="6.2" transform="rotate(-18 ${bodyX + 10} ${bodyTop + bodyH * 0.26})" fill="${coat.spot}"/>
        <ellipse cx="${bodyX + bodyW - 8}" cy="${bodyTop + bodyH * 0.5}" rx="9.2" ry="6.8" transform="rotate(22 ${bodyX + bodyW - 8} ${bodyTop + bodyH * 0.5})" fill="${coat.spot}"/>
        <circle cx="${bodyX + 12}" cy="${bodyTop + bodyH * 0.8}" r="6.4" fill="${coat.spot}"/>
        ${isMini ? "" : `<ellipse cx="${bodyX + bodyW - 13}" cy="${bodyTop + bodyH * 0.84}" rx="6.2" ry="5" transform="rotate(-14 ${bodyX + bodyW - 13} ${bodyTop + bodyH * 0.84})" fill="${coat.spot}"/>`}
        <circle cx="${bodyX + bodyW - 10}" cy="${bodyTop + bodyH * 0.22}" r="4.2" fill="${coat.spot}"/>
      </g>`
    : "";

  const headSpots = coat.spotted
    ? `<g clip-path="url(#${headClipId})">
        <ellipse cx="${w / 2 - 11}" cy="${headCy + 4}" rx="7.2" ry="6.2" transform="rotate(-15 ${w / 2 - 11} ${headCy + 4})" fill="${coat.spot}"/>
        <circle cx="${w / 2 + 10}" cy="${headCy - 3}" r="5.2" fill="${coat.spot}"/>
      </g>`
    : "";

  const rightEarFill = coat.spotted ? coat.earAlt : coat.ear;
  const rightEarSpot = coat.spotted
    ? `<circle cx="${w / 2 + 21}" cy="${headCy + 8}" r="4.4" fill="${coat.spot}"/>`
    : "";

  const eyesSvg = coat.eyeRing
    ? `<circle cx="${w / 2 - 7}" cy="${headCy - 5}" r="3.1" fill="${coat.eyeRing}"/>
       <circle cx="${w / 2 + 7}" cy="${headCy - 5}" r="3.1" fill="${coat.eyeRing}"/>
       <circle cx="${w / 2 - 7}" cy="${headCy - 5.4}" r="1.9" fill="${coat.eyeFill}"/>
       <circle cx="${w / 2 + 7}" cy="${headCy - 5.4}" r="1.9" fill="${coat.eyeFill}"/>`
    : `<circle cx="${w / 2 - 7}" cy="${headCy - 5}" r="2.5" fill="${coat.eyeFill}"/>
       <circle cx="${w / 2 + 7}" cy="${headCy - 5}" r="2.5" fill="${coat.eyeFill}"/>
       <circle cx="${w / 2 - 7.7}" cy="${headCy - 5.8}" r="0.75" fill="#FFFFFF"/>
       <circle cx="${w / 2 + 6.3}" cy="${headCy - 5.8}" r="0.75" fill="#FFFFFF"/>`;

  const glow = wanted ? `filter:drop-shadow(0 0 6px rgba(254,243,199,0.9));` : "";

  return `<svg viewBox="0 0 ${vbW} ${vbH}" style="width:100%;height:100%;display:block;${glow}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <clipPath id="${bodyClipId}">
        <rect x="${bodyX}" y="${bodyTop}" width="${bodyW}" height="${bodyH}" rx="20"/>
      </clipPath>
      <clipPath id="${headClipId}">
        <circle cx="${w / 2}" cy="${headCy}" r="18"/>
      </clipPath>
    </defs>
    <g transform="translate(${vbW / 2},${vbH / 2}) rotate(${rot}) translate(${-w / 2},${-h / 2})">
      <!-- Patitas -->
      <ellipse cx="${bodyX - 2}" cy="${bodyTop + 14}" rx="6" ry="8" fill="${coat.fur}" stroke="${coat.stroke}" stroke-width="1.5"/>
      <ellipse cx="${bodyX + bodyW + 2}" cy="${bodyTop + 14}" rx="6" ry="8" fill="${coat.fur}" stroke="${coat.stroke}" stroke-width="1.5"/>
      <ellipse cx="${bodyX - 2}" cy="${bodyTop + bodyH - 12}" rx="6" ry="8" fill="${coat.fur}" stroke="${coat.stroke}" stroke-width="1.5"/>
      <ellipse cx="${bodyX + bodyW + 2}" cy="${bodyTop + bodyH - 12}" rx="6" ry="8" fill="${coat.fur}" stroke="${coat.stroke}" stroke-width="1.5"/>
      <!-- Colita con contorno suave -->
      <path d="M${w / 2} ${bodyTop + bodyH - 2} Q${w / 2 + 12} ${h - 6} ${w / 2 + 8} ${h - 14}" fill="none" stroke="${coat.stroke}" stroke-width="8" stroke-linecap="round"/>
      <path d="M${w / 2} ${bodyTop + bodyH - 2} Q${w / 2 + 12} ${h - 6} ${w / 2 + 8} ${h - 14}" fill="none" stroke="${coat.fur}" stroke-width="5.2" stroke-linecap="round"/>
      <!-- Cuerpo -->
      <rect x="${bodyX}" y="${bodyTop}" width="${bodyW}" height="${bodyH}" rx="20" fill="${coat.fur}" stroke="${coat.stroke}" stroke-width="2"/>
      ${bodySpots}
      <!-- Contorno cuerpo limpio -->
      <rect x="${bodyX}" y="${bodyTop}" width="${bodyW}" height="${bodyH}" rx="20" fill="none" stroke="${coat.stroke}" stroke-width="2"/>
      <!-- Collar -->
      <rect x="${bodyX + 3}" y="${bodyTop + 4}" width="${bodyW - 6}" height="6" rx="3" fill="${coat.collar}" stroke="${coat.stroke}" stroke-width="1"/>
      <!-- Orejas caídas -->
      <ellipse cx="${w / 2 - 20}" cy="${headCy + 4}" rx="7.5" ry="13" transform="rotate(14 ${w / 2 - 20} ${headCy + 4})" fill="${coat.ear}" stroke="${coat.stroke}" stroke-width="1.6"/>
      <ellipse cx="${w / 2 + 20}" cy="${headCy + 4}" rx="7.5" ry="13" transform="rotate(-14 ${w / 2 + 20} ${headCy + 4})" fill="${rightEarFill}" stroke="${coat.stroke}" stroke-width="1.6"/>
      ${rightEarSpot}
      <!-- Cabeza y hocico -->
      <circle cx="${w / 2}" cy="${headCy}" r="18" fill="${coat.fur}" stroke="${coat.stroke}" stroke-width="2"/>
      ${headSpots}
      <circle cx="${w / 2}" cy="${headCy}" r="18" fill="none" stroke="${coat.stroke}" stroke-width="2"/>
      <ellipse cx="${w / 2}" cy="${headCy - 11.5}" rx="9.8" ry="7.2" fill="${coat.snout}" stroke="${coat.stroke}" stroke-width="0.9"/>
      <ellipse cx="${w / 2}" cy="${headCy - 15.8}" rx="4.8" ry="3.4" fill="${coat.nose}"/>
      <ellipse cx="${w / 2 - 1.2}" cy="${headCy - 16.6}" rx="1.4" ry="0.7" fill="rgba(255,255,255,0.35)"/>
      ${eyesSvg}
      ${arrowSvg}
      ${seats}
    </g>
  </svg>`;
}

function applyPaxStyle(el, col, skin, isFirst) {
  el.dataset.color = col;
  el.dataset.skin = skin;
  if (skin === "dogs") {
    const coat = DOG_PALETTE[col] || DOG_PALETTE.lav;
    el.style.background = coat.paxBg;
    el.style.border = `1.5px solid ${coat.paxBorder}`;
    el.style.color = coat.paxColor;
    if (isFirst && coat.spotted) {
      el.style.textShadow = "0 0 3px #FFFFFF, 0 0 4px #FFFFFF";
    }
    return;
  }
  if (skin === "fish") {
    const fish = FISH_PALETTE[col] || FISH_PALETTE.sky;
    el.style.background = fish.paxBg;
    el.style.border = `1.5px solid ${fish.paxBorder}`;
    el.style.color = fish.paxColor;
    if (isFirst) {
      el.style.textShadow = "0 1px 2px rgba(7,35,56,0.72)";
    }
    return;
  }
  el.style.background = PALETTE[col]?.bg || "#4D9BE6";
}

export function isBusJamSolvable(lvl, maxStates = 4200) {
  const visited = new Set();
  const q = [{ cars: lvl.cars.map((c) => ({ ...c, pax: 0 })), bays: [], qi: 0 }];
  while (q.length) {
    const cur = q.shift();
    if (cur.cars.length === 0 && cur.bays.length === 0 && cur.qi === lvl.passengers.length) return true;
    const key = `${cur.cars.map((c) => c.id).join("")}|${cur.bays.map((b) => b.id + b.pax).join(",")}|${cur.qi}`;
    if (visited.has(key)) continue;
    visited.add(key);
    if (visited.size > maxStates) return false;
    if (cur.bays.length >= 5) continue;

    const frontCol = lvl.passengers[cur.qi];
    const freeCars = cur.cars.filter((c) => isCarFree(c, cur.cars, lvl.rows, lvl.cols));
    freeCars.sort((a, b) => (b.color === frontCol ? 1 : 0) - (a.color === frontCol ? 1 : 0));

    for (const car of freeCars) {
      const nCars = cur.cars.filter((x) => x.id !== car.id);
      const nBays = cur.bays.map((b) => ({ ...b })).concat([{ ...car, pax: 0 }]);
      let nQi = cur.qi;
      let moved = true;
      while (moved && nQi < lvl.passengers.length) {
        moved = false;
        const pCol = lvl.passengers[nQi];
        const m = nBays.find((b) => b.color === pCol && b.pax < b.cap);
        if (m) {
          m.pax++;
          nQi++;
          moved = true;
          if (m.pax >= m.cap) {
            const idx = nBays.indexOf(m);
            nBays.splice(idx, 1);
          }
        }
      }
      if (nCars.length === 0 && nBays.length === 0 && nQi === lvl.passengers.length) return true;
      q.push({ cars: nCars, bays: nBays, qi: nQi });
    }
  }
  return false;
}

export function getLevel(idx) {
  if (idx < LEVELS.length) return LEVELS[idx];
  const rows = idx < 18 ? 5 : idx < 45 ? 5 : 6;
  const cols = idx < 18 ? 5 : idx < 45 ? 6 : 6;
  const targetCars = idx < 18 ? 8 : idx < 45 ? 10 : 12;

  for (let attempt = 0; attempt < 30; attempt++) {
    const rng = mulberry32(hashSeed("busjam", idx, attempt));
    const palette = shuffleWithRng(COLOR_KEYS, rng).slice(0, idx < 22 ? 4 : 5);
    const cars = [];
    const occ = new Set();
    const rayTargets = new Set();

    const allDirs = ["U", "D", "L", "R"];
    const slots = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        for (const dir of allDirs) {
          for (const len of [2, 1]) {
            slots.push({ r, c, dir, len });
          }
        }
      }
    }

    for (let ci = 0; ci < targetCars; ci++) {
      const candidates = shuffleWithRng(slots, rng);
      let best = null;
      let checked = 0;
      for (const cand of candidates) {
        const vert = cand.dir === "U" || cand.dir === "D";
        if (vert && cand.r + cand.len > rows) continue;
        if (!vert && cand.c + cand.len > cols) continue;
        const cells = carCells(cand);
        if (cells.some(([rr, cc]) => occ.has(`${rr},${cc}`))) continue;
        const ray = exitRayCells(cand, rows, cols);
        // Al colocar en orden inverso de salida, ningún rayo puede chocar con autos ya puestos
        if (ray.some(([rr, cc]) => occ.has(`${rr},${cc}`))) continue;

        const blocksEarlier = cells.some(([rr, cc]) => rayTargets.has(`${rr},${cc}`)) ? 2 : 0;
        const score = blocksEarlier + (cand.len === 2 ? 1 : 0);
        if (!best || score > best.score) best = { cand, cells, ray, score };
        if (score >= 3 || ++checked >= 60) break;
      }
      if (!best) break;
      const color = palette[Math.floor(rng() * palette.length)];
      const cap =
        best.cand.len === 2 && idx >= 12 && rng() < 0.25 ? 4 :
        best.cand.len === 2 && rng() < 0.55 ? 3 : 2;
      const car = {
        id: String.fromCharCode(97 + ci),
        ...best.cand,
        color,
        cap,
      };
      cars.push(car);
      best.cells.forEach(([rr, cc]) => occ.add(`${rr},${cc}`));
      best.ray.forEach(([rr, cc]) => rayTargets.add(`${rr},${cc}`));
    }

    if (cars.length < 6) continue;

    // Generar cola de pasajeros siguiendo exactamente las reglas de abordaje en ≤ 4 dársenas
    const rem = cars.map((c) => ({ ...c }));
    const baysSim = [];
    const passengers = [];
    while (rem.length > 0 || baysSim.length > 0) {
      const free = rem.filter((c) => isCarFree(c, rem, rows, cols));
      if (free.length > 0 && (baysSim.length === 0 || (baysSim.length < 4 && rng() < 0.62))) {
        const pick = free[Math.floor(rng() * free.length)];
        rem.splice(rem.indexOf(pick), 1);
        baysSim.push({ ...pick, pax: 0 });
        continue;
      }
      if (!baysSim.length) break;
      const bayPick = baysSim[Math.floor(rng() * baysSim.length)];
      const runLen = 1 + Math.floor(rng() * (bayPick.cap - bayPick.pax));
      for (let k = 0; k < runLen; k++) {
        passengers.push(bayPick.color);
        const match = baysSim.find((b) => b.color === bayPick.color && b.pax < b.cap);
        if (match) {
          match.pax++;
          if (match.pax >= match.cap) {
            baysSim.splice(baysSim.indexOf(match), 1);
          }
        }
      }
    }

    const lvl = {
      name: STATION_NAMES[idx % STATION_NAMES.length],
      rows,
      cols,
      cars,
      passengers,
    };
    if (isBusJamSolvable(lvl)) return lvl;
  }

  return LEVELS[idx % LEVELS.length];
}

export function mountBusJam(ctx) {
  let lvlIdx = Math.max(0, ctx.initialLevel || 0);
  let activeLvl = null;
  let cars = [];
  let bays = [];
  let queue = [];
  let vipUsed = false;
  let justOpenedVip = false;
  let lastParkedCarId = null;
  let animating = false;
  let history = [];

  function maxBays() {
    return vipUsed ? 6 : 5;
  }

  function initLevel(idx) {
    lvlIdx = Math.max(0, idx);
    activeLvl = getLevel(lvlIdx);
    cars = activeLvl.cars.map((c) => ({ ...c, pax: 0 }));
    bays = [];
    queue = [...activeLvl.passengers];
    vipUsed = false;
    justOpenedVip = false;
    lastParkedCarId = null;
    history = [];
    ctx.setMeta(`Nivel ${lvlIdx + 1}: ${activeLvl.name}`);
    render();
  }

  function boardPassengers() {
    let boarded = true;
    while (boarded && queue.length > 0) {
      boarded = false;
      const frontColor = queue[0];
      const match = bays.find((b) => b.color === frontColor && b.pax < b.cap);
      if (match) {
        queue.shift();
        match.pax++;
        boarded = true;
        if (match.pax >= match.cap) {
          bays = bays.filter((b) => b.id !== match.id);
          sfx.clear(2);
        }
      }
    }
  }

  function clickCar(carId, btnEl) {
    if (animating) return;
    const lvl = activeLvl;
    const car = cars.find((c) => c.id === carId);
    if (!car) return;
    if (!isCarFree(car, cars, lvl.rows, lvl.cols)) {
      sfx.error();
      if (btnEl) {
        btnEl.classList.remove("shake");
        void btnEl.offsetWidth;
        btnEl.classList.add("shake");
      }
      showToast("Ese vehículo está bloqueado adelante");
      return;
    }
    if (bays.length >= maxBays()) {
      sfx.error();
      showToast("Dársenas llenas — usá la Bahía VIP o ↩ Deshacer");
      return;
    }

    const commitMove = () => {
      animating = false;
      history.push(JSON.parse(JSON.stringify({ cars, bays, queue, vipUsed })));
      cars = cars.filter((c) => c.id !== carId);
      bays.push({ ...car, pax: 0 });
      lastParkedCarId = carId;
      boardPassengers();
      render();

      if (cars.length === 0 && bays.length === 0 && queue.length === 0) {
        markLevelDone("busjam", lvlIdx, ctx.isDaily);
        const skin = getEquipped("busjamSkin") || "classic";
        const winEmoji = skin === "fish" ? "🐠" : skin === "dogs" ? "🐶" : "🚌";
        const winMsg =
          skin === "fish"
            ? `${lvl.name}: todo el cardumen nadó en orden.`
            : skin === "dogs"
              ? `${lvl.name}: todos los perritos salieron de paseo.`
              : `${lvl.name}: todos los pasajeros subieron en orden.`;
        showVictory({
          emoji: winEmoji,
          title: `¡Nivel ${lvlIdx + 1} despejado!`,
          msg: winMsg,
          nextLabel: "Siguiente estación →",
          onNext: () => initLevel(lvlIdx + 1),
          onHub: ctx.onExit,
        });
      } else if (bays.length >= maxBays() && queue.length > 0 && !bays.some((b) => b.color === queue[0])) {
        sfx.error();
        showToast(vipUsed ? "Sin dársenas libres — probá Deshacer" : "Sin espacio — podés abrir la Bahía VIP o Deshacer");
      }
    };

    sfx.place();
    if (btnEl) {
      animating = true;
      const dx = car.dir === "L" ? -90 : car.dir === "R" ? 90 : 0;
      const dy = car.dir === "U" ? -90 : car.dir === "D" ? 90 : 0;
      btnEl.style.transition = "transform 0.15s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.15s ease-out";
      btnEl.style.transform = `translate(${dx}px, ${dy}px)`;
      btnEl.style.opacity = "0";
      setTimeout(commitMove, 150);
    } else {
      commitMove();
    }
  }

  function activateVipBay() {
    if (vipUsed) return;
    const usedToken = consumeHintToken();
    if (!usedToken && !spendRupees(100)) {
      sfx.error();
      showToast("Necesitás 1 pista o 100 rupias para abrir la Bahía VIP");
      return;
    }
    vipUsed = true;
    justOpenedVip = true;
    sfx.clear(2);
    showToast(usedToken ? `✦ Bahía VIP abierta (quedan ${getHintTokens()} pistas)` : "✦ Bahía VIP abierta (-100 rupias)");
    render();
  }

  function render() {
    const lvl = activeLvl;
    const body = ctx.body;
    body.innerHTML = "";
    const skin = getEquipped("busjamSkin") || "classic";

    renderLevelStrip(body, "busjam", Infinity, lvlIdx, initLevel);

    const note = document.createElement("div");
    note.className = "game-note";
    const unitLabel = skin === "fish" ? "un pez" : skin === "dogs" ? "un perrito" : "un vehículo";
    note.textContent = `Esperando: ${queue.length} · Tocá ${unitLabel} con salida libre`;
    body.appendChild(note);

    const qEl = document.createElement("div");
    qEl.className = `bj-queue skin-${skin}`;
    qEl.dataset.skin = skin;
    const frontLabel = document.createElement("span");
    frontLabel.style.cssText = "font-size:0.75rem;font-weight:800;white-space:nowrap;flex-shrink:0;";
    frontLabel.textContent = "Fila →";
    qEl.appendChild(frontLabel);
    queue.slice(0, 12).forEach((col, i) => {
      const p = document.createElement("div");
      p.className = "bj-pax";
      applyPaxStyle(p, col, skin, i === 0);
      p.textContent = i === 0 ? "★" : "";
      qEl.appendChild(p);
    });
    if (queue.length > 12) {
      const more = document.createElement("span");
      more.style.fontSize = "0.75rem";
      more.style.fontWeight = "700";
      more.textContent = `+${queue.length - 12}`;
      qEl.appendChild(more);
    }
    body.appendChild(qEl);

    const baysCount = maxBays();
    const baysEl = document.createElement("div");
    baysEl.className = `bj-bays skin-${skin}`;
    baysEl.dataset.skin = skin;
    baysEl.style.gridTemplateColumns = `repeat(${baysCount}, minmax(0, 1fr))`;
    for (let i = 0; i < baysCount; i++) {
      const slot = document.createElement("div");
      slot.className = `bj-bay ${i === 5 ? "vip" : ""}`;
      const b = bays[i];
      if (b) {
        slot.classList.add("occupied");
        if (lastParkedCarId && b.id === lastParkedCarId) {
          slot.classList.add("just-parked");
        }
        slot.dataset.color = b.color;
        slot.innerHTML = `<div class="bj-bay-car">${carTopDownSvg(b, { pax: b.pax, mini: true, skin })}</div><span class="bj-seats">${seatDots(b.pax, b.cap)}</span>`;
      } else {
        if (i === 5 && justOpenedVip) {
          slot.classList.add("just-parked");
        }
        slot.textContent = i === 5 ? "VIP" : "Libre";
      }
      baysEl.appendChild(slot);
    }
    lastParkedCarId = null;
    justOpenedVip = false;
    body.appendChild(baysEl);

    const gridEl = document.createElement("div");
    gridEl.className = `bj-grid skin-${skin}`;
    gridEl.dataset.skin = skin;
    gridEl.style.gridTemplateColumns = `repeat(${lvl.cols}, minmax(0, 1fr))`;
    gridEl.style.gridTemplateRows = `repeat(${lvl.rows}, minmax(0, 1fr))`;

    for (let r = 0; r < lvl.rows; r++) {
      for (let c = 0; c < lvl.cols; c++) {
        const bg = document.createElement("div");
        bg.className = "bj-cell";
        bg.style.gridRow = String(r + 1);
        bg.style.gridColumn = String(c + 1);
        gridEl.appendChild(bg);
      }
    }

    const frontColor = queue[0];
    cars.forEach((car) => {
      const free = isCarFree(car, cars, lvl.rows, lvl.cols);
      const vert = car.dir === "U" || car.dir === "D";
      const nextWanted = free && frontColor && car.color === frontColor;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `bj-car ${free ? "" : "blocked"} ${nextWanted ? "wanted" : ""}`;
      btn.dataset.color = car.color;
      btn.dataset.skin = skin;
      btn.style.gridRow = vert ? `${car.r + 1} / span ${car.len}` : String(car.r + 1);
      btn.style.gridColumn = vert ? String(car.c + 1) : `${car.c + 1} / span ${car.len}`;
      btn.style.zIndex = "2";
      btn.innerHTML = carTopDownSvg(car, { wanted: nextWanted, skin });
      btn.addEventListener("click", () => clickCar(car.id, btn));
      gridEl.appendChild(btn);
    });

    body.appendChild(gridEl);

    const foot = document.createElement("div");
    foot.style.cssText = "display:flex;justify-content:center;";
    const vipBtn = document.createElement("button");
    vipBtn.type = "button";
    vipBtn.className = "chip";
    vipBtn.disabled = vipUsed;
    vipBtn.innerHTML = vipUsed ? "Bahía VIP activa ✓" : `+ Bahía VIP (1 ✦ o 100 ${RUPEE_SVG})`;
    vipBtn.addEventListener("click", activateVipBay);
    foot.appendChild(vipBtn);
    body.appendChild(foot);
  }

  ctx.setTools([
    {
      label: "↩",
      title: "Deshacer",
      onClick: () => {
        if (!history.length) return showToast("Nada para deshacer");
        const prev = history.pop();
        cars = prev.cars;
        bays = prev.bays;
        queue = prev.queue;
        vipUsed = vipUsed || Boolean(prev.vipUsed);
        lastParkedCarId = null;
        justOpenedVip = false;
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
