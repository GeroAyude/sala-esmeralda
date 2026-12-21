// Arte editorial y emblemas vectoriales 100% offline para Sala Esmeralda
// Estética: Papelería artesanal & grabado botánico + tipografía Hylia Serif (Zelda)

// Paths vectoriales estilo Hylia Serif (Zelda) para "ESMERALDA"
const ZELDA_ESMERALDA_PATHS = [
  // E heroica inicial
  "M9 24 L34 24 L32 32 L30 28.5 L16.5 28.5 L16.5 44.5 L27 44.5 L31 47 L27 49.5 L16.5 49.5 L16.5 66.5 L31 66.5 L33.5 62.5 L35 71 L8 71 L10.5 67.5 L10.5 50 L6 47 L10.5 44 L10.5 27.5 Z",
  // S cincelada con colmillos hylianos
  "M61 28 L62.5 36.5 L59.5 33 C56 30.8 47.5 30.8 46.5 36.2 C45.8 40.5 51 42.5 56 45 C61.5 47.8 64.5 51.5 63.5 58.5 C62.2 66.5 54 69.5 45.5 69 C42 68.8 39.5 68 38.5 69 L37.5 60 L40.8 63.8 C44.5 66 54.5 65.8 56.2 59.5 C57.2 55 53 52.5 47.5 49.8 C41.8 47 39 43.5 39.8 37 C40.8 30 48 27.5 56 28.2 C58.5 28.4 60 28.8 61 28 Z",
  // M épica con ápices en punta y V afilada
  "M68 27.5 L75.5 28 L87 53.5 L98.5 28 L106 27.5 L103.5 31 L104.5 65.5 L107 69 L96.5 69 L99 65.5 L98.2 39.5 L87.5 63.5 L85.8 63.5 L75 39.5 L74.2 65.5 L76.8 69 L67 69 L69.5 65.5 L70.5 31 Z",
  // E interna con espuela hyliana
  "M112 28 L135 28 L133.5 35 L131.2 32 L119.5 32 L119.5 46 L128.5 46 L132 48.2 L128.5 50.5 L119.5 50.5 L119.5 65 L132 65 L134.5 61.5 L136 69 L111.5 69 L113.8 65.5 L113.8 51 L109.8 48.2 L113.8 45.5 L113.8 31.5 Z",
  // R con espuela izquierda y pierna en hoja de espada
  "M141.5 28 L157.5 28 C165.5 28 169.5 32.5 169.5 39 C169.5 44.8 165.5 48.5 159.8 50 L170 65.5 L173 69 L164 69 L154.2 51.2 L149.5 51.2 L149.5 65.5 L152 69 L141.5 69 L143.8 65.5 L143.8 51 L140 48.2 L143.8 45.5 L143.8 31.5 Z M149.5 32 L149.5 47.2 L156.5 47.2 C161.2 47.2 163.5 44.2 163.5 39.4 C163.5 34.6 161 32 156.2 32 Z",
  // A con cresta hyliana superior y travesaño en punta
  "M187.5 26 L192.5 28.2 L203.5 65.5 L206.5 69 L196 69 L198 65.8 L195 55.2 L189.8 58 L184.8 55.2 L181.5 65.8 L184 69 L174.5 69 L177.2 65.5 L188.2 30.2 Z M189.8 36.8 L185.8 51 L189.8 53.2 L193.8 51 Z",
  // L con espuela hyliana y colmillo derecho
  "M210 28 L220.5 28 L218 31.5 L218 65 L231 65 L234 60.5 L235.5 69 L210 69 L212.2 65.5 L212.2 51 L208.4 48.2 L212.2 45.5 L212.2 31.5 Z",
  // D estilo escudo hyliano con espuela
  "M240 28 L254.5 28 C265.5 28 271.5 35.5 271.5 48.5 C271.5 61.5 265.2 69 254.2 69 L240 69 L242.2 65.5 L242.2 51 L238.4 48.2 L242.2 45.5 L242.2 31.5 Z M248 32 L248 65 L253.8 65 C261.5 65 265.2 59.2 265.2 48.5 C265.2 37.8 261.5 32 253.8 32 Z",
  // A heroica final
  "M288.5 25 L293.8 27.4 L305.5 66.2 L308.5 70 L297.5 70 L299.5 66.5 L296.4 55.5 L291 58.4 L285.8 55.5 L282.5 66.5 L285 70 L275 70 L277.8 66.2 L289.2 29.4 Z M291 36.2 L286.8 51.2 L291 53.5 L295.2 51.2 Z"
];

export function getZeldaLogoSvg() {
  const joined = ZELDA_ESMERALDA_PATHS.join(" ");
  return `
  <svg class="brand-logo-svg" viewBox="0 0 326 78" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sala Esmeralda">
    <defs>
      <linearGradient id="emeraldFill" x1="0" y1="24" x2="0" y2="72" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#69E6B8"/>
        <stop offset="34%" stop-color="#19B96B"/>
        <stop offset="72%" stop-color="#0B7B46"/>
        <stop offset="100%" stop-color="#054635"/>
      </linearGradient>
      <linearGradient id="emeraldGem" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#8AF4CE"/>
        <stop offset="55%" stop-color="#1EC374"/>
        <stop offset="100%" stop-color="#075B3A"/>
      </linearGradient>
    </defs>

    <!-- Cabezal Hyliano: espada/filete + Rupia Esmeralda + SALA -->
    <g class="logo-crown">
      <path d="M10 13.5 L68 13.5" stroke="var(--logo-crown-ink)" stroke-width="1.4" stroke-linecap="round"/>
      <polygon points="77,5.5 81.8,10 81.8,17 77,21.5 72.2,17 72.2,10" fill="url(#emeraldGem)" stroke="#054635" stroke-width="1.2"/>
      <text x="92" y="18"
        fill="var(--logo-crown-ink)"
        font-family="'ZeldaDisplay', Georgia, serif"
        font-size="14.5"
        font-weight="700"
        letter-spacing="6.5">SALA</text>
      <path d="M168 13.5 L244 13.5" stroke="var(--logo-crown-ink)" stroke-width="1.4" stroke-linecap="round"/>
      <polygon points="249,13.5 243,10.8 243,16.2" fill="var(--logo-crown-ink)"/>
    </g>

    <!-- Wordmark Hylia Serif "ESMERALDA" con colores del nuevo logo -->
    <g fill-rule="evenodd">
      <path d="${joined}" stroke="#054635" stroke-width="7" stroke-linejoin="round" fill="#054635"/>
      <path d="${joined}" stroke="var(--logo-cream)" stroke-width="2.8" stroke-linejoin="round" fill="var(--logo-cream)"/>
      <path d="${joined}" fill="url(#emeraldFill)"/>
    </g>

    <!-- Destello esmeralda a la derecha -->
    <polygon points="316,32 318.5,38.5 325,41 318.5,43.5 316,50 313.5,43.5 307,41 313.5,38.5"
      fill="url(#emeraldGem)" stroke="#054635" stroke-width="1.1"/>
  </svg>`;
}

export function getTabWingSvg(side = "left") {
  // Curva S troquelada tipo carpeta Manila real (conecta hombro horizontal con techo de solapa)
  if (side === "left") {
    return `<svg class="tab-wing tab-wing-l" viewBox="0 0 14 32" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 31.5 C6.5 31.5, 6.5 0.5, 14 0.5 L14 32 L0 32 Z" fill="var(--tab-bg)"/>
      <path d="M0 31.5 C6.5 31.5, 6.5 0.5, 14 0.5" fill="none" stroke="var(--folder-line)" stroke-width="1.05" vector-effect="non-scaling-stroke"/>
    </svg>`;
  }
  return `<svg class="tab-wing tab-wing-r" viewBox="0 0 14 32" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 0.5 C7.5 0.5, 7.5 31.5, 14 31.5 L14 32 L0 32 Z" fill="var(--tab-bg)"/>
    <path d="M0 0.5 C7.5 0.5, 7.5 31.5, 14 31.5" fill="none" stroke="var(--folder-line)" stroke-width="1.05" vector-effect="non-scaling-stroke"/>
  </svg>`;
}

export function getTopographicHaloSvg() {
  // Curvas de nivel orgánicas estilo mapa Sheikah / grabado editorial detrás del arte del juego
  return `<svg class="topo-halo-svg" viewBox="0 0 110 110" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M55 11 C79 10, 99 27, 98 53 C97 80, 81 98, 54 99 C27 100, 11 81, 12 55 C13 29, 31 12, 55 11 Z"
      stroke="var(--folder-accent)" stroke-opacity="0.22" stroke-width="1.2"/>
    <path d="M56 20 C74 19, 89 33, 88 53 C87 74, 74 88, 54 89 C33 90, 20 75, 21 55 C22 35, 38 21, 56 20 Z"
      stroke="var(--folder-accent)" stroke-opacity="0.3" stroke-width="1.2"/>
    <path d="M55 29 C69 29, 79 39, 79 54 C79 69, 68 79, 54 79 C39 79, 30 69, 30 54 C30 39, 41 29, 55 29 Z"
      stroke="var(--folder-accent)" stroke-opacity="0.38" stroke-width="1.2"/>
  </svg>`;
}

export function getStampSealSvg(streak = 0) {
  const rachaTxt = streak > 0 ? `RACHA ${streak}D` : "14 JUEGOS";
  return `
  <svg class="stamp-seal-svg" viewBox="0 0 92 92" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <path id="sealCirclePath" d="M 46,46 m -33,0 a 33,33 0 1,1 66,0 a 33,33 0 1,1 -66,0" />
    </defs>
    <circle cx="46" cy="46" r="43" stroke="currentColor" stroke-width="1.5"/>
    <circle cx="46" cy="46" r="39.5" stroke="currentColor" stroke-width="0.7" stroke-dasharray="2.2 2.2"/>
    <circle cx="46" cy="46" r="24" fill="var(--open-paper)" fill-opacity="0.78" stroke="currentColor" stroke-width="1.1"/>
    <text fill="currentColor" font-family="'EditorialMono', monospace" font-size="5.8" font-weight="700" letter-spacing="1.22">
      <textPath href="#sealCirclePath" startOffset="2%">SALA ESMERALDA · ${rachaTxt} · EST. 2026 ·</textPath>
    </text>
    <!-- Emblema oficial Sala Esmeralda (Rupia + Serpiente) -->
    <image href="assets/logo-sala-esmeralda.png" x="26" y="24" width="40" height="44" preserveAspectRatio="xMidYMid meet"/>
  </svg>`;
}

export function getSlytherinBackdropSvg() {
  return `
  <svg class="slytherin-backdrop-svg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <!-- Patrón sutil de escamas heráldicas Slytherin -->
      <pattern id="slyScales" width="36" height="44" patternUnits="userSpaceOnUse">
        <path d="M18 0 L36 22 L18 44 L0 22 Z" stroke="var(--etch)" stroke-width="0.65" stroke-opacity="0.16" fill="none"/>
        <path d="M18 8 L28 22 L18 36 L8 22 Z" stroke="var(--accent)" stroke-width="0.5" stroke-opacity="0.12" fill="none"/>
        <circle cx="18" cy="22" r="1.2" fill="var(--etch)" fill-opacity="0.18"/>
      </pattern>
      <linearGradient id="slyVignette" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.10"/>
        <stop offset="35%" stop-color="var(--accent)" stop-opacity="0.03"/>
        <stop offset="75%" stop-color="var(--etch)" stop-opacity="0.06"/>
        <stop offset="100%" stop-color="var(--accent)" stop-opacity="0.12"/>
      </linearGradient>
    </defs>

    <!-- Fondo de escamas + baño tonal esmeralda -->
    <rect width="390" height="844" fill="url(#slyScales)"/>
    <rect width="390" height="844" fill="url(#slyVignette)"/>

    <!-- Arcos góticos ojivales de la Sala Común recorriendo todo el fondo -->
    <g stroke="var(--etch)" stroke-opacity="0.22" fill="none">
      <path d="M18 844 L18 220 C18 110, 108 42, 195 16 C282 42, 372 110, 372 220 L372 844" stroke-width="1.3"/>
      <path d="M28 844 L28 226 C28 124, 112 58, 195 32 C278 58, 362 124, 362 226 L362 844" stroke-width="0.75" stroke-dasharray="4 4"/>
      <path d="M98 844 L98 250 C98 168, 146 112, 195 88 C244 112, 292 168, 292 250 L292 844" stroke-width="0.7" stroke-opacity="0.14"/>
    </g>

    <!-- Filigrana serpentina izquierda recorriendo de arriba a abajo -->
    <g stroke="var(--accent)" stroke-linecap="round" fill="none" opacity="0.26">
      <path d="M10 92 C44 148, -6 218, 26 286 C54 348, 2 414, 24 486 C46 558, -4 624, 22 702 C40 756, 12 802, 18 844" stroke-width="2.2"/>
      <path d="M16 98 C48 152, 0 220, 31 286 C58 346, 8 412, 29 484 C50 554, 2 620, 27 698" stroke-width="0.9" stroke-dasharray="3 5"/>
      <!-- Pequeñas rupias y hojas en la filigrana izquierda -->
      <polygon points="26,286 30,279 34,286 30,293" fill="var(--accent)" fill-opacity="0.35" stroke-width="0.9"/>
      <polygon points="24,486 28,479 32,486 28,493" fill="var(--accent)" fill-opacity="0.35" stroke-width="0.9"/>
      <polygon points="22,702 26,695 30,702 26,709" fill="var(--accent)" fill-opacity="0.35" stroke-width="0.9"/>
    </g>

    <!-- Filigrana serpentina derecha recorriendo de arriba a abajo -->
    <g stroke="var(--accent)" stroke-linecap="round" fill="none" opacity="0.26">
      <path d="M380 104 C346 164, 396 232, 364 300 C336 360, 388 426, 366 498 C344 570, 394 636, 368 712 C350 764, 378 806, 372 844" stroke-width="2.2"/>
      <path d="M374 110 C342 168, 390 234, 359 300 C332 358, 382 424, 361 496 C340 566, 388 632, 363 708" stroke-width="0.9" stroke-dasharray="3 5"/>
      <!-- Pequeñas rupias y hojas en la filigrana derecha -->
      <polygon points="364,300 360,293 356,300 360,307" fill="var(--accent)" fill-opacity="0.35" stroke-width="0.9"/>
      <polygon points="366,498 362,491 358,498 362,505" fill="var(--accent)" fill-opacity="0.35" stroke-width="0.9"/>
      <polygon points="368,712 364,705 360,712 364,719" fill="var(--accent)" fill-opacity="0.35" stroke-width="0.9"/>
    </g>

    <!-- Emblema central sutil de diamantes esmeralda detrás del fichero -->
    <g stroke="var(--etch)" stroke-opacity="0.16" fill="none">
      <polygon points="195,112 214,132 195,152 176,132" stroke-width="1"/>
      <polygon points="195,120 206,132 195,144 184,132" stroke-width="0.8"/>
      <line x1="112" y1="132" x2="170" y2="132" stroke-width="0.8"/>
      <line x1="220" y1="132" x2="278" y2="132" stroke-width="0.8"/>
    </g>
  </svg>`;
}

export function getBotanicalCornerSvg(variant = 0) {
  const v = variant % 4;
  if (v === 1) {
    // Flor Princesa de la Calma (Silent Princess - Zelda)
    return `
    <svg class="botanical-corner-svg" viewBox="0 0 144 118" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M136 108 C116 86, 102 68, 86 56" stroke="var(--ink)" stroke-width="1.7" stroke-linecap="round"/>
      <path d="M112 88 C94 96, 70 104, 44 112" stroke="var(--ink)" stroke-width="1.4" stroke-linecap="round"/>
      <!-- Hojas lanceoladas -->
      <path d="M114 86 C100 76, 82 78, 64 88 C84 90, 100 90, 114 86 Z" fill="var(--leaf)" stroke="var(--ink)" stroke-width="1.15"/>
      <path d="M98 98 C82 96, 62 102, 42 113 C66 112, 84 106, 98 98 Z" fill="var(--leaf)" stroke="var(--ink)" stroke-width="1.15"/>
      <!-- 5 Pétalos de la Princesa de la Calma -->
      <g transform="translate(82 48)">
        <path d="M0 0 C-10 -16, -6 -32, 0 -40 C6 -32, 10 -16, 0 0 Z" fill="#FAF6EE" stroke="var(--ink)" stroke-width="1.25"/>
        <path d="M0 0 C14 -12, 30 -12, 38 -6 C30 2, 16 6, 0 0 Z" fill="#FAF6EE" stroke="var(--ink)" stroke-width="1.25"/>
        <path d="M0 0 C16 8, 24 22, 24 32 C12 28, 4 16, 0 0 Z" fill="#FAF6EE" stroke="var(--ink)" stroke-width="1.25"/>
        <path d="M0 0 C-4 16, -14 28, -24 32 C-24 20, -14 8, 0 0 Z" fill="#FAF6EE" stroke="var(--ink)" stroke-width="1.25"/>
        <path d="M0 0 C-16 4, -30 0, -38 -8 C-28 -14, -14 -12, 0 0 Z" fill="#FAF6EE" stroke="var(--ink)" stroke-width="1.25"/>
        <!-- Corazón esmeralda/celeste -->
        <circle cx="0" cy="0" r="10.5" fill="#4EB89B" fill-opacity="0.55"/>
        <circle cx="0" cy="0" r="5.2" fill="var(--sun-fill)" stroke="var(--ink)" stroke-width="1.1"/>
        <!-- Estambres dorados -->
        <line x1="0" y1="-5" x2="0" y2="-16" stroke="var(--ink)" stroke-width="1"/>
        <circle cx="0" cy="-17" r="2" fill="var(--sun-fill)"/>
        <line x1="4.5" y1="-2" x2="14" y2="-7" stroke="var(--ink)" stroke-width="1"/>
        <circle cx="15" cy="-7.5" r="2" fill="var(--sun-fill)"/>
        <line x1="-4.5" y1="-2" x2="-14" y2="-7" stroke="var(--ink)" stroke-width="1"/>
        <circle cx="-15" cy="-7.5" r="2" fill="var(--sun-fill)"/>
      </g>
    </svg>`;
  }
  if (v === 2) {
    // Laurel Hyliano & Cristales de Rupia Esmeralda
    return `
    <svg class="botanical-corner-svg" viewBox="0 0 144 118" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M140 18 C112 44, 82 74, 34 112" stroke="var(--ink)" stroke-width="1.7" stroke-linecap="round"/>
      <path d="M120 34 C118 52, 126 68, 136 78 C128 60, 128 46, 120 34 Z" fill="var(--leaf)" stroke="var(--ink)" stroke-width="1.15"/>
      <path d="M94 58 C96 76, 106 92, 118 102 C108 84, 102 70, 94 58 Z" fill="var(--leaf)" stroke="var(--ink)" stroke-width="1.15"/>
      <path d="M64 84 C46 88, 30 96, 18 108 C36 106, 52 98, 64 84 Z" fill="var(--leaf)" stroke="var(--ink)" stroke-width="1.15"/>
      <!-- 3 Gemas / Rupias Esmeralda brotando de la rama -->
      <g transform="translate(82 44) rotate(-18)">
        <polygon points="0,-13 8.5,-6 8.5,6 0,13 -8.5,6 -8.5,-6" fill="#2BB37E" stroke="var(--ink)" stroke-width="1.25"/>
        <polygon points="0,-8 4,-3.5 4,3.5 0,8 -4,3.5 -4,-3.5" fill="#7CE8BC" fill-opacity="0.55"/>
      </g>
      <g transform="translate(62 68) rotate(-32)">
        <polygon points="0,-11 7,-5 7,5 0,11 -7,5 -7,-5" fill="#1E8D60" stroke="var(--ink)" stroke-width="1.25"/>
        <polygon points="0,-6.5 3.2,-2.8 3.2,2.8 0,6.5 -3.2,2.8 -3.2,-2.8" fill="#7CE8BC" fill-opacity="0.5"/>
      </g>
      <g transform="translate(104 34) rotate(12)">
        <polygon points="0,-9 6,-4 6,4 0,9 -6,4 -6,-4" fill="var(--sun-fill)" stroke="var(--ink)" stroke-width="1.2"/>
      </g>
    </svg>`;
  }
  if (v === 3) {
    // Helecho del Bosque & Semillas Doradas
    return `
    <svg class="botanical-corner-svg" viewBox="0 0 144 118" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M138 112 C118 76, 88 46, 46 28" stroke="var(--ink)" stroke-width="1.7" stroke-linecap="round"/>
      <!-- Frondas pares -->
      <path d="M118 82 C102 86, 88 94, 78 104 C94 100, 108 92, 118 82 Z" fill="var(--leaf)" stroke="var(--ink)" stroke-width="1.1"/>
      <path d="M114 76 C122 62, 130 50, 138 42 C132 56, 124 68, 114 76 Z" fill="var(--leaf)" stroke="var(--ink)" stroke-width="1.1"/>
      <path d="M98 58 C82 64, 68 72, 58 82 C74 78, 88 70, 98 58 Z" fill="var(--leaf)" stroke="var(--ink)" stroke-width="1.1"/>
      <path d="M94 53 C102 40, 110 30, 118 22 C112 36, 104 46, 94 53 Z" fill="var(--leaf)" stroke="var(--ink)" stroke-width="1.1"/>
      <path d="M74 40 C60 46, 48 54, 40 62 C54 58, 66 50, 74 40 Z" fill="var(--leaf)" stroke="var(--ink)" stroke-width="1.1"/>
      <!-- Esporas / destellos dorados -->
      <circle cx="44" cy="28" r="5.5" fill="var(--sun-fill)" stroke="var(--ink)" stroke-width="1.2"/>
      <circle cx="30" cy="40" r="3.5" fill="var(--sun-fill)" stroke="var(--ink)" stroke-width="1"/>
      <polygon points="62,18 64,23 69,25 64,27 62,32 60,27 55,25 60,23" fill="var(--sun-fill)" stroke="var(--ink)" stroke-width="0.9"/>
    </svg>`;
  }

  // v === 0: Rama de Bayas Silvestres
  return `
  <svg class="botanical-corner-svg" viewBox="0 0 144 118" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M142 14 C112 38, 84 68, 42 114" stroke="var(--ink)" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M104 50 C90 48, 78 52, 68 60" stroke="var(--ink)" stroke-width="1.25" stroke-linecap="round"/>
    <path d="M82 74 C84 88, 80 99, 72 109" stroke="var(--ink)" stroke-width="1.25" stroke-linecap="round"/>

    <path d="M122 30 C120 50, 130 68, 140 78 C132 58, 132 42, 122 30 Z" fill="var(--leaf)" stroke="var(--ink)" stroke-width="1.15"/>
    <path d="M106 46 C110 68, 120 84, 130 94 C120 76, 116 60, 106 46 Z" fill="var(--leaf)" stroke="var(--ink)" stroke-width="1.15"/>
    <path d="M64 82 C44 88, 28 98, 16 110 C34 108, 52 98, 64 82 Z" fill="var(--leaf)" stroke="var(--ink)" stroke-width="1.15"/>
    <path d="M88 84 C90 100, 98 111, 108 117 C102 103, 96 92, 88 84 Z" fill="var(--leaf)" stroke="var(--ink)" stroke-width="1.15"/>

    <line x1="124" y1="38" x2="135" y2="70" stroke="var(--ink)" stroke-width="0.75" opacity="0.65"/>
    <line x1="109" y1="53" x2="125" y2="86" stroke="var(--ink)" stroke-width="0.75" opacity="0.65"/>
    <line x1="58" y1="87" x2="24" y2="106" stroke="var(--ink)" stroke-width="0.75" opacity="0.65"/>

    <g>
      <circle cx="80" cy="52" r="10.2" fill="var(--berry)" stroke="var(--ink)" stroke-width="1.25"/>
      <circle cx="77" cy="48.5" r="2" fill="#FAF5EC" opacity="0.65"/>
      <circle cx="98" cy="66" r="9.8" fill="var(--berry)" stroke="var(--ink)" stroke-width="1.25"/>
      <circle cx="95" cy="62.5" r="1.9" fill="#FAF5EC" opacity="0.65"/>
      <circle cx="65" cy="70" r="9.4" fill="var(--berry)" stroke="var(--ink)" stroke-width="1.25"/>
      <circle cx="62" cy="66.5" r="1.8" fill="#FAF5EC" opacity="0.65"/>
      <circle cx="81" cy="83" r="9.8" fill="var(--berry)" stroke="var(--ink)" stroke-width="1.25"/>
      <circle cx="78" cy="79.5" r="1.9" fill="#FAF5EC" opacity="0.65"/>
    </g>
  </svg>`;
}

export const DOCK_ICONS = {
  daily: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2.5 19 8 19 16 12 21.5 5 16 5 8"/><polygon points="12 6.5 15.5 9.5 15.5 14.5 12 17.5 8.5 14.5 8.5 9.5"/></svg>`,
  sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/></svg>`,
  moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.2 14.8A8.2 8.2 0 0 1 9.2 3.8a8.3 8.3 0 1 0 11 11Z"/></svg>`,
  soundOn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2.5 9 2.5 15 6 15 11 19 11 5"/><path d="M15.5 8.8a4.8 4.8 0 0 1 0 6.4"/><path d="M18.6 6.2a8.5 8.5 0 0 1 0 11.6"/></svg>`,
  soundOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2.5 9 2.5 15 6 15 11 19 11 5"/><line x1="21" y1="9" x2="15.5" y2="15"/><line x1="15.5" y1="9" x2="21" y2="15"/></svg>`,
  archive: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.2"/><circle cx="12" cy="9.2" r="3.1"/><path d="M5.9 18.8C7.3 15.8 9.4 14.5 12 14.5s4.7 1.3 6.1 4.3"/></svg>`,
  trophy: `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="20 4 31 13 31 27 20 36 9 27 9 13" fill="currentColor" fill-opacity="0.14"/><polygon points="20 10 26 15 26 25 20 30 14 25 14 15"/></svg>`,
};
