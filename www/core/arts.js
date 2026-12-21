// Ilustraciones SVG descriptivas para cada juego (sin texto innecesario)
const ARTS = {
  roomsort: `
    <svg viewBox="0 0 220 220" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="24" y="132" width="172" height="54" rx="14" fill="#E66E5A" fill-opacity="0.18" stroke="#E66E5A" stroke-width="3"/>
      <rect x="34" y="64" width="68" height="58" rx="12" fill="#E66E5A" fill-opacity="0.26" stroke="#E66E5A" stroke-width="2.5"/>
      <rect x="118" y="64" width="68" height="58" rx="12" fill="#4D9BE6" fill-opacity="0.24" stroke="#4D9BE6" stroke-width="2.5"/>
      <circle cx="68" cy="93" r="14" fill="#E66E5A"/>
      <rect x="138" y="79" width="28" height="28" rx="7" fill="#4D9BE6"/>
      <circle cx="72" cy="159" r="12" fill="#E66E5A"/>
      <rect x="102" y="147" width="24" height="24" rx="6" fill="#EEAB3F"/>
      <polygon points="156,146 170,171 142,171" fill="#34D399"/>
    </svg>`,

  blockblast: `
    <svg viewBox="0 0 220 220" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="32" y="32" width="156" height="156" rx="18" fill="#4D9BE6" fill-opacity="0.10" stroke="currentColor" stroke-opacity="0.16" stroke-width="2"/>
      <g>
        <rect x="44" y="44" width="30" height="30" rx="7" fill="#4D9BE6"/>
        <rect x="78" y="44" width="30" height="30" rx="7" fill="#4D9BE6"/>
        <rect x="44" y="78" width="30" height="30" rx="7" fill="#4D9BE6"/>
        <rect x="112" y="78" width="30" height="30" rx="7" fill="#EEAB3F"/>
        <rect x="146" y="78" width="30" height="30" rx="7" fill="#EEAB3F"/>
        <rect x="146" y="112" width="30" height="30" rx="7" fill="#EEAB3F"/>
        <rect x="44" y="146" width="30" height="30" rx="7" fill="#34D399"/>
        <rect x="78" y="146" width="30" height="30" rx="7" fill="#34D399"/>
        <rect x="112" y="146" width="30" height="30" rx="7" fill="#34D399"/>
        <rect x="146" y="146" width="30" height="30" rx="7" fill="#34D399" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="2"/>
      </g>
    </svg>`,

  busjam: `
    <svg viewBox="0 0 220 220" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="28" y="44" width="164" height="28" rx="14" fill="currentColor" fill-opacity="0.08"/>
      <circle cx="58" cy="58" r="9" fill="#EEAB3F"/>
      <circle cx="84" cy="58" r="9" fill="#EEAB3F"/>
      <circle cx="110" cy="58" r="9" fill="#4D9BE6"/>
      <circle cx="136" cy="58" r="9" fill="#E66E5A"/>
      <circle cx="162" cy="58" r="9" fill="#34D399"/>
      <rect x="40" y="94" width="102" height="44" rx="12" fill="#EEAB3F"/>
      <rect x="52" y="102" width="22" height="16" rx="4" fill="#0B0F14" fill-opacity="0.35"/>
      <rect x="80" y="102" width="22" height="16" rx="4" fill="#0B0F14" fill-opacity="0.35"/>
      <rect x="108" y="102" width="22" height="16" rx="4" fill="#0B0F14" fill-opacity="0.35"/>
      <circle cx="64" cy="138" r="9" fill="#1E293B" stroke="#F8FAFC" stroke-width="2.5"/>
      <circle cx="118" cy="138" r="9" fill="#1E293B" stroke="#F8FAFC" stroke-width="2.5"/>
      <rect x="92" y="152" width="90" height="34" rx="10" fill="#4D9BE6"/>
      <rect x="104" y="159" width="24" height="12" rx="4" fill="#0B0F14" fill-opacity="0.35"/>
      <rect x="136" y="159" width="24" height="12" rx="4" fill="#0B0F14" fill-opacity="0.35"/>
    </svg>`,

  crossword: `
    <svg viewBox="0 0 220 220" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g stroke="currentColor" stroke-opacity="0.22" stroke-width="2">
        <rect x="34" y="76" width="36" height="36" rx="8" fill="#8E7CC3" fill-opacity="0.25"/>
        <rect x="74" y="76" width="36" height="36" rx="8" fill="#8E7CC3" fill-opacity="0.45"/>
        <rect x="114" y="76" width="36" height="36" rx="8" fill="#8E7CC3" fill-opacity="0.25"/>
        <rect x="154" y="76" width="36" height="36" rx="8" fill="#8E7CC3" fill-opacity="0.25"/>
        <rect x="74" y="36" width="36" height="36" rx="8" fill="#34D399" fill-opacity="0.25"/>
        <rect x="74" y="116" width="36" height="36" rx="8" fill="#34D399" fill-opacity="0.25"/>
        <rect x="74" y="156" width="36" height="36" rx="8" fill="#34D399" fill-opacity="0.25"/>
      </g>
      <text x="52" y="101" text-anchor="middle" fill="currentColor" font-size="20" font-weight="800" font-family="system-ui">S</text>
      <text x="92" y="101" text-anchor="middle" fill="currentColor" font-size="20" font-weight="800" font-family="system-ui">O</text>
      <text x="132" y="101" text-anchor="middle" fill="currentColor" font-size="20" font-weight="800" font-family="system-ui">L</text>
      <text x="172" y="101" text-anchor="middle" fill="currentColor" font-size="20" font-weight="800" font-family="system-ui">O</text>
      <text x="92" y="61" text-anchor="middle" fill="currentColor" font-size="20" font-weight="800" font-family="system-ui">D</text>
      <text x="92" y="141" text-anchor="middle" fill="currentColor" font-size="20" font-weight="800" font-family="system-ui">S</text>
      <text x="92" y="181" text-anchor="middle" fill="currentColor" font-size="20" font-weight="800" font-family="system-ui">O</text>
    </svg>`,

  sudoku: `
    <svg viewBox="0 0 220 220" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="34" y="34" width="152" height="152" rx="18" fill="#EB7A9E" fill-opacity="0.12" stroke="#EB7A9E" stroke-width="2.5"/>
      <line x1="85" y1="34" x2="85" y2="186" stroke="#EB7A9E" stroke-opacity="0.45" stroke-width="2"/>
      <line x1="135" y1="34" x2="135" y2="186" stroke="#EB7A9E" stroke-opacity="0.45" stroke-width="2"/>
      <line x1="34" y1="85" x2="186" y2="85" stroke="#EB7A9E" stroke-opacity="0.45" stroke-width="2"/>
      <line x1="34" y1="135" x2="186" y2="135" stroke="#EB7A9E" stroke-opacity="0.45" stroke-width="2"/>
      <rect x="88" y="88" width="44" height="44" rx="8" fill="#EB7A9E" fill-opacity="0.28"/>
      <text x="60" y="69" text-anchor="middle" fill="currentColor" font-size="24" font-weight="800" font-family="system-ui">4</text>
      <text x="160" y="69" text-anchor="middle" fill="currentColor" font-size="24" font-weight="800" font-family="system-ui">9</text>
      <text x="110" y="119" text-anchor="middle" fill="#EB7A9E" font-size="26" font-weight="900" font-family="system-ui">7</text>
      <text x="60" y="169" text-anchor="middle" fill="currentColor" font-size="24" font-weight="800" font-family="system-ui">2</text>
      <text x="110" y="169" text-anchor="middle" fill="currentColor" font-size="24" font-weight="800" font-family="system-ui">5</text>
    </svg>`,

  flow: `
    <svg viewBox="0 0 220 220" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="30" y="30" width="160" height="160" rx="22" fill="#34D399" fill-opacity="0.09" stroke="currentColor" stroke-opacity="0.14" stroke-width="2"/>
      <path d="M62 62 H110 V110 H158" stroke="#34D399" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M62 110 V158 H158" stroke="#4D9BE6" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M158 62 V80" stroke="#E66E5A" stroke-width="14" stroke-linecap="round"/>
      <circle cx="62" cy="62" r="14" fill="#34D399"/>
      <circle cx="158" cy="110" r="14" fill="#34D399"/>
      <circle cx="62" cy="110" r="14" fill="#4D9BE6"/>
      <circle cx="158" cy="158" r="14" fill="#4D9BE6"/>
      <circle cx="158" cy="62" r="14" fill="#E66E5A"/>
      <circle cx="110" cy="158" r="10" fill="#EEAB3F"/>
    </svg>`,

  tinyride: `
    <svg viewBox="0 0 220 220" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M24 166 Q110 156 196 108 L196 184 L24 184 Z" fill="#E07A35" fill-opacity="0.22"/>
      <path d="M24 166 Q110 156 196 108" stroke="#E07A35" stroke-width="4" stroke-linecap="round"/>
      <g transform="translate(96, 86) rotate(-18)">
        <rect x="0" y="14" width="54" height="20" rx="8" fill="#E07A35"/>
        <rect x="10" y="2" width="28" height="16" rx="6" fill="#F8FAFC" fill-opacity="0.85"/>
        <circle cx="13" cy="34" r="8" fill="#1E293B" stroke="#F8FAFC" stroke-width="2.5"/>
        <circle cx="41" cy="34" r="8" fill="#1E293B" stroke="#F8FAFC" stroke-width="2.5"/>
      </g>
      <circle cx="64" cy="96" r="11" fill="#EEAB3F"/>
      <circle cx="158" cy="54" r="11" fill="#EEAB3F"/>
      <circle cx="184" cy="70" r="9" fill="#EEAB3F" fill-opacity="0.7"/>
    </svg>`,

  nutsort: `
    <svg viewBox="0 0 220 220" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="28" y="168" width="164" height="14" rx="7" fill="currentColor" fill-opacity="0.22"/>
      <rect x="55" y="64" width="12" height="106" rx="6" fill="currentColor" fill-opacity="0.32"/>
      <rect x="104" y="64" width="12" height="106" rx="6" fill="currentColor" fill-opacity="0.32"/>
      <rect x="153" y="64" width="12" height="106" rx="6" fill="currentColor" fill-opacity="0.32"/>
      <rect x="40" y="140" width="42" height="18" rx="6" fill="#4D9BE6"/>
      <rect x="40" y="116" width="42" height="18" rx="6" fill="#4D9BE6"/>
      <rect x="40" y="92" width="42" height="18" rx="6" fill="#EEAB3F"/>
      <rect x="89" y="140" width="42" height="18" rx="6" fill="#E66E5A"/>
      <rect x="89" y="116" width="42" height="18" rx="6" fill="#34D399"/>
      <rect x="138" y="140" width="42" height="18" rx="6" fill="#34D399"/>
      <rect x="138" y="54" width="42" height="18" rx="6" fill="#EEAB3F"/>
    </svg>`,

  bear3d: `
    <svg viewBox="0 0 220 220" fill="none" xmlns="http://www.w3.org/2000/svg">
      <polygon points="110,136 184,158 110,184 36,158" fill="#34D399" fill-opacity="0.35" stroke="#34D399" stroke-width="2.5"/>
      <polygon points="36,158 110,184 110,196 36,170" fill="#92400E" fill-opacity="0.65"/>
      <polygon points="184,158 110,184 110,196 184,170" fill="#78350F" fill-opacity="0.8"/>
      <rect x="84" y="66" width="52" height="48" rx="12" fill="#C07B3A"/>
      <circle cx="88" cy="64" r="11" fill="#C07B3A"/>
      <circle cx="132" cy="64" r="11" fill="#C07B3A"/>
      <rect x="97" y="88" width="26" height="18" rx="8" fill="#FDE68A"/>
      <circle cx="110" cy="94" r="4" fill="#1E293B"/>
      <circle cx="98" cy="82" r="3.5" fill="#1E293B"/>
      <circle cx="122" cy="82" r="3.5" fill="#1E293B"/>
      <rect x="88" y="114" width="44" height="36" rx="10" fill="#A16227"/>
      <circle cx="164" cy="86" r="12" fill="#EEAB3F"/>
    </svg>`,

  ballescape: `
    <svg viewBox="0 0 220 220" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M110 30 A80 80 0 1 1 42 152" stroke="#8E7CC3" stroke-width="10" stroke-linecap="round"/>
      <path d="M164 110 A54 54 0 1 1 82 64" stroke="#4D9BE6" stroke-width="10" stroke-linecap="round"/>
      <path d="M110 80 A30 30 0 1 1 84 125" stroke="#34D399" stroke-width="9" stroke-linecap="round"/>
      <circle cx="110" cy="110" r="11" fill="#EEAB3F"/>
      <circle cx="62" cy="158" r="7" fill="#EEAB3F" fill-opacity="0.45"/>
    </svg>`,

  wow: `
    <svg viewBox="0 0 220 220" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="50" y="34" width="32" height="32" rx="8" fill="#34D399" fill-opacity="0.25" stroke="#34D399" stroke-width="2"/>
      <rect x="94" y="34" width="32" height="32" rx="8" fill="#34D399" fill-opacity="0.25" stroke="#34D399" stroke-width="2"/>
      <rect x="138" y="34" width="32" height="32" rx="8" fill="#34D399" fill-opacity="0.25" stroke="#34D399" stroke-width="2"/>
      <circle cx="110" cy="138" r="54" fill="currentColor" fill-opacity="0.06" stroke="currentColor" stroke-opacity="0.18" stroke-width="2"/>
      <path d="M110 100 L78 152 L142 152 Z" stroke="#34D399" stroke-width="6" stroke-linejoin="round" fill="none"/>
      <circle cx="110" cy="100" r="15" fill="#34D399"/>
      <circle cx="78" cy="152" r="15" fill="#34D399"/>
      <circle cx="142" cy="152" r="15" fill="#34D399"/>
      <text x="110" y="106" text-anchor="middle" fill="#0B0F14" font-size="16" font-weight="900" font-family="system-ui">M</text>
      <text x="78" y="158" text-anchor="middle" fill="#0B0F14" font-size="16" font-weight="900" font-family="system-ui">A</text>
      <text x="142" y="158" text-anchor="middle" fill="#0B0F14" font-size="16" font-weight="900" font-family="system-ui">R</text>
    </svg>`,

  snake: `
    <svg viewBox="0 0 220 220" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="28" y="28" width="164" height="164" rx="22" fill="#A9D751" fill-opacity="0.22" stroke="#1E7A56" stroke-opacity="0.3" stroke-width="2.5"/>
      <path d="M58 152 H122 Q144 152 144 130 V106 Q144 86 122 86 H90 Q70 86 70 66" stroke="#1E7A56" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="70" cy="64" r="14" fill="#1E7A56"/>
      <circle cx="64" cy="59" r="3.6" fill="#FFFFFF"/>
      <circle cx="76" cy="59" r="3.6" fill="#FFFFFF"/>
      <circle cx="64.5" cy="58.5" r="1.8" fill="#111827"/>
      <circle cx="76.5" cy="58.5" r="1.8" fill="#111827"/>
      <circle cx="154" cy="64" r="14" fill="#E64E4A"/>
      <circle cx="150" cy="59" r="4" fill="#FF9B95"/>
      <ellipse cx="158" cy="48" rx="6" ry="3.2" transform="rotate(-25 158 48)" fill="#2E9E5B"/>
    </svg>`,

  nonogram: `
    <svg viewBox="0 0 220 220" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="34" y="34" width="152" height="152" rx="16" fill="#2D7FA8" fill-opacity="0.10" stroke="currentColor" stroke-opacity="0.18" stroke-width="2"/>
      <g fill="#2D7FA8">
        <rect x="78" y="54" width="24" height="24" rx="5"/>
        <rect x="134" y="54" width="24" height="24" rx="5"/>
        <rect x="50" y="82" width="24" height="24" rx="5"/>
        <rect x="78" y="82" width="24" height="24" rx="5"/>
        <rect x="106" y="82" width="24" height="24" rx="5"/>
        <rect x="134" y="82" width="24" height="24" rx="5"/>
        <rect x="162" y="82" width="14" height="24" rx="4" fill-opacity="0.5"/>
        <rect x="78" y="110" width="24" height="24" rx="5"/>
        <rect x="106" y="110" width="24" height="24" rx="5"/>
        <rect x="134" y="110" width="24" height="24" rx="5"/>
        <rect x="106" y="138" width="24" height="24" rx="5"/>
      </g>
      <path d="M56 144 L68 156 M68 144 L56 156" stroke="#C94A4A" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
    </svg>`,

  wordsearch: `
    <svg viewBox="0 0 220 220" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="32" y="32" width="156" height="156" rx="18" fill="#8E7CC3" fill-opacity="0.12" stroke="currentColor" stroke-opacity="0.16" stroke-width="2"/>
      <rect x="46" y="62" width="128" height="32" rx="16" fill="#249A6C" fill-opacity="0.28"/>
      <rect x="66" y="124" width="108" height="30" rx="15" transform="rotate(-38 120 139)" fill="#C89333" fill-opacity="0.28"/>
      <g fill="currentColor" font-family="system-ui" font-weight="800" font-size="18" text-anchor="middle">
        <text x="64" y="84">S</text><text x="95" y="84">O</text><text x="126" y="84">P</text><text x="157" y="84">A</text>
        <text x="64" y="118">L</text><text x="95" y="118">U</text><text x="126" y="118">Z</text><text x="157" y="118">R</text>
        <text x="64" y="152">E</text><text x="95" y="152">M</text><text x="126" y="152">A</text><text x="157" y="152">S</text>
      </g>
    </svg>`,

  minesweeper: `
    <svg viewBox="0 0 220 220" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="32" y="32" width="156" height="156" rx="18" fill="#B85C42" fill-opacity="0.12" stroke="currentColor" stroke-opacity="0.18" stroke-width="2"/>
      <g stroke="currentColor" stroke-opacity="0.16" stroke-width="1.5">
        <rect x="48" y="48" width="38" height="38" rx="7" fill="#E66E5A" fill-opacity="0.16"/>
        <rect x="91" y="48" width="38" height="38" rx="7" fill="currentColor" fill-opacity="0.06"/>
        <rect x="134" y="48" width="38" height="38" rx="7" fill="currentColor" fill-opacity="0.12"/>
        <rect x="48" y="91" width="38" height="38" rx="7" fill="currentColor" fill-opacity="0.06"/>
        <rect x="91" y="91" width="38" height="38" rx="7" fill="#C94A4A" fill-opacity="0.22"/>
        <rect x="134" y="91" width="38" height="38" rx="7" fill="currentColor" fill-opacity="0.06"/>
        <rect x="48" y="134" width="38" height="38" rx="7" fill="currentColor" fill-opacity="0.12"/>
        <rect x="91" y="134" width="38" height="38" rx="7" fill="currentColor" fill-opacity="0.06"/>
        <rect x="134" y="134" width="38" height="38" rx="7" fill="currentColor" fill-opacity="0.12"/>
      </g>
      <!-- Bandera -->
      <path d="M62 77 V56 L77 62 L62 68" fill="#DC2626" stroke="#7F1D1D" stroke-width="2" stroke-linejoin="round"/>
      <!-- Mina central -->
      <circle cx="110" cy="110" r="10" fill="#1F2937"/>
      <path d="M110 95 V125 M95 110 H125 M99 99 L121 121 M121 99 L99 121" stroke="#1F2937" stroke-width="3" stroke-linecap="round"/>
      <circle cx="107" cy="107" r="2.6" fill="#F8FAFC"/>
      <!-- Números -->
      <g font-family="system-ui" font-weight="900" font-size="18" text-anchor="middle">
        <text x="110" y="73" fill="#2563EB">1</text>
        <text x="67" y="116" fill="#16A34A">2</text>
        <text x="153" y="116" fill="#DC2626">3</text>
        <text x="110" y="159" fill="#2563EB">1</text>
      </g>
    </svg>`,

  memotest: `
    <svg viewBox="0 0 220 220" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="26" y="28" width="168" height="164" rx="20" fill="#1E7A56" fill-opacity="0.10" stroke="currentColor" stroke-opacity="0.16" stroke-width="2"/>
      <!-- Fila 1: Izquierda (volteada - rupia esmeralda) -->
      <rect x="40" y="44" width="42" height="58" rx="9" fill="#FAF6EE" stroke="#249A6C" stroke-width="2.5"/>
      <polygon points="61,58 71,67 71,79 61,88 51,79 51,67" fill="#249A6C" stroke="#0F4731" stroke-width="1.5" stroke-linejoin="round"/>
      <polygon points="61,63 66,69 66,77 61,83 56,77 56,69" fill="#69E6B8" fill-opacity="0.6"/>
      <!-- Fila 1: Centro (boca abajo) -->
      <rect x="89" y="44" width="42" height="58" rx="9" fill="#1E7A56" stroke="#0F4731" stroke-width="2"/>
      <rect x="95" y="50" width="30" height="46" rx="5" fill="none" stroke="#8AF4CE" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="3 3"/>
      <polygon points="110,64 117,73 110,82 103,73" fill="#69E6B8" fill-opacity="0.72"/>
      <!-- Fila 1: Derecha (volteada - rupia esmeralda, par/trío) -->
      <rect x="138" y="44" width="42" height="58" rx="9" fill="#FAF6EE" stroke="#249A6C" stroke-width="2.5"/>
      <polygon points="159,58 169,67 169,79 159,88 149,79 149,67" fill="#249A6C" stroke="#0F4731" stroke-width="1.5" stroke-linejoin="round"/>
      <polygon points="159,63 164,69 164,77 159,83 154,77 154,69" fill="#69E6B8" fill-opacity="0.6"/>
      <!-- Fila 2: Izquierda (boca abajo) -->
      <rect x="40" y="114" width="42" height="58" rx="9" fill="#1E7A56" stroke="#0F4731" stroke-width="2"/>
      <rect x="46" y="120" width="30" height="46" rx="5" fill="none" stroke="#8AF4CE" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="3 3"/>
      <polygon points="61,134 68,143 61,152 54,143" fill="#69E6B8" fill-opacity="0.72"/>
      <!-- Fila 2: Centro (volteada - rupia esmeralda completando trío) -->
      <rect x="89" y="114" width="42" height="58" rx="9" fill="#FAF6EE" stroke="#249A6C" stroke-width="2.5"/>
      <polygon points="110,128 120,137 120,149 110,158 100,149 100,137" fill="#249A6C" stroke="#0F4731" stroke-width="1.5" stroke-linejoin="round"/>
      <polygon points="110,133 115,139 115,147 110,153 105,147 105,139" fill="#69E6B8" fill-opacity="0.6"/>
      <!-- Fila 2: Derecha (boca abajo) -->
      <rect x="138" y="114" width="42" height="58" rx="9" fill="#1E7A56" stroke="#0F4731" stroke-width="2"/>
      <rect x="144" y="120" width="30" height="46" rx="5" fill="none" stroke="#8AF4CE" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="3 3"/>
      <polygon points="159,134 166,143 159,152 152,143" fill="#69E6B8" fill-opacity="0.72"/>
      <!-- Destellos esmeralda y dorados -->
      <polygon points="35,40 37.5,46 43.5,48.5 37.5,51 35,57 32.5,51 26.5,48.5 32.5,46" fill="#34D399" stroke="#0F4731" stroke-width="0.9"/>
      <polygon points="184,36 186.5,42 192.5,44.5 186.5,47 184,53 181.5,47 175.5,44.5 181.5,42" fill="#EEAB3F" stroke="#7C530A" stroke-width="0.9"/>
      <polygon points="131,170 133,174.5 137.5,176.5 133,178.5 131,183 129,178.5 124.5,176.5 129,174.5" fill="#34D399" stroke="#0F4731" stroke-width="0.8"/>
    </svg>`,
};

export function getGameArtSvg(id) {
  return ARTS[id] || ARTS.flow;
}
