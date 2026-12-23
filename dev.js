/* Runs the site on this computer the same way Vercel does:   node dev.js
   Shop: http://localhost:5173     Admin: http://localhost:5173/admin
   Note: the admin here changes the REAL shop, because both use Supabase. */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path");

// some phone hotspots can't find the Supabase address: then ask a public DNS service instead
const dns = require("dns"), normalLookup = dns.lookup, publicDns = new dns.Resolver({ timeout: 3000, tries: 2 });
publicDns.setServers(["1.1.1.1", "8.8.8.8"]);
dns.lookup = (host, o, cb) => {
  if (typeof o === "function") { cb = o; o = {}; }
  if (typeof o === "number") o = { family: o };
  normalLookup(host, o, (err, ...found) => {
    if (!err || !/\.supabase\.co$/.test(host)) return cb(err, ...found);
    publicDns.resolve4(host, (e, ips) => e ? cb(err) : o && o.all ? cb(null, ips.map(address => ({ address, family: 4 }))) : cb(null, ips[0], 4));
  });
};

// keep the last shop we got in js/data.js, so a lost connection shows your own products, not the examples
const shopData = require("./scripts/shop-data.js"), fetchShop = shopData.fetchShop;
let kept = null;
shopData.fetchShop = async (...args) => {
  const got = await fetchShop(...args);
  if (kept !== got.revision) {
    kept = got.revision;
    fs.writeFile(path.join(__dirname, "js", "data.js"), `window.BUDDAH = ${JSON.stringify(got.data, null, 2)};\n`, e => { if (e) console.error("couldn't keep a copy:", e.message); });
  }
  return got;
};
const site = require("./api/site.js");
const { publicFile } = require("./scripts/vercel-build.js");
const cfg = require("./scripts/shop-data.js").config();
let vercel = fs.readFileSync(path.join(__dirname, "vercel.json"), "utf8");
if (cfg && cfg.url.startsWith("http://localhost:")) vercel = vercel.split("https://*.supabase.co").join(cfg.url); // Supabase running on this computer
const rules = JSON.parse(vercel).headers || [];
const PORT = 5173;
const TYPES = { html: "text/html; charset=utf-8", css: "text/css; charset=utf-8", js: "text/javascript; charset=utf-8", png: "image/png", jpg: "image/jpeg", webp: "image/webp", svg: "image/svg+xml", ico: "image/x-icon", webmanifest: "application/manifest+json" };

http.createServer((req, res) => {
  let p = "";
  try { p = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch (e) { /* 404 below */ }
  rules.forEach(r => { if (new RegExp(`^${r.source}$`).test(p)) r.headers.forEach(h => res.setHeader(h.key, h.value)); });
  if (p === "/admin/") { res.writeHead(308, { Location: "/admin" }); return res.end(); }
  const f = publicFile(p.replace(/^\/+/, ""));
  if (!f) return site(req, res);
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f).slice(1)] || "application/octet-stream", "Cache-Control": "no-store" });
  fs.createReadStream(f).pipe(res);
}).listen(PORT, "127.0.0.1", () => console.log(`Shop:  http://localhost:${PORT}\nAdmin: http://localhost:${PORT}/admin\nPress Ctrl+C to stop.`));
