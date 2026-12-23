/* ==========================================================================
   Buddha the Plug: product page behaviour.
   The page itself is written by admin/build.js (so Google can read it);
   this only adds the clicks: colour, storage, quantity, bag, WhatsApp, share.
   ========================================================================== */
(function () {
  "use strict";
  const D = window.BUDDAH, S = D.shop, Art = window.BuddahArt, V = window.BuddahView;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = V.esc, money = V.moneyFmt(S);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const id = document.body.dataset.productId;
  const p = D.products.find(x => x.id === id);
  const main = $("[data-pp-main]");
  if (!p || !main) return;

  const pre = p.condition === "pre-owned", out = p.stock <= 0;
  const st = { colour: 0, option: 0, qty: 1, photo: 0 };
  const unit = () => p.price + (p.options ? p.options[st.option].add : 0);
  const pageUrl = location.origin + location.pathname;

  /* toast */
  const toastEl = $("[data-toast]"); let tt;
  function toast(msg, link) {
    toastEl.innerHTML = `<span>${esc(msg)}</span>${link ? `<a class="toast__link" href="${link.href}">${esc(link.label)}</a>` : ""}`;
    toastEl.classList.add("is-on"); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove("is-on"), 4500);
  }

  function choice() {
    return [p.colours.length > 1 ? p.colours[st.colour][0] : null, p.options ? p.options[st.option].label : null].filter(Boolean).join(", ");
  }
  function update() {
    const n = $("[data-cname]"); if (n) n.textContent = p.colours[st.colour][0];
    $("[data-price]").textContent = money(unit());
    $("[data-qty]").textContent = st.qty;
    if (!out) $("[data-add] span").textContent = `Add to bag · ${money(unit() * st.qty)}`;
    const c = choice();
    $("[data-wa-now]").href = `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(out
      ? `Hi ${S.businessName || "Buddha the Plug"}, when will the ${p.name} be back in stock?\n${pageUrl}`
      : [`Hi ${S.businessName || "Buddha the Plug"}, I'd like to order:`, ``, `${st.qty} × ${p.name}${c ? ` (${c})` : ""}${pre ? " [pre-owned]" : ""}`,
         `Price: ${money(unit() * st.qty)}`, ``, `Is it available?`, pageUrl].join("\n"))}`;
  }
  function renderGallery() {
    const g = $("[data-gallery]");
    if (V.hasPhotos(p)) {
      const i = Math.min(st.photo, p.photos.length - 1);
      const img = $("[data-stage] img", g);
      img.src = V.abs(p.photos[i]); img.alt = `${p.name}, photo ${i + 1} of ${p.photos.length}`;
      $$("[data-ph]", g).forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.ph === i)));
      const s = $("[data-stage]", g); s.style.animation = "none"; void s.offsetWidth; s.style.animation = "";
    } else {
      g.innerHTML = V.stage(p, Art, st.colour);
    }
  }

  main.addEventListener("click", e => {
    const sw = e.target.closest("[data-sw]");
    if (sw) { st.colour = +sw.dataset.sw; $$("[data-sw]").forEach(b => b.setAttribute("aria-pressed", String(b === sw))); if (!V.hasPhotos(p)) renderGallery(); return update(); }
    const op = e.target.closest("[data-opt]");
    if (op) { st.option = +op.dataset.opt; $$("[data-opt]").forEach(b => b.setAttribute("aria-pressed", String(b === op))); return update(); }
    const ph = e.target.closest("[data-ph]");
    if (ph) { st.photo = +ph.dataset.ph; return renderGallery(); }
    const q = e.target.closest("[data-q]");
    if (q) { st.qty = Math.min(Math.max(1, p.stock), Math.max(1, st.qty + +q.dataset.q)); return update(); }
    if (e.target.closest("[data-add]")) return addToBag();
    if (e.target.closest("[data-share]")) return share();
  });

  /* the same bag the shop uses */
  function addToBag() {
    const KEY = "buddah.cart.v1";
    let cart = []; try { cart = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { /* ignore */ }
    const colour = p.colours[st.colour][0], option = p.options ? p.options[st.option].label : null;
    const key = [p.id, colour, option || ""].join("|");
    const room = p.stock - cart.filter(l => l.id === p.id).reduce((s, l) => s + l.qty, 0);
    if (room <= 0) return toast(`You've got all ${p.stock} we have in your bag`, { href: "/?bag=1", label: "View bag" });
    const n = Math.min(st.qty, room);
    const line = cart.find(l => l.key === key);
    if (line) line.qty += n; else cart.push({ key, id: p.id, colour, option, qty: n });
    try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) { /* ignore */ }
    $$(".cartbtn__count").forEach(el => el.textContent = cart.reduce((s, l) => s + l.qty, 0));
    const cb = $(".cartbtn"); if (cb) { cb.classList.remove("is-bump"); void cb.offsetWidth; cb.classList.add("is-bump"); }
    if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(8);
    toast(n < st.qty ? `Only ${p.stock} in stock: added ${n}` : `Added ${p.name} to your bag`, { href: "/?bag=1", label: "View bag" });
  }

  async function share() {
    const text = `${p.name}${pre ? " (pre-owned)" : ""}, ${money(p.price)} at ${S.businessName || "Buddha the Plug"}`;
    try { if (navigator.share) { await navigator.share({ title: p.name, text, url: pageUrl }); return; } }
    catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(pageUrl); toast("Link copied. Paste it in WhatsApp or Instagram."); }
    catch (e) { window.prompt("Copy this link:", pageUrl); }
  }

  update();

  if (!reduceMotion && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("is-in", e.isIntersecting)), { rootMargin: "0px 0px -6% 0px" });
    $$(".pp__block, .pp__trust > div, .pp__related .card, .pp__relhead").forEach(el => { el.classList.add("reveal"); io.observe(el); });
  }
})();
