/* ==========================================================================
   Pick-your-own compare tool (/compare?d=id,id,id)
   Data comes from js/guides-data.js (written by admin/build.js), so scores and
   spec rows match the guide pages exactly. Nothing is scored here.
   ========================================================================== */
(function () {
  "use strict";
  var G = window.BUDDAH_GUIDES, root = document.getElementById("cmpTool");
  if (!G || !root) return;

  var MAX = 4;
  var byId = {};
  G.d.forEach(function (d) { byId[d.id] = d; });
  var chips = document.getElementById("ctChips"), q = document.getElementById("ctQ"), list = document.getElementById("ctList");
  var hint = document.getElementById("ctHint"), out = document.getElementById("ctOut"), tryBox = document.getElementById("ctTry");
  var active = -1, results = [];

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function norm(s) { return String(s).toLowerCase().replace(/^samsung\s+/, "").replace(/["”]|-inch|\binch\b|[(),/+]|\b20\d\d\b/g, " ").replace(/\s+/g, " ").trim(); }

  /* ---------- selection (from the address, kept in the address) ---------- */
  function parse(str) {
    var seen = {}, ids = [];
    String(str || "").split(",").forEach(function (raw) {
      var id = raw.trim().toLowerCase();
      if (!byId[id] || seen[id] || ids.length >= MAX) return;
      if (ids.length && byId[id].k !== byId[ids[0]].k) return; // phones with phones, MacBooks with MacBooks
      seen[id] = 1; ids.push(id);
    });
    return ids;
  }
  var sel = parse(new URLSearchParams(location.search).get("d"));
  var dropped = (new URLSearchParams(location.search).get("d") || "").split(",").filter(Boolean).length - sel.length;

  function sync() {
    var url = sel.length ? "/compare?d=" + sel.join(",") : "/compare";
    if (location.pathname + location.search !== url) history.replaceState(null, "", url);
  }

  /* ---------- search ---------- */
  function kindNow() { return sel.length ? byId[sel[0]].k : null; }
  function search(text) {
    var t = norm(text), words = t.split(" ").filter(Boolean), k = kindNow();
    if (!words.length) return [];
    // 0: the name ends with what was typed ("6s" = iPhone 6s), 1: starts with it, 2: anything else
    function rank(d) { var n = norm(d.n); return n === t || n.slice(-t.length - 1) === " " + t ? 0 : n.indexOf(t) === 0 ? 1 : 2; }
    var hits = G.d.filter(function (d) {
      if (sel.indexOf(d.id) > -1) return false;
      return words.every(function (w) { return d.q.indexOf(w) > -1; });
    });
    // exact-ish name matches first, then newest first; other device type last
    hits.sort(function (a, b) {
      var ka = k && a.k !== k ? 1 : 0, kb = k && b.k !== k ? 1 : 0;
      if (ka !== kb) return ka - kb;
      var sa = rank(a), sb = rank(b);
      if (sa !== sb) return sa - sb;
      if (b.y !== a.y) return b.y - a.y;
      return a.n.length - b.n.length; // "iPhone 6s" before "iPhone 6s Plus"
    });
    return hits.slice(0, 8);
  }
  function showList() {
    results = search(q.value);
    var k = kindNow();
    if (!q.value.trim()) { closeList(); return; }
    list.innerHTML = results.length ? results.map(function (d, i) {
      var off = (k && d.k !== k) || sel.length >= MAX;
      return '<li role="option" id="ctOpt' + i + '" data-id="' + d.id + '"' + (off ? ' aria-disabled="true"' : "") + (i === active ? ' aria-selected="true"' : "") + ">" +
        '<span class="ct__lthumb">' + art(d) + "</span><span>" + esc(d.f) + "<small>" + d.y + " · " + esc(G.brands[d.b].label) +
        (off ? (sel.length >= MAX ? " · 4 is the most" : d.k === "mac" ? " · MacBooks compare with MacBooks" : " · phones compare with phones") : "") +
        "</small></span><b>" + d.s.overall.toFixed(1) + "</b></li>";
    }).join("") : '<li class="ct__none">No match. Try "iPhone 12", "S23" or "Air M2".</li>';
    list.hidden = false; q.setAttribute("aria-expanded", "true");
    if (active > -1 && results[active]) q.setAttribute("aria-activedescendant", "ctOpt" + active); else q.removeAttribute("aria-activedescendant");
  }
  function closeList() { list.hidden = true; active = -1; q.setAttribute("aria-expanded", "false"); q.removeAttribute("aria-activedescendant"); }
  function canAdd(d) { return d && sel.length < MAX && sel.indexOf(d.id) < 0 && (!sel.length || byId[sel[0]].k === d.k); }
  function add(id) {
    var d = byId[id];
    if (!canAdd(d)) return;
    sel.push(id); q.value = ""; closeList(); dropped = 0; render();
    if (sel.length < MAX) q.focus();
  }
  function remove(id) { sel = sel.filter(function (x) { return x !== id; }); dropped = 0; render(); q.focus(); }

  q.addEventListener("input", function () { active = -1; showList(); });
  q.addEventListener("focus", function () { if (q.value.trim()) showList(); });
  q.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (list.hidden) showList();
      if (!results.length) return;
      e.preventDefault();
      active = (active + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
      showList();
    } else if (e.key === "Enter") {
      e.preventDefault();
      var pick = results[active > -1 ? active : 0];
      if (!pick) return;
      var ok = results.filter(canAdd);
      add(canAdd(pick) ? pick.id : ok.length ? ok[0].id : "");
    } else if (e.key === "Escape") { closeList(); }
  });
  list.addEventListener("mousedown", function (e) { e.preventDefault(); }); // keep focus in the box
  list.addEventListener("click", function (e) {
    var li = e.target.closest("li[data-id]");
    if (li && li.getAttribute("aria-disabled") !== "true") add(li.getAttribute("data-id"));
  });
  document.addEventListener("click", function (e) { if (!e.target.closest(".ct__search")) closeList(); });
  chips.addEventListener("click", function (e) { var b = e.target.closest("[data-rm]"); if (b) remove(b.getAttribute("data-rm")); });
  if (tryBox) tryBox.addEventListener("click", function (e) {
    var a = e.target.closest("[data-pick]");
    if (!a) return;
    e.preventDefault(); sel = parse(a.getAttribute("data-pick")); dropped = 0; render();
    out.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  /* ---------- drawing pieces (same markup as the static guide pages) ---------- */
  function art(d) {
    if (!window.BuddahArt) return "";
    var p = d.k === "mac" ? { name: d.n, art: "laptop", os: "mac", colours: [["", d.hue]] } : { name: d.n, art: "phone", camera: d.art, colours: [["", d.hue]] };
    return window.BuddahArt.render(p, d.hue);
  }
  function bars(d) {
    var L = G.brands[d.b].labels;
    return '<div class="sc">' + Object.keys(L).map(function (k) {
      return '<div class="sc__row"><span>' + esc(L[k]) + '</span><div class="sc__bar"><i style="width:' + d.s[k] * 10 + '%"></i></div><b>' + d.s[k].toFixed(1) + "</b></div>";
    }).join("") + "</div>";
  }
  function badge(d) { return '<div class="scbadge"><b>' + d.s.overall.toFixed(1) + "</b><span>/10</span><small>Our score</small></div>"; }
  function wa(text) { return "https://wa.me/" + G.wa + "?text=" + encodeURIComponent(text); }
  function names(ds) { return ds.map(function (d) { return d.f; }); }
  function join(a) { return a.length < 3 ? a.join(" and ") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }

  /* ---------- output ---------- */
  function render() {
    sync();
    var ds = sel.map(function (id) { return byId[id]; });
    chips.innerHTML = ds.map(function (d) {
      return '<li><span class="ct__cthumb">' + art(d) + "</span>" + esc(d.n) +
        '<button type="button" data-rm="' + d.id + '" aria-label="Remove ' + esc(d.n) + '">×</button></li>';
    }).join("");
    q.disabled = ds.length >= MAX;
    q.placeholder = ds.length >= MAX ? "4 devices picked. Remove one to add another." : ds.length ? "Add another " + (ds[0].k === "mac" ? "MacBook" : "phone") : "Add a device, e.g. iPhone 13 or S24 Ultra";
    hint.textContent = dropped > 0 ? "Some devices in that link couldn't be added (unknown, repeated or a different type), so we left them out."
      : ds.length === 0 ? "Pick 2 to 4 devices. Phones compare with phones, MacBooks with MacBooks."
      : ds.length === 1 ? "Now add at least one more " + (ds[0].k === "mac" ? "MacBook" : "phone") + "."
      : ds.length < MAX ? "You can add " + (MAX - ds.length) + " more." : "That's the most we show at once.";
    if (tryBox) tryBox.hidden = ds.length > 0;

    if (ds.length < 2) {
      out.innerHTML = ds.length ? '<div class="ct__one"><a href="/guides/' + ds[0].id + '">Read the full ' + esc(ds[0].n) + " guide</a></div>" : "";
      return;
    }

    var mixed = ds.some(function (d) { return d.b !== ds[0].b; });
    var win = mixed ? null : ds.reduce(function (a, c) { return c.s.overall > a.s.overall ? c : a; });
    var tie = win && ds.filter(function (d) { return d.s.overall === win.s.overall; }).length > 1;
    if (tie) win = null;

    // ready-made page for the same set, in any order
    var key = sel.slice().sort().join(",");
    var cur = G.curated.filter(function (ids) { return ids.slice().sort().join(",") === key; })[0];

    // spec rows: every label any of them has, in first-seen order
    var labels = [];
    ds.forEach(function (d) { d.r.forEach(function (r) { if (labels.indexOf(r[0]) < 0) labels.push(r[0]); }); });
    // mixing brands: keep only rows every device has, so a missing row never reads as "No"
    if (mixed) labels = labels.filter(function (l) { return ds.every(function (d) { return d.r.some(function (r) { return r[0] === l; }); }); });
    var cell = function (d, l) { var r = d.r.filter(function (x) { return x[0] === l; })[0]; return r ? r[1] : "–"; };

    var verdict = "";
    if (!mixed) {
      var L = G.brands[ds[0].b].labels;
      verdict = '<section class="gd__sec"><h2>Quick verdict</h2><ul class="doc__list">' + Object.keys(L).map(function (k) {
        var w = ds.reduce(function (a, c) { return c.s[k] > a.s[k] ? c : a; });
        return "<li><b>Best " + esc(L[k].toLowerCase()) + ":</b> " + esc(w.n) + " (" + w.s[k].toFixed(1) + ")</li>";
      }).join("") + "</ul></section>";
    }

    out.innerHTML =
      '<header class="ct__head"><h2>' + ds.map(function (d) { return esc(d.f); }).join(" <em>vs</em> ") + "</h2>" +
      (mixed ? '<p class="ct__note">Scores are worked out within each brand: ' + join(ds.map(function (d) { return G.brands[d.b].label; }).filter(function (v, i, a) { return a.indexOf(v) === i; })) +
        " phones are each scored against their own brand, because Apple and Samsung publish different battery figures. Compare the specs below rather than the two scores. <a href=\"/guides/how-we-score\">How we score</a></p>"
        : win ? '<p class="ct__note">Overall, the <b>' + esc(win.n) + "</b> scores highest with " + win.s.overall.toFixed(1) + "/10.</p>"
        : '<p class="ct__note">These score level overall. Look at the rows that matter most to you.</p>') +
      (cur ? '<p class="gd__how">We also have a <a href="/compare/' + cur.join("-vs-") + '">full write-up of this comparison</a>.</p>' : "") + "</header>" +
      '<div class="cmp__cards" style="--n:' + ds.length + '">' + ds.map(function (d) {
        return '<div class="cmp__card' + (d === win ? " is-win" : "") + '">' + (d === win ? '<span class="cmp__flag">Highest score</span>' : "") +
          '<div class="cmp__art">' + art(d) + "</div>" +
          '<h3><a href="/guides/' + d.id + '">' + esc(d.n) + "</a></h3>" + badge(d) + bars(d) +
          (mixed ? '<p class="ct__scope">Scored against other ' + esc(G.brands[d.b].label) + (d.k === "mac" ? "s" : " phones") + "</p>" : "") +
          '<a class="textlink" href="/guides/' + d.id + '">Full ' + esc(d.n) + " guide</a></div>";
      }).join("") + "</div>" +
      verdict +
      '<section class="gd__sec"><h2>Specs side by side</h2><div class="cmp__scroll"><table class="doc__table cmp__table"><thead><tr><th></th>' +
      ds.map(function (d) { return "<th>" + esc(d.n) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      labels.map(function (l) { return "<tr><td>" + esc(l) + "</td>" + ds.map(function (d) { return "<td>" + esc(cell(d, l)) + "</td>"; }).join("") + "</tr>"; }).join("") +
      '</tbody></table></div><p class="gd__src">Scores as of ' + esc(G.asOf) + '. <a href="/guides/how-we-score">How we score</a>.</p></section>' +
      '<section class="gd__sec"><h2>Ask us which one we have</h2><p>Tell us your budget and we\'ll tell you which of these we have in stock, new or pre-owned, or get one for you.</p>' +
      '<div class="doc__btns"><a class="btn btn--ink" href="' + esc(wa("Hi " + G.shop + ", I'm comparing the " + join(names(ds)) + ". Which do you have and at what price?")) + '" target="_blank" rel="noopener"><span>Ask on WhatsApp</span><svg class="ic"><use href="#i-chat"/></svg></a>' +
      '<a class="btn btn--line" href="tel:' + esc(G.tel) + '"><span>Call ' + esc(G.telD) + "</span></a></div></section>";
  }

  render();
})();
