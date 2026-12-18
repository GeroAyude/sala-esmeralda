import { hashSeed, mulberry32 } from "../core/rng.js";

// Figuras pixel-art curadas (5x5 y 10x10)
const CURATED_5 = [
  {
    name: "Corazón",
    color: "#E05263",
    rows: [
      ".#.#.",
      "#####",
      "#####",
      ".###.",
      "..#..",
    ],
  },
  {
    name: "Rupia",
    color: "#1E7A56",
    rows: [
      "..#..",
      ".###.",
      "#####",
      ".###.",
      "..#..",
    ],
  },
  {
    name: "Copa",
    color: "#C89333",
    rows: [
      "#####",
      ".###.",
      "..#..",
      "..#..",
      ".###.",
    ],
  },
  {
    name: "Casa",
    color: "#D97757",
    rows: [
      "..#..",
      ".###.",
      "#####",
      "##.##",
      "##.##",
    ],
  },
  {
    name: "Flecha",
    color: "#2D7FA8",
    rows: [
      "..#..",
      ".###.",
      "#####",
      "..#..",
      "..#..",
    ],
  },
  {
    name: "Reloj de Arena",
    color: "#8E7CC3",
    rows: [
      "#####",
      ".###.",
      "..#..",
      ".###.",
      "#####",
    ],
  },
  {
    name: "Gato",
    color: "#4B5563",
    rows: [
      "#...#",
      "#####",
      "#.#.#",
      "#####",
      ".###.",
    ],
  },
  {
    name: "Ancla",
    color: "#2B5876",
    rows: [
      "..#..",
      ".###.",
      "..#..",
      "#.#.#",
      ".###.",
    ],
  },
  {
    name: "Corona",
    color: "#D49B2A",
    rows: [
      "#.#.#",
      "#####",
      "#####",
      "#####",
      ".....",
    ],
  },
  {
    name: "Nota Musical",
    color: "#7C52A5",
    rows: [
      "..###",
      "..#..",
      "..#..",
      "###..",
      "###..",
    ],
  },
];

const CURATED_10 = [
  {
    name: "Escudo Hyliano",
    color: "#2D7FA8",
    rows: [
      ".########.",
      "##########",
      "##..##..##",
      "##.####.##",
      "##########",
      ".########.",
      ".###..###.",
      "..######..",
      "...####...",
      "....##....",
    ],
  },
  {
    name: "Pino",
    color: "#1E7A56",
    rows: [
      "....##....",
      "...####...",
      "..######..",
      "...####...",
      "..######..",
      ".########.",
      "##########",
      "....##....",
      "....##....",
      "...####...",
    ],
  },
  {
    name: "Taza de Café",
    color: "#8B5E3C",
    rows: [
      "..#..#....",
      "...#..#...",
      ".........." ,
      ".#######..",
      ".#########",
      ".#######.#",
      ".#########",
      ".#######..",
      "..#####...",
      "#########.",
    ],
  },
  {
    name: "Espada",
    color: "#3B82F6",
    rows: [
      "........##",
      ".......###",
      "......###.",
      ".....###..",
      "....###...",
      ".#.###....",
      "..###.....",
      ".###.#....",
      "###.......",
      "##........",
    ],
  },
  {
    name: "Llave",
    color: "#C89333",
    rows: [
      "..####....",
      ".##..##...",
      ".#....#...",
      ".##..##...",
      "..####....",
      "....##....",
      "....####..",
      "....##....",
      "....#####.",
      "....##....",
    ],
  },
  {
    name: "Barco",
    color: "#2B5876",
    rows: [
      "....#.....",
      "....##....",
      "....###...",
      "....####..",
      "....#####.",
      "....#.....",
      "##########",
      ".########.",
      "..######..",
      "..........",
    ],
  },
];

export function computeClues(line) {
  const clues = [];
  let run = 0;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === 1) {
      run++;
    } else if (run > 0) {
      clues.push(run);
      run = 0;
    }
  }
  if (run > 0) clues.push(run);
  return clues.length ? clues : [0];
}

export function extractGridClues(grid) {
  const n = grid.length;
  const rows = grid.map((r) => computeClues(r));
  const cols = [];
  for (let c = 0; c < n; c++) {
    const col = [];
    for (let r = 0; r < n; r++) col.push(grid[r][c]);
    cols.push(computeClues(col));
  }
  return { rows, cols };
}

function parseRows(rows) {
  return rows.map((str) => Array.from(str, (ch) => (ch === "#" ? 1 : 0)));
}

// Generador determinista con densidad equilibrada y patrones legibles
function generateProceduralGrid(size, seedIdx) {
  const rng = mulberry32(hashSeed("nonogram", size, seedIdx));
  const grid = Array.from({ length: size }, () => Array(size).fill(0));
  const symmetric = rng() < 0.55;
  const density = size === 5 ? 0.58 : size === 10 ? 0.54 : 0.52;

  // Sembrar bloques contiguos (más parecido a figuras reales que ruido puro)
  const strokes = size === 5 ? 5 : size === 10 ? 11 : 18;
  for (let s = 0; s < strokes; s++) {
    const horiz = rng() < 0.5;
    const len = 2 + Math.floor(rng() * Math.max(2, Math.floor(size * 0.55)));
    const r0 = Math.floor(rng() * size);
    const c0 = Math.floor(rng() * (symmetric ? Math.ceil(size / 2) : size));
    for (let k = 0; k < len; k++) {
      const r = horiz ? r0 : (r0 + k) % size;
      const c = horiz ? (c0 + k) % size : c0;
      grid[r][c] = 1;
      if (symmetric) grid[r][size - 1 - c] = 1;
    }
  }

  // Ajustar densidad si quedó demasiado lleno o vacío
  let filled = grid.flat().reduce((a, b) => a + b, 0);
  const minFill = Math.floor(size * size * (density - 0.16));
  const maxFill = Math.floor(size * size * (density + 0.16));
  for (let guard = 0; guard < size * size * 2 && (filled < minFill || filled > maxFill); guard++) {
    const r = Math.floor(rng() * size);
    const c = Math.floor(rng() * size);
    if (filled < minFill && grid[r][c] === 0) {
      grid[r][c] = 1;
      filled++;
    } else if (filled > maxFill && grid[r][c] === 1) {
      grid[r][c] = 0;
      filled--;
    }
  }

  // Asegurar que no haya filas o columnas completamente vacías ni llenas en exceso
  for (let r = 0; r < size; r++) {
    if (grid[r].every((v) => v === 0)) {
      const c = Math.floor(rng() * (size - 1));
      grid[r][c] = 1;
      grid[r][c + 1] = 1;
    }
  }
  for (let c = 0; c < size; c++) {
    let sum = 0;
    for (let r = 0; r < size; r++) sum += grid[r][c];
    if (sum === 0) {
      const r = Math.floor(rng() * (size - 1));
      grid[r][c] = 1;
      grid[r + 1][c] = 1;
    }
  }

  const names = ["Mosaico", "Relieve", "Emblema", "Estampa", "Talla", "Sello", "Grabado", "Figura"];
  const colors = ["#1E7A56", "#2D7FA8", "#C89333", "#8E7CC3", "#D97757", "#2B5876"];
  return {
    name: `${names[seedIdx % names.length]} #${seedIdx + 1}`,
    color: colors[seedIdx % colors.length],
    grid,
  };
}

export function getNonogramLevel(size, idx) {
  if (size === 5 && idx < CURATED_5.length) {
    const item = CURATED_5[idx];
    const grid = parseRows(item.rows);
    return { size, idx, name: item.name, color: item.color, grid, ...extractGridClues(grid) };
  }
  if (size === 10 && idx < CURATED_10.length) {
    const item = CURATED_10[idx];
    const grid = parseRows(item.rows);
    return { size, idx, name: item.name, color: item.color, grid, ...extractGridClues(grid) };
  }
  const proc = generateProceduralGrid(size, idx);
  return { size, idx, ...proc, ...extractGridClues(proc.grid) };
}
