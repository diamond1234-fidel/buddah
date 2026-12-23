/* Buddha the Plug: catalogue filters (search, new / pre-owned, in stock) */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const q = $("[data-cat-q]"), stock = $("[data-cat-stock]");
  let cond = "all";
  function apply() {
    const term = q.value.trim().toLowerCase();
    let shown = 0;
    $$("[data-group]").forEach(g => {
      let n = 0;
      $$(".card", g).forEach(c => {
        const ok = (!term || c.dataset.name.includes(term)) && (cond === "all" || c.dataset.cond === cond) && (!stock.checked || c.dataset.stock === "1");
        c.hidden = !ok; if (ok) n++;
      });
      g.hidden = n === 0; shown += n;
    });
    $("[data-cat-none]").hidden = shown > 0;
  }
  q.addEventListener("input", apply);
  stock.addEventListener("change", apply);
  $("[data-cat-cond]").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    cond = b.dataset.val;
    $$("[data-cat-cond] button").forEach(x => x.classList.toggle("is-on", x === b));
    apply();
  });
})();
