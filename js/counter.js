/* ==========================================================================
   BUDDAH: app
   Shop, basket, repair quotes, trade-in valuer. Orders go out as a
   pre-filled WhatsApp message (or email): no payment taken on the site.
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
  function fillDetails() {
    $$("[data-phone-display]").forEach(el => el.textContent = S.phoneDisplay);
    $$("[data-tel]").forEach(el => el.href = "tel:" + S.phoneLink);
    $$("[data-wa]").forEach(el => el.href = waLink("Hi Buddah, "));
    $$("[data-maps]").forEach(el => el.href = S.mapsLink);
    $$("[data-warranty]").forEach(el => el.textContent = S.warrantyMonths);
    if (!S.warrantyMonths) $$("[data-warranty-faq]").forEach(el => el.hidden = true);
    $("[data-year]").textContent = new Date().getFullYear();
    $("[data-address]").innerHTML = S.address.map(esc).join("<br>");

    const social = [];
    if (S.instagram) social.push(`<li><a href="https://instagram.com/${encodeURIComponent(S.instagram)}" target="_blank" rel="noopener"><svg class="ic"><use href="#i-insta"/></svg>@${esc(S.instagram)}</a></li>`);
    if (S.tiktok) social.push(`<li><a href="https://www.tiktok.com/@${encodeURIComponent(S.tiktok)}" target="_blank" rel="noopener"><svg class="ic"><use href="#i-note"/></svg>@${esc(S.tiktok)}</a></li>`);
    social.push(`<li><a href="mailto:${esc(S.email)}"><svg class="ic"><use href="#i-mail"/></svg>${esc(S.email)}</a></li>`);
    $("[data-social]").innerHTML = social.join("");

    const pre = D.products.filter(p => p.category === "phones" && p.condition === "pre-owned").map(p => p.price);
    if (pre.length) $("[data-hero-price]").textContent = "from " + money(Math.min(...pre));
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
    const back = byId.ip14pro || D.products[0];
    const lap = D.products.find(p => p.art === "laptop" && p.os === "mac") || D.products.find(p => p.art === "laptop");
    const cable = D.products.find(p => p.art === "cable");
    stage.innerHTML = `
      <svg class="hero__diag" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 100 L100 0" stroke="rgba(255,255,255,.12)" stroke-width=".3"/><circle cx="50" cy="50" r="30" fill="none" stroke="rgba(255,255,255,.1)" stroke-width=".3"/></svg>
      <div class="hero__item hero__item--a">${Art.render(back, back.colours[0][1])}</div>
      <div class="hero__item hero__item--b">${Art.render({ name: "Phone" }, "#d9d4ca", "phoneFront")}</div>
      ${lap ? `<div class="hero__item hero__item--c">${Art.render(lap, "#d9d4ca")}</div>` : ""}
      ${cable ? `<div class="hero__item hero__item--d">${Art.render(cable, "#b65a34")}</div>` : ""}`;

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
      const depth = [10, 18, 26, 14];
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
  const CATS = [
    ["all", "Everything"], ["phones", "Phones"], ["laptops", "Laptops & MacBooks"], ["cases", "Cases & sleeves"], ["charging", "Chargers & power"],
    ["audio", "Audio"], ["protection", "Screen protection"], ["wearables", "Wearables"]
  ];
  const view = { cat: "all", cond: "all", q: "", sort: "featured" };

  function renderTabs() {
    const wrap = $("[data-tabs]");
    wrap.innerHTML = CATS
      .filter(([id]) => id === "all" || D.products.some(p => p.category === id))
      .map(([id, label]) => {
        const n = id === "all" ? D.products.length : D.products.filter(p => p.category === id).length;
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
      (view.cat === "all" || p.category === view.cat) &&
      (view.cond === "all" || p.condition === view.cond) &&
      (!q || [p.name, p.brand, p.category, p.blurb, p.specs || "", p.os === "mac" ? "macbook mac apple" : p.os ? "windows pc laptop" : "", ...(p.colours || []).map(c => c[0]), ...(p.options || []).map(o => o.label)]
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
      : pre ? `Grade ${p.grade} · battery ${p.battery}%`
      : p.options ? p.options.map(o => o.label).slice(0, 3).join(" · ") : `${p.colours.length} colour${p.colours.length > 1 ? "s" : ""}`;
    return `<li class="card" style="--i:${i}">
      <button class="card__open" type="button" data-open="${p.id}" aria-label="${esc(p.name)}: see details">
        <div class="card__art">
          ${Art.render(p)}
          <span class="card__cond ${pre ? "card__cond--pre" : ""}">${pre ? "Pre-owned" : "New"}</span>
          ${out ? `<span class="sticker sticker--out">Sold out</span>` : p.tag ? `<span class="sticker">${esc(p.tag)}</span>` : ""}
        </div>
      </button>
      <div class="card__body">
        <span class="card__brand">${esc(p.brand)}</span>
        <h3 class="card__name">${esc(p.name)}</h3>
        <span class="card__meta">${esc(meta)}</span>
        ${p.colours.length > 1 ? `<div class="dots" aria-hidden="true">${p.colours.slice(0, 5).map(c => `<span style="background:${c[1]}"></span>`).join("")}</div>` : ""}
        <div class="card__foot">
          <div class="price">${fromPrice ? "<small>from</small>" : ""}${money(p.price)}
            ${!out && p.stock <= 2 ? `<div class="low">Last ${p.stock === 1 ? "one" : "two"}</div>` : ""}
          </div>
          <button class="quickadd" type="button" data-quick="${p.id}" ${out ? "disabled" : ""} aria-label="${out ? "Sold out" : "Add " + esc(p.name) + " to basket"}">
            <svg class="ic"><use href="#i-plus"/></svg>
          </button>
        </div>
      </div>
    </li>`;
  }

  function renderGrid() {
    const list = filtered();
    $("[data-grid]").innerHTML = list.map(cardHTML).join("");
    $("[data-empty]").hidden = list.length > 0;
    const cat = CATS.find(c => c[0] === view.cat)[1].toLowerCase();
    $("[data-results]").textContent = `${list.length} item${list.length === 1 ? "" : "s"}${view.cat !== "all" ? " in " + cat : ""}${view.q ? ` matching “${view.q}”` : ""}`;
    const ask = $("[data-wa-ask]");
    ask.href = waLink(`Hi Buddah, do you have ${view.q ? "“" + view.q + "”" : "something I couldn't find on the site"}?`);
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
  const pdState = { p: null, colour: 0, option: 0, qty: 1, opener: null };

  function openProduct(id, opener) {
    const p = byId[id]; if (!p) return;
    Object.assign(pdState, { p, colour: 0, option: 0, qty: 1, opener: opener || document.activeElement });

    $("[data-pd-brand]", pd).textContent = `${p.brand} · ${p.category}`;
    $("[data-pd-name]", pd).textContent = p.name;
    $("[data-pd-blurb]", pd).textContent = p.blurb;

    const badges = [p.condition === "pre-owned" ? `<span class="badge badge--ink">Pre-owned · grade ${esc(p.grade)}</span>` : `<span class="badge">New, sealed</span>`];
    if (p.battery) badges.push(`<span class="badge badge--ok">Battery ${p.battery}%</span>`);
    if (p.category === "phones") badges.push(`<span class="badge">Unlocked</span>`);
    if (p.os) badges.push(`<span class="badge">${p.os === "mac" ? "macOS" : "Windows 11"}</span>`);
    if (p.condition === "pre-owned" && S.warrantyMonths) badges.push(`<span class="badge">${S.warrantyMonths}-month warranty</span>`);
    $("[data-pd-badges]", pd).innerHTML = badges.join("");
    $("[data-pd-swap]", pd).hidden = !((p.category === "phones" || p.category === "laptops") && p.stock > 0);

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
    art.innerHTML = Art.render(p, c[1]);
    if (!fresh) { art.classList.remove("is-swap"); void art.offsetWidth; art.classList.add("is-swap"); }
    $("[data-pd-colour-name]", pd).textContent = c[0];
    const unit = p.price + (p.options ? p.options[option].add : 0);
    $("[data-pd-price]", pd).textContent = money(unit * qty);
    $("[data-pd-qty-val]", pd).textContent = qty;

    const add = $("[data-pd-add]", pd);
    const out = p.stock <= 0;
    add.disabled = out;
    add.textContent = out ? "Sold out, ask about restock" : `Add to basket · ${money(unit * qty)}`;
    $("[data-pd-stock]", pd).innerHTML = out
      ? `<a href="${waLink(`Hi Buddah, when will the ${p.name} be back in stock?`)}" target="_blank" rel="noopener">Message us and we'll tell you when it's back</a>`
      : p.stock <= 2 ? `<b class="low">Only ${p.stock} left</b> · we'll hold it once you send the order`
      : `In stock`;
  }

  pd.addEventListener("click", e => {
    if (e.target === pd) { pd.close(); return; } // backdrop click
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
    pd.close();
    openCart();
  });
  $("[data-pd-swap]", pd).addEventListener("click", () => {
    const id = pdState.p.id;
    pdState.opener = null;
    pd.close();
    swapInto(id);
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
    if (room <= 0) { toast(`You've got all ${p.stock} we have in your basket`); return null; }
    const n = Math.min(qty, room);
    if (n < qty) toast(`Only ${p.stock} in stock: added ${n}`);
    if (line) line.qty += n; else { line = { key, id: p.id, colour, option, qty: n }; cart.push(line); }
    save(); renderCart();
    const btn = $(".cartbtn"); btn.classList.remove("is-bump"); void btn.offsetWidth; btn.classList.add("is-bump");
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
    $(".cartbtn").setAttribute("aria-label", `Open basket, ${count} item${count === 1 ? "" : "s"}`);

    $("[data-cart-list]").innerHTML = cart.map(l => {
      const p = byId[l.id];
      const col = p.colours.find(c => c[0] === l.colour) || p.colours[0];
      const opts = [p.colours.length > 1 ? l.colour : null, l.option].filter(Boolean).join(" · ");
      return `<li class="line">
        <div class="line__art">${Art.render(p, col[1])}</div>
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
      const r = e.target.closest("[data-rm]"); if (r) return removeLine(r.dataset.rm);
    });

    form.addEventListener("change", e => {
      if (e.target.name === "delivery") { prefs.delivery = e.target.value; store.set(PREF_KEY, prefs); renderCart(); }
    });
    form.addEventListener("input", e => {
      e.target.closest(".field")?.classList.remove("is-bad");
      if (e.target.name === "name") { prefs.name = e.target.value; store.set(PREF_KEY, prefs); }
    });
    form.addEventListener("submit", e => e.preventDefault());

    $$("[data-send]").forEach(b => b.addEventListener("click", () => sendOrder(b.dataset.send)));
  }

  function orderRef() {
    const n = new Date();
    const pad = x => String(x).padStart(2, "0");
    return `BD-${pad(n.getDate())}${pad(n.getMonth() + 1)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  }

  function sendOrder(via) {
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
      `Hi Buddah! I'd like to order:`,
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

    if (via === "mail") {
      window.location.href = `mailto:${S.email}?subject=${encodeURIComponent("Order " + ref)}&body=${encodeURIComponent(msg)}`;
      toast("Your email app should open with the order filled in.");
    } else {
      openExternal(waLink(msg));
      toast("WhatsApp opened. Press send and we'll confirm.", {
        label: "Clear basket", fn: () => { cart = []; save(); renderCart(); }
      });
    }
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

    $("[data-repair]").addEventListener("submit", e => {
      e.preventDefault();
      const issue = R.issues.find(i => i.id === rep.issue);
      const name = $("[data-rep-name]").value.trim();
      const detail = $("[data-rep-detail]").value.trim();
      const msg = [
        `Hi Buddah, can I get a price for a repair?`,
        ``,
        `Device: ${rep.model} (${rep.device})`,
        `Problem: ${issue.label}`,
        detail ? `Details: ${detail}` : null,
        name ? `Name: ${name}` : null,
        ``,
        `When can I drop it off?`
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
    $("[data-ti-box]").addEventListener("change", value);
    $("[data-ti-batt]").addEventListener("change", value);

    $("[data-tradein]").addEventListener("submit", e => {
      e.preventDefault();
      const v = tiValue();
      const lines = [
        ti.mode === "swap" ? `Hi Buddah, I'd like to swap my device.` : `Hi Buddah, I'd like to sell my device.`,
        ``,
        `My device: ${v.model.name} (${v.storage.label} storage)`,
        `Condition: ${v.cond.label}`,
        `Box & charger: ${$("[data-ti-box]").checked ? "yes" : "no"}`,
        `Battery under 80%: ${$("[data-ti-batt]").checked ? "yes" : "no"}`,
        ``
      ];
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
    $("[data-ti-want-field]").hidden = mode !== "swap";
    $("[data-ti-submit]").textContent = mode === "swap" ? "Ask about this swap" : "Send this to Buddah";
    value();
  }

  function tiValue() {
    const T = D.tradein;
    const model = T.models[ti.model], storage = T.storage[ti.storage];
    const cond = T.conditions[+$("[data-ti-cond]").value];
    let cash = (model.value + storage.add) * cond.mult;
    if ($("[data-ti-box]").checked) cash += T.extras.box;
    if ($("[data-ti-batt]").checked) cash += T.extras.lowBattery;
    cash = round5(cash);
    const swapVal = round5(cash * (1 + (T.swapBonus || 0)));
    const want = byId[ti.want] || null;
    return { model, storage, cond, cash, swapVal, want, topUp: want ? want.price - swapVal : 0 };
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
          <div class="swapcalc__art">${Art.render(v.want)}</div>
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
      const max = Math.max(...T.models.map(m => m.value)) + Math.max(...T.storage.map(s => s.add)) + T.extras.box;
      out.className = "valuer__out";
      out.innerHTML = `
        <div class="valuer__col">
          <span class="ticket__k">We'd pay about</span>
          <strong class="valuer__num">${money(v.cash)}</strong>
        </div>
        <svg class="valuer__meter" viewBox="0 0 200 8" preserveAspectRatio="none" aria-hidden="true"><rect width="200" height="8" rx="4" fill="var(--line)"/><rect width="${Math.max(4, (v.cash / max) * 200)}" height="8" rx="4" fill="var(--accent)"/></svg>`;
    }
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

  function initThemes() {
    let saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) { /* ignore */ }
    setTheme(saved || D.defaultTheme || "counter");
    $$("[data-theme-set]").forEach(b => b.addEventListener("click", () => setTheme(b.dataset.themeSet, true)));
    $("[data-theme-cycle]").addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme");
      const i = THEMES.findIndex(t => t[0] === cur);
      setTheme(THEMES[(i + 1) % THEMES.length][0], true);
    });
  }

  /* ==========================================================================
     REVEAL ON SCROLL
     ========================================================================== */
  function initReveal() {
    if (reduceMotion || !("IntersectionObserver" in window)) return;
    const els = $$(".sechead, .ticket, .valuer, .hours, .map, .faq__list, .how__steps li, .how__title");
    els.forEach((el, i) => { el.classList.add("reveal"); el.style.transitionDelay = (el.matches(".how__steps li") ? (i % 3) * 90 : 0) + "ms"; });
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach(el => io.observe(el));
  }

  /* ---------- go ---------- */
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
})();
