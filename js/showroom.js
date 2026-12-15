/* BUDDAH: Showroom design */
(function () {
  "use strict";
  const B = window.Buddah, D = B.D, Art = window.BuddahArt;
  B.fillCommon();

  /* ---------- featured devices, one per screen ---------- */
  // >>> EDIT: which products get a full screen each (ids from js/data.js)
  const FEATURED = ["ip16pm", "mba-m3", "s24u"];
  const feats = FEATURED.map(id => B.byId[id]).filter(Boolean);
  const kindOf = p => p.category === "laptops" ? (p.os === "mac" ? "MacBook" : "Laptop") : p.brand === "Apple" ? "iPhone" : "Android";

  const wrap = document.querySelector("[data-features]");
  wrap.innerHTML = feats.map((p, i) => `
    <section class="feature" data-feature="${p.id}" aria-label="${B.esc(p.name)}">
      <div class="feature__glow" data-glow></div>
      <span class="feature__index">${String(i + 1).padStart(2, "0")} / ${String(feats.length).padStart(2, "0")}</span>
      <div class="feature__art" data-art>${Art.render(p)}</div>
      <div class="feature__info">
        <p class="feature__kind">${kindOf(p)} · ${p.condition === "pre-owned" ? "Pre-owned" : "New"}</p>
        <h2 class="feature__name">${B.esc(p.name)}</h2>
        <p class="feature__blurb">${B.esc(p.blurb)}</p>
        ${p.colours.length > 1 ? `<p class="feature__colour">Colour: <span data-cname>${B.esc(p.colours[0][0])}</span></p>
        <div class="dots">${p.colours.map((c, j) => `<button class="dot" type="button" style="background:${c[1]}" data-c="${j}" aria-pressed="${j === 0}" aria-label="${B.esc(c[0])}"></button>`).join("")}</div>` : ""}
        <p class="feature__price">${B.fromPrice(p) ? "<small>From</small>" : ""}${B.money(p.price)}</p>
        <div class="btns">
          <button class="pill-btn" type="button" data-reserve="${p.id}">Reserve</button>
          <a class="pill-btn pill-btn--ghost" href="#exchange" data-exchange-for="${p.id}">Exchange yours</a>
        </div>
      </div>
    </section>`).join("");

  const glow = (el, hex) => { el.querySelector("[data-glow]").style.background = `radial-gradient(60% 55% at 30% 50%, ${hex}38, transparent 70%)`; };
  wrap.querySelectorAll(".feature").forEach(sec => {
    const p = B.byId[sec.dataset.feature];
    sec.dataset.c = "0";
    glow(sec, p.colours[0][1]);
    sec.addEventListener("click", e => {
      const d = e.target.closest("[data-c]"); if (!d) return;
      const c = p.colours[+d.dataset.c];
      sec.dataset.c = d.dataset.c;
      sec.querySelectorAll("[data-c]").forEach(x => x.setAttribute("aria-pressed", String(x === d)));
      sec.querySelector("[data-cname]").textContent = c[0];
      sec.querySelector("[data-art]").innerHTML = Art.render(p, c[1]);
      glow(sec, c[1]);
    });
  });
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("is-in", e.isIntersecting)), { threshold: 0.35 });
    wrap.querySelectorAll(".feature").forEach(s => io.observe(s));
  } else wrap.querySelectorAll(".feature").forEach(s => s.classList.add("is-in"));

  /* ---------- the collection list ---------- */
  const FILTERS = [
    ["all", "All", () => true],
    ["iphone", "iPhone", p => p.category === "phones" && p.brand === "Apple"],
    ["android", "Android", p => p.category === "phones" && p.brand !== "Apple"],
    ["mac", "MacBook", p => p.category === "laptops" && p.os === "mac"],
    ["laptop", "Laptops", p => p.category === "laptops" && p.os !== "mac"],
    ["acc", "Accessories", p => !["phones", "laptops"].includes(p.category)]
  ];
  let filter = "all";
  const pills = document.querySelector("[data-pills]");
  pills.innerHTML = FILTERS.map(([id, label]) => `<button type="button" data-f="${id}" aria-pressed="${id === filter}">${label}</button>`).join("");
  pills.addEventListener("click", e => {
    const b = e.target.closest("[data-f]"); if (!b) return;
    filter = b.dataset.f;
    pills.querySelectorAll("[data-f]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    renderList();
  });

  function renderList() {
    const test = FILTERS.find(f => f[0] === filter)[2];
    const items = D.products.filter(test).sort((a, b) => (b.stock > 0) - (a.stock > 0) || b.price - a.price);
    document.querySelector("[data-list]").innerHTML = items.map((p, i) => {
      const out = p.stock <= 0, pre = p.condition === "pre-owned";
      const meta = pre ? `Pre-owned, grade ${p.grade}, battery ${p.battery}%` : (p.specs || "New");
      return `<li class="row${out ? " row--out" : ""}" style="animation-delay:${i * 30}ms">
        <div class="row__art">${Art.render(p)}</div>
        <div class="row__name"><span class="row__brand">${B.esc(p.brand)}</span>${B.esc(p.name)}</div>
        <div class="row__meta">${B.esc(meta)}</div>
        <div class="row__price">${B.fromPrice(p) ? "<small>From</small>" : ""}${B.money(p.price)}</div>
        <button class="row__go" type="button" data-reserve="${p.id}">${out ? "Notify me" : "Reserve"}</button>
      </li>`;
    }).join("");
  }
  renderList();

  document.addEventListener("click", e => {
    const r = e.target.closest("[data-reserve]"); if (!r) return;
    const p = B.byId[r.dataset.reserve];
    if (p.stock <= 0) return B.openWa(`Hello Buddah, please let me know when the ${p.name} is back in stock.`);
    const sec = r.closest("[data-feature]");
    const c = sec ? +sec.dataset.c : 0;
    B.openWa(`Hello Buddah, I'd like to reserve the ${p.name}${p.colours.length > 1 ? ` in ${p.colours[c][0]}` : ""}${p.condition === "pre-owned" ? " (pre-owned)" : ""}.\nListed at ${B.money(p.price)}.\nWhen could I come to see it?`);
  });

  /* ---------- exchange ---------- */
  const T = D.tradein;
  const m = document.querySelector("[data-x-model]"), c = document.querySelector("[data-x-cond]"), w = document.querySelector("[data-x-want]"), box = document.querySelector("[data-x-box]");
  m.innerHTML = T.models.map((x, i) => `<option value="${i}">${B.esc(x.name)}</option>`).join("");
  m.value = String(Math.max(0, T.models.findIndex(x => x.name === "iPhone 13")));
  c.innerHTML = T.conditions.map((x, i) => `<option value="${i}">${B.esc(x.label)}</option>`).join("");
  c.value = "1";
  const targets = D.products.filter(p => (p.category === "phones" || p.category === "laptops") && p.stock > 0);
  w.innerHTML = targets.map(p => `<option value="${p.id}">${B.esc(p.name)}${p.condition === "pre-owned" ? " (pre-owned)" : ""}</option>`).join("");
  w.value = feats[0] ? feats[0].id : targets[0].id;

  function calc() {
    const v = B.tradeValue({ model: +m.value, cond: +c.value, box: box.checked });
    const want = B.byId[w.value], bal = want.price - v.swapVal;
    document.querySelector("[data-x-want-name]").textContent = want.name;
    document.querySelector("[data-x-want-price]").textContent = B.money(want.price);
    document.querySelector("[data-x-val]").textContent = "− " + B.money(v.swapVal);
    document.querySelector("[data-x-k]").textContent = bal >= 0 ? "Balance to pay" : "We pay you";
    document.querySelector("[data-x-bal]").textContent = B.money(Math.abs(bal));
    return { v, want, bal };
  }
  [m, c, w, box].forEach(el => el.addEventListener("change", calc));
  document.querySelectorAll("[data-exchange-for]").forEach(a => a.addEventListener("click", () => { w.value = a.dataset.exchangeFor; calc(); }));
  document.querySelector("[data-x-go]").addEventListener("click", () => {
    const { v, want, bal } = calc();
    B.openWa(`Hello Buddah, I'd like to exchange my ${T.models[+m.value].name} (${T.conditions[+c.value].label}${box.checked ? ", with box" : ""}) for the ${want.name}.\nSite estimate: mine about ${B.money(v.swapVal)}, balance about ${B.money(Math.max(0, bal))}.\nWhen could I come in?`);
  });
  calc();
})();
