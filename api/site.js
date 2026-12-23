/* ==========================================================================
   Buddha the Plug: the live pages
   Vercel sends every address that isn't a plain file (css, pictures, the
   admin) here. It reads the shop from Supabase, builds the pages with
   admin/build.js and sends the one that was asked for. Vercel keeps each page
   for 30 seconds, so a saved change is live within about a minute.
   ========================================================================== */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { build, savedCopy } = require("../admin/build.js");
const shopData = require("../scripts/shop-data.js");
const ROOT = path.join(__dirname, "..");
const TYPES = { html: "text/html", js: "text/javascript", xml: "application/xml", txt: "text/plain" };
const FRESH = 10 * 1000; // ask Supabase at most every 10 seconds

// changes whenever a css/js file changes, so browsers fetch the new one
const assets = crypto.createHash("sha1");
["css", "js"].forEach(d => fs.readdirSync(path.join(ROOT, d)).sort().forEach(f => assets.update(fs.readFileSync(path.join(ROOT, d, f)))));
const ASSETS = assets.digest("hex").slice(0, 8);

let site = null, checked = 0, busy = null;

function make(data, revision, opts) {
  const { files } = build(data, { ...opts, version: `${ASSETS}${revision}` });
  files.set("404.html", fs.readFileSync(path.join(ROOT, "404.html"), "utf8").replace(/\?v=\w+/g, `?v=${ASSETS}${revision}`));
  files.set("product.html", fs.readFileSync(path.join(ROOT, "product.html"), "utf8"));
  return { files, revision };
}
async function refresh() {
  const c = shopData.config();
  if (!c) { site = site || make(savedCopy(), "local"); checked = Date.now(); return; } // Supabase not set up yet
  try {
    const s = await shopData.fetchShop(c);
    if (!site || site.revision !== s.revision) site = make(s.data, s.revision, s);
  } catch (e) {
    // Supabase is down: keep showing the last good pages, or the copy saved when the site was deployed
    console.error("shop data:", e.message);
    site = site || make(savedCopy(), "saved");
  }
  checked = Date.now();
}

module.exports = async (req, res) => {
  const send = (code, body, type, cache) => {
    res.statusCode = code;
    res.setHeader("Content-Type", `${TYPES[type]}; charset=utf-8`);
    res.setHeader("Cache-Control", cache);
    res.end(req.method === "HEAD" ? undefined : body);
  };
  try {
    if (req.method !== "GET" && req.method !== "HEAD") return send(405, "Not allowed", "txt", "no-store");
    const u = new URL(req.url, "http://x");
    let p = u.searchParams.has("__path") ? u.searchParams.get("__path") : u.pathname;
    try { p = decodeURIComponent(p); } catch (e) { /* leave it: it will be a 404 */ }
    p = p.replace(/^\/+|\/+$/g, "");
    if (/\.html$/.test(p) && p !== "product.html") { // old .html links go to the clean address
      res.statusCode = 308; res.setHeader("Location", "/" + (p === "index.html" ? "" : p.slice(0, -5))); return res.end();
    }
    if (!site || Date.now() - checked > FRESH) await (busy = busy || refresh().finally(() => { busy = null; }));

    const live = "public, max-age=0, s-maxage=30, stale-while-revalidate=30";
    const name = !p ? "index.html" : site.files.has(p) ? p : `${p}.html`;
    if (!site.files.has(name) || name === "404.html") return send(404, site.files.get("404.html"), "html", "public, max-age=0, s-maxage=30");
    send(200, site.files.get(name), name.split(".").pop(), live);
  } catch (e) {
    console.error("page failed:", e);
    send(500, "Something went wrong. Please try again in a minute.", "txt", "no-store");
  }
};
