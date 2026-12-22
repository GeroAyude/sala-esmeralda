import { ico } from "../core/icons.js";
import { sfx } from "../core/audio.js";
import { hashSeed, mulberry32 } from "../core/rng.js";
import { BEAR_HATS, RUPEE_SVG } from "../core/rupees.js";
import {
  addRupees,
  equipItem,
  getEquipped,
  getExtraState,
  getRupees,
  hasItem,
  isLevelDone,
  markLevelDone,
  setExtraState,
  unlockItem,
} from "../core/storage.js";
import { launchConfetti, renderLevelStrip, showToast, showVictory } from "../core/hub.js";

const BIOMES = [
  {
    name: "Cripta Esmeralda",
    sky: 0x0b1814,
    fog: 0x0e211b,
    stone: "#3e4e49",
    stoneDark: "#24302c",
    mortar: "#131c19",
    cap: "#4d665c",
    accent: "#28b87d",
    flame: 0x34e89e,
    light: 0xd9fff0,
    hemiGround: 0x162922,
  },
  {
    name: "Catacumbas de Basalto",
    sky: 0x0d1320,
    fog: 0x131d30,
    stone: "#3f4a5c",
    stoneDark: "#252d3b",
    mortar: "#111620",
    cap: "#52627a",
    accent: "#4da3ff",
    flame: 0x60a5fa,
    light: 0xdbeafe,
    hemiGround: 0x172033,
  },
  {
    name: "Ruinas de Ámbar",
    sky: 0x1a120c,
    fog: 0x261a12,
    stone: "#5e4c3d",
    stoneDark: "#3c2f25",
    mortar: "#1d1510",
    cap: "#755f4b",
    accent: "#e5a93c",
    flame: 0xffb347,
    light: 0xffedd5,
    hemiGround: 0x2b1d14,
  },
  {
    name: "Santuario Amatista",
    sky: 0x150e21,
    fog: 0x201533,
    stone: "#4e4163",
    stoneDark: "#302640",
    mortar: "#171122",
    cap: "#655580",
    accent: "#b57cff",
    flame: 0xd8b4fe,
    light: 0xf3e8ff,
    hemiGround: 0x221735,
  },
  {
    name: "Templo de Obsidiana",
    sky: 0x190f12,
    fog: 0x28171c,
    stone: "#4f3e42",
    stoneDark: "#302327",
    mortar: "#181012",
    cap: "#695157",
    accent: "#f26b4e",
    flame: 0xff7849,
    light: 0xffe4d6,
    hemiGround: 0x2c191e,
  },
];

const ARCHETYPE_NAMES = [
  "Ramas Bifurcadas",
  "Espiral Ascendente",
  "Terrazas en Zigzag",
  "Anillo de Islas",
];

function boxEdgeGap(a, b) {
  const dx = Math.max(0, Math.abs(a.x - b.x) - (a.w + b.w) * 0.5);
  const dz = Math.max(0, Math.abs(a.z - b.z) - (a.d + b.d) * 0.5);
  return Math.hypot(dx, dz);
}

function pointToPlatEdgeDist(x, z, p) {
  const dx = Math.max(0, Math.abs(x - p.x) - p.w * 0.5);
  const dz = Math.max(0, Math.abs(z - p.z) - p.d * 0.5);
  return Math.hypot(dx, dz);
}

function distForEdgeGap(fromPlat, ux, uz, w, d, targetGap) {
  let lo = 0;
  let hi = (fromPlat.w + w + fromPlat.d + d) * 0.5 + targetGap + 4;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) * 0.5;
    const cand = { x: fromPlat.x + ux * mid, z: fromPlat.z + uz * mid, w, d };
    if (boxEdgeGap(fromPlat, cand) < targetGap) lo = mid;
    else hi = mid;
  }
  return (lo + hi) * 0.5;
}

function heartSvg(state, size = 17) {
  if (state === "full") return ico("heart", size);
  if (state === "empty") return ico("heartOff", size);
  return `<svg class="ico" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6L12 20.5Z" fill="currentColor" stroke="none"/><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"/></svg>`;
}

export function getLevel(idx) {
  const rng = mulberry32(hashSeed("bear3d", idx));
  const biome = BIOMES[idx % BIOMES.length];
  const archetype = idx === 0 ? 0 : Math.floor(rng() * 4);
  const cageTarget = idx === 0 ? 2 : idx < 8 ? 3 : idx < 26 ? 4 : 5;
  const platforms = [];
  const coins = [];
  const enemies = [];
  const cages = [];
  const trees = [];
  const wizards = [];
  const bats = [];

  const canPlace = (cand, minClear = 1.0, ignore = null) => {
    for (const p of platforms) {
      if (ignore && ignore.has(p)) continue;
      if (boxEdgeGap(cand, p) < minClear) return false;
    }
    return true;
  };

  const makePlat = (x, z, w, d, topY, kind = "plat", h = 2.0) => ({
    x,
    y: topY - h * 0.5,
    z,
    w,
    h,
    d,
    topY,
    kind,
  });

  const stepFrom = (fromPlat, ang, w, d, desiredGap, dy, kind = "plat") => {
    const ux = Math.cos(ang);
    const uz = Math.sin(ang);
    const clampedGap = Math.max(1.75, Math.min(3.15, desiredGap));
    const clampedDy = Math.max(-1.4, Math.min(1.65, dy));
    const dist = distForEdgeGap(fromPlat, ux, uz, w, d, clampedGap);
    const nextTopY = Math.max(-0.6, fromPlat.topY + clampedDy);
    return makePlat(fromPlat.x + ux * dist, fromPlat.z + uz * dist, w, d, nextTopY, kind, kind === "goal" ? 2.4 : 2.0);
  };

  const tryPlaceCoverNear = (host, preferredAng) => {
    const angles = [preferredAng, preferredAng + Math.PI, preferredAng + Math.PI * 0.5, preferredAng - Math.PI * 0.5];
    for (const a of angles) {
      const ux = Math.cos(a);
      const uz = Math.sin(a);
      const dist = distForEdgeGap(host, ux, uz, 1.85, 1.85, 0.75);
      const cov = makePlat(host.x + ux * dist, host.z + uz * dist, 1.85, 1.85, host.topY + 1.65, "cover", 3.2);
      if (canPlace(cov, 0.55, new Set([host]))) {
        platforms.push(cov);
        return cov;
      }
    }
    return null;
  };

  const connectBridge = (a, b, stoneSize = 3.2, maxStones = 4) => {
    const gapAB = boxEdgeGap(a, b);
    if (gapAB <= 3.15 && Math.abs(b.topY - a.topY) <= 1.75) return true;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const centerDist = Math.hypot(dx, dz);
    if (centerDist < 4) return false;
    const ux = dx / centerDist;
    const uz = dz / centerDist;
    const rayExtent = (w, d) =>
      Math.min(
        Math.abs(ux) > 1e-6 ? (w * 0.5) / Math.abs(ux) : Infinity,
        Math.abs(uz) > 1e-6 ? (d * 0.5) / Math.abs(uz) : Infinity
      );
    const rA = rayExtent(a.w, a.d);
    const rB = rayExtent(b.w, b.d);
    const span = centerDist - rA - rB;
    if (span <= 1.0) return false;

    const candidateSizes = [stoneSize, Math.min(stoneSize, 2.9), 2.5];
    for (const sz of candidateSizes) {
      const stoneSpan = 2 * rayExtent(sz, sz);
      const minByDy = Math.max(1, Math.ceil(Math.abs(b.topY - a.topY) / 1.65) - 1);
      for (let count = minByDy; count <= maxStones; count++) {
        const eachGap = (span - count * stoneSpan) / (count + 1);
        if (eachGap < 0.9 || eachGap > 3.15) continue;
        const placed = [];
        let ok = true;
        for (let i = 1; i <= count; i++) {
          const distAlong = rA + eachGap * i + stoneSpan * (i - 0.5);
          const t = i / (count + 1);
          const stone = makePlat(a.x + ux * distAlong, a.z + uz * distAlong, sz, sz, a.topY + (b.topY - a.topY) * t, "plat", 2.0);
          if (!canPlace(stone, 0.75, new Set([...placed]))) {
            ok = false;
            break;
          }
          placed.push(stone);
        }
        if (!ok) continue;
        const chain = [a, ...placed, b];
        let validChain = true;
        for (let i = 0; i < chain.length - 1; i++) {
          if (boxEdgeGap(chain[i], chain[i + 1]) > 3.35) validChain = false;
          if (Math.abs(chain[i + 1].topY - chain[i].topY) > 1.8) validChain = false;
        }
        if (validChain) {
          placed.forEach((st) => {
            platforms.push(st);
            coins.push({ x: st.x, y: st.topY + 1.05, z: st.z });
          });
          return true;
        }
      }
    }
    return false;
  };

  const addGoal = (plat, dirX, dirZ) => {
    cages.push({ x: plat.x, y: plat.topY, z: plat.z, freed: false });
    coins.push({ x: plat.x - dirZ * 1.7, y: plat.topY + 1.05, z: plat.z + dirX * 1.7 });
    if (idx >= 2) {
      enemies.push({
        cx: plat.x,
        cz: plat.z,
        y: plat.topY,
        radius: 1.75,
        speed: 1.45 + Math.min(1.75, idx * 0.06),
        phase: rng() * Math.PI * 2,
      });
    }
  };

  // Altar central de inicio con 4 braseros en las esquinas
  const mainSize = archetype === 0 ? 11.2 : 10.6;
  const mainPlat = makePlat(0, 0, mainSize, mainSize, 0, "main", 3.0);
  platforms.push(mainPlat);
  const bOff = mainSize * 0.5 - 1.25;
  trees.push(
    { x: -bOff, y: 0, z: -bOff },
    { x: bOff, y: 0, z: -bOff },
    { x: -bOff, y: 0, z: bOff },
    { x: bOff, y: 0, z: bOff }
  );
  coins.push({ x: 0, y: 1.0, z: -3.0 }, { x: -2.6, y: 1.0, z: 0 }, { x: 2.6, y: 1.0, z: 0 });

  const baseAng = rng() * Math.PI * 2;

  if (archetype === 0) {
    // Arquetipo 0: Ramas bifurcadas con puentes laterales y pilares de cobertura
    const splits =
      cageTarget === 2 ? [1, 1] : cageTarget === 3 ? [2, 1] : cageTarget === 4 ? [2, 2] : [2, 2, 1];
    const trunkCount = splits.length;
    const bridgeAnchors = [];

    for (let ti = 0; ti < trunkCount; ti++) {
      const trunkAng = baseAng + (ti * Math.PI * 2) / trunkCount + (rng() - 0.5) * 0.22;
      let cur = mainPlat;
      const trunkSteps = idx < 2 ? 2 : 2 + (ti % 2);
      for (let st = 0; st < trunkSteps; st++) {
        const isJunction = st === trunkSteps - 1;
        const size = isJunction ? 4.8 : 4.2;
        const gap = 2.1 + rng() * 0.75;
        const dy = st === 0 ? 0.65 + rng() * 0.45 : 0.6 + rng() * 0.6;
        const stepAng = trunkAng + (rng() - 0.5) * 0.14;
        const next = stepFrom(cur, stepAng, size, size, gap, dy, "plat");
        platforms.push(next);
        coins.push({ x: next.x, y: next.topY + 1.05, z: next.z });
        if (st === 1 && rng() < 0.7) {
          enemies.push({
            cx: next.x,
            cz: next.z,
            y: next.topY,
            radius: 1.15,
            speed: 1.3 + Math.min(1.5, idx * 0.05),
            phase: rng() * Math.PI * 2,
          });
        }
        cur = next;
      }

      // Pilar de cobertura junto al cruce de bifurcación
      tryPlaceCoverNear(cur, trunkAng + Math.PI * 0.5);
      bridgeAnchors.push(cur);

      const subCount = splits[ti];
      const subAngles = subCount === 2 ? [trunkAng - 0.58, trunkAng + 0.58] : [trunkAng + (rng() < 0.5 ? -0.24 : 0.24)];
      for (let si = 0; si < subAngles.length; si++) {
        let subCur = cur;
        const sAng = subAngles[si];
        const subSteps = 1 + ((ti + si) % 2);
        for (let k = 0; k < subSteps; k++) {
          const sz = 3.8 + (k % 2) * 0.3;
          const next = stepFrom(
            subCur,
            sAng + (rng() - 0.5) * 0.14,
            sz,
            sz,
            2.15 + rng() * 0.75,
            rng() < 0.75 ? 0.55 + rng() * 0.65 : -0.45,
            "plat"
          );
          platforms.push(next);
          coins.push({ x: next.x, y: next.topY + 1.05, z: next.z });
          if (k === 0 && rng() < 0.55) {
            enemies.push({
              cx: next.x,
              cz: next.z,
              y: next.topY,
              radius: 1.05,
              speed: 1.35 + Math.min(1.5, idx * 0.05),
              phase: rng() * Math.PI * 2,
            });
          }
          subCur = next;
        }
        const goal = stepFrom(subCur, sAng, 5.8, 5.8, 2.25 + rng() * 0.55, 0.75 + rng() * 0.4, "goal");
        platforms.push(goal);
        addGoal(goal, Math.cos(sAng), Math.sin(sAng));
        if (si === 0) tryPlaceCoverNear(subCur, sAng - Math.PI * 0.5);
      }
    }

    // Puentes laterales entre troncos/ramas adyacentes
    if (bridgeAnchors.length >= 2) {
      for (let i = 0; i < bridgeAnchors.length; i++) {
        const a = bridgeAnchors[i];
        const b = bridgeAnchors[(i + 1) % bridgeAnchors.length];
        if (i === 1 && bridgeAnchors.length === 2) break;
        const midX = (a.x + b.x) * 0.5;
        const midZ = (a.z + b.z) * 0.5;
        // Si el punto medio pasa por el altar central, arquearlo hacia afuera para crear un verdadero puente lateral
        if (Math.hypot(midX, midZ) < 8.5) {
          const perpAng = Math.atan2(b.z - a.z, b.x - a.x) + Math.PI * 0.5;
          const archR = Math.hypot(a.x, a.z) + 1.5;
          const archPlat = makePlat(
            Math.cos(perpAng) * archR,
            Math.sin(perpAng) * archR,
            4.0,
            4.0,
            (a.topY + b.topY) * 0.5 + 0.5,
            "plat"
          );
          if (canPlace(archPlat, 1.3)) {
            const ok1 = connectBridge(a, archPlat, 3.1, 3);
            if (ok1) {
              platforms.push(archPlat);
              coins.push({ x: archPlat.x, y: archPlat.topY + 1.05, z: archPlat.z });
              connectBridge(archPlat, b, 3.1, 3);
            }
          }
        } else {
          connectBridge(a, b, 3.2, 4);
        }
      }
    }
  } else if (archetype === 1) {
    // Arquetipo 1: Espiral ascendente alrededor de la cámara con desniveles progresivos y atajos de salto
    const spin = rng() < 0.5 ? 1 : -1;
    const totalSteps = 9 + cageTarget * 2;
    const goalIndices = new Set();
    for (let g = 0; g < cageTarget; g++) {
      const gi = Math.round(3 + ((totalSteps - 4) * g) / Math.max(1, cageTarget - 1));
      goalIndices.add(Math.min(totalSteps - 1, gi));
    }

    const spiralPlats = [];
    let curAng = baseAng;
    let curR = 8.4;
    const rStep = 13.5 / Math.max(1, totalSteps - 1);
    let curTopY = 0;

    for (let i = 0; i < totalSteps; i++) {
      const isGoal = goalIndices.has(i);
      const sz = isGoal ? 5.6 : i % 3 === 0 ? 4.3 : 3.7;
      const desiredGap = isGoal ? 2.25 : 2.15 + rng() * 0.65;
      const dy =
        i === 0
          ? 0.85
          : isGoal
          ? 0.75 + rng() * 0.45
          : i % 5 === 0
          ? -0.35 + rng() * 0.45
          : 0.55 + rng() * 0.65;
      curTopY = Math.max(0.2, curTopY + dy);

      let next;
      if (i === 0) {
        next = stepFrom(mainPlat, curAng, sz, sz, desiredGap, dy, isGoal ? "goal" : "plat");
        curR = Math.hypot(next.x, next.z);
      } else {
        const prev = spiralPlats[i - 1];
        const targetR = curR + rStep;
        let lo = 0.14;
        let hi = 0.95;
        for (let iter = 0; iter < 16; iter++) {
          const mid = (lo + hi) * 0.5;
          const aTry = curAng + spin * mid;
          const cand = { x: Math.cos(aTry) * targetR, z: Math.sin(aTry) * targetR, w: sz, d: sz };
          if (boxEdgeGap(prev, cand) < desiredGap) lo = mid;
          else hi = mid;
        }
        curAng += spin * ((lo + hi) * 0.5);
        curR = targetR;
        next = makePlat(Math.cos(curAng) * curR, Math.sin(curAng) * curR, sz, sz, curTopY, isGoal ? "goal" : "plat", isGoal ? 2.4 : 2.0);
      }

      platforms.push(next);
      spiralPlats.push(next);
      if (isGoal) {
        addGoal(next, Math.cos(curAng), Math.sin(curAng));
      } else {
        coins.push({ x: next.x, y: next.topY + 1.05, z: next.z });
        if (i >= 2 && i % 3 === 1 && rng() < 0.72) {
          enemies.push({
            cx: next.x,
            cz: next.z,
            y: next.topY,
            radius: 1.05,
            speed: 1.35 + Math.min(1.5, idx * 0.05),
            phase: rng() * Math.PI * 2,
          });
        }
        if (i % 4 === 2) {
          tryPlaceCoverNear(next, curAng);
        }
      }
    }

    // Atajos de salto entre vueltas de la espiral (y desde el altar hacia tramo medio)
    let shortcutsBuilt = 0;
    for (let i = 0; i < spiralPlats.length - 5 && shortcutsBuilt < 2; i++) {
      const a = i === 0 ? mainPlat : spiralPlats[i];
      for (let j = i + 5; j < spiralPlats.length; j++) {
        const b = spiralPlats[j];
        const gap = boxEdgeGap(a, b);
        const dy = b.topY - a.topY;
        if (gap > 3.5 && gap < 11.5 && dy > 0.5 && dy <= 3.3) {
          if (connectBridge(a, b, 2.9, 2)) {
            shortcutsBuilt++;
            break;
          }
        }
      }
    }
  } else if (archetype === 2) {
    // Arquetipo 2: Zigzag de terrazas y pasos estrechos (pilares chicos alternados con mesetas de descanso/cobertura)
    const splits =
      cageTarget === 2 ? [1, 1] : cageTarget === 3 ? [2, 1] : cageTarget === 4 ? [2, 2] : [2, 2, 1];
    const corrCount = splits.length;

    for (let ci = 0; ci < corrCount; ci++) {
      const axisAng = baseAng + (ci * Math.PI * 2) / corrCount + (rng() - 0.5) * 0.18;
      const cagesHere = splits[ci];
      const segments = cagesHere === 2 ? 2 : 2;
      let cur = mainPlat;
      let side = ci % 2 === 0 ? 1 : -1;

      for (let seg = 0; seg < segments; seg++) {
        // Dos pilares estrechos haciendo zigzag antes de cada meseta amplia
        for (let ns = 0; ns < 2; ns++) {
          const zigAng = axisAng + side * (ns === 0 ? 0.56 : 0.22);
          const narrowSz = 2.85 + (ns % 2) * 0.25;
          const narrow = stepFrom(
            cur,
            zigAng,
            narrowSz,
            narrowSz,
            2.15 + rng() * 0.7,
            0.45 + rng() * 0.65,
            "plat"
          );
          platforms.push(narrow);
          coins.push({ x: narrow.x, y: narrow.topY + 1.1, z: narrow.z });
          cur = narrow;
        }

        // Meseta amplia de descanso/cobertura o meta
        const isGoalTerrace = (cagesHere === 2 && seg === 0) || seg === segments - 1;
        const terraceAng = axisAng - side * 0.32;
        const tw = isGoalTerrace ? 5.8 : 5.6;
        const td = isGoalTerrace ? 5.6 : 5.2;
        const terrace = stepFrom(
          cur,
          terraceAng,
          tw,
          td,
          2.15 + rng() * 0.6,
          seg === 0 ? 0.65 + rng() * 0.5 : rng() < 0.7 ? 0.75 + rng() * 0.55 : -0.35,
          isGoalTerrace ? "goal" : "plat"
        );
        platforms.push(terrace);

        // Pilar de cobertura junto a la meseta de descanso
        tryPlaceCoverNear(terrace, terraceAng + side * Math.PI * 0.5);

        if (isGoalTerrace) {
          addGoal(terrace, Math.cos(terraceAng), Math.sin(terraceAng));
        } else {
          coins.push({ x: terrace.x, y: terrace.topY + 1.05, z: terrace.z });
          enemies.push({
            cx: terrace.x,
            cz: terrace.z,
            y: terrace.topY,
            radius: 1.55,
            speed: 1.35 + Math.min(1.6, idx * 0.05),
            phase: rng() * Math.PI * 2,
          });
        }
        cur = terrace;
        side *= -1;
      }
    }
  } else {
    // Arquetipo 3: Anillo de islas interconectadas con múltiples caminos hacia las jaulas
    const ringCount = Math.max(6, cageTarget * 2);
    const ringR = cageTarget >= 5 ? 21.0 : cageTarget >= 4 ? 19.0 : 17.0;
    const wavePhase = rng() * Math.PI * 2;
    const goalSlots = new Set();
    for (let g = 0; g < cageTarget; g++) {
      goalSlots.add(Math.floor((g * ringCount) / cageTarget));
    }

    const ringIslands = [];
    for (let i = 0; i < ringCount; i++) {
      const ang = baseAng + (i * Math.PI * 2) / ringCount;
      const r = ringR + (i % 2 === 0 ? 0.8 : -0.6);
      const isGoal = goalSlots.has(i);
      const sz = isGoal ? 5.6 : 4.4;
      const topY = Math.max(0.4, 2.0 + Math.sin(ang * 2 + wavePhase) * 1.1 + Math.cos(ang + wavePhase) * 0.4);
      const isl = makePlat(Math.cos(ang) * r, Math.sin(ang) * r, sz, sz, topY, isGoal ? "goal" : "plat", isGoal ? 2.4 : 2.0);
      platforms.push(isl);
      ringIslands.push({ plat: isl, ang, isGoal });

      if (isGoal) {
        addGoal(isl, Math.cos(ang), Math.sin(ang));
      } else {
        coins.push({ x: isl.x, y: isl.topY + 1.05, z: isl.z });
        if (rng() < 0.65) {
          enemies.push({
            cx: isl.x,
            cz: isl.z,
            y: isl.topY,
            radius: 1.2,
            speed: 1.3 + Math.min(1.6, idx * 0.05),
            phase: rng() * Math.PI * 2,
          });
        }
      }
    }

    // Conectar el perímetro completo del anillo con pasos alcanzables
    for (let i = 0; i < ringCount; i++) {
      const a = ringIslands[i].plat;
      const b = ringIslands[(i + 1) % ringCount].plat;
      connectBridge(a, b, 3.3, 4);
    }

    // Múltiples radios desde el altar central al anillo (2 o 3 caminos de entrada)
    const spokeCount = cageTarget >= 4 ? 3 : 2;
    for (let s = 0; s < spokeCount; s++) {
      const targetIdx = Math.floor((s * ringCount) / spokeCount + 1) % ringCount;
      const target = ringIslands[targetIdx].plat;
      connectBridge(mainPlat, target, 3.6, 4);
    }

    // Pilares de cobertura externos en islas conectoras del anillo (después de tender los puentes)
    for (let i = 0; i < ringCount; i++) {
      if (!ringIslands[i].isGoal && i % 2 === 1) {
        tryPlaceCoverNear(ringIslands[i].plat, ringIslands[i].ang);
      }
    }
  }

  // Magos en torres altas e inaccesibles: 1 en nivel 1, 2 en niveles 2-5, 3 en niveles 6+
  const wizardCount = idx === 0 ? 1 : idx <= 4 ? 2 : 3;
  const towerFootprintR = 1.35;
  const minClearanceToPlatEdge = 7.4 + towerFootprintR; // >= 7.4 u desde borde de torre (y >= 8.75 u desde centro)
  let maxPlatDist = 14;
  for (const p of platforms) {
    const d = Math.hypot(p.x, p.z) + Math.max(p.w, p.d) * 0.5;
    if (d > maxPlatDist) maxPlatDist = d;
  }

  const wizardCandidates = [];
  const maxScanR = Math.min(48, maxPlatDist + 13);
  for (let r = 11; r <= maxScanR; r += 2.6) {
    for (let aIdx = 0; aIdx < 36; aIdx++) {
      const a = (aIdx / 36) * Math.PI * 2 + (idx * 0.17);
      const wx = Math.cos(a) * r;
      const wz = Math.sin(a) * r;
      let minDist = Infinity;
      let nearMaxTopY = 0;
      for (const p of platforms) {
        const ed = pointToPlatEdgeDist(wx, wz, p);
        if (ed < minDist) minDist = ed;
        if (ed < 26 && p.topY > nearMaxTopY) nearMaxTopY = p.topY;
      }
      if (minDist >= minClearanceToPlatEdge && minDist <= minClearanceToPlatEdge + 8.5) {
        wizardCandidates.push({ x: wx, z: wz, minDist, nearMaxTopY });
      }
    }
  }

  for (let wi = 0; wi < wizardCount; wi++) {
    let best = null;
    let bestScore = -Infinity;
    for (const c of wizardCandidates) {
      let minWizDist = 30;
      for (const w of wizards) {
        const dw = Math.hypot(c.x - w.x, c.z - w.z);
        if (dw < minWizDist) minWizDist = dw;
      }
      if (minWizDist < 12) continue;
      // Preferir distancia ideal ~10-13 u (visible y en rango de disparo < 34 u, siempre inaccesible)
      const distPenalty = Math.abs(c.minDist - (minClearanceToPlatEdge + 2.4)) * 1.2;
      const score = Math.min(28, minWizDist) - distPenalty + rng() * 0.6;
      if (score > bestScore) {
        bestScore = score;
        best = c;
      }
    }
    if (!best) {
      // Respaldo garantizado fuera del perímetro de plataformas
      const fa = baseAng + (wi * Math.PI * 2) / wizardCount + 0.4;
      const fr = maxPlatDist + minClearanceToPlatEdge + 1.5;
      let globalMaxY = 0;
      for (const p of platforms) if (p.topY > globalMaxY) globalMaxY = p.topY;
      best = { x: Math.cos(fa) * fr, z: Math.sin(fa) * fr, nearMaxTopY: globalMaxY };
    }
    const topY = Math.max(5.5, best.nearMaxTopY + 5.2 + rng() * 1.4);
    wizards.push({
      x: best.x,
      z: best.z,
      topY,
      fireInterval: Math.max(1.9, 2.8 - idx * 0.085),
      projSpeed: Math.min(12.5, 9.5 + idx * 0.25),
      initialDelay: 1.1 + wi * 0.85 + rng() * 0.5,
    });
  }

  // Murciélagos perseguidores: escalan de 1-2 en niveles iniciales hasta 4-6 en niveles avanzados
  const batCount = idx === 0 ? 1 : idx <= 2 ? 2 : idx <= 5 ? 3 : idx <= 9 ? 4 : idx <= 14 ? 5 : 6;
  const batAnchors = platforms.filter((p) => p.kind !== "main" && p.kind !== "cover" && Math.hypot(p.x, p.z) >= 8.5);
  for (let bi = 0; bi < batCount; bi++) {
    const anchor =
      batAnchors.length > 0
        ? batAnchors[Math.floor(((bi + 0.5) * batAnchors.length) / batCount) % batAnchors.length]
        : { x: Math.cos(baseAng + bi) * 12, z: Math.sin(baseAng + bi) * 12, topY: 1.5 };
    const homeY = anchor.topY + 2.3 + rng() * 0.7;
    bats.push({
      x: anchor.x,
      y: homeY,
      z: anchor.z,
      homeX: anchor.x,
      homeY,
      homeZ: anchor.z,
      orbitR: 1.9 + rng() * 1.3,
      speed: Math.min(5.4, 4.4 + idx * 0.08 + rng() * 0.25),
      phase: rng() * Math.PI * 2,
    });
  }

  return {
    name: `${biome.name} #${idx + 1}`,
    archetype,
    archetypeName: ARCHETYPE_NAMES[archetype],
    biome,
    platforms,
    coins,
    enemies,
    cages,
    trees,
    wizards,
    bats,
  };
}

function makeDungeonBrickTexture(THREE, biome, repeatX = 2, repeatY = 5) {
  const size = 256;
  const cvs = document.createElement("canvas");
  cvs.width = size;
  cvs.height = size;
  const g = cvs.getContext("2d");

  g.fillStyle = biome.mortar;
  g.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 4;
  const rh = size / rows;
  const cw = size / cols;
  const rng = mulberry32(hashSeed("dungeon_brick", biome.name));

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * cw + offset;
      const by = r * rh;
      const pad = 2.5;
      const shade = rng();
      g.fillStyle = shade < 0.35 ? biome.stoneDark : biome.stone;
      g.fillRect(bx + pad, by + pad, cw - pad * 2, rh - pad * 2);

      // Bisel superior claro e inferior oscuro para volumen de piedra tallada
      g.fillStyle = "rgba(255,255,255,0.09)";
      g.fillRect(bx + pad, by + pad, cw - pad * 2, 3);
      g.fillStyle = "rgba(0,0,0,0.22)";
      g.fillRect(bx + pad, by + rh - pad - 3, cw - pad * 2, 3);

      // Grieta o mancha sutil ocasional
      if (rng() < 0.28) {
        g.strokeStyle = "rgba(0,0,0,0.26)";
        g.lineWidth = 1.2;
        g.beginPath();
        const cx0 = bx + 10 + rng() * (cw - 20);
        const cy0 = by + 6 + rng() * (rh - 12);
        g.moveTo(cx0, cy0);
        g.lineTo(cx0 + (rng() - 0.5) * 14, cy0 + (rng() - 0.5) * 10);
        g.stroke();
      }
      // Musgo / veta del bioma ocasional
      if (rng() < 0.14) {
        g.fillStyle = biome.accent;
        g.globalAlpha = 0.22;
        g.fillRect(bx + pad + 2, by + pad + 2, 8 + rng() * 14, 3);
        g.globalAlpha = 1;
      }
    }
  }

  // Grano mineral fino
  for (let i = 0; i < 420; i++) {
    g.fillStyle = rng() < 0.5 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.08)";
    g.fillRect(rng() * size, rng() * size, 2, 2);
  }

  const tex = new THREE.CanvasTexture(cvs);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDungeonCapTexture(THREE, biome, kind = "plat") {
  const size = 256;
  const cvs = document.createElement("canvas");
  cvs.width = size;
  cvs.height = size;
  const g = cvs.getContext("2d");
  const rng = mulberry32(hashSeed("dungeon_cap", biome.name, kind));

  g.fillStyle = biome.mortar;
  g.fillRect(0, 0, size, size);

  const tiles = kind === "main" ? 4 : 2;
  const step = size / tiles;
  for (let r = 0; r < tiles; r++) {
    for (let c = 0; c < tiles; c++) {
      const pad = 4;
      g.fillStyle = rng() < 0.35 ? biome.stone : biome.cap;
      g.fillRect(c * step + pad, r * step + pad, step - pad * 2, step - pad * 2);
      g.strokeStyle = "rgba(255,255,255,0.12)";
      g.lineWidth = 2;
      g.strokeRect(c * step + pad + 2, r * step + pad + 2, step - pad * 2 - 4, step - pad * 2 - 4);
    }
  }

  // Marco rúnico/esmeralda en el borde del capitel
  g.strokeStyle = kind === "goal" ? "#f5c542" : biome.accent;
  g.globalAlpha = kind === "goal" ? 0.85 : 0.45;
  g.lineWidth = kind === "goal" ? 8 : 5;
  g.strokeRect(10, 10, size - 20, size - 20);

  if (kind === "main" || kind === "goal") {
    // Medallón geométrico central de templo
    g.beginPath();
    g.arc(size / 2, size / 2, kind === "goal" ? 56 : 44, 0, Math.PI * 2);
    g.lineWidth = 4;
    g.stroke();
    g.beginPath();
    g.moveTo(size / 2, size / 2 - 34);
    g.lineTo(size / 2 + 24, size / 2);
    g.lineTo(size / 2, size / 2 + 34);
    g.lineTo(size / 2 - 24, size / 2);
    g.closePath();
    g.stroke();
  }
  g.globalAlpha = 1;

  for (let i = 0; i < 320; i++) {
    g.fillStyle = rng() < 0.5 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.08)";
    g.fillRect(rng() * size, rng() * size, 2, 2);
  }

  const tex = new THREE.CanvasTexture(cvs);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function disposeThreeTree(root) {
  const geos = new Set();
  const mats = new Set();
  root.traverse((obj) => {
    if (obj.geometry) geos.add(obj.geometry);
    if (obj.material) {
      const arr = Array.isArray(obj.material) ? obj.material : [obj.material];
      arr.forEach((m) => mats.add(m));
    }
  });
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => {
    for (const v of Object.values(m)) {
      if (v?.isTexture) v.dispose();
    }
    m.dispose();
  });
}

export function mountBear3D(ctx) {
  let lvlIdx = Math.max(0, ctx.initialLevel || 0);
  const defaultSave = { equippedHat: "link", v25LinkDefault: true };
  let prog = getExtraState("bear3d", defaultSave);
  prog.equippedHat = getEquipped("bearHat") || prog.equippedHat || "link";

  let THREE = null;
  let renderer = null;
  let scene = null;
  let camera = null;
  let rafId = 0;
  let mounted = true;
  let activeLvl = null;

  let hudEl = null;
  let viewportEl = null;
  let hatsEl = null;

  // Estado jugador
  let bear = null;
  let bearGroup = null;
  let bearShadow = null;
  let hatAnchor = null;
  let cageVisuals = [];
  let coinVisuals = [];
  let enemyVisuals = [];
  let wizardVisuals = [];
  let batVisuals = [];
  let projectiles = [];
  let flameVisuals = [];
  let particles = [];

  let camYaw = 0;
  let camShake = 0;
  let keys = new Set();
  let joyState = { active: false, pointerId: null, dx: 0, dy: 0 };
  let camDrag = { active: false, pointerId: null, lastX: 0 };
  let levelCleared = false;
  let sharedSparkleGeo = null;
  const sparkleMatPool = new Map();
  let projAssets = null;

  function persistProg() {
    setExtraState("bear3d", prog);
  }

  function updateHud() {
    if (!hudEl || !activeLvl || !bear) return;
    const rescued = activeLvl.cages.filter((c) => c.freed).length;
    const total = activeLvl.cages.length;
    const maxHearts = Math.ceil((bear.maxHp || 6) / 2);
    let hearts = "";
    for (let i = 0; i < maxHearts; i++) {
      const rem = bear.hp - i * 2;
      hearts += heartSvg(rem >= 2 ? "full" : rem === 1 ? "half" : "empty", 17);
    }
    let nearestDist = null;
    for (const c of activeLvl.cages) {
      if (c.freed) continue;
      const d = Math.round(Math.hypot(c.x - bear.x, c.z - bear.z));
      if (nearestDist === null || d < nearestDist) nearestDist = d;
    }
    const nav = nearestDist !== null ? `${ico("compass")} ${nearestDist}m` : "¡Libre!";
    hudEl.innerHTML = `
      <span>${ico("bear")} ${rescued}/${total}</span>
      <span>${nav}</span>
      <span>${ico("rupee")} ${getRupees()}</span>
      <span>${hearts}</span>
    `;
  }

  function renderHatsBar() {
    if (!hatsEl) return;
    hatsEl.innerHTML = "";
    BEAR_HATS.forEach((h) => {
      const owned = hasItem("hats", h.id);
      const eq = (getEquipped("bearHat") || prog.equippedHat) === h.id;
      const b = document.createElement("button");
      b.type = "button";
      b.className = `b3-hat-chip ${eq ? "active" : ""}`;
      const label = `${h.icon} ${h.name}`;
      b.innerHTML = eq ? `${label} ✓` : owned ? label : `${label} (${h.cost} ${RUPEE_SVG})`;
      b.addEventListener("click", () => {
        if (owned) {
          prog.equippedHat = h.id;
          equipItem("bearHat", h.id);
          persistProg();
          sfx.tap();
          attachHatMesh();
          renderHatsBar();
          return;
        }
        const res = unlockItem("hats", h.id, h.cost);
        if (!res.ok) {
          sfx.error();
          showToast(`Necesitás ${h.cost - getRupees()} rupias más`);
          return;
        }
        prog.equippedHat = h.id;
        equipItem("bearHat", h.id);
        persistProg();
        sfx.clear(2);
        updateHud();
        attachHatMesh();
        renderHatsBar();
      });
      hatsEl.appendChild(b);
    });
  }

  function attachHatMesh() {
    if (!hatAnchor || !THREE) return;
    while (hatAnchor.children.length) {
      const ch = hatAnchor.children[0];
      hatAnchor.remove(ch);
      disposeThreeTree(ch);
    }
    if (bearGroup?.userData) bearGroup.userData.hatSegs = null;
    const id = prog.equippedHat || "link";
    if (id === "link") {
      // Gorro cónico de Link (Ocarina of Time) con estética Sala Esmeralda / Slytherin
      const emeraldMat = new THREE.MeshStandardMaterial({ color: 0x1b734e, roughness: 0.65 });
      const deepEmeraldMat = new THREE.MeshStandardMaterial({ color: 0x114932, roughness: 0.72 });
      const trimMat = new THREE.MeshStandardMaterial({ color: 0xdfe4dc, roughness: 0.55 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.4, metalness: 0.25 });

      const brim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.062, 10, 20), deepEmeraldMat);
      brim.rotation.x = Math.PI / 2 - 0.16;
      brim.position.set(0, -0.01, -0.03);

      const silverBand = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.02, 8, 20), trimMat);
      silverBand.rotation.x = Math.PI / 2 - 0.16;
      silverBand.position.set(0, 0.035, -0.035);

      // Pequeña rupia dorada en la frente del gorro
      const clasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), goldMat);
      clasp.scale.set(0.75, 1.25, 0.45);
      clasp.position.set(0, 0.06, 0.34);

      const baseCone = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.35, 0.24, 14), emeraldMat);
      baseCone.position.set(0, 0.12, -0.08);
      baseCone.rotation.x = -0.52;

      // Segmento 1 articulado: sale hacia atrás en diagonal (silueta clásica de Link en OoT)
      const seg1 = new THREE.Group();
      seg1.position.set(0, 0.2, -0.17);
      const midCone = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.235, 0.42, 12), emeraldMat);
      midCone.position.set(0, 0.03, -0.19);
      midCone.rotation.x = -1.38;
      seg1.add(midCone);

      // Segmento 2 articulado: punta larga que cae por detrás de la nuca
      const seg2 = new THREE.Group();
      seg2.position.set(0, 0.05, -0.37);
      const tipCone = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.48, 12), emeraldMat);
      tipCone.position.set(0, -0.11, -0.2);
      tipCone.rotation.x = -2.02;
      seg2.add(tipCone);
      seg1.add(seg2);

      hatAnchor.add(brim, silverBand, clasp, baseCone, seg1);
      if (bearGroup?.userData) {
        bearGroup.userData.hatSegs = { seg1, seg2 };
      }
    } else if (id === "cap") {
      const crown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.34, 0.2, 12),
        new THREE.MeshStandardMaterial({ color: 0x1b734e })
      );
      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.06, 0.34),
        new THREE.MeshStandardMaterial({ color: 0xf2ece1 })
      );
      visor.position.set(0, -0.05, 0.26);
      hatAnchor.add(crown, visor);
    } else if (id === "bow") {
      const mat = new THREE.MeshStandardMaterial({ color: 0x2a8f65 });
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.12), mat);
      l.position.set(-0.14, 0.02, 0);
      l.rotation.z = 0.25;
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.12), mat);
      r.position.set(0.14, 0.02, 0);
      r.rotation.z = -0.25;
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshStandardMaterial({ color: 0xdfe4dc }));
      hatAnchor.add(l, r, c);
    } else if (id === "explorer") {
      const mat = new THREE.MeshStandardMaterial({ color: 0x7c5534 });
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.06, 14), mat);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.28, 12), mat);
      top.position.y = 0.14;
      hatAnchor.add(brim, top);
    } else if (id === "crown") {
      const mat = new THREE.MeshStandardMaterial({ color: 0xffca28, emissive: 0x553b00 });
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.2, 10), mat);
      hatAnchor.add(ring);
      for (let i = 0; i < 4; i++) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 6), mat);
        const a = (i * Math.PI) / 2;
        sp.position.set(Math.cos(a) * 0.22, 0.16, Math.sin(a) * 0.22);
        hatAnchor.add(sp);
      }
    }
  }

  function buildBearMesh() {
    const g = new THREE.Group();
    const rig = new THREE.Group();
    g.add(rig);

    const furMat = new THREE.MeshStandardMaterial({ color: 0x9b643d, roughness: 0.78 });
    const furDarkMat = new THREE.MeshStandardMaterial({ color: 0x7d4c2c, roughness: 0.82 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xf7e9d3, roughness: 0.85 });
    const blushMat = new THREE.MeshStandardMaterial({ color: 0xe68f97, roughness: 0.9 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1b1715, roughness: 0.35 });
    const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const slyGreenMat = new THREE.MeshStandardMaterial({ color: 0x14533a, roughness: 0.72 });
    const slySilverMat = new THREE.MeshStandardMaterial({ color: 0xdce3dd, roughness: 0.6 });
    const rupeeMat = new THREE.MeshStandardMaterial({ color: 0x26b376, emissive: 0x0b422a, roughness: 0.28 });

    // Torso redondeado y tierno
    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.62, 0);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.41, 16, 14), furMat);
    body.scale.set(0.98, 1.04, 0.88);
    torsoGroup.add(body);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), creamMat);
    belly.scale.set(0.95, 1.04, 0.48);
    belly.position.set(0, -0.03, 0.25);
    torsoGroup.add(belly);

    // Colita pompón atrás
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 10), furDarkMat);
    tail.position.set(0, -0.15, -0.35);
    torsoGroup.add(tail);

    // Bufanda Slytherin / Sala Esmeralda (verde bosque + franja plata + broche rupia)
    const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.085, 10, 20), slyGreenMat);
    scarfRing.rotation.x = Math.PI / 2;
    scarfRing.position.set(0, 0.36, 0.02);
    torsoGroup.add(scarfRing);

    const scarfStripe = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.028, 8, 20), slySilverMat);
    scarfStripe.rotation.x = Math.PI / 2;
    scarfStripe.position.set(0, 0.35, 0.02);
    torsoGroup.add(scarfStripe);

    const rupeeBrooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), rupeeMat);
    rupeeBrooch.scale.set(0.72, 1.25, 0.42);
    rupeeBrooch.position.set(0, 0.31, 0.37);
    torsoGroup.add(rupeeBrooch);

    // Dos puntas de bufanda que flamean atrás al correr
    const scarfTailL = new THREE.Group();
    scarfTailL.position.set(-0.11, 0.32, -0.26);
    const stL1 = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.34, 0.05), slyGreenMat);
    stL1.position.set(0, -0.16, 0);
    const stL2 = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.06, 0.055), slySilverMat);
    stL2.position.set(0, -0.24, 0);
    scarfTailL.add(stL1, stL2);

    const scarfTailR = new THREE.Group();
    scarfTailR.position.set(0.1, 0.32, -0.26);
    const stR1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.05), slyGreenMat);
    stR1.position.set(0, -0.13, 0);
    const stR2 = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.05, 0.055), slySilverMat);
    stR2.position.set(0, -0.19, 0);
    scarfTailR.add(stR1, stR2);
    torsoGroup.add(scarfTailL, scarfTailR);
    rig.add(torsoGroup);

    // Cabeza articulada, redonda y expresiva
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.26, 0.03);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.41, 18, 16), furMat);
    head.scale.set(1.06, 0.96, 0.98);
    headGroup.add(head);

    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 12), creamMat);
    snout.scale.set(1.18, 0.84, 0.86);
    snout.position.set(0, -0.07, 0.34);
    headGroup.add(snout);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), darkMat);
    nose.scale.set(1.25, 0.85, 0.8);
    nose.position.set(0, -0.02, 0.465);
    headGroup.add(nose);

    // Ojos grandes brillantes + mejillas rosaditas + orejitas redondas
    const eyes = [];
    const ears = [];
    [-1, 1].forEach((side) => {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(side * 0.165, 0.065, 0.345);
      const eyeBall = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), darkMat);
      eyeBall.scale.set(0.92, 1.08, 0.72);
      const gleam = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), shineMat);
      gleam.position.set(side * 0.018, 0.025, 0.042);
      eyeGroup.add(eyeBall, gleam);
      headGroup.add(eyeGroup);
      eyes.push(eyeGroup);

      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), blushMat);
      cheek.scale.set(1.15, 0.65, 0.42);
      cheek.position.set(side * 0.25, -0.07, 0.31);
      headGroup.add(cheek);

      const earGroup = new THREE.Group();
      earGroup.position.set(side * 0.33, 0.28, -0.02);
      const earOut = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), furMat);
      earOut.scale.set(1, 1, 0.62);
      const earIn = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), creamMat);
      earIn.scale.set(1, 1, 0.55);
      earIn.position.set(0, -0.01, 0.048);
      earGroup.add(earOut, earIn);
      headGroup.add(earGroup);
      ears.push(earGroup);
    });

    hatAnchor = new THREE.Group();
    hatAnchor.position.set(0, 0.31, 0.0);
    headGroup.add(hatAnchor);
    rig.add(headGroup);

    // Patitas articuladas desde cadera y hombros
    const makeLimb = (radius, length, padOffsetY) => {
      const pivot = new THREE.Group();
      const limb = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 6, 10), furMat);
      limb.position.y = -(length * 0.5 + radius * 0.6);
      const pad = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.72, 8, 8), creamMat);
      pad.scale.set(1, 0.55, 1);
      pad.position.set(0, padOffsetY, 0.02);
      pivot.add(limb, pad);
      return pivot;
    };

    const legL = makeLimb(0.135, 0.15, -0.31);
    legL.position.set(-0.19, 0.34, 0);
    const legR = makeLimb(0.135, 0.15, -0.31);
    legR.position.set(0.19, 0.34, 0);

    const armL = makeLimb(0.11, 0.21, -0.32);
    armL.position.set(-0.42, 0.84, 0.02);
    const armR = makeLimb(0.11, 0.21, -0.32);
    armR.position.set(0.42, 0.84, 0.02);

    rig.add(legL, legR, armL, armR);
    g.userData = {
      rig,
      torsoGroup,
      headGroup,
      legL,
      legR,
      armL,
      armR,
      eyes,
      ears,
      scarfTailL,
      scarfTailR,
      hatSegs: null,
    };
    bearGroup = g;
    attachHatMesh();
    return g;
  }

  function spawnSparkles(x, y, z, hexColor, count = 10) {
    if (!THREE || !scene) return;
    if (!sharedSparkleGeo) sharedSparkleGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    let mat = sparkleMatPool.get(hexColor);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color: hexColor });
      sparkleMatPool.set(hexColor, mat);
    }
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(sharedSparkleGeo, mat);
      m.position.set(x, y + 0.6, z);
      scene.add(m);
      particles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 6.5,
        vy: 3 + Math.random() * 4.5,
        vz: (Math.random() - 0.5) * 6.5,
        life: 0.55,
      });
    }
  }

  function spawnRadialDust(x, y, z, count = 8) {
    if (!THREE || !scene) return;
    if (!sharedSparkleGeo) sharedSparkleGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const hexColor = 0xefe8dc;
    let mat = sparkleMatPool.get(hexColor);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color: hexColor });
      sparkleMatPool.set(hexColor, mat);
    }
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.28;
      const spd = 3.4 + Math.random() * 1.8;
      const m = new THREE.Mesh(sharedSparkleGeo, mat);
      m.position.set(x + Math.cos(ang) * 0.25, y + 0.16, z + Math.sin(ang) * 0.25);
      scene.add(m);
      particles.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 1.5 + Math.random() * 1.4,
        vz: Math.sin(ang) * spd,
        life: 0.45,
      });
    }
  }

  function disposeDynamicPools() {
    if (sharedSparkleGeo) {
      sharedSparkleGeo.dispose();
      sharedSparkleGeo = null;
    }
    sparkleMatPool.forEach((m) => m.dispose());
    sparkleMatPool.clear();
    if (projAssets) {
      projAssets.coreGeo.dispose();
      projAssets.auraGeo.dispose();
      projAssets.tailGeo.dispose();
      projAssets.coreMat.dispose();
      projAssets.auraMat.dispose();
      projAssets.tailMat.dispose();
      projAssets = null;
    }
  }

  function spawnWizardProjectile(ox, oy, oz, dx, dy, dz, speed) {
    if (!THREE || !scene || !projAssets) return;
    const len = Math.hypot(dx, dy, dz) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const uz = dz / len;

    const grp = new THREE.Group();
    const core = new THREE.Mesh(projAssets.coreGeo, projAssets.coreMat);
    const aura = new THREE.Mesh(projAssets.auraGeo, projAssets.auraMat);
    const tail = new THREE.Mesh(projAssets.tailGeo, projAssets.tailMat);
    tail.rotation.x = Math.PI / 2;
    tail.position.z = -0.52;
    grp.add(core, aura, tail);
    grp.position.set(ox, oy, oz);
    grp.lookAt(ox + ux, oy + uy, oz + uz);
    scene.add(grp);

    projectiles.push({
      mesh: grp,
      core,
      x: ox,
      y: oy,
      z: oz,
      vx: ux * speed,
      vy: uy * speed,
      vz: uz * speed,
      life: 4.5,
      trailTimer: 0,
    });
  }

  function damageBear(amount, knockX = 0, knockZ = 0, knockY = 5.0, invulnSec = 1.3) {
    bear.hp = Math.max(0, bear.hp - amount);
    bear.invuln = invulnSec;
    bear.vx = knockX;
    bear.vz = knockZ;
    bear.vy = knockY;
    sfx.hit();
    camShake = Math.max(camShake, amount >= 2 ? 0.34 : 0.2);
    if (bear.hp <= 0) {
      bear.hp = bear.maxHp;
      bear.x = 0;
      bear.y = 1.5;
      bear.z = 0;
      bear.vx = 0;
      bear.vy = 0;
      bear.vz = 0;
      bear.slamming = false;
      bear.invuln = 1.5;
      showToast("¡Te recuperaste en la isla central!");
    }
    updateHud();
  }

  function cleanupScene() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (scene) {
      disposeThreeTree(scene);
      scene = null;
    }
    disposeDynamicPools();
    if (renderer) {
      renderer.setAnimationLoop(null);
      renderer.dispose();
      renderer.forceContextLoss?.();
      renderer = null;
    }
  }

  function buildWorld(idx) {
    activeLvl = getLevel(idx);
    levelCleared = false;
    camYaw = 0;
    camShake = 0;
    bear = {
      x: 0,
      y: 0.2,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rotY: 0,
      grounded: true,
      jumpsUsed: 0,
      coyoteTimer: 0,
      jumpBufTimer: 0,
      dashTimer: 0,
      slamming: false,
      invuln: 0,
      maxHp: 6,
      hp: 6,
      walkPhase: 0,
      runPhase: 0,
      runBlend: 0,
      landSquash: 0,
      dustTimer: 0,
      groundY: 0,
      hudTick: 0,
    };

    if (!scene || !THREE) return;
    while (scene.children.length) {
      const ch = scene.children[0];
      scene.remove(ch);
      disposeThreeTree(ch);
    }
    disposeDynamicPools();
    cageVisuals = [];
    coinVisuals = [];
    enemyVisuals = [];
    wizardVisuals = [];
    batVisuals = [];
    projectiles = [];
    flameVisuals = [];
    particles = [];

    projAssets = {
      coreGeo: new THREE.OctahedronGeometry(0.25, 0),
      auraGeo: new THREE.SphereGeometry(0.4, 10, 10),
      tailGeo: new THREE.ConeGeometry(0.22, 0.9, 8),
      coreMat: new THREE.MeshBasicMaterial({ color: 0xfef08a }),
      auraMat: new THREE.MeshBasicMaterial({ color: 0xd946ef, transparent: true, opacity: 0.52, depthWrite: false }),
      tailMat: new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.38, depthWrite: false }),
    };

    const b = activeLvl.biome;
    let maxWorldR = 32;
    for (const p of activeLvl.platforms) {
      const r = Math.hypot(p.x, p.z) + Math.max(p.w, p.d) * 0.5;
      if (r > maxWorldR) maxWorldR = r;
    }
    for (const w of activeLvl.wizards) {
      const r = Math.hypot(w.x, w.z) + 2.5;
      if (r > maxWorldR) maxWorldR = r;
    }
    const chamberRadius = Math.max(60, Math.ceil(maxWorldR + 14));

    scene.background = new THREE.Color(b.sky);
    scene.fog = new THREE.Fog(b.fog, 26, Math.max(76, chamberRadius + 18));

    // Iluminación de mazmorra: luz cenital + rebote de abismo + direccional + punto central en altar
    const hemi = new THREE.HemisphereLight(b.light, b.hemiGround, 0.92);
    const dir = new THREE.DirectionalLight(b.light, 1.15);
    dir.position.set(14, 28, 12);
    const altarLight = new THREE.PointLight(b.flame, 1.5, 28, 1.4);
    altarLight.position.set(0, 4.5, 0);
    scene.add(hemi, dir, altarLight);

    // Texturas procedurales de piedra de mazmorra (se liberan automáticamente al cambiar de nivel)
    const pillarBrickTex = makeDungeonBrickTexture(THREE, b, 2, 7);
    const mainBrickTex = makeDungeonBrickTexture(THREE, b, 4, 7);
    const wallBrickTex = makeDungeonBrickTexture(THREE, b, 16, 6);
    const capTexMain = makeDungeonCapTexture(THREE, b, "main");
    const capTexPlat = makeDungeonCapTexture(THREE, b, "plat");
    const capTexGoal = makeDungeonCapTexture(THREE, b, "goal");

    const pillarMat = new THREE.MeshStandardMaterial({ map: pillarBrickTex, roughness: 0.92, metalness: 0.05 });
    const mainPillarMat = new THREE.MeshStandardMaterial({ map: mainBrickTex, roughness: 0.92, metalness: 0.05 });
    const trimMat = new THREE.MeshStandardMaterial({ color: b.stoneDark, roughness: 0.85, metalness: 0.12 });
    const capMats = {
      main: new THREE.MeshStandardMaterial({ map: capTexMain, roughness: 0.78 }),
      goal: new THREE.MeshStandardMaterial({ map: capTexGoal, roughness: 0.68, emissive: 0x3b2a08, emissiveIntensity: 0.22 }),
      plat: new THREE.MeshStandardMaterial({ map: capTexPlat, roughness: 0.82 }),
      cover: new THREE.MeshStandardMaterial({ map: capTexPlat, roughness: 0.86, color: 0xcbd5e1 }),
    };

    // Entorno envolvente de mazmorra: cámara circular de piedra + piso de bruma abisal + 8 columnas lejanas
    const chamberWall = new THREE.Mesh(
      new THREE.CylinderGeometry(chamberRadius, chamberRadius, 84, 24, 1, true),
      new THREE.MeshStandardMaterial({ map: wallBrickTex, roughness: 0.96, side: THREE.BackSide })
    );
    chamberWall.position.y = 10;
    chamberWall.matrixAutoUpdate = false;
    chamberWall.updateMatrix();
    scene.add(chamberWall);

    const abyssFloor = new THREE.Mesh(
      new THREE.CircleGeometry(chamberRadius + 2, 24),
      new THREE.MeshBasicMaterial({ color: b.fog })
    );
    abyssFloor.rotation.x = -Math.PI / 2;
    abyssFloor.position.y = -16.5;
    abyssFloor.matrixAutoUpdate = false;
    abyssFloor.updateMatrix();
    scene.add(abyssFloor);

    const bgColGeo = new THREE.BoxGeometry(4.2, 64, 4.2);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.35;
      const dist = chamberRadius - 12 + (i % 2) * 4;
      const col = new THREE.Mesh(bgColGeo, pillarMat);
      col.position.set(Math.cos(a) * dist, 7, Math.sin(a) * dist);
      col.rotation.y = a;
      col.matrixAutoUpdate = false;
      col.updateMatrix();
      scene.add(col);
    }

    // Pilares sólidos monumentales que nacen desde el abismo (cero plataformas flotantes)
    const ABYSS_Y = -28;
    activeLvl.platforms.forEach((p) => {
      const group = new THREE.Group();
      const capH = 0.4;
      const trimH = 0.44;
      const shaftTop = p.topY - capH - trimH;
      const shaftH = Math.max(8, shaftTop - ABYSS_Y);

      const shaft = new THREE.Mesh(
        new THREE.BoxGeometry(Math.max(1.4, p.w - 0.36), shaftH, Math.max(1.4, p.d - 0.36)),
        p.kind === "main" ? mainPillarMat : pillarMat
      );
      shaft.position.y = shaftTop - shaftH * 0.5;
      shaft.matrixAutoUpdate = false;
      shaft.updateMatrix();

      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(p.w - 0.1, trimH, p.d - 0.1),
        trimMat
      );
      trim.position.y = p.topY - capH - trimH * 0.5;
      trim.matrixAutoUpdate = false;
      trim.updateMatrix();

      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(p.w + 0.14, capH, p.d + 0.14),
        capMats[p.kind] || capMats.plat
      );
      cap.position.y = p.topY - capH * 0.5;
      cap.matrixAutoUpdate = false;
      cap.updateMatrix();

      group.add(shaft, trim, cap);
      group.position.set(p.x, 0, p.z);
      group.matrixAutoUpdate = false;
      group.updateMatrix();
      scene.add(group);
    });

    // Torres arcanas inaccesibles + Magos con túnica, sombrero puntiagudo, ojos brillantes y báculo
    const wizCollarGeo = new THREE.CylinderGeometry(1.36, 1.18, 0.36, 8);
    const wizCapGeo = new THREE.CylinderGeometry(1.44, 1.36, 0.32, 8);
    const wizRuneRingGeo = new THREE.TorusGeometry(1.22, 0.075, 6, 16);
    const wizMerlonGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
    const wizRobeGeo = new THREE.ConeGeometry(0.54, 1.36, 10);
    const wizMantleGeo = new THREE.ConeGeometry(0.52, 0.36, 10);
    const wizSashGeo = new THREE.TorusGeometry(0.5, 0.045, 6, 12);
    const wizHeadGeo = new THREE.SphereGeometry(0.28, 12, 10);
    const wizEyeGeo = new THREE.SphereGeometry(0.056, 8, 8);
    const wizBrimGeo = new THREE.CylinderGeometry(0.52, 0.56, 0.06, 12);
    const wizBandGeo = new THREE.CylinderGeometry(0.31, 0.33, 0.09, 12);
    const wizHatConeGeo = new THREE.ConeGeometry(0.32, 0.9, 10);
    const wizPoleGeo = new THREE.CylinderGeometry(0.045, 0.055, 1.9, 8);
    const wizProngGeo = new THREE.TorusGeometry(0.14, 0.028, 6, 10);
    const wizCrystalGeo = new THREE.OctahedronGeometry(0.2, 0);
    const wizHaloGeo = new THREE.SphereGeometry(0.34, 10, 10);

    const wizRuneMat = new THREE.MeshBasicMaterial({ color: b.flame });
    const wizRobeMat = new THREE.MeshStandardMaterial({ color: 0x341957, roughness: 0.78 });
    const wizMantleMat = new THREE.MeshStandardMaterial({ color: 0x4c2480, roughness: 0.72 });
    const wizGoldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.38, metalness: 0.35 });
    const wizShadowHeadMat = new THREE.MeshStandardMaterial({ color: 0x12091c, roughness: 0.9 });
    const wizEyeMat = new THREE.MeshBasicMaterial({ color: 0xffe45e });
    const wizHatMat = new THREE.MeshStandardMaterial({ color: 0x261144, roughness: 0.75 });
    const wizStaffMat = new THREE.MeshStandardMaterial({ color: 0x4a2f1d, roughness: 0.8 });

    activeLvl.wizards.forEach((wz) => {
      const towerGrp = new THREE.Group();
      towerGrp.position.set(wz.x, 0, wz.z);

      const shaftTop = wz.topY - 0.66;
      const shaftH = Math.max(14, shaftTop - ABYSS_Y);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.38, shaftH, 8), pillarMat);
      shaft.position.y = shaftTop - shaftH * 0.5;
      shaft.matrixAutoUpdate = false;
      shaft.updateMatrix();

      const collar = new THREE.Mesh(wizCollarGeo, trimMat);
      collar.position.y = wz.topY - 0.48;
      collar.matrixAutoUpdate = false;
      collar.updateMatrix();

      const runeRing = new THREE.Mesh(wizRuneRingGeo, wizRuneMat);
      runeRing.rotation.x = Math.PI / 2;
      runeRing.position.y = wz.topY - 0.78;
      runeRing.matrixAutoUpdate = false;
      runeRing.updateMatrix();

      const cap = new THREE.Mesh(wizCapGeo, trimMat);
      cap.position.y = wz.topY - 0.16;
      cap.matrixAutoUpdate = false;
      cap.updateMatrix();

      towerGrp.add(shaft, collar, runeRing, cap);
      for (let m = 0; m < 4; m++) {
        const ma = (m * Math.PI) / 2 + Math.PI / 4;
        const merlon = new THREE.Mesh(wizMerlonGeo, trimMat);
        merlon.position.set(Math.cos(ma) * 1.18, wz.topY + 0.14, Math.sin(ma) * 1.18);
        merlon.matrixAutoUpdate = false;
        merlon.updateMatrix();
        towerGrp.add(merlon);
      }

      // Mago articulado que gira mirando hacia Osito
      const wizardRig = new THREE.Group();
      wizardRig.position.y = wz.topY;

      const robe = new THREE.Mesh(wizRobeGeo, wizRobeMat);
      robe.position.y = 0.68;
      const sash = new THREE.Mesh(wizSashGeo, wizGoldMat);
      sash.rotation.x = Math.PI / 2;
      sash.position.y = 0.14;
      const mantle = new THREE.Mesh(wizMantleGeo, wizMantleMat);
      mantle.position.y = 1.18;
      const head = new THREE.Mesh(wizHeadGeo, wizShadowHeadMat);
      head.position.y = 1.48;

      const eyeL = new THREE.Mesh(wizEyeGeo, wizEyeMat);
      eyeL.position.set(-0.11, 1.5, 0.24);
      const eyeR = new THREE.Mesh(wizEyeGeo, wizEyeMat);
      eyeR.position.set(0.11, 1.5, 0.24);

      const brim = new THREE.Mesh(wizBrimGeo, wizHatMat);
      brim.position.y = 1.66;
      const band = new THREE.Mesh(wizBandGeo, wizGoldMat);
      band.position.y = 1.72;
      const hatCone = new THREE.Mesh(wizHatConeGeo, wizRobeMat);
      hatCone.position.set(0, 2.12, -0.05);
      hatCone.rotation.x = -0.18;

      // Báculo con cristal luminoso (material propio por mago para telegrafiar su carga)
      const staffGroup = new THREE.Group();
      staffGroup.position.set(0.48, 1.02, 0.22);
      const pole = new THREE.Mesh(wizPoleGeo, wizStaffMat);
      pole.position.y = 0.12;
      const prong = new THREE.Mesh(wizProngGeo, wizGoldMat);
      prong.position.y = 1.1;

      const crystalMat = new THREE.MeshStandardMaterial({
        color: 0xd8b4fe,
        emissive: 0xa855f7,
        emissiveIntensity: 0.75,
        roughness: 0.2,
      });
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xf0abfc,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      });
      const crystalMesh = new THREE.Mesh(wizCrystalGeo, crystalMat);
      crystalMesh.position.y = 1.24;
      const haloMesh = new THREE.Mesh(wizHaloGeo, haloMat);
      haloMesh.position.y = 1.24;

      staffGroup.add(pole, prong, crystalMesh, haloMesh);
      wizardRig.add(robe, sash, mantle, head, eyeL, eyeR, brim, band, hatCone, staffGroup);
      towerGrp.add(wizardRig);
      scene.add(towerGrp);

      wizardVisuals.push({
        data: wz,
        towerGrp,
        wizardRig,
        staffGroup,
        crystalMesh,
        crystalMat,
        haloMesh,
        haloMat,
        cooldown: wz.initialDelay,
        charging: false,
        chargeTimer: 0,
        worldCrystalPos: new THREE.Vector3(),
      });
    });

    // Murciélagos perseguidores (cuerpo oscuro/violeta, orejitas puntiagudas, ojos ámbar/rojos, alas articuladas)
    const batBodyGeo = new THREE.SphereGeometry(0.32, 12, 10);
    const batEarGeo = new THREE.ConeGeometry(0.11, 0.28, 6);
    const batEyeGeo = new THREE.SphereGeometry(0.06, 8, 8);
    const batWingInnerGeo = new THREE.BoxGeometry(0.52, 0.04, 0.36);
    const batWingTipGeo = new THREE.BoxGeometry(0.4, 0.035, 0.24);
    const batBodyMat = new THREE.MeshStandardMaterial({ color: 0x2b183d, emissive: 0x140822, roughness: 0.72 });
    const batWingMat = new THREE.MeshStandardMaterial({ color: 0x1b0f2a, roughness: 0.82 });
    const batEyeMat = new THREE.MeshBasicMaterial({ color: 0xff5a1f });

    activeLvl.bats.forEach((bt) => {
      const batGrp = new THREE.Group();
      const body = new THREE.Mesh(batBodyGeo, batBodyMat);
      body.scale.set(1.04, 0.88, 1.24);
      const earL = new THREE.Mesh(batEarGeo, batBodyMat);
      earL.position.set(-0.16, 0.28, 0.08);
      earL.rotation.z = 0.26;
      const earR = new THREE.Mesh(batEarGeo, batBodyMat);
      earR.position.set(0.16, 0.28, 0.08);
      earR.rotation.z = -0.26;
      const eyeL = new THREE.Mesh(batEyeGeo, batEyeMat);
      eyeL.position.set(-0.12, 0.08, 0.34);
      const eyeR = new THREE.Mesh(batEyeGeo, batEyeMat);
      eyeR.position.set(0.12, 0.08, 0.34);

      const wingL = new THREE.Group();
      wingL.position.set(-0.24, 0.06, 0);
      const wl1 = new THREE.Mesh(batWingInnerGeo, batWingMat);
      wl1.position.set(-0.26, 0, -0.02);
      const wl2 = new THREE.Mesh(batWingTipGeo, batWingMat);
      wl2.position.set(-0.66, 0.02, -0.06);
      wl2.rotation.y = 0.22;
      wingL.add(wl1, wl2);

      const wingR = new THREE.Group();
      wingR.position.set(0.24, 0.06, 0);
      const wr1 = new THREE.Mesh(batWingInnerGeo, batWingMat);
      wr1.position.set(0.26, 0, -0.02);
      const wr2 = new THREE.Mesh(batWingTipGeo, batWingMat);
      wr2.position.set(0.66, 0.02, -0.06);
      wr2.rotation.y = -0.22;
      wingR.add(wr1, wr2);

      batGrp.add(body, earL, earR, eyeL, eyeR, wingL, wingR);
      batGrp.position.set(bt.x, bt.y, bt.z);
      scene.add(batGrp);

      batVisuals.push({
        data: bt,
        mesh: batGrp,
        wingL,
        wingR,
        x: bt.x,
        y: bt.y,
        z: bt.z,
        vx: 0,
        vy: 0,
        vz: 0,
        alive: true,
        chaseCooldown: 0,
      });
    });

    // Braseros / antorchas de piedra en el altar central (reemplazando los árboles)
    const brazierBaseGeo = new THREE.BoxGeometry(0.92, 1.05, 0.92);
    const brazierBowlGeo = new THREE.CylinderGeometry(0.56, 0.36, 0.36, 6);
    const flameGeo = new THREE.OctahedronGeometry(0.36, 0);
    const bowlMat = new THREE.MeshStandardMaterial({ color: 0x26262a, roughness: 0.45, metalness: 0.65 });
    const flameMat = new THREE.MeshBasicMaterial({ color: b.flame });
    activeLvl.trees.forEach((tr, ti) => {
      const bg = new THREE.Group();
      const base = new THREE.Mesh(brazierBaseGeo, trimMat);
      base.position.y = 0.52;
      base.matrixAutoUpdate = false;
      base.updateMatrix();
      const bowl = new THREE.Mesh(brazierBowlGeo, bowlMat);
      bowl.position.y = 1.18;
      bowl.matrixAutoUpdate = false;
      bowl.updateMatrix();
      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.y = 1.56;
      flame.scale.set(0.82, 1.35, 0.82);
      bg.add(base, bowl, flame);
      bg.position.set(tr.x, tr.y, tr.z);
      scene.add(bg);
      flameVisuals.push({ mesh: flame, phase: ti * 1.7 });
    });

    // Rupias esmeralda coleccionables
    const coinGeo = new THREE.OctahedronGeometry(0.36, 0);
    coinGeo.scale(0.68, 1.28, 0.42);
    const coinMat = new THREE.MeshStandardMaterial({ color: 0x26c27e, emissive: 0x0b4c2f, roughness: 0.22 });
    activeLvl.coins.forEach((c) => {
      const mesh = new THREE.Mesh(coinGeo, coinMat);
      mesh.position.set(c.x, c.y, c.z);
      scene.add(mesh);
      coinVisuals.push({ data: c, mesh, taken: false });
    });

    // Abejas / bichos corruptos de miel morada (geometrías y materiales compartidos)
    const enemyBodyGeo = new THREE.BoxGeometry(0.75, 0.62, 0.85);
    const enemyWingGeo = new THREE.BoxGeometry(0.45, 0.06, 0.32);
    const enemyBodyMat = new THREE.MeshStandardMaterial({ color: 0x6b21a8, emissive: 0x240046 });
    const enemyWingMat = new THREE.MeshStandardMaterial({ color: 0xe9d5ff });
    activeLvl.enemies.forEach((en) => {
      const eg = new THREE.Group();
      const body = new THREE.Mesh(enemyBodyGeo, enemyBodyMat);
      body.position.y = 0.42;
      const wingL = new THREE.Mesh(enemyWingGeo, enemyWingMat);
      wingL.position.set(-0.48, 0.68, 0);
      const wingR = new THREE.Mesh(enemyWingGeo, enemyWingMat);
      wingR.position.set(0.48, 0.68, 0);
      eg.add(body, wingL, wingR);
      eg.position.set(en.cx, en.y, en.cz);
      scene.add(eg);
      enemyVisuals.push({ data: en, mesh: eg, alive: true });
    });

    // Jaulas con ositos atrapados + haz vertical dorado guía
    const babyBodyGeo = new THREE.BoxGeometry(0.5, 0.64, 0.45);
    const babyHeadGeo = new THREE.BoxGeometry(0.48, 0.44, 0.44);
    const babyMat = new THREE.MeshStandardMaterial({ color: 0xc28a56 });
    activeLvl.cages.forEach((cg) => {
      const group = new THREE.Group();
      // Mini osito dentro
      const baby = new THREE.Mesh(babyBodyGeo, babyMat);
      baby.position.y = 0.38;
      const head = new THREE.Mesh(babyHeadGeo, babyMat);
      head.position.y = 0.88;
      group.add(baby, head);

      const bars = new THREE.Group();
      const barMat = new THREE.MeshStandardMaterial({ color: 0xe0a12d });
      [
        [-0.52, -0.52],
        [0.52, -0.52],
        [-0.52, 0.52],
        [0.52, 0.52],
      ].forEach(([bx, bz]) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.4, 0.1), barMat);
        post.position.set(bx, 0.7, bz);
        bars.add(post);
      });
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.14, 1.22), barMat);
      roof.position.y = 1.42;
      bars.add(roof);

      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.55, 14, 8, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
      );
      beacon.position.y = 7.2;
      bars.add(beacon);

      group.add(bars);
      group.position.set(cg.x, cg.y, cg.z);
      scene.add(group);
      cageVisuals.push({ data: cg, group, bars, baby });
    });

    // Sombra circular proyectada en la losa del pilar bajo Osito (clave para saltar con precisión)
    bearShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.52, 16),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42 })
    );
    bearShadow.rotation.x = -Math.PI / 2;
    scene.add(bearShadow);

    bearGroup = buildBearMesh();
    bearGroup.position.set(bear.x, bear.y, bear.z);
    scene.add(bearGroup);

    ctx.setMeta(`Sala ${idx + 1}: ${activeLvl.name}`);
    updateHud();
  }

  function findGroundUnder(x, z, curY) {
    let bestY = -999;
    for (const p of activeLvl.platforms) {
      const halfW = p.w * 0.5 + 0.35;
      const halfD = p.d * 0.5 + 0.35;
      if (Math.abs(x - p.x) <= halfW && Math.abs(z - p.z) <= halfD) {
        if (p.topY <= curY + 0.55 && p.topY > bestY) {
          bestY = p.topY;
        }
      }
    }
    return bestY;
  }

  function triggerJump() {
    if (!bear || levelCleared) return;
    const canFirst = bear.grounded || bear.coyoteTimer > 0;
    if (canFirst || bear.jumpsUsed < 2) {
      const firstJump = canFirst && bear.jumpsUsed === 0;
      bear.vy = firstJump ? 10.6 : 9.4;
      bear.grounded = false;
      bear.slamming = false;
      bear.coyoteTimer = 0;
      bear.jumpBufTimer = 0;
      bear.jumpsUsed = firstJump ? 1 : 2;
      sfx.tap();
      spawnSparkles(bear.x, bear.y, bear.z, 0xffffff, 5);
    } else {
      bear.jumpBufTimer = 0.14;
    }
  }

  function triggerAttack() {
    if (!bear || levelCleared) return;
    if (!bear.grounded) {
      // Panzazo hacia abajo para romper jaulas / aplastar enemigos
      bear.vy = Math.min(bear.vy, -13.5);
      bear.dashTimer = 0.26;
      bear.slamming = true;
    } else {
      // Giro / embestida rápida hacia adelante
      const fx = Math.sin(bear.rotY);
      const fz = Math.cos(bear.rotY);
      bear.vx = fx * 11.5;
      bear.vz = fz * 11.5;
      bear.dashTimer = 0.28;
    }
    sfx.clear(1);
    spawnSparkles(bear.x, bear.y, bear.z, 0xffe066, 7);
  }

  function step(dt, nowSec) {
    if (!bear || !activeLvl) return;

    // Input combinado: joystick táctil o teclado WASD/flechas
    let inX = joyState.dx;
    let inY = joyState.dy;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) inX -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) inX += 1;
    if (keys.has("ArrowUp") || keys.has("KeyW")) inY -= 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) inY += 1;

    const mag = Math.hypot(inX, inY);
    if (mag > 1) {
      inX /= mag;
      inY /= mag;
    }

    if (bear.dashTimer > 0) bear.dashTimer -= dt;
    if (bear.invuln > 0) bear.invuln -= dt;
    if (bear.coyoteTimer > 0) bear.coyoteTimer = Math.max(0, bear.coyoteTimer - dt);
    if (bear.jumpBufTimer > 0) bear.jumpBufTimer = Math.max(0, bear.jumpBufTimer - dt);

    const moveSpeed = 7.4;
    if (bear.dashTimer <= 0) {
      // Rotar dirección del joystick según cámara
      const cosY = Math.cos(camYaw);
      const sinY = Math.sin(camYaw);
      const worldX = inX * cosY + inY * sinY;
      const worldZ = -inX * sinY + inY * cosY;
      bear.vx += (worldX * moveSpeed - bear.vx) * Math.min(1, dt * 14);
      bear.vz += (worldZ * moveSpeed - bear.vz) * Math.min(1, dt * 14);
      if (Math.hypot(worldX, worldZ) > 0.14) {
        const targetRot = Math.atan2(worldX, worldZ);
        let diff = targetRot - bear.rotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        bear.rotY += diff * Math.min(1, dt * 12);
      }
    }

    bear.x += bear.vx * dt;
    bear.z += bear.vz * dt;

    // Empuje lateral contra muros sólidos de pilares más altos que Osito (permite cubrirse)
    for (const p of activeLvl.platforms) {
      if (p.topY <= bear.y + 0.42) continue;
      const halfW = p.w * 0.5 + 0.34;
      const halfD = p.d * 0.5 + 0.34;
      const dx = bear.x - p.x;
      const dz = bear.z - p.z;
      if (Math.abs(dx) < halfW && Math.abs(dz) < halfD) {
        const penX = halfW - Math.abs(dx);
        const penZ = halfD - Math.abs(dz);
        if (penX < penZ) {
          bear.x = p.x + (dx >= 0 ? halfW : -halfW);
          bear.vx = 0;
        } else {
          bear.z = p.z + (dz >= 0 ? halfD : -halfD);
          bear.vz = 0;
        }
      }
    }

    bear.vy -= 21 * dt;
    bear.y += bear.vy * dt;

    const wasGrounded = bear.grounded;
    const groundY = findGroundUnder(bear.x, bear.z, bear.y);
    bear.groundY = groundY > -900 ? groundY : bear.y - 3;

    if (groundY > -900 && bear.y <= groundY && bear.vy <= 0) {
      if (!wasGrounded && bear.slamming) {
        bear.slamming = false;
        bear.landSquash = 1.35;
        camShake = Math.max(camShake, 0.18);
        spawnRadialDust(bear.x, groundY, bear.z, 8);
      } else if (!wasGrounded && bear.vy < -3.5) {
        bear.landSquash = 1.0;
        spawnSparkles(bear.x, groundY, bear.z, 0xefe8dc, 3);
      } else {
        bear.slamming = false;
      }
      bear.y = groundY;
      bear.vy = 0;
      bear.grounded = true;
      bear.jumpsUsed = 0;
      bear.coyoteTimer = 0.13;
      if (bear.jumpBufTimer > 0) triggerJump();
    } else if (groundY === -999 || bear.y > groundY + 0.08) {
      if (wasGrounded && bear.vy <= 0) bear.coyoteTimer = 0.13;
      bear.grounded = false;
    }

    bear.hudTick += dt;
    if (bear.hudTick > 0.25) {
      bear.hudTick = 0;
      updateHud();
    }

    // Caída al vacío -> quita 2 puntos (1 corazón entero) y vuelve al centro
    if (bear.y < -12) {
      bear.hp = Math.max(0, bear.hp - 2);
      bear.x = 0;
      bear.y = 1.5;
      bear.z = 0;
      bear.vx = 0;
      bear.vy = 0;
      bear.vz = 0;
      bear.slamming = false;
      bear.invuln = 1.2;
      sfx.error();
      if (bear.hp <= 0) {
        bear.hp = bear.maxHp;
        showToast("¡Te recuperaste en la isla central!");
      } else {
        showToast("¡Cuidado con el borde! Volviste al centro");
      }
      updateHud();
    }

    // Animar muñeco del oso con estados diferenciados: Idle, Caminar lento, Correr rápido y Salto
    if (bearGroup) {
      const ud = bearGroup.userData;
      bearGroup.position.set(bear.x, bear.y, bear.z);
      bearGroup.rotation.y = bear.rotY + (bear.dashTimer > 0 ? bear.dashTimer * 18 : 0);

      const horizSpeed = Math.hypot(bear.vx, bear.vz);
      const speedRatio = Math.min(1, horizSpeed / moveSpeed);
      const targetRun = bear.grounded && speedRatio > 0.56 ? Math.min(1, (speedRatio - 0.52) / 0.36) : 0;
      bear.runBlend += (targetRun - bear.runBlend) * Math.min(1, dt * 10);
      bear.landSquash = Math.max(0, bear.landSquash - dt * 5.5);

      const rb = bear.runBlend;
      const lerp = (a, b, t) => a + (b - a) * t;
      const smooth = Math.min(1, dt * 14);

      // Parpadeo tierno cada ~3.6s
      const blinkCycle = nowSec % 3.7;
      const blinkScaleY = blinkCycle > 3.56 ? 0.12 : 1;
      ud.eyes.forEach((e) => {
        e.scale.y = blinkScaleY;
      });

      if (!bear.grounded) {
        // Pose de salto / caída
        const rising = bear.vy > 0;
        const airTargetX = rising ? -0.08 : 0.14;
        ud.rig.rotation.x = lerp(ud.rig.rotation.x, airTargetX, smooth);
        ud.rig.rotation.z = lerp(ud.rig.rotation.z, 0, smooth);
        ud.rig.position.y = lerp(ud.rig.position.y, 0, smooth);

        ud.legL.rotation.x = lerp(ud.legL.rotation.x, rising ? -0.62 : 0.32, smooth);
        ud.legR.rotation.x = lerp(ud.legR.rotation.x, rising ? 0.52 : -0.22, smooth);
        ud.armL.rotation.x = lerp(ud.armL.rotation.x, rising ? -1.15 : -0.35, smooth);
        ud.armR.rotation.x = lerp(ud.armR.rotation.x, rising ? -1.15 : -0.35, smooth);
        ud.armL.rotation.z = lerp(ud.armL.rotation.z, rising ? -0.45 : -0.82, smooth);
        ud.armR.rotation.z = lerp(ud.armR.rotation.z, rising ? 0.45 : 0.82, smooth);
        ud.headGroup.rotation.x = lerp(ud.headGroup.rotation.x, rising ? -0.14 : 0.16, smooth);
        ud.headGroup.rotation.z = lerp(ud.headGroup.rotation.z, 0, smooth);

        const stretchY = rising ? 1.09 : 0.96;
        const stretchXZ = rising ? 0.94 : 1.03;
        ud.rig.scale.set(
          lerp(ud.rig.scale.x, stretchXZ, smooth),
          lerp(ud.rig.scale.y, stretchY, smooth),
          lerp(ud.rig.scale.z, stretchXZ, smooth)
        );
      } else if (speedRatio > 0.08) {
        // Caminar lento (waddle tierno) vs Correr rápido (sprint inclinado + zancada amplia)
        bear.walkPhase += dt * (4.6 + speedRatio * 5.2);
        bear.runPhase += dt * (11.5 + speedRatio * 5.6);

        const wSin = Math.sin(bear.walkPhase);
        const wBob = Math.abs(Math.sin(bear.walkPhase));
        const rSin = Math.sin(bear.runPhase);
        const rBob = Math.abs(Math.sin(bear.runPhase));

        const legSwing = lerp(wSin * 0.46, rSin * 0.96, rb);
        const armSwing = lerp(-wSin * 0.42, -rSin * 1.02, rb);
        const armFlare = lerp(0.16, 0.34, rb);
        const leanFwd = lerp(0.05, 0.26, rb);
        const waddleRoll = lerp(wSin * 0.12, rSin * 0.055, rb);
        const bounceY = lerp(wBob * 0.065, rBob * 0.17, rb);

        ud.rig.rotation.x = lerp(ud.rig.rotation.x, leanFwd, smooth);
        ud.rig.rotation.z = lerp(ud.rig.rotation.z, waddleRoll, smooth);
        ud.rig.position.y = lerp(ud.rig.position.y, bounceY, smooth);

        ud.legL.rotation.x = legSwing;
        ud.legR.rotation.x = -legSwing;
        ud.armL.rotation.x = armSwing - rb * 0.18;
        ud.armR.rotation.x = -armSwing - rb * 0.18;
        ud.armL.rotation.z = lerp(ud.armL.rotation.z, -armFlare, smooth);
        ud.armR.rotation.z = lerp(ud.armR.rotation.z, armFlare, smooth);

        // Cabeza compensa inclinación al correr y balancea tiernamente al caminar
        ud.headGroup.rotation.x = lerp(ud.headGroup.rotation.x, -leanFwd * 0.65, smooth);
        ud.headGroup.rotation.z = lerp(ud.headGroup.rotation.z, -waddleRoll * 0.6, smooth);
        ud.headGroup.rotation.y = lerp(ud.headGroup.rotation.y, 0, smooth);

        // Squash al aterrizar
        const sq = bear.landSquash;
        ud.rig.scale.set(1 + sq * 0.16, 1 - sq * 0.18, 1 + sq * 0.16);

        // Motitas de polvo al correr rápido
        if (rb > 0.6) {
          bear.dustTimer += dt;
          if (bear.dustTimer > 0.15) {
            bear.dustTimer = 0;
            spawnSparkles(bear.x, bear.y + 0.05, bear.z, 0xefe8dc, 1);
          }
        }
      } else {
        // Idle tierno con respiración y mirada curiosa
        const breath = Math.sin(nowSec * 2.6);
        ud.rig.rotation.x = lerp(ud.rig.rotation.x, 0, smooth);
        ud.rig.rotation.z = lerp(ud.rig.rotation.z, 0, smooth);
        ud.rig.position.y = lerp(ud.rig.position.y, 0, smooth);

        ud.legL.rotation.x *= 0.84;
        ud.legR.rotation.x *= 0.84;
        ud.armL.rotation.x *= 0.84;
        ud.armR.rotation.x *= 0.84;
        ud.armL.rotation.z = lerp(ud.armL.rotation.z, -0.15 - breath * 0.025, smooth);
        ud.armR.rotation.z = lerp(ud.armR.rotation.z, 0.15 + breath * 0.025, smooth);

        ud.headGroup.rotation.x = lerp(ud.headGroup.rotation.x, breath * 0.03, smooth);
        ud.headGroup.rotation.z = lerp(ud.headGroup.rotation.z, Math.sin(nowSec * 1.35) * 0.055, smooth);
        ud.headGroup.rotation.y = lerp(ud.headGroup.rotation.y, Math.sin(nowSec * 0.85) * 0.09, smooth);

        const sq = bear.landSquash;
        ud.rig.scale.set(1 + sq * 0.16, 1 + breath * 0.024 - sq * 0.18, 1 + sq * 0.16);
      }

      // Física secundaria de la bufanda Slytherin y el Gorro de Link
      const windWave = Math.sin(nowSec * (4.5 + rb * 11));
      const scarfLift = bear.grounded ? (0.12 + speedRatio * 0.35 + rb * 0.55) : (bear.vy > 0 ? 0.05 : 0.95);
      ud.scarfTailL.rotation.x = lerp(ud.scarfTailL.rotation.x, scarfLift + windWave * (0.06 + rb * 0.16), smooth);
      ud.scarfTailR.rotation.x = lerp(ud.scarfTailR.rotation.x, scarfLift * 0.92 - windWave * (0.06 + rb * 0.14), smooth);

      if (ud.hatSegs) {
        const hatDrag = bear.grounded ? (speedRatio * 0.16 + rb * 0.32) : (-bear.vy * 0.035);
        ud.hatSegs.seg1.rotation.x = lerp(ud.hatSegs.seg1.rotation.x, hatDrag + windWave * (0.04 + rb * 0.12), smooth);
        ud.hatSegs.seg2.rotation.x = lerp(ud.hatSegs.seg2.rotation.x, hatDrag * 1.15 - windWave * (0.07 + rb * 0.2), smooth);
        ud.hatSegs.seg2.rotation.z = lerp(ud.hatSegs.seg2.rotation.z, Math.cos(nowSec * (3.2 + rb * 9)) * (0.04 + rb * 0.1), smooth);
      }

      bearGroup.visible = bear.invuln <= 0 || Math.floor(nowSec * 14) % 2 === 0;
    }

    if (bearShadow) {
      bearShadow.visible = groundY > -900;
      if (groundY > -900) {
        const heightAbove = Math.max(0, bear.y - groundY);
        const s = Math.max(0.4, 1 - heightAbove * 0.12);
        bearShadow.position.set(bear.x, groundY + 0.03, bear.z);
        bearShadow.scale.set(s, s, 1);
      }
    }

    // Llamas de braseros de mazmorra
    for (const fl of flameVisuals) {
      const pulse = 1 + Math.sin(nowSec * 7.5 + fl.phase) * 0.14;
      fl.mesh.rotation.y = nowSec * 1.9 + fl.phase;
      fl.mesh.scale.set(0.82 * pulse, 1.35 * (1 + Math.cos(nowSec * 9 + fl.phase) * 0.16), 0.82 * pulse);
    }

    // Monedas
    coinVisuals.forEach((cv) => {
      if (cv.taken) return;
      cv.mesh.rotation.y = nowSec * 2.6;
      const dist = Math.hypot(bear.x - cv.data.x, bear.y + 0.7 - cv.data.y, bear.z - cv.data.z);
      if (dist < 1.25) {
        cv.taken = true;
        cv.mesh.visible = false;
        if (!isLevelDone("bear3d", lvlIdx)) addRupees(1, false);
        sfx.rupee();
        spawnSparkles(cv.data.x, cv.data.y, cv.data.z, 0x35c68d, 5);
        spawnSparkles(cv.data.x, cv.data.y, cv.data.z, 0xffd166, 3);
        updateHud();
        renderHatsBar();
      }
    });

    // Enemigos terrestres (abejas: quitan 2 puntos / 1 corazón entero)
    enemyVisuals.forEach((ev) => {
      if (!ev.alive) return;
      const ang = nowSec * ev.data.speed + ev.data.phase;
      const ex = ev.data.cx + Math.cos(ang) * ev.data.radius;
      const ez = ev.data.cz + Math.sin(ang) * ev.data.radius;
      ev.mesh.position.set(ex, ev.data.y + Math.abs(Math.sin(nowSec * 5)) * 0.14, ez);
      ev.mesh.rotation.y = -ang;

      const dHoriz = Math.hypot(bear.x - ex, bear.z - ez);
      const dy = bear.y - ev.data.y;
      if (dHoriz < 1.05 && Math.abs(dy) < 1.25) {
        if ((bear.vy < -0.5 && dy > 0.25) || bear.dashTimer > 0) {
          ev.alive = false;
          ev.mesh.visible = false;
          if (bear.vy < 0) {
            bear.vy = 8.4;
            bear.slamming = false;
          }
          if (!isLevelDone("bear3d", lvlIdx)) addRupees(2, false);
          sfx.clear(2);
          spawnSparkles(ex, ev.data.y, ez, 0x9b5de5, 10);
          updateHud();
          renderHatsBar();
        } else if (bear.invuln <= 0) {
          damageBear(2, (bear.x - ex) * 6, (bear.z - ez) * 6, 5.5, 1.4);
        }
      }
    });

    // Magos en torres inaccesibles: rotan mirando a Osito, cargan báculo 0.65s y disparan proyectiles 3D
    const CHARGE_DUR = 0.65;
    for (const wv of wizardVisuals) {
      const targetYaw = Math.atan2(bear.x - wv.data.x, bear.z - wv.data.z);
      let yawDiff = targetYaw - wv.wizardRig.rotation.y;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      wv.wizardRig.rotation.y += yawDiff * Math.min(1, dt * 6);

      const distToBear = Math.hypot(bear.x - wv.data.x, bear.y + 0.7 - (wv.data.topY + 1.2), bear.z - wv.data.z);

      if (!levelCleared && distToBear < 34) {
        if (!wv.charging) {
          wv.cooldown -= dt;
          if (wv.cooldown <= 0) {
            wv.charging = true;
            wv.chargeTimer = 0;
          }
        } else {
          wv.chargeTimer += dt;
          const p = Math.min(1, wv.chargeTimer / CHARGE_DUR);
          wv.crystalMesh.rotation.y += dt * (4 + p * 14);
          wv.crystalMesh.scale.setScalar(1 + p * 1.15);
          wv.crystalMat.emissiveIntensity = 0.75 + p * 2.8;
          wv.haloMesh.scale.setScalar(1 + p * 1.45);
          wv.haloMat.opacity = 0.24 + p * 0.68;
          wv.staffGroup.rotation.x = p * 0.34;

          if (wv.chargeTimer >= CHARGE_DUR) {
            wv.charging = false;
            wv.chargeTimer = 0;
            wv.cooldown = wv.data.fireInterval + Math.random() * 0.35;
            wv.crystalMesh.scale.setScalar(1);
            wv.crystalMat.emissiveIntensity = 0.75;
            wv.haloMesh.scale.setScalar(1);
            wv.haloMat.opacity = 0.24;
            wv.staffGroup.rotation.x = 0;

            wv.crystalMesh.getWorldPosition(wv.worldCrystalPos);
            const sx = wv.worldCrystalPos.x;
            const sy = wv.worldCrystalPos.y;
            const sz = wv.worldCrystalPos.z;
            spawnWizardProjectile(
              sx,
              sy,
              sz,
              bear.x - sx,
              bear.y + 0.75 - sy,
              bear.z - sz,
              wv.data.projSpeed
            );
            spawnSparkles(sx, sy - 0.5, sz, 0xf0abfc, 5);
          }
        }
      } else {
        if (wv.charging) {
          wv.charging = false;
          wv.chargeTimer = 0;
          wv.cooldown = Math.max(wv.cooldown, 0.8);
          wv.crystalMesh.scale.setScalar(1);
          wv.crystalMat.emissiveIntensity = 0.75;
          wv.haloMesh.scale.setScalar(1);
          wv.haloMat.opacity = 0.24;
          wv.staffGroup.rotation.x = 0;
        }
        wv.crystalMesh.rotation.y += dt * 1.8;
      }
    }

    // Proyectiles mágicos de los magos: chocan con pilares (cobertura), caducan o impactan a Osito (-2 hp)
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i];
      pr.life -= dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.z += pr.vz * dt;
      pr.mesh.position.set(pr.x, pr.y, pr.z);
      pr.core.rotation.x += dt * 9;
      pr.core.rotation.y += dt * 11;

      pr.trailTimer += dt;
      if (pr.trailTimer >= 0.055) {
        pr.trailTimer = 0;
        spawnSparkles(pr.x, pr.y - 0.55, pr.z, 0xe879f9, 1);
      }

      let remove = pr.life <= 0 || pr.y < -20;

      // Colisión contra el cuerpo sólido de cualquier pilar/plataforma
      if (!remove) {
        for (const p of activeLvl.platforms) {
          if (
            pr.y <= p.topY + 0.14 &&
            Math.abs(pr.x - p.x) <= p.w * 0.5 + 0.22 &&
            Math.abs(pr.z - p.z) <= p.d * 0.5 + 0.22
          ) {
            remove = true;
            spawnSparkles(pr.x, pr.y - 0.5, pr.z, 0xd946ef, 6);
            break;
          }
        }
      }

      // Impacto contra Osito (-2 puntos = 1 corazón entero)
      if (!remove) {
        const distBear = Math.hypot(pr.x - bear.x, pr.y - (bear.y + 0.75), pr.z - bear.z);
        if (distBear < 0.82) {
          remove = true;
          spawnSparkles(pr.x, pr.y - 0.4, pr.z, 0xfef08a, 8);
          if (bear.invuln <= 0) {
            const hLen = Math.hypot(pr.vx, pr.vz) || 1;
            damageBear(2, (pr.vx / hLen) * 6.0, (pr.vz / hLen) * 6.0, 4.8, 1.3);
          }
        }
      }

      if (remove) {
        scene.remove(pr.mesh);
        projectiles.splice(i, 1);
      }
    }

    // Murciélagos perseguidores: aleteo rápido, persiguen dentro de 10.5u y quitan 1 hp (½ corazón)
    for (const bv of batVisuals) {
      if (!bv.alive) continue;
      const flap = Math.sin(nowSec * 18 + bv.data.phase) * 0.78;
      bv.wingL.rotation.z = flap;
      bv.wingR.rotation.z = -flap;

      if (bv.chaseCooldown > 0) bv.chaseCooldown = Math.max(0, bv.chaseCooldown - dt);

      const dxB = bear.x - bv.x;
      const dyB = bear.y + 0.9 - bv.y;
      const dzB = bear.z - bv.z;
      const distBear = Math.hypot(dxB, dyB, dzB);

      if (bv.chaseCooldown > 0) {
        // Rebote tras golpear a Osito: frena suavemente sin acosar en bucle
        const damp = Math.max(0, 1 - dt * 3.2);
        bv.vx *= damp;
        bv.vy *= damp;
        bv.vz *= damp;
      } else if (!levelCleared && distBear <= 10.5) {
        // Persecución suave en 3D (más lenta que moveSpeed = 7.4 de Osito)
        const inv = 1 / (distBear || 1);
        const tvx = dxB * inv * bv.data.speed;
        const tvy = dyB * inv * bv.data.speed * 0.85;
        const tvz = dzB * inv * bv.data.speed;
        const steer = Math.min(1, dt * 4.5);
        bv.vx += (tvx - bv.vx) * steer;
        bv.vy += (tvy - bv.vy) * steer;
        bv.vz += (tvz - bv.vz) * steer;
      } else {
        // Patrulla orbital en su zona
        const orbitAng = nowSec * 1.35 + bv.data.phase;
        const tx = bv.data.homeX + Math.cos(orbitAng) * bv.data.orbitR;
        const ty = bv.data.homeY + Math.sin(nowSec * 2.6 + bv.data.phase) * 0.42;
        const tz = bv.data.homeZ + Math.sin(orbitAng) * bv.data.orbitR;
        const steer = Math.min(1, dt * 3.0);
        bv.vx += ((tx - bv.x) * 1.8 - bv.vx) * steer;
        bv.vy += ((ty - bv.y) * 1.8 - bv.vy) * steer;
        bv.vz += ((tz - bv.z) * 1.8 - bv.vz) * steer;
      }

      bv.x += bv.vx * dt;
      bv.y += bv.vy * dt;
      bv.z += bv.vz * dt;
      bv.mesh.position.set(bv.x, bv.y, bv.z);

      const hSpeed = Math.hypot(bv.vx, bv.vz);
      if (hSpeed > 0.15) {
        const targetYaw = Math.atan2(bv.vx, bv.vz);
        let diff = targetYaw - bv.mesh.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        bv.mesh.rotation.y += diff * Math.min(1, dt * 10);
      }

      const dHoriz = Math.hypot(bear.x - bv.x, bear.z - bv.z);
      const dyHit = bear.y + 0.7 - bv.y;
      if (dHoriz < 1.12 && Math.abs(dyHit) < 1.15) {
        if ((bear.vy < -0.5 && bear.y > bv.y - 0.18) || bear.dashTimer > 0) {
          bv.alive = false;
          bv.mesh.visible = false;
          if (bear.vy < 0) {
            bear.vy = 8.4;
            bear.slamming = false;
          }
          if (!isLevelDone("bear3d", lvlIdx)) addRupees(2, false);
          sfx.clear(2);
          spawnSparkles(bv.x, bv.y - 0.3, bv.z, 0xb57cff, 10);
          updateHud();
          renderHatsBar();
        } else if (bear.invuln <= 0 && bv.chaseCooldown <= 0) {
          const pushLen = Math.hypot(bear.x - bv.x, bear.z - bv.z) || 1;
          const px = (bear.x - bv.x) / pushLen;
          const pz = (bear.z - bv.z) / pushLen;
          // Murciélago hace poco daño (1 punto = ½ corazón), empuja leve y rebota con cooldown 1.3s
          damageBear(1, px * 4.8, pz * 4.8, 3.8, 1.1);
          bv.vx = -px * 6.4;
          bv.vz = -pz * 6.4;
          bv.vy = 2.4;
          bv.chaseCooldown = 1.3;
          spawnSparkles(bv.x, bv.y - 0.3, bv.z, 0xff7849, 6);
        }
      }
    }

    // Jaulas de ositos
    cageVisuals.forEach((cv) => {
      if (!cv.data.freed) {
        cv.baby.position.y = 0.38 + Math.abs(Math.sin(nowSec * 3.5)) * 0.12;
        const dist = Math.hypot(bear.x - cv.data.x, bear.y - cv.data.y, bear.z - cv.data.z);
        if (dist < 1.55) {
          cv.data.freed = true;
          cv.bars.visible = false;
          sfx.clear(2);
          launchConfetti();
          spawnSparkles(cv.data.x, cv.data.y + 0.6, cv.data.z, 0xffe066, 14);
          updateHud();
          const left = activeLvl.cages.filter((c) => !c.freed).length;
          if (left > 0) {
            showToast(`¡Osito libre! Quedan ${left}`);
          } else if (!levelCleared) {
            levelCleared = true;
            markLevelDone("bear3d", lvlIdx, ctx.isDaily);
            setTimeout(() => {
              showVictory({
                emoji: "🐻",
                title: `¡Sala ${lvlIdx + 1} liberada!`,
                msg: `Rescataste a todos los ositos en ${activeLvl.name}.`,
                nextLabel: "Siguiente isla →",
                onNext: () => initLevel(lvlIdx + 1),
                onHub: ctx.onExit,
              });
            }, 380);
          }
        }
      } else {
        cv.baby.rotation.y = nowSec * 4;
        cv.baby.position.y = 0.38 + Math.abs(Math.sin(nowSec * 6)) * 0.25;
      }
    });

    // Partículas 3D
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.vy -= 14 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(Math.max(0.05, p.life * 1.8));
      if (p.life <= 0) {
        scene.remove(p.mesh);
        particles.splice(i, 1);
      }
    }

    // Cámara suave en tercera persona
    if (camera) {
      camShake = Math.max(0, camShake - dt * 1.6);
      const camDist = 10.5;
      const desiredX = bear.x + Math.sin(camYaw) * camDist;
      const desiredZ = bear.z + Math.cos(camYaw) * camDist;
      const desiredY = bear.y + 6.4;
      camera.position.x += (desiredX - camera.position.x) * Math.min(1, dt * 8);
      camera.position.y += (desiredY - camera.position.y) * Math.min(1, dt * 7);
      camera.position.z += (desiredZ - camera.position.z) * Math.min(1, dt * 8);
      if (camShake > 0.001) {
        const amp = camShake * camShake * 0.45;
        camera.position.x += (Math.sin(nowSec * 47) * 0.7 + (Math.random() - 0.5) * 0.6) * amp;
        camera.position.y += (Math.cos(nowSec * 53) * 0.7 + (Math.random() - 0.5) * 0.6) * amp;
        camera.position.z += (Math.sin(nowSec * 41) * 0.5 + (Math.random() - 0.5) * 0.5) * amp;
      }
      camera.lookAt(bear.x, bear.y + 1.1, bear.z);
    }
  }

  function initLevel(idx) {
    lvlIdx = Math.max(0, idx);
    const slot = ctx.body.querySelector(".b3-strip-slot");
    if (slot) {
      slot.innerHTML = "";
      renderLevelStrip(slot, "bear3d", Infinity, lvlIdx, initLevel);
    }
    buildWorld(lvlIdx);
    renderHatsBar();
  }

  async function setup() {
    const body = ctx.body;
    body.innerHTML = "";

    const stripSlot = document.createElement("div");
    stripSlot.className = "b3-strip-slot";
    body.appendChild(stripSlot);

    hudEl = document.createElement("div");
    hudEl.className = "panel b3-hud";
    body.appendChild(hudEl);

    viewportEl = document.createElement("div");
    viewportEl.className = "b3-viewport";

    const camHint = document.createElement("div");
    camHint.className = "b3-cam-hint";
    camHint.textContent = "Deslizá arriba para girar cámara";
    viewportEl.appendChild(camHint);

    // Joystick virtual multi-touch
    const joyEl = document.createElement("div");
    joyEl.className = "b3-joy";
    const knobEl = document.createElement("div");
    knobEl.className = "b3-joy-knob";
    joyEl.appendChild(knobEl);
    viewportEl.appendChild(joyEl);

    const actions = document.createElement("div");
    actions.className = "b3-actions";
    const atkBtn = document.createElement("button");
    atkBtn.type = "button";
    atkBtn.className = "b3-btn attack";
    atkBtn.title = "Golpe / Panzazo";
    atkBtn.textContent = "🐾";
    atkBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      triggerAttack();
    });
    const jumpBtn = document.createElement("button");
    jumpBtn.type = "button";
    jumpBtn.className = "b3-btn jump";
    jumpBtn.title = "Saltar / Doble salto";
    jumpBtn.textContent = "↑";
    jumpBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      triggerJump();
    });
    actions.appendChild(atkBtn);
    actions.appendChild(jumpBtn);
    viewportEl.appendChild(actions);

    body.appendChild(viewportEl);

    hatsEl = document.createElement("div");
    hatsEl.className = "b3-hats";
    body.appendChild(hatsEl);

    // Manejo táctil del joystick y cámara independientes (soporta multi-touch)
    const updateJoyFromPoint = (clientX, clientY) => {
      const r = joyEl.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const maxR = r.width * 0.42;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      knobEl.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      joyState.dx = dx / maxR;
      joyState.dy = dy / maxR;
    };

    joyEl.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      joyState.active = true;
      joyState.pointerId = e.pointerId;
      updateJoyFromPoint(e.clientX, e.clientY);
    });

    viewportEl.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".b3-joy") || e.target.closest(".b3-actions")) return;
      camDrag = { active: true, pointerId: e.pointerId, lastX: e.clientX };
    });

    const onWinMove = (e) => {
      if (joyState.active && e.pointerId === joyState.pointerId) {
        updateJoyFromPoint(e.clientX, e.clientY);
      } else if (camDrag.active && e.pointerId === camDrag.pointerId) {
        const dx = e.clientX - camDrag.lastX;
        camDrag.lastX = e.clientX;
        camYaw -= dx * 0.008;
      }
    };

    const onWinUp = (e) => {
      if (joyState.active && e.pointerId === joyState.pointerId) {
        joyState.active = false;
        joyState.pointerId = null;
        joyState.dx = 0;
        joyState.dy = 0;
        knobEl.style.transform = "translate(-50%, -50%)";
      }
      if (camDrag.active && e.pointerId === camDrag.pointerId) {
        camDrag.active = false;
        camDrag.pointerId = null;
      }
    };

    const onKeyDown = (e) => {
      keys.add(e.code);
      if (e.code === "Space") triggerJump();
      if (e.code === "KeyE" || e.code === "ShiftLeft") triggerAttack();
    };
    const onKeyUp = (e) => keys.delete(e.code);

    window.addEventListener("pointermove", onWinMove);
    window.addEventListener("pointerup", onWinUp);
    window.addEventListener("pointercancel", onWinUp);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    ctx.onCleanup?.(() => {
      mounted = false;
      window.removeEventListener("pointermove", onWinMove);
      window.removeEventListener("pointerup", onWinUp);
      window.removeEventListener("pointercancel", onWinUp);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      cleanupScene();
    });

    try {
      THREE = await import("../vendor/three.module.min.js");
      if (!mounted) return;
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      const rect = viewportEl.getBoundingClientRect();
      const w = Math.max(280, Math.round(rect.width));
      const h = Math.max(300, Math.round(rect.height));
      renderer.setSize(w, h, false);
      viewportEl.insertBefore(renderer.domElement, viewportEl.firstChild);

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(52, w / h, 0.2, 160);

      initLevel(lvlIdx);

      let prevTs = performance.now();
      const animate = (ts) => {
        if (!mounted || !viewportEl.isConnected) {
          renderer?.setAnimationLoop(null);
          return;
        }
        if (document.hidden) {
          prevTs = ts;
          return;
        }
        const dt = Math.min(0.045, Math.max(0.004, (ts - prevTs) / 1000 || 0.016));
        prevTs = ts;
        step(dt, ts / 1000);
        if (renderer && scene && camera) {
          renderer.render(scene, camera);
        }
      };
      renderer.setAnimationLoop(animate);
    } catch (err) {
      console.error("bear3d init error:", err);
      const msg = document.createElement("div");
      msg.style.cssText = "padding:24px;text-align:center;color:#E5E7EB;font-weight:700;";
      msg.textContent = "Este dispositivo no habilitó WebGL 3D.";
      viewportEl.prepend(msg);
      activeLvl = getLevel(lvlIdx);
      updateHud();
      renderHatsBar();
    }
  }

  ctx.setTools([
    {
      label: "◎",
      title: "Centrar cámara",
      onClick: () => {
        if (!bear) return;
        camYaw = bear.rotY + Math.PI;
        sfx.tap();
      },
    },
    {
      label: "↻",
      title: "Reiniciar isla",
      onClick: () => {
        sfx.tap();
        initLevel(lvlIdx);
      },
    },
  ]);

  setup();
}
