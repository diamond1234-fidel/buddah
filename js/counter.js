/* ==========================================================================
   BUDDAH: app
   Shop, basket, repair quotes, trade-in valuer. Orders go out as a
   pre-filled WhatsApp message : no payment taken on the site.
   ========================================================================== */
(function () {
  "use strict";

  const D = window.BUDDAH;
  const Art = window.BuddahArt;
  const S = D.shop;

  /* ---------- tiny helpers ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // round money to a sensible step for the currency size (₦ values are big)
  const round5 = n => { const a = Math.abs(n), step = a < 20000 ? 500 : a < 200000 ? 1000 : 5000; return Math.max(0, Math.round(n / step) * step); };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const fmt = new Intl.NumberFormat(S.currency.locale, { style: "currency", currency: S.currency.code, maximumFractionDigits: 0 });
  const fmt2 = new Intl.NumberFormat(S.currency.locale, { style: "currency", currency: S.currency.code, minimumFractionDigits: 2 });
  const money = n => (Number.isInteger(n) ? fmt : fmt2).format(n);

  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };

  // open in a new tab; fall back to same tab if a popup blocker eats it
  function openExternal(url) {
    const w = window.open(url, "_blank");
    if (w) w.opener = null; else window.location.href = url;
  }
  const waLink = text =>`https://wa.me/${S.whatsapp}${text ? "?text=" + encodeURIComponent(text) : ""}`;
  const byId = Object.fromEntries(D.products.map(p => [p.id, p]));

  /* ---------- product pictures: real photos when added in the admin, drawings otherwise ---------- */
  const hasPhotos = p => Array.isArray(p.photos) && p.photos.length > 0;
  function media(p, colourHex) {
    if (hasPhotos(p)) return `<img class="photo" src="${esc(p.photos[0])}" alt="${esc(p.name)}" loading="lazy" decoding="async">`;
    return Art.render(p, colourHex);
  }
  // link that opens straight to one product (for WhatsApp status, DMs, Instagram)
  // each product's own page (written by admin/build.js): /p/iphone-14-pro
  const productPath = p => (window.BUDDAH_ROUTES && window.BUDDAH_ROUTES[p.id]) || `/product.html?id=${encodeURIComponent(p.id)}`;
  const productLink = p => location.origin + productPath(p);

  /* ---------- toast ---------- */
  const toastEl = $("[data-toast]");
  let toastTimer;
  function toast(msg, action) {
    // the product dialog sits in the top layer, above any toast: show it inside instead
    const dlg = document.querySelector("[data-pd]");
    if (dlg && dlg.open) { dlg.querySelector("[data-pd-stock]").innerHTML = `<b class="low">${esc(msg)}</b>`; return; }
    toastEl.innerHTML = `<span>${esc(msg)}</span>`;
    if (action) {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = action.label;
      b.addEventListener("click", () => { action.fn(); toastEl.classList.remove("is-on"); });
      toastEl.appendChild(b);
    }
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-on"), 4200);
  }

  /* ==========================================================================
     SHOP DETAILS → PAGE
     ========================================================================== */
  // the shop's own Google listing: change these three if the shop ever moves (the address is in js/page.js too)
  const SHOP_PIN = "4.8970541,6.907809", SHOP_CID = "13968776557457788159";
  const SHOP_ADDRESS = ["Shop UPH 59, Emporium 6, Everyday Supermarket", "Rumuokwuta Rd, Uniport", "Port Harcourt 500101, Rivers"];
  const typed = S.address.filter(l => l && !/^(shop address line \d|area|city, state)$/i.test(l.trim())); // an address typed in the admin wins
  const ADDRESS = typed.length ? typed : SHOP_ADDRESS;

  function fillMap() {
    $$("[data-maps]").forEach(el => el.href = "https://www.google.com/maps?cid=" + SHOP_CID);
    $$("[data-directions]").forEach(el => el.href = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(SHOP_PIN));
    const box = $("[data-map]"), f = document.createElement("iframe");
    f.src = "https://www.google.com/maps?cid=" + SHOP_CID + "&z=16&output=embed";
    f.loading = "lazy"; f.title = "Map showing the shop"; f.allowFullscreen = true;
    box.replaceChildren(f);
  }

  function fillDetails() {
    $$("[data-phone-display]").forEach(el => el.textContent = S.phoneDisplay);
    $$("[data-tel]").forEach(el => el.href = "tel:" + S.phoneLink);
    $$("[data-wa]").forEach(el => el.href = waLink("Hi Buddha the Plug, "));
    fillMap();
    $$("[data-warranty]").forEach(el => el.textContent = S.warrantyMonths);
    if (!S.warrantyMonths) $$("[data-warranty-faq]").forEach(el => el.hidden = true);
    $("[data-year]").textContent = new Date().getFullYear();
    $$("[data-address]").forEach(el => el.innerHTML = ADDRESS.map(esc).join("<br>"));

    const social = [];
    if (S.instagram) social.push(`<li><a href="https://instagram.com/${encodeURIComponent(S.instagram)}" target="_blank" rel="noopener"><svg class="ic"><use href="#i-insta"/></svg>@${esc(S.instagram)}</a></li>`);
    if (S.tiktok) social.push(`<li><a href="https://www.tiktok.com/@${encodeURIComponent(S.tiktok)}" target="_blank" rel="noopener"><svg class="ic"><use href="#i-note"/></svg>@${esc(S.tiktok)}</a></li>`);
    $("[data-social]").innerHTML = social.join("");

    const pre = D.products.filter(p => p.category === "phones" && p.brand === "Apple" && p.condition === "pre-owned" && p.stock > 0).map(p => p.price);
    $$("[data-hero-price]").forEach(el => el.textContent = pre.length ? "from " + money(Math.min(...pre)) : "");

    // live stock figures in the hero, counted from js/data.js
    // number of different products in stock (not units, so 200 screen protectors count once)
    const units = list => list.filter(p => p.stock > 0).length;
    const set = (sel, n) => $$(sel).forEach(el => el.textContent = String(n).padStart(2, "0"));
    set("[data-stat-total]", units(D.products));
    set("[data-stat-phones]", units(D.products.filter(p => p.category === "phones")));
    set("[data-stat-laptops]", units(D.products.filter(p => p.category === "laptops")));
    set("[data-stat-acc]", units(D.products.filter(p => p.category !== "phones" && p.category !== "laptops")));
    $$("[data-ticket-date]").forEach(el => el.textContent = new Date().toLocaleDateString(S.currency.locale, { day: "2-digit", month: "short", year: "numeric" }));
  }

  /* ---------- opening hours ---------- */
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const toMin = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };

  function openState(now = new Date()) {
    const d = now.getDay(), mins = now.getHours() * 60 + now.getMinutes();
    const today = S.hours[d];
    if (today && mins >= toMin(today[0]) && mins < toMin(today[1])) {
      const left = toMin(today[1]) - mins;
      return { open: true, text: left <= 45 ? `Open · closing soon (${today[1]})` : `Open now · until ${today[1]}` };
    }
    for (let i = 0; i < 8; i++) {
      const day = (d + i) % 7, h = S.hours[day];
      if (!h) continue;
      if (i === 0 && mins >= toMin(h[0])) continue;
      const when = i === 0 ? "today" : i === 1 ? "tomorrow" : DAYS[day];
      return { open: false, text: `Closed · opens ${when} ${h[0]}` };
    }
    return { open: false, text: "Closed" };
  }

  function renderStatus() {
    const st = openState();
    $$("[data-status]").forEach(el => {
      el.classList.toggle("is-open", st.open);
      el.classList.toggle("is-closed", !st.open);
      $("[data-status-text]", el).textContent = st.text;
    });
  }

  function renderHours() {
    const today = new Date().getDay();
    const order = [1, 2, 3, 4, 5, 6, 0];
    $("[data-hours]").innerHTML = order.map(i => {
      const h = S.hours[i];
      return `<tr class="${i === today ? "is-today" : ""}"><td>${DAYS[i]}</td><td class="${h ? "" : "closed"}">${h ? `${h[0]} - ${h[1]}` : "Closed"}</td></tr>`;
    }).join("");
  }

  /* ==========================================================================
     HERO
     ========================================================================== */
  function renderHero() {
    const stage = $("[data-hero-stage]");
    // the picture always has a phone and a laptop, even when the shop is empty or only sells chargers
    const back = byId.ip14pro || D.products.find(p => p.art === "phone") || { name: "Phone", art: "phone", camera: "square" };
    const lap = D.products.find(p => p.art === "laptop" && p.os === "mac") || D.products.find(p => p.art === "laptop") || { name: "Laptop", art: "laptop", os: "mac" };
    // A fixed 16:9 "scene" inside the stage: a MacBook with two iPhones in front,
    // plus call-outs. Everything is placed in % of the scene, so the composition
    // stays the same on every screen; the stage around it just grows or shrinks.
    stage.innerHTML = `
      <div class="hero__scene">
        <div class="hero__floor"></div>
        <div class="hero__item hero__item--c">${Art.render(lap, "#dcdddf")}</div>
        <div class="hero__item hero__item--a">${Art.render(back, ((back.colours || [])[0] || [])[1] || "#4b4257")}</div>
        <div class="hero__item hero__item--b">${Art.render({ name: "Phone" }, "#d9d9d9", "phoneFront")}</div>
        <span class="note note--r note--wide" style="left:72.5%;top:16%"><b>Checked by hand</b><small>A.01</small></span>
        <span class="note note--l note--wide" style="left:15%;top:56%"><b>Wiped clean</b><small>A.02</small></span>
        <span class="note note--r note--wide" style="left:85%;top:60%"><b>Unlocked</b><small>A.03</small></span>
        <span class="note note--up note--tall" style="left:44%;top:20.4%"><b>Checked by hand</b><small>A.01</small></span>
        <span class="note note--down note--tall" style="left:21%;top:83%"><b>Wiped clean</b><small>A.02</small></span>
        <span class="note note--down note--tall" style="left:79%;top:82%"><b>Unlocked</b><small>A.03</small></span>
      </div>`;
    requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.add("is-in")));

    const tick = () => {
      const n = new Date();
      const t = n.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
      const d = n.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" }).toUpperCase();
      $$("[data-live-time]").forEach(el => el.textContent = t);
      $$("[data-live-date]").forEach(el => el.textContent = d);
    };
    tick();
    setInterval(() => { tick(); renderStatus(); }, 20000);

    // gentle parallax on pointer
    if (!reduceMotion && window.matchMedia("(pointer: fine)").matches) {
      const items = $$(".hero__item", stage);
      const depth = [6, 14, 22];
      stage.addEventListener("pointermove", e => {
        const r = stage.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        items.forEach((el, i) => el.style.translate = `${x * depth[i]}px ${y * depth[i]}px`);
      });
      stage.addEventListener("pointerleave", () => items.forEach(el => el.style.translate = ""));
    }
  }

  /* ==========================================================================
     HEADER / NAV
     ========================================================================== */
  function initHeader() {
    const head = $("[data-head]");
    const onScroll = () => head.classList.toggle("is-scrolled", window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const btn = $("[data-menu]"), nav = $("#nav");
    const setMenu = open => {
      nav.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
      btn.innerHTML = `<svg class="ic"><use href="#i-${open ? "x" : "menu"}"/></svg>`;
    };
    btn.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
    $$("a", nav).forEach(a => a.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", e => { if (e.key === "Escape" && nav.classList.contains("is-open")) { setMenu(false); btn.focus(); } });
    document.addEventListener("click", e => { if (nav.classList.contains("is-open") && !nav.contains(e.target) && !btn.contains(e.target)) setMenu(false); });

    // highlight the section you're in
    if ("IntersectionObserver" in window) {
      const links = new Map($$("a", nav).map(a => [a.getAttribute("href").slice(1), a]));
      const io = new IntersectionObserver(entries => {
        entries.forEach(en => {
          if (en.isIntersecting) {
            links.forEach(a => a.classList.remove("is-current"));
            const a = links.get(en.target.id); if (a) a.classList.add("is-current");
          }
        });
      }, { rootMargin: "-45% 0px -50% 0px" });
      links.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
    }
  }

  /* ==========================================================================
     SHOP
     ========================================================================== */
  const K = window.BuddahDevices; // js/devices.js
  const CATS = [
    ["all", "Everything"], ...Object.entries({ ...K.KINDS, samsung: "Samsung", google: "Google Pixel" })
  ];
  const kindName = id => { const n = (CATS.find(c => c[0] === id) || [id, id])[1]; return /^(iPhone|Samsung|Google|MacBook)/.test(n) ? n : n.toLowerCase(); };
  const view = { cat: "all", cond: "all", q: "", sort: "featured" };

  function renderTabs() {
    const wrap = $("[data-tabs]");
    wrap.innerHTML = CATS
      .filter(([id]) => id === "all" || D.products.some(p => K.kindOf(p) === id))
      .map(([id, label]) => {
        const n = id === "all" ? D.products.length : D.products.filter(p => K.kindOf(p) === id).length;
        return `<button class="tab" role="tab" type="button" data-cat="${id}" aria-selected="${id === view.cat}" tabindex="${id === view.cat ? 0 : -1}">${label}<sup>${n}</sup></button>`;
      }).join("");

    wrap.addEventListener("click", e => {
      const b = e.target.closest("[data-cat]"); if (!b) return;
      selectTab(b);
    });
    wrap.addEventListener("keydown", e => {
      if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
      const tabs = $$("[data-cat]", wrap);
      let i = tabs.indexOf(document.activeElement);
      i = e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
      tabs[i].focus(); selectTab(tabs[i]); e.preventDefault();
    });
  }
  function selectTab(b) {
    $$("[data-cat]").forEach(t => { t.setAttribute("aria-selected", "false"); t.tabIndex = -1; });
    b.setAttribute("aria-selected", "true"); b.tabIndex = 0;
    b.scrollIntoView({ block: "nearest", inline: "center", behavior: reduceMotion ? "auto" : "smooth" });
    view.cat = b.dataset.cat; renderGrid();
  }

  function filtered() {
    const q = view.q.trim().toLowerCase();
    let list = D.products.filter(p =>
      (view.cat === "all" || K.kindOf(p) === view.cat) &&
      (view.cond === "all" || p.condition === view.cond) &&
      (!q || [p.name, p.brand, p.category, K.KINDS[K.kindOf(p)] || "", p.blurb, p.specs || "", p.os === "mac" ? "macbook mac apple" : p.os ? "windows pc laptop" : "", ...(p.colours || []).map(c => c[0]), ...(p.options || []).map(o => o.label)]
        .join(" ").toLowerCase().includes(q))
    );
    if (view.sort === "low") list = list.slice().sort((a, b) => a.price - b.price);
    if (view.sort === "high") list = list.slice().sort((a, b) => b.price - a.price);
    if (view.sort === "name") list = list.slice().sort((a, b) => a.name.localeCompare(b.name));
    if (view.sort === "featured") list = list.slice().sort((a, b) => (b.stock > 0) - (a.stock > 0));
    return list;
  }

  function cardHTML(p, i) {
    const out = p.stock <= 0;
    const pre = p.condition === "pre-owned";
    const fromPrice = p.options && p.options.some(o => o.add > 0);
    const meta = p.specs && !pre ? p.specs
      : pre ? `Battery health ${p.battery}%`
      : p.options ? p.options.map(o => o.label).slice(0, 3).join(" · ") : `${p.colours.length} colour${p.colours.length > 1 ? "s" : ""}`;
    const no = String(D.products.indexOf(p) + 1).padStart(3, "0");
    return `<li class="card" style="--i:${i}">
      <div class="card__media">
        <button class="card__open" type="button" data-open="${p.id}" aria-label="${esc(p.name)}: see details">
          <div class="card__art">
            ${media(p)}
            <span class="card__cond ${pre ? "card__cond--pre" : ""}">${pre ? `Pre-owned · ${esc(p.grade)}` : "New"}</span>
            <span class="card__idx">No. ${no}</span>
            ${out ? `<span class="sticker sticker--out">Sold out</span>` : p.tag ? `<span class="sticker">${esc(p.tag)}</span>` : ""}
          </div>
        </button>
        <button class="quickadd" type="button" data-quick="${p.id}" ${out ? "disabled" : ""} aria-label="${out ? "Sold out" : "Add " + esc(p.name) + " to bag"}">
          <svg class="ic"><use href="#i-plus"/></svg>
        </button>
      </div>
      <div class="card__body">
        <span class="card__brand">${esc(p.brand)}</span>
        <div class="card__row">
          <h3 class="card__name">${esc(p.name)}</h3>
          <span class="price">${fromPrice ? "<small>from</small>" : ""}${money(p.price)}</span>
        </div>
        <div class="card__row">
          <span class="card__meta">${esc(meta)}</span>
          ${!out && p.stock <= 2 ? `<span class="low">Last ${p.stock === 1 ? "one" : "two"}</span>` : ""}
        </div>
        ${p.colours.length > 1 ? `<div class="dots" aria-hidden="true">${p.colours.slice(0, 5).map(c => `<span style="background:${c[1]}"></span>`).join("")}</div>` : ""}
      </div>
    </li>`;
  }

  function renderGrid() {
    const list = filtered();
    $("[data-grid]").innerHTML = list.map(cardHTML).join("");
    if (typeof watchCards === "function") watchCards();
    $("[data-empty]").hidden = list.length > 0;
    const cat = kindName(view.cat);
    $("[data-results]").textContent = `${list.length} item${list.length === 1 ? "" : "s"}${view.cat !== "all" ? " in " + cat : ""}${view.q ? ` matching “${view.q}”` : ""}`;
    const ask = $("[data-wa-ask]");
    ask.href = waLink(`Hi Buddha the Plug, do you have ${view.q ? "“" + view.q + "”" : "something I couldn't find on the site"}?`);
    ask.target = "_blank"; ask.rel = "noopener";
  }

  function initShop() {
    renderTabs();
    renderGrid();

    const search = $("[data-search]");
    let t;
    search.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { view.q = search.value; renderGrid(); }, 120); });
    document.addEventListener("keydown", e => {
      if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement.tagName) && !$("[data-pd]").open) {
        e.preventDefault(); search.focus(); search.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
      }
    });

    $("[data-condition]").addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      $$("[data-condition] button").forEach(x => { x.classList.toggle("is-on", x === b); x.setAttribute("aria-pressed", String(x === b)); });
      view.cond = b.dataset.val; renderGrid();
    });
    $$("[data-condition] button").forEach(x => x.setAttribute("aria-pressed", String(x.classList.contains("is-on"))));

    $("[data-sort]").addEventListener("change", e => { view.sort = e.target.value; renderGrid(); });

    $("[data-grid]").addEventListener("click", e => {
      const open = e.target.closest("[data-open]");
      if (open) return openProduct(open.dataset.open, open);
      const q = e.target.closest("[data-quick]");
      if (q) {
        const p = byId[q.dataset.quick];
        const line = addToCart(p, p.colours[0][0], p.options ? p.options[0].label : null, 1);
        if (!line) return;
        q.classList.add("is-done"); q.innerHTML = `<svg class="ic"><use href="#i-check"/></svg>`;
        setTimeout(() => { q.classList.remove("is-done"); q.innerHTML = `<svg class="ic"><use href="#i-plus"/></svg>`; }, 1400);
        const desc = [p.colours.length > 1 && p.colours[0][0], p.options && p.options[0].label].filter(Boolean).join(", ");
        toast(`Added ${p.name}${desc ? ": " + desc : ""}`, { label: "Change", fn: () => { changeQty(line.key, -1); openProduct(p.id); } });
      }
    });
  }

  /* ==========================================================================
     PRODUCT DIALOG
     ========================================================================== */
  const pd = $("[data-pd]");
  const pdState = { p: null, colour: 0, option: 0, qty: 1, opener: null, photo: 0 };

  function openProduct(id, opener) {
    const p = byId[id]; if (!p) return;
    Object.assign(pdState, { p, colour: 0, option: 0, qty: 1, photo: 0, opener: opener || document.activeElement });

    $("[data-pd-brand]", pd).textContent = `${p.brand} · ${kindName(K.kindOf(p))}`;
    $("[data-pd-name]", pd).textContent = p.name;
    $("[data-pd-blurb]", pd).textContent = p.blurb;

    const badges = [p.condition === "pre-owned" ? `<span class="badge badge--ink">Pre-owned · grade ${esc(p.grade)}</span>` : `<span class="badge">New, sealed</span>`];
    if (p.battery) badges.push(`<span class="badge badge--ok">Battery ${p.battery}%</span>`);
    if (p.category === "phones") badges.push(`<span class="badge">Unlocked</span>`);
    if (p.os) badges.push(`<span class="badge">${p.os === "mac" ? "macOS" : "Windows 11"}</span>`);
    if (p.condition === "pre-owned" && S.warrantyMonths) badges.push(`<span class="badge">${S.warrantyMonths}-month warranty</span>`);
    $("[data-pd-badges]", pd).innerHTML = badges.join("");
    $("[data-pd-swap]", pd).hidden = !((p.category === "phones" || p.category === "laptops") && p.stock > 0);
    $("[data-pd-more]", pd).href = productPath(p);

    $("[data-pd-colour-wrap]", pd).hidden = p.colours.length < 2;
    $("[data-pd-colours]", pd).innerHTML = p.colours.map((c, i) =>
      `<button type="button" class="swatch" style="background:${c[1]}" data-sw="${i}" aria-pressed="${i === 0}" aria-label="${esc(c[0])}" title="${esc(c[0])}"></button>`).join("");

    $("[data-pd-option-wrap]", pd).hidden = !p.options || p.options.length < 2;
    $("[data-pd-option-label]", pd).textContent = p.category === "phones" ? "Storage" : p.category === "laptops" ? "Memory / storage" : p.category === "cases" ? "Fits" : "Option";
    $("[data-pd-options]", pd).innerHTML = (p.options || []).map((o, i) =>
      `<button type="button" class="chip" data-opt="${i}" aria-pressed="${i === 0}">${esc(o.label)}${o.add ? `<small>+${money(o.add)}</small>` : ""}</button>`).join("");

    updatePd(true);
    if (typeof pd.showModal === "function") pd.showModal(); else pd.setAttribute("open", "");
    document.body.classList.add("is-locked");
  }

  function updatePd(fresh) {
    const { p, colour, option, qty } = pdState;
    const c = p.colours[colour];
    const art = $("[data-pd-art]", pd);
    if (hasPhotos(p)) {
      // photo gallery: big picture + thumbnails (colour choice doesn't change the photo)
      const i = Math.min(pdState.photo, p.photos.length - 1);
      art.classList.add("pd__art--photo");
      art.innerHTML = `<img class="photo pd__photo" src="${esc(p.photos[i])}" alt="${esc(p.name)}, photo ${i + 1} of ${p.photos.length}">` +
        (p.photos.length > 1 ? `<div class="pd__thumbs">${p.photos.map((src, k) =>
          `<button type="button" class="pd__thumb" data-ph="${k}" aria-pressed="${k === i}" aria-label="Photo ${k + 1}"><img src="${esc(src)}" alt="" loading="lazy"></button>`).join("")}</div>` : "");
    } else {
      art.classList.remove("pd__art--photo");
      art.innerHTML = Art.render(p, c[1]);
      if (!fresh) { art.classList.remove("is-swap"); void art.offsetWidth; art.classList.add("is-swap"); }
    }
    $("[data-pd-colour-name]", pd).textContent = c[0];
    const unit = p.price + (p.options ? p.options[option].add : 0);
    $("[data-pd-price]", pd).textContent = money(unit * qty);
    $("[data-pd-qty-val]", pd).textContent = qty;

    const add = $("[data-pd-add]", pd);
    const out = p.stock <= 0;
    add.disabled = out;
    add.textContent = out ? "Sold out, ask about restock" : `Add to bag · ${money(unit * qty)}`;
    $("[data-pd-stock]", pd).innerHTML = out
      ? `<a href="${waLink(`Hi Buddha the Plug, when will the ${p.name} be back in stock?`)}" target="_blank" rel="noopener">Message us and we'll tell you when it's back</a>`
      : p.stock <= 2 ? `<b class="low">Only ${p.stock} left</b> · we'll hold it once you send the order`
      : `In stock`;
  }

  /* share one product: phone share sheet where available, otherwise copy the link */
  async function shareProduct(p) {
    const url = productLink(p);
    const text = `${p.name}${p.condition === "pre-owned" ? " (pre-owned)" : ""}, ${money(p.price)} at Buddha the Plug`;
    try {
      if (navigator.share) { await navigator.share({ title: p.name, text, url }); return; }
    } catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(url); toast("Link copied. Paste it in WhatsApp or Instagram."); }
    catch (e) { window.prompt("Copy this link:", url); }
  }

  /* close the pop-up with an exit animation instead of snapping shut */
  function closePd(then) {
    if (!pd.open || pd.classList.contains("is-closing")) return;
    const done = () => {
      pd.classList.remove("is-closing");
      pd.style.transform = "";
      pd.close();
      if (typeof then === "function") then();
    };
    if (reduceMotion) return done();
    pd.classList.add("is-closing");
    let finished = false;
    const finish = () => { if (!finished) { finished = true; done(); } };
    pd.addEventListener("animationend", finish, { once: true });
    setTimeout(finish, 450); // safety net if the animation event never fires
  }
  $("[data-pd-close]", pd).addEventListener("click", () => closePd());
  pd.addEventListener("cancel", e => { e.preventDefault(); closePd(); }); // Esc key

  pd.addEventListener("click", e => {
    if (e.target === pd) { closePd(); return; } // backdrop click
    const ph = e.target.closest("[data-ph]");
    if (ph) { pdState.photo = +ph.dataset.ph; return updatePd(true); }
    if (e.target.closest("[data-pd-share]")) return shareProduct(pdState.p);
    const sw = e.target.closest("[data-sw]");
    if (sw) {
      pdState.colour = +sw.dataset.sw;
      $$("[data-sw]", pd).forEach(b => b.setAttribute("aria-pressed", String(b === sw)));
      return updatePd();
    }
    const op = e.target.closest("[data-opt]");
    if (op) {
      pdState.option = +op.dataset.opt;
      $$("[data-opt]", pd).forEach(b => b.setAttribute("aria-pressed", String(b === op)));
      return updatePd(true);
    }
    const q = e.target.closest("[data-q]");
    if (q) {
      const max = Math.max(1, pdState.p.stock);
      pdState.qty = Math.min(max, Math.max(1, pdState.qty + +q.dataset.q));
      if (+q.dataset.q > 0 && pdState.qty === max && pdState.p.stock > 0) toast(`That's all ${max} we have`);
      return updatePd(true);
    }
  });
  $("[data-pd-add]", pd).addEventListener("click", () => {
    const { p, colour, option, qty } = pdState;
    const line = addToCart(p, p.colours[colour][0], p.options ? p.options[option].label : null, qty);
    if (!line) return;
    pdState.opener = null;
    closePd(openCart);
  });
  $("[data-pd-swap]", pd).addEventListener("click", () => {
    const id = pdState.p.id;
    pdState.opener = null;
    closePd(() => swapInto(id));
  });
  pd.addEventListener("close", () => {
    document.body.classList.remove("is-locked");
    if (pdState.opener && document.contains(pdState.opener)) pdState.opener.focus();
  });

  /* ==========================================================================
     CART
     ========================================================================== */
  const CART_KEY = "buddah.cart.v1";
  const PREF_KEY = "buddah.checkout.v1";
  let cart = store.get(CART_KEY, []).filter(l => byId[l.id] && byId[l.id].stock > 0);
  const prefs = store.get(PREF_KEY, { delivery: S.delivery[0].id, name: "" });

  const unitPrice = l => { const p = byId[l.id]; const o = p.options && p.options.find(x => x.label === l.option); return p.price + (o ? o.add : 0); };
  const itemsTotal = () => cart.reduce((s, l) => s + unitPrice(l) * l.qty, 0);
  const deliveryOpt = () => S.delivery.find(d => d.id === prefs.delivery) || S.delivery[0];
  const save = () => store.set(CART_KEY, cart);

  function addToCart(p, colour, option, qty) {
    if (p.stock <= 0) return null;
    const key = [p.id, colour, option || ""].join("|");
    let line = cart.find(l => l.key === key);
    const inCart = cart.filter(l => l.id === p.id).reduce((s, l) => s + l.qty, 0);
    const room = p.stock - inCart;
    if (room <= 0) { toast(`You've got all ${p.stock} we have in your bag`); return null; }
    const n = Math.min(qty, room);
    if (n < qty) toast(`Only ${p.stock} in stock: added ${n}`);
    if (line) line.qty += n; else { line = { key, id: p.id, colour, option, qty: n }; cart.push(line); }
    save(); renderCart();
    const btn = $(".cartbtn"); btn.classList.remove("is-bump"); void btn.offsetWidth; btn.classList.add("is-bump");
    if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(8); // a light tap on phones that support it
    return line;
  }

  function changeQty(key, delta) {
    const l = cart.find(x => x.key === key); if (!l) return;
    const p = byId[l.id];
    const others = cart.filter(x => x.id === l.id && x !== l).reduce((s, x) => s + x.qty, 0);
    const next = l.qty + delta;
    if (next > p.stock - others) { toast(`That's all we have of the ${p.name}`); return; }
    if (next <= 0) return removeLine(key);
    l.qty = next; save(); renderCart();
  }

  function removeLine(key) {
    const i = cart.findIndex(x => x.key === key); if (i < 0) return;
    const [gone] = cart.splice(i, 1);
    save(); renderCart();
    toast(`Removed ${byId[gone.id].name}`, { label: "Undo", fn: () => { cart.splice(i, 0, gone); save(); renderCart(); } });
  }

  function renderCart() {
    const count = cart.reduce((s, l) => s + l.qty, 0);
    $$("[data-cart-count]").forEach(el => el.textContent = count);
    const cartEl = $("[data-cart]");
    cartEl.classList.toggle("is-empty", cart.length === 0);
    $(".cartbtn").setAttribute("aria-label", `Open bag, ${count} item${count === 1 ? "" : "s"}`);

    $("[data-cart-list]").innerHTML = cart.map(l => {
      const p = byId[l.id];
      const col = p.colours.find(c => c[0] === l.colour) || p.colours[0];
      const opts = [p.colours.length > 1 ? l.colour : null, l.option].filter(Boolean).join(" · ");
      return `<li class="line">
        <div class="line__art">${media(p, col[1])}</div>
        <div>
          <div class="line__name">${esc(p.name)}</div>
          ${opts ? `<div class="line__opt">${esc(opts)}</div>` : ""}
          <div class="line__ctrl">
            <div class="qty qty--sm">
              <button type="button" data-cq="-1" data-key="${esc(l.key)}" aria-label="One fewer ${esc(p.name)}"><svg class="ic"><use href="#i-minus"/></svg></button>
              <output aria-label="Quantity">${l.qty}</output>
              <button type="button" data-cq="1" data-key="${esc(l.key)}" aria-label="One more ${esc(p.name)}"><svg class="ic"><use href="#i-plus"/></svg></button>
            </div>
            <button type="button" class="line__rm" data-rm="${esc(l.key)}">Remove</button>
          </div>
        </div>
        <div class="line__price">${money(unitPrice(l) * l.qty)}</div>
      </li>`;
    }).join("");

    const items = itemsTotal(), del = deliveryOpt();
    $("[data-sum-items]").textContent = money(items);
    $("[data-sum-del]").textContent = del.price ? money(del.price) : "Free";
    $("[data-sum-total]").textContent = money(items + del.price);
    $("[data-addr-field]").hidden = del.id === "pickup";
  }

  function renderDelivery() {
    $("[data-delivery]").innerHTML = S.delivery.map(d => `
      <label class="radio">
        <input type="radio" name="delivery" value="${d.id}" ${d.id === prefs.delivery ? "checked" : ""}>
        <span>${esc(d.label)}</span>
        <b>${d.price ? money(d.price) : "Free"}</b>
        <small>${esc(d.note)}</small>
      </label>`).join("");
  }

  /* drawer open/close with focus handling */
  const cartEl = $("[data-cart]"), scrim = $("[data-scrim]");
  let lastFocus = null;
  function openCart() {
    lastFocus = document.activeElement;
    scrim.hidden = false; requestAnimationFrame(() => scrim.classList.add("is-on"));
    cartEl.classList.add("is-open"); cartEl.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-locked");
    setTimeout(() => $("[data-close-cart]", cartEl).focus(), 60);
  }
  function closeCart(goto) {
    scrim.classList.remove("is-on"); setTimeout(() => { scrim.hidden = true; }, 300);
    cartEl.classList.remove("is-open"); cartEl.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-locked");
    if (goto) { const t = $(goto); if (t) t.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" }); }
    else if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }

  function initCart() {
    renderDelivery();
    renderCart();
    const form = $("[data-checkout]");
    form.name.value = prefs.name || "";

    $$("[data-open-cart]").forEach(b => b.addEventListener("click", openCart));
    $$("[data-close-cart]").forEach(b => b.addEventListener("click", () => closeCart(b.dataset.goto)));
    scrim.addEventListener("click", () => closeCart());

    document.addEventListener("keydown", e => {
      if (!cartEl.classList.contains("is-open")) return;
      if (e.key === "Escape") { closeCart(); return; }
      if (e.key === "Tab") { // keep focus inside the drawer
        const f = $$("button, a[href], input, textarea, select", cartEl).filter(el => !el.disabled && el.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
        else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
      }
    });

    $("[data-cart-list]").addEventListener("click", e => {
      const q = e.target.closest("[data-cq]"); if (q) return changeQty(q.dataset.key, +q.dataset.cq);
      const r = e.target.closest("[data-rm]");
      if (r) {
        // fold the line away smoothly, then remove it
        const li = r.closest(".line");
        if (!li || reduceMotion || !li.animate) return removeLine(r.dataset.rm);
        const h = li.offsetHeight;
        li.style.overflow = "hidden";
        li.animate([
          { height: h + "px", opacity: 1, transform: "none" },
          { height: "0px", opacity: 0, transform: "translateX(24px)", paddingTop: "0px", paddingBottom: "0px" }
        ], { duration: 380, easing: "cubic-bezier(.32,.72,0,1)", fill: "forwards" })
          .finished.then(() => removeLine(r.dataset.rm));
        return;
      }
    });

    form.addEventListener("change", e => {
      if (e.target.name === "delivery") { prefs.delivery = e.target.value; store.set(PREF_KEY, prefs); renderCart(); }
    });
    form.addEventListener("input", e => {
      e.target.closest(".field")?.classList.remove("is-bad");
      if (e.target.name === "name") { prefs.name = e.target.value; store.set(PREF_KEY, prefs); }
    });
    form.addEventListener("submit", e => e.preventDefault());

    $$("[data-send]").forEach(b => b.addEventListener("click", () => sendOrder()));
  }

  function orderRef() {
    const n = new Date();
    const pad = x => String(x).padStart(2, "0");
    return `BD-${pad(n.getDate())}${pad(n.getMonth() + 1)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  }

  function sendOrder() {
    const form = $("[data-checkout]");
    const name = form.name.value.trim(), addr = form.addr.value.trim(), note = form.note.value.trim();
    const del = deliveryOpt();
    let bad = null;
    if (!name) { form.name.closest(".field").classList.add("is-bad"); bad = bad || form.name; }
    if (del.id !== "pickup" && !addr) { form.addr.closest(".field").classList.add("is-bad"); bad = bad || form.addr; }
    if (bad) { bad.focus(); bad.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" }); return; }

    const ref = orderRef();
    const lines = cart.map(l => {
      const p = byId[l.id];
      const opts = [p.colours.length > 1 ? l.colour : null, l.option].filter(Boolean).join(", ");
      return `• ${l.qty} × ${p.name}${opts ? ` (${opts})` : ""}${p.condition === "pre-owned" ? " [pre-owned]" : ""}: ${money(unitPrice(l) * l.qty)}`;
    });
    const items = itemsTotal();
    const msg = [
      `Hi Buddha the Plug! I'd like to order:`,
      ``,
      ...lines,
      ``,
      `Items: ${money(items)}`,
      `${del.label}: ${del.price ? money(del.price) : "Free"}`,
      `TOTAL: ${money(items + del.price)}`,
      ``,
      `Name: ${name}`,
      del.id !== "pickup" ? `Deliver to: ${addr}` : null,
      form.swap.checked ? `I have a device to swap in: can you value it?` : null,
      note ? `Note: ${note}` : null,
      `Ref: ${ref}`
    ].filter(l => l !== null).join("\n");

    openExternal(waLink(msg));
    toast("WhatsApp opened. Press send and we'll confirm.", {
      label: "Clear bag", fn: () => { cart = []; save(); renderCart(); }
    });
  }

  /* ==========================================================================
     REPAIRS: a request, passed to a partner technician. No prices on site.
     ========================================================================== */
  const ISSUE_ICONS = {
    screen:  `<svg viewBox="0 0 32 32"><rect x="9" y="3" width="14" height="26" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 9l4 5-3 3 5 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
    battery: `<svg viewBox="0 0 32 32"><rect x="5" y="10" width="20" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="26" y="13.5" width="2.5" height="5" rx="1" fill="currentColor"/><rect x="8" y="13" width="4" height="6" rx="1" fill="var(--accent)"/></svg>`,
    port:    `<svg viewBox="0 0 32 32"><rect x="8" y="12" width="16" height="8" rx="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 16h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M16 4v5M16 23v5" stroke="currentColor" stroke-width="1.8" stroke-dasharray="2 2"/></svg>`,
    back:    `<svg viewBox="0 0 32 32"><rect x="9" y="3" width="14" height="26" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="11.5" y="5.5" width="5" height="5" rx="1.5" fill="currentColor"/><path d="M14 20l3-3 2 4 3-3" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`,
    camera:  `<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="16" cy="16" r="4" fill="currentColor"/></svg>`,
    water:   `<svg viewBox="0 0 32 32"><path d="M16 4s8 9 8 15a8 8 0 0 1-16 0c0-6 8-15 8-15Z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 20a4 4 0 0 0 4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    speaker: `<svg viewBox="0 0 32 32"><path d="M6 13h5l6-5v16l-6-5H6Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M21 12a6 6 0 0 1 0 8M24 9a10 10 0 0 1 0 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    other:   `<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="11" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12.5 13a3.5 3.5 0 1 1 5 3.2c-1 .5-1.5 1.2-1.5 2.3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="16" cy="22.5" r="1.3" fill="currentColor"/></svg>`
  };

  const rep = { device: Object.keys(D.repairs.devices)[0], model: null, issue: D.repairs.issues[0].id };

  function initRepairs() {
    const R = D.repairs;
    const n = new Date();
    $("[data-ticket-no]").textContent = "No. " + String((n.getMonth() + 1) * 100 + n.getDate()).padStart(4, "0");
    $$("[data-quote-time]").forEach(el => el.textContent = R.quoteTime);

    const devEl = $("[data-rep-brands]");
    devEl.innerHTML = Object.keys(R.devices).map(b => `<button type="button" class="chip" data-brand="${esc(b)}" aria-pressed="${b === rep.device}">${esc(b)}</button>`).join("");
    $("[data-rep-issues]").innerHTML = R.issues.map(i =>
      `<button type="button" class="issue" data-issue="${i.id}" aria-pressed="${i.id === rep.issue}">${ISSUE_ICONS[i.id] || ISSUE_ICONS.other}<span>${esc(i.label)}</span></button>`).join("");

    const modelSel = $("[data-rep-model]");
    const fillModels = () => {
      modelSel.innerHTML = R.devices[rep.device].map(m => `<option>${esc(m)}</option>`).join("");
      rep.model = R.devices[rep.device][0];
    };
    fillModels();

    devEl.addEventListener("click", e => {
      const b = e.target.closest("[data-brand]"); if (!b) return;
      rep.device = b.dataset.brand;
      $$("[data-brand]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      fillModels();
    });
    modelSel.addEventListener("change", () => { rep.model = modelSel.value; });
    $("[data-rep-issues]").addEventListener("click", e => {
      const b = e.target.closest("[data-issue]"); if (!b) return;
      rep.issue = b.dataset.issue;
      $$("[data-issue]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    });

    // single-choice chip groups (turns on? / how it gets to us)
    const pick = sel => { const g = $(sel); g.addEventListener("click", e => { const b = e.target.closest("[data-val]"); if (!b) return; $$("[data-val]", g).forEach(x => x.setAttribute("aria-pressed", String(x === b))); }); return () => ($("[aria-pressed=\"true\"]", g) || {}).dataset?.val || ""; };
    const power = pick("[data-rep-power]"), how = pick("[data-rep-how]");

    $("[data-repair]").addEventListener("submit", e => {
      e.preventDefault();
      const issue = R.issues.find(i => i.id === rep.issue) || { label: "Not sure" };
      const name = $("[data-rep-name]").value.trim();
      const detail = $("[data-rep-detail]").value.trim();
      const area = $("[data-rep-area]").value.trim();
      const pickup = /pickup/i.test(how());
      const msg = [
        `Hi Buddha the Plug, can I get a price for a repair?`,
        ``,
        `Device: ${rep.model} (${rep.device})`,
        `Problem: ${issue.label}`,
        `Turns on: ${power()}`,
        $("[data-rep-ours]").checked ? `Bought from you: yes` : null,
        detail ? `What happened: ${detail}` : null,
        `Getting it to you: ${how()}`,
        area ? `Area: ${area}` : null,
        name ? `Name: ${name}` : null,
        ``,
        pickup ? `When can you pick it up?` : `When can I drop it off?`
      ].filter(l => l !== null).join("\n");
      openExternal(waLink(msg));
    });
  }

  /* ==========================================================================
     SELL & SWAP
     ========================================================================== */
  const ti = { model: 0, storage: 0, mode: "sell", want: null };
  // things you can swap into: phones and laptops that are in stock
  const swapTargets = () => D.products.filter(p => (p.category === "phones" || p.category === "laptops") && p.stock > 0);

  function initTradein() {
    const T = D.tradein;
    const modelSel = $("[data-ti-model]");
    modelSel.innerHTML = T.models.map((m, i) => `<option value="${i}">${esc(m.name)}</option>`).join("");
    // start on an older, typical trade-in rather than the top model
    ti.model = Math.max(0, T.models.findIndex(m => m.name === "iPhone 13"));
    modelSel.value = String(ti.model);
    const st = $("[data-ti-storage]");
    st.innerHTML = T.storage.map((s, i) => `<button type="button" class="chip" data-st="${i}" aria-pressed="${i === 0}">${esc(s.label)}</button>`).join("");
    $("[data-ti-scale]").innerHTML = T.conditions.map(c => `<span>${esc(c.short || c.label)}</span>`).join("");
    const range = $("[data-ti-cond]");
    range.max = T.conditions.length - 1;

    const wantSel = $("[data-ti-want]");
    const groups = [["phones", "Phones"], ["laptops", "Laptops & MacBooks"]];
    wantSel.innerHTML = groups.map(([cat, label]) =>
      `<optgroup label="${label}">${swapTargets().filter(p => p.category === cat).map(p =>
        `<option value="${p.id}">${esc(p.name)}${p.condition === "pre-owned" ? " (pre-owned)" : ""}: ${money(p.price)}</option>`).join("")}</optgroup>`).join("");
    ti.want = wantSel.value;

    $("[data-ti-mode]").addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      setMode(b.dataset.val);
    });
    modelSel.addEventListener("change", () => { ti.model = +modelSel.value; value(); });
    wantSel.addEventListener("change", () => { ti.want = wantSel.value; value(); });
    st.addEventListener("click", e => {
      const b = e.target.closest("[data-st]"); if (!b) return;
      ti.storage = +b.dataset.st;
      $$("[data-st]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      value();
    });
    range.addEventListener("input", value);
    // tick-boxes come from the admin (Valuation -> Tick-boxes)
    $("[data-ti-checks]").innerHTML = tiChecks().map((c, i) =>
      `<label class="toggle"><input type="checkbox" data-ti-check="${i}"><span class="toggle__ui"></span> ${esc(c.label)}</label>`).join("");
    $("[data-ti-checks]").addEventListener("change", value);
    const lockG = $("[data-ti-lock]");
    lockG.addEventListener("click", e => { const b = e.target.closest("[data-val]"); if (!b) return; $$("[data-val]", lockG).forEach(x => x.setAttribute("aria-pressed", String(x === b))); });

    $("[data-tradein]").addEventListener("submit", e => {
      e.preventDefault();
      const v = tiValue();
      const lines = [
        ti.mode === "swap" ? `Hi Buddha the Plug, I'd like to swap my device.` : `Hi Buddha the Plug, I'd like to sell my device.`,
        ``,
        `My device: ${v.model.name} (${v.storage.label} storage)`,
        `Condition: ${v.cond.label}`,
        ...v.ticked.map(c => `• ${c.label}`),
        `Account / network: ${(($("[data-ti-lock] [aria-pressed=\"true\"]") || {}).dataset || {}).val || "Not sure"}`,
        $("[data-ti-note]").value.trim() ? `Note: ${$("[data-ti-note]").value.trim()}` : null,
        $("[data-ti-name]").value.trim() ? `Name: ${$("[data-ti-name]").value.trim()}` : null,
        $("[data-ti-area]").value.trim() ? `Area: ${$("[data-ti-area]").value.trim()}` : null,
        ``
      ].filter(l => l !== null);
      if (ti.mode === "swap" && v.want) {
        lines.push(`I want: ${v.want.name}${v.want.condition === "pre-owned" ? " (pre-owned)" : ""}: ${money(v.want.price)}`);
        lines.push(v.topUp >= 0 ? `Site estimate: I top up about ${money(v.topUp)}` : `Site estimate: you'd pay me about ${money(-v.topUp)}`);
      } else {
        lines.push(`Site estimate: about ${money(v.cash)}`);
      }
      openExternal(waLink(lines.join("\n")));
    });

    value();
  }

  function setMode(mode) {
    ti.mode = mode;
    $$("[data-ti-mode] button").forEach(x => { const on = x.dataset.val === mode; x.classList.toggle("is-on", on); x.setAttribute("aria-pressed", String(on)); });
    const wantField = $("[data-ti-want-field]");
    const show = mode === "swap";
    if (show && wantField.hidden) {
      wantField.hidden = false;
      if (!reduceMotion && wantField.animate) wantField.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "cubic-bezier(.32,.72,0,1)" });
    } else if (!show) wantField.hidden = true;
    $("[data-ti-submit]").textContent = mode === "swap" ? "Ask about this swap" : "Send this to Buddha the Plug";
    value();
  }

  function tiValue() {
    const T = D.tradein;
    const model = T.models[ti.model], storage = T.storage[ti.storage];
    const cond = T.conditions[+$("[data-ti-cond]").value];
    let cash = (model.value + storage.add) * cond.mult;
    const ticked = tiChecks().filter((c, i) => { const el = $(`[data-ti-check="${i}"]`); return el && el.checked; });
    ticked.forEach(c => { cash += c.add || 0; });
    cash = round5(cash);
    const swapVal = round5(cash * (1 + (T.swapBonus || 0)));
    const want = byId[ti.want] || null;
    return { model, storage, cond, cash, swapVal, want, ticked, topUp: want ? want.price - swapVal : 0 };
  }
  // tick-boxes; older data files used { extras: { box, lowBattery } }
  function tiChecks() {
    const T = D.tradein;
    if (Array.isArray(T.checks)) return T.checks;
    const x = T.extras || {};
    return [{ id: "box", label: "Original box & charger", add: x.box || 0 }, { id: "battery", label: "Battery health under 80%", add: x.lowBattery || 0 }];
  }

  function value() {
    const v = tiValue();
    const T = D.tradein;
    $("[data-ti-cond-label]").textContent = v.cond.label;
    $("[data-ti-hint]").textContent = v.cond.hint;
    const out = $("[data-ti-out]");
    const bonus = Math.round((T.swapBonus || 0) * 100);

    if (ti.mode === "swap" && v.want) {
      const pay = v.topUp >= 0;
      out.className = "valuer__out valuer__out--swap";
      out.innerHTML = `
        <div class="swapcalc">
          <div class="swapcalc__art">${media(v.want)}</div>
          <dl class="swapcalc__sum">
            <div><dt>${esc(v.want.name)}</dt><dd>${money(v.want.price)}</dd></div>
            <div><dt>Your ${esc(v.model.name)}${bonus ? ` <small>(+${bonus}% swap bonus)</small>` : ""}</dt><dd>− ${money(v.swapVal)}</dd></div>
          </dl>
        </div>
        <div class="valuer__col valuer__col--hi">
          <span class="ticket__k">${pay ? "You top up about" : "We pay you about"}</span>
          <strong class="valuer__num">${money(Math.abs(v.topUp))}</strong>
        </div>`;
    } else {
      const max = Math.max(...T.models.map(m => m.value)) + Math.max(...T.storage.map(s => s.add)) + tiChecks().reduce((s, c) => s + Math.max(0, c.add || 0), 0);
      out.className = "valuer__out";
      out.innerHTML = `
        <div class="valuer__col">
          <span class="ticket__k">We'd pay about</span>
          <strong class="valuer__num">${money(v.cash)}</strong>
        </div>
        <svg class="valuer__meter" viewBox="0 0 200 8" preserveAspectRatio="none" aria-hidden="true"><rect width="200" height="8" rx="4" fill="var(--line)"/><rect width="${Math.max(4, (v.cash / max) * 200)}" height="8" rx="4" fill="var(--accent)"/></svg>`;
    }
    // roll the big number smoothly from the last value to the new one
    const target = ti.mode === "swap" && v.want ? Math.abs(v.topUp) : v.cash;
    rollMoney($(".valuer__num", out), lastValuer, target);
    lastValuer = target;
  }
  let lastValuer = 0;

  /* smooth number roll, like iOS counters (skipped when motion is reduced) */
  function rollMoney(el, from, to, ms = 650) {
    if (!el) return;
    if (reduceMotion || from === to) { el.textContent = money(to); return; }
    const t0 = performance.now();
    const ease = t => 1 - Math.pow(1 - t, 4);
    const step = now => {
      const t = Math.min(1, (now - t0) / ms);
      el.textContent = money(Math.round(from + (to - from) * ease(t)));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* open the swap tool with a product already picked */
  function swapInto(id) {
    const wantSel = $("[data-ti-want]");
    if ([...wantSel.options].some(o => o.value === id)) { wantSel.value = id; ti.want = id; }
    setMode("swap");
    $("#swap").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  }

  /* ==========================================================================
     DESIGNS (themes)
     ========================================================================== */
  const THEMES = [["counter", "Counter"], ["midnight", "Midnight"], ["studio", "Studio"]];
  const THEME_KEY = "buddah.theme";
  const THEME_COLOR = { counter: "#15130f", midnight: "#121110", studio: "#f7f7f5" };

  function setTheme(name, announce) {
    if (!THEMES.some(t => t[0] === name)) name = "counter";
    document.documentElement.setAttribute("data-theme", name);
    $$("[data-theme-set]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.themeSet === name)));
    const meta = $('meta[name="theme-color"]'); if (meta) meta.content = THEME_COLOR[name];
    try { localStorage.setItem(THEME_KEY, name); } catch (e) { /* private mode */ }
    if (announce) toast(`Design: ${THEMES.find(t => t[0] === name)[1]}`);
  }

  // This design is black & white only; clear any colour theme a visitor picked before.
  function initThemes() {
    document.documentElement.setAttribute("data-theme", "counter");
    try { localStorage.removeItem(THEME_KEY); } catch (e) { /* ignore */ }
  }

  /* ==========================================================================
     REVEAL ON SCROLL
     ========================================================================== */
  /* Sections animate in EVERY time they come into view, scrolling down or up.
     When something leaves the screen it quietly resets, so it plays again next time. */
  let revealIO = null;
  function watchReveal(els) {
    if (!revealIO) return;
    els.forEach(el => { el.classList.add("reveal"); revealIO.observe(el); });
  }
  function initReveal() {
    if (reduceMotion || !("IntersectionObserver" in window)) return;
    revealIO = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) en.target.classList.add("is-in");
      else en.target.classList.remove("is-in"); // reset once fully off screen
    }), { rootMargin: "0px 0px -6% 0px", threshold: 0 });
    const els = $$(".sechead, .ticket, .valuer, .hours, .map, .faq__list, .how__steps li, .hero__stats div, .ticker, .bring__list li, .flow li, .faq details, .foot__cols > div, .foot__big, .visit__col");
    // little staggers inside groups so items arrive one after another
    els.forEach(el => {
      const group = el.parentElement ? Array.from(el.parentElement.children) : [];
      const i = group.indexOf(el);
      if (el.matches(".how__steps li, .hero__stats div, .bring__list li, .flow li, .faq details, .foot__cols > div")) el.style.transitionDelay = (i * 70) + "ms";
    });
    watchReveal(els);
    watchCards();
  }
  // product cards replay too, staggered across each row
  function watchCards() {
    if (!revealIO) return;
    const cards = $$("[data-grid] .card");
    const cols = Math.max(1, getComputedStyle($("[data-grid]")).gridTemplateColumns.split(" ").length);
    cards.forEach((c, i) => { c.style.animation = "none"; c.style.transitionDelay = ((i % cols) * 70) + "ms"; });
    watchReveal(cards);
  }

  /* ==========================================================================
     LIGHT / DARK: "auto" follows the device and switches live with it
     ========================================================================== */
  function initMode() {
    const MODE_KEY = "buddah.mode";
    const btn = $("[data-mode-btn]");
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const LABEL = { auto: "Automatic (follows your device)", light: "Light", dark: "Dark" };
    const ICON = { auto: "i-auto", light: "i-sun", dark: "i-moon" };
    let pref = "light"; // default: light, whatever the device says
    try { pref = localStorage.getItem(MODE_KEY) || "light"; } catch (e) { /* ignore */ }

    const metas = $$('meta[name="theme-color"]');
    const apply = (animate) => {
      const dark = pref === "dark" || (pref === "auto" && mq.matches);
      const go = () => {
        document.documentElement.dataset.mode = dark ? "dark" : "light";
        document.documentElement.dataset.modePref = pref;
        btn.innerHTML = `<svg class="ic"><use href="#${ICON[pref]}"/></svg>`;
        btn.setAttribute("aria-label", `Appearance: ${LABEL[pref]}`);
        btn.title = `Appearance: ${LABEL[pref]}`;
        // the browser bar colour: follow the device in auto, the choice otherwise
        metas.forEach(m => {
          if (!m.dataset.media) m.dataset.media = m.getAttribute("media") || "";
          if (pref === "auto") { m.setAttribute("media", m.dataset.media); m.content = m.dataset.media.includes("dark") ? "#0d0d0e" : "#ffffff"; }
          else { m.removeAttribute("media"); m.content = dark ? "#0d0d0e" : "#ffffff"; }
        });
      };
      if (animate && document.startViewTransition && !reduceMotion) document.startViewTransition(go); else go();
    };
    btn.addEventListener("click", () => {
      pref = pref === "light" ? "dark" : pref === "dark" ? "auto" : "light";
      try { localStorage.setItem(MODE_KEY, pref); } catch (e) { /* ignore */ }
      apply(true);
      toast(`Appearance: ${LABEL[pref]}`);
    });
    // device switched light/dark (e.g. sunset): follow it smoothly when on auto
    const onChange = () => { if (pref === "auto") apply(true); };
    if (mq.addEventListener) mq.addEventListener("change", onChange); else mq.addListener(onChange);
    apply(false);
  }

  /* ==========================================================================
     SMOOTH EXTRAS: counters, scroll drift, swipe-to-close sheets
     ========================================================================== */
  function initSmooth() {
    // hero stats count up the first time they come into view
    const stats = $$(".hero__stats dd");
    if ("IntersectionObserver" in window && !reduceMotion) {
      stats.forEach(el => { el.dataset.final = el.textContent; el.textContent = "00"; });
      const io = new IntersectionObserver(es => es.forEach(e => {
        // reset when it leaves, count up again every time it comes back
        if (!e.isIntersecting) { e.target.textContent = "00"; return; }
        const end = parseInt(e.target.dataset.final, 10) || 0, t0 = performance.now();
        const tick = now => {
          const t = Math.min(1, (now - t0) / 900), v = Math.round(end * (1 - Math.pow(1 - t, 3)));
          e.target.textContent = String(v).padStart(2, "0");
          if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }), { threshold: .4 });
      stats.forEach(el => io.observe(el));
    }

    // the hero devices glide back in each time the hero comes into view
    const heroStage = $(".hero__stage");
    if (heroStage && "IntersectionObserver" in window && !reduceMotion) {
      new IntersectionObserver(es => es.forEach(e => heroStage.classList.toggle("is-in", e.isIntersecting)), { threshold: .15 }).observe(heroStage);
    }

    // the hero devices drift up a touch as you scroll, for depth
    const scene = $(".hero__scene");
    if (scene && !reduceMotion) {
      let queued = false;
      window.addEventListener("scroll", () => {
        if (queued) return; queued = true;
        requestAnimationFrame(() => { queued = false; scene.style.translate = `0 ${Math.min(window.scrollY, 800) * -0.06}px`; });
      }, { passive: true });
    }

    // swipe down to close the product sheet, swipe right to close the bag (touch only)
    const drag = (el, axis, canStart, onClose) => {
      let start = null, last = 0, lastT = 0, v = 0;
      el.addEventListener("touchstart", e => {
        if (!canStart(e)) return;
        const t = e.touches[0];
        start = { x: t.clientX, y: t.clientY }; last = 0; lastT = performance.now(); v = 0;
      }, { passive: true });
      el.addEventListener("touchmove", e => {
        if (!start) return;
        const t = e.touches[0];
        const d = axis === "y" ? t.clientY - start.y : t.clientX - start.x;
        const cross = axis === "y" ? Math.abs(t.clientX - start.x) : Math.abs(t.clientY - start.y);
        if (d <= 0 || cross > Math.abs(d)) { if (last === 0) { start = null; } return; }
        const now = performance.now(); v = (d - last) / Math.max(1, now - lastT); last = d; lastT = now;
        el.classList.add("is-dragging");
        el.style.transform = axis === "y" ? `translateY(${d}px)` : `translateX(${d}px)`;
      }, { passive: true });
      el.addEventListener("touchend", () => {
        if (!start) return;
        start = null;
        el.classList.remove("is-dragging");
        const size = axis === "y" ? el.offsetHeight : el.offsetWidth;
        if (last > size * 0.28 || v > 0.6) {
          // let the closing animation carry on from where the finger let go
          if (axis === "x") el.style.transform = "";
          onClose();
        } else {
          el.style.transform = ""; // spring back
        }
      });
    };
    const pd = $("[data-pd]");
    if (pd) {
      const grab = document.createElement("span");
      grab.className = "pd__grab"; grab.setAttribute("aria-hidden", "true");
      pd.prepend(grab);
      drag(pd, "y", e => window.innerWidth <= 640 && pd.scrollTop <= 0 && !e.target.closest("button, input, select, .chips, .swatches"), () => closePd());
    }
    // FAQ answers open and close with a smooth height animation
    $$(".faq details").forEach(d => {
      const summary = $("summary", d);
      let anim = null;
      summary.addEventListener("click", e => {
        if (reduceMotion || !d.animate) return; // let the browser toggle normally
        e.preventDefault();
        if (anim) anim.cancel();
        const start = d.offsetHeight;
        const closing = d.open;
        if (!closing) d.open = true;
        const end = closing ? summary.offsetHeight : d.scrollHeight;
        d.style.overflow = "hidden";
        anim = d.animate({ height: [start + "px", end + "px"] }, { duration: closing ? 380 : 480, easing: "cubic-bezier(.32,.72,0,1)" });
        if (!closing) { const p = $("p", d); if (p) p.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: 480, easing: "cubic-bezier(.22,1,.36,1)" }); }
        anim.onfinish = () => { if (closing) d.open = false; d.style.overflow = ""; anim = null; };
      });
    });

    const cartEl = $("[data-cart]");
    if (cartEl) drag(cartEl, "x", e => !e.target.closest("button, input, textarea, select, label, .qty"), () => closeCart());
  }

  /* floating Call / WhatsApp: appear once you scroll past the top of the page */
  function initFab() {
    const fab = $("[data-fab]"); if (!fab) return;
    const check = () => fab.classList.toggle("is-shown", window.scrollY > 240);
    check(); window.addEventListener("scroll", check, { passive: true });
  }

  /* ---------- go ---------- */
  initMode();
  initThemes();
  fillDetails();
  renderStatus();
  renderHours();
  renderHero();
  initHeader();
  initShop();
  initCart();
  initRepairs();
  initTradein();
  initReveal();
  initSmooth();
  initFab();

  // a shared product link (…/?p=ip13) opens that product straight away
  // the Bag button on the About / Policies pages links here with ?bag=1
  if (new URLSearchParams(location.search).get("bag") === "1") setTimeout(openCart, 300);
  // "Swap your old device for this" on a product page links here with ?swap=ID
  const swapFor = new URLSearchParams(location.search).get("swap");
  if (swapFor && byId[swapFor]) setTimeout(() => swapInto(swapFor), 300);
  const deep = new URLSearchParams(location.search).get("p");
  if (deep && byId[deep]) {
    const shop = $("#shop"); if (shop) shop.scrollIntoView({ behavior: "auto" });
    setTimeout(() => openProduct(deep), 250);
  }
})();
