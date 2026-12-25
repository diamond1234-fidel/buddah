/* ==========================================================================
   Buddha the Plug: page builder for Google (SEO)
   --------------------------------------------------------------------------
   Turns the shop data into real HTML pages that Google can read without
   running any JavaScript:

     p/<name>.html          one page per product      ->  /p/iphone-14-pro
     <category>.html        one page per category     ->  /iphones, /macbooks …
     sell-or-swap.html      the sell / swap service   ->  /sell-or-swap
     sitemap.xml, robots.txt, js/routes.js
     index.html             title, description, Google business info, category links

   On the live site api/site.js calls build() with the data from Supabase, so
   pages follow the admin within about a minute. Nothing is written to disk.
   Run by hand (node admin/build.js) it writes the pages from js/data.js.
   ========================================================================== */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const rel = (...p) => path.join(ROOT, ...p);
const read = f => fs.readFileSync(rel(f), "utf8");

/* ---------- the drawings and the saved copy of the data, loaded as the browser does ---------- */
function runInWindow(file, key) {
  const win = {};
  vm.runInContext(read(file), vm.createContext({ window: win, Intl, console }), { filename: file });
  if (!win[key]) throw new Error(`Couldn't read ${file}`);
  return win[key];
}
const Art = runInWindow("js/art.js", "BuddahArt");
const V = require("../js/product-view.js");
const K = require("../js/devices.js");
const buildGuides = require("./guides.js");
const savedCopy = () => runInWindow("js/data.js", "BUDDAH"); // js/data.js: used when Supabase can't be reached

/* D = { shop, products, tradein, repairs }
   opts.version    goes in ?v= on css/js so browsers fetch new ones
   opts.updatedAt  when the shop was last saved;  opts.dates = { productId: when it changed }
   returns { files: Map("p/iphone-13.html" -> html), info } */
function build(D, opts = {}) {
// "18 pro max" with no brand is an Apple phone: fill that in so it lands in the right categories
D = { ...D, products: D.products.map(p => K.tidy(p, buildGuides.match)) };
const files = new Map();
const write = (f, s) => { files.set(f, s); };

const S = D.shop;
const SITE = String(S.siteUrl || "").replace(/\/+$/, "");
if (!/^https:\/\//.test(SITE)) throw new Error('Set "siteUrl" in Shop details (e.g. https://www.buddhatheplug.com)');
const NAME = (S.businessName || "Buddha the Plug").trim();
// the shop's own Google listing; a city typed in admin > Shop details replaces this address
const SHOP = { street: "Shop UPH 59, Emporium 6, Everyday Supermarket, Rumuokwuta Rd, Uniport", city: "Port Harcourt", state: "Rivers", zip: "500101",
  geo: { "@type": "GeoCoordinates", latitude: 4.8970541, longitude: 6.907809 }, map: "https://www.google.com/maps?cid=13968776557457788159" };
const AT = (S.city || "").trim() ? { street: (S.street || "").trim(), city: S.city.trim(), state: (S.state || "").trim(), map: S.googleProfile } : SHOP;
const CITY = AT.city, PLACE = CITY + (AT.state && AT.state.toLowerCase() !== CITY.toLowerCase() ? ", " + AT.state : "");
const IN = ` in ${CITY}`;
const money = V.moneyFmt(S);
const esc = V.esc;
const VER = opts.version || new Date().toISOString().replace(/\D/g, "").slice(0, 12);
const day = d => new Date(d || Date.now()).toISOString().slice(0, 10);
const products = D.products;
const ROUTES = V.routes(products);
const route = p => ROUTES[p.id];
const ctx = { S, Art, money, route };
const OG = `${SITE}/assets/og-image.png`;
const clip = (s, n) => { s = String(s).replace(/\s+/g, " ").trim(); return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…"; };
// Google shows about 60-65 characters of a title: keep the brand only when it fits
const fitTitle = main => (main + ` | ${NAME}`).length <= 65 ? `${main} | ${NAME}` : clip(main, 65);
const jsonld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;
const sameAs = [S.googleProfile, S.instagram && `https://instagram.com/${S.instagram}`, S.tiktok && `https://www.tiktok.com/@${S.tiktok}`].filter(Boolean);

/* the shop itself, on every page. Opening hours stay out until the owner confirms them. */
const store = { "@context": "https://schema.org", "@type": "ElectronicsStore", "@id": `${SITE}/#store`, name: NAME, url: `${SITE}/`,
  image: OG, logo: `${SITE}/assets/icon-512.png`, telephone: S.phoneLink, priceRange: "₦₦",
  address: { "@type": "PostalAddress", ...(AT.street ? { streetAddress: AT.street } : {}), addressLocality: AT.city, ...(AT.state ? { addressRegion: AT.state } : {}), ...(AT.zip ? { postalCode: AT.zip } : {}), addressCountry: "NG" },
  ...(AT.geo ? { geo: AT.geo } : {}), ...(AT.map ? { hasMap: AT.map } : {}), ...(sameAs.length ? { sameAs } : {}),
  parentOrganization: { "@type": "Organization", "@id": `${SITE}/#org`, name: NAME } };

/* ---------- shared <head> ---------- */
function head({ title, description, pathName, image, ld = [], noindex = false, type = "website" }) {
  const url = SITE + pathName;
  return `<!doctype html>
<html lang="en-NG">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(url)}">
  <meta name="robots" content="${noindex ? "noindex, follow" : "index, follow, max-image-preview:large"}">
  <meta property="og:type" content="${type}">
  <meta property="og:site_name" content="${esc(NAME)}">
  <meta property="og:locale" content="en_NG">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(url)}">
  <meta property="og:image" content="${esc(image || OG)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="color-scheme" content="light dark">
  <meta name="theme-color" content="#ffffff">
  <script>(function(){try{var m=localStorage.getItem("buddah.mode")||"light";var d=m==="dark"||(m==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.mode=d?"dark":"light"}catch(e){}})();</script>
  <link rel="icon" href="/favicon.ico" sizes="any">
  <link rel="icon" href="/assets/icon-48.png" sizes="48x48" type="image/png">
  <link rel="icon" href="/assets/icon-96.png" sizes="96x96" type="image/png">
  <link rel="icon" href="/assets/icon-192.png" sizes="192x192" type="image/png">
  <link rel="apple-touch-icon" href="/assets/icon-180.png">
  <link rel="manifest" href="/site.webmanifest">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600&family=Geist+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap">
  <link rel="stylesheet" href="/css/counter.css?v=${VER}">
  ${[...ld, store].map(jsonld).join("\n  ")}
</head>`;
}
const crumbsLd = items => ({ "@context": "https://schema.org", "@type": "BreadcrumbList",
  itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it[0], item: SITE + it[1] })) });
const crumbsHtml = items => `<nav class="crumbs" aria-label="Breadcrumb">${items.map((it, i) =>
  i === items.length - 1 ? `<b>${esc(it[0])}</b>` : `<a href="${it[1]}">${esc(it[0])}</a><span>/</span>`).join("")}</nav>`;
const ICONS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></symbol>
  <symbol id="i-minus" viewBox="0 0 24 24"><path d="M5 12h14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></symbol>
  <symbol id="i-share" viewBox="0 0 24 24"><path d="M12 15V4M8 8l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 11H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></symbol>
  <symbol id="i-swap" viewBox="0 0 24 24"><path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></symbol>
  <symbol id="i-check" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></symbol>
</defs></svg>`;
const scripts = list => list.map(s => `<script src="${s}?v=${VER}"></script>`).join("\n");

/* ---------- categories people actually search for ---------- */
const pre = p => p.condition === "pre-owned";
const CATEGORIES = [
  { slug: "iphones", name: "iPhones", h1: "iPhones for sale", test: p => p.category === "phones" && p.brand === "Apple",
    intro: `New and pre-owned iPhones${IN}, from the latest Pro Max to budget-friendly older models. Every pre-owned iPhone is checked by hand, signed out of the old owner's iCloud, network unlocked and wiped, with battery health listed.`,
    kw: "iPhone price, buy iPhone, pre-owned iPhone" },
  { slug: "samsung-phones", name: "Samsung phones", h1: "Samsung Galaxy phones for sale", test: p => p.category === "phones" && p.brand === "Samsung",
    intro: `Samsung Galaxy S, A and Ultra phones${IN}, new and pre-owned. Pre-owned Galaxy phones are checked, unlocked and wiped, with battery health listed.`,
    kw: "Samsung Galaxy price, buy Samsung phone" },
  { slug: "google-pixel", name: "Google Pixel", h1: "Google Pixel phones for sale", test: p => p.category === "phones" && p.brand === "Google",
    intro: `Google Pixel phones${IN}: clean Android and some of the best cameras on any phone.`, kw: "Google Pixel price" },
  { slug: "android-phones", name: "Android phones", h1: "Android phones for sale", test: p => p.category === "phones" && p.brand !== "Apple",
    intro: `Samsung, Google Pixel, Xiaomi, Redmi, OnePlus and more${IN}. New and pre-owned Android phones, all unlocked.`, kw: "Android phone price" },
  { slug: "pre-owned-phones", name: "Pre-owned phones", h1: "Pre-owned phones", test: p => p.category === "phones" && pre(p),
    intro: `Quality pre-owned iPhones and Android phones${IN} for less. Each one is checked by hand, signed out of the old owner's account, network unlocked and wiped, with its grade and battery health listed.`,
    kw: "used phone, pre-owned iPhone, fairly used phone" },
  { slug: "new-phones", name: "New phones", h1: "Brand new phones", test: p => p.category === "phones" && !pre(p),
    intro: `Brand new, sealed iPhones and Android phones${IN}.`, kw: "new phone price" },
  { slug: "macbooks", name: "MacBooks", h1: "MacBooks for sale", test: p => p.category === "laptops" && p.os === "mac",
    intro: `MacBook Air and MacBook Pro${IN}, new and pre-owned. Pre-owned MacBooks are checked, signed out of iCloud and wiped, with battery health listed.`,
    kw: "MacBook price, buy MacBook" },
  { slug: "laptops", name: "Laptops", h1: "Laptops for sale", test: p => p.category === "laptops",
    intro: `MacBooks and Windows laptops from Dell, HP and Lenovo${IN}, for school, office and creative work.`, kw: "laptop price, buy laptop" },
  { slug: "phone-accessories", name: "Accessories", h1: "Phone & laptop accessories", test: p => !["phones", "laptops"].includes(p.category),
    intro: `Chargers, cables, power banks, cases, screen protectors, earbuds and more${IN}.`, kw: "phone accessories" },
  { slug: "chargers-power-banks", name: "Chargers & power banks", h1: "Chargers, cables & power banks", test: p => p.category === "charging",
    intro: `Fast chargers, braided cables and power banks${IN}. For phones and laptops, and for power cuts.`, kw: "power bank, fast charger" },
  { slug: "phone-cases", name: "Cases & sleeves", h1: "Phone cases & laptop sleeves", test: p => p.category === "cases",
    intro: `Cases for iPhone, Samsung, Pixel and Redmi, and padded laptop sleeves${IN}.`, kw: "phone case" }
];
const built = CATEGORIES.map(c => ({ ...c, items: products.filter(c.test) }))
  .filter(c => c.items.filter(p => p.stock > 0).length >= 2); // no thin pages

function categoryPage(c) {
  const items = c.items.slice().sort((a, b) => (b.stock > 0) - (a.stock > 0) || b.price - a.price);
  const inStock = items.filter(p => p.stock > 0);
  const min = Math.min(...inStock.map(p => p.price)), max = Math.max(...inStock.map(p => p.price));
  const title = fitTitle(`${c.h1}${IN}, from ${money(min)}`);
  const description = clip(`${c.intro} ${inStock.length} in stock from ${money(min)}. Order on WhatsApp, collect or get it delivered.`, 158);
  const pathName = `/${c.slug}`;
  const others = built.filter(x => x.slug !== c.slug);
  const ld = [
    crumbsLd([["Home", "/"], [c.name, pathName]]),
    { "@context": "https://schema.org", "@type": "CollectionPage", name: c.h1, url: SITE + pathName, description,
      mainEntity: { "@type": "ItemList", numberOfItems: items.length,
        itemListElement: items.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: SITE + route(p), name: p.name })) } }
  ];
  return `${head({ title, description, pathName, ld })}
<body>
${ICONS}
<main id="top" class="page cat">
  <div class="wrap">
    ${crumbsHtml([["Home", "/"], [c.name, pathName]])}
    <header class="cat__head">
      <p class="label"><span>(${items.length})</span> ${esc(c.name)}</p>
      <h1 class="doc__title">${esc(c.h1)}${PLACE ? ` <em>in ${esc(PLACE)}</em>` : ""}</h1>
      <p class="doc__lede">${esc(c.intro)}</p>
      <p class="cat__meta">${inStock.length} in stock · ${money(min)}${max > min ? ` to ${money(max)}` : ""}</p>
    </header>
    <ul class="grid">${items.map((p, i) => V.card(p, ctx, i)).join("")}</ul>

    <section class="cat__why">
      <h2>Why buy ${esc(c.name.toLowerCase())} from ${esc(NAME)}</h2>
      <ul class="doc__list">
        <li>Every price is on the website. No "DM for price".</li>
        <li>Pre-owned devices are checked by hand, signed out of the old account, network unlocked and wiped.</li>
        ${S.warrantyMonths ? `<li>${S.warrantyMonths}-month warranty on pre-owned phones and laptops.</li>` : ""}
        <li>Swap your old device and pay only the difference.</li>
        <li>Order on WhatsApp and pay after we confirm, on collection or before delivery.</li>
      </ul>
    </section>

    <nav class="cat__more" aria-label="More categories">
      <h2>Shop more</h2>
      <div class="catlinks">${others.map(o => `<a href="/${o.slug}">${esc(o.name)} <small>${o.items.length}</small></a>`).join("")}<a href="/sell-or-swap">Sell or swap your device</a></div>
    </nav>
  </div>
</main>
<div class="toast" role="status" aria-live="polite" data-toast></div>
${scripts(["/js/data.js", "/js/page.js"])}
</body>
</html>
`;
}

/* ---------- one page per product ---------- */
function productPage(p) {
  const isPre = pre(p), out = p.stock <= 0;
  const cat = built.find(c => c.slug === (p.category === "phones" ? (p.brand === "Apple" ? "iphones" : p.brand === "Samsung" ? "samsung-phones" : p.brand === "Google" && built.some(c => c.slug === "google-pixel") ? "google-pixel" : "android-phones")
    : p.category === "laptops" ? (p.os === "mac" ? "macbooks" : "laptops") : "phone-accessories"))
    || built.find(c => c.test(p));
  const crumbs = [["Home", "/"], ...(cat ? [[cat.name, `/${cat.slug}`]] : []), [p.name, route(p)]];
  const cond = isPre ? `pre-owned, grade ${p.grade}${p.battery ? `, battery ${p.battery}%` : ""}` : "brand new, sealed";
  const named = `${p.name}${isPre ? " (Pre-owned)" : ""} price`, local = `${named}${IN}: ${money(p.price)}`;
  const title = fitTitle(local.length <= 65 ? local : `${named}: ${money(p.price)}`); // never cut the price off
  const description = clip(`${out ? "Sold out: " : ""}${p.name}, ${cond}, ${money(p.price)}${IN}. ${p.blurb || ""} Order on WhatsApp, collect or get it delivered, or swap your old device.`, 160);
  const images = V.hasPhotos(p) ? p.photos.map(x => V.abs(x)).map(x => /^https?:/.test(x) ? x : SITE + x) : [];
  const ld = [
    crumbsLd(crumbs),
    { "@context": "https://schema.org", "@type": "Product", name: p.name, sku: p.id, description: p.blurb || p.name,
      brand: { "@type": "Brand", name: p.brand }, category: V.CATS[p.category] || p.category,
      ...(images.length ? { image: images } : {}),
      offers: { "@type": "Offer", url: SITE + route(p), priceCurrency: S.currency.code, price: p.price,
        availability: out ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
        itemCondition: isPre ? "https://schema.org/UsedCondition" : "https://schema.org/NewCondition",
        seller: { "@type": "Organization", name: NAME } } }
  ];
  const rows = V.specRows(p);
  const rel = V.related(p, products);
  const cheapest = S.delivery.filter(d => d.price > 0).map(d => d.price);
  return `${head({ title, description, pathName: route(p), image: images[0], ld, type: "product" })}
<body data-product-id="${esc(p.id)}">
${ICONS}
<main id="top" class="page pp">
  <div class="wrap">
    ${crumbsHtml(crumbs)}
    <div class="pp__grid" data-pp-main>${V.main(p, ctx)}</div>
  </div>
  <section class="wrap pp__more">
    <div class="pp__cols">
      <div class="pp__block">
        <h2>${esc(p.name)} specifications</h2>
        <table class="doc__table pp__specs">${rows.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join("")}</table>
      </div>
      ${guides.guideFor(p) ? `<div class="pp__block"><h2>Know the ${esc(p.name)}</h2><p>Full specs, our score out of 10, buying tips and comparisons.</p><p><a class="textlink" href="${guides.guideFor(p)}">${esc(p.name)} guide</a></p></div>` : ""}
      ${p.inBox && p.inBox.length ? `<div class="pp__block"><h2>What's in the box</h2><ul class="doc__list">${p.inBox.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
    </div>
    <div class="pp__trust">
      <div><h3>Checked by hand</h3><p>${isPre ? "Signed out of the old owner's account, checked it isn't blacklisted or on finance, network unlocked and wiped." : "Sealed in the box, straight from the supplier."}</p></div>
      ${S.warrantyMonths ? `<div><h3>${S.warrantyMonths}-month warranty</h3><p>On pre-owned devices, for faults that appear on their own. New devices carry the maker's warranty.</p></div>` : ""}
      <div><h3>Delivery or collection</h3><p>Collect free from the shop${cheapest.length ? `, or delivery from ${money(Math.min(...cheapest))}` : ""}. We confirm the date on WhatsApp.</p></div>
      <div><h3>Pay after we confirm</h3><p>Nothing is paid on the website. We confirm on WhatsApp, then you pay on collection or by transfer before delivery.</p></div>
    </div>
    ${rel.length ? `<div class="pp__related">
      <div class="pp__relhead"><h2>You might also like</h2><a class="textlink" href="${cat ? `/${cat.slug}` : "/#shop"}">See all ${esc(cat ? cat.name : "products")}</a></div>
      <ul class="grid">${rel.map((x, i) => V.card(x, ctx, i)).join("")}</ul>
    </div>` : ""}
  </section>
</main>
<div class="toast" role="status" aria-live="polite" data-toast></div>
${scripts(["/js/data.js", "/js/art.js", "/js/devices.js", "/js/product-view.js", "/js/page.js", "/js/product.js"])}
</body>
</html>
`;
}

/* ---------- full catalogue: every product, grouped, with filters ---------- */
function catalogPage() {
  const pathName = "/catalog";
  const groups = Object.keys(K.KINDS).map(k => ({ key: k, name: K.KINDS[k], items: products.filter(p => K.kindOf(p) === k).sort((a, b) => (b.stock > 0) - (a.stock > 0) || b.price - a.price) })).filter(g => g.items.length);
  const inStock = products.filter(p => p.stock > 0).length;
  const title = fitTitle(`Catalogue: phones, laptops & accessories${IN}`);
  const description = clip(`Everything ${NAME} has${IN}: ${groups.map(g => g.name.toLowerCase()).join(", ")}. ${inStock} items in stock, every price listed. Order on WhatsApp.`, 158);
  const ld = [crumbsLd([["Home", "/"], ["Catalogue", pathName]]),
    { "@context": "https://schema.org", "@type": "CollectionPage", name: "Catalogue", url: SITE + pathName, description,
      mainEntity: { "@type": "ItemList", numberOfItems: products.length, itemListElement: products.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: SITE + route(p), name: p.name })) } }];
  return `${head({ title, description, pathName, ld })}
<body>
${ICONS}
<main id="top" class="page cat catalog">
  <div class="wrap">
    ${crumbsHtml([["Home", "/"], ["Catalogue", pathName]])}
    <header class="cat__head">
      <p class="label"><span>(${products.length})</span> Catalogue</p>
      <h1 class="doc__title">Everything <em>on the shelf.</em></h1>
      <p class="doc__lede">Every phone, laptop and accessory we have${IN}, with prices. ${inStock} in stock right now.</p>
    </header>
    <div class="catalog__bar">
      <label class="search"><span class="sr">Search the catalogue</span><input type="search" placeholder="Search iPhone 13, MacBook, charger" data-cat-q autocomplete="off"></label>
      <div class="seg" role="group" aria-label="Condition" data-cat-cond>
        <button type="button" class="is-on" data-val="all">All</button><button type="button" data-val="new">New</button><button type="button" data-val="pre-owned">Pre-owned</button>
      </div>
      <label class="toggle"><input type="checkbox" data-cat-stock><span class="toggle__ui"></span> In stock only</label>
    </div>
    <nav class="catlinks catalog__jump" aria-label="Jump to section">${groups.map(g => `<a href="#${g.key}">${esc(g.name)} <small>${g.items.length}</small></a>`).join("")}</nav>
    ${groups.map(g => `<section class="catalog__group" id="${g.key}" data-group>
      <div class="catalog__ghead"><h2>${esc(g.name)}</h2>${(() => { const slug = { iphones: "iphones", samsung: "samsung-phones", google: "google-pixel", macbooks: "macbooks", laptops: "laptops", cases: "phone-cases", charging: "chargers-power-banks" }[g.key]; return slug && built.some(c => c.slug === slug) ? `<a class="textlink" href="/${slug}">View page</a>` : ""; })()}</div>
      <ul class="grid">${g.items.map((p, i) => V.card(p, ctx, i).replace('<li class="card"', `<li class="card" data-name="${esc((p.name + " " + p.brand + " " + (p.specs || "")).toLowerCase())}" data-cond="${p.condition}" data-stock="${p.stock > 0 ? 1 : 0}"`)).join("")}</ul>
    </section>`).join("")}
    <p class="catalog__none" data-cat-none hidden>Nothing matches. <a href="/#shop">Ask us on WhatsApp</a> and we'll find it.</p>
  </div>
</main>
${scripts(["/js/data.js", "/js/page.js", "/js/catalog.js"])}
</body>
</html>
`;
}

/* ---------- sell / swap landing page ---------- */
function sellPage() {
  const pathName = "/sell-or-swap";
  const models = D.tradein.models.map(m => m.name);
  const title = fitTitle(`Sell or swap your iPhone, Samsung or MacBook${IN}`);
  const description = clip(`Sell your phone or laptop for cash${IN}, or swap it towards a newer one and pay only the difference. Get an instant estimate online, then bring it in.`, 158);
  return `${head({ title, description, pathName, ld: [crumbsLd([["Home", "/"], ["Sell or swap", pathName]])] })}
<body>
${ICONS}
<main id="top" class="page">
  <article class="doc wrap">
    ${crumbsHtml([["Home", "/"], ["Sell or swap", pathName]])}
    <header class="doc__head">
      <p class="label"><span>(S)</span> Sell or swap</p>
      <h1 class="doc__title">Sell your phone for cash, <em>or swap it up${PLACE ? ` in ${esc(PLACE)}` : ""}.</em></h1>
      <p class="doc__lede">Bring us the iPhone, Samsung, Pixel or laptop you no longer use. Take cash, or put its value towards anything in the shop and pay only the difference.</p>
      <div class="doc__btns"><a class="btn btn--ink" href="/#swap"><span>Get an instant estimate</span><svg class="ic"><use href="#i-arrow"/></svg></a></div>
    </header>
    <section>
      <h2>How it works</h2>
      <ol class="doc__list">
        <li>Get a rough value with the estimate tool, or message us on WhatsApp with the model and condition.</li>
        <li>Bring the device in with photo ID, signed out of iCloud or Google.</li>
        <li>We check it and make you a final offer.</li>
        <li>Take cash, or swap it for something in the shop and pay the difference.</li>
      </ol>
    </section>
    <section>
      <h2>Devices we buy and swap</h2>
      <p>${esc(models.join(", "))}, and more. Not on the list? Ask us.</p>
    </section>
    <section>
      <h2>Before you come in</h2>
      <ul class="doc__list">
        <li>Back up your photos and contacts.</li>
        <li>Sign out of iCloud or Google and turn off Find My.</li>
        <li>Bring photo ID and, if you have them, the box and charger.</li>
      </ul>
    </section>
  </article>
</main>
${scripts(["/js/data.js", "/js/page.js"])}
</body>
</html>
`;
}

/* ---------- homepage: title, description, business info, category links ---------- */
function patchIndex() {
  let html = read("index.html");
  const title = fitTitle(`iPhones, Samsung & Laptops${IN}`);
  const description = clip(`New and pre-owned iPhones, Samsung Galaxy, Google Pixel, MacBooks and laptops${IN}, plus chargers, power banks and cases. Every price online. Sell or swap your old phone. Order on WhatsApp.`, 160);
  const ld = [
    { "@context": "https://schema.org", "@type": "WebSite", "@id": `${SITE}/#website`, name: NAME, alternateName: ["Buddha Plug", "Buddha the Plug"].filter(n => n !== NAME), url: `${SITE}/` },
    { "@context": "https://schema.org", "@type": "Organization", "@id": `${SITE}/#org`, name: NAME, url: `${SITE}/`,
      logo: { "@type": "ImageObject", url: `${SITE}/assets/icon-512.png`, width: 512, height: 512 },
      image: OG, telephone: S.phoneLink, ...(sameAs.length ? { sameAs } : {}) }
  ];
  ld.push(store);
  const block = `<!--seo:start (written by admin/build.js, don't edit by hand) -->
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${SITE}/">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${esc(NAME)}">
  <meta property="og:locale" content="en_NG">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${SITE}/">
  <meta property="og:image" content="${OG}">
  <meta name="twitter:card" content="summary_large_image">
  ${ld.map(jsonld).join("\n  ")}
  <!--seo:end-->`;
  html = html.replace(/<!--seo:start[\s\S]*?<!--seo:end-->/, block);
  const cats = `<!--cats:start (written by admin/build.js) -->
    <nav class="catlinks" aria-label="Shop by category">${built.map(c => `<a href="/${c.slug}">${esc(c.name)} <small>${c.items.length}</small></a>`).join("")}<a href="/sell-or-swap">Sell or swap</a><a href="/guides">Phone & MacBook guides</a></nav>
    <!--cats:end-->`;
  html = html.replace(/<!--cats:start[\s\S]*?<!--cats:end-->/, cats);
  html = html.replace(/\?v=\w+/g, `?v=${VER}`);
  write("index.html", html);
}

/* About / Policies: keep out of Google until the dashed placeholder boxes are filled */
function patchContentPage(file, pathName) {
  let html = read(file);
  const draft = /class="todo"/.test(html);
  html = html.replace(/\s*<meta name="robots"[^>]*>/, "").replace(/\s*<link rel="canonical"[^>]*>/, "");
  html = html.replace(/\s*<!--store-->.*(?=\n)/, "").replace("</head>", () => `  <!--store-->${jsonld(store)}\n</head>`);
  html = html.replace(/(<meta name="description"[^>]*>)/, `$1\n  <link rel="canonical" href="${SITE}${pathName}">\n  <meta name="robots" content="${draft ? "noindex, follow" : "index, follow"}">`);
  html = html.replace(/\?v=\w+/g, `?v=${VER}`);
  write(file, html);
  return !draft;
}

/* ---------- write everything ---------- */
// device guides + comparisons (admin/guides.js); written first so product pages can link to them
const guides = buildGuides({ esc, write, SITE, NAME, S, Art, money, products, route, head, crumbsHtml, crumbsLd, fitTitle, clip, IN, ICONS, scripts });
products.forEach(p => write(`p${route(p).slice(2)}.html`, productPage(p)));
built.forEach(c => write(`${c.slug}.html`, categoryPage(c)));
write("sell-or-swap.html", sellPage());
write("catalog.html", catalogPage());
// routes for the shop's JavaScript (share links, "See full details")
write("js/routes.js", `/* written by admin/build.js */\nwindow.BUDDAH_ROUTES = ${JSON.stringify(ROUTES)};\n`);
patchIndex();
const pages = [["about.html", "/about"], ["policies.html", "/policies"]].filter(([f, p]) => patchContentPage(f, p)).map(x => x[1]);

// sitemap + robots
// lastmod is only given where we really know when the page changed
const changed = day(opts.updatedAt), dates = opts.dates || {};
const urls = [...["/", "/catalog", ...built.map(c => `/${c.slug}`)].map(u => [u, changed]), ["/sell-or-swap"], ...pages.map(u => [u]),
  ...products.map(p => [route(p), dates[p.id] ? day(dates[p.id]) : changed]), ...guides.urls.map(u => [u])];
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([u, d]) => `  <url><loc>${SITE}${u}</loc>${d ? `<lastmod>${d}</lastmod>` : ""}</url>`).join("\n")}
</urlset>
`);
write("robots.txt", `User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${SITE}/sitemap.xml\n`);

write("js/data.js", `/* the shop data (from Supabase) */\nwindow.BUDDAH = ${JSON.stringify(D)};\n`);
return { files, info: { ok: true, guides: guides.urls.length, products: products.length, categories: built.map(c => c.slug), pages: urls.length, city: CITY } };
} // build

module.exports = { build, savedCopy };

/* ---------- by hand: write the pages next to the site's own files ---------- */
if (require.main === module) {
  const { files, info } = build(savedCopy());
  files.delete("js/data.js"); // that's what we just read
  ["p", "guides", "compare"].forEach(dir => {
    if (fs.existsSync(rel(dir))) fs.readdirSync(rel(dir)).forEach(f => { if (f.endsWith(".html") && !files.has(`${dir}/${f}`)) fs.unlinkSync(rel(dir, f)); });
  });
  files.forEach((s, f) => { fs.mkdirSync(path.dirname(rel(f)), { recursive: true }); fs.writeFileSync(rel(f), s); });
  console.log(JSON.stringify(info));
}
