// Catálogo global de Rupias, Skins de interfaz, Skins de juegos, Cosméticos y Pistas

export const RUPEE_SVG = `<svg class="rupee-ico" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,1.5 19.5,7.2 19.5,16.8 12,22.5 4.5,16.8 4.5,7.2" fill="#249A6C" stroke="#0F4731" stroke-width="1.5" stroke-linejoin="round"/><polygon points="12,4.6 16.4,8.4 16.4,15.6 12,19.4 7.6,15.6 7.6,8.4" fill="#4CE0A4" fill-opacity="0.55"/><polyline points="12,1.5 12,4.6 16.4,8.4 19.5,7.2" fill="none" stroke="#B7FFE0" stroke-width="1" stroke-opacity="0.7"/></svg>`;

export const UI_SKINS = [
  {
    id: "esmeralda",
    name: "Sala Esmeralda",
    desc: "Papel crema y verde esmeralda clásico.",
    cost: 0,
    swatches: ["#EFE8DC", "#1E7A56", "#C89333"],
  },
  {
    id: "pergamino",
    name: "Pergamino Real",
    desc: "Tonos dorados, sepia y papel antiguo.",
    cost: 600,
    swatches: ["#F4EAD4", "#A46B24", "#D89E34"],
  },
  {
    id: "bosque",
    name: "Bosque Hyliano",
    desc: "Salvia fresca, pino profundo y miel.",
    cost: 900,
    swatches: ["#E1ECE4", "#185E45", "#E0A83B"],
  },
  {
    id: "amatista",
    name: "Amatista Editorial",
    desc: "Papel lila suave y tinta ciruela.",
    cost: 1100,
    swatches: ["#EEE9F4", "#6B4F9E", "#D4728F"],
  },
  {
    id: "cobre",
    name: "Tinta y Cobre",
    desc: "Arena cálida con acentos de cobre.",
    cost: 1400,
    swatches: ["#EFE5DD", "#B45334", "#2E5E6E"],
  },
];

export const SNAKE_SKINS = [
  {
    id: "emerald",
    name: "Serpiente Esmeralda",
    desc: "Escamas verde esmeralda y manzana rubí.",
    cost: 0,
    swatches: ["#1E7A56", "#34C98E", "#E6504B"],
    palette: {
      boardA: "#A9D751",
      boardB: "#A2D149",
      boardDarkA: "#1F352A",
      boardDarkB: "#1A2E24",
      head: "#1E7A56",
      bodyA: "#249A6C",
      bodyB: "#36C48D",
      belly: "#8AF0C4",
      fruit: "#E64E4A",
      fruitHi: "#FF9B95",
      wall: "#4F6B5D",
    },
  },
  {
    id: "google",
    name: "Google Clásico",
    desc: "Azul brillante sobre pasto clásico.",
    cost: 500,
    swatches: ["#4A752C", "#4E7CF6", "#E7471D"],
    palette: {
      boardA: "#AAD751",
      boardB: "#A2D149",
      boardDarkA: "#223823",
      boardDarkB: "#1C301D",
      head: "#3A66E8",
      bodyA: "#4E7CF6",
      bodyB: "#6892FF",
      belly: "#BFD2FF",
      fruit: "#E7471D",
      fruitHi: "#FF9378",
      wall: "#578A34",
    },
  },
  {
    id: "gold",
    name: "Dragón Dorado",
    desc: "Dorado real sobre piedra oscura.",
    cost: 850,
    swatches: ["#C89333", "#F0BE52", "#D84A7F"],
    palette: {
      boardA: "#E8DEC5",
      boardB: "#DFD3B6",
      boardDarkA: "#29241B",
      boardDarkB: "#221E16",
      head: "#B87E1E",
      bodyA: "#D99F34",
      bodyB: "#F0BE52",
      belly: "#FFF0B8",
      fruit: "#D84A7F",
      fruitHi: "#FFA6C4",
      wall: "#7A6240",
    },
  },
  {
    id: "neon",
    name: "Neón Nocturno",
    desc: "Cian eléctrico sobre tablero oscuro.",
    cost: 1100,
    swatches: ["#151D2B", "#2EE6D6", "#FF5CA8"],
    palette: {
      boardA: "#1D283A",
      boardB: "#172030",
      boardDarkA: "#141C29",
      boardDarkB: "#0F1520",
      head: "#14C8BA",
      bodyA: "#2EE6D6",
      bodyB: "#67F7EB",
      belly: "#C9FFF9",
      fruit: "#FF5CA8",
      fruitHi: "#FFB0D5",
      wall: "#475569",
    },
  },
];

export const BLOCKBLAST_SKINS = [
  {
    id: "classic",
    name: "Bloques Clásicos",
    desc: "Paleta viva editorial.",
    cost: 0,
    swatches: ["#E66E5A", "#4D9BE6", "#42B883"],
    colors: ["#E66E5A", "#4D9BE6", "#42B883", "#EEAB3F", "#8E7CC3", "#EB7A9E"],
  },
  {
    id: "gems",
    name: "Gemas Esmeralda",
    desc: "Tonos joya inspirados en rupias.",
    cost: 700,
    swatches: ["#1E7A56", "#2D7FA8", "#C89333"],
    colors: ["#1E7A56", "#2D7FA8", "#36C48D", "#C89333", "#7C52A5", "#D65A75"],
  },
  {
    id: "wood",
    name: "Madera Artesanal",
    desc: "Bloques cálidos de taller.",
    cost: 950,
    swatches: ["#C58B55", "#A4643B", "#D9A86C"],
    colors: ["#C58B55", "#A4643B", "#D9A86C", "#7E5738", "#B5734E", "#8E6E53"],
  },
];

export const NUTSORT_SKINS = [
  {
    id: "classic",
    name: "Taller Clásico",
    desc: "Colores metálicos estándar.",
    cost: 0,
    swatches: ["#E66E5A", "#4D9BE6", "#42B883"],
    palette: null,
  },
  {
    id: "brass",
    name: "Latón y Joyas",
    desc: "Acabado profundo tipo cofre.",
    cost: 700,
    swatches: ["#C88B2E", "#1F8A65", "#356FA8"],
    palette: [
      { id: 0, bg: "#C94E44", hi: "#EC8F87", name: "Rubí" },
      { id: 1, bg: "#2B6DA8", hi: "#6EA6D9", name: "Zafiro" },
      { id: 2, bg: "#1E845C", hi: "#5EC59D", name: "Esmeralda" },
      { id: 3, bg: "#C88B2E", hi: "#EBC071", name: "Latón" },
      { id: 4, bg: "#7157A8", hi: "#A690D6", name: "Amatista" },
      { id: 5, bg: "#C85582", hi: "#EB96B8", name: "Turmalina" },
      { id: 6, bg: "#2B5B6C", hi: "#6698AA", name: "Petróleo" },
      { id: 7, bg: "#B85C24", hi: "#E39262", name: "Cobre" },
      { id: 8, bg: "#558234", hi: "#8AB669", name: "Jade" },
    ],
  },
  {
    id: "pastel",
    name: "Pastel Cerámico",
    desc: "Tonos suaves de cerámica esmaltada.",
    cost: 950,
    swatches: ["#E5989B", "#8ECAE6", "#95D5B2"],
    palette: [
      { id: 0, bg: "#DF7F86", hi: "#F6BDC1", name: "Durazno" },
      { id: 1, bg: "#6FB3D6", hi: "#B5DDF2", name: "Cielo" },
      { id: 2, bg: "#6BBF98", hi: "#B1E5CC", name: "Salvia" },
      { id: 3, bg: "#E3B25B", hi: "#F7DC9F", name: "Vainilla" },
      { id: 4, bg: "#A490CF", hi: "#D2C6ED", name: "Lavanda" },
      { id: 5, bg: "#E08AB0", hi: "#F6C2D8", name: "Peonía" },
      { id: 6, bg: "#658BA8", hi: "#A3C0D6", name: "Bruma" },
      { id: 7, bg: "#DC8B5E", hi: "#F5BE9E", name: "Terracota" },
      { id: 8, bg: "#89B368", hi: "#C1DBA9", name: "Pistacho" },
    ],
  },
];

export const BUSJAM_SKINS = [
  {
    id: "classic",
    name: "Colectivos Clásicos",
    desc: "Estación clásica de colectivos y vans.",
    cost: 0,
    swatches: ["#E66E5A", "#4D9BE6", "#17281F"],
  },
  {
    id: "fish",
    name: "Cardumen Azul",
    desc: "Peces de colores nadando en agua azul.",
    cost: 750,
    swatches: ["#0F5C86", "#38BDF8", "#F97316"],
  },
  {
    id: "dogs",
    name: "Paseo de Perros",
    desc: "Perritos salchicha y cachorros en el parque.",
    cost: 850,
    swatches: ["#4F7A42", "#E66E5A", "#EEAB3F"],
  },
];

export const MINESWEEPER_SKINS = [
  {
    id: "classic",
    name: "Clásico Editorial",
    desc: "Tablero limpio de papel y tinta.",
    cost: 0,
    swatches: ["#EFE8DC", "#2563EB", "#DC2626"],
  },
  {
    id: "garden",
    name: "Jardín Botánico",
    desc: "Césped, tierra fértil, hongos venenosos y flores.",
    cost: 650,
    swatches: ["#4F8A3E", "#8B5E3C", "#E11D48"],
  },
  {
    id: "terminal",
    name: "Terminal ASCII",
    desc: "Consola Linux negra con #, F y * monoespaciados.",
    cost: 800,
    swatches: ["#0A0F0D", "#33FF66", "#FFB000"],
  },
  {
    id: "notebook",
    name: "Cuaderno Escolar",
    desc: "Hoja cuadriculada, birome y dibujo a mano alzada.",
    cost: 950,
    swatches: ["#F8FAFC", "#1D4ED8", "#DC2626"],
  },
];

export const FLOW_SKINS = [
  {
    id: "classic",
    name: "Cables Clásicos",
    desc: "Trazos limpios sobre tablero editorial.",
    cost: 0,
    swatches: ["#E66E5A", "#42B883", "#4D9BE6"],
  },
  {
    id: "watercolor",
    name: "Acuarela",
    desc: "Papel texturizado, sellos de cera y pinceladas.",
    cost: 700,
    swatches: ["#F3ECE1", "#D96B52", "#4B8BBE"],
  },
  {
    id: "botanical",
    name: "Botánica",
    desc: "Piedra clara, flores/semillas y tallos con hojas.",
    cost: 850,
    swatches: ["#E7DFD3", "#3E7C47", "#D97757"],
  },
  {
    id: "pcb",
    name: "Placa Madre (PCB)",
    desc: "Soldaduras doradas, pistas de cobre y chispas.",
    cost: 1000,
    swatches: ["#0D2B1D", "#D4AF37", "#D97736"],
  },
];

export const BEAR_HATS = [
  { id: "link", name: "Gorro Hyliano", desc: "El clásico gorro esmeralda del oso.", cost: 0, icon: "🗡️" },
  { id: "none", name: "Sin gorro", desc: "Aspecto natural.", cost: 0, icon: "🐻" },
  { id: "cap", name: "Gorra Urbana", desc: "Gorra roja con visera.", cost: 300, icon: "🧢" },
  { id: "bow", name: "Moño Coral", desc: "Moño festivo.", cost: 450, icon: "🎀" },
  { id: "explorer", name: "Explorador", desc: "Sombrero de aventura.", cost: 700, icon: "🤠" },
  { id: "crown", name: "Corona Real", desc: "Corona dorada con puntas.", cost: 1100, icon: "👑" },
];

export const HINT_PACKS = [
  { id: "hint_3", name: "Pack 3 Pistas", desc: "Usables en Nonograma, Sopa, Crucigrama y Orden.", amount: 3, cost: 350, icon: "✦" },
  { id: "hint_5", name: "Pack 5 Pistas", desc: "Reserva de pistas para acertijos difíciles.", amount: 5, cost: 950, icon: "✦✦" },
];

export function applyUiSkin(skinId) {
  const valid = UI_SKINS.some((s) => s.id === skinId) ? skinId : "esmeralda";
  document.body.dataset.uiSkin = valid;
}

export function getSnakePalette(skinId) {
  const found = SNAKE_SKINS.find((s) => s.id === skinId) || SNAKE_SKINS[0];
  return found.palette;
}

export function getBlockBlastColors(skinId) {
  const found = BLOCKBLAST_SKINS.find((s) => s.id === skinId) || BLOCKBLAST_SKINS[0];
  return found.colors;
}

export function getNutSortPalette(skinId) {
  const found = NUTSORT_SKINS.find((s) => s.id === skinId) || NUTSORT_SKINS[0];
  return found.palette;
}

export function getMinesweeperSkin(skinId) {
  return MINESWEEPER_SKINS.find((s) => s.id === skinId) || MINESWEEPER_SKINS[0];
}

export function getFlowSkin(skinId) {
  return FLOW_SKINS.find((s) => s.id === skinId) || FLOW_SKINS[0];
}

export function getBearHatPreviewSvg(hatId) {
  let hatSvg = "";
  if (hatId === "link") {
    hatSvg = `
      <path d="M22 29 C23 14, 34 9, 44 11 C53 12, 58 20, 56 26 C52 22, 47 21, 44 27 Z" fill="#189B5E" stroke="#054635" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M19 29 Q32 24 45 29 L44 33 Q32 29 20 33 Z" fill="#0B5F3E" stroke="#054635" stroke-width="1.5"/>
      <rect x="29.5" y="25.8" width="5" height="4.2" rx="1.2" fill="#D5E3DC" stroke="#054635" stroke-width="1"/>
    `;
  } else if (hatId === "cap") {
    hatSvg = `
      <path d="M18 30 C19 16, 45 16, 46 30 Z" fill="#E04F45" stroke="#6E1E19" stroke-width="1.6"/>
      <path d="M17 29 Q33 25 52 31 Q42 34 18 32 Z" fill="#B9352C" stroke="#6E1E19" stroke-width="1.4"/>
      <circle cx="32" cy="17.5" r="2.2" fill="#F8FAFC"/>
    `;
  } else if (hatId === "bow") {
    hatSvg = `
      <ellipse cx="24" cy="22" rx="7.5" ry="5.2" transform="rotate(-16 24 22)" fill="#EC6F93" stroke="#7A2442" stroke-width="1.5"/>
      <ellipse cx="40" cy="22" rx="7.5" ry="5.2" transform="rotate(16 40 22)" fill="#EC6F93" stroke="#7A2442" stroke-width="1.5"/>
      <circle cx="32" cy="22.5" r="4" fill="#F7A7BF" stroke="#7A2442" stroke-width="1.5"/>
    `;
  } else if (hatId === "explorer") {
    hatSvg = `
      <ellipse cx="32" cy="29" rx="20" ry="4.6" fill="#B07A45" stroke="#5A3918" stroke-width="1.6"/>
      <path d="M21 28 C21 17, 26 14, 32 16 C38 14, 43 17, 43 28 Z" fill="#C68E56" stroke="#5A3918" stroke-width="1.6"/>
      <path d="M21 25.5 Q32 28 43 25.5" stroke="#472C12" stroke-width="2.8" fill="none"/>
    `;
  } else if (hatId === "crown") {
    hatSvg = `
      <polygon points="19,29 21,15 27,22 32,12 37,22 43,15 45,29" fill="#F2BE42" stroke="#7C530A" stroke-width="1.6" stroke-linejoin="round"/>
      <circle cx="32" cy="23.5" r="2.3" fill="#19B96B" stroke="#054635" stroke-width="0.9"/>
      <circle cx="24.5" cy="24.5" r="1.6" fill="#E05263"/>
      <circle cx="39.5" cy="24.5" r="1.6" fill="#3B82F6"/>
    `;
  }

  return `
    <svg class="bear-hat-preview-svg" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <!-- Orejas -->
      <circle cx="19" cy="27" r="6.8" fill="#A96E42" stroke="#5C371C" stroke-width="1.6"/>
      <circle cx="19" cy="27" r="3.4" fill="#E2B48E"/>
      <circle cx="45" cy="27" r="6.8" fill="#A96E42" stroke="#5C371C" stroke-width="1.6"/>
      <circle cx="45" cy="27" r="3.4" fill="#E2B48E"/>
      <!-- Cabeza osito -->
      <circle cx="32" cy="38" r="16.5" fill="#B97A4B" stroke="#5C371C" stroke-width="1.8"/>
      <!-- Hocico crema -->
      <ellipse cx="32" cy="43.5" rx="7.2" ry="5.4" fill="#F2D7BC"/>
      <ellipse cx="32" cy="41.2" rx="3.1" ry="2.1" fill="#3A2314"/>
      <path d="M29.4 44.6 Q32 46.8 34.6 44.6" stroke="#3A2314" stroke-width="1.4" stroke-linecap="round" fill="none"/>
      <!-- Ojos con brillo y mejillas -->
      <circle cx="25.5" cy="36.8" r="2.5" fill="#1E140E"/>
      <circle cx="24.7" cy="35.9" r="0.9" fill="#FFFFFF"/>
      <circle cx="38.5" cy="36.8" r="2.5" fill="#1E140E"/>
      <circle cx="37.7" cy="35.9" r="0.9" fill="#FFFFFF"/>
      <ellipse cx="21.5" cy="41" rx="2.6" ry="1.5" fill="#E98992" fill-opacity="0.65"/>
      <ellipse cx="42.5" cy="41" rx="2.6" ry="1.5" fill="#E98992" fill-opacity="0.65"/>
      <!-- Bufanda Slytherin + broche rupia -->
      <path d="M18 51 Q32 57 46 51 L48 56 Q32 62 16 56 Z" fill="#0B5F3E" stroke="#054635" stroke-width="1.4"/>
      <path d="M24 53.5 L25.5 58.2 M38.5 53.5 L40 58.2" stroke="#D5E3DC" stroke-width="2.2" stroke-linecap="round"/>
      <polygon points="32,51.5 34.6,54 34.6,57 32,59.5 29.4,57 29.4,54" fill="#32D48A" stroke="#054635" stroke-width="1"/>
      <!-- Accesorio puesto -->
      ${hatSvg}
    </svg>`;
}
