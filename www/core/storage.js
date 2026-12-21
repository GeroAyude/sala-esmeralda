const STORAGE_KEY = "mente_agil_save_v1";

export function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function defaultInventory() {
  return {
    uiSkins: ["esmeralda"],
    gameSkins: {
      snake: ["emerald"],
      blockblast: ["classic"],
      nutsort: ["classic"],
      busjam: ["classic"],
      minesweeper: ["classic"],
      flow: ["classic"],
    },
    hats: ["link", "none"],
    hints: 3,
  };
}

function defaultEquipped() {
  return {
    uiSkin: "esmeralda",
    snakeSkin: "emerald",
    blockblastSkin: "classic",
    nutsortSkin: "classic",
    busjamSkin: "classic",
    minesweeperSkin: "classic",
    flowSkin: "classic",
    bearHat: "link",
  };
}

function defaultState() {
  return {
    version: 2,
    theme: "light",
    sound: true,
    haptics: true,
    streak: 0,
    lastPlayDate: "",
    dailyDoneDate: "",
    rupees: 0,
    rupeesMigratedV3: false,
    inventory: defaultInventory(),
    equipped: defaultEquipped(),
    completed: {}, // { gameId: [levelIdx, ...] }
    lastLevel: {}, // { gameId: number }
    best: {},      // { gameId: number }
    extra: {},     // { gameId: { ... } }
  };
}

function normalizeState(raw) {
  const base = defaultState();
  const s = { ...base, ...(raw && typeof raw === "object" ? raw : {}) };
  const inv = s.inventory && typeof s.inventory === "object" ? s.inventory : {};
  const defInv = defaultInventory();
  const gs = inv.gameSkins && typeof inv.gameSkins === "object" ? inv.gameSkins : {};
  s.inventory = {
    uiSkins: Array.isArray(inv.uiSkins) && inv.uiSkins.length ? [...new Set(["esmeralda", ...inv.uiSkins])] : defInv.uiSkins,
    gameSkins: {
      snake: Array.isArray(gs.snake) && gs.snake.length ? [...new Set(["emerald", ...gs.snake])] : defInv.gameSkins.snake,
      blockblast: Array.isArray(gs.blockblast) && gs.blockblast.length ? [...new Set(["classic", ...gs.blockblast])] : defInv.gameSkins.blockblast,
      nutsort: Array.isArray(gs.nutsort) && gs.nutsort.length ? [...new Set(["classic", ...gs.nutsort])] : defInv.gameSkins.nutsort,
      busjam: Array.isArray(gs.busjam) && gs.busjam.length ? [...new Set(["classic", ...gs.busjam])] : defInv.gameSkins.busjam,
      minesweeper: Array.isArray(gs.minesweeper) && gs.minesweeper.length ? [...new Set(["classic", ...gs.minesweeper])] : defInv.gameSkins.minesweeper,
      flow: Array.isArray(gs.flow) && gs.flow.length ? [...new Set(["classic", ...gs.flow])] : defInv.gameSkins.flow,
    },
    hats: Array.isArray(inv.hats) && inv.hats.length ? [...new Set(["link", "none", ...inv.hats])] : defInv.hats,
    hints: Number.isFinite(inv.hints) ? Math.max(0, Math.floor(inv.hints)) : defInv.hints,
  };
  s.equipped = { ...defaultEquipped(), ...(s.equipped && typeof s.equipped === "object" ? s.equipped : {}) };
  s.rupees = Number.isFinite(s.rupees) ? Math.max(0, Math.floor(s.rupees)) : 0;

  // Migración única de monedas/gorros previos de Osito 3D al sistema global de Rupias
  if (!s.rupeesMigratedV3) {
    const b3 = s.extra?.bear3d;
    if (b3 && typeof b3 === "object") {
      if (Number.isFinite(b3.coins) && b3.coins > 0) {
        s.rupees += Math.floor(b3.coins);
      }
      if (Array.isArray(b3.unlockedHats)) {
        s.inventory.hats = [...new Set([...s.inventory.hats, ...b3.unlockedHats])];
      }
      if (typeof b3.equippedHat === "string" && s.inventory.hats.includes(b3.equippedHat)) {
        s.equipped.bearHat = b3.equippedHat;
      }
    }
    s.rupeesMigratedV3 = true;
  }
  return s;
}

let state = loadState();
let lastRupeeAward = 0;

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return normalizeState(null);
    return normalizeState(JSON.parse(raw));
  } catch {
    return normalizeState(null);
  }
}

export function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function getState() {
  return state;
}

export function getRupees() {
  return state.rupees || 0;
}

export function addRupees(amount, recordForVictory = false) {
  const n = Math.max(0, Math.floor(Number(amount) || 0));
  if (n <= 0) return 0;
  state.rupees = (state.rupees || 0) + n;
  if (recordForVictory) lastRupeeAward += n;
  saveState();
  return n;
}

export function spendRupees(amount) {
  const n = Math.max(0, Math.floor(Number(amount) || 0));
  if ((state.rupees || 0) < n) return false;
  state.rupees -= n;
  saveState();
  return true;
}

export function consumeLastRupeeAward() {
  const val = lastRupeeAward;
  lastRupeeAward = 0;
  return val;
}

export function hasItem(category, id, subKey = null) {
  if (category === "uiSkins") return state.inventory.uiSkins.includes(id);
  if (category === "hats") return state.inventory.hats.includes(id);
  if (category === "gameSkins" && subKey) {
    const arr = state.inventory.gameSkins[subKey] || [];
    return arr.includes(id);
  }
  return false;
}

export function unlockItem(category, id, cost, subKey = null) {
  if (hasItem(category, id, subKey)) return { ok: true, already: true };
  if (!spendRupees(cost)) return { ok: false, reason: "insufficient" };
  if (category === "uiSkins") state.inventory.uiSkins.push(id);
  else if (category === "hats") state.inventory.hats.push(id);
  else if (category === "gameSkins" && subKey) {
    if (!state.inventory.gameSkins[subKey]) state.inventory.gameSkins[subKey] = [];
    state.inventory.gameSkins[subKey].push(id);
  }
  saveState();
  return { ok: true, already: false };
}

export function equipItem(slot, id) {
  state.equipped[slot] = id;
  saveState();
}

export function getEquipped(slot) {
  return state.equipped[slot];
}

export function getHintTokens() {
  return state.inventory.hints || 0;
}

export function addHintTokens(count) {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  state.inventory.hints = (state.inventory.hints || 0) + n;
  saveState();
  return state.inventory.hints;
}

export function consumeHintToken() {
  if ((state.inventory.hints || 0) <= 0) return false;
  state.inventory.hints -= 1;
  saveState();
  return true;
}

export function touchPlayToday(isDaily = false) {
  const today = todayStr();
  if (state.lastPlayDate !== today) {
    if (state.lastPlayDate) {
      const prev = new Date(state.lastPlayDate + "T00:00:00");
      const cur = new Date(today + "T00:00:00");
      const diffDays = Math.round((cur - prev) / 86400000);
      state.streak = diffDays === 1 ? (state.streak || 0) + 1 : 1;
    } else {
      state.streak = 1;
    }
    state.lastPlayDate = today;
  }
  if (isDaily) state.dailyDoneDate = today;
  saveState();
}

export function markLevelDone(gameId, lvlIdx, isDaily = false, rewardOverride = null) {
  if (!state.completed[gameId]) state.completed[gameId] = [];
  const alreadyDone = state.completed[gameId].includes(lvlIdx);
  if (!alreadyDone) {
    state.completed[gameId].push(lvlIdx);
    state.completed[gameId].sort((a, b) => a - b);
  }
  if (!isDaily) {
    if (!state.lastLevel || typeof state.lastLevel !== "object") state.lastLevel = {};
    state.lastLevel[gameId] = lvlIdx + 1;
  }

  // Anti-farmeo: solo otorga Rupias en niveles nuevos (o reto diario del día no completado aún)
  let awarded = 0;
  const today = todayStr();
  const dailyBonusFresh = isDaily && state.dailyDoneDate !== today;
  if (!alreadyDone) {
    awarded = Number.isFinite(rewardOverride) ? rewardOverride : 12;
  }
  if (dailyBonusFresh) {
    awarded = Math.max(awarded, 25);
  }
  if (awarded > 0) {
    addRupees(awarded, true);
  }

  touchPlayToday(isDaily);
  saveState();
  return { alreadyDone, awarded };
}

export function setLastLevel(gameId, lvlIdx) {
  if (!Number.isFinite(lvlIdx) || lvlIdx < 0) return;
  if (!state.lastLevel || typeof state.lastLevel !== "object") state.lastLevel = {};
  state.lastLevel[gameId] = Math.floor(lvlIdx);
  saveState();
}

export function getActiveLevel(gameId) {
  const last = state.lastLevel && Number.isInteger(state.lastLevel[gameId]) ? state.lastLevel[gameId] : null;
  if (last === null) return getNextPendingLevel(gameId);
  if (!isLevelDone(gameId, last)) return last;
  const done = new Set(Array.isArray(state.completed[gameId]) ? state.completed[gameId] : []);
  let i = last;
  while (done.has(i)) i++;
  return i;
}

export function setBestScore(gameId, score) {
  const prev = Number(state.best[gameId] || 0);
  if (score > prev) {
    state.best[gameId] = score;
  }
  touchPlayToday(false);
  saveState();
}

export function isLevelDone(gameId, lvlIdx) {
  return Array.isArray(state.completed[gameId]) && state.completed[gameId].includes(lvlIdx);
}

export function getCompletedCount(gameId) {
  return Array.isArray(state.completed[gameId]) ? state.completed[gameId].length : 0;
}

export function getNextPendingLevel(gameId) {
  const arr = state.completed[gameId];
  if (!Array.isArray(arr) || arr.length === 0) return 0;
  const done = new Set(arr);
  let i = 0;
  while (done.has(i)) i++;
  return i;
}

export function getExtraState(key, fallback) {
  const map = state.extra && typeof state.extra === "object" ? state.extra : {};
  const val = map[key];
  return val && typeof val === "object" ? { ...fallback, ...val } : { ...fallback };
}

export function setExtraState(key, val) {
  if (!state.extra || typeof state.extra !== "object") state.extra = {};
  state.extra[key] = val;
  saveState();
}

export function exportProgressJson() {
  return JSON.stringify(state, null, 2);
}

export function importProgressJson(text) {
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== "object" || typeof parsed.completed !== "object") {
    throw new Error("Archivo inválido");
  }
  state = normalizeState(parsed);
  saveState();
  return state;
}

export function resetAllProgress() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
  state = normalizeState(null);
  lastRupeeAward = 0;
  saveState();
  return state;
}
