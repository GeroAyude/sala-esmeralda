import { sfx } from "../core/audio.js";
import { hashSeed, mulberry32, shuffleWithRng } from "../core/rng.js";
import { consumeHintToken, getEquipped, getHintTokens, markLevelDone, spendRupees } from "../core/storage.js";
import { getNutSortPalette } from "../core/rupees.js";
import { renderLevelStrip, showToast, showVictory } from "../core/hub.js";

const NUT_COLORS = [
  { id: 0, bg: "#E66E5A", hi: "#F4A395", name: "Coral" },
  { id: 1, bg: "#4D9BE6", hi: "#8CC2F5", name: "Celeste" },
  { id: 2, bg: "#42B883", hi: "#7ED9AF", name: "Menta" },
  { id: 3, bg: "#EEAB3F", hi: "#F6CB80", name: "Dorado" },
  { id: 4, bg: "#8E7CC3", hi: "#BAADE0", name: "Lila" },
  { id: 5, bg: "#EB7A9E", hi: "#F5AEC6", name: "Rosa" },
  { id: 6, bg: "#2B5876", hi: "#5E8CAE", name: "Marino" },
  { id: 7, bg: "#D96B27", hi: "#EE9E6C", name: "Naranja" },
  { id: 8, bg: "#5E9E3E", hi: "#8FC472", name: "Oliva" },
];

const BENCH_NAMES = [
  "Mesa de Tuercas",
  "Caja de Herramientas",
  "Estante Metálico",
  "Banco de Color",
  "Tornillería Rápida",
  "Orden Industrial",
  "Torre Perfecta",
  "Taller Preciso",
];

const CAP = 4;

export function isBoltSolved(bolt) {
  return bolt.length === CAP && bolt.every((v) => v === bolt[0]);
}

export function isAllSolved(bolts) {
  return bolts.every((b) => b.length === 0 || isBoltSolved(b));
}

export function canMoveNut(src, dst) {
  if (!src.length || isBoltSolved(src)) return false;
  if (dst.length >= CAP) return false;
  if (dst.length === 0) return true;
  return dst[dst.length - 1] === src[src.length - 1];
}

// Verificador DFS con memorización canónica (orden de tornillos irrelevante)
export function isNutSortSolvable(initialBolts, maxVisited = 6500) {
  const visited = new Set();
  let steps = 0;

  function canon(bolts) {
    return bolts.map((b) => b.join(",")).sort().join("|");
  }

  function dfs(bolts) {
    if (isAllSolved(bolts)) return true;
    const key = canon(bolts);
    if (visited.has(key)) return false;
    visited.add(key);
    if (++steps > maxVisited) return false;

    const moves = [];
    let usedEmpty = false;
    for (let i = 0; i < bolts.length; i++) {
      const s = bolts[i];
      if (!s.length || isBoltSolved(s)) continue;
      const top = s[s.length - 1];
      const allSameInSrc = s.every((v) => v === top);
      usedEmpty = false;
      for (let j = 0; j < bolts.length; j++) {
        if (i === j) continue;
        const d = bolts[j];
        if (!canMoveNut(s, d)) continue;
        if (d.length === 0) {
          if (allSameInSrc) continue; // inútil mover un palo monocromo a otro vacío
          if (usedEmpty) continue;
          usedEmpty = true;
        }
        // Puntuar heurísticamente: completar o juntar colores tiene máxima prioridad
        let score = 0;
        if (d.length > 0) score += 10 + d.length * 3;
        moves.push({ i, j, score });
      }
    }
    moves.sort((a, b) => b.score - a.score);

    for (const m of moves) {
      const next = bolts.map((b) => [...b]);
      const color = next[m.i][next[m.i].length - 1];
      while (
        next[m.i].length > 0 &&
        next[m.i][next[m.i].length - 1] === color &&
        next[m.j].length < CAP
      ) {
        next[m.j].push(next[m.i].pop());
      }
      if (dfs(next)) return true;
    }
    return false;
  }

  return dfs(initialBolts);
}

function findNutSortHintMove(initialBolts, maxVisited = 2200) {
  const visited = new Set();
  let firstStep = null;

  function collectMoves(bolts) {
    const moves = [];
    for (let i = 0; i < bolts.length; i++) {
      const s = bolts[i];
      if (!s.length || isBoltSolved(s)) continue;
      const top = s[s.length - 1];
      const allSame = s.every((v) => v === top);
      let usedEmpty = false;
      for (let j = 0; j < bolts.length; j++) {
        if (i === j) continue;
        const d = bolts[j];
        if (d.length >= CAP) continue;
        if (d.length === 0) {
          if (allSame || usedEmpty) continue;
          usedEmpty = true;
        } else if (d[d.length - 1] !== top) {
          continue;
        }
        let score = 0;
        if (d.length > 0) score += 10 + d.length * 3;
        moves.push({ i, j, score });
      }
    }
    moves.sort((a, b) => b.score - a.score);
    return moves;
  }

  function dfs(bolts, depth) {
    if (isAllSolved(bolts)) return true;
    if (visited.size >= maxVisited || depth > 42) return false;
    const key = bolts.map((b) => b.join(",")).sort().join("|");
    if (visited.has(key)) return false;
    visited.add(key);

    const moves = collectMoves(bolts);
    for (const m of moves) {
      const next = bolts.map((b) => [...b]);
      const color = next[m.i][next[m.i].length - 1];
      while (
        next[m.i].length > 0 &&
        next[m.i][next[m.i].length - 1] === color &&
        next[m.j].length < CAP
      ) {
        next[m.j].push(next[m.i].pop());
      }
      if (dfs(next, depth + 1)) {
        if (depth === 0) firstStep = { from: m.i, to: m.j };
        return true;
      }
    }
    return false;
  }

  if (dfs(initialBolts, 0) && firstStep) return firstStep;
  const fallback = collectMoves(initialBolts);
  return fallback.length ? { from: fallback[0].i, to: fallback[0].j } : null;
}

export function getLevel(idx) {
  const numColors =
    idx < 2 ? 3 :
    idx < 8 ? 4 :
    idx < 20 ? 5 :
    idx < 45 ? 6 :
    idx < 85 ? 7 :
    idx < 140 ? 8 : 9;

  const emptyCount = 2;
  const mysteryCount = idx >= 24 ? Math.min(4, 1 + Math.floor((idx - 24) / 20)) : 0;

  for (let attempt = 0; attempt < 40; attempt++) {
    const rng = mulberry32(hashSeed("nutsort", idx, attempt));
    const palette = shuffleWithRng(NUT_COLORS, rng).slice(0, numColors);
    const pool = [];
    for (const col of palette) {
      for (let k = 0; k < CAP; k++) pool.push(col.id);
    }
    const mixed = shuffleWithRng(pool, rng);
    const bolts = [];
    for (let b = 0; b < numColors; b++) {
      bolts.push(mixed.slice(b * CAP, (b + 1) * CAP));
    }
    for (let e = 0; e < emptyCount; e++) bolts.push([]);

    // Evitar que algún tornillo arranque ya resuelto de entrada
    if (bolts.some((b) => b.length === CAP && b.every((v) => v === b[0]))) continue;
    if (!isNutSortSolvable(bolts)) continue;

    // Seleccionar qué posiciones inferiores quedan ocultas ("?") al comienzo
    const mystery = Array.from({ length: bolts.length }, () => []);
    if (mysteryCount > 0) {
      let hiddenLeft = mysteryCount;
      const candPos = [];
      for (let bi = 0; bi < numColors; bi++) {
        for (let slot = 0; slot <= 1; slot++) candPos.push([bi, slot]);
      }
      for (const [bi, slot] of shuffleWithRng(candPos, rng)) {
        if (hiddenLeft <= 0) break;
        mystery[bi][slot] = true;
        hiddenLeft--;
      }
    }

    return {
      name: BENCH_NAMES[idx % BENCH_NAMES.length],
      bolts,
      mystery,
      palette,
    };
  }

  // Fallback determinista limpio
  const fallback = [[0, 1, 2, 0], [1, 2, 0, 1], [2, 0, 1, 2], [], []];
  return {
    name: BENCH_NAMES[idx % BENCH_NAMES.length],
    bolts: fallback,
    mystery: fallback.map(() => []),
    palette: NUT_COLORS.slice(0, 3),
  };
}

export function mountNutSort(ctx) {
  let lvlIdx = Math.max(0, ctx.initialLevel || 0);
  let activeLvl = null;
  let bolts = [];
  let hidden = [];
  let selectedBolt = null;
  let extraUsed = false;
  let moves = 0;
  let history = [];
  let activeFlights = [];

  function clearFlights() {
    for (const f of activeFlights) {
      try {
        f.anim?.cancel();
      } catch {
        // ignore
      }
      f.ghost?.remove();
      if (f.targetEl) f.targetEl.style.visibility = "";
    }
    activeFlights = [];
  }

  function initLevel(idx) {
    clearFlights();
    lvlIdx = Math.max(0, idx);
    activeLvl = getLevel(lvlIdx);
    bolts = activeLvl.bolts.map((b) => [...b]);
    hidden = activeLvl.bolts.map((b, bi) => b.map((_, si) => Boolean(activeLvl.mystery[bi]?.[si])));
    selectedBolt = null;
    extraUsed = false;
    moves = 0;
    history = [];
    ctx.setMeta(`Nivel ${lvlIdx + 1}: ${activeLvl.name}`);
    render();
  }

  function revealExposed() {
    let revealedCount = 0;
    for (let bi = 0; bi < bolts.length; bi++) {
      const len = bolts[bi].length;
      if (len > 0 && hidden[bi][len - 1]) {
        hidden[bi][len - 1] = false;
        revealedCount++;
      }
    }
    return revealedCount;
  }

  function tapBolt(bi) {
    if (isAllSolved(bolts)) return;
    clearFlights();
    const target = bolts[bi];
    if (selectedBolt === null) {
      if (!target.length) return;
      if (isBoltSolved(target)) {
        sfx.tap();
        showToast("Ese tornillo ya está completo ✓");
        return;
      }
      selectedBolt = bi;
      sfx.tap();
      render();
      return;
    }

    if (selectedBolt === bi) {
      selectedBolt = null;
      sfx.tap();
      render();
      return;
    }

    const srcIdx = selectedBolt;
    const src = bolts[srcIdx];
    if (!canMoveNut(src, target)) {
      sfx.error();
      showToast("Solo podés apilar sobre mismo color o tornillo libre");
      selectedBolt = null;
      render();
      return;
    }

    // Medir geometría antes de mutar el DOM para animar el vuelo al palo destino
    const benchBefore = ctx.body.querySelector(".ns-bench");
    const boltElsBefore = benchBefore ? benchBefore.querySelectorAll(".ns-bolt") : [];
    const srcElBefore = boltElsBefore[srcIdx];
    const dstElBefore = boltElsBefore[bi];
    const srcNutElsBefore = srcElBefore ? Array.from(srcElBefore.querySelectorAll(".ns-nut")) : [];
    const srcRodRect = srcElBefore?.querySelector(".ns-rod")?.getBoundingClientRect() || null;
    const dstRodRect = dstElBefore?.querySelector(".ns-rod")?.getBoundingClientRect() || null;

    history.push(JSON.parse(JSON.stringify({ bolts, hidden, extraUsed, moves })));
    const color = src[src.length - 1];
    const startRects = [];
    let movedCount = 0;
    while (
      src.length > 0 &&
      src[src.length - 1] === color &&
      !hidden[srcIdx][src.length - 1] &&
      target.length < CAP
    ) {
      const nutEl = srcNutElsBefore[src.length - 1];
      if (nutEl) startRects.push(nutEl.getBoundingClientRect());
      src.pop();
      hidden[srcIdx].pop();
      target.push(color);
      hidden[bi].push(false);
      movedCount++;
    }
    moves++;
    const revealedNow = revealExposed();
    selectedBolt = null;

    if (movedCount > 0) {
      if (isBoltSolved(target)) sfx.clear(2);
      else sfx.note(moves);
      if (revealedNow > 0) showToast("✨ ¡Tuerca sorpresa revelada!");
    }
    render();

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const canAnimate =
      !reducedMotion &&
      movedCount > 0 &&
      startRects.length === movedCount &&
      srcRodRect &&
      dstRodRect &&
      typeof Element.prototype.animate === "function";

    const checkVictory = () => {
      if (isAllSolved(bolts)) {
        markLevelDone("nutsort", lvlIdx, ctx.isDaily);
        showVictory({
          emoji: "🔩",
          title: `¡Nivel ${lvlIdx + 1} ordenado!`,
          msg: `${activeLvl.name}: resuelto en ${moves} movimientos.`,
          nextLabel: "Siguiente nivel →",
          onNext: () => initLevel(lvlIdx + 1),
          onHub: ctx.onExit,
        });
      }
    };

    if (!canAnimate) {
      checkVictory();
      return;
    }

    const benchAfter = ctx.body.querySelector(".ns-bench");
    const dstElAfter = benchAfter?.querySelectorAll(".ns-bolt")?.[bi];
    const dstNutEls = dstElAfter ? Array.from(dstElAfter.querySelectorAll(".ns-nut")) : [];
    const landedEls = dstNutEls.slice(dstNutEls.length - movedCount);
    if (landedEls.length !== movedCount) {
      checkVictory();
      return;
    }

    const skinId = getEquipped("nutsortSkin") || "classic";
    const activePal = getNutSortPalette(skinId) || NUT_COLORS;
    const pal = activePal[color % activePal.length];
    let pending = movedCount;

    for (let k = 0; k < movedCount; k++) {
      const sRect = startRects[k];
      const targetEl = landedEls[k];
      const eRect = targetEl.getBoundingClientRect();
      targetEl.style.visibility = "hidden";

      const ghost = document.createElement("div");
      ghost.className = "ns-nut ns-flying";
      ghost.dataset.nsSkin = skinId;
      ghost.style.width = `${sRect.width}px`;
      ghost.style.height = `${sRect.height}px`;
      ghost.style.left = `${sRect.left}px`;
      ghost.style.top = `${sRect.top}px`;
      ghost.style.backgroundColor = pal.bg;
      ghost.style.setProperty("--nut-hi", pal.hi);
      ghost.style.setProperty("--nut-bg", pal.bg);
      document.body.appendChild(ghost);

      const dx = eRect.left - sRect.left;
      const dy = eRect.top - sRect.top;
      const clearTopY = Math.min(srcRodRect.top, dstRodRect.top) - sRect.height - 10;
      const liftSrcY = Math.min(srcRodRect.top - sRect.height - 6, clearTopY) - sRect.top;
      const liftDstY = Math.min(dstRodRect.top - sRect.height - 6, clearTopY) - sRect.top;
      const arcTopY = Math.min(liftSrcY, liftDstY) - 8;

      const anim = ghost.animate(
        [
          { transform: "translate3d(0px, 0px, 0) scale(1.04)", offset: 0, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
          { transform: `translate3d(0px, ${liftSrcY}px, 0) scale(1.06)`, offset: 0.24, easing: "cubic-bezier(0.35, 0, 0.2, 1)" },
          { transform: `translate3d(${dx * 0.5}px, ${arcTopY}px, 0) scale(1.07)`, offset: 0.46, easing: "cubic-bezier(0.35, 0, 0.2, 1)" },
          { transform: `translate3d(${dx}px, ${liftDstY}px, 0) scale(1.05)`, offset: 0.68, easing: "cubic-bezier(0.4, 0, 0.85, 0.7)" },
          { transform: `translate3d(${dx}px, ${dy + 2}px, 0) scale(1.03, 0.95)`, offset: 0.93, easing: "ease-out" },
          { transform: `translate3d(${dx}px, ${dy}px, 0) scale(1, 1)`, offset: 1 },
        ],
        {
          duration: 245,
          delay: k * 42,
          fill: "forwards",
        }
      );

      const flight = { anim, ghost, targetEl };
      activeFlights.push(flight);

      anim.onfinish = () => {
        ghost.remove();
        targetEl.style.visibility = "";
        activeFlights = activeFlights.filter((f) => f !== flight);
        pending--;
        if (pending === 0) checkVictory();
      };
    }
  }

  function addExtraBolt() {
    if (extraUsed) {
      showToast("Ya agregaste el tornillo extra de este nivel");
      return;
    }
    history.push(JSON.parse(JSON.stringify({ bolts, hidden, extraUsed, moves })));
    extraUsed = true;
    bolts.push([]);
    hidden.push([]);
    selectedBolt = null;
    sfx.clear(1);
    render();
  }

  function render() {
    const body = ctx.body;
    body.innerHTML = "";

    renderLevelStrip(body, "nutsort", Infinity, lvlIdx, initLevel);

    const solvedCount = bolts.filter((b) => isBoltSolved(b)).length;
    const totalColorBolts = bolts.reduce((acc, b) => acc + b.length, 0) / CAP;
    const note = document.createElement("div");
    note.className = "game-note";
    note.textContent = `Tornillos: ${solvedCount}/${totalColorBolts} · Movs: ${moves} · Agrupá 4 por color`;
    body.appendChild(note);

    const skinId = getEquipped("nutsortSkin") || "classic";
    const bench = document.createElement("div");
    bench.className = "panel ns-bench";
    bench.dataset.nsSkin = skinId;
    if (bolts.length >= 9) bench.classList.add("dense");

    const srcBolt = selectedBolt !== null ? bolts[selectedBolt] : null;
    bolts.forEach((bolt, bi) => {
      const done = isBoltSolved(bolt);
      const isSel = selectedBolt === bi;
      const canDrop = srcBolt && bi !== selectedBolt && canMoveNut(srcBolt, bolt);
      const colBtn = document.createElement("button");
      colBtn.type = "button";
      colBtn.className = `ns-bolt ${isSel ? "selected" : ""} ${done ? "done" : ""} ${canDrop ? "can-drop" : ""}`;
      colBtn.setAttribute("aria-label", `Tornillo ${bi + 1}`);

      const rod = document.createElement("div");
      rod.className = "ns-rod";
      colBtn.appendChild(rod);

      if (done) {
        const cap = document.createElement("div");
        cap.className = "ns-cap";
        cap.textContent = "✓";
        colBtn.appendChild(cap);
      }

      const stack = document.createElement("div");
      stack.className = "ns-stack";
      bolt.forEach((colId, si) => {
        const nut = document.createElement("div");
        const isTop = si === bolt.length - 1;
        const isMys = hidden[bi]?.[si];
        const activePal = getNutSortPalette(getEquipped("nutsortSkin")) || NUT_COLORS;
        const pal = activePal[colId % activePal.length];
        nut.className = `ns-nut ${isSel && isTop ? "lifted" : ""} ${isMys ? "mystery" : ""}`;
        if (isMys) {
          nut.textContent = "?";
        } else {
          nut.style.backgroundColor = pal.bg;
          nut.style.setProperty("--nut-hi", pal.hi);
          nut.style.setProperty("--nut-bg", pal.bg);
          nut.style.backgroundImage = `linear-gradient(180deg, ${pal.hi} 0%, ${pal.bg} 72%)`;
        }
        stack.appendChild(nut);
      });
      colBtn.appendChild(stack);

      const base = document.createElement("div");
      base.className = "ns-base";
      colBtn.appendChild(base);

      colBtn.addEventListener("click", () => tapBolt(bi));
      bench.appendChild(colBtn);
    });

    body.appendChild(bench);

    const foot = document.createElement("div");
    foot.style.cssText = "display:flex;justify-content:center;";
    const extraBtn = document.createElement("button");
    extraBtn.type = "button";
    extraBtn.className = "chip";
    extraBtn.disabled = extraUsed;
    extraBtn.textContent = extraUsed ? "Tornillo extra en uso" : "+ Tornillo libre";
    extraBtn.addEventListener("click", addExtraBolt);
    foot.appendChild(extraBtn);
    body.appendChild(foot);
  }

  function giveHint() {
    if (isAllSolved(bolts)) return;
    const move = findNutSortHintMove(bolts);
    if (!move) {
      sfx.error();
      showToast("Sin movimientos útiles: probá Deshacer o + Tornillo libre");
      return;
    }
    const usedToken = consumeHintToken();
    if (!usedToken && !spendRupees(100)) {
      sfx.error();
      showToast("Necesitás 1 pista de la tienda o 100 rupias");
      return;
    }
    clearFlights();
    selectedBolt = move.from;
    showToast(usedToken ? `✦ Movimiento sugerido (quedan ${getHintTokens()} pistas)` : "✦ Movimiento sugerido (-100 rupias)");
    tapBolt(move.to);
  }

  ctx.setTools([
    {
      label: "✦",
      title: "Pista (usa 1 pista o 100 rupias)",
      onClick: giveHint,
    },
    {
      label: "↩",
      title: "Deshacer",
      onClick: () => {
        if (!history.length) return showToast("Nada para deshacer");
        clearFlights();
        const prev = history.pop();
        bolts = prev.bolts;
        hidden = prev.hidden;
        extraUsed = Boolean(prev.extraUsed);
        moves = Number(prev.moves || 0);
        selectedBolt = null;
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
  return () => clearFlights();
}
