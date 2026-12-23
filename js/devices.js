/* ==========================================================================
   Buddha the Plug: categories and device names, shared by the admin, the shop
   and the page builder, so all three always agree.

   - KINDS: the categories people see. The database only stores "phones" or
     "laptops" plus the brand, so iPhones, Samsung, MacBooks... are worked out here.
   - matcher: understands short names. "18 pro max", "iphone18 promax 256gb" and
     "iPhone 18 Pro Max (black)" are all the iPhone 18 Pro Max. When a name could
     be two devices it answers "don't know" instead of guessing.
   ========================================================================== */
(function (root) {
  "use strict";

  const KINDS = {
    iphones: "iPhones", samsung: "Samsung phones", google: "Google Pixel phones", otherphones: "Other phones",
    macbooks: "MacBooks", laptops: "Laptops",
    cases: "Cases & sleeves", charging: "Chargers & power", audio: "Audio", protection: "Screen protection", wearables: "Wearables"
  };
  const PHONE_BRAND = { iphones: "Apple", samsung: "Samsung", google: "Google" };
  const FAMILY_KIND = { iphone: "iphones", samsung: "samsung", pixel: "google", macbook: "macbooks" };
  // people type "iphone" or "galaxy" as the brand: read those as Apple and Samsung
  const brandName = b => {
    b = String(b || "").trim();
    return /^(apple|i\s?phones?|mac\s?books?|ios|apple i\s?phones?|apple mac\s?books?)$/i.test(b) ? "Apple" : /^(samsung|galaxy|samsung galaxy)$/i.test(b) ? "Samsung" : /^(google|pixel|google pixel)$/i.test(b) ? "Google" : b;
  };
  const big = b => ["Apple", "Samsung", "Google"].includes(brandName(b));
  const same = (a, b) => brandName(a).toLowerCase() === b.toLowerCase();

  function kindOf(p) {
    if (p.category === "phones") return Object.keys(PHONE_BRAND).find(k => same(p.brand, PHONE_BRAND[k])) || "otherphones";
    if (p.category === "laptops") return p.os === "mac" ? "macbooks" : "laptops";
    return p.category;
  }
  function setKind(p, kind) {
    if (PHONE_BRAND[kind]) { p.category = "phones"; p.brand = PHONE_BRAND[kind]; delete p.os; }
    else if (kind === "otherphones") { p.category = "phones"; if (big(p.brand)) p.brand = ""; delete p.os; }
    else if (kind === "macbooks") { p.category = "laptops"; p.brand = "Apple"; p.os = "mac"; }
    else if (kind === "laptops") { p.category = "laptops"; if (p.os === "mac") { p.os = "windows"; if (same(p.brand, "Apple")) p.brand = ""; } }
    else { p.category = kind; delete p.os; }
    return p;
  }

  /* other makers, so "Redmi Note 13 Pro" is never taken for an iPhone 13 Pro */
  const MAKERS = [
    [/\b(xiaomi|redmi|poco)\b/i, "Xiaomi", "otherphones"], [/\bone\s?plus\b/i, "OnePlus", "otherphones"], [/\btecno\b/i, "Tecno", "otherphones"],
    [/\binfinix\b/i, "Infinix", "otherphones"], [/\bitel\b/i, "itel", "otherphones"], [/\boppo\b/i, "Oppo", "otherphones"], [/\bvivo\b/i, "Vivo", "otherphones"],
    [/\brealme\b/i, "Realme", "otherphones"], [/\bhuawei\b/i, "Huawei", "otherphones"], [/\bhonor\b/i, "Honor", "otherphones"], [/\bnokia\b/i, "Nokia", "otherphones"],
    [/\b(motorola|moto)\b/i, "Motorola", "otherphones"], [/\bnothing phone\b/i, "Nothing", "otherphones"], [/\bsony|xperia\b/i, "Sony", "otherphones"],
    [/\b(dell|xps|latitude|inspiron)\b/i, "Dell", "laptops"], [/\b(hp|elitebook|probook|pavilion)\b/i, "HP", "laptops"], [/\b(lenovo|thinkpad|ideapad)\b/i, "Lenovo", "laptops"],
    [/\basus\b/i, "Asus", "laptops"], [/\bacer\b/i, "Acer", "laptops"], [/\bmicrosoft surface|surface (pro|laptop|go)\b/i, "Microsoft", "laptops"]
  ];
  function maker(name) { const m = MAKERS.find(x => x[0].test(name)); return m ? { brand: m[1], kind: m[2] } : null; }

  /* ---------- names ---------- */
  const tokens = s => String(s || "").toLowerCase()
    .replace(/\+/g, " plus ").replace(/(\d)\s*pm\b/g, "$1 pro max").replace(/pro\s*max/g, "pro max").replace(/generation/g, "gen")
    .replace(/\b\d+\s?(gb|tb)\b|\b(64|128|256|512)\b/g, " ")
    .replace(/\b(samsung|google|apple|brand new|new|pre-?owned|uk used|used|unlocked|copy|dual sim|esim)\b/g, " ")
    .replace(/-?\s?inch\b|["”″]/g, " ").replace(/[^a-z0-9]+/g, " ").trim().split(/\s+/).filter(Boolean);
  const noYear = t => t.filter(x => !/^20\d\d$/.test(x));
  const FAMILY = /^(iphone|galaxy|pixel|macbook)/;
  // if one of these is left over after the device name, it's a different thing
  const DIFFERENT = /^(pro|max|plus|ultra|mini|fe|air|lite|edge|neo|duo|fold|flip|note|se|xl|xr|xs|x|e|a|s|c|gen|oled|case|cases|cover|pouch|glass|screen|protector|charger|cable|sleeve|battery|strap|for|and|or|range|series)$|\d/;
  const EXTRA = { // other ways people write a few names
    "iphone-se-2": ["iphone se 2", "iphone se 2020"], "iphone-se-3": ["iphone se 3", "iphone se 2022"], "iphone-x": ["iphone 10"]
  };

  /* list: [{ id, family: "iphone" | "samsung" | "pixel" | "macbook", names: [...] }] */
  function matcher(list) {
    const exact = new Map(), loose = new Map();
    const add = (map, key, d) => { if (!key) return; const had = map.get(key); if (had === undefined) map.set(key, d); else if (had !== d) map.set(key, null); };
    const sure = [], guess = [];
    list.forEach(d => {
      const all = [...new Set(d.names.filter(Boolean))], extra = EXTRA[d.id] || [];
      all.forEach(n => {
        const t = tokens(n), last = t.join("");
        sure.push([last, d]);
        if (d.family === "macbook") {
          sure.push([noYear(t).join(""), d]);
          const chip = /\((M\d) Pro \/ M\d Max/i.exec(n), short = all.find(x => /pro$/i.test(x));
          if (chip && short) guess.push([tokens(short.replace(/pro$/i, "Max")).join(""), d]);
        }
        if (t.includes("5g")) guess.push([t.filter(x => x !== "5g").join(""), d]);
        if (t[1] === "z") guess.push([t.filter(x => x !== "z").join(""), d]);
      });
      extra.forEach(n => guess.push([tokens(n).join(""), d]));
    });
    sure.forEach(([k, d]) => add(exact, k, d));
    const certain = new Set(exact.keys()), extraKeys = new Map();
    guess.forEach(([k, d]) => { if (!certain.has(k)) add(extraKeys, k, d); });
    extraKeys.forEach((d, k) => exact.set(k, d));
    // the same names without "iPhone", "Galaxy"...: kept as lists, because "8" is both an iPhone and a Pixel
    exact.forEach((d, k) => { if (!d) return; const s = k.replace(FAMILY, ""); if (s && s !== k) loose.set(s, (loose.get(s) || []).concat(d)); });

    const cache = new Map();
    function find(name, brand, category) {
      if (category && category !== "phones" && category !== "laptops") return null;
      if (maker(name)) return null;
      const own = !String(brand || "").trim() || same(brand, "Buddha the Plug");
      if (!own && !big(brand)) return null;
      const fits = d => (own || (same(brand, "Apple") ? d.family === "iphone" || d.family === "macbook" : same(brand, "Samsung") ? d.family === "samsung" : d.family === "pixel"))
        && (!category || (category === "laptops") === (d.family === "macbook"));
      const lookup = t => {
        const k = t.join(""); if (!k) return null;
        if (exact.has(k)) return exact.get(k);
        if (FAMILY.test(k)) return null;
        const c = [...new Set((loose.get(k) || []).filter(fits))];
        return c.length === 1 ? c[0] : null;
      };
      for (const t of [tokens(name), noYear(tokens(name)), tokens(name).filter(x => x !== "5g")]) {
        // whole name first, then without extra words at the end ("iPhone 17 Pro Max cosmic orange")
        for (let n = t.length; n > 0; n--) {
          if (n < t.length && DIFFERENT.test(t[n])) break;
          const d = lookup(t.slice(0, n)); if (d) return d;
        }
      }
      return null;
    }
    return (name, brand, category) => {
      const key = [name, brand, category].join("\n");
      if (!cache.has(key)) { if (cache.size > 2000) cache.clear(); cache.set(key, find(String(name || ""), brand, category)); }
      return cache.get(key);
    };
  }

  /* fills in what the name already says: "18 pro max" with no brand is an Apple phone */
  function tidy(p, match) {
    const q = { ...p };
    if (q.category !== "phones" && q.category !== "laptops") return q;
    q.brand = brandName(q.brand);
    const blank = !String(q.brand || "").trim() || same(q.brand, "Buddha the Plug");
    const d = match(q.name, q.brand, q.category), m = maker(q.name);
    if (blank && d && d.family !== "macbook") q.brand = PHONE_BRAND[FAMILY_KIND[d.family]];
    else if (blank && q.category === "phones" && /\biphone/i.test(q.name)) q.brand = "Apple";
    else if (blank && q.category === "phones" && /\b(samsung|galaxy)\b/i.test(q.name)) q.brand = "Samsung";
    else if (blank && q.category === "phones" && /\bpixel\b/i.test(q.name)) q.brand = "Google";
    else if (blank && m) q.brand = m.brand;
    if (q.category === "laptops" && ((d && d.family === "macbook") || /\bmacbook\b/i.test(q.name))) { q.os = "mac"; if (blank) q.brand = "Apple"; }
    return q;
  }

  const api = { KINDS, brandName, PHONE_BRAND, FAMILY_KIND, kindOf, setKind, maker, matcher, tidy, tokens };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.BuddahDevices = api;
})(typeof window !== "undefined" ? window : globalThis);
