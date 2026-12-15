/* BUDDAH: Chat design. A guided conversation that ends on WhatsApp. */
(function () {
  "use strict";
  const B = window.Buddah, D = B.D, T = D.tradein, Art = window.BuddahArt;
  B.fillCommon();
  const st = B.openState();
  document.querySelectorAll("[data-open-dot]").forEach(d => d.classList.toggle("is-open", st.open));

  const log = document.querySelector("[data-log]");
  const chipsEl = document.querySelector("[data-chips]");
  const quick = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sleep = ms => new Promise(r => setTimeout(r, quick ? 0 : ms));
  let run = 0; // bumps on restart so old flows stop talking

  const scrollDown = () => { log.scrollTop = log.scrollHeight; };

  async function say(html, ms = 550) {
    const my = run;
    const t = document.createElement("div");
    t.className = "typing"; t.innerHTML = "<i></i><i></i><i></i>";
    log.appendChild(t); scrollDown();
    await sleep(ms);
    t.remove();
    if (my !== run) throw new Error("restarted");
    const m = document.createElement("div");
    m.className = "msg msg--bot"; m.innerHTML = html;
    log.appendChild(m); scrollDown();
  }
  function me(text) {
    const m = document.createElement("div");
    m.className = "msg msg--me"; m.textContent = text;
    log.appendChild(m); scrollDown();
  }
  function ask(options) {
    chipsEl.innerHTML = "";
    options.forEach(o => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip" + (o.go ? " chip--go" : ""); b.textContent = o.label;
      b.addEventListener("click", () => { chipsEl.innerHTML = ""; if (!o.silent) me(o.say || o.label); flow(o.run); });
      chipsEl.appendChild(b);
    });
    scrollDown();
  }
  // run a step and swallow "restarted" errors
  function flow(fn) { Promise.resolve().then(fn).catch(e => { if (e.message !== "restarted") throw e; }); }

  function cards(items, onPick) {
    const wrap = document.createElement("div");
    wrap.className = "cards";
    wrap.innerHTML = items.map(p => {
      const out = p.stock <= 0;
      const meta = p.condition === "pre-owned" ? `Pre-owned, grade ${p.grade}` : (p.specs || "New");
      return `<div class="pcard${out ? " pcard--out" : ""}">
        <div class="pcard__art">${Art.render(p)}</div>
        <div class="pcard__name">${B.esc(p.name)}</div>
        <div class="pcard__meta">${B.esc(meta)}</div>
        <div class="pcard__price">${B.fromPrice(p) ? "from " : ""}${B.money(p.price)}</div>
        <button type="button" data-pick="${p.id}" ${out ? "disabled" : ""}>${out ? "Sold out" : "This one"}</button>
      </div>`;
    }).join("");
    wrap.addEventListener("click", e => {
      const b = e.target.closest("[data-pick]"); if (!b) return;
      const p = B.byId[b.dataset.pick];
      chipsEl.innerHTML = "";
      me(`The ${p.name}`);
      flow(() => onPick(p));
    });
    log.appendChild(wrap); scrollDown();
  }

  const home = { label: "Start over", run: start };
  const inStockFirst = list => list.slice().sort((a, b) => (b.stock > 0) - (a.stock > 0) || a.price - b.price);
  const GROUPS = {
    "iPhone": p => p.category === "phones" && p.brand === "Apple",
    "Android phone": p => p.category === "phones" && p.brand !== "Apple",
    "MacBook": p => p.category === "laptops" && p.os === "mac",
    "Windows laptop": p => p.category === "laptops" && p.os !== "mac"
  };

  /* ---------------- conversation ---------------- */
  async function start() {
    await say(`Hi, welcome to <b>Buddah</b>. We buy, sell and swap phones and laptops, and stock the chargers, power banks and cases to go with them.`, 700);
    await say(`What can we help you with?`, 500);
    ask([
      { label: "I want to buy", run: buy },
      { label: "Sell my device", run: () => pickDevice(sellResult) },
      { label: "Swap my device", run: () => pickDevice(swapWant) },
      { label: "Accessories", run: accessories },
      { label: "Repair", run: repair },
      { label: "Where are you?", run: where }
    ]);
  }

  async function buy() {
    await say(`Nice. What are you looking for?`);
    ask([...Object.keys(GROUPS).map(g => ({ label: g, run: () => showGroup(g) })), { label: "Show me everything", run: () => showList(D.products.filter(p => p.category === "phones" || p.category === "laptops"), "phones and laptops") }]);
  }
  async function showGroup(g) { await showList(D.products.filter(GROUPS[g]), g === "Android phone" ? "Android phones" : g + "s"); }
  async function showList(items, label, pick = pickProduct) {
    if (!items.length) {
      await say(`Nothing listed under ${label} right now, but we can usually get it. Want to ask the shop?`);
      return ask([{ label: "Ask on WhatsApp", go: true, run: () => sent(`Hi Buddah, do you have any ${label}?`) }, home]);
    }
    await say(`Here's what we have in ${B.esc(label)}. Swipe across to see them all.`);
    cards(inStockFirst(items), pick);
    ask([{ label: "Something else", run: buy }, home]);
  }

  async function pickProduct(p) {
    let opt = 0, col = 0;
    const finish = async () => {
      const bits = [p.colours.length > 1 ? p.colours[col][0] : null, p.options ? p.options[opt].label : null].filter(Boolean).join(", ");
      await say(`<b>${B.esc(p.name)}</b>${bits ? `<br><small>${B.esc(bits)}${p.condition === "pre-owned" ? `, pre-owned grade ${p.grade}, battery ${p.battery}%` : ", brand new"}</small>` : ""}<span class="big">${B.money(B.priceOf(p, opt))}</span>`);
      await say(`Want me to send this to the shop so they can hold it for you?`, 450);
      ask([
        { label: "Yes, open WhatsApp", go: true, run: () => sent(B.buyMessage(p, col, opt)) },
        { label: "I have a phone to swap", run: () => pickDevice(v => swapResult(v, p)) },
        { label: "Keep looking", run: buy }
      ]);
    };
    const askColour = async () => {
      if (p.colours.length < 2) return finish();
      await say(`And the colour?`, 400);
      ask(p.colours.slice(0, 6).map((c, i) => ({ label: c[0], run: () => { col = i; return finish(); } })));
    };
    if (p.options && p.options.length > 1) {
      await say(`Good choice. Which ${p.category === "laptops" ? "memory and storage" : p.category === "phones" ? "storage" : "one"}?`);
      ask(p.options.map((o, i) => ({ label: `${o.label}${o.add ? ` (+${B.money(o.add)})` : ""}`, run: () => { opt = i; return askColour(); } })));
    } else await askColour();
  }

  /* --- sell / swap --- */
  const DEVICE_GROUPS = {
    "iPhone": m => /^iPhone/.test(m.name),
    "Samsung": m => /^Galaxy/.test(m.name),
    "Pixel / other Android": m => /Pixel|Redmi|OnePlus/.test(m.name),
    "MacBook": m => /MacBook/.test(m.name),
    "Windows laptop": m => /Windows/.test(m.name)
  };
  async function pickDevice(next) {
    await say(`Which device do you have?`);
    ask(Object.keys(DEVICE_GROUPS).map(g => ({
      label: g, run: async () => {
        const list = T.models.map((m, i) => ({ m, i })).filter(x => DEVICE_GROUPS[g](x.m));
        if (list.length === 1) return askCondition(list[0].i, next);
        await say(`Which model?`, 400);
        ask(list.map(x => ({ label: x.m.name, run: () => askCondition(x.i, next) })));
      }
    })));
  }
  async function askCondition(model, next) {
    await say(`How does it look? Be honest, we'll check anyway.`);
    ask(T.conditions.map((c, i) => ({ label: c.label, run: async () => {
      await say(`Do you still have the box and charger?`, 400);
      ask([
        { label: "Yes", run: () => next({ model, cond: i, box: true }) },
        { label: "No", run: () => next({ model, cond: i, box: false }) }
      ]);
    } })));
  }
  async function sellResult(v) {
    const val = B.tradeValue(v), name = T.models[v.model].name, cond = T.conditions[v.cond].label;
    await say(`For a ${B.esc(name)} in ${cond.toLowerCase()} condition${v.box ? " with the box" : ""}, we'd pay about<span class="big">${B.money(val.cash)}</span><small>A rough guide. Final offer after a quick look in the shop.</small>`, 800);
    ask([
      { label: "Send this to the shop", go: true, run: () => sent(`Hi Buddah, I'd like to sell my ${name} (${cond}${v.box ? ", with box" : ""}).\nSite estimate: about ${B.money(val.cash)}.\nWhen can I bring it in?`) },
      { label: "Swap it instead", run: () => swapWant(v) },
      home
    ]);
  }
  async function swapWant(v) {
    await say(`And what would you like instead?`);
    ask(Object.keys(GROUPS).map(g => ({ label: g, run: () => showList(D.products.filter(GROUPS[g]), g + "s", p => swapResult(v, p)) })));
  }
  async function swapResult(v, p) {
    const val = B.tradeValue(v), name = T.models[v.model].name, cond = T.conditions[v.cond].label;
    const diff = p.price - val.swapVal;
    await say(`${B.esc(p.name)}: <b>${B.money(p.price)}</b><br>Your ${B.esc(name)}: about <b>${B.money(val.swapVal)}</b>`, 700);
    await say(`${diff >= 0 ? "You'd top up about" : "We'd pay you about"}<span class="big">${B.money(Math.abs(diff))}</span><small>Final figure after we see your device.</small>`, 600);
    ask([
      { label: "Send this swap to the shop", go: true, run: () => sent(`Hi Buddah, I'd like to swap my ${name} (${cond}${v.box ? ", with box" : ""}) for the ${p.name}.\nSite estimate: mine about ${B.money(val.swapVal)}, ${diff >= 0 ? "I top up about " + B.money(diff) : "you pay me about " + B.money(-diff)}.\nWhen can I come in?`) },
      { label: "Pick something else", run: () => swapWant(v) },
      home
    ]);
  }

  /* --- accessories, repair, where --- */
  async function accessories() {
    await say(`We keep the useful stuff: chargers, cables, power banks, cases, glass, earbuds and more.`);
    await showList(D.products.filter(p => !["phones", "laptops"].includes(p.category)), "accessories");
  }
  async function repair() {
    await say(`We don't fix devices ourselves. We pass them to a technician we trust, send you the price first, and you collect from us.`, 700);
    await say(`What needs fixing?`, 400);
    ask(Object.keys(D.repairs.devices).map(dev => ({ label: dev, run: async () => {
      await say(`What's wrong with it?`, 400);
      ask(D.repairs.issues.map(is => ({ label: is.label, run: async () => {
        await say(`Got it: <b>${B.esc(dev)}</b>, ${B.esc(is.label.toLowerCase())}. We usually come back with a price ${B.esc(D.repairs.quoteTime)}.`);
        ask([{ label: "Ask for a price", go: true, run: () => sent(`Hi Buddah, can I get a repair price?\nDevice: ${dev}\nProblem: ${is.label}\nModel: `) }, home]);
      } })));
    } })));
  }
  async function where() {
    const S = D.shop;
    await say(`We're at <b>${S.address.map(B.esc).join(", ")}</b>.<br><small>${B.esc(B.openState().text)}</small>`);
    await say(B.hoursRows().map(r => `${r.today ? "<b>" : ""}${r.day}: ${r.text}${r.today ? "</b>" : ""}`).join("<br>"), 500);
    ask([
      { label: "Directions", go: true, silent: true, run: () => { window.open(S.mapsLink, "_blank"); } },
      { label: "Call the shop", silent: true, run: () => { location.href = "tel:" + S.phoneLink; } },
      home
    ]);
  }

  async function sent(text) {
    B.openWa(text);
    await say(`WhatsApp should have opened with your message ready. Just press send there and the shop will reply.`, 500);
    ask([home]);
  }

  /* free typing goes straight to WhatsApp */
  document.querySelector("[data-form]").addEventListener("submit", e => {
    e.preventDefault();
    const input = document.querySelector("[data-input]");
    const text = input.value.trim(); if (!text) return;
    input.value = ""; chipsEl.innerHTML = "";
    me(text);
    flow(() => sent(`Hi Buddah, ${text}`));
  });

  document.querySelector("[data-restart]").addEventListener("click", () => {
    run++; log.innerHTML = ""; chipsEl.innerHTML = ""; flow(start);
  });

  flow(start);
})();
