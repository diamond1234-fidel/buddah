/* ==========================================================================
   BUDDAH: shared helpers used by the Plain, Market, Showroom and Chat designs.
   Everything reads from js/data.js, so the shop details live in one place.
   ========================================================================== */
(function () {
  "use strict";
  const D = window.BUDDAH, S = D.shop;

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = new Intl.NumberFormat(S.currency.locale, { style: "currency", currency: S.currency.code, maximumFractionDigits: 0 });
  const money = n => fmt.format(n);
  // round to a sensible step for the size of the number
  const nice = n => { const a = Math.abs(n), step = a < 20000 ? 500 : a < 200000 ? 1000 : 5000; return Math.round(n / step) * step; };

  const waLink = text => `https://wa.me/${S.whatsapp}${text ? "?text=" + encodeURIComponent(text) : ""}`;
  function openWa(text) {
    const url = waLink(text);
    const w = window.open(url, "_blank");
    if (w) w.opener = null; else window.location.href = url;
  }

  const byId = Object.fromEntries(D.products.map(p => [p.id, p]));
  const CATS = { phones: "Phones", laptops: "Laptops & MacBooks", cases: "Cases & sleeves", charging: "Chargers & power", audio: "Audio", protection: "Screen protection", wearables: "Wearables" };
  const priceOf = (p, optIndex) => p.price + (p.options && p.options[optIndex || 0] ? p.options[optIndex || 0].add : 0);
  const fromPrice = p => p.options && p.options.some(o => o.add > 0);

  /* ---------- opening hours ---------- */
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const toMin = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  function openState(now = new Date()) {
    const d = now.getDay(), mins = now.getHours() * 60 + now.getMinutes(), today = S.hours[d];
    if (today && mins >= toMin(today[0]) && mins < toMin(today[1])) return { open: true, text: `Open now, until ${today[1]}` };
    for (let i = 0; i < 8; i++) {
      const day = (d + i) % 7, h = S.hours[day];
      if (!h || (i === 0 && mins >= toMin(h[0]))) continue;
      return { open: false, text: `Closed. Opens ${i === 0 ? "today" : i === 1 ? "tomorrow" : DAYS[day]} at ${h[0]}` };
    }
    return { open: false, text: "Closed" };
  }
  function hoursRows() {
    const today = new Date().getDay();
    return [1, 2, 3, 4, 5, 6, 0].map(i => ({ day: DAYS[i], text: S.hours[i] ? `${S.hours[i][0]} to ${S.hours[i][1]}` : "Closed", today: i === today, closed: !S.hours[i] }));
  }

  /* ---------- sell / swap value ---------- */
  function tradeValue({ model = 0, storage = 0, cond = 1, box = false, lowBatt = false } = {}) {
    const T = D.tradein;
    let v = (T.models[model].value + T.storage[storage].add) * T.conditions[cond].mult;
    if (box) v += T.extras.box;
    if (lowBatt) v += T.extras.lowBattery;
    const cash = Math.max(0, nice(v));
    return { cash, swapVal: nice(cash * (1 + (T.swapBonus || 0))) };
  }

  /* ---------- ready-made WhatsApp messages ---------- */
  function buyMessage(p, colourIndex = 0, optIndex = 0) {
    const bits = [p.colours.length > 1 ? p.colours[colourIndex][0] : null, p.options ? p.options[optIndex].label : null].filter(Boolean).join(", ");
    return [
      `Hi Buddah, I'm interested in the ${p.name}${bits ? ` (${bits})` : ""}${p.condition === "pre-owned" ? ", pre-owned" : ""}.`,
      `Price on the site: ${money(priceOf(p, optIndex))}`,
      ``,
      `Is it still available?`
    ].join("\n");
  }

  /* ---------- small UI bits ---------- */
  function reveal(selector) {
    const els = Array.from(document.querySelectorAll(selector));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    els.forEach(el => el.classList.add("reveal"));
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach(el => io.observe(el));
  }

  // fill any data-* hooks that every design shares
  function fillCommon(root = document) {
    root.querySelectorAll("[data-phone-display]").forEach(el => el.textContent = S.phoneDisplay);
    root.querySelectorAll("[data-tel]").forEach(el => el.href = "tel:" + S.phoneLink);
    root.querySelectorAll("[data-wa]").forEach(el => { el.href = waLink(el.dataset.wa || "Hi Buddah, "); el.target = "_blank"; el.rel = "noopener"; });
    root.querySelectorAll("[data-maps]").forEach(el => { el.href = S.mapsLink; el.target = "_blank"; el.rel = "noopener"; });
    root.querySelectorAll("[data-address]").forEach(el => el.innerHTML = S.address.map(esc).join("<br>"));
    root.querySelectorAll("[data-address-line]").forEach(el => el.textContent = S.address.join(", "));
    root.querySelectorAll("[data-email]").forEach(el => { el.textContent = S.email; el.href = "mailto:" + S.email; });
    root.querySelectorAll("[data-year]").forEach(el => el.textContent = new Date().getFullYear());
    root.querySelectorAll("[data-warranty]").forEach(el => el.textContent = S.warrantyMonths);
    if (!S.warrantyMonths) root.querySelectorAll("[data-if-warranty]").forEach(el => el.hidden = true);
    const st = openState();
    root.querySelectorAll("[data-open-status]").forEach(el => { el.textContent = st.text; el.classList.toggle("is-open", st.open); });
    root.querySelectorAll("[data-hours]").forEach(el => {
      el.innerHTML = hoursRows().map(r => `<tr class="${r.today ? "is-today" : ""}${r.closed ? " is-closed" : ""}"><td>${r.day}</td><td>${r.text}</td></tr>`).join("");
    });
  }

  window.Buddah = { D, S, esc, money, nice, waLink, openWa, byId, CATS, priceOf, fromPrice, openState, hoursRows, tradeValue, buyMessage, reveal, fillCommon };
})();
