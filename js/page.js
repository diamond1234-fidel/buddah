/* ==========================================================================
   Buddha the Plug: shared header, footer and floating buttons for the
   extra pages (About, Policies, 404). Reads names and numbers from data.js
   so every page always matches the shop.
   ========================================================================== */
(function () {
  "use strict";
  const D = window.BUDDAH, S = D.shop;
  const typed = S.address.filter(l => l && !/^(shop address line \d|area|city, state)$/i.test(l.trim())); // an address typed in the admin wins
  const ADDRESS = typed.length ? typed : ["Shop UPH 59, Emporium 6, Everyday Supermarket", "Rumuokwuta Rd, Uniport", "Port Harcourt 500101, Rivers"];
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const wa = t => `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(t || "Hi Buddha the Plug, ")}`;
  const fmt = new Intl.NumberFormat(S.currency.locale, { style: "currency", currency: S.currency.code, maximumFractionDigits: 0 });
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const HOME = "/"; // the shop's home page

  const ICONS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></symbol>
    <symbol id="i-chat" viewBox="0 0 24 24"><path d="M4 19.5 5.3 15A8 8 0 1 1 9 18.7L4 19.5Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M9 10.5h6M9 13.5h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></symbol>
    <symbol id="i-phone" viewBox="0 0 24 24"><path d="M6.5 3.5h3l1.5 4-2 1.3a11 11 0 0 0 6.2 6.2l1.3-2 4 1.5v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></symbol>
    <symbol id="i-menu" viewBox="0 0 24 24"><path d="M4 9h16M4 15h16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></symbol>
    <symbol id="i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></symbol>
    <symbol id="i-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></symbol>
    <symbol id="i-moon" viewBox="0 0 24 24"><path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></symbol>
    <symbol id="i-auto" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor"/></symbol>
  </defs></svg>`;

  let bagCount = 0;
  try { bagCount = (JSON.parse(localStorage.getItem("buddah.cart.v1")) || []).reduce((s, l) => s + (l.qty || 0), 0); } catch (e) { /* ignore */ }

  const here = location.pathname.replace(/\.html$/, "").split("/").pop();
  const cur = name => here === name ? ` class="is-current" aria-current="page"` : "";

  const header = `
    <div class="strip" role="note"><div class="wrap strip__inner">
      <span class="strip__mid">Buy · Sell · Swap</span>
      <a class="strip__call" href="tel:${esc(S.phoneLink)}"><span>${esc(S.phoneDisplay)}</span></a>
    </div></div>
    <header class="head is-scrolled" data-head>
      <div class="wrap head__inner">
        <a class="brand" href="${HOME}" aria-label="Buddha the Plug home">
          <img class="brand__mark logo-img" src="/assets/logo-mark.png" alt="" width="698" height="832">
          <span class="brand__word">Buddha the Plug</span>
        </a>
        <nav class="nav" id="nav" aria-label="Main">
          <a href="${HOME}#shop">Shop</a>
          <a href="/catalog"${cur("catalog")}>Catalogue</a>
          <a href="/guides"${cur("guides") || (location.pathname.startsWith("/guides") || location.pathname.startsWith("/compare") ? ' class="is-current"' : "")}>Guides</a>
          <a href="/sell-or-swap"${cur("sell-or-swap")}>Sell &amp; Swap</a>
          <a href="/about"${cur("about")}>About</a>
        </nav>
        <div class="head__actions">
          <button class="iconbtn modebtn" type="button" data-mode-btn aria-label="Appearance"><svg class="ic"><use href="#i-sun"/></svg></button>
          <a class="cartbtn" href="/?bag=1" aria-label="Open bag, ${bagCount} items"><span class="cartbtn__icon"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M9 8V6a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.5"/></svg><span class="cartbtn__count">${bagCount}</span></span><span class="cartbtn__label">Bag</span></a>
          <button class="iconbtn menubtn" type="button" data-menu aria-expanded="false" aria-controls="nav" aria-label="Menu"><svg class="ic"><use href="#i-menu"/></svg></button>
        </div>
      </div>
    </header>`;

  const footer = `
    <footer class="foot"><div class="wrap">
      <div class="foot__cols">
        <div class="foot__brand"><img class="foot__logo logo-img" src="/assets/logo.png" alt="Buddha the Plug logo" width="715" height="1184"></div>
        <div><p class="foot__k">Shop</p><a href="/iphones">iPhones</a><a href="/samsung-phones">Samsung</a><a href="/macbooks">MacBooks</a><a href="/laptops">Laptops</a><a href="/phone-accessories">Accessories</a><a href="/catalog">Full catalogue</a></div>
        <div><p class="foot__k">Help</p><a href="/about">About us</a><a href="/guides">Phone & MacBook guides</a><a href="/compare">Compare devices</a><a href="/sell-or-swap">Sell or swap</a><a href="/policies#delivery">Delivery</a><a href="/policies#returns">Returns</a><a href="/policies#warranty">Warranty</a><a href="/policies#privacy">Privacy</a></div>
        <div><p class="foot__k">Visit</p><p>${ADDRESS.map(esc).join("<br>")}</p></div>
        <div><p class="foot__k">Talk to us</p><a href="${wa()}" target="_blank" rel="noopener">WhatsApp</a><a href="tel:${esc(S.phoneLink)}">${esc(S.phoneDisplay)}</a></div>
      </div>
      <div class="foot__big" aria-hidden="true">Buddha the Plug</div>
      <div class="foot__row">
        <p>© ${new Date().getFullYear()} Buddha the Plug</p>
        <p class="foot__small">Brand and model names belong to their owners and are used only to describe products we sell.</p>
        <a href="#top" class="foot__top">Back to top ↑</a>
      </div>
    </div></footer>
    <div class="fab is-shown" data-fab aria-label="Contact us">
      <a class="fab__btn fab__btn--call" href="tel:${esc(S.phoneLink)}" aria-label="Call us"><svg class="ic"><use href="#i-phone"/></svg><span class="fab__tip">Call us</span></a>
      <a class="fab__btn fab__btn--wa" href="${wa()}" target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp"><svg class="ic"><use href="#i-chat"/></svg><span class="fab__tip">WhatsApp</span></a>
    </div>`;

  document.body.insertAdjacentHTML("afterbegin", ICONS + header);
  document.body.insertAdjacentHTML("beforeend", footer);

  /* fill shop facts used inside page text */
  $$("[data-s-warranty]").forEach(el => el.textContent = S.warrantyMonths);
  $$("[data-s-wa]").forEach(el => { el.href = wa(el.dataset.sWa); el.target = "_blank"; el.rel = "noopener"; });
  $$("[data-s-tel]").forEach(el => el.href = "tel:" + S.phoneLink);
  $$("[data-s-phone]").forEach(el => el.textContent = S.phoneDisplay);
  $$("[data-s-address]").forEach(el => el.innerHTML = ADDRESS.map(esc).join(", "));
  $$("[data-s-delivery]").forEach(el => el.innerHTML = S.delivery.map(d =>
    `<tr><td>${esc(d.label)}</td><td>${esc(d.note)}</td><td>${d.price ? fmt.format(d.price) : "Free"}</td></tr>`).join(""));
  if (!S.warrantyMonths) $$("[data-if-warranty]").forEach(el => el.hidden = true);

  /* mobile menu */
  const btn = $("[data-menu]"), nav = $("#nav");
  btn.addEventListener("click", () => {
    const open = !nav.classList.contains("is-open");
    nav.classList.toggle("is-open", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.innerHTML = `<svg class="ic"><use href="#i-${open ? "x" : "menu"}"/></svg>`;
  });

  /* light / dark: same setting and behaviour as the shop */
  const KEY = "buddah.mode", mq = matchMedia("(prefers-color-scheme: dark)");
  const LABEL = { auto: "Automatic", light: "Light", dark: "Dark" }, ICON = { auto: "i-auto", light: "i-sun", dark: "i-moon" };
  let pref = "light"; try { pref = localStorage.getItem(KEY) || "light"; } catch (e) { /* ignore */ }
  const mbtn = $("[data-mode-btn]");
  const apply = animate => {
    const go = () => {
      const dark = pref === "dark" || (pref === "auto" && mq.matches);
      document.documentElement.dataset.mode = dark ? "dark" : "light";
      mbtn.innerHTML = `<svg class="ic"><use href="#${ICON[pref]}"/></svg>`;
      mbtn.setAttribute("aria-label", `Appearance: ${LABEL[pref]}`);
    };
    if (animate && document.startViewTransition && !reduceMotion) document.startViewTransition(go); else go();
  };
  mbtn.addEventListener("click", () => { pref = pref === "light" ? "dark" : pref === "dark" ? "auto" : "light"; try { localStorage.setItem(KEY, pref); } catch (e) { /* ignore */ } apply(true); });
  mq.addEventListener && mq.addEventListener("change", () => { if (pref === "auto") apply(true); });
  apply(false);

  /* sections ease in every time they scroll into view */
  if (!reduceMotion && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("is-in", e.isIntersecting)), { rootMargin: "0px 0px -6% 0px" });
    $$(".doc > *, .foot__cols > div, .foot__big").forEach(el => { el.classList.add("reveal"); io.observe(el); });
  }
})();
