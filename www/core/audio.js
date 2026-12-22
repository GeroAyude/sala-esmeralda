import { getState } from "./storage.js";

let ctx = null;

function handleVisibility(visible) {
  if (!ctx) return;
  if (!visible && ctx.state === "running") {
    ctx.suspend().catch(() => {});
  } else if (visible && getState().sound && ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => handleVisibility(!document.hidden));
}
if (typeof window !== "undefined") {
  const prevHook = window.__MENTE_VISIBILITY__;
  window.__MENTE_VISIBILITY__ = (visible) => {
    handleVisibility(visible);
    if (typeof prevHook === "function") prevHook(visible);
    window.dispatchEvent(new CustomEvent("mente:visibility", { detail: { visible } }));
  };
}

function ensureCtx() {
  if (!getState().sound) return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) ctx = new AudioCtx();
  }
  if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

function tone(f0, f1, dur, type = "sine", gainVal = 0.08, delay = 0) {
  const c = ensureCtx();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gainVal, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function vibrate(ms = 12, kind = null) {
  if (getState().haptics === false) return;
  try {
    if (kind && window.MenteNative?.haptic) window.MenteNative.haptic(kind);
    else if (window.MenteNative?.vibrate) window.MenteNative.vibrate(ms);
    else if (navigator.vibrate) navigator.vibrate(ms);
  } catch {
    // ignore
  }
}

function pitchJitter() {
  return 1 + (Math.random() - 0.5) * 0.032;
}

export const sfx = {
  tap() {
    const jitter = pitchJitter();
    tone(420 * jitter, 520 * jitter, 0.055, "sine", 0.05);
    vibrate(8, "tick");
  },
  place() {
    const jitter = pitchJitter();
    tone(320 * jitter, 480 * jitter, 0.08, "triangle", 0.07);
    tone(640 * jitter, 960 * jitter, 0.052, "sine", 0.07 * 0.28);
    vibrate(12, "click");
  },
  clear(combo = 1) {
    const base = 440 * Math.pow(1.12, Math.min(combo, 6));
    tone(base, base * 1.4, 0.14, "triangle", 0.09);
    tone(base * 2, base * 2.8, 0.09, "sine", 0.09 * 0.28);
    vibrate(18, "double");
  },
  error() {
    tone(200, 130, 0.13, "sawtooth", 0.05);
    vibrate(25, "heavy");
  },
  rupee() {
    tone(987.77, 995, 0.075, "triangle", 0.07, 0);
    tone(1318.51, 1328, 0.16, "sine", 0.085, 0.055);
    vibrate(10, "tick");
  },
  hit() {
    tone(175, 68, 0.14, "sawtooth", 0.065);
    tone(110, 48, 0.16, "triangle", 0.08);
    vibrate(26, "heavy");
  },
  bubble(step = 0) {
    const f = 360 + (step % 7) * 55;
    tone(f, f * 1.45, 0.075, "sine", 0.065);
    vibrate(10, "tick");
  },
  snap(step = 0) {
    const f = 520 + (step % 6) * 45;
    tone(f, f * 1.18, 0.06, "triangle", 0.075);
    vibrate(14, "click");
  },
  peel() {
    tone(480, 920, 0.22, "sine", 0.07);
    vibrate(20, "tick");
  },
  note(step = 0) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const f = scale[((step % scale.length) + scale.length) % scale.length];
    tone(f, f * 1.01, 0.14, "sine", 0.065);
    vibrate(8, "tick");
  },
  combo(n = 2) {
    const steps = Math.min(4, Math.max(2, n));
    for (let i = 0; i < steps; i++) {
      const f = 523.25 * Math.pow(1.18, i);
      tone(f, f * 1.04, 0.13, "triangle", 0.075, i * 0.055);
    }
    vibrate(22, "double");
  },
  scrubTick() {
    const jitter = pitchJitter();
    tone((260 + Math.random() * 110) * jitter, 340 * jitter, 0.04, "sine", 0.022);
  },
  win() {
    tone(523.25, 523.25, 0.12, "triangle", 0.09, 0);
    tone(1046.5, 1046.5, 0.075, "sine", 0.09 * 0.28, 0);
    tone(659.25, 659.25, 0.12, "triangle", 0.09, 0.09);
    tone(1318.5, 1318.5, 0.075, "sine", 0.09 * 0.28, 0.09);
    tone(783.99, 1046.5, 0.25, "sine", 0.1, 0.18);
    tone(1567.98, 2093.0, 0.16, "sine", 0.1 * 0.28, 0.18);
    vibrate(32, "double");
  },
};
