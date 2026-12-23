/* ==========================================================================
   Buddha the Plug: product page markup, shared by
   - admin/build.js  (writes the real HTML that Google reads)
   - the browser     (product.js only adds the clicks on top)
   One template, so the page Google sees and the page people see never differ.
   ========================================================================== */
(function (root) {
  "use strict";

  const CATS = { phones: "Phones", laptops: "Laptops & MacBooks", cases: "Cases & sleeves", charging: "Chargers & power", audio: "Audio", protection: "Screen protection", wearables: "Wearables" };
  const K = typeof module !== "undefined" && module.exports ? require("./devices.js") : root.BuddahDevices;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const hasPhotos = p => Array.isArray(p.photos) && p.photos.length > 0;
  const abs = src => /^https?:|^\//.test(src) ? src : "/" + src; // photo paths are stored relative to the site root

  /* web addresses: /p/iphone-14-pro. Same rule everywhere, first come first served on clashes. */
  function slugify(s) {
    return String(s).toLowerCase().replace(/["'’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "item";
  }
  function routes(products) {
    const used = new Set(), map = {};
    products.forEach(p => {
      let base = slugify(p.slug || p.name), s = base, n = 2;
      while (used.has(s)) s = `${base}-${n++}`;
      used.add(s); map[p.id] = `/p/${s}`;
    });
    return map;
  }

  function moneyFmt(shop) {
    const f = new Intl.NumberFormat(shop.currency.locale, { style: "currency", currency: shop.currency.code, maximumFractionDigits: 0 });
    return n => f.format(n);
  }

  function optLabel(p) { return p.category === "phones" ? "Storage" : p.category === "laptops" ? "Memory / storage" : p.category === "cases" ? "Fits" : "Option"; }

  function facts(p, S) {
    const pre = p.condition === "pre-owned", f = [];
    f.push(pre ? `Pre-owned, grade ${p.grade}` : "Brand new, sealed");
    if (p.battery) f.push(`Battery health ${p.battery}%`);
    if (p.category === "phones") f.push("Network unlocked");
    if (p.os) f.push(p.os === "mac" ? "macOS" : "Windows 11");
    if (pre && S.warrantyMonths) f.push(`${S.warrantyMonths}-month warranty`);
    if (p.specs) f.push(p.specs);
    return f;
  }

  function specRows(p) {
    const pre = p.condition === "pre-owned", rows = [];
    rows.push(["Brand", p.brand]);
    rows.push(["Condition", pre ? `Pre-owned, grade ${p.grade}` : "New"]);
    if (p.battery) rows.push(["Battery health", `${p.battery}%`]);
    if (p.options && p.options.length > 1) rows.push([optLabel(p), p.options.map(o => o.label).join(", ")]);
    if (p.colours.length > 1 || p.colours[0][0] !== "Standard") rows.push(["Colours", p.colours.map(c => c[0]).join(", ")]);
    (p.details || []).forEach(d => rows.push(d));
    return rows;
  }

  function stage(p, Art, colourIndex) {
    if (hasPhotos(p)) {
      return `<div class="pp__stage pp__stage--photo" data-stage><img class="photo" src="${esc(abs(p.photos[0]))}" alt="${esc(p.name)}, photo 1 of ${p.photos.length}" width="1200" height="1260" fetchpriority="high"></div>` +
        (p.photos.length > 1 ? `<div class="pp__thumbs">${p.photos.map((src, k) => `<button type="button" class="pp__thumb" data-ph="${k}" aria-pressed="${k === 0}" aria-label="Photo ${k + 1}"><img src="${esc(abs(src))}" alt="" loading="lazy" width="74" height="74"></button>`).join("")}</div>` : "");
    }
    return `<div class="pp__stage" data-stage>${Art.render(p, p.colours[colourIndex || 0][1])}</div>`;
  }

  /* the main block: gallery + buying box */
  function main(p, ctx) {
    const { S, Art, money } = ctx;
    const pre = p.condition === "pre-owned", out = p.stock <= 0;
    const opt0 = p.options ? p.options[0].add : 0;
    return `
    <div class="pp__gallery" data-gallery>${stage(p, Art, 0)}</div>
    <div class="pp__info">
      <p class="pd__brand">${esc(p.brand)} · ${esc(K.KINDS[K.kindOf(p)] || p.category)}</p>
      <h1 class="pp__name">${esc(p.name)}${pre ? ` <span class="pp__cond">(pre-owned)</span>` : ""}</h1>
      <div class="pd__badges">
        ${pre ? `<span class="badge badge--ink">Pre-owned · grade ${esc(p.grade)}</span>` : `<span class="badge">New, sealed</span>`}
        ${p.tag && !out ? `<span class="badge">${esc(p.tag)}</span>` : ""}
        ${out ? `<span class="badge">Sold out</span>` : p.stock <= 2 ? `<span class="badge badge--ok">Only ${p.stock} left</span>` : `<span class="badge badge--ok">In stock</span>`}
      </div>
      <p class="pp__price"><span data-price>${money(p.price + opt0)}</span></p>
      ${p.blurb ? `<p class="pp__blurb">${esc(p.blurb)}</p>` : ""}
      <ul class="pp__facts">${facts(p, S).map(f => `<li><svg class="ic" aria-hidden="true"><use href="#i-check"/></svg>${esc(f)}</li>`).join("")}</ul>

      ${p.colours.length > 1 ? `<div class="pd__opt"><p class="pd__label">Colour: <b data-cname>${esc(p.colours[0][0])}</b></p>
        <div class="swatches">${p.colours.map((c, i) => `<button type="button" class="swatch" style="background:${esc(c[1])}" data-sw="${i}" aria-pressed="${i === 0}" aria-label="${esc(c[0])}" title="${esc(c[0])}"></button>`).join("")}</div></div>` : ""}
      ${p.options && p.options.length > 1 ? `<div class="pd__opt"><p class="pd__label">${optLabel(p)}</p>
        <div class="chips">${p.options.map((o, i) => `<button type="button" class="chip" data-opt="${i}" aria-pressed="${i === 0}">${esc(o.label)}${o.add ? `<small>+${money(o.add)}</small>` : ""}</button>`).join("")}</div></div>` : ""}

      <div class="pp__buy">
        <div class="qty"${out ? " hidden" : ""}>
          <button type="button" data-q="-1" aria-label="Fewer"><svg class="ic"><use href="#i-minus"/></svg></button>
          <output data-qty>1</output>
          <button type="button" data-q="1" aria-label="More"><svg class="ic"><use href="#i-plus"/></svg></button>
        </div>
        <button type="button" class="btn btn--ink pp__add" data-add${out ? " disabled" : ""}><span>${out ? "Sold out" : `Add to bag · ${money(p.price + opt0)}`}</span></button>
      </div>
      <a class="btn btn--line btn--block" data-wa-now href="https://wa.me/${esc(S.whatsapp)}" target="_blank" rel="noopener"><span>${out ? "Ask when it's back" : "Order now on WhatsApp"}</span><svg class="ic"><use href="#i-chat"/></svg></a>
      <div class="pp__links">
        ${(p.category === "phones" || p.category === "laptops") && !out ? `<a class="linkbtn" href="/?swap=${encodeURIComponent(p.id)}#swap"><svg class="ic"><use href="#i-swap"/></svg> Swap your old device for this</a>` : ""}
        <button type="button" class="linkbtn" data-share><svg class="ic"><use href="#i-share"/></svg> Share</button>
      </div>
    </div>`;
  }

  /* small product card used on category pages and "you might also like" */
  function card(p, ctx, i) {
    const { Art, money, route } = ctx;
    const pre = p.condition === "pre-owned", out = p.stock <= 0;
    const from = p.options && p.options.some(o => o.add > 0);
    const meta = pre ? `Battery health ${p.battery}%` : (p.specs || (p.options ? p.options.map(o => o.label).slice(0, 3).join(" · ") : ""));
    return `<li class="card" style="--i:${i || 0}">
      <a class="card__open" href="${route(p)}">
        <div class="card__art">
          ${hasPhotos(p) ? `<img class="photo" src="${esc(abs(p.photos[0]))}" alt="${esc(p.name)}" loading="lazy" width="600" height="690">` : Art.render(p)}
          <span class="card__cond ${pre ? "card__cond--pre" : ""}">${pre ? `Pre-owned · ${esc(p.grade)}` : "New"}</span>
          ${out ? `<span class="sticker sticker--out">Sold out</span>` : p.tag ? `<span class="sticker">${esc(p.tag)}</span>` : ""}
        </div>
      </a>
      <div class="card__body">
        <span class="card__brand">${esc(p.brand)}</span>
        <div class="card__row"><h3 class="card__name"><a href="${route(p)}">${esc(p.name)}</a></h3><span class="price">${from ? "<small>from</small>" : ""}${money(p.price)}</span></div>
        ${meta ? `<div class="card__row"><span class="card__meta">${esc(meta)}</span></div>` : ""}
      </div>
    </li>`;
  }

  function related(p, products) {
    return products.filter(x => x.id !== p.id && x.stock > 0)
      .sort((a, b) => (b.category === p.category) - (a.category === p.category) || (b.brand === p.brand) - (a.brand === p.brand) || Math.abs(a.price - p.price) - Math.abs(b.price - p.price))
      .slice(0, 4);
  }

  const api = { CATS, esc, hasPhotos, abs, slugify, routes, moneyFmt, optLabel, facts, specRows, stage, main, card, related };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.BuddahView = api;
})(typeof window !== "undefined" ? window : globalThis);
