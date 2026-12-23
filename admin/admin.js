/* ==========================================================================
   Buddha the Plug: admin
   admin/login.js logs the person in, loads the shop from Supabase and starts
   this. Everything is edited in memory, then saved back to Supabase in one go.
   ========================================================================== */
window.startBuddahAdmin = function (backend) {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const Art = window.BuddahArt;

  const data = backend.data; // { shop, products, tradein, repairs }
  let revision = backend.revision; // which saved version we started from
  const fmt = new Intl.NumberFormat(data.shop.currency.locale, { style: "currency", currency: data.shop.currency.code, maximumFractionDigits: 0 });
  const money = n => fmt.format(n || 0);
  const pic = p => /^https?:/.test(p) ? p : "/" + p; // Supabase photos have a full address

  const K = window.BuddahDevices, CATS = K.KINDS; // iPhones, Samsung, MacBooks... (js/devices.js)
  const GDEV = (window.BUDDAH_GUIDES && window.BUDDAH_GUIDES.d) || []; // every device in the guides
  const match = K.matcher(GDEV.map(d => ({ id: d.id, family: d.b, names: [d.n, d.f, d.a], dev: d })));
  const kindOf = p => K.kindOf(K.tidy(p, match));
  const ARTS = ["phone", "laptop", "case", "sleeve", "charger", "cable", "buds", "headphones", "powerbank", "glass", "watch", "carmount"];
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  let dirty = false;

  /* ---------- small UI helpers ---------- */
  let tt;
  function toast(msg, bad, onUndo) {
    const t = $("[data-toast]");
    t.innerHTML = `<span>${esc(msg)}</span>${onUndo ? `<button type="button" class="toast__undo">Undo</button>` : ""}`;
    if (onUndo) $(".toast__undo", t).onclick = () => { t.classList.remove("is-on"); onUndo(); };
    t.classList.toggle("is-bad", !!bad); t.classList.add("is-on");
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove("is-on"), onUndo ? 7000 : 3800);
  }
  /* ---------- commas in prices: 1,500,000 ----------
     data-money on an input adds them while typing ("signed" allows minus, "dec" minus and decimals) */
  function commas(v, how) {
    v = String(v == null ? "" : v).trim();
    const neg = (how === "signed" || how === "dec") && /^[-−]/.test(v) ? "-" : "";
    const dot = how === "dec" ? (/\.\d*/.exec(v.replace(/,/g, "")) || [""])[0] : "";
    const n = (how === "dec" ? v.replace(/\..*$/, "") : v.replace(/\.\d{1,2}$/, "")).replace(/\D/g, "").replace(/^0+(?=\d)/, "");
    return neg + n.replace(/\B(?=(\d{3})+$)/g, ",") + dot;
  }
  const plain = v => Number(String(v == null ? "" : v).replace(/,/g, "")) || 0;
  document.addEventListener("input", e => {
    const i = e.target; if (!i.matches || !i.matches("[data-money]")) return;
    const right = i.value.slice(i.selectionEnd == null ? i.value.length : i.selectionEnd).replace(/,/g, "").length; // keep the cursor where it was
    const now = commas(i.value, i.dataset.money);
    if (now === i.value) return;
    i.value = now;
    let at = now.length, left = right;
    while (at > 0 && left > 0) { at--; if (now[at] !== ",") left--; }
    if (document.activeElement === i) i.setSelectionRange(at, at);
  }, true); // before the other listeners, so they read the tidied value

  function setDirty(v) {
    dirty = v;
    $("[data-save]").disabled = !v;
    const st = $("[data-status]");
    if (v) { st.className = "status is-dirty"; st.textContent = conflict ? "Not saved" : auto() ? "Saving soon…" : "Unsaved changes"; }
    else { st.className = "status is-ok"; st.textContent = "Saved"; }
    if (v && ready) { if (!restoring) remember(); saveSoon(3000); }
  }
  function saveSoon(ms) {
    clearTimeout(autoT);
    if (!auto() || conflict) return;
    const gap = unfinished();
    if (gap) { $("[data-status]").textContent = "Waiting: " + gap; return; } // the next change checks again
    autoT = setTimeout(() => { if (dirty) save(true); }, ms);
  }
  // saves go straight to the live shop, so half-typed things wait until they're finished
  function unfinished() {
    const S = data.shop, T = data.tradein, R = data.repairs, blank = (l, k) => l.some(x => !String(x[k] || "").trim());
    if (!/^\d{10,15}$/.test(S.whatsapp || "")) return "WhatsApp number isn't complete";
    if (!/^\+?[\d\s()-]{7,20}$/.test(S.phoneLink || "")) return "tap-to-call number isn't complete";
    if (!/^https:\/\/[^/\s]+\.[^/\s]+/.test(S.siteUrl || "")) return "website address isn't complete";
    if (blank(S.delivery, "label")) return "a delivery option has no name";
    if (blank(T.models, "name")) return "a device you buy has no name";
    if (blank(T.storage, "label")) return "a storage size has no name";
    if (blank(T.conditions, "label")) return "a condition level has no name";
    if (blank(T.checks, "label")) return "a tick-box has no name";
    if (blank(R.issues, "label")) return "a repair problem has no name";
    return "";
  }

  /* ---------- undo / redo (whole admin: products, valuation, shop details) ----------
     Every change is remembered (typing is grouped). Undo/redo restore the data
     in place, so every tab redraws from it. */
  let ready = false, restoring = false, conflict = false, autoT, memT;
  const past = [], future = [], MAXH = 80;
  let current = null;
  function remember() {
    clearTimeout(memT);
    memT = setTimeout(() => {
      memT = null;
      const now = JSON.stringify(data);
      if (now !== current) { past.push(current); if (past.length > MAXH) past.shift(); current = now; future.length = 0; }
      syncHist();
    }, 400);
    syncHist();
  }
  function flushMemory() { if (memT) { clearTimeout(memT); memT = null; const now = JSON.stringify(data); if (now !== current) { past.push(current); current = now; future.length = 0; } } }
  function restore(snap, saved) { // saved: this is what's in Supabase, not a change of ours
    const s = JSON.parse(snap);
    // keep the same objects (other code holds data.tradein / data.repairs / data.shop)
    Object.keys(s).forEach(k => {
      const a = data[k], b = s[k];
      if (a && b && typeof a === "object" && typeof b === "object" && !Array.isArray(a) && !Array.isArray(b)) { Object.keys(a).forEach(x => delete a[x]); Object.assign(a, b); }
      else data[k] = b;
    });
    current = snap; restoring = true;
    renderList(); renderValue(); renderShop(); setDirty(!saved);
    restoring = false; syncHist();
  }
  function undo() { flushMemory(); if (!past.length) return; future.push(current); restore(past.pop()); toast("Undone."); }
  function redo() { if (!future.length) return; past.push(current); restore(future.pop()); toast("Redone."); }
  function syncHist() { $("[data-undo]").disabled = !past.length && !memT; $("[data-redo]").disabled = !future.length; }
  $("[data-undo]").addEventListener("click", undo);
  $("[data-redo]").addEventListener("click", redo);
  document.addEventListener("keydown", e => {
    if (!(e.ctrlKey || e.metaKey) || document.querySelector("dialog[open]")) return;
    if (e.target.closest && e.target.closest("input, textarea, select")) return; // let fields keep their own undo
    const k = e.key.toLowerCase();
    if (k === "z" && !e.shiftKey) { e.preventDefault(); undo(); }
    else if (k === "y" || (k === "z" && e.shiftKey)) { e.preventDefault(); redo(); }
  });

  /* ---------- autosave (on by default; can be switched off) ---------- */
  const AKEY = "buddah-admin-autosave";
  const auto = () => localStorage.getItem(AKEY) !== "off";
  $("[data-autosave]").checked = auto();
  $("[data-autosave]").addEventListener("change", e => {
    localStorage.setItem(AKEY, e.target.checked ? "on" : "off");
    clearTimeout(autoT);
    toast(e.target.checked ? "Autosave on: changes save a few seconds after you stop." : "Autosave off: press Save changes when you're ready.");
    if (dirty) setDirty(true);
  });
  window.addEventListener("beforeunload", e => { if (dirty) { e.preventDefault(); e.returnValue = ""; } });

  function download(name, blob) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  /* ---------- save to Supabase ---------- */
  let saving = false, failed = 0;
  async function save(isAuto) {
    if (saving || conflict) return;
    const gap = unfinished();
    if (gap) { if (isAuto !== true) toast(`Not saved yet: ${gap}.`, true); return; }
    clearTimeout(autoT); flushMemory(); syncHist();
    saving = true;
    const sent = JSON.stringify(data), st = $("[data-status]");
    st.className = "status is-dirty"; st.textContent = "Saving…"; $("[data-save]").disabled = true;
    let retry = 0;
    try {
      revision = await backend.save(JSON.parse(sent), revision, isAuto === true);
      failed = 0;
      if (isAuto !== true) toast("Saved. The shop shows it within about a minute.");
      setDirty(JSON.stringify(data) !== sent); // anything typed while it was saving still needs saving
    } catch (e) {
      setDirty(true); clearTimeout(autoT);
      if (e.kind === "conflict") { conflict = true; setDirty(true); $("[data-conflict]").hidden = false; window.scrollTo({ top: 0 }); }
      else if (e.kind === "login") { await backend.relogin(); retry = 1; }
      else {
        if (!failed++ || isAuto !== true) toast("Couldn't save: " + e.message, true);
        st.textContent = "Not saved";
        if (e.kind === "network") retry = 15000; // try again by itself; other problems wait for the next change
      }
    } finally { saving = false; }
    if (retry === 1) return save(isAuto); 
    if (retry) saveSoon(retry);
  }

  /* ---------- the shop was changed on another phone or computer ---------- */
  const busyDialog = () => !!document.querySelector("dialog[open]");
  async function takeLatest() {
    const now = await backend.load();
    revision = now.revision; conflict = false; $("[data-conflict]").hidden = true;
    clearTimeout(memT); memT = null;
    past.length = future.length = 0;
    restore(JSON.stringify(now.data), true);
  }
  $("[data-take-latest]").addEventListener("click", async () => {
    try { await takeLatest(); toast("Showing the latest version."); } catch (e) { toast(e.message, true); }
  });
  $("[data-keep-mine]").addEventListener("click", async () => {
    if (!confirm("Your version will replace the other one, including anything they changed. Carry on?")) return;
    try { revision = await backend.latestRevision(); conflict = false; $("[data-conflict]").hidden = true; save(); } catch (e) { toast(e.message, true); }
  });
  // coming back to this tab: pick up changes made somewhere else
  document.addEventListener("visibilitychange", async () => {
    const free = () => !document.hidden && !dirty && !saving && !conflict && !busyDialog() && !document.body.classList.contains("is-locked");
    if (!free()) return;
    try { if (await backend.latestRevision() !== revision && free()) { await takeLatest(); toast("Updated with changes from another device."); } } catch (e) { /* the next save will say */ }
  });
  $("[data-signout]").addEventListener("click", () => {
    if (dirty && !confirm("Some changes aren't saved yet. Log out anyway?")) return;
    dirty = false; backend.signOut();
  });
  $("[data-save]").addEventListener("click", () => save());
  document.addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); if (dirty) save(); } });

  /* ---------- tabs ---------- */
  $$("[data-tab]").forEach(b => b.addEventListener("click", () => {
    $$("[data-tab]").forEach(x => x.setAttribute("aria-selected", String(x === b)));
    $$("[data-panel]").forEach(p => p.hidden = p.dataset.panel !== b.dataset.tab);
  }));

  /* ==========================================================================
     PRODUCT LIST
     ========================================================================== */
  const catSel = $("[data-cat]");
  catSel.innerHTML = `<option value="">All categories</option>` + Object.entries(CATS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
  const thumb = p => p.photos && p.photos.length ? `<img src="${esc(pic(p.photos[0]))}" alt="" loading="lazy">` : Art.render(p);

  // ticked products (by id) for bulk actions
  const picked = new Set();
  let shown = [];
  function visible() {
    const q = $("[data-q]").value.trim().toLowerCase(), cat = catSel.value;
    const st = $("[data-fstock]").value, cond = $("[data-fcond]").value, ph = $("[data-fphoto]").value, sort = $("[data-sort]").value;
    const items = data.products.filter(p => (!cat || kindOf(p) === cat)
      && (!q || `${p.name} ${p.brand} ${p.id} ${p.tag || ""}`.toLowerCase().includes(q))
      && (!st || (st === "out" ? p.stock <= 0 : st === "low" ? p.stock === 1 : p.stock > 0))
      && (!cond || p.condition === cond)
      && (!ph || (ph === "yes") === !!(p.photos && p.photos.length)));
    const by = { name: (a, b) => a.name.localeCompare(b.name), "price-asc": (a, b) => a.price - b.price, "price-desc": (a, b) => b.price - a.price, stock: (a, b) => a.stock - b.stock }[sort];
    return by ? items.slice().sort(by) : items;
  }
  function renderList() {
    const items = shown = visible();
    [...picked].forEach(id => { if (!data.products.some(p => p.id === id)) picked.delete(id); });
    $("[data-count]").textContent = `${items.length} of ${data.products.length} products · ${data.products.filter(p => p.stock <= 0).length} sold out`;
    $("[data-list]").innerHTML = items.map(p => `
      <li class="row${picked.has(p.id) ? " is-picked" : ""}" data-id="${esc(p.id)}">
        <label class="row__tick"><input type="checkbox" data-pick ${picked.has(p.id) ? "checked" : ""} aria-label="Select ${esc(p.name)}"></label>
        <div class="row__pic">${thumb(p)}</div>
        <div class="row__info">
          <div class="row__name">${esc(p.name)}</div>
          <div class="row__meta">${esc(CATS[kindOf(p)] || p.category)} · ${p.condition === "pre-owned" ? "Pre-owned" : "New"}${p.photos && p.photos.length ? ` · ${p.photos.length} photo${p.photos.length > 1 ? "s" : ""}` : ""}${p.stock <= 0 ? ` · <span class="row__out">Sold out</span>` : ""}</div>
        </div>
        <label class="mini"><span>Price ₦</span><input class="input" type="text" inputmode="numeric" data-money value="${commas(p.price)}" data-quick="price"></label>
        <label class="mini mini--stock"><span>Stock</span><input class="input" type="number" min="0" step="1" value="${p.stock}" data-quick="stock"></label>
        <div class="row__btns">
          <button type="button" class="btn btn--ghost" data-edit>Edit</button>
          <button type="button" class="btn btn--ghost" data-dup title="Make a copy">Copy</button>
          <a class="btn btn--ghost" href="/product.html?id=${encodeURIComponent(p.id)}" target="_blank" rel="noopener" title="See its page on the shop (after saving)">View</a>
        </div>
      </li>`).join("") || `<li class="empty">${data.products.length ? "No products match. Clear the search or filters." : "No products yet. Press + Add product to add your first one."}</li>`;
    syncBulk();
  }
  $("[data-q]").addEventListener("input", renderList);
  [catSel, $("[data-fstock]"), $("[data-fcond]"), $("[data-fphoto]"), $("[data-sort]")].forEach(s => s.addEventListener("change", renderList));

  /* ---------- selection & bulk actions ---------- */
  function syncBulk() {
    const n = picked.size, all = shown.length && shown.every(p => picked.has(p.id)), some = shown.some(p => picked.has(p.id));
    const sa = $("[data-selall]"); sa.checked = !!all; sa.indeterminate = !all && some;
    $("[data-bulk]").hidden = !n;
    $("[data-bulk-n]").textContent = `${n} selected`;
    document.body.classList.toggle("has-bulk", n > 0);
  }
  $("[data-list]").addEventListener("change", e => {
    const box = e.target.closest("[data-pick]"); if (!box) return;
    const row = box.closest("[data-id]"), id = row.dataset.id;
    box.checked ? picked.add(id) : picked.delete(id);
    row.classList.toggle("is-picked", box.checked); syncBulk();
  });
  $("[data-selall]").addEventListener("change", e => {
    shown.forEach(p => e.target.checked ? picked.add(p.id) : picked.delete(p.id)); renderList();
  });

  // before a bulk change: finish remembering any typing, so the change is its own undo step
  function snapshot() { flushMemory(); }

  const bdlg = $("[data-bdlg]"), bform = $("[data-bform]");
  let bApply = null;
  function ask(title, body, note, ok, apply) {
    $("[data-bd-title]").textContent = title;
    $("[data-bd-body]").innerHTML = body;
    $("[data-bd-note]").textContent = note || "";
    $("[data-bd-ok]").textContent = ok;
    $("[data-bd-ok]").className = "btn " + (ok.startsWith("Delete") ? "btn--danger-solid" : "btn--ink");
    bApply = apply; bdlg.showModal();
    setTimeout(() => { const f = $("input, select", bdlg); if (f) f.focus(); }, 50);
  }
  bform.addEventListener("submit", e => { e.preventDefault(); if (bApply && bApply() !== false) bdlg.close(); });
  $("[data-bd-cancel]").addEventListener("click", () => bdlg.close());
  function changed(msg) {
    setDirty(true); renderList();
    toast(`${msg}${auto() ? "" : " Press Save changes to put it on the shop."}`, false, undo);
  }
  const sel = () => data.products.filter(p => picked.has(p.id));
  const opts = (o, v) => Object.entries(o).map(([k, l]) => `<option value="${k}"${k === v ? " selected" : ""}>${esc(l)}</option>`).join("");

  $("[data-bulk]").addEventListener("click", e => {
    const b = e.target.closest("[data-b]"); if (!b) return;
    const list = sel(), n = list.length, what = `${n} product${n === 1 ? "" : "s"}`;
    switch (b.dataset.b) {
      case "clear": picked.clear(); renderList(); break;
      case "soldout": snapshot(); list.forEach(p => { p.stock = 0; }); changed(`Marked ${what} sold out.`); break;
      case "top": snapshot(); data.products = [...list, ...data.products.filter(p => !picked.has(p.id))]; changed(`Moved ${what} to the top of the shop.`); break;
      case "delete":
        ask(`Delete ${what}?`, `<ul class="bd-list">${list.slice(0, 8).map(p => `<li>${esc(p.name)}</li>`).join("")}${n > 8 ? `<li>and ${n - 8} more</li>` : ""}</ul>`,
          "You can undo this until you close the admin.", `Delete ${what}`, () => {
            snapshot(); data.products = data.products.filter(p => !picked.has(p.id)); picked.clear(); changed(`Deleted ${what}.`);
          });
        break;
      case "price":
        ask(`Change price of ${what}`, `
          <div class="grid2">
            <label class="f"><span>How</span><select class="input" name="how">${opts({ set: "Set to an exact price", pct: "Up or down by %", amt: "Up or down by ₦" })}</select></label>
            <label class="f"><span>Amount <i>use minus for down, e.g. -10</i></span><input class="input" name="amt" type="text" data-money="dec" required></label>
            <label class="f f--wide"><span>Round to the nearest</span><select class="input" name="round">${opts({ 1000: "₦1,000", 500: "₦500", 5000: "₦5,000", 1: "Don't round" }, "1000")}</select></label>
          </div>`, "Prices never go below ₦0.", "Apply", () => {
            const how = bform.how.value, v = plain(bform.amt.value), r = Number(bform.round.value) || 1;
            if (!/\d/.test(bform.amt.value) || !isFinite(v)) { toast("Type an amount.", true); return false; }
            snapshot();
            list.forEach(p => {
              let x = how === "set" ? v : how === "pct" ? p.price * (1 + v / 100) : p.price + v;
              p.price = Math.max(0, Math.round(x / r) * r);
            });
            changed(`Updated prices on ${what}.`);
          });
        break;
      case "stock":
        ask(`Set stock for ${what}`, `<label class="f"><span>Stock <i>0 = sold out</i></span><input class="input" name="v" type="number" min="0" step="1" value="1" required></label>`, "", "Apply", () => {
          snapshot(); const v = Math.max(0, Math.round(Number(bform.v.value) || 0)); list.forEach(p => { p.stock = v; }); changed(`Set stock to ${v} on ${what}.`);
        });
        break;
      case "category":
        ask(`Move ${what} to a category`, `<label class="f"><span>Category</span><select class="input" name="v">${opts(CATS)}</select></label>`, "", "Apply", () => {
          snapshot(); list.forEach(p => K.setKind(p, bform.v.value)); changed(`Moved ${what} to ${CATS[bform.v.value]}.`);
        });
        break;
      case "condition":
        ask(`Set condition for ${what}`, `<div class="grid2"><label class="f"><span>Condition</span><select class="input" name="v">${opts({ new: "New", "pre-owned": "Pre-owned" })}</select></label>
          <label class="f"><span>Grade <i>pre-owned only</i></span><select class="input" name="g">${opts({ A: "A", B: "B", C: "C" })}</select></label></div>`,
          "Pre-owned items keep their battery health if they already have one; otherwise it's set to 90%. Check it on each item.", "Apply", () => {
            snapshot();
            list.forEach(p => {
              p.condition = bform.v.value;
              if (p.condition === "pre-owned") { p.grade = bform.g.value; if (!p.battery) p.battery = 90; } else { delete p.grade; delete p.battery; }
            });
            changed(`Set ${what} to ${bform.v.value === "new" ? "new" : "pre-owned"}.`);
          });
        break;
      case "tag":
        ask(`Sticker for ${what}`, `<label class="f"><span>Sticker <i>e.g. New in, Hot deal. Leave empty to remove it.</i></span><input class="input" name="v" maxlength="20"></label>`, "", "Apply", () => {
          snapshot(); const v = bform.v.value.trim(); list.forEach(p => { if (v) p.tag = v; else delete p.tag; }); changed(v ? `Added the "${v}" sticker to ${what}.` : `Removed stickers from ${what}.`);
        });
        break;
    }
  });

  /* ---------- export the list as a spreadsheet ---------- */
  $("[data-export]").addEventListener("click", () => {
    const cell = v => { const s = String(v == null ? "" : v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const head = ["Name", "Brand", "Category", "Condition", "Grade", "Battery %", "Price (NGN)", "Stock", "Sticker", "Colours", "Photos", "ID"];
    const rowsOut = shown.map(p => [p.name, p.brand, CATS[kindOf(p)] || p.category, p.condition, p.grade || "", p.battery || "", p.price, p.stock, p.tag || "",
      (p.colours || []).map(c => c[0]).join(" / "), (p.photos || []).length, p.id]);
    const csv = "\ufeff" + [head, ...rowsOut].map(r => r.map(cell).join(",")).join("\r\n");
    download(`products-${new Date().toISOString().slice(0, 10)}.csv`, new Blob([csv], { type: "text/csv" }));
    toast(`Exported ${shown.length} products. Opens in Excel or Google Sheets.`);
  });
  $("[data-list]").addEventListener("change", e => {
    const inp = e.target.closest("[data-quick]"); if (!inp) return;
    const p = data.products.find(x => x.id === inp.closest("[data-id]").dataset.id);
    const v = Math.max(0, Math.round(plain(inp.value)));
    p[inp.dataset.quick] = v; inp.value = inp.dataset.quick === "price" ? commas(v) : v;
    setDirty(true);
    if (inp.dataset.quick === "stock") renderList();
  });
  $("[data-list]").addEventListener("click", e => {
    const row = e.target.closest("[data-id]"); if (!row) return;
    const p = data.products.find(x => x.id === row.dataset.id);
    if (e.target.closest("[data-edit]")) openEditor(p);
    if (e.target.closest("[data-dup]")) {
      const copy = JSON.parse(JSON.stringify(p));
      copy.name = p.name + " (copy)"; copy.id = uniqueId(copy.name); copy.photos = [];
      data.products.splice(data.products.indexOf(p) + 1, 0, copy);
      setDirty(true); renderList(); openEditor(copy);
    }
  });
  $("[data-new]").addEventListener("click", () => openEditor(null));

  const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "item";
  function uniqueId(name, except) {
    const base = slug(name); let id = base, n = 2;
    while (data.products.some(p => p.id === id && p !== except)) id = `${base}-${n++}`;
    return id;
  }

  /* ==========================================================================
     PRODUCT EDITOR
     ========================================================================== */
  const dlg = $("[data-editor]"), form = $("[data-form]");
  form.category.innerHTML = Object.entries(CATS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
  form.art.innerHTML = ARTS.map(a => `<option>${a}</option>`).join("");
  let draft = null, original = null, autoBrand = null; // autoBrand: a brand we filled in ourselves, so we may change it

  function openEditor(p) {
    original = p;
    draft = p ? K.tidy(JSON.parse(JSON.stringify(p)), match) : {
      id: "", name: "", brand: "Apple", category: "phones", art: "phone", camera: "duo", condition: "new",
      price: 0, stock: 1, colours: [["Black", "#1f1f21"]], blurb: "", photos: []
    };
    autoBrand = p ? null : "Apple";
    draft.photos = draft.photos || [];
    draft.colours = draft.colours && draft.colours.length ? draft.colours : [["Standard", "#cccccc"]];
    $("[data-ed-title]").textContent = p ? "Edit product" : "Add product";
    $("[data-delete]").hidden = !p;
    ["name", "brand", "condition", "grade", "battery", "stock", "tag", "specs", "blurb", "art", "camera", "os"]
      .forEach(k => { form[k].value = draft[k] == null ? "" : draft[k]; });
    form.category.value = K.kindOf(draft);
    form.price.value = draft.price ? commas(draft.price) : "";
    if (!draft.grade) form.grade.value = "A";
    form.details.value = (draft.details || []).map(d => `${d[0]}: ${d[1]}`).join("\n");
    form.inBox.value = (draft.inBox || []).join("\n");
    renderColours(); renderOptions(); renderPhotos(); syncPre(); preview(); closeNames(); showLinked();
    dlg.showModal();
    setTimeout(() => form.name.focus(), 60);
  }
  function syncPre() { $$("[data-pre]", form).forEach(el => el.hidden = form.condition.value !== "pre-owned"); }
  form.condition.addEventListener("change", syncPre);
  form.addEventListener("input", () => { readForm(); preview(); });

  /* ---------- category, brand and drawing follow each other ---------- */
  const isDevice = k => ["iphones", "samsung", "google", "otherphones", "macbooks", "laptops"].includes(k);
  const brandIsAuto = () => !form.brand.value.trim() || form.brand.value === autoBrand;
  function setFormKind(kind, brand) {
    const before = form.category.value, fixed = K.PHONE_BRAND[kind] || (kind === "macbooks" ? "Apple" : brand);
    form.category.value = kind;
    if (fixed) form.brand.value = autoBrand = fixed;
    else if (brandIsAuto() || (isDevice(kind) && /^(apple|samsung|google)$/i.test(form.brand.value.trim()))) form.brand.value = autoBrand = "";
    if (kind === "macbooks") form.os.value = "mac";
    else if (kind === "laptops") form.os.value = "windows";
    else if (["macbooks", "laptops"].includes(before)) form.os.value = "";
    const guess = { iphones: "phone", samsung: "phone", google: "phone", otherphones: "phone", macbooks: "laptop", laptops: "laptop", cases: "case", charging: "charger", audio: "buds", protection: "glass", wearables: "watch" }[kind];
    if (guess) form.art.value = guess;
  }
  form.category.addEventListener("change", () => { const k = form.category.value; if (isDevice(k) && !K.PHONE_BRAND[k]) { const m = K.maker(form.name.value); setFormKind(k, m && m.kind === k ? m.brand : ""); } else setFormKind(k); readForm(); preview(); showLinked(); });
  form.brand.addEventListener("change", () => {
    if (isDevice(form.category.value)) form.brand.value = K.brandName(form.brand.value); // "iphone" -> "Apple"
    const b = form.brand.value.trim().toLowerCase(), k = form.category.value;
    autoBrand = null;
    if (["iphones", "samsung", "google", "otherphones"].includes(k)) form.category.value = { apple: "iphones", samsung: "samsung", google: "google" }[b] || (b ? "otherphones" : k);
    readForm(); preview(); showLinked();
  });
  form.os.addEventListener("change", () => { if (["macbooks", "laptops"].includes(form.category.value)) { setFormKind(form.os.value === "mac" ? "macbooks" : "laptops"); readForm(); preview(); } });

  /* ---------- device names suggested while typing ---------- */
  const nameBox = $("[data-names]");
  let sugg = [], at = -1;
  const deviceOf = () => { const k = form.category.value; if (!isDevice(k)) return null; const auto = brandIsAuto(); const d = match(form.name.value, auto ? "" : form.brand.value) || match(form.name.value, form.brand.value); return d && d.dev; };
  function closeNames() { nameBox.hidden = true; sugg = []; at = -1; form.name.setAttribute("aria-expanded", "false"); form.name.removeAttribute("aria-activedescendant"); }
  function findNames(text) {
    const t = K.tokens(text); if (!t.length) return [];
    const whole = t.join("");
    return GDEV.map(d => {
      const full = [d.n, d.f, d.a || ""].map(x => K.tokens(x)), words = full.flat(), run = full.map(x => x.join(""));
      let score = 0;
      if (run.some(r => r.replace(/^(iphone|galaxy|pixel|macbook)/, "") === whole || r === whole)) score = 4; // exactly this one
      else if (run.some(r => r.startsWith(whole) || r.replace(/^(iphone|galaxy|pixel|macbook)/, "").startsWith(whole))) score = 3;
      else if (t.every(w => words.some(x => x.startsWith(w)))) score = 2;
      else if (whole.length > 2 && !/^\d/.test(whole) && run.some(r => r.includes(whole))) score = 1;
      return { d, score };
    }).filter(x => x.score).sort((a, b) => b.score - a.score || b.d.y - a.d.y).slice(0, 8).map(x => x.d);
  }
  function showNames() {
    sugg = isDevice(form.category.value) ? findNames(form.name.value) : [];
    at = -1;
    if (!sugg.length || (sugg.length === 1 && sugg[0].n === form.name.value.trim())) return closeNames();
    nameBox.innerHTML = sugg.map((d, i) => `<li role="option" id="p-n${i}" data-n="${i}" aria-selected="false"><b>${esc(d.n)}</b><small>${esc(CATS[K.FAMILY_KIND[d.b]])} · ${d.y}</small></li>`).join("");
    nameBox.hidden = false; form.name.setAttribute("aria-expanded", "true");
  }
  function pickName(d) {
    form.name.value = d.n;
    setFormKind(K.FAMILY_KIND[d.b]);
    if (d.b !== "macbook" && Array.from(form.camera.options).some(o => o.value === d.art)) form.camera.value = d.art;
    closeNames(); readForm(); preview(); showLinked();
  }
  function showLinked() { // tells them whether the guides will say "in stock"
    const el = $("[data-linked]"), d = deviceOf();
    el.hidden = !d; if (!d) return;
    el.innerHTML = `<span>✓ Will show on the <b>${esc(d.n)}</b> guide</span>${d.n !== form.name.value.trim() ? `<button type="button" data-fullname>Use this name</button>` : ""}`;
    $("[data-fullname]", el) && ($("[data-fullname]", el).onclick = () => { form.name.value = d.n; readForm(); preview(); showLinked(); });
  }
  form.name.addEventListener("input", () => {
    if (isDevice(form.category.value) && brandIsAuto()) { // work out the category from the name
      const d = match(form.name.value, ""), m = K.maker(form.name.value);
      const w = (/\b(iphone|samsung|galaxy|pixel|macbook)/i.exec(form.name.value) || [])[1];
      const k = d ? K.FAMILY_KIND[d.family] : m ? m.kind : w ? { iphone: "iphones", samsung: "samsung", galaxy: "samsung", pixel: "google", macbook: "macbooks" }[w.toLowerCase()] : null;
      if (k && (k !== form.category.value || (m && !d && form.brand.value !== m.brand))) setFormKind(k, !d && m ? m.brand : undefined);
    }
    showNames(); showLinked();
  });
  form.name.addEventListener("focus", () => { if (form.name.value.trim() && !original) showNames(); });
  form.name.addEventListener("blur", () => setTimeout(closeNames, 120));
  form.name.addEventListener("keydown", e => {
    if (nameBox.hidden) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault(); at = (at + (e.key === "ArrowDown" ? 1 : -1) + sugg.length + (at < 0 && e.key === "ArrowUp" ? 1 : 0)) % sugg.length;
      $$("[data-n]", nameBox).forEach((li, i) => { li.setAttribute("aria-selected", String(i === at)); if (i === at) li.scrollIntoView({ block: "nearest" }); });
      form.name.setAttribute("aria-activedescendant", "p-n" + at);
    } else if (e.key === "Enter" && at >= 0) { e.preventDefault(); pickName(sugg[at]); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeNames(); }
  });
  nameBox.addEventListener("mousedown", e => e.preventDefault()); // keep the cursor in the box
  nameBox.addEventListener("click", e => { const li = e.target.closest("[data-n]"); if (li) pickName(sugg[+li.dataset.n]); });

  function readForm() {
    const num = (v, d) => v === "" ? d : Math.max(0, Math.round(Number(v) || 0));
    draft.name = form.name.value.trim();
    draft.brand = form.brand.value.trim();
    draft.condition = form.condition.value;
    draft.price = Math.max(0, Math.round(plain(form.price.value)));
    draft.stock = num(form.stock.value, 0);
    draft.blurb = form.blurb.value.trim();
    draft.art = form.art.value;
    ["tag", "specs", "camera", "os"].forEach(k => { const v = form[k].value.trim(); if (v) draft[k] = v; else delete draft[k]; });
    K.setKind(draft, form.category.value); // category + brand + laptop type
    // specifications ("Label: value" per line) and what's in the box (one per line)
    const specs = form.details.value.split("\n").map(l => l.trim()).filter(Boolean)
      .map(l => { const i = l.indexOf(":"); return i > 0 ? [l.slice(0, i).trim(), l.slice(i + 1).trim()] : ["", l]; })
      .filter(d => d[1]);
    if (specs.length) draft.details = specs; else delete draft.details;
    const box = form.inBox.value.split("\n").map(l => l.trim()).filter(Boolean);
    if (box.length) draft.inBox = box; else delete draft.inBox;
    if (draft.condition === "pre-owned") { draft.grade = form.grade.value; draft.battery = Math.min(100, num(form.battery.value, 90)); }
    else { delete draft.grade; delete draft.battery; }
  }
  function preview() {
    const box = $("[data-preview]");
    box.innerHTML = draft.photos.length ? `<img src="${esc(pic(draft.photos[0]))}" alt="">` : Art.render(draft, draft.colours[0] && draft.colours[0][1]);
  }

  /* colours */
  function renderColours() {
    $("[data-colours]").innerHTML = draft.colours.map((c, i) => `
      <div class="crow" data-i="${i}">
        <input class="input" value="${esc(c[0])}" data-cname placeholder="Colour name" aria-label="Colour name">
        <input type="color" value="${/^#[0-9a-f]{6}$/i.test(c[1]) ? c[1] : "#cccccc"}" data-chex aria-label="Colour">
        <button type="button" class="iconbtn" data-cdel aria-label="Remove colour" ${draft.colours.length < 2 ? "disabled" : ""}>✕</button>
      </div>`).join("");
  }
  $("[data-colours]").addEventListener("input", e => {
    const row = e.target.closest("[data-i]"); const c = draft.colours[+row.dataset.i];
    if (e.target.matches("[data-cname]")) c[0] = e.target.value; else c[1] = e.target.value;
    preview();
  });
  $("[data-colours]").addEventListener("click", e => {
    if (!e.target.closest("[data-cdel]")) return;
    draft.colours.splice(+e.target.closest("[data-i]").dataset.i, 1); renderColours(); preview();
  });
  $("[data-add-colour]").addEventListener("click", () => { draft.colours.push(["New colour", "#888888"]); renderColours(); });

  /* ---------- pick a colour from the product photo ----------
     Tap the photo: we average a small square of pixels, then suggest a name:
     first the device's official colours (from the guides, when the product name
     matches a guide), then a list of common phone colours. */
  const COMMON = [
    ["Black", "#1c1c1e"], ["Midnight", "#232a31"], ["Graphite", "#41424c"], ["Space Grey", "#4a4b4d"], ["Grey", "#8e8e93"], ["Silver", "#e3e4e5"],
    ["White", "#f5f5f0"], ["Starlight", "#f0e9df"], ["Cream", "#efe6d2"], ["Gold", "#e7d3b5"], ["Rose Gold", "#ecc6bd"], ["Titanium", "#b9b4ab"],
    ["Natural Titanium", "#bab4a9"], ["Desert", "#c9b39a"], ["Blue", "#3f6fb6"], ["Light Blue", "#a9c7e6"], ["Navy", "#1f2c4c"], ["Sierra Blue", "#9bb5ce"],
    ["Teal", "#3b8c8c"], ["Green", "#4f7a5a"], ["Mint", "#bfe3d0"], ["Sage", "#b6c2a9"], ["Lime", "#cfe28a"], ["Yellow", "#f4dd6b"],
    ["Orange", "#f08a3c"], ["Coral", "#f08a70"], ["Red", "#c0262f"], ["Pink", "#f3b5c4"], ["Purple", "#8a6fb3"], ["Lavender", "#cbbde6"],
    ["Violet", "#7b5aa6"], ["Burgundy", "#6b2433"], ["Brown", "#7a5a44"], ["Beige", "#d9c7aa"]
  ];
  const nrm = s => String(s).toLowerCase().replace(/^samsung\s+/, "").replace(/\((new|pre-owned|used)\)/g, " ").replace(/["”]|-inch|\binch\b|[(),/+]|\b20\d\d\b|\b\d{2,4}\s?(gb|tb)\b/g, " ").replace(/\s+/g, " ").trim();
  function guideFor(name) {
    const known = deviceOf(); if (known) return known;
    const n = nrm(name); if (!n) return null;
    // longest guide name contained in the product name ("iPhone 13 Pro Max 256GB" -> iPhone 13 Pro Max)
    let best = null;
    GDEV.forEach(d => [d.n, d.f].forEach(x => { const g = nrm(x); if (g && (` ${n} `).includes(` ${g} `) && (!best || g.length > best.len)) best = { d, len: g.length }; }));
    return best && best.d;
  }
  const hexRgb = h => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ""); if (!m) return null; const v = parseInt(m[1], 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
  const rgbHex = c => "#" + c.map(v => Math.round(v).toString(16).padStart(2, "0")).join("");
  // colour distance in Lab space (close to how eyes see difference)
  function lab(c) {
    const f = v => { v /= 255; return v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92; };
    const [r, g, b] = c.map(f);
    const x = (r * .4124 + g * .3576 + b * .1805) / .95047, y = r * .2126 + g * .7152 + b * .0722, z = (r * .0193 + g * .1192 + b * .9505) / 1.08883;
    const k = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    return [116 * k(y) - 16, 500 * (k(x) - k(y)), 200 * (k(y) - k(z))];
  }
  const dist = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };

  const pk = $("[data-picker]"), pkImg = $("[data-pk-img]"), pkName = $("[data-pk-name]");
  let pkColour = null, pkDev = null, pkCanvas = null;
  function openPicker() {
    readForm();
    if (!draft.photos.length) { toast("Add a photo first, then pick the colour from it.", true); return; }
    pkDev = guideFor(draft.name);
    pkColour = null; pkName.value = "";
    $("[data-pk-swatch]").style.background = ""; $("[data-pk-hex]").textContent = "Tap the photo"; $("[data-pk-dot]").hidden = true;
    $("[data-pk-add]").disabled = true; $("[data-pk-sugs]").innerHTML = "";
    $("[data-pk-thumbs]").innerHTML = draft.photos.length > 1 ? draft.photos.map((src, i) => `<button type="button" data-pk-t="${i}" aria-label="Photo ${i + 1}"><img src="${esc(pic(src))}" alt=""></button>`).join("") : "";
    $("[data-pk-replace]").innerHTML = `<option value="">(add as a new colour)</option>` + draft.colours.map((c, i) => `<option value="${i}">${esc(c[0] || "Colour " + (i + 1))}</option>`).join("");
    const off = pkDev && pkDev.c.length ? pkDev.c : null;
    $("[data-pk-official]").innerHTML = off ? `<p class="hint">Official ${esc(pkDev.n)} colours: tap one to use its name.</p><div class="chips">${off.map(c => `<button type="button" class="chip" data-pk-n="${esc(c[0])}">${c[1] ? `<i style="background:${esc(c[1])}"></i>` : ""}${esc(c[0])}</button>`).join("")}</div>` : "";
    $("[data-pk-eye]").hidden = !("EyeDropper" in window);
    loadPhoto(0);
    pk.showModal();
  }
  function loadPhoto(i) {
    $$("[data-pk-t]").forEach(b => b.classList.toggle("is-on", +b.dataset.pkT === i));
    pkCanvas = null; $("[data-pk-dot]").hidden = true;
    pkImg.onload = () => {
      try {
        const c = document.createElement("canvas"), s = Math.min(1, 900 / Math.max(pkImg.naturalWidth, pkImg.naturalHeight));
        c.width = Math.round(pkImg.naturalWidth * s); c.height = Math.round(pkImg.naturalHeight * s);
        const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(pkImg, 0, 0, c.width, c.height);
        g.getImageData(0, 0, 1, 1); // throws if the browser won't let us read the photo
        pkCanvas = c;
      } catch (e) { toast("This browser can't read that photo's colours.", true); }
    };
    // Supabase photos come from another address: ask for them in a way that lets us read the pixels
    const src = pic(draft.photos[i]);
    if (/^http/.test(src)) { pkImg.crossOrigin = "anonymous"; pkImg.src = src + "?pick=1"; } else { pkImg.removeAttribute("crossorigin"); pkImg.src = src; }
  }
  function setPicked(rgb) {
    pkColour = rgb; const hex = rgbHex(rgb);
    $("[data-pk-swatch]").style.background = hex;
    $("[data-pk-hex]").textContent = hex.toUpperCase();
    $("[data-pk-add]").disabled = false;
    // suggestions: official colours with a known shade first, then common names
    const pool = [...(pkDev ? pkDev.c.filter(c => c[1]).map(c => [c[0], c[1], true]) : []), ...COMMON];
    const ranked = pool.map(c => [c, dist(rgb, hexRgb(c[1]))]).sort((a, b) => a[1] - b[1]);
    const seen = new Set(), top = ranked.filter(([c]) => !seen.has(c[0]) && seen.add(c[0])).slice(0, 4);
    if (!pkName.value || pkName.dataset.auto === "1") { pkName.value = top[0][0][0]; pkName.dataset.auto = "1"; }
    $("[data-pk-sugs]").innerHTML = `<p class="hint">Closest names${pkDev && top[0][0][2] ? ` (★ = official ${esc(pkDev.n)} colour)` : ""}:</p><div class="chips">${top.map(([c, d]) =>
      `<button type="button" class="chip" data-pk-n="${esc(c[0])}"><i style="background:${c[1]}"></i>${c[2] ? "★ " : ""}${esc(c[0])}<small>${d < 8 ? "very close" : d < 18 ? "close" : "roughly"}</small></button>`).join("")}</div>`;
  }
  $("[data-pk-stage]").addEventListener("click", e => {
    if (!pkCanvas) return;
    const r = pkImg.getBoundingClientRect();
    // the photo is shown with object-fit: contain, so work out where it really sits
    const sc = Math.min(r.width / pkImg.naturalWidth, r.height / pkImg.naturalHeight);
    const w = pkImg.naturalWidth * sc, h = pkImg.naturalHeight * sc, ox = r.left + (r.width - w) / 2, oy = r.top + (r.height - h) / 2;
    const fx = (e.clientX - ox) / w, fy = (e.clientY - oy) / h;
    if (fx < 0 || fy < 0 || fx > 1 || fy > 1) return;
    const x = Math.round(fx * pkCanvas.width), y = Math.round(fy * pkCanvas.height), k = 4;
    const d = pkCanvas.getContext("2d").getImageData(Math.max(0, x - k), Math.max(0, y - k), k * 2 + 1, k * 2 + 1).data;
    let s = [0, 0, 0], n = 0;
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 200) continue; s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; n++; }
    if (!n) return;
    const dot = $("[data-pk-dot]"), sr = e.currentTarget.getBoundingClientRect();
    dot.style.left = (e.clientX - sr.left) + "px"; dot.style.top = (e.clientY - sr.top) + "px"; dot.hidden = false;
    setPicked(s.map(v => v / n));
    dot.style.background = rgbHex(pkColour);
  });
  pk.addEventListener("click", e => {
    const t = e.target.closest("[data-pk-t]"); if (t) loadPhoto(+t.dataset.pkT);
    const n = e.target.closest("[data-pk-n]"); if (n) { pkName.value = n.dataset.pkN; pkName.dataset.auto = "0"; }
  });
  pkName.addEventListener("input", () => { pkName.dataset.auto = "0"; });
  $("[data-pk-eye]").addEventListener("click", async () => {
    try { const r = await new window.EyeDropper().open(); setPicked(hexRgb(r.sRGBHex)); } catch (e) { /* cancelled */ }
  });
  $("[data-pk-add]").addEventListener("click", () => {
    if (!pkColour) return;
    const name = pkName.value.trim() || "Colour", hex = rgbHex(pkColour), rep = $("[data-pk-replace]").value;
    if (rep !== "") draft.colours[+rep] = [name, hex]; else draft.colours.push([name, hex]);
    // a single placeholder colour gets replaced instead of kept
    if (rep === "" && draft.colours.length === 2 && /^(standard|new colour)$/i.test(draft.colours[0][0])) draft.colours.shift();
    renderColours(); preview(); pk.close();
    toast(`${rep !== "" ? "Updated" : "Added"} the colour "${name}".`);
  });
  $("[data-pk-close]").addEventListener("click", () => pk.close());
  $("[data-pick-colour]").addEventListener("click", openPicker);

  /* options */
  function renderOptions() {
    const opts = draft.options || [];
    $("[data-options]").innerHTML = opts.map((o, i) => `
      <div class="orow" data-i="${i}">
        <input class="input" value="${esc(o.label)}" data-olabel placeholder="e.g. 256GB" aria-label="Option name">
        <input class="input" type="text" inputmode="numeric" data-money value="${commas(o.add)}" data-oadd placeholder="Extra ₦" aria-label="Extra price">
        <button type="button" class="iconbtn" data-odel aria-label="Remove option">✕</button>
      </div>`).join("");
  }
  $("[data-options]").addEventListener("input", e => {
    const row = e.target.closest("[data-i]"); const o = draft.options[+row.dataset.i];
    if (e.target.matches("[data-olabel]")) o.label = e.target.value; else o.add = Math.max(0, Math.round(plain(e.target.value)));
  });
  $("[data-options]").addEventListener("click", e => {
    if (!e.target.closest("[data-odel]")) return;
    draft.options.splice(+e.target.closest("[data-i]").dataset.i, 1);
    if (!draft.options.length) delete draft.options;
    renderOptions();
  });
  $("[data-add-option]").addEventListener("click", () => {
    draft.options = draft.options || [];
    if (!draft.options.length) draft.options.push({ label: "Standard", add: 0 });
    draft.options.push({ label: "", add: 0 }); renderOptions();
  });

  /* photos */
  function renderPhotos() {
    $("[data-photos]").innerHTML = draft.photos.map((src, i) => `
      <div class="photo" data-i="${i}">
        <img src="${esc(pic(src))}" alt="Photo ${i + 1}">
        ${i === 0 ? `<span class="photo__main">Main</span>` : ""}
        <div class="photo__btns">
          <button type="button" data-pleft aria-label="Move left" ${i === 0 ? "disabled" : ""}>←</button>
          <button type="button" data-pdel aria-label="Remove photo">✕</button>
          <button type="button" data-pright aria-label="Move right" ${i === draft.photos.length - 1 ? "disabled" : ""}>→</button>
        </div>
      </div>`).join("");
  }
  $("[data-photos]").addEventListener("click", e => {
    const row = e.target.closest("[data-i]"); if (!row) return;
    const i = +row.dataset.i, ph = draft.photos;
    if (e.target.closest("[data-pdel]")) ph.splice(i, 1);
    else if (e.target.closest("[data-pleft]") && i > 0) [ph[i - 1], ph[i]] = [ph[i], ph[i - 1]];
    else if (e.target.closest("[data-pright]") && i < ph.length - 1) [ph[i + 1], ph[i]] = [ph[i], ph[i + 1]];
    else return;
    renderPhotos(); preview();
  });

  // shrink a photo in the browser so the site stays fast on mobile data
  function shrink(file, max = 1400) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(img.src);
        c.toBlob(b => b ? resolve(b) : reject(new Error("Couldn't read that image")), "image/jpeg", 0.84);
      };
      img.onerror = () => reject(new Error("That file isn't a picture this browser can read"));
      img.src = URL.createObjectURL(file);
    });
  }
  $("[data-photo-input]").addEventListener("change", async e => {
    const files = Array.from(e.target.files || []); e.target.value = "";
    if (!files.length) return;
    readForm();
    const base = draft.id || uniqueId(draft.name || "product", original);
    const forDraft = draft; // the editor may be closed or switched while photos upload
    let done = 0;
    toast("Uploading…");
    for (const f of files) {
      try {
        const blob = await shrink(f);
        const name = `${slug(base)}-${Date.now().toString(36)}${Math.floor(Math.random() * 90 + 10)}.jpg`;
        const put = () => backend.upload(name, blob);
        const path = await put().catch(async e => { if (e.kind !== "login") throw e; await backend.relogin(); return put(); });
        forDraft.photos.push(path); done++;
        if (draft !== forDraft) continue;
        renderPhotos(); preview();
      } catch (err) { toast(err.message, true); }
    }
    if (done === files.length) toast(done > 1 ? `${done} photos added.` : "Photo added.");
  });

  /* done / delete / cancel */
  form.addEventListener("submit", e => {
    e.preventDefault();
    readForm();
    if (!draft.name) { toast("Give the product a name.", true); form.name.focus(); return; }
    if (!draft.brand && ["phones", "laptops"].includes(draft.category)) { toast("Type the brand, e.g. Tecno or HP.", true); form.brand.focus(); return; }
    if (!draft.price) { toast("Add a price.", true); form.price.focus(); return; }
    draft.colours = draft.colours.filter(c => c[0].trim());
    if (!draft.colours.length) draft.colours = [["Standard", "#cccccc"]];
    if (draft.options) { draft.options = draft.options.filter(o => o.label.trim()); if (draft.options.length < 2) delete draft.options; }
    if (!draft.photos.length) delete draft.photos;
    if (!draft.brand && !["phones", "laptops"].includes(draft.category)) draft.brand = "Buddha the Plug";
    if (!draft.id) draft.id = uniqueId(draft.name);
    if (original) data.products[data.products.indexOf(original)] = draft;
    else data.products.unshift(draft);
    setDirty(true); dlg.close(); renderList();
    toast(`${original ? "Updated" : "Added"} ${draft.name}.${auto() ? "" : " Press Save changes to put it on the shop."}`);
  });
  $("[data-delete]").addEventListener("click", () => {
    if (!original || !confirm(`Delete "${original.name}" from the shop?`)) return;
    snapshot();
    data.products.splice(data.products.indexOf(original), 1);
    setDirty(true); dlg.close(); renderList(); toast(`Deleted ${original.name}.`, false, undo);
  });
  $$("[data-close]", dlg).forEach(b => b.addEventListener("click", () => dlg.close()));

  /* ==========================================================================
     VALUATION & REPAIRS
     ========================================================================== */
  const T = data.tradein, R = data.repairs;
  if (!Array.isArray(T.checks)) { // older files: { extras: { box, lowBattery } }
    const x = T.extras || {};
    T.checks = [{ id: "box", label: "Original box & charger", add: x.box || 0 }, { id: "battery", label: "Battery health under 80%", add: x.lowBattery || 0 }];
    delete T.extras;
  }
  const num = v => Math.round(plain(v));
  const del = `<button type="button" class="iconbtn" data-del aria-label="Remove">✕</button>`;
  // generic "list of rows" editor: list = array, cols = [{key, type, ph, w}]
  function rows(el, list, cols, opts = {}) {
    const box = $(el);
    const filter = opts.filter ? opts.filter() : () => true;
    box.innerHTML = list.map((item, i) => filter(item) ? `<div class="vrow" data-i="${i}" style="grid-template-columns:${cols.map(c => c.w || "1fr").join(" ")} 38px">
      ${cols.map(c => `<input class="input" ${c.step ? `type="text" data-money="${/−/.test(c.ph) ? "signed" : ""}"${/−/.test(c.ph) ? "" : ' inputmode="numeric"'}` : c.type === "num" ? 'type="number"' : ""} data-k="${c.key}" value="${esc(c.get ? c.get(item) : c.step ? commas(item[c.key], "signed") : item[c.key])}" placeholder="${esc(c.ph || "")}" aria-label="${esc(c.ph || c.key)}">`).join("")}
      ${del}</div>` : "").join("");
    box.oninput = e => {
      const row = e.target.closest("[data-i]"); if (!row) return;
      const item = list[+row.dataset.i], c = cols.find(x => x.key === e.target.dataset.k);
      if (c.set) c.set(item, e.target.value); else item[c.key] = c.type === "num" ? num(e.target.value) : e.target.value;
      setDirty(true);
    };
    box.onclick = e => {
      if (!e.target.closest("[data-del]")) return;
      if (list.length <= (opts.min || 0)) return toast("At least one is needed.", true);
      list.splice(+e.target.closest("[data-i]").dataset.i, 1); setDirty(true); rows(el, list, cols, opts);
    };
  }
  const idFrom = s => slug(s).slice(0, 24) || "x" + Date.now().toString(36);
  function renderValue() {
    const q = () => $("[data-vm-q]").value.trim().toLowerCase();
    const vmOpts = { min: 1, filter: () => m => !q() || m.name.toLowerCase().includes(q()) };
    const vmCols = [{ key: "name", ph: "Device, e.g. iPhone 13 Pro", w: "2fr" }, { key: "value", type: "num", step: 1000, ph: "Value ₦" }];
    rows("[data-vm]", T.models, vmCols, vmOpts);
    $("[data-vm-q]").oninput = () => rows("[data-vm]", T.models, vmCols, vmOpts);
    rows("[data-vs]", T.storage, [{ key: "label", ph: "e.g. 256GB / Next size up", w: "2fr" }, { key: "add", type: "num", step: 1000, ph: "Extra ₦" }], { min: 1 });
    rows("[data-vc]", T.conditions, [
      { key: "label", ph: "e.g. Good", w: "1fr" }, { key: "short", ph: "Short name", w: ".8fr" },
      { key: "mult", type: "num", ph: "% of value", w: ".6fr", get: c => Math.round(c.mult * 100), set: (c, v) => { c.mult = Math.max(0, Math.min(100, num(v))) / 100; } },
      { key: "hint", ph: "What it means", w: "2fr" }], { min: 2 });
    rows("[data-vx]", T.checks, [{ key: "label", ph: "e.g. Original box & charger", w: "2fr" }, { key: "add", type: "num", step: 1000, ph: "+/− ₦" }]);
    $("[data-vbonus]").value = Math.round((T.swapBonus || 0) * 100);
    $("[data-rq]").value = R.quoteTime || "";
    rows("[data-ri]", R.issues, [{ key: "label", ph: "e.g. Cracked screen", w: "1fr" }], { min: 1 });
    // device groups: name + one model per line
    const groups = Object.entries(R.devices);
    $("[data-rg]").innerHTML = groups.map(([g, models], i) => `<div class="vgroup" data-g="${i}">
      <input class="input" value="${esc(g)}" data-gname aria-label="Group name" placeholder="e.g. iPhone">
      <textarea class="input" rows="4" data-gmodels aria-label="Models, one per line">${esc(models.join("\n"))}</textarea>
      <button type="button" class="iconbtn" data-gdel aria-label="Remove group">✕</button></div>`).join("");
  }
  function readGroups() {
    const out = {};
    $$("[data-g]").forEach(g => {
      const name = $("[data-gname]", g).value.trim(); if (!name) return;
      const models = $("[data-gmodels]", g).value.split("\n").map(s => s.trim()).filter(Boolean);
      out[name] = models.length ? models : ["Other"];
    });
    if (Object.keys(out).length) R.devices = out;
  }
  $("[data-vbonus]").addEventListener("input", e => { T.swapBonus = Math.max(0, Math.min(50, num(e.target.value))) / 100; setDirty(true); });
  $("[data-rq]").addEventListener("input", e => { R.quoteTime = e.target.value.trim() || "the same day"; setDirty(true); });
  $("[data-rg]").addEventListener("input", () => { readGroups(); setDirty(true); });
  $("[data-rg]").addEventListener("click", e => {
    if (!e.target.closest("[data-gdel]")) return;
    if ($$("[data-g]").length < 2) return toast("Keep at least one group.", true);
    e.target.closest("[data-g]").remove(); readGroups(); setDirty(true);
  });
  $("[data-rg-add]").addEventListener("click", () => { R.devices["New group"] = ["Model 1"]; setDirty(true); renderValue(); });
  $("[data-vm-add]").addEventListener("click", () => { T.models.unshift({ name: "", value: 0 }); $("[data-vm-q]").value = ""; setDirty(true); renderValue(); $("[data-vm] input").focus(); });
  $("[data-vs-add]").addEventListener("click", () => { T.storage.push({ label: "", add: 0 }); setDirty(true); renderValue(); });
  $("[data-vc-add]").addEventListener("click", () => { T.conditions.push({ label: "", mult: 0.5, hint: "" }); setDirty(true); renderValue(); });
  $("[data-vx-add]").addEventListener("click", () => { T.checks.push({ id: "c" + Date.now().toString(36), label: "", add: 0 }); setDirty(true); renderValue(); });
  $("[data-ri-add]").addEventListener("click", () => { R.issues.push({ id: "i" + Date.now().toString(36), label: "" }); setDirty(true); renderValue(); });
  // ids for new tick-boxes / problems follow their label
  [T.checks, R.issues].forEach(list => list.forEach(x => { if (!x.id) x.id = idFrom(x.label); }));

  /* ==========================================================================
     SHOP DETAILS
     ========================================================================== */
  const shopForm = $("[data-shop]");
  function renderShop() {
    const S = data.shop;
    ["whatsapp", "phoneDisplay", "phoneLink", "email", "instagram", "tiktok", "mapsLink", "warrantyMonths",
     "businessName", "siteUrl", "street", "city", "state", "googleProfile", "reviewLink"].forEach(k => shopForm[k].value = S[k] == null ? "" : S[k]);
    shopForm.address.value = (S.address || []).join("\n");
    $("[data-hours]").innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d => {
      const h = S.hours[d];
      return `<div class="hrow" data-day="${d}">
        <strong>${DAYS[d]}</strong>
        <label><input type="checkbox" data-open ${h ? "checked" : ""}> Open</label>
        <input class="input" type="time" data-from value="${h ? h[0] : "09:00"}" ${h ? "" : "disabled"} aria-label="${DAYS[d]} opens">
        <input class="input" type="time" data-to value="${h ? h[1] : "18:00"}" ${h ? "" : "disabled"} aria-label="${DAYS[d]} closes">
      </div>`;
    }).join("");
    renderDelivery();
  }
  function renderDelivery() {
    $("[data-delivery]").innerHTML = data.shop.delivery.map((d, i) => `
      <div class="drow" data-i="${i}">
        <input class="input" value="${esc(d.label)}" data-dl placeholder="Name" aria-label="Delivery name">
        <input class="input" type="text" inputmode="numeric" data-money value="${commas(d.price)}" data-dp aria-label="Price">
        <input class="input" value="${esc(d.note)}" data-dn placeholder="Note, e.g. 1-2 days" aria-label="Note">
        <button type="button" class="iconbtn" data-ddel aria-label="Remove" ${data.shop.delivery.length < 2 ? "disabled" : ""}>✕</button>
      </div>`).join("");
  }
  shopForm.addEventListener("input", e => {
    const S = data.shop, t = e.target;
    if (t.name === "address") S.address = t.value.split("\n").map(s => s.trim()).filter(Boolean);
    else if (t.name === "warrantyMonths") S.warrantyMonths = Math.max(0, Math.round(Number(t.value) || 0));
    else if (t.name === "whatsapp") S.whatsapp = t.value.replace(/\D/g, "");
    else if (t.name === "siteUrl") S.siteUrl = t.value.trim().replace(/\/+$/, "");
    else if (["businessName", "street", "city", "state", "googleProfile", "reviewLink"].includes(t.name)) S[t.name] = t.value.trim();
    else if (t.name && t.name in S) S[t.name] = t.value.trim();
    const hr = t.closest("[data-day]");
    if (hr) {
      const d = +hr.dataset.day, open = $("[data-open]", hr).checked;
      $$("input[type=time]", hr).forEach(i => i.disabled = !open);
      S.hours[d] = open ? [$("[data-from]", hr).value, $("[data-to]", hr).value] : null;
    }
    const dr = t.closest(".drow");
    if (dr) {
      const d = S.delivery[+dr.dataset.i];
      if (t.matches("[data-dl]")) d.label = t.value; else if (t.matches("[data-dp]")) d.price = Math.max(0, Math.round(plain(t.value))); else d.note = t.value;
    }
    setDirty(true);
  });
  $("[data-delivery]").addEventListener("click", e => {
    if (!e.target.closest("[data-ddel]")) return;
    data.shop.delivery.splice(+e.target.closest("[data-i]").dataset.i, 1); renderDelivery(); setDirty(true);
  });
  $("[data-add-delivery]").addEventListener("click", () => {
    data.shop.delivery.push({ id: "opt" + Date.now().toString(36), label: "", price: 0, note: "" }); renderDelivery(); setDirty(true);
  });

  /* go */
  renderList();
  renderValue();
  renderShop();
  current = JSON.stringify(data); ready = true; syncHist();
  setDirty(false);
  $("[data-who]").textContent = backend.email || "Admin";
};
