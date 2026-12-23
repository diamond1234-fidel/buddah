/* ==========================================================================
   Buddha the Plug: admin login and Supabase connection
   Shows the login, checks the person is on the admin list, loads the shop and
   hands it to admin.js. The real protection is in the database rules
   (supabase/1-setup.sql): without an admin login, Supabase refuses changes.
   ========================================================================== */
(function () {
  "use strict";
  const $ = s => document.querySelector(s);
  const gate = $("[data-gate]"), msg = $("[data-gate-msg]");
  const cfg = window.BUDDAH_SUPABASE || {};
  const url = String(cfg.url || "").trim().replace(/\/+$/, ""), key = String(cfg.key || "").trim();

  function say(text, good) { msg.textContent = text || ""; msg.classList.toggle("is-good", !!good); }
  function show(view) { // "wait", "login", "forgot", "newpass", "setup", "retry"
    document.body.classList.add("is-locked");
    gate.hidden = false;
    document.querySelectorAll("[data-view]").forEach(v => { v.hidden = v.dataset.view !== view; });
    const f = gate.querySelector(`[data-view="${view}"] input`); if (f) setTimeout(() => f.focus(), 50);
  }
  function unlock() { document.body.classList.remove("is-locked"); gate.hidden = true; say(""); }

  function isSecret(k) {
    if (/^sb_secret_/.test(k)) return true;
    try { return JSON.parse(atob(k.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role === "service_role"; } catch (e) { return false; }
  }
  if (!url || !key) { show("setup"); return; }
  if (isSecret(key)) {
    show("setup");
    say("That's the SECRET key in js/supabase-config.js. Take it out now, use the publishable key, and make a new secret key in Supabase if this was ever online.");
    return;
  }

  const sb = window.supabase.createClient(url, key, { auth: { storageKey: "buddah-admin-login" } });
  let started = false, recovering = /[#&]type=recovery\b/.test(location.hash), checking = null, waiting = [];

  /* ---------- plain-language errors ---------- */
  function problem(error, status) {
    const m = String((error && error.message) || error || ""), code = error && error.code;
    const e = new Error(m);
    if (/stale_revision/.test(m)) e.kind = "conflict";
    else if (code === "42501" || /^PGRST30/.test(code || "") || status === 401 || status === 403 || /jwt|row-level security/i.test(m)) { e.kind = "login"; e.message = "Please log in again."; }
    else if (!status || /fetch|network/i.test(m)) { e.kind = "network"; e.message = "No connection. Check your internet."; }
    else e.kind = "other";
    return e;
  }

  // the shop details, valuation and repairs that came with the website (js/data.js)
  function starter() {
    return new Promise((ok, no) => {
      const s = document.createElement("script"), fail = () => no(Object.assign(new Error("Couldn't load the starting shop details. Try again."), { kind: "other" }));
      s.src = "/js/data.js"; s.onerror = fail;
      s.onload = () => { s.remove(); window.BUDDAH && window.BUDDAH.shop ? ok(JSON.parse(JSON.stringify(window.BUDDAH))) : fail(); };
      document.head.append(s);
    });
  }

  /* ---------- what admin.js uses ---------- */
  const backend = {
    async load() {
      const { data, error, status } = await sb.rpc("get_shop");
      if (error) throw problem(error, status);
      if (!data) throw problem("Supabase sent nothing back.", status);
      if (!data.settings || !data.settings.shop) { // nothing saved yet: no products, and the website's own shop details to start from
        const { shop, tradein, repairs } = await starter();
        return { revision: data.revision, data: { shop, products: [], repairs, tradein } };
      }
      return { revision: data.revision, data: { shop: data.settings.shop, products: data.products, repairs: data.settings.repairs, tradein: data.settings.tradein } };
    },
    async latestRevision() {
      const { data, error, status } = await sb.from("shop_state").select("revision").eq("id", 1).single();
      if (error) throw problem(error, status);
      return data.revision;
    },
    async save(d, revision, isAuto) {
      const { shop, tradein, repairs } = d;
      const { data, error, status } = await sb.rpc("save_shop", { p_products: d.products, p_settings: { shop, tradein, repairs }, p_revision: revision, p_auto: !!isAuto });
      if (error) throw problem(error, status);
      return data;
    },
    async upload(name, blob) {
      const box = sb.storage.from("product-photos");
      const { error } = await box.upload(name, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
      if (error) throw problem(error, Number(error.status || error.statusCode) || 0);
      return box.getPublicUrl(name).data.publicUrl;
    },
    // login ran out while working: show the login on top, keep the unsaved work, carry on after
    relogin() { return new Promise(ok => { waiting.push(ok); show("login"); say("Your login ran out. Log in again and your changes will be saved."); }); },
    async signOut() { await sb.auth.signOut({ scope: "local" }); location.reload(); }
  };

  /* ---------- who is this? ---------- */
  function enter() { return checking = checking || check().finally(() => { checking = null; }); }
  async function check() {
    if (!started) show("wait");
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { show("login"); return; }
    const { data: row, error, status } = await sb.from("admins").select("user_id").eq("user_id", session.user.id).maybeSingle();
    if (error) {
      const p = problem(error, status);
      if (p.kind === "login") { await sb.auth.signOut({ scope: "local" }); show("login"); say(p.message); }
      else { show("retry"); say(p.message); }
      return;
    }
    if (!row) { await sb.auth.signOut({ scope: "local" }); show("login"); say("That login isn't on the admin list."); return; }
    if (!started) {
      try {
        const { data, revision } = await backend.load();
        window.startBuddahAdmin({ ...backend, data, revision, email: session.user.email });
        started = true;
      } catch (e) { console.error(e); show("retry"); say(e.message); return; }
    }
    unlock();
    waiting.splice(0).forEach(ok => ok());
  }

  /* ---------- the forms ---------- */
  function onSubmit(view, run) {
    const f = $(`form[data-view="${view}"]`), b = f.querySelector("[type=submit]");
    f.addEventListener("submit", async e => {
      e.preventDefault(); say(""); b.disabled = true;
      try { await run(f); } catch (err) { say(err.message || "Something went wrong."); }
      b.disabled = false;
    });
  }
  const netText = e => /fetch|network/i.test(e.message) ? "No connection. Check your internet." : e.message;
  onSubmit("login", async f => {
    const { error } = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value });
    if (error) return say(error.code === "invalid_credentials" ? "Wrong email or password." : error.status === 429 ? "Too many tries. Wait a few minutes." : netText(error));
    f.password.value = "";
    await enter();
  });
  onSubmit("forgot", async f => {
    const { error } = await sb.auth.resetPasswordForEmail(f.email.value.trim(), { redirectTo: location.origin + "/admin" });
    if (error) return say(error.status === 429 ? "Too many tries. Wait an hour and try again." : netText(error));
    show("login"); say("If that email has a login, a link is on its way. Check spam too.", true);
  });
  onSubmit("newpass", async f => {
    if (f.password.value.length < 10) return say("Use at least 10 characters.");
    if (f.password.value !== f.again.value) return say("The two passwords don't match.");
    const { error } = await sb.auth.updateUser({ password: f.password.value });
    if (error) return say(netText(error));
    f.reset(); recovering = false;
    await enter();
  });
  gate.addEventListener("click", e => {
    const b = e.target.closest("[data-go]"); if (!b) return;
    say("");
    if (b.dataset.go === "retry") enter(); else show(b.dataset.go);
  });

  // (Supabase asks not to call it from inside this callback, so work is moved out with setTimeout)
  sb.auth.onAuthStateChange(event => setTimeout(() => {
    if (event === "PASSWORD_RECOVERY") { recovering = true; show("newpass"); }
    else if (event === "SIGNED_OUT" && started && !waiting.length) { show("login"); say("You're logged out."); }
    else if (event === "INITIAL_SESSION" && !recovering) enter();
    else if (event === "INITIAL_SESSION") sb.auth.getSession().then(({ data }) => {
      if (data.session) show("newpass"); else { recovering = false; show("login"); say("That link has expired. Ask for a new one."); }
    });
  }, 0));
  if (/[#&]error_code=/.test(location.hash)) { recovering = false; history.replaceState(null, "", location.pathname); setTimeout(() => say("That link has expired. Ask for a new one."), 900); }
  show("wait");
})();
