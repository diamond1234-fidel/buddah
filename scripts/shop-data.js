/* Reads the shop from Supabase. Used by api/site.js and scripts/vercel-build.js. */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");

function config() {
  const win = {};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "js", "supabase-config.js"), "utf8"), { window: win });
  const c = win.BUDDAH_SUPABASE || {}, url = String(c.url || "").trim().replace(/\/+$/, ""), key = String(c.key || "").trim();
  return url && key ? { url, key } : null;
}

/* returns { shop, products, tradein, repairs } plus revision and dates, or throws */
async function fetchShop(c, ms = 6000) {
  const headers = { apikey: c.key, "Content-Type": "application/json" };
  if (c.key.startsWith("eyJ")) headers.Authorization = `Bearer ${c.key}`; // the older anon key is a token
  const r = await fetch(`${c.url}/rest/v1/rpc/get_shop`, { method: "POST", headers, body: "{}", signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error(`Supabase answered ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const g = await r.json();
  if (!g || !g.settings || !g.settings.shop) throw Object.assign(new Error("Supabase has no shop data yet: add a product in the admin, or run supabase/2-data.sql"), { empty: true });
  const { shop, tradein, repairs } = g.settings;
  return { data: { shop, products: g.products, repairs, tradein }, revision: g.revision, updatedAt: g.updatedAt, dates: g.dates };
}

module.exports = { config, fetchShop };
