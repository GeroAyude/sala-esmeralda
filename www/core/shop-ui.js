import { sfx } from "./audio.js";
import { showToast } from "./hub.js";
import {
  addHintTokens,
  equipItem,
  getEquipped,
  getHintTokens,
  getRupees,
  hasItem,
  spendRupees,
  unlockItem,
} from "./storage.js";
import {
  applyUiSkin,
  BEAR_HATS,
  BLOCKBLAST_SKINS,
  BUSJAM_SKINS,
  FLOW_SKINS,
  getBearHatPreviewSvg,
  HINT_PACKS,
  MINESWEEPER_SKINS,
  NUTSORT_SKINS,
  RUPEE_SVG,
  SNAKE_SKINS,
  UI_SKINS,
} from "./rupees.js";

let shopOpen = false;
let activeTab = "ui";

export function isShopOpen() {
  return shopOpen;
}

export function renderShopDrawer(container, { onUpdate } = {}) {
  const wrap = document.createElement("section");
  wrap.className = `shop-drawer ${shopOpen ? "open" : ""}`;
  wrap.id = "shop-drawer";
  wrap.setAttribute("aria-label", "Tienda de Rupias");

  const rupees = getRupees();
  const hints = getHintTokens();

  const toggleBtn = document.createElement("button");
  toggleBtn.type = "button";
  toggleBtn.className = "shop-toggle-btn";
  toggleBtn.setAttribute("aria-expanded", String(shopOpen));
  toggleBtn.innerHTML = `
    <span class="shop-toggle-left">
      ${RUPEE_SVG}
      <span class="shop-toggle-texts">
        <strong>TIENDA DE LA SALA</strong>
        <small>Skins de interfaz, juegos, Osito y pistas</small>
      </span>
    </span>
    <span class="shop-toggle-right">
      <span class="shop-rupee-pill">${RUPEE_SVG} <b>${rupees}</b></span>
      <span class="shop-chevron" aria-hidden="true">${shopOpen ? "▴" : "▾"}</span>
    </span>
  `;

  toggleBtn.addEventListener("click", () => {
    shopOpen = !shopOpen;
    sfx.tap();
    if (onUpdate) onUpdate(shopOpen);
    if (shopOpen) {
      requestAnimationFrame(() => {
        document.getElementById("shop-drawer")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  });

  wrap.appendChild(toggleBtn);

  const panel = document.createElement("div");
  panel.className = "shop-panel";

  if (shopOpen) {
    const tabs = document.createElement("div");
    tabs.className = "shop-tabs";
    const tabDefs = [
      { id: "ui", label: "Interfaz" },
      { id: "games", label: "Juegos" },
      { id: "hats", label: "Osito" },
      { id: "hints", label: `Pistas (${hints})` },
    ];
    tabDefs.forEach((t) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `shop-tab ${activeTab === t.id ? "active" : ""}`;
      b.textContent = t.label;
      b.addEventListener("click", () => {
        activeTab = t.id;
        sfx.tap();
        if (onUpdate) onUpdate(true);
      });
      tabs.appendChild(b);
    });
    panel.appendChild(tabs);

    const grid = document.createElement("div");
    grid.className = "shop-grid";

    const makeCard = ({ title, desc, swatches, icon, previewSvg, owned, equipped, cost, onAction, buyLabel }) => {
      const card = document.createElement("div");
      card.className = `shop-item ${equipped ? "is-equipped" : ""}`;

      const visual = previewSvg
        ? `<div class="shop-item-ico bear-preview">${previewSvg}</div>`
        : swatches
          ? `<div class="shop-swatches">${swatches.map((c) => `<span style="background:${c}"></span>`).join("")}</div>`
          : `<div class="shop-item-ico">${icon || "✦"}</div>`;

      const btnText = equipped
        ? "Equipado ✓"
        : owned
          ? "Equipar"
          : buyLabel || `${cost} ${RUPEE_SVG}`;

      card.innerHTML = `
        <div class="shop-item-head">
          ${visual}
          <div class="shop-item-info">
            <div class="shop-item-name">${title}</div>
            <div class="shop-item-desc">${desc}</div>
          </div>
        </div>
        <button type="button" class="shop-action-btn ${equipped ? "equipped" : owned ? "owned" : ""}" ${equipped ? "disabled" : ""}>${btnText}</button>
      `;
      const btn = card.querySelector(".shop-action-btn");
      btn.addEventListener("click", onAction);
      return card;
    };

    if (activeTab === "ui") {
      const eq = getEquipped("uiSkin");
      UI_SKINS.forEach((s) => {
        const owned = hasItem("uiSkins", s.id);
        grid.appendChild(
          makeCard({
            title: s.name,
            desc: s.desc,
            swatches: s.swatches,
            owned,
            equipped: eq === s.id,
            cost: s.cost,
            onAction: () => {
              if (!owned) {
                const res = unlockItem("uiSkins", s.id, s.cost);
                if (!res.ok) {
                  sfx.error();
                  showToast(`Necesitás ${s.cost - getRupees()} rupias más`);
                  return;
                }
                sfx.clear(2);
                showToast(`✨ Skin "${s.name}" desbloqueada`);
              } else {
                sfx.tap();
              }
              equipItem("uiSkin", s.id);
              applyUiSkin(s.id);
              if (onUpdate) onUpdate(true);
            },
          })
        );
      });
    } else if (activeTab === "games") {
      const sections = [
        { label: "Estación Once", subKey: "busjam", slot: "busjamSkin", list: BUSJAM_SKINS },
        { label: "Buscaminas", subKey: "minesweeper", slot: "minesweeperSkin", list: MINESWEEPER_SKINS },
        { label: "Cables", subKey: "flow", slot: "flowSkin", list: FLOW_SKINS },
        { label: "Snake", subKey: "snake", slot: "snakeSkin", list: SNAKE_SKINS },
        { label: "Blokis", subKey: "blockblast", slot: "blockblastSkin", list: BLOCKBLAST_SKINS },
        { label: "Tuercas", subKey: "nutsort", slot: "nutsortSkin", list: NUTSORT_SKINS },
      ];
      sections.forEach((sec) => {
        const heading = document.createElement("div");
        heading.className = "shop-subhead";
        heading.textContent = sec.label;
        grid.appendChild(heading);

        const eq = getEquipped(sec.slot);
        sec.list.forEach((s) => {
          const owned = hasItem("gameSkins", s.id, sec.subKey);
          grid.appendChild(
            makeCard({
              title: s.name,
              desc: s.desc,
              swatches: s.swatches,
              owned,
              equipped: eq === s.id,
              cost: s.cost,
              onAction: () => {
                if (!owned) {
                  const res = unlockItem("gameSkins", s.id, s.cost, sec.subKey);
                  if (!res.ok) {
                    sfx.error();
                    showToast(`Necesitás ${s.cost - getRupees()} rupias más`);
                    return;
                  }
                  sfx.clear(2);
                  showToast(`✨ Skin "${s.name}" para ${sec.label}`);
                } else {
                  sfx.tap();
                }
                equipItem(sec.slot, s.id);
                if (onUpdate) onUpdate(true);
              },
            })
          );
        });
      });
    } else if (activeTab === "hats") {
      const eq = getEquipped("bearHat");
      BEAR_HATS.forEach((h) => {
        const owned = hasItem("hats", h.id);
        grid.appendChild(
          makeCard({
            title: h.name,
            desc: h.desc,
            previewSvg: getBearHatPreviewSvg(h.id),
            owned,
            equipped: eq === h.id,
            cost: h.cost,
            onAction: () => {
              if (!owned) {
                const res = unlockItem("hats", h.id, h.cost);
                if (!res.ok) {
                  sfx.error();
                  showToast(`Necesitás ${h.cost - getRupees()} rupias más`);
                  return;
                }
                sfx.clear(2);
                showToast(`✨ ${h.name} desbloqueado para Osito`);
              } else {
                sfx.tap();
              }
              equipItem("bearHat", h.id);
              if (onUpdate) onUpdate(true);
            },
          })
        );
      });
    } else if (activeTab === "hints") {
      HINT_PACKS.forEach((p) => {
        grid.appendChild(
          makeCard({
            title: p.name,
            desc: p.desc,
            icon: p.icon,
            owned: false,
            equipped: false,
            cost: p.cost,
            buyLabel: `Comprar · ${p.cost} ${RUPEE_SVG}`,
            onAction: () => {
              if (!spendRupees(p.cost)) {
                sfx.error();
                showToast(`Necesitás ${p.cost - getRupees()} rupias más`);
                return;
              }
              addHintTokens(p.amount);
              sfx.clear(2);
              showToast(`✦ +${p.amount} pistas agregadas (total: ${getHintTokens()})`);
              if (onUpdate) onUpdate(true);
            },
          })
        );
      });
    }

    panel.appendChild(grid);
  }

  wrap.appendChild(panel);
  container.appendChild(wrap);
}
