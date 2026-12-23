/* ==========================================================================
   Device guides & comparisons (SEO). Called by admin/build.js.
     /guides                      hub: every device by brand
     /guides/<device>             specs, our score, buyer's tips, where to buy
     /compare/<a>-vs-<b>[-vs-c]   side-by-side with scores (same brand only)
     /guides/how-we-score         the scoring formulas, in the open
   Each brand has its own data file (admin/devices/) and its own profile
   below: scoring, spec table, buying checks and FAQs. Scores are relative
   within a brand, because Apple and Samsung publish different battery
   figures, so an iPhone score and a Galaxy score aren't comparable.
   ========================================================================== */
"use strict";
const IPHONES = require("./devices/iphone.js").map(d => ({ brand: "Apple", ...d }));
const GALAXIES = require("./devices/samsung.js").map(d => ({ brand: "Samsung", ...d }));
const PIXELS = require("./devices/pixel.js").map(d => ({ brand: "Google", ...d }));
const MACBOOKS = require("./devices/macbook.js").map(d => ({ ...d, brand: "MacBook" }));

const MONTHS = ["", "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const NOW = new Date();
const THIS_YEAR = NOW.getFullYear();

// Comparison pages people search for. Same brand only. Add more here.
const COMPARISONS = [
  ["iphone-11", "iphone-12", "iphone-13"],
  ["iphone-13", "iphone-14", "iphone-15"],
  ["iphone-15", "iphone-16", "iphone-17"],
  ["iphone-16e", "iphone-17e", "iphone-17"],
  ["iphone-12-pro-max", "iphone-13-pro-max", "iphone-14-pro-max"],
  ["iphone-14-pro", "iphone-15-pro", "iphone-16-pro"],
  ["iphone-15-pro-max", "iphone-16-pro-max", "iphone-17-pro-max"],
  ["iphone-17-pro", "iphone-17-pro-max", "iphone-18-pro"],
  ["iphone-17-pro-max", "iphone-18-pro-max"],
  ["iphone-air", "iphone-17", "iphone-17-pro"],
  ["iphone-18-pro-max", "iphone-duo"],
  ["iphone-13", "iphone-13-pro"],
  ["iphone-14", "iphone-14-plus", "iphone-15-plus"],
  ["iphone-se-3", "iphone-13-mini", "iphone-16e"],
  ["iphone-6s", "iphone-7", "iphone-8"],
  ["iphone-8", "iphone-x", "iphone-xr"],
  ["iphone-xr", "iphone-xs", "iphone-11"],
  ["iphone-x", "iphone-xs", "iphone-xs-max"],
  ["iphone-7-plus", "iphone-8-plus"],
  ["iphone-se-1", "iphone-se-2", "iphone-se-3"],
  ["iphone-xs-max", "iphone-11-pro-max"],
  ["galaxy-s20", "galaxy-s21", "galaxy-s22"],
  ["galaxy-s10", "galaxy-s20"],
  ["galaxy-s20-ultra", "galaxy-s21-ultra", "galaxy-s22-ultra"],
  ["galaxy-s20-fe", "galaxy-s21-fe", "galaxy-s23-fe"],
  ["galaxy-note10-plus", "galaxy-note20-ultra"],
  ["galaxy-z-fold3", "galaxy-z-fold4", "galaxy-z-fold5"],
  ["galaxy-z-flip3", "galaxy-z-flip4", "galaxy-z-flip5"],
  ["galaxy-a34", "galaxy-a54", "galaxy-a55"],
  ["galaxy-a14", "galaxy-a15", "galaxy-a16"],
  ["galaxy-s24-ultra", "galaxy-s25-ultra", "galaxy-s26-ultra"],
  ["galaxy-s22-ultra", "galaxy-s23-ultra", "galaxy-s24-ultra"],
  ["galaxy-s21-ultra", "galaxy-s22-ultra", "galaxy-note20-ultra"],
  ["galaxy-s23", "galaxy-s24", "galaxy-s25"],
  ["galaxy-s25", "galaxy-s26"],
  ["galaxy-s26", "galaxy-s26-plus", "galaxy-s26-ultra"],
  ["galaxy-s24-fe", "galaxy-s25-fe", "galaxy-s25"],
  ["galaxy-s25-edge", "galaxy-s25-plus"],
  ["galaxy-z-fold6", "galaxy-z-fold7", "galaxy-z-fold8"],
  ["galaxy-z-fold8", "galaxy-z-fold8-ultra"],
  ["galaxy-z-flip6", "galaxy-z-flip7", "galaxy-z-flip8"],
  ["galaxy-z-flip7", "galaxy-z-flip7-fe"],
  ["galaxy-a15", "galaxy-a16", "galaxy-a17"],
  ["galaxy-a35", "galaxy-a55", "galaxy-a56"],
  ["galaxy-a26", "galaxy-a36", "galaxy-a56"],
  ["galaxy-a36", "galaxy-a37", "galaxy-a57"],
  ["pixel-11", "pixel-11-pro", "pixel-11-pro-xl"],
  ["pixel-10", "pixel-11"],
  ["pixel-8", "pixel-9", "pixel-10"],
  ["pixel-6", "pixel-7", "pixel-8"],
  ["pixel-9-pro", "pixel-10-pro", "pixel-11-pro"],
  ["pixel-8a", "pixel-9a", "pixel-10a"],
  ["pixel-7", "pixel-7a", "pixel-8a"],
  ["pixel-9-pro-fold", "pixel-10-pro-fold", "pixel-11-pro-fold"],
  ["macbook-air-m1", "macbook-air-13-m2", "macbook-air-13-m3"],
  ["macbook-air-13-m3", "macbook-air-13-m4", "macbook-air-13-m5"],
  ["macbook-air-13-m4", "macbook-air-15-m4"],
  ["macbook-neo", "macbook-air-m1", "macbook-air-13-m5"],
  ["macbook-air-13-m5", "macbook-pro-14-m5", "macbook-pro-14-m6"],
  ["macbook-air-m1", "macbook-pro-13-m1"],
  ["macbook-pro-14-m1-pro", "macbook-pro-14-m2-pro", "macbook-pro-14-m3-pro"],
  ["macbook-pro-14-m3-pro", "macbook-pro-14-m4-pro", "macbook-pro-14-m5-pro"],
  ["macbook-pro-14-m5-pro", "macbook-pro-14-oled"],
  ["macbook-pro-16-m4-pro", "macbook-pro-16-m5-pro", "macbook-pro-16-oled"],
  ["macbook-pro-14-m4-pro", "macbook-pro-16-m4-pro"],
  ["macbook-pro-16-m1-pro", "macbook-pro-16-m2-pro", "macbook-pro-16-m3-pro"]
];

const r1 = n => Math.round(n * 10) / 10;
const clamp = n => Math.max(0, Math.min(10, n));
const LABELS = { performance: "Performance", camera: "Camera", battery: "Battery", display: "Display", updates: "Updates left" };
const overall = s => { s.overall = r1(s.performance * .25 + s.camera * .25 + s.battery * .2 + s.display * .15 + s.updates * .15); return s; };
const round = o => overall({ performance: r1(clamp(o.perf)), camera: r1(clamp(o.cam)), battery: r1(clamp(o.bat)), display: r1(clamp(o.disp)), updates: r1(clamp(o.upd)) });
const gb = n => n >= 1024 ? `${n / 1024}TB` : `${n}GB`;
const list = a => a.length < 3 ? a.join(" or ") : `${a.slice(0, -1).join(", ")} or ${a[a.length - 1]}`;

/* ==========================================================================
   Apple (iPhone)
   ========================================================================== */
const A_CHIP = {
  "Samsung S5L8900": 0.1, "Samsung ARM (412 MHz)": 0.1, "Samsung S5PC100": 0.15, A4: 0.2, A5: 0.3, A6: 0.5, A7: 0.7, A8: 1, A9: 1.5, A10: 2, A11: 2.6, A12: 3.2,
  A13: 4, A14: 5, A15: 6, A16: 7, "A17 Pro": 7.8, A18: 8.2, "A18 Pro": 8.6, A19: 9, "A19 Pro": 9.4, A20: 9.6, "A20 Pro": 10
};
// older iPhones that Apple no longer updates carry finalOS ("iOS 16"); WhatsApp needs iOS 15.5 or later (since 30 November 2026)
const LEGACY = d => !!d.finalOS;
const osNum = d => +(d.finalOS.match(/\d+/) || [0])[0];
const waText = d => !LEGACY(d) ? "Yes" : osNum(d) >= 15 ? "Yes, on iOS 15.5 or later" : "No";
const waPara = d => osNum(d) >= 15
  ? `It can still run WhatsApp, which needs iOS 15.5 or later since 30 November 2026, so make sure it's fully updated to ${d.finalOS}.`
  : `It can't run WhatsApp: since 30 November 2026 WhatsApp needs iOS 15.5 or later, and the ${d.name} stopped at ${d.finalOS}.`;
const apple = {
  key: "iphone", label: "iPhone", scope: "iPhone", full: d => d.name,
  scores(d) {
    const key = A_CHIP[d.chip] !== undefined ? d.chip : (d.chip.match(/^A\d+( Pro)?/) || [""])[0];
    if (A_CHIP[key] === undefined) throw new Error(`guides.js: no performance tier for iPhone chip "${d.chip}" (${d.id})`);
    let perf = A_CHIP[key];
    if (/5-core GPU/.test(d.chip)) perf += 0.2;
    if (/4-core GPU/.test(d.chip)) perf -= 0.2;
    const c = d.cams;
    let cam = c.main >= 48 ? 5 : c.main >= 12 ? 3.5 : c.main >= 8 ? 2.5 : c.main >= 5 ? 1.8 : c.main >= 3 ? 1.2 : 1;
    if (c.uw) cam += c.uw >= 48 ? 2 : 1.5;
    if (c.tele) cam += c.zoom >= 4 ? 2.5 : c.zoom >= 3 ? 1.8 : 1.2;
    else if (c.crop2x) cam += 0.5;
    if (c.lidar) cam += 0.5;
    if (c.varAperture) cam += 0.5;
    if (d.front >= 18) cam += 0.3;
    const bat = d.video / 4.5;
    let disp = 2 + (/OLED/.test(d.display.panel) ? 3 : 1);
    if (d.display.hz >= 120) disp += 2;
    if (d.display.aod) disp += 1;
    disp += d.display.nits >= 3000 ? 1.5 : d.display.nits >= 2000 ? 1 : 0;
    if (d.display.size >= 6.7) disp += 0.5;
    if (d.foldable) disp += 1;
    const age = (THIS_YEAR + NOW.getMonth() / 12) - (d.year + (d.month - 1) / 12);
    return round({ perf, cam, bat, disp, upd: LEGACY(d) ? 0 : 10 - age * 1.4 });
  },
  camText(d) {
    const c = d.cams, parts = [`${c.main}MP ${LEGACY(d) && !c.tele ? "camera" : "main"}`];
    if (c.uw) parts.push(`${c.uw}MP ultra-wide`);
    if (c.tele) parts.push(`${c.tele}MP ${c.zoom}x telephoto${c.zoomQ ? ` (${c.zoomQ}x optical-quality)` : ""}`);
    else if (c.crop2x) parts.push("2x optical-quality crop");
    return parts.join(" + ");
  },
  chipText: d => d.chip,
  updatesUntil: d => d.year + 7,
  metaLine: (d, ct) => `${d.chip}, ${d.display.size}-inch ${d.display.hz}Hz screen, ${ct}, up to ${d.video}h video`,
  listMeta: d => `${d.chip} · ${d.display.size}"`,
  specGroups(d, ct, released) {
    const L = LEGACY(d), g = rows => rows.filter(r => r && r[1] !== undefined && r[1] !== null && r[1] !== "");
    return [
      ["General", g([["Released", released], ["Weight", `${d.weight} g`], ["Water resistance", d.ip || "No rating"], ["Colours", d.colours.map(c => c[0]).join(", ")]])],
      ["Display", g([["Screen", d.foldable ? `${d.display.size}-inch inside, ${d.display.outer}-inch outside` : `${d.display.size}-inch`], ["Type", d.display.panel],
        ["Refresh rate", `${d.display.hz}Hz${d.display.hz >= 120 ? " (ProMotion)" : ""}`], !L && ["Always-On", d.display.aod ? "Yes" : "No"], ["Peak brightness", d.display.nits ? `${d.display.nits} nits` : null],
        !L && ["Dynamic Island", d.island ? "Yes" : "No"]])],
      ["Performance", g([["Chip", d.chip], ["Storage options", d.storage.map(gb).join(", ")], !L && ["Apple Intelligence", /A1[89]|A20|A17 Pro/.test(d.chip) ? "Yes" : "No"]])],
      ["Cameras", g([["Rear", ct], !L && ["LiDAR scanner", d.cams.lidar ? "Yes" : "No"], ["Front", d.front ? `${d.front}MP` : "None"], !L && ["Camera Control button", d.camControl ? "Yes" : "No"]])],
      ["Battery & charging", g([["Video playback", `Up to ${d.video} hours`], ["Port", d.port], !L && ["MagSafe", d.magsafe ? `Yes, up to ${d.magsafe}W` : "No"]])],
      ["Connectivity & security", g([L ? ["Network", d.net] : ["5G", d.fiveG ? "Yes" : "No"], ["Unlock", d.bio || "Passcode only"], !L && ["Action button", d.action ? "Yes" : "No"], ...(d.modem ? [["Modem", d.modem]] : [])])],
      ["Software", g([["Updates", L ? `Stopped at ${d.finalOS}` : "Gets the latest iOS"], ["Runs WhatsApp", waText(d)]])]
    ];
  },
  cmpRows: ct => [
    ["Chip", d => d.chip], ["Screen", d => `${d.display.size}" ${d.display.hz}Hz${d.display.aod ? ", Always-On" : ""}`],
    ["Rear cameras", ct], ["Front camera", d => d.front ? `${d.front}MP` : "None"], ["Video playback", d => `Up to ${d.video} h`],
    ["Storage", d => d.storage.map(gb).join(", ")], ["Port", d => d.port], ["MagSafe", d => d.magsafe ? `${d.magsafe}W` : "No"],
    ["Network", d => d.fiveG ? "5G" : d.net || "4G LTE"], ["Unlock", d => d.bio || "Passcode only"], ["Weight", d => `${d.weight} g`], ["Water resistance", d => d.ip || "None"],
    ["iOS updates", d => LEGACY(d) ? `Stopped at ${d.finalOS}` : "Latest iOS"], ["WhatsApp", waText]
  ],
  usedTips(d) {
    const L = LEGACY(d), n = L ? osNum(d) : 99, t = [];
    t.push(n >= 12 && d.year >= 2014 ? `<b>Battery health:</b> Settings → Battery → Battery Health. 85% or more is good; under 80% means a new battery soon.`
      : `<b>Battery:</b> this model doesn't show battery health. Use it for a while off the charger and watch how fast the percentage drops.`);
    if (!L) t.push(`<b>Replaced parts:</b> Settings → General → About shows if the screen, battery or camera was swapped for a non-genuine part.`);
    if (d.bio) t.push(`<b>${d.bio}:</b> make sure it unlocks the phone. ${d.bio === "Face ID" ? "A broken Face ID is expensive to fix." : "Test it a few times."}`);
    if (n >= 7) t.push(`<b>Account lock:</b> the seller must be signed out of iCloud and Find My must be off. Never buy a phone that asks for someone else's Apple ID.`);
    if (L && n < 15) t.push(`<b>Apps:</b> it stopped at ${d.finalOS}, so WhatsApp, banking apps and most of the App Store won't install. Buy it for what it is, not as a daily phone.`);
    t.push(`<b>Network & IMEI:</b> check it takes your SIM and that the IMEI (dial *#06#) isn't blacklisted or on finance.`);
    t.push(`<b>Charging port:</b> plug in the ${d.port.startsWith("USB-C") ? "USB-C" : d.port.startsWith("30-pin") ? "30-pin dock" : "Lightning"} cable and check it charges without wiggling.`);
    return t;
  },
  storageTip: d => d.storage[0] <= 64
    ? `The ${gb(d.storage[0])} version fills up fast with photos and WhatsApp media. Go for ${gb(d.storage[1])} if you can.`
    : `${gb(d.storage[0])} is enough for most people. Pick ${gb(d.storage[1])} or more if you shoot a lot of video.`,
  updatesPara: (d, noWa) => LEGACY(d)
    ? `Apple stopped updating the ${d.name} at ${d.finalOS}. It still works, but it no longer gets new iOS versions.${noWa ? "" : ` ${waPara(d)}`}`
    : `The ${d.name} runs the latest iOS. Apple usually supports iPhones for around 6 to 7 years from release, so expect updates until roughly ${d.year + 7} (our estimate).`,
  faq: d => {
    const L = LEGACY(d), slow = L && !/LTE/.test(d.net);
    return [
      [`Does the ${d.name} have 5G?`, d.fiveG ? `Yes, the ${d.name} supports 5G.` : slow ? `No. The ${d.name} only supports ${d.net}, not 4G or 5G, so mobile data is very slow by today's standards.` : `No. The ${d.name} supports 4G LTE, not 5G.`],
      [`Is the ${d.name} waterproof?`, d.ip ? `It's water-resistant, rated ${d.ip}. That covers rain and splashes; it isn't meant for swimming, and water damage isn't covered by warranty.` : `No. Apple didn't give the ${d.name} any water-resistance rating, so keep it away from water and rain.`],
      [`What charger does the ${d.name} use?`, d.port.startsWith("30-pin") ? `Apple's old 30-pin dock cable with any USB charger. The cables are getting hard to find, so keep the one you have.` : `${d.port.startsWith("USB-C") ? "A USB-C cable and charger" : "A Lightning cable"}${d.magsafe ? `, and it also charges wirelessly with MagSafe up to ${d.magsafe}W` : ""}.`],
      ...(L ? [[`Can the ${d.name} still use WhatsApp?`, waPara(d)]] : []),
      [`How long will the ${d.name} get updates?`, L ? apple.updatesPara(d, true) : `It runs the latest iOS today. Apple usually updates iPhones for around 6 to 7 years, so expect updates until roughly ${d.year + 7}. That's an estimate, not an Apple promise.`]
    ];
  },
  src: "Specs from Apple's published technical specifications. Last iOS versions and older chips from Apple's support pages and Wikipedia.",
  groups: all => {
    const bands = [[2019, 2100], [2017, 2018, "2017 and 2018"], [2014, 2016, "2014 to 2016"], [2007, 2013, "2007 to 2013"]];
    const out = [...new Set(all.filter(d => d.year >= 2019).map(d => d.year))].sort((a, b) => b - a).map(y => [String(y), all.filter(d => d.year === y)]);
    bands.slice(1).forEach(([a, b, label]) => { const ds = all.filter(d => d.year >= a && d.year <= b).sort((x, y) => (y.year * 12 + y.month) - (x.year * 12 + x.month)); if (ds.length) out.push([label, ds]); });
    return out;
  },
  family: (d, x) => true,
  howWeScore: `
    <section><h2>Performance</h2><p>Based on the chip generation: A13 = 4, A14 = 5, A15 = 6, A16 = 7, A17 Pro = 7.8, A18 = 8.2, A18 Pro = 8.6, A19 = 9, A19 Pro = 9.4, A20 Pro = 10. Versions with an extra GPU core get +0.2; cut-down versions −0.2. Older chips: A12 = 3.2, A11 = 2.6, A10 = 2, A9 = 1.5, A8 = 1, A7 = 0.7, A6 = 0.5, A5 = 0.3, A4 = 0.2, and the first three iPhones' Samsung chips 0.1 to 0.15.</p></section>
    <section><h2>Camera</h2><p>Main camera: 12MP = 3.5, 48MP = 5 (older phones: 8MP = 2.5, 5MP = 1.8, 3MP = 1.2, 2MP = 1). Ultra-wide: +1.5 (+2 if 48MP). Telephoto: 2–2.5x = +1.2, 3x = +1.8, 4x or more = +2.5; a 2x crop from the main sensor = +0.5. LiDAR +0.5, variable aperture +0.5, 18MP front camera +0.3. Capped at 10.</p></section>
    <section><h2>Battery</h2><p>Apple's video playback hours ÷ 4.5, capped at 10. Example: 27 hours = 6.0.</p></section>
    <section><h2>Display</h2><p>Base 2, OLED +3 (LCD +1), 120Hz +2, Always-On +1, peak brightness 2000 nits +1 (3000 nits +1.5), 6.7-inch or larger +0.5, foldable +1. Capped at 10.</p></section>
    <section><h2>Updates left</h2><p>10 minus 1.4 for every year since release. Apple usually supports iPhones for around 6 to 7 years, so older phones score lower here. iPhones that Apple has stopped updating score 0.</p></section>`
};
/* ==========================================================================
   Samsung (Galaxy)
   ========================================================================== */
const G_CHIP = {
  "Exynos 850": 0.6, "Helio G80": 0.8, "Dimensity 700": 1.5, "Dimensity 1080": 2.5,
  "Exynos 9820": 3, "Exynos 9825": 3.1, "Snapdragon 855": 3.2, "Snapdragon 865": 3.9, "Snapdragon 8+ Gen 1": 6.2,
  "Helio G99": 1.5, "Dimensity 6100+": 1.8, "Exynos 1330": 2, "Dimensity 6300": 2, "Exynos 1280": 2.3, "Exynos 1380": 3,
  "Snapdragon 6 Gen 3": 3.2, "Exynos 1480": 3.5, "Exynos 1580": 4.2, "Exynos 1680": 4.8,
  "Exynos 990": 4, "Snapdragon 865+": 4, "Exynos 2100": 5, "Snapdragon 888": 5, "Exynos 2200": 5.8, "Snapdragon 8 Gen 1": 5.8,
  "Snapdragon 8 Gen 2": 6.8, "Exynos 2400e": 7.4, "Exynos 2400": 7.6, "Snapdragon 8 Gen 3": 7.8, "Exynos 2500": 8.4,
  "Snapdragon 8 Elite": 8.8, "Exynos 2600": 9.8, "Snapdragon 8 Elite Gen 5": 10
};
const FOLD = d => d.series === "Fold" || d.series === "Flip";
const SERIES = [["S", "Galaxy S"], ["Fold", "Galaxy Z Fold"], ["Flip", "Galaxy Z Flip"], ["A", "Galaxy A"], ["Note", "Galaxy Note"]];
const IP_TEXT = {
  IP68: "It's rated IP68: protected against dust and against water down to about 1.5 m for 30 minutes. Fine for rain and spills, but water damage isn't covered by warranty.",
  IP67: "It's rated IP67: dust-tight and survives a dunk in shallow fresh water. Fine for rain and spills, but don't swim with it.",
  IP48: "It's rated IP48: protected against water, but only against bigger particles of dust. Keep it away from sand, and don't swim with it.",
  IPX8: "It's rated IPX8: protected against water, but it has no dust rating. Keep it away from sand and dusty pockets.",
  IP54: "It's rated IP54: it handles splashes and light rain, but it isn't waterproof. Keep it out of water."
};
const galaxy = {
  key: "samsung", label: "Samsung Galaxy", scope: "Galaxy phone", full: d => `Samsung ${d.name}`,
  scores(d) {
    const perf = d.chips.reduce((a, c) => { if (G_CHIP[c] === undefined) throw new Error(`guides.js: no performance tier for Galaxy chip "${c}" (${d.id})`); return a + G_CHIP[c]; }, 0) / d.chips.length;
    const c = d.cams;
    let cam = c.main >= 200 ? 5 : c.main >= 108 ? 4.5 : c.main >= 50 ? 4 : 3;
    if (c.uw) cam += c.uw >= 50 ? 2 : c.uw >= 12 ? 1.5 : c.uw >= 8 ? 1 : 0.5;
    (c.tele || []).forEach((t, i) => { cam += i ? 0.6 : t.zoom >= 5 ? 2.2 : 1.5; });
    if (c.hybrid) cam += 0.6;
    if (d.front >= 32) cam += 0.2;
    const bat = d.battery / 560 + (d.wired >= 60 ? 0.6 : d.wired >= 45 ? 0.4 : 0);
    let disp = 2 + (/AMOLED/.test(d.display.panel) ? 3 : 1) + (d.display.hz >= 120 ? 2 : d.display.hz >= 90 ? 1 : 0);
    if (/2X/.test(d.display.panel)) disp += 1;
    if (d.display.size >= 6.7) disp += 0.5;
    if (FOLD(d)) disp += 1.5;
    const upd = d.support.ended ? 0 : (d.support.until - THIS_YEAR) / 7 * 10;
    return round({ perf, cam, bat, disp, upd });
  },
  camText(d) {
    const c = d.cams, parts = [`${c.main}MP main`];
    if (c.uw) parts.push(`${c.uw}MP ultra-wide`);
    (c.tele || []).forEach(t => parts.push(`${t.mp}MP ${t.zoom}x telephoto`));
    if (c.hybrid) parts.push(`${c.hybrid.mp}MP telephoto (${c.hybrid.zoom}x hybrid zoom)`);
    if (c.macro) parts.push(`${c.macro}MP macro`);
    return parts.join(" + ");
  },
  chipText: d => d.chips.length > 1 ? `${d.chips.join(" or ")} (by region)` : d.chips[0],
  updatesUntil: d => d.support.until,
  metaLine: (d, ct) => `${d.chips.join(" or ")}, ${d.display.size}-inch ${d.display.hz}Hz screen, ${ct}, ${d.battery.toLocaleString("en")}mAh battery`,
  listMeta: d => `${d.chips[0]} · ${d.display.size}"`,
  updText(d) {
    if (d.support.ended) return d.support.ended === true ? "Ended" : `Ended ${d.support.ended}`;
    return `Until ${d.support.until}${d.support.expected ? " (expected)" : ""}`;
  },
  specGroups(d, ct, released) {
    const g = (rows) => rows.filter(r => r[1] !== undefined && r[1] !== null && r[1] !== "");
    const thick = d.thick ? (d.thickOpen ? `${d.thick} mm folded, ${d.thickOpen} mm open` : `${d.thick} mm`) : null;
    return [
      ["General", g([["Released", released], ["Weight", d.weight ? `${d.weight} g` : null], ["Thickness", thick],
        ["Water resistance", d.ip || "No official rating"], ["Colours", d.colours.join(", ")]])],
      ["Display", g([["Screen", d.display.outer ? `${d.display.size}-inch inside, ${d.display.outer}-inch cover screen` : `${d.display.size}-inch`],
        ["Type", d.display.panel], ["Refresh rate", `Up to ${d.display.hz}Hz`]])],
      ["Performance", g([["Chip", galaxy.chipText(d)], ["RAM", d.ram ? d.ram.map(n => `${n}GB`).join(", ") : null], ["Storage options", d.storage ? d.storage.map(gb).join(", ") : null],
        ["Memory card slot", d.microSD === undefined ? null : d.microSD ? "Yes, microSD" : "No"]])],
      ["Cameras", g([["Rear", ct], [d.series === "Fold" ? "Front (cover screen)" : "Front", `${d.front}MP`], ["Inner screen camera", d.frontInner ? `${d.frontInner}MP` : null]])],
      ["Battery & charging", g([["Battery", `${d.battery.toLocaleString("en")} mAh`], ["Wired charging", `Up to ${d.wired}W (USB-C)`],
        ["Wireless charging", d.wireless === undefined ? null : d.wireless ? `Up to ${d.wireless}W` : "No"]])],
      ["Extras", g([["5G", d.fiveG === "variant" ? `Only on the ${d.alt5g} version` : d.fiveG ? "Yes" : "No (4G)"], ["S Pen", d.spen === undefined ? null : d.spen === "built-in" ? "Built in" : d.spen === "supported" ? "Supported (sold separately)" : "No"],
        ["Samsung updates", galaxy.updText(d)]])]
    ];
  },
  cmpRows: ct => [
    ["Chip", d => d.chips.join(" or ")], ["Screen", d => d.display.outer ? `${d.display.size}" inside, ${d.display.outer}" cover, ${d.display.hz}Hz` : `${d.display.size}" ${d.display.hz}Hz`],
    ["Rear cameras", ct], ["Front camera", d => `${d.front}MP`], ["Battery", d => `${d.battery.toLocaleString("en")} mAh`],
    ["Charging", d => `${d.wired}W wired${d.wireless ? `, ${d.wireless}W wireless` : d.wireless === 0 ? ", no wireless" : ""}`],
    ["Storage", d => d.storage ? d.storage.map(gb).join(", ") : "–"], ["RAM", d => d.ram ? d.ram.map(n => `${n}GB`).join(", ") : "–"],
    ["S Pen", d => d.spen === "built-in" ? "Built in" : d.spen === "supported" ? "Supported" : d.spen === false ? "No" : "–"],
    ["5G", d => d.fiveG === "variant" ? "5G version only" : d.fiveG ? "Yes" : "No"], ["Weight", d => d.weight ? `${d.weight} g` : "–"], ["Water resistance", d => d.ip || "None"],
    ["Updates", d => galaxy.updText(d)]
  ],
  usedTips(d) {
    const t = [
      `<b>Battery:</b> open the Samsung Members app → Diagnostics → Battery status. "Good" is what you want.`,
      `<b>Screen:</b> open a plain white or grey picture at full brightness. Look for faint ghost images (burn-in), green or pink lines and dark spots.`,
      `<b>Account lock:</b> the seller must remove their Google and Samsung accounts, then factory reset in front of you. If it asks for the old owner's Google account after a reset, it's locked: don't buy it.`,
      `<b>Fingerprint:</b> test the fingerprint sensor a few times. In-screen sensors often stop working after a cheap screen replacement.`,
      `<b>Network & IMEI:</b> check it takes your SIM and that the IMEI (dial *#06#) isn't blacklisted or on finance.`,
      `<b>Charging port:</b> plug in a USB-C cable and check it charges without wiggling.`
    ];
    if (FOLD(d)) t.splice(2, 0, `<b>Hinge & inner screen:</b> open and close it many times. The hinge should feel firm, and the inner screen's protective film shouldn't be bubbling or peeling. Inner screen repairs are expensive.`);
    if (d.spen === "built-in") t.push(`<b>S Pen:</b> make sure it's in the slot and writes on the screen. A replacement costs extra.`);
    if (d.chips.length > 1) t.push(`<b>Which chip?</b> This model was sold with ${list(d.chips)} depending on the country. Both work well; ask us which version a unit is.`);
    return t;
  },
  storageTip: d => !d.storage
    ? `Ask us which storage size a unit has; more is better if you keep lots of photos and WhatsApp media.`
    : d.microSD === undefined
    ? `${gb(d.storage[0])} is enough for most people. Pick a bigger size if you shoot a lot of video or keep years of WhatsApp media.`
    : d.microSD
    ? `It has a microSD slot, so ${gb(d.storage[0])} plus a memory card is fine for most people.`
    : d.storage.length > 1
      ? `${gb(d.storage[0])} is enough for most people. There's no memory card slot, so pick ${gb(d.storage[1])} if you shoot a lot of video or keep years of WhatsApp media.`
      : `It comes with ${gb(d.storage[0])} and there's no memory card slot.`,
  updatesPara: d => d.support.ended
    ? `Samsung's update support for the ${d.name} ${d.support.ended === true ? "has ended" : `ended in ${d.support.ended}`}. It still works, but it no longer gets security patches, so it's best as a budget or backup phone.`
    : d.support.expected
      ? `Samsung gives its newest Galaxy phones seven years of updates, so expect the ${d.name} to be supported until about ${d.support.until}.`
      : `Samsung supports the ${d.name} with updates until ${d.support.until}${d.support.until - THIS_YEAR >= 5 ? ", so it will stay safe and up to date for years" : ""}.`,
  faq: d => [
    [`Does the ${d.name} have 5G?`, d.fiveG === "variant" ? `Only the ${d.alt5g} version. The standard ${d.name} is 4G only, so check which one you're buying.` : d.fiveG ? `Yes, the ${d.name} supports 5G.` : `No. The ${d.name} is 4G only.${d.alt5g ? ` The ${d.alt5g} is the version with 5G.` : ""}`],
    [`Is the ${d.name} waterproof?`, d.ip ? IP_TEXT[d.ip] : `Samsung doesn't give it an official water-resistance rating, so keep it away from water.`],
    [`What charger does the ${d.name} use?`, `USB-C, up to ${d.wired}W wired${d.wireless ? `, and it also charges wirelessly up to ${d.wireless}W` : d.wireless === 0 ? `. It doesn't support wireless charging` : ""}.`],
    ...(d.spen === undefined ? [] : [[`Does the ${d.name} have an S Pen?`, d.spen === "built-in" ? `Yes, the S Pen is built in and stored inside the phone.` : d.spen === "supported" ? `It works with an S Pen, but it's sold separately and there's no slot to store it.` : `No, the ${d.name} doesn't support the S Pen.`]]),
    [`How long will the ${d.name} get updates?`, galaxy.updatesPara(d)]
  ],
  src: "Specs from Samsung's announcements and published spec sheets; update dates from Samsung's update policy. Where sources disagreed, we left the spec out.",
  groups: all => SERIES.map(([k, label]) => [label, all.filter(d => d.series === k).sort((a, b) => (b.year * 12 + b.month) - (a.year * 12 + a.month))]).filter(g => g[1].length),
  family: (d, x) => d.series === x.series,
  howWeScore: `
    <section><h2>Performance</h2><p>Based on the chip: Exynos 850 = 0.6, Helio G80 = 0.8, Dimensity 700 and Helio G99 = 1.5, Dimensity 1080 = 2.5, Exynos 9820 = 3, Exynos 9825 = 3.1, Snapdragon 855 = 3.2, Snapdragon 865 = 3.9, Snapdragon 8+ Gen 1 = 6.2; Dimensity 6100+ = 1.8, Exynos 1330 and Dimensity 6300 = 2, Exynos 1280 = 2.3, Exynos 1380 = 3, Snapdragon 6 Gen 3 = 3.2, Exynos 1480 = 3.5, Exynos 1580 = 4.2, Exynos 1680 = 4.8; Exynos 990 and Snapdragon 865+ = 4, Exynos 2100 and Snapdragon 888 = 5, Exynos 2200 and Snapdragon 8 Gen 1 = 5.8, Snapdragon 8 Gen 2 = 6.8, Exynos 2400e = 7.4, Exynos 2400 = 7.6, Snapdragon 8 Gen 3 = 7.8, Exynos 2500 = 8.4, Snapdragon 8 Elite = 8.8, Exynos 2600 = 9.8, Snapdragon 8 Elite Gen 5 = 10. Phones sold with two chips by region get the average.</p></section>
    <section><h2>Camera</h2><p>Main camera: 12MP or 48MP = 3, 50MP = 4, 108MP = 4.5, 200MP = 5. Ultra-wide: 5MP +0.5, 8MP +1, 12MP or 16MP +1.5, 50MP +2. First telephoto: 2x to 4x +1.5, 5x or more +2.2; a second telephoto +0.6. A 64MP "hybrid zoom" camera (about 1x optical) +0.6. 32MP or better front camera +0.2. Macro and depth cameras add nothing. Capped at 10.</p></section>
    <section><h2>Battery</h2><p>Samsung doesn't publish comparable video hours, so we use capacity: mAh ÷ 560, plus 0.4 for 45W charging (0.6 for 60W). Example: 5,000 mAh with 45W = 9.3. Capped at 10.</p></section>
    <section><h2>Display</h2><p>Base 2, AMOLED +3 (LCD +1), 120Hz +2 (90Hz +1), Dynamic AMOLED 2X +1, 6.7-inch or larger +0.5, foldable +1.5. Capped at 10.</p></section>
    <section><h2>Updates left</h2><p>Years until Samsung's update support ends, out of 7 (Samsung's longest promise), times 10. Phones whose support has ended score 0.</p></section>`
};

/* ==========================================================================
   Google Pixel
   ========================================================================== */
const P_CHIP = {
  "Snapdragon 821": 1.2, "Snapdragon 670": 1.2, "Snapdragon 835": 1.8, "Snapdragon 730G": 1.8, "Snapdragon 765G": 2.2,
  "Snapdragon 845": 2.5, "Snapdragon 855": 3.2, "Google Tensor": 4.2, "Google Tensor G2": 5, "Google Tensor G3": 5.8,
  "Google Tensor G4": 6.6, "Google Tensor G5": 7.6, "Google Tensor G6": 8.4
};
const P_SERIES = [["Pixel", "Pixel"], ["Fold", "Pixel Fold"], ["a", "Pixel a-series"]];
const P_IP = { ...IP_TEXT, IP53: "It's rated IP53: it handles light splashes and rain, but it isn't waterproof. Keep it out of water." };
const pEnded = d => !!d.support.ended;
const pixel = {
  key: "pixel", label: "Google Pixel", scope: "Pixel", full: d => `Google ${d.name}`,
  scores(d) {
    if (P_CHIP[d.chip] === undefined) throw new Error(`guides.js: no performance tier for Pixel chip "${d.chip}" (${d.id})`);
    const perf = P_CHIP[d.chip];
    const c = d.cams;
    let cam = c.main >= 48 ? 4 : 3;
    if (c.uw) cam += c.uw >= 48 ? 2 : c.uw >= 12 ? 1.5 : 1;
    (c.tele || []).forEach((t, i) => { cam += i ? 0.6 : t.zoom >= 5 ? 2.2 : 1.5; });
    if (d.front >= 32) cam += 0.2;
    const bat = d.battery / 560 + (d.wired >= 45 ? 0.4 : 0);
    let disp = 5 + (d.display.hz >= 120 ? 2 : d.display.hz >= 90 ? 1 : 0);
    if (/QHD/.test(d.display.panel)) disp += 0.5;
    if (d.display.nits >= 3000) disp += 1;
    if (d.display.size >= 6.7) disp += 0.5;
    if (d.series === "Fold") disp += 1.5;
    const upd = pEnded(d) ? 0 : (d.support.until - THIS_YEAR) / 7 * 10;
    return round({ perf, cam, bat, disp, upd });
  },
  camText(d) {
    const c = d.cams, parts = [`${c.main}MP main`];
    if (c.uw) parts.push(`${c.uw}MP ultra-wide`);
    (c.tele || []).forEach(t => parts.push(t.zoom ? `${t.mp}MP ${t.zoom}x telephoto` : `${t.mp}MP telephoto`));
    return parts.join(" + ");
  },
  chipText: d => d.chip,
  metaLine: (d, ct) => `${d.chip}, ${d.display.size}-inch ${d.display.hz ? `${d.display.hz}Hz ` : ""}screen, ${ct}, ${d.battery.toLocaleString("en")}mAh battery`,
  listMeta: d => `${d.chip.replace("Google ", "")} · ${d.display.size}"`,
  updText(d) {
    if (pEnded(d)) return d.support.ended === true ? "Ended" : `Ended ${d.support.ended}`;
    return `Until at least ${d.support.until}`;
  },
  charge(d) {
    const w = d.wired ? `${d.wired}W wired` : "";
    const wl = d.wireless ? `${d.wireless}W wireless` : d.wireless === 0 ? "no wireless" : "";
    return [w, wl].filter(Boolean).join(", ");
  },
  specGroups(d, ct, released) {
    const g = (rows) => rows.filter(r => r[1] !== undefined && r[1] !== null && r[1] !== "");
    return [
      ["General", g([["Released", released], ["Weight", d.weight ? `${d.weight} g` : null],
        ["Water resistance", d.ip || null], ["Colours", d.colours.join(", ")]])],
      ["Display", g([["Screen", d.display.outer ? `${d.display.size}-inch inside, ${d.display.outer}-inch cover screen` : `${d.display.size}-inch`],
        ["Type", d.display.panel], ["Refresh rate", d.display.hz ? `Up to ${d.display.hz}Hz` : null], ["Peak brightness", d.display.nits ? `${d.display.nits.toLocaleString("en")} nits` : null]])],
      ["Performance", g([["Chip", d.chip], ["RAM", d.ram ? d.ram.map(n => `${n}GB`).join(", ") : null], ["Storage options", d.storage ? d.storage.map(gb).join(", ") : null]])],
      ["Cameras", g([["Rear", ct], [d.series === "Fold" ? "Front (cover screen)" : "Front", `${d.front}MP`], ["Inner screen camera", d.frontInner ? `${d.frontInner}MP` : null]])],
      ["Battery & charging", g([["Battery", `${d.battery.toLocaleString("en")} mAh`], ["Wired charging", d.wired ? `Up to ${d.wired}W (USB-C)` : null],
        ["Wireless charging", d.wireless === undefined ? null : d.wireless ? `Up to ${d.wireless}W` : "No"]])],
      ["Extras", g([["5G", d.fiveG ? "Yes" : null], ["Unlock", d.bio || null], ["Google updates", pixel.updText(d)]])]
    ];
  },
  cmpRows: ct => [
    ["Chip", d => d.chip], ["Screen", d => `${d.display.outer ? `${d.display.size}" inside, ${d.display.outer}" cover` : `${d.display.size}"`}${d.display.hz ? ` ${d.display.hz}Hz` : ""}`],
    ["Rear cameras", ct], ["Front camera", d => `${d.front}MP`], ["Battery", d => `${d.battery.toLocaleString("en")} mAh`],
    ["Charging", d => pixel.charge(d) || "–"],
    ["Storage", d => d.storage ? d.storage.map(gb).join(", ") : "–"], ["RAM", d => d.ram ? d.ram.map(n => `${n}GB`).join(", ") : "–"],
    ["Network", d => d.fiveG ? "5G" : "–"], ["Weight", d => d.weight ? `${d.weight} g` : "–"], ["Water resistance", d => d.ip || "–"],
    ["Updates", d => pixel.updText(d)]
  ],
  usedTips(d) {
    const t = [
      `<b>Battery:</b> if the phone shows Battery health under Settings → Battery, check it there. Otherwise charge it in front of you and watch that it doesn't drop fast or get hot.`,
      `<b>Screen:</b> open a plain white or grey picture at full brightness. Look for faint ghost images (burn-in), lines and dark spots.`,
      `<b>Account lock:</b> the seller must remove their Google account, then factory reset in front of you. If it asks for the old owner's Google account after a reset, it's locked: don't buy it.`,
      `<b>Network & IMEI:</b> check it takes your SIM and that the IMEI (dial *#06#) isn't blacklisted or on finance. Some Pixels were sold locked to a US network.`,
      `<b>Charging port:</b> plug in a USB-C cable and check it charges without wiggling.`
    ];
    if (/Face Unlock/.test(d.bio || "")) t.splice(3, 0, `<b>Unlocking:</b> set up ${/fingerprint/i.test(d.bio) ? "the fingerprint and Face Unlock" : "Face Unlock"} yourself and test it a few times.`);
    else if (/fingerprint/i.test(d.bio || "")) t.splice(3, 0, `<b>Fingerprint:</b> add your own finger and test it a few times.${/In-screen/.test(d.bio) ? " In-screen sensors often stop working after a cheap screen replacement." : ""}`);
    if (d.series === "Fold") t.splice(2, 0, `<b>Hinge & inner screen:</b> open and close it many times. The hinge should feel firm, and the inner screen's protective film shouldn't be bubbling or peeling. Inner screen repairs are expensive.`);
    if (pEnded(d)) t.push(`<b>Old software:</b> Google no longer updates this phone, so some banking apps may stop working on it over time. Check the apps you need before you pay.`);
    return t;
  },
  storageTip: d => !d.storage
    ? `Ask us which storage size a unit has. Pixels have no memory card slot, so more is better if you keep lots of photos and WhatsApp media.`
    : d.storage.length > 1
      ? `${gb(d.storage[0])} is enough for most people. Pixels have no memory card slot, so pick ${gb(d.storage[1])} if you shoot a lot of video or keep years of WhatsApp media.`
      : `It comes with ${gb(d.storage[0])} and Pixels have no memory card slot.`,
  updatesPara: d => pEnded(d)
    ? `Google's update support for the ${d.name} ${d.support.ended === true ? "has ended" : `ended in ${d.support.ended}`}. It still works, but it no longer gets security patches, so it's best as a budget or backup phone.`
    : `Google supports the ${d.name} with updates until at least ${d.support.until}${d.support.until - THIS_YEAR >= 5 ? ", so it will stay safe and up to date for years" : ""}.`,
  faq: d => [
    ...(d.fiveG ? [[`Does the ${d.name} have 5G?`, `Yes, the ${d.name} supports 5G.`]] : []),
    [`Is the ${d.name} waterproof?`, d.ip ? P_IP[d.ip] : `We couldn't confirm an official water-resistance rating for it, so keep it away from water.`],
    ...(d.wired || d.wireless !== undefined ? [[`What charger does the ${d.name} use?`, `USB-C${d.wired ? `, up to ${d.wired}W wired` : ""}${d.wireless ? `, and it also charges wirelessly up to ${d.wireless}W` : d.wireless === 0 ? `. It doesn't support wireless charging` : ""}.`]] : []),
    [`How long will the ${d.name} get updates?`, pixel.updatesPara(d)]
  ],
  src: "Specs from Google's announcements and published spec tables (via Wikipedia); update dates from Google's Pixel update policy. Where sources disagreed, we left the spec out.",
  groups: all => P_SERIES.map(([k, label]) => [label, all.filter(d => d.series === k).sort((a, b) => (b.year * 12 + b.month) - (a.year * 12 + a.month))]).filter(g => g[1].length),
  family: (d, x) => d.series === x.series,
  howWeScore: `
    <section><h2>Performance</h2><p>Based on the chip: Snapdragon 821 and 670 = 1.2, Snapdragon 835 and 730G = 1.8, Snapdragon 765G = 2.2, Snapdragon 845 = 2.5, Snapdragon 855 = 3.2, Google Tensor = 4.2, Tensor G2 = 5, Tensor G3 = 5.8, Tensor G4 = 6.6, Tensor G5 = 7.6, Tensor G6 = 8.4.</p></section>
    <section><h2>Camera</h2><p>Main camera: 12MP = 3, 48MP or more = 4. Ultra-wide: under 12MP +1, 12MP to 16MP +1.5, 48MP +2. Telephoto: under 5x (or not stated) +1.5, 5x +2.2. 32MP or better front camera +0.2. Capped at 10.</p></section>
    <section><h2>Battery</h2><p>Battery capacity: mAh ÷ 560, plus 0.4 for 45W charging. Example: 5,000 mAh = 8.9. Capped at 10.</p></section>
    <section><h2>Display</h2><p>Every Pixel has an OLED screen, so the base is 5. 120Hz +2 (90Hz +1), QHD+ resolution +0.5, 3,000 nits or brighter +1, 6.7-inch or larger +0.5, foldable +1.5. Capped at 10.</p></section>
    <section><h2>Updates left</h2><p>Years until Google's promised update support ends, out of 7 (Google's longest promise), times 10. Phones whose support has ended score 0.</p></section>`
};

/* ==========================================================================
   MacBook (Apple silicon)
   ========================================================================== */
const M_CHIP = {
  "A18 Pro": 3, M1: 3.5, M2: 4.2, M3: 5, M4: 6, M5: 6.8, M6: 7.6,
  "M1 Pro": 5, "M1 Max": 6, "M2 Pro": 5.6, "M2 Max": 6.6, "M3 Pro": 6.2, "M3 Max": 7.6,
  "M4 Pro": 7.6, "M4 Max": 8.8, "M5 Pro": 8.6, "M5 Max": 10
};
const M_LABELS = { performance: "Performance", memory: "Memory & storage", battery: "Battery", display: "Display", updates: "Updates left" };
const M_PANEL = { retina: "Retina (LED-backlit IPS)", liquid: "Liquid Retina (LED-backlit IPS)", xdr: "Liquid Retina XDR (mini-LED, ProMotion 120Hz)", oled: "PROLED XDR (tandem OLED, ProMotion 120Hz), touchscreen" };
const size = n => `${n}-inch`;
const gbRange = r => r.base === r.max ? gb(r.base) : `${gb(r.base)} to ${gb(r.max)}`;
const macbook = {
  key: "macbook", label: "MacBook", scope: "MacBook", full: d => d.name,
  labels: M_LABELS, storageH: "Which memory and storage?", cmpWhat: "chip, memory, screen, battery, ports and updates",
  scores(d) {
    const perf = M_CHIP[d.chips[0]] || 4;
    let mem = d.ram.base >= 32 ? 9 : d.ram.base >= 24 ? 7.5 : d.ram.base >= 18 ? 6.5 : d.ram.base >= 16 ? 6 : 3;
    mem += d.storage.base >= 1024 ? 1.5 : d.storage.base >= 512 ? 1 : 0;
    const bat = d.video / 2.4;
    let disp = 3 + ({ retina: 1, liquid: 1.5, xdr: 3, oled: 4 })[d.panel];
    if (d.nits >= 1000) disp += 1;
    if (d.size >= 16) disp += 1.5; else if (d.size >= 15) disp += 1;
    if (d.touch) disp += 0.5;
    const age = (THIS_YEAR + NOW.getMonth() / 12) - (d.year + (d.month - 1) / 12);
    const s = { performance: r1(clamp(perf)), memory: r1(clamp(mem)), battery: r1(clamp(bat)), display: r1(clamp(disp)), updates: r1(clamp(10 - age * 1.4)) };
    s.overall = r1(s.performance * .3 + s.memory * .15 + s.battery * .2 + s.display * .2 + s.updates * .15);
    return s;
  },
  camText: d => d.cpu,
  chipText: d => d.chips.length > 1 ? `${d.chips.join(" or ")} (your choice when bought)` : d.chips[0],
  metaLine: d => `${d.chips.join(" or ")} chip, ${size(d.size)} screen, ${gb(d.ram.base)} RAM to start, up to ${d.video}h video`,
  listMeta: d => `${d.chips.join(" / ")} · ${d.size}"`,
  specGroups(d, ct, released) {
    const g = rows => rows.filter(r => r[1] !== undefined && r[1] !== null && r[1] !== "");
    return [
      ["General", g([["Released", released], ["Weight", d.weight ? `${d.weight} kg` : null], ["Cooling", d.newDesign ? null : d.fanless ? "Fanless (silent)" : "Fan"],
        ["Colours", d.colours.map(c => c[0]).join(", ")]])],
      ["Display", g([["Screen", size(d.size)], ["Type", M_PANEL[d.panel]], ["Brightness", `${d.nits} nits${d.hdr ? `, ${d.hdr} nits peak HDR` : ""}`],
        ["External displays", d.displays]])],
      ["Performance", g([["Chip", macbook.chipText(d)], ["Cores", d.cpu], ["Memory (RAM)", gbRange(d.ram)], ["Storage", gbRange(d.storage)]])],
      ["Battery & ports", g([["Video playback", `Up to ${d.video} hours`], ["Ports", d.ports.join(", ")], ["Charging", d.magsafe ? "MagSafe 3 or USB-C" : "USB-C"]])],
      ["Other", g([["Camera", d.camera], ["Touch ID", d.newDesign ? null : d.touchIdNote || "Yes"], ["Touch Bar", d.touchBar ? "Yes" : null], ["Touchscreen", d.touch ? "Yes" : null]])]
    ];
  },
  cmpRows: () => [
    ["Chip", d => d.chips.join(" or ")], ["Cores", d => d.cpu], ["Screen", d => `${d.size}" ${({ retina: "Retina", liquid: "Liquid Retina", xdr: "mini-LED XDR 120Hz", oled: "OLED 120Hz touch" })[d.panel]}`],
    ["Brightness", d => `${d.nits} nits`], ["RAM", d => gbRange(d.ram)], ["Storage", d => gbRange(d.storage)], ["Video playback", d => `Up to ${d.video} h`],
    ["Ports", d => d.ports.join(", ")], ["External displays", d => d.displays], ["Camera", d => d.camera], ["Fan", d => d.newDesign ? "–" : d.fanless ? "No (silent)" : "Yes"],
    ["Weight", d => d.weight ? `${d.weight} kg` : "–"]
  ],
  usedTips: d => [
    `<b>Battery:</b> System Settings → Battery → the ⓘ next to Battery Health shows its condition and maximum capacity. For the cycle count, open System Information → Power. Under 300 cycles is good.`,
    `<b>Activation Lock:</b> the seller must sign out of their Apple ID and turn off Find My Mac, then erase it in front of you. A Mac locked to someone else's Apple ID is useless.`,
    `<b>Company laptops:</b> if setup shows a "Remote Management" screen, the Mac belongs to a company. Don't buy it.`,
    `<b>Specs match:</b> Apple menu → About This Mac shows the real chip, memory (RAM) and serial number. Check them against what you're paying for, and enter the serial at checkcoverage.apple.com.`,
    `<b>Keyboard, trackpad & screen:</b> press every key, click all over the trackpad, and look at a white page for marks, lines or spots.`,
    `<b>Ports & charging:</b> charge it through ${d.magsafe ? "MagSafe and each USB-C port" : "each USB-C port"} and test them with a flash drive.`
  ],
  storageTip: d => {
    const ram = d.ram.base <= 8
      ? `The ${gb(d.ram.base)} RAM version is fine for browsing and documents but slows down with many apps open; 16GB is worth it. RAM can't be upgraded later.`
      : `${gb(d.ram.base)} RAM is plenty for most people. RAM and storage can't be upgraded later, so buy what you'll need.`;
    const st = d.storage.base <= 256 ? ` ${gb(d.storage.base)} storage fills up fast; 512GB is the safer choice.` : "";
    return ram + st;
  },
  updatesPara: d => `The ${d.short} runs the latest macOS. Apple usually supports Macs for around 7 years from release, so expect updates until roughly ${d.year + 7} (our estimate, not an Apple promise).`,
  faq: d => [
    [`Can I upgrade the RAM or storage on the ${d.short}?`, `No. On every Apple silicon MacBook the memory and storage are part of the main board, so choose the right amount when you buy. External drives work fine for extra space.`],
    [`How many monitors can the ${d.short} connect to?`, `${d.displays.replace(/^(\d)\b/, n => `${n} external display${n === "1" ? "" : "s"}`)}.`],
    ...(d.newDesign ? [] : [[`Does the ${d.short} have a fan?`, d.fanless ? `No, it's fanless, so it's completely silent. Under long heavy work it slows down a little to stay cool.` : `Yes. The fan lets it hold full speed during long exports and heavy work, and it's quiet most of the time.`]]),
    [`How long is the ${d.short} battery life?`, `Apple rates it at up to ${d.video} hours of video playback. Real use with browsing and apps is less, and a pre-owned battery with many cycles will last less.`],
    [`How long will the ${d.short} get macOS updates?`, `Apple usually supports Macs for around 7 years, so expect updates until roughly ${d.year + 7}. That's an estimate, not an Apple promise.`]
  ],
  src: "Specs from Apple's tech specs and compare pages; older models from published spec tables. Pro and Max chips share a guide; scores use the entry chip.",
  groups: all => [["Air", "MacBook Air"], ["Neo", "MacBook Neo"], ["Pro14", "MacBook Pro 14-inch"], ["Pro16", "MacBook Pro 16-inch"], ["Pro13", "MacBook Pro 13-inch"]]
    .map(([k, l]) => [l, all.filter(d => macbook.group(d) === k).sort((a, b) => (b.year * 12 + b.month) - (a.year * 12 + a.month) || a.size - b.size)]).filter(g => g[1].length),
  group: d => d.line === "Pro" ? `Pro${Math.floor(d.size)}` : d.line,
  family: (d, x) => macbook.group(d) === macbook.group(x),
  howWeScore: `
    <section><h2>Performance (30%)</h2><p>Based on the chip: A18 Pro = 3, M1 = 3.5, M2 = 4.2, M3 = 5, M4 = 6, M5 = 6.8, M6 = 7.6; M1 Pro = 5, M2 Pro = 5.6, M1 Max = 6, M3 Pro = 6.2, M2 Max = 6.6, M3 Max and M4 Pro = 7.6, M5 Pro = 8.6, M4 Max = 8.8, M5 Max = 10. Where a guide covers Pro and Max, we score the Pro (the entry chip).</p></section>
    <section><h2>Memory & storage (15%)</h2><p>Starting RAM: 8GB = 3, 16GB = 6, 18GB = 6.5, 24GB = 7.5, 32GB = 9. Starting storage of 512GB +1, 1TB or more +1.5. Mac RAM and storage can't be upgraded, so this matters.</p></section>
    <section><h2>Battery (20%)</h2><p>Apple's video playback hours ÷ 2.4, capped at 10. Example: 18 hours = 7.5.</p></section>
    <section><h2>Display (20%)</h2><p>Base 3, plus Retina +1, Liquid Retina +1.5, mini-LED XDR +3, OLED +4. 1,000 nits or brighter +1, 15-inch +1 (16-inch +1.5), touchscreen +0.5.</p></section>
    <section><h2>Updates left (15%)</h2><p>10 minus 1.4 for every year since release. Apple usually supports Macs for around 7 years.</p></section>`
};

const BRANDS = { Apple: apple, Samsung: galaxy, Google: pixel, MacBook: macbook };

const K = require("../js/devices.js");
// understands short names too: "18 pro max" is the iPhone 18 Pro Max
const match = K.matcher([...IPHONES, ...GALAXIES, ...PIXELS, ...MACBOOKS].map(d => ({ id: d.id, family: BRANDS[d.brand].key, names: [d.name, d.short] })));

module.exports = function buildGuides(ctx) {
  const { esc, write, SITE, NAME, S, Art, money, products, route, head, crumbsHtml, crumbsLd, fitTitle, clip, IN, ICONS, scripts } = ctx;
  const ALL = [...IPHONES, ...GALAXIES, ...PIXELS, ...MACBOOKS].map(d => ({ ...d, score: BRANDS[d.brand].scores(d) }));
  const byId = Object.fromEntries(ALL.map(d => [d.id, d]));
  COMPARISONS.forEach(ids => {
    const miss = ids.filter(i => !byId[i]);
    if (miss.length) throw new Error(`guides.js COMPARISONS: unknown device id ${miss.join(", ")}`);
    if (new Set(ids.map(i => byId[i].brand)).size > 1) throw new Error(`guides.js COMPARISONS: mixes brands (${ids.join(" vs ")})`);
  });
  const B = d => BRANDS[d.brand];
  const full = d => B(d).full(d);
  const gPath = d => `/guides/${d.id}`;
  const cId = ids => ids.join("-vs-");
  const cPath = ids => `/compare/${cId(ids)}`;
  const nm = d => d.short || d.name; // compact name for links, cards and tables
  const cName = ids => { const ds = ids.map(i => byId[i]); return (ds[0].brand === "Samsung" ? "Samsung " : ds[0].brand === "Google" ? "Google " : "") + ds.map(nm).join(" vs "); };
  const released = d => `${MONTHS[d.month]} ${d.year}`;
  const wa = t => `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(t)}`;
  // which device a product is (js/devices.js)
  const deviceOf = p => { const d = match(p.name, p.brand, p.category); return d ? d.id : null; };
  const norm = s => s.toLowerCase().replace(/^(samsung|google)\s+/, "").replace(/["”]|-inch|\binch\b|[(),/]|\b20\d\d\b/g, " ").replace(/\s+/g, " ").trim();
  const inShop = d => products.filter(p => p.stock > 0 && deviceOf(p) === d.id);
  const hueOf = d => d.hue || (Array.isArray(d.colours[0]) ? d.colours[0][1] : "#2b2d30");
  const drawing = d => d.brand === "MacBook"
    ? Art.render({ name: nm(d), art: "laptop", os: "mac", colours: [["", hueOf(d)]] }, hueOf(d))
    : Art.render({ name: d.name, art: "phone", camera: d.art, colours: [["", hueOf(d)]] }, hueOf(d));
  const OG = `${SITE}/assets/og-image.png`;
  const asOf = `${MONTHS[NOW.getMonth() + 1]} ${THIS_YEAR}`;
  const LB = d => B(d).labels || LABELS;
  const OLD = d => !!(d.finalOS || (d.support && d.support.ended));

  /* ---------- pieces ---------- */
  const bars = (s, labels = LABELS) => `<div class="sc">${Object.keys(labels).map(k => `
      <div class="sc__row"><span>${labels[k]}</span><div class="sc__bar"><i style="width:${s[k] * 10}%"></i></div><b>${s[k].toFixed(1)}</b></div>`).join("")}</div>`;
  const badge = s => `<div class="scbadge"><b>${s.overall.toFixed(1)}</b><span>/10</span><small>Our score</small></div>`;
  const askBtns = text => `<div class="doc__btns">
        <a class="btn btn--ink" href="${esc(wa(text))}" target="_blank" rel="noopener"><span>Ask on WhatsApp</span><svg class="ic"><use href="#i-chat"/></svg></a>
        <a class="btn btn--line" href="tel:${esc(S.phoneLink)}"><span>Call ${esc(S.phoneDisplay)}</span></a>
      </div>`;
  const contact = (d, stock) => `
    <div class="gd__buy">
      ${stock.length
        ? `<p class="gd__stock"><b>In stock at ${esc(NAME)}</b>${stock.map(p => `<a href="${route(p)}">${esc(p.name)}${p.condition === "pre-owned" ? ` (pre-owned, grade ${esc(p.grade)})` : " (new)"} · ${money(p.price)}</a>`).join("")}</p>`
        : OLD(d) ? `<p class="gd__stock"><b>Looking for ${/^(iPhone|Original)/.test(nm(d)) ? "an" : "a"} ${esc(nm(d))}?</b>It isn't on our shelf right now. Older models are harder to find, but ask and we'll check what we can get.</p>`
          : `<p class="gd__stock"><b>Want ${/^(iPhone|Original)/.test(nm(d)) ? "an" : "a"} ${esc(nm(d))}?</b>It isn't on our shelf right now, but we can usually get it. Ask us for today's price.</p>`}
      ${askBtns(`Hi ${NAME}, do you have the ${full(d)}? If not, can you get it for me? What's the price?`)}
    </div>`;
  const priceQ = d => [`How much is the ${nm(d)} in Nigeria?`, `Prices change with the exchange rate and condition. ${inShop(d).length ? `We currently have it from ${money(Math.min(...inShop(d).map(p => p.price)))}.` : OLD(d) ? "Message us on WhatsApp and we'll check if we can get a good pre-owned one." : "Message us on WhatsApp for today's price, new or pre-owned."}`];
  const faq = d => [...B(d).faq(d), priceQ(d)];
  const faqLd = items => ({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: items.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });

  const files = [], urls = [];

  /* ---------- device pages ---------- */
  ALL.forEach(d => {
    const b = B(d), ct = b.camText(d), stock = inShop(d), items = faq(d);
    const comps = COMPARISONS.filter(ids => ids.includes(d.id));
    const kin = ALL.filter(x => x.brand === d.brand && x.id !== d.id && b.family(d, x));
    const older = kin.filter(x => x.year === d.year - 1).slice(0, 2);
    const newer = kin.filter(x => x.year === d.year + 1).slice(0, 2);
    const crumbs = [["Home", "/"], ["Guides", "/guides"], [nm(d), gPath(d)]];
    const title = fitTitle(`${full(d)}: specs, score & price in Nigeria`);
    const description = clip(`${full(d)} full specs: ${b.metaLine(d, ct)}. Our score ${d.score.overall}/10, buying tips and where to buy it${IN}.`, 158);
    const html = `${head({ title, description, pathName: gPath(d), image: OG, ld: [crumbsLd(crumbs), faqLd(items)], type: "article" })}
<body>
${ICONS}
<main id="top" class="page gd">
  <div class="wrap">
    ${crumbsHtml(crumbs)}
    <div class="gd__hero">
      <div class="gd__art">${drawing(d)}<span class="gd__note">Illustration</span></div>
      <div class="gd__intro">
        <p class="label"><span>(${d.year})</span> Released ${released(d)}</p>
        <h1 class="doc__title">${esc(full(d))}</h1>
        <p class="doc__lede">${esc(d.notes)}</p>
        <div class="gd__scores">${badge(d.score)}${bars(d.score, LB(d))}</div>
        <p class="gd__how"><a href="/guides/how-we-score">How we score</a> · scores are relative to every ${esc(b.scope)} we cover, as of ${asOf}.</p>
        ${contact(d, stock)}
      </div>
    </div>

    <section class="gd__sec">
      <h2>${esc(nm(d))} full specifications</h2>
      ${b.specGroups(d, ct, released(d)).map(([g, rows]) => `<h3>${g}</h3><table class="doc__table gd__table">${rows.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join("")}</table>`).join("")}
      <p class="gd__src">${esc(b.src)}</p>
    </section>

    <section class="gd__sec gd__cols">
      <div>
        <h2>Buying a pre-owned ${esc(nm(d))}? Check these</h2>
        <ul class="doc__list">${b.usedTips(d).map(t => `<li>${t}</li>`).join("")}</ul>
      </div>
      <div>
        <h2>${b.storageH || "Which storage?"}</h2>
        <p>${esc(b.storageTip(d))}</p>
        <h2>Software updates</h2>
        <p>${esc(b.updatesPara(d))}</p>
      </div>
    </section>

    <section class="gd__sec">
      <h2>Compare the ${esc(nm(d))}</h2>
      <div class="catlinks">
        <a class="catlinks__go" href="/compare?d=${d.id}">+ Compare with any ${d.brand === "MacBook" ? "MacBook" : "phone"}</a>
        ${comps.map(ids => `<a href="${cPath(ids)}">${esc(cName(ids))}</a>`).join("")}
        ${[...older, ...newer].map(x => `<a href="${gPath(x)}">${esc(nm(x))} <small>${x.score.overall.toFixed(1)}</small></a>`).join("")}
      </div>
    </section>

    <section class="gd__sec">
      <h2>${esc(nm(d))}: common questions</h2>
      <div class="faq__list gd__faq">${items.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>
    </section>
  </div>
</main>
${scripts(["/js/data.js", "/js/page.js"])}
</body>
</html>
`;
    files.push([`guides/${d.id}.html`, html]); urls.push(gPath(d));
  });

  /* ---------- comparison pages ---------- */
  COMPARISONS.forEach(ids => {
    const ds = ids.map(i => byId[i]);
    const b = B(ds[0]), ct = d => b.camText(d);
    const name = cName(ids);
    const crumbs = [["Home", "/"], ["Guides", "/guides"], [name, cPath(ids)]];
    const best = k => ds.reduce((a, c) => c.score[k] > a.score[k] ? c : a);
    const winner = best("overall");
    const title = fitTitle(`${name}: specs & scores compared`);
    const description = clip(`${name} compared side by side: ${b.cmpWhat || "chip, screen, cameras, battery and updates"}, with our scores. ${nm(winner)} scores highest overall (${winner.score.overall}/10).`, 158);
    const specRows = [["Released", d => released(d)], ...b.cmpRows(ct)];
    const LBL = b.labels || LABELS;
    const verdicts = Object.keys(LBL).map(k => { const w = best(k); return `<li><b>Best ${LBL[k].toLowerCase()}:</b> ${esc(nm(w))} (${w.score[k].toFixed(1)})</li>`; }).join("");
    const html = `${head({ title, description, pathName: cPath(ids), image: OG, ld: [crumbsLd(crumbs)], type: "article" })}
<body>
${ICONS}
<main id="top" class="page gd cmp">
  <div class="wrap">
    ${crumbsHtml(crumbs)}
    <header class="cat__head">
      <p class="label"><span>(VS)</span> Comparison</p>
      <h1 class="doc__title">${ds.map(d => esc(d.brand === "Samsung" || d.brand === "Google" ? full(d) : nm(d))).join(" <em>vs</em> ")}</h1>
      <p class="doc__lede">Specs side by side with our scores. Overall, the <b>${esc(nm(winner))}</b> comes out on top with ${winner.score.overall.toFixed(1)}/10.</p>
      <p class="gd__how"><a href="/compare?d=${ids.join(",")}">Add or swap a device</a> in our compare tool.</p>
    </header>

    <div class="cmp__cards" style="--n:${ds.length}">
      ${ds.map(d => `<div class="cmp__card${d === winner ? " is-win" : ""}">
        ${d === winner ? `<span class="cmp__flag">Highest score</span>` : ""}
        <div class="cmp__art">${drawing(d)}</div>
        <h2><a href="${gPath(d)}">${esc(nm(d))}</a></h2>
        ${badge(d.score)}
        ${bars(d.score, LBL)}
        <a class="textlink" href="${gPath(d)}">Full ${esc(nm(d))} guide</a>
      </div>`).join("")}
    </div>

    <section class="gd__sec">
      <h2>Quick verdict</h2>
      <ul class="doc__list">${verdicts}</ul>
    </section>

    <section class="gd__sec">
      <h2>Specs side by side</h2>
      <div class="cmp__scroll"><table class="doc__table cmp__table">
        <thead><tr><th></th>${ds.map(d => `<th>${esc(nm(d))}</th>`).join("")}</tr></thead>
        <tbody>${specRows.map(([label, f]) => `<tr><td>${label}</td>${ds.map(d => { const v = f(d); return `<td>${esc(v === undefined || v === null || v === "" ? "–" : v)}</td>`; }).join("")}</tr>`).join("")}</tbody>
      </table></div>
      <p class="gd__src">${esc(b.src)} <a href="/guides/how-we-score">How we score</a>.</p>
    </section>

    <section class="gd__sec">
      <h2>Ask us which one we have</h2>
      <p>Tell us your budget and we'll tell you which of these we have in stock, new or pre-owned, or get one for you.</p>
      ${askBtns(`Hi ${NAME}, I'm deciding between the ${name}. Which do you have and at what price?`)}
    </section>
  </div>
</main>
${scripts(["/js/data.js", "/js/page.js"])}
</body>
</html>
`;
    files.push([`compare/${cId(ids)}.html`, html]); urls.push(cPath(ids));
  });

  /* ---------- hub ---------- */
  {
    const crumbs = [["Home", "/"], ["Guides", "/guides"]];
    const brands = [["Apple", "iphone", "iPhone", "iPhones"], ["Samsung", "samsung", "Samsung Galaxy", "Galaxy phones"], ["Google", "pixel", "Google Pixel", "Pixel phones"], ["MacBook", "macbook", "MacBook", "MacBooks"]];
    const title = fitTitle("iPhone, Samsung, Pixel & MacBook guides: specs and scores");
    const description = clip(`Specs, scores and buying tips for ${ALL.length} devices: every iPhone since 2007, Samsung Galaxy, every Google Pixel and every Apple silicon MacBook, plus comparisons.`, 158);
    const row = d => `<li><a href="${gPath(d)}">
        <span class="gd__thumb">${drawing(d)}</span>
        <span class="gd__lname">${esc(nm(d))}</span>
        <span class="gd__lmeta">${esc(B(d).listMeta(d))}</span>
        <span class="gd__lscore">${d.score.overall.toFixed(1)}</span></a></li>`;
    const html = `${head({ title, description, pathName: "/guides", image: OG, ld: [crumbsLd(crumbs), {
      "@context": "https://schema.org", "@type": "CollectionPage", name: "Phone and MacBook guides", url: `${SITE}/guides`,
      mainEntity: { "@type": "ItemList", itemListElement: ALL.map((d, i) => ({ "@type": "ListItem", position: i + 1, url: SITE + gPath(d), name: full(d) })) } }] })}
<body>
${ICONS}
<main id="top" class="page gd">
  <div class="wrap">
    ${crumbsHtml(crumbs)}
    <header class="cat__head">
      <p class="label"><span>(${ALL.length})</span> Device guides</p>
      <h1 class="doc__title">Every phone and MacBook, <em>explained.</em></h1>
      <p class="doc__lede">Full specs, our score out of 10 and buying tips for every iPhone since the original 2007 model, Samsung's Galaxy S, Z Fold, Z Flip, A and Note phones, every Google Pixel since the first one (2016), and every MacBook since Apple silicon (M1, 2020).</p>
      <nav class="catlinks" aria-label="Jump to brand">${brands.map(([, k, l]) => `<a href="#${k}">${l} <small>${ALL.filter(d => B(d).key === k).length}</small></a>`).join("")}<a href="/compare">Compare any devices</a><a href="/guides/how-we-score">How we score</a></nav>
    </header>
    <section class="gd__sec">
      <h2>Popular comparisons</h2>
      <p class="gd__how">Or <a href="/compare">pick your own</a>: any 2 to 4 phones, or any MacBooks.</p>
      <div class="catlinks">${COMPARISONS.map(ids => `<a href="${cPath(ids)}">${esc(cName(ids))}</a>`).join("")}</div>
    </section>
    ${brands.map(([brand, k, l, pl]) => `<section class="gd__sec gd__brand" id="${k}">
      <h2 class="gd__bh">${l}</h2>
      <p class="gd__how">Scores compare ${pl} with each other. <a href="/guides/how-we-score">How we score</a></p>
      ${BRANDS[brand].groups(ALL.filter(d => d.brand === brand)).map(([g, ds]) => `<h3>${esc(g)}</h3>
      <ul class="gd__list">${ds.map(row).join("")}</ul>`).join("")}
    </section>`).join("")}
  </div>
</main>
${scripts(["/js/data.js", "/js/page.js"])}
</body>
</html>
`;
    files.push(["guides.html", html]); urls.unshift("/guides");
  }

  /* ---------- pick-your-own compare tool (/compare?d=a,b,c) ----------
     The page is one static URL (canonical /compare); js/compare.js builds the
     comparison in the browser from js/guides-data.js, which is written here so
     the scores and spec rows come from the same code as the static pages. */
  {
    const kind = d => d.brand === "MacBook" ? "mac" : "phone";
    const data = {
      asOf, wa: S.whatsapp, tel: S.phoneLink, telD: S.phoneDisplay, shop: NAME,
      brands: Object.fromEntries(Object.entries(BRANDS).map(([k, b]) => [b.key, { label: b.label, scope: b.scope, labels: b.labels || LABELS }])),
      curated: COMPARISONS.map(ids => ids.slice()),
      d: ALL.map(d => {
        const b = B(d), ct = x => b.camText(x);
        return {
          id: d.id, n: nm(d), f: full(d), ...(d.short && d.short !== d.name ? { a: d.name } : {}), b: b.key, k: kind(d), y: d.year,
          q: norm([full(d), d.name, d.short || "", d.id.replace(/-/g, " ")].join(" ")),
          art: d.brand === "MacBook" ? "laptop" : d.art, hue: hueOf(d),
          s: d.score,
          c: (d.colours || []).map(x => Array.isArray(x) ? x : [x]), // official colours ([name, hex] or [name]); the admin colour picker uses them

          // shared row names so an iPhone and a Galaxy line up in one table
          r: [["Released", released(d)], ...b.cmpRows(ct).map(([l, f]) => {
            const raw = f(d), v = raw === undefined || raw === null || raw === "" ? "–" : String(raw);
            if (d.brand === "Samsung" && l === "5G") return ["Network", v === "Yes" ? "5G" : v === "No" ? "4G" : v];
            if (d.brand === "Apple" && l === "iOS updates") return ["Updates", v];
            return [l, v];
          })]
        };
      })
    };
    write("js/guides-data.js", `/* written by admin/build.js from admin/devices/*.js: don't edit by hand */\nwindow.BUDDAH_GUIDES = ${JSON.stringify(data)};\n`);

    const crumbs = [["Home", "/"], ["Guides", "/guides"], ["Compare", "/compare"]];
    const title = fitTitle("Compare phones & MacBooks side by side");
    const description = clip(`Pick any 2 to 4 iPhones, Galaxy or Pixel phones, or MacBooks and compare their specs and our scores side by side. ${ALL.length} devices, from the original iPhone to the newest Galaxy and MacBook.`, 158);
    const starters = [["iphone-13", "galaxy-s23"], ["iphone-15-pro-max", "galaxy-s24-ultra"], ["iphone-xr", "iphone-11"], ["galaxy-a55", "galaxy-a56"], ["pixel-9", "galaxy-s24"], ["macbook-air-13-m4", "macbook-pro-14-m4"]].filter(ids => ids.every(i => byId[i]));
    const html = `${head({ title, description, pathName: "/compare", image: OG, ld: [crumbsLd(crumbs)] })}
<body>
${ICONS}
<main id="top" class="page gd cmp">
  <div class="wrap">
    ${crumbsHtml(crumbs)}
    <header class="cat__head">
      <p class="label"><span>(VS)</span> Compare tool</p>
      <h1 class="doc__title">Compare any phones, <em>your way.</em></h1>
      <p class="doc__lede">Pick 2 to 4 devices from ${ALL.length} iPhones, Samsung Galaxy phones, Google Pixels and MacBooks, and see the specs and our scores side by side. Then ask us which one we have.</p>
    </header>

    <section class="ct" id="cmpTool">
      <div class="ct__pick">
        <ul class="ct__chips" id="ctChips" aria-label="Devices you picked"></ul>
        <div class="ct__search">
          <svg class="ct__glass" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>
          <input id="ctQ" type="search" placeholder="Add a device, e.g. iPhone 13 or S24 Ultra" autocomplete="off" spellcheck="false"
            role="combobox" aria-expanded="false" aria-controls="ctList" aria-autocomplete="list" aria-label="Search for a phone or MacBook to compare">
          <ul class="ct__list" id="ctList" role="listbox" hidden></ul>
        </div>
        <p class="ct__hint" id="ctHint">Pick 2 to 4 devices. Phones compare with phones, MacBooks with MacBooks.</p>
      </div>
      <div class="ct__try" id="ctTry">
        <p class="label"><span>(Try)</span> Popular picks</p>
        <div class="catlinks">${starters.map(ids => `<a href="/compare?d=${ids.join(",")}" data-pick="${ids.join(",")}">${ids.map(i => esc(nm(byId[i]))).join(" vs ")}</a>`).join("")}</div>
      </div>
      <div id="ctOut" aria-live="polite"></div>
      <noscript><p class="gd__how">The compare tool needs JavaScript. You can still open any of our ready-made comparisons below.</p></noscript>
    </section>

    <section class="gd__sec">
      <h2>Ready-made comparisons</h2>
      <div class="catlinks">${COMPARISONS.map(ids => `<a href="${cPath(ids)}">${esc(cName(ids))}</a>`).join("")}</div>
      <p class="gd__how"><a href="/guides">All device guides</a> · <a href="/guides/how-we-score">How we score</a></p>
    </section>
  </div>
</main>
${scripts(["/js/data.js", "/js/art.js", "/js/guides-data.js", "/js/page.js", "/js/compare.js"])}
</body>
</html>
`;
    files.push(["compare.html", html]); urls.push("/compare");
  }
  /* ---------- how we score ---------- */
  {
    const crumbs = [["Home", "/"], ["Guides", "/guides"], ["How we score", "/guides/how-we-score"]];
    const title = fitTitle("How we score phones and MacBooks");
    const description = "The exact formulas behind our iPhone, Samsung Galaxy, Google Pixel and MacBook scores: performance, camera or memory, battery, display and years of updates left.";
    const html = `${head({ title, description, pathName: "/guides/how-we-score", image: OG, ld: [crumbsLd(crumbs)] })}
<body>
${ICONS}
<main id="top" class="page">
  <article class="doc wrap">
    ${crumbsHtml(crumbs)}
    <header class="doc__head">
      <p class="label"><span>(?)</span> How we score</p>
      <h1 class="doc__title">Our scores, <em>in the open.</em></h1>
      <p class="doc__lede">Every score comes from the published specs using the same formula, so devices are compared fairly. Scores are relative to the phones we cover and change as newer models arrive.</p>
    </header>
    <section><h2>Overall (out of 10)</h2><p>Phones: Performance 25% + Camera 25% + Battery 20% + Display 15% + Updates left 15%. MacBooks: Performance 30% + Memory & storage 15% + Battery 20% + Display 20% + Updates left 15%.</p>
      <p>Each brand is scored against itself: iPhones against iPhones, Galaxy phones against Galaxy phones, Pixels against Pixels. Brands publish different figures (Apple gives video hours, Samsung and Google give mAh) and use different chips, so a 7.0 iPhone, a 7.0 Galaxy and a 7.0 Pixel aren't directly comparable. MacBooks are scored against MacBooks.</p></section>
    <h2 class="gd__bh">iPhone</h2>
    ${apple.howWeScore}
    <h2 class="gd__bh">Samsung Galaxy</h2>
    ${galaxy.howWeScore}
    <h2 class="gd__bh">Google Pixel</h2>
    ${pixel.howWeScore}
    <h2 class="gd__bh">MacBook</h2>
    ${macbook.howWeScore}
    <section><h2>What scores don't tell you</h2><p>Condition and battery health matter more than any score when you buy pre-owned. Ask us and we'll tell you honestly what's worth it for your budget.</p>
      <div class="doc__btns"><a class="btn btn--ink" href="${esc(wa(`Hi ${NAME}, which phone or laptop would you recommend for my budget?`))}" target="_blank" rel="noopener"><span>Ask on WhatsApp</span><svg class="ic"><use href="#i-chat"/></svg></a></div></section>
  </article>
</main>
${scripts(["/js/data.js", "/js/page.js"])}
</body>
</html>
`;
    files.push(["guides/how-we-score.html", html]); urls.push("/guides/how-we-score");
  }

  files.forEach(([f, h]) => write(f, h));
  // guide link for a shop product with the same name (used on product pages)
  const guideFor = p => { const id = deviceOf(p); return id ? gPath(byId[id]) : null; };
  return { urls, files: files.map(f => f[0]), guideFor, devices: ALL };
};
module.exports.match = match;
