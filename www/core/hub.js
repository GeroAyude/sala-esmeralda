import { consumeLastRupeeAward, getNextPendingLevel, isLevelDone, setLastLevel } from "./storage.js";
import { sfx } from "./audio.js";
import { DOCK_ICONS } from "./brand-svg.js";
import { RUPEE_SVG } from "./rupees.js";

let toastTimer = null;
let victoryRupeeTimer = null;
const confettiParticles = [];
let confettiRunning = false;

export function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2300);
}

export function launchConfetti() {
  const canvas = document.getElementById("confetti-canvas");
  if (!canvas) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const colors = ["#1E7A56", "#35C68D", "#C89333", "#D97A8C", "#5B8E7D"];
  for (let i = 0; i < 65; i++) {
    confettiParticles.push({
      x: canvas.width * (0.2 + Math.random() * 0.6),
      y: canvas.height * 0.32,
      vx: (Math.random() - 0.5) * 11,
      vy: -Math.random() * 11 - 2,
      size: 6 + Math.random() * 6,
      color: colors[i % colors.length],
      life: 1.4 + Math.random() * 0.6,
    });
  }
  if (!confettiRunning) {
    confettiRunning = true;
    const ctx = canvas.getContext("2d");
    let last = performance.now();
    function step(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = confettiParticles.length - 1; i >= 0; i--) {
        const p = confettiParticles[i];
        p.life -= dt;
        p.vy += 22 * dt;
        p.x += p.vx;
        p.y += p.vy;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        ctx.fillRect(p.x, p.y, p.size, p.size * 0.65);
        if (p.life <= 0) confettiParticles.splice(i, 1);
      }
      if (confettiParticles.length > 0) requestAnimationFrame(step);
      else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        confettiRunning = false;
      }
    }
    requestAnimationFrame(step);
  }
}

export function showVictory({ emoji = "", keepEmoji = false, title = "¡Nivel completado!", msg = "", rupees = null, nextLabel = "Siguiente →", onNext, onHub }) {
  sfx.win();
  launchConfetti();
  const pendingAward = consumeLastRupeeAward();
  const awarded = Number.isFinite(rupees) ? rupees : pendingAward;
  const modal = document.getElementById("victory-modal");
  const vicIcon = document.getElementById("vic-emoji");
  if (keepEmoji && emoji) {
    vicIcon.textContent = emoji;
  } else {
    vicIcon.innerHTML = DOCK_ICONS.trophy;
  }
  document.getElementById("vic-title").textContent = title;
  const msgEl = document.getElementById("vic-msg");
  msgEl.textContent = msg;
  let badge = modal.querySelector(".vic-rupee-badge");
  if (!badge) {
    badge = document.createElement("div");
    badge.className = "vic-rupee-badge";
    msgEl.insertAdjacentElement("afterend", badge);
  }
  clearTimeout(victoryRupeeTimer);
  victoryRupeeTimer = null;
  if (awarded > 0) {
    badge.innerHTML = `${RUPEE_SVG} <span>+${awarded} rupias</span>`;
    badge.style.display = "inline-flex";
    victoryRupeeTimer = setTimeout(() => {
      victoryRupeeTimer = null;
      sfx.rupee();
    }, 190);
  } else {
    badge.style.display = "none";
  }
  const nextBtn = document.getElementById("vic-next");
  nextBtn.textContent = nextLabel.replace("▶", "→");
  nextBtn.onclick = () => {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    if (onNext) onNext();
  };
  document.getElementById("vic-hub").onclick = () => {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    if (onHub) onHub();
  };
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
}

export function renderLevelStrip(container, gameId, totalOrInf, activeIdx, onSelect) {
  setLastLevel(gameId, activeIdx);
  const pickLevel = (idx) => {
    setLastLevel(gameId, idx);
    onSelect(idx);
  };
  const isInf = !Number.isFinite(totalOrInf) || totalOrInf > 12;
  if (!isInf) {
    const strip = document.createElement("div");
    strip.className = "level-strip";
    for (let i = 0; i < totalOrInf; i++) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `lvl-pill ${i === activeIdx ? "active" : ""} ${isLevelDone(gameId, i) ? "done" : ""}`;
      b.textContent = `${i + 1}`;
      b.addEventListener("click", () => {
        sfx.tap();
        pickLevel(i);
      });
      strip.appendChild(b);
    }
    container.appendChild(strip);
    return;
  }

  const wrap = document.createElement("div");
  wrap.className = "lvl-nav-wrap";

  const strip = document.createElement("div");
  strip.className = "level-strip";

  const prevBtn = document.createElement("button");
  prevBtn.type = "button";
  prevBtn.className = "lvl-pill lvl-nav-btn";
  prevBtn.textContent = "←";
  prevBtn.title = "Nivel anterior";
  prevBtn.disabled = activeIdx <= 0;
  prevBtn.addEventListener("click", () => {
    if (activeIdx <= 0) return;
    sfx.tap();
    pickLevel(activeIdx - 1);
  });
  strip.appendChild(prevBtn);

  const windowSize = 5;
  let start = Math.max(0, activeIdx - 2);
  if (Number.isFinite(totalOrInf)) {
    start = Math.min(start, Math.max(0, totalOrInf - windowSize));
  }
  const end = Number.isFinite(totalOrInf) ? Math.min(totalOrInf, start + windowSize) : start + windowSize;

  for (let i = start; i < end; i++) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `lvl-pill ${i === activeIdx ? "active" : ""} ${isLevelDone(gameId, i) ? "done" : ""}`;
    b.textContent = `${i + 1}`;
    b.addEventListener("click", () => {
      sfx.tap();
      pickLevel(i);
    });
    strip.appendChild(b);
  }

  const nextBtn = document.createElement("button");
  nextBtn.type = "button";
  nextBtn.className = "lvl-pill lvl-nav-btn";
  nextBtn.textContent = "→";
  nextBtn.title = "Siguiente nivel";
  nextBtn.disabled = Number.isFinite(totalOrInf) && activeIdx >= totalOrInf - 1;
  nextBtn.addEventListener("click", () => {
    sfx.tap();
    pickLevel(activeIdx + 1);
  });
  strip.appendChild(nextBtn);

  const jumpToggle = document.createElement("button");
  jumpToggle.type = "button";
  jumpToggle.className = "lvl-pill lvl-nav-btn";
  jumpToggle.textContent = "∞ Ir";
  jumpToggle.title = "Elegir número de nivel";

  const jumpRow = document.createElement("div");
  jumpRow.className = "lvl-jump-row";
  jumpRow.hidden = true;

  const numInp = document.createElement("input");
  numInp.type = "number";
  numInp.min = "1";
  numInp.className = "lvl-jump-input";
  numInp.value = String(activeIdx + 1);
  numInp.setAttribute("aria-label", "Número de nivel");

  const goBtn = document.createElement("button");
  goBtn.type = "button";
  goBtn.className = "lvl-pill active";
  goBtn.textContent = "Ir";
  const doJump = () => {
    const val = parseInt(numInp.value, 10);
    if (!Number.isFinite(val) || val < 1) return;
    sfx.tap();
    pickLevel(Number.isFinite(totalOrInf) ? Math.min(totalOrInf - 1, val - 1) : val - 1);
  };
  goBtn.addEventListener("click", doJump);
  numInp.addEventListener("keydown", (e) => {
    if (e.key === "Enter") doJump();
  });

  const plus10Btn = document.createElement("button");
  plus10Btn.type = "button";
  plus10Btn.className = "lvl-pill";
  plus10Btn.textContent = "+10";
  plus10Btn.addEventListener("click", () => {
    sfx.tap();
    pickLevel(activeIdx + 10);
  });

  const pendingIdx = getNextPendingLevel(gameId);
  const pendBtn = document.createElement("button");
  pendBtn.type = "button";
  pendBtn.className = "lvl-pill";
  pendBtn.textContent = `Pend. #${pendingIdx + 1}`;
  pendBtn.addEventListener("click", () => {
    sfx.tap();
    onSelect(pendingIdx);
  });

  jumpRow.appendChild(numInp);
  jumpRow.appendChild(goBtn);
  jumpRow.appendChild(plus10Btn);
  jumpRow.appendChild(pendBtn);

  jumpToggle.addEventListener("click", () => {
    sfx.tap();
    jumpRow.hidden = !jumpRow.hidden;
    if (!jumpRow.hidden) numInp.focus();
  });

  strip.appendChild(jumpToggle);
  wrap.appendChild(strip);
  wrap.appendChild(jumpRow);
  container.appendChild(wrap);
}
