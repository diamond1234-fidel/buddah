/* BUDDAH: Market design */
(function () {
  "use strict";
  const B = window.Buddah, D = B.D;
  B.fillCommon();

  const phones = D.products.filter(p => p.category === "phones");
  const minPhone = Math.min(...phones.filter(p => p.stock > 0).map(p => p.price));
  document.querySelector("[data-min-phone]").textContent = "from " + B.money(minPhone);

  /* ---------- rails ---------- */
  const RAILS = [
    ["iPhones", p => p.category === "phones" && p.brand === "Apple"],
    ["Android", p => p.category === "phones" && p.brand !== "Apple"],
    ["Laptops & MacBooks", p => p.category === "laptops"],
    ["Chargers & power", p => p.category === "charging"],
    ["Cases, glass & more", p => ["cases", "protection", "audio", "wearables"].includes(p.category)]
  ];

  function tagHTML(p) {
    const out = p.stock <= 0, pre = p.condition === "pre-owned";
    const meta = pre ? `Grade ${p.grade} · battery ${p.battery}%` : (p.specs || p.colours.map(c => c[0]).slice(0, 3).join(" / "));
    const opts = p.options && p.options.length > 1
      ? `<select data-opt="${p.id}" aria-label="Option for ${B.esc(p.name)}">${p.options.map((o, i) => `<option value="${i}">${B.esc(o.label)}</option>`).join("")}</select>` : "";
    return `<article class="tag${out ? " tag--out" : ""}" data-id="${p.id}">
      <span class="tag__hole" aria-hidden="true"></span>
      <span class="tag__stamp${pre ? " tag__stamp--pre" : ""}">${out ? "Sold out" : pre ? `Used · Grade ${B.esc(p.grade)}` : "Brand new"}</span>
      <div class="tag__art">${window.BuddahArt.render(p)}</div>
      <div class="tag__name">${B.esc(p.name)}</div>
      <div class="tag__meta">${B.esc(meta)}</div>
      ${opts}
      <div class="tag__price" data-price="${p.id}">${B.fromPrice(p) ? "<small>from</small>" : ""}${B.money(p.price)}</div>
      <button class="tag__btn" type="button" data-buy="${p.id}">${out ? "Ask when it's back" : "WhatsApp me this"}</button>
    </article>`;
  }

  const railsEl = document.getElementById("rails");
  railsEl.innerHTML = RAILS.map(([title, test], i) => {
    const items = D.products.filter(test).sort((a, b) => (b.stock > 0) - (a.stock > 0));
    if (!items.length) return "";
    return `<div class="rail">
      <div class="rail__head">
        <h2 class="rail__title">${B.esc(title)} →</h2>
        <span class="rail__count">${items.length} items</span>
        <div class="rail__nav"><button type="button" data-scroll="${i}" data-dir="-1" aria-label="Scroll ${B.esc(title)} left">←</button><button type="button" data-scroll="${i}" data-dir="1" aria-label="Scroll ${B.esc(title)} right">→</button></div>
      </div>
      <div class="rail__track" data-track="${i}">${items.map(tagHTML).join("")}</div>
    </div>`;
  }).join("");

  railsEl.addEventListener("change", e => {
    const sel = e.target.closest("[data-opt]"); if (!sel) return;
    const p = B.byId[sel.dataset.opt];
    railsEl.querySelector(`[data-price="${p.id}"]`).textContent = B.money(B.priceOf(p, +sel.value));
  });
  railsEl.addEventListener("click", e => {
    const s = e.target.closest("[data-scroll]");
    if (s) { const t = railsEl.querySelector(`[data-track="${s.dataset.scroll}"]`); t.scrollBy({ left: +s.dataset.dir * t.clientWidth * 0.8, behavior: "smooth" }); return; }
    const b = e.target.closest("[data-buy]"); if (!b) return;
    const p = B.byId[b.dataset.buy];
    if (p.stock <= 0) { B.openWa(`Hi Buddah, when will the ${p.name} be back in stock?`); return; }
    const sel = railsEl.querySelector(`[data-opt="${p.id}"]`);
    B.openWa(B.buyMessage(p, 0, sel ? +sel.value : 0));
  });

  /* ---------- swap desk ---------- */
  const T = D.tradein;
  const mSel = document.querySelector("[data-d-model]"), cSel = document.querySelector("[data-d-cond]"), wSel = document.querySelector("[data-d-want]");
  mSel.innerHTML = T.models.map((m, i) => `<option value="${i}">${B.esc(m.name)}</option>`).join("");
  mSel.value = String(Math.max(0, T.models.findIndex(m => m.name === "iPhone 13")));
  cSel.innerHTML = T.conditions.map((c, i) => `<option value="${i}">${B.esc(c.label)}: ${B.esc(c.hint)}</option>`).join("");
  cSel.value = "1";
  const targets = D.products.filter(p => (p.category === "phones" || p.category === "laptops") && p.stock > 0);
  wSel.innerHTML = targets.map(p => `<option value="${p.id}">${B.esc(p.name)}${p.condition === "pre-owned" ? " (used)" : ""}, ${B.money(p.price)}</option>`).join("");
  const def = targets.find(p => p.id === "ip15"); if (def) wSel.value = def.id;
  let mode = "swap";

  function calc() {
    const v = B.tradeValue({ model: +mSel.value, cond: +cSel.value });
    const want = B.byId[wSel.value];
    const k = document.querySelector("[data-d-k]"), num = document.querySelector("[data-d-num]"), note = document.querySelector("[data-d-note]");
    document.querySelector("[data-d-want-wrap]").hidden = mode !== "swap";
    if (mode === "swap" && want) {
      const diff = want.price - v.swapVal;
      k.textContent = diff >= 0 ? "You add about" : "We pay you about";
      num.textContent = B.money(Math.abs(diff));
      note.textContent = `${want.name} ${B.money(want.price)} minus your ${T.models[+mSel.value].name} at about ${B.money(v.swapVal)}.`;
    } else {
      k.textContent = "We pay about";
      num.textContent = B.money(v.cash);
      note.textContent = `For a ${T.models[+mSel.value].name} in ${T.conditions[+cSel.value].label.toLowerCase()} condition.`;
    }
    return { v, want };
  }
  function setMode(m) {
    mode = m;
    document.querySelectorAll(".desk__tabs button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.mode === m)));
    calc();
  }
  [mSel, cSel, wSel].forEach(s => s.addEventListener("change", calc));
  document.querySelectorAll(".desk__tabs button").forEach(b => b.addEventListener("click", () => setMode(b.dataset.mode)));
  document.querySelectorAll("[data-desk-mode]").forEach(a => a.addEventListener("click", () => setMode(a.dataset.deskMode)));
  document.querySelector("[data-d-go]").addEventListener("click", () => {
    const { v, want } = calc();
    const model = T.models[+mSel.value].name, cond = T.conditions[+cSel.value].label;
    const msg = mode === "swap" && want
      ? `Hi Buddah, I want to swap my ${model} (${cond}) for the ${want.name}.\nSite estimate: my phone about ${B.money(v.swapVal)}, I add about ${B.money(Math.max(0, want.price - v.swapVal))}.\nWhen can I come in?`
      : `Hi Buddah, I want to sell my ${model} (${cond}).\nSite estimate: about ${B.money(v.cash)}.\nWhen can I come in?`;
    B.openWa(msg);
  });
  calc();
})();
