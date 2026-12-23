/* Writes supabase/2-data.sql from js/data.js (the products and settings you have now).
   Run from the site folder:  node supabase/make-seed.js */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.resolve(__dirname, "..");
const win = {};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, "js", "data.js"), "utf8"), { window: win });
const { products, shop, tradein, repairs } = win.BUDDAH;
const json = o => {
  const s = JSON.stringify(o, null, 1);
  if (s.includes("$buddah$")) throw new Error("Unexpected text in the data");
  return `$buddah$${s}$buddah$::json`;
};
fs.writeFileSync(path.join(__dirname, "2-data.sql"), `-- ============================================================================
-- BUDDHA THE PLUG: YOUR PRODUCTS AND SETTINGS (run this second)
-- Copies the ${products.length} products and all settings into Supabase.
-- It only works while the shop is empty, so running it again can't wipe your work.
-- ============================================================================
do $do$
begin
  if exists (select 1 from public.products) or exists (select 1 from public.site_settings) then
    raise exception 'The shop already has data, so nothing was changed.';
  end if;
  perform private.apply_shop(
${json(products)},
${json({ shop, tradein, repairs })}
  );
  update public.shop_state set revision = revision + 1, updated_at = now() where id = 1;
end
$do$;

select count(*) || ' products copied. Next: run 3-add-admin.sql' as result from public.products;
`);
console.log(`supabase/2-data.sql written (${products.length} products)`);
