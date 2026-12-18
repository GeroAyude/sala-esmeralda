import { sfx } from "../core/audio.js";
import { hashSeed, mulberry32, shuffleWithRng } from "../core/rng.js";
import { getEquipped, markLevelDone } from "../core/storage.js";
import { renderLevelStrip, showToast, showVictory } from "../core/hub.js";

const PALETTE = {
  coral: { bg: "#E66E5A", name: "Coral" },
  sky: { bg: "#4D9BE6", name: "Celeste" },
  mint: { bg: "#42B883", name: "Menta" },
  gold: { bg: "#EEAB3F", name: "Dorado" },
  lav: { bg: "#8E7CC3", name: "Lila" },
};
const COLOR_KEYS = Object.keys(PALETTE);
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
  const col = PALETTE[car.color]?.bg || "#4D9BE6";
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
    return `<circle cx="${w / 2}" cy="${sy}" r="3.4" fill="${filled ? "#FFFFFF" : "rgba(7,35,56,0.45)"}" stroke="rgba(255,255,255,0.75)" stroke-width="1"/>`;
  }).join("");

  const arrowY = isMini ? headY + 18 : headY + 34;
  const arrowSvg = mini
    ? ""
    : `<path d="M${w / 2} ${arrowY - 9} L${w / 2 + 9} ${arrowY + 1} H${w / 2 + 3.5} V${arrowY + 9} H${w / 2 - 3.5} V${arrowY + 1} H${w / 2 - 9} Z"
        fill="#FFFFFF" stroke="rgba(7,35,56,0.5)" stroke-width="1.3" stroke-linejoin="round"/>`;

  const glow = wanted ? `filter:drop-shadow(0 0 6px rgba(186,230,253,0.9));` : "";

  return `<svg viewBox="0 0 ${vbW} ${vbH}" style="width:100%;height:100%;display:block;${glow}" xmlns="http://www.w3.org/2000/svg">
    <g transform="translate(${vbW / 2},${vbH / 2}) rotate(${rot}) translate(${-w / 2},${-h / 2})">
      <!-- Aletas pectorales -->
      <path d="M${w / 2 - 18} ${headY + 22} Q${w / 2 - 35} ${headY + 30} ${w / 2 - 22} ${headY + 46} Z" fill="${col}" fill-opacity="0.82" stroke="rgba(7,35,56,0.32)" stroke-width="1.4"/>
      <path d="M${w / 2 + 18} ${headY + 22} Q${w / 2 + 35} ${headY + 30} ${w / 2 + 22} ${headY + 46} Z" fill="${col}" fill-opacity="0.82" stroke="rgba(7,35,56,0.32)" stroke-width="1.4"/>
      <!-- Aleta caudal -->
      <path d="M${w / 2} ${tailBaseY - 4} L${w / 2 - 18} ${h - 6} Q${w / 2} ${h - 14} ${w / 2 + 18} ${h - 6} Z" fill="${col}" stroke="rgba(7,35,56,0.35)" stroke-width="1.6" stroke-linejoin="round"/>
      <!-- Cuerpo del pez -->
      <ellipse cx="${w / 2}" cy="${midY}" rx="${bodyRx}" ry="${bodyRy}" fill="${col}" stroke="rgba(7,35,56,0.35)" stroke-width="2"/>
      <!-- Brillo dorsal y escamas sutiles -->
      <ellipse cx="${w / 2}" cy="${midY - 3}" rx="${bodyRx * 0.56}" ry="${bodyRy * 0.68}" fill="rgba(255,255,255,0.18)"/>
      <!-- Ojos -->
      <circle cx="${w / 2 - 10}" cy="${headY + 12}" r="4.2" fill="#F8FAFC" stroke="rgba(7,35,56,0.4)" stroke-width="1"/>
      <circle cx="${w / 2 + 10}" cy="${headY + 12}" r="4.2" fill="#F8FAFC" stroke="rgba(7,35,56,0.4)" stroke-width="1"/>
      <circle cx="${w / 2 - 10}" cy="${headY + 11}" r="2.2" fill="#0F172A"/>
      <circle cx="${w / 2 + 10}" cy="${headY + 11}" r="2.2" fill="#0F172A"/>
      ${arrowSvg}
      ${seats}
    </g>
  </svg>`;
}

function dogTopDownSvg(car, { pax = 0, mini = false, wanted = false } = {}) {
  const col = PALETTE[car.color]?.bg || "#4D9BE6";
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
  const seats = Array.from({ length: car.cap }, (_, i) => {
    const sy = startY + i * seatGap;
    const filled = i < pax;
    return `<circle cx="${w / 2}" cy="${sy}" r="3.4" fill="${filled ? "#FFFFFF" : "rgba(35,20,10,0.45)"}" stroke="rgba(255,255,255,0.75)" stroke-width="1"/>`;
  }).join("");

  const arrowY = isMini ? bodyTop + 14 : bodyTop + 28;
  const arrowSvg = mini
    ? ""
    : `<path d="M${w / 2} ${arrowY - 9} L${w / 2 + 9} ${arrowY + 1} H${w / 2 + 3.5} V${arrowY + 9} H${w / 2 - 3.5} V${arrowY + 1} H${w / 2 - 9} Z"
        fill="#FFFFFF" stroke="rgba(35,20,10,0.48)" stroke-width="1.3" stroke-linejoin="round"/>`;

  const glow = wanted ? `filter:drop-shadow(0 0 6px rgba(254,243,199,0.9));` : "";

  return `<svg viewBox="0 0 ${vbW} ${vbH}" style="width:100%;height:100%;display:block;${glow}" xmlns="http://www.w3.org/2000/svg">
    <g transform="translate(${vbW / 2},${vbH / 2}) rotate(${rot}) translate(${-w / 2},${-h / 2})">
      <!-- Patitas -->
      <ellipse cx="${bodyX - 2}" cy="${bodyTop + 14}" rx="6" ry="8" fill="${col}" stroke="rgba(35,20,10,0.32)" stroke-width="1.4"/>
      <ellipse cx="${bodyX + bodyW + 2}" cy="${bodyTop + 14}" rx="6" ry="8" fill="${col}" stroke="rgba(35,20,10,0.32)" stroke-width="1.4"/>
      <ellipse cx="${bodyX - 2}" cy="${bodyTop + bodyH - 12}" rx="6" ry="8" fill="${col}" stroke="rgba(35,20,10,0.32)" stroke-width="1.4"/>
      <ellipse cx="${bodyX + bodyW + 2}" cy="${bodyTop + bodyH - 12}" rx="6" ry="8" fill="${col}" stroke="rgba(35,20,10,0.32)" stroke-width="1.4"/>
      <!-- Colita -->
      <path d="M${w / 2} ${bodyTop + bodyH - 2} Q${w / 2 + 12} ${h - 6} ${w / 2 + 8} ${h - 14}" fill="none" stroke="${col}" stroke-width="6" stroke-linecap="round"/>
      <!-- Cuerpo -->
      <rect x="${bodyX}" y="${bodyTop}" width="${bodyW}" height="${bodyH}" rx="20" fill="${col}" stroke="rgba(35,20,10,0.34)" stroke-width="2"/>
      <!-- Collar -->
      <rect x="${bodyX + 3}" y="${bodyTop + 4}" width="${bodyW - 6}" height="6" rx="3" fill="#FFFBEB" stroke="rgba(35,20,10,0.28)" stroke-width="1"/>
      <!-- Orejas caídas -->
      <ellipse cx="${w / 2 - 20}" cy="${headCy + 4}" rx="7.5" ry="13" transform="rotate(14 ${w / 2 - 20} ${headCy + 4})" fill="${col}" stroke="rgba(35,20,10,0.4)" stroke-width="1.6"/>
      <ellipse cx="${w / 2 + 20}" cy="${headCy + 4}" rx="7.5" ry="13" transform="rotate(-14 ${w / 2 + 20} ${headCy + 4})" fill="${col}" stroke="rgba(35,20,10,0.4)" stroke-width="1.6"/>
      <!-- Cabeza y hocico -->
      <circle cx="${w / 2}" cy="${headCy}" r="18" fill="${col}" stroke="rgba(35,20,10,0.36)" stroke-width="2"/>
      <ellipse cx="${w / 2}" cy="${headCy - 12}" rx="9.5" ry="7" fill="rgba(255,255,255,0.26)"/>
      <ellipse cx="${w / 2}" cy="${headCy - 16}" rx="4.8" ry="3.4" fill="#1F2937"/>
      <circle cx="${w / 2 - 7}" cy="${headCy - 5}" r="2.3" fill="#1F2937"/>
      <circle cx="${w / 2 + 7}" cy="${headCy - 5}" r="2.3" fill="#1F2937"/>
      ${arrowSvg}
      ${seats}
    </g>
  </svg>`;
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
      btnEl.style.transition = "transform 0.14s ease-in, opacity 0.14s ease-in";
      btnEl.style.transform = `translate(${dx}px, ${dy}px)`;
      btnEl.style.opacity = "0";
      setTimeout(commitMove, 145);
    } else {
      commitMove();
    }
  }

  function activateVipBay() {
    if (vipUsed) return;
    history.push(JSON.parse(JSON.stringify({ cars, bays, queue, vipUsed })));
    vipUsed = true;
    sfx.clear(1);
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
    qEl.className = "bj-queue";
    const frontLabel = document.createElement("span");
    frontLabel.style.cssText = "font-size:0.75rem;font-weight:800;white-space:nowrap;flex-shrink:0;";
    frontLabel.textContent = "Fila →";
    qEl.appendChild(frontLabel);
    queue.slice(0, 12).forEach((col, i) => {
      const p = document.createElement("div");
      p.className = "bj-pax";
      p.style.background = PALETTE[col].bg;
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
    baysEl.className = "bj-bays";
    baysEl.style.gridTemplateColumns = `repeat(${baysCount}, minmax(0, 1fr))`;
    for (let i = 0; i < baysCount; i++) {
      const slot = document.createElement("div");
      slot.className = `bj-bay ${i === 5 ? "vip" : ""}`;
      const b = bays[i];
      if (b) {
        slot.classList.add("occupied");
        slot.innerHTML = `<div class="bj-bay-car">${carTopDownSvg(b, { pax: b.pax, mini: true, skin })}</div><span class="bj-seats">${seatDots(b.pax, b.cap)}</span>`;
      } else {
        slot.textContent = i === 5 ? "VIP" : "Libre";
      }
      baysEl.appendChild(slot);
    }
    body.appendChild(baysEl);

    const gridEl = document.createElement("div");
    gridEl.className = `bj-grid skin-${skin}`;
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
    vipBtn.textContent = vipUsed ? "Bahía VIP abierta" : "+ Bahía VIP libre";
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
        vipUsed = Boolean(prev.vipUsed);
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
