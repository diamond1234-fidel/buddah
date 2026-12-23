/* Runs on Vercel at every deploy. Copies only the files visitors may download
   into public/ (so the build code stays private), and saves a fresh copy of the
   shop for api/site.js to use if Supabase is ever unreachable. */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");

// written live by api/site.js, so the old copies must not be uploaded
const LIVE = ["js/data.js", "js/routes.js", "js/guides-data.js"];
const PUBLIC = ["assets", "css", "js", "favicon.ico", "site.webmanifest", "admin/index.html", "admin/admin.css", "admin/admin.js", "admin/login.js", "admin/vendor"];

/* is this address one of the plain files? returns its path on disk, or null */
function publicFile(p) {
  if (p === "admin") p = "admin/index.html";
  if (LIVE.includes(p) || p.split("/").some(x => x === ".." || x.startsWith("."))) return null;
  if (!PUBLIC.some(x => p === x || p.startsWith(x + "/"))) return null;
  const f = path.join(ROOT, p);
  return fs.existsSync(f) && fs.statSync(f).isFile() ? f : null;
}
module.exports = { publicFile };

async function main() {
  const { config, fetchShop } = require("./shop-data.js");
  const c = config();
  if (c) {
    const got = await fetchShop(c, 20000).catch(e => { if (e.empty) return null; throw e; });
    if (got) {
      fs.writeFileSync(path.join(ROOT, "js", "data.js"), `window.BUDDAH = ${JSON.stringify(got.data, null, 2)};\n`);
      console.log(`Shop copied from Supabase: ${got.data.products.length} products`);
    } else console.warn("Supabase is still empty: the shop shows the products in js/data.js until the first save in the admin.");
  } else console.warn("js/supabase-config.js is empty: the site will show the products saved in js/data.js and the admin won't work.");

  const { build, savedCopy } = require("../admin/build.js");
  console.log(JSON.stringify(build(savedCopy()).info)); // stops the deploy if the pages can't be built

  const out = path.join(ROOT, "public");
  fs.rmSync(out, { recursive: true, force: true });
  PUBLIC.forEach(p => fs.cpSync(path.join(ROOT, p), path.join(out, p), { recursive: true }));
  LIVE.forEach(p => fs.rmSync(path.join(out, p), { force: true }));
}
if (require.main === module) main().catch(e => { console.error("Deploy stopped: " + e.message); process.exit(1); });
