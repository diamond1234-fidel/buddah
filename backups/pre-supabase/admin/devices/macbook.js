/* ==========================================================================
   MacBook specs for the device guides (/guides/...). Apple silicon only (2020+).
   Sources: Apple's tech specs and compare pages (current models, checked
   December 2026), Wikipedia's MacBook Air / MacBook Pro / MacBook Neo spec
   tables, and MacRumors' report of the Oct 2026 OLED MacBook Pro launch.
   Pro/Max models of the same size and year share one guide; scores use the
   entry chip (the first in `chips`).
   Fields:
     line       "Air" | "Pro" | "Neo"      size  inches     chips  chip options
     ram / storage  {base, max} in GB      video  Apple's video playback hours (entry chip)
     panel      "retina" | "liquid" | "xdr" | "oled"     nits  SDR brightness   hdr  peak HDR nits
     ports      [text...]   tb  number of Thunderbolt ports   magsafe, hdmi, sd  true/false
     displays   external displays text   camera   text   fanless  true for Air/Neo
     weight kg (left out if not confirmed)   touch  touchscreen   touchBar  13-inch Pro 2020–22
     colours    [name, hex]   notes  our own buyer's notes
   ========================================================================== */
const SG = ["Space Grey", "#7d7e80"], SV = ["Silver", "#d9dadc"], SB = ["Space Black", "#2e2f31"],
  MID = ["Midnight", "#2e3641"], STAR = ["Starlight", "#e3dccf"], SKY = ["Sky Blue", "#b9cfe0"], GOLD = ["Gold", "#e7cfb2"];
const TB_AIR = ["2× Thunderbolt / USB 4 (USB-C)", "MagSafe 3", "3.5 mm headphone jack"];
const TB4_AIR = ["2× Thunderbolt 4 (USB-C)", "MagSafe 3", "3.5 mm headphone jack"];
const PRO_IO = n => [`3× Thunderbolt ${n} (USB-C)`, "HDMI", "SDXC card slot", "MagSafe 3", "3.5 mm headphone jack"];
const proIO = n => ({ tb: 3, tb5: n === 5, magsafe: true, hdmi: true, sd: true, ports: PRO_IO(n) });

module.exports = [
  /* ---------------- MacBook Air ---------------- */
  { id: "macbook-air-m1", line: "Air", name: "MacBook Air (M1, 2020)", short: "MacBook Air M1", year: 2020, month: 11, chips: ["M1"], size: 13.3,
    cpu: "8-core CPU, 7 or 8-core GPU", ram: { base: 8, max: 16 }, storage: { base: 256, max: 2048 }, video: 18,
    panel: "retina", nits: 400, tb: 2, ports: ["2× Thunderbolt / USB 4 (USB-C)", "3.5 mm headphone jack"], displays: "1", camera: "720p FaceTime HD", fanless: true, weight: 1.27,
    colours: [GOLD, SV, SG],
    notes: "The laptop that started Apple silicon, and still a great budget Mac: silent (no fan), fast for school and office work, and long battery life. No MagSafe, only one external screen, and the 8GB version struggles with many browser tabs." },
  { id: "macbook-air-13-m2", line: "Air", name: "MacBook Air 13-inch (M2, 2022)", short: "MacBook Air 13 M2", year: 2022, month: 7, chips: ["M2"], size: 13.6,
    cpu: "8-core CPU, 8 or 10-core GPU", ram: { base: 8, max: 24 }, storage: { base: 256, max: 2048 }, video: 18,
    panel: "liquid", nits: 500, tb: 2, magsafe: true, ports: TB_AIR, displays: "1", camera: "1080p FaceTime HD", fanless: true, weight: 1.24,
    colours: [MID, STAR, SG, SV],
    notes: "The modern flat design with MagSafe charging, a bigger screen and a 1080p camera. A strong pre-owned choice; get 16GB RAM if you can, and avoid the 256GB version if you edit video (its storage is slower)." },
  { id: "macbook-air-15-m2", line: "Air", name: "MacBook Air 15-inch (M2, 2023)", short: "MacBook Air 15 M2", year: 2023, month: 6, chips: ["M2"], size: 15.3,
    cpu: "8-core CPU, 10-core GPU", ram: { base: 8, max: 24 }, storage: { base: 256, max: 2048 }, video: 18,
    panel: "liquid", nits: 500, tb: 2, magsafe: true, ports: TB_AIR, displays: "1", camera: "1080p FaceTime HD", fanless: true, weight: 1.51,
    colours: [MID, STAR, SG, SV],
    notes: "A big 15-inch screen in a thin, silent body. Great for spreadsheets and watching films. Same chip as the 13-inch M2, so it isn't faster, just bigger." },
  { id: "macbook-air-13-m3", line: "Air", name: "MacBook Air 13-inch (M3, 2024)", short: "MacBook Air 13 M3", year: 2024, month: 3, chips: ["M3"], size: 13.6,
    cpu: "8-core CPU, 8 or 10-core GPU", ram: { base: 8, max: 24 }, storage: { base: 256, max: 2048 }, video: 18,
    panel: "liquid", nits: 500, tb: 2, magsafe: true, ports: TB_AIR, displays: "2 (with the lid closed)", camera: "1080p FaceTime HD", fanless: true, weight: 1.24,
    colours: [MID, STAR, SG, SV],
    notes: "Faster than the M2 and can drive two external screens with the lid closed. Apple raised the base RAM to 16GB in late 2024, so check which version you're getting." },
  { id: "macbook-air-15-m3", line: "Air", name: "MacBook Air 15-inch (M3, 2024)", short: "MacBook Air 15 M3", year: 2024, month: 3, chips: ["M3"], size: 15.3,
    cpu: "8-core CPU, 10-core GPU", ram: { base: 8, max: 24 }, storage: { base: 256, max: 2048 }, video: 18,
    panel: "liquid", nits: 500, tb: 2, magsafe: true, ports: TB_AIR, displays: "2 (with the lid closed)", camera: "1080p FaceTime HD", fanless: true, weight: 1.51,
    colours: [MID, STAR, SG, SV],
    notes: "The 15-inch Air with the faster M3 chip and support for two external screens (lid closed). A great big-screen laptop that stays silent." },
  { id: "macbook-air-13-m4", line: "Air", name: "MacBook Air 13-inch (M4, 2025)", short: "MacBook Air 13 M4", year: 2025, month: 3, chips: ["M4"], size: 13.6,
    cpu: "10-core CPU, 8 or 10-core GPU", ram: { base: 16, max: 32 }, storage: { base: 256, max: 2048 }, video: 18,
    panel: "liquid", nits: 500, tb: 2, magsafe: true, ports: TB4_AIR, displays: "2", camera: "12MP Center Stage", fanless: true, weight: 1.24,
    colours: [SKY, SV, STAR, MID],
    notes: "16GB RAM as standard, two external screens with the lid open, and a 12MP Center Stage camera that keeps you in frame on calls. The best-value Air for most people." },
  { id: "macbook-air-15-m4", line: "Air", name: "MacBook Air 15-inch (M4, 2025)", short: "MacBook Air 15 M4", year: 2025, month: 3, chips: ["M4"], size: 15.3,
    cpu: "10-core CPU, 10-core GPU", ram: { base: 16, max: 32 }, storage: { base: 256, max: 2048 }, video: 18,
    panel: "liquid", nits: 500, tb: 2, magsafe: true, ports: TB4_AIR, displays: "2", camera: "12MP Center Stage", fanless: true, weight: 1.51,
    colours: [SKY, SV, STAR, MID],
    notes: "The big-screen Air with 16GB RAM as standard and the 12MP Center Stage camera. A great all-round laptop for work and study." },
  { id: "macbook-air-13-m5", line: "Air", name: "MacBook Air 13-inch (M5, 2026)", short: "MacBook Air 13 M5", year: 2026, month: 3, chips: ["M5"], size: 13.6,
    cpu: "10-core CPU, 8 or 10-core GPU", ram: { base: 16, max: 32 }, storage: { base: 512, max: 4096 }, video: 18,
    panel: "liquid", nits: 500, tb: 2, magsafe: true, ports: TB4_AIR, displays: "2", camera: "12MP Center Stage", fanless: true, weight: 1.23,
    colours: [SKY, SV, STAR, MID],
    notes: "The newest Air now starts at 512GB storage, with the faster M5 chip and 16GB RAM. Silent, light and good for years of updates." },
  { id: "macbook-air-15-m5", line: "Air", name: "MacBook Air 15-inch (M5, 2026)", short: "MacBook Air 15 M5", year: 2026, month: 3, chips: ["M5"], size: 15.3,
    cpu: "10-core CPU, 10-core GPU", ram: { base: 16, max: 32 }, storage: { base: 512, max: 4096 }, video: 18,
    panel: "liquid", nits: 500, tb: 2, magsafe: true, ports: TB4_AIR, displays: "2", camera: "12MP Center Stage", fanless: true, weight: 1.51,
    colours: [SKY, SV, STAR, MID],
    notes: "The 15-inch Air with M5 and 512GB to start. The easiest big-screen Mac to recommend in 2026." },

  /* ---------------- MacBook Neo ---------------- */
  { id: "macbook-neo", line: "Neo", name: "MacBook Neo (A18 Pro, 2026)", short: "MacBook Neo", year: 2026, month: 3, chips: ["A18 Pro"], size: 13,
    cpu: "6-core CPU, 5-core GPU", ram: { base: 8, max: 8 }, storage: { base: 256, max: 512 }, video: 16,
    panel: "liquid", nits: 500, tb: 0, ports: ["1× USB 3 (USB-C, also DisplayPort)", "1× USB 2 (USB-C)", "3.5 mm headphone jack"], displays: "1 (up to 4K 60Hz)", camera: "1080p FaceTime HD", fanless: true, weight: 1.23,
    touchIdNote: "Touch ID only on the 512GB model",
    colours: [SV, ["Blush", "#ecc9c4"], ["Citrus", "#e6e29a"], ["Indigo", "#4b4f86"]],
    notes: "Apple's cheapest MacBook, using the iPhone 16 Pro's A18 Pro chip. Fine for school, browsing and office work. The trade-offs: 8GB RAM you can't upgrade, slower ports and no Touch ID on the 256GB model." },

  /* ---------------- MacBook Pro 13-inch ---------------- */
  { id: "macbook-pro-13-m1", line: "Pro", name: "MacBook Pro 13-inch (M1, 2020)", short: "MacBook Pro 13 M1", year: 2020, month: 11, chips: ["M1"], size: 13.3,
    cpu: "8-core CPU, 8-core GPU", ram: { base: 8, max: 16 }, storage: { base: 256, max: 2048 }, video: 20,
    panel: "retina", nits: 500, tb: 2, ports: ["2× Thunderbolt / USB 4 (USB-C)", "3.5 mm headphone jack"], displays: "1", camera: "720p FaceTime HD", touchBar: true, weight: 1.4,
    colours: [SG, SV],
    notes: "Same M1 chip as the Air, but with a fan (so it holds full speed longer), a Touch Bar and longer battery life. Good value pre-owned; check the battery cycle count." },
  { id: "macbook-pro-13-m2", line: "Pro", name: "MacBook Pro 13-inch (M2, 2022)", short: "MacBook Pro 13 M2", year: 2022, month: 6, chips: ["M2"], size: 13.3,
    cpu: "8-core CPU, 10-core GPU", ram: { base: 8, max: 24 }, storage: { base: 256, max: 2048 }, video: 20,
    panel: "retina", nits: 500, tb: 2, ports: ["2× Thunderbolt / USB 4 (USB-C)", "3.5 mm headphone jack"], displays: "1", camera: "720p FaceTime HD", touchBar: true, weight: 1.4,
    colours: [SG, SV],
    notes: "The last Mac with a Touch Bar. Long battery life and a fan, but the old design, 720p camera and no MagSafe. A 14-inch M1 Pro is often a better buy for similar money." },

  /* ---------------- MacBook Pro 14-inch ---------------- */
  { id: "macbook-pro-14-m1-pro", line: "Pro", name: "MacBook Pro 14-inch (M1 Pro / M1 Max, 2021)", short: "MacBook Pro 14 M1 Pro", year: 2021, month: 10, chips: ["M1 Pro", "M1 Max"], size: 14.2,
    cpu: "8 or 10-core CPU, 14 to 32-core GPU", ram: { base: 16, max: 64 }, storage: { base: 512, max: 8192 }, video: 17,
    panel: "xdr", nits: 500, hdr: 1600, ...proIO(4), displays: "2 (M1 Pro) or 4 (M1 Max)", camera: "1080p FaceTime HD", weight: 1.6,
    colours: [SG, SV],
    notes: "The redesign that brought back HDMI, the SD card slot and MagSafe, with a stunning mini-LED 120Hz screen. Still a powerful machine for editing and design at a used price." },
  { id: "macbook-pro-14-m2-pro", line: "Pro", name: "MacBook Pro 14-inch (M2 Pro / M2 Max, 2023)", short: "MacBook Pro 14 M2 Pro", year: 2023, month: 1, chips: ["M2 Pro", "M2 Max"], size: 14.2,
    cpu: "10 or 12-core CPU, 16 to 38-core GPU", ram: { base: 16, max: 96 }, storage: { base: 512, max: 8192 }, video: 18,
    panel: "xdr", nits: 500, hdr: 1600, ...proIO(4), displays: "2 (M2 Pro) or 4 (M2 Max)", camera: "1080p FaceTime HD", weight: 1.6,
    colours: [SG, SV],
    notes: "A faster M1 Pro with slightly better battery life and HDMI 2.1. A sweet spot for pre-owned pro laptops." },
  { id: "macbook-pro-14-m3", line: "Pro", name: "MacBook Pro 14-inch (M3, 2023)", short: "MacBook Pro 14 M3", year: 2023, month: 11, chips: ["M3"], size: 14.2,
    cpu: "8-core CPU, 10-core GPU", ram: { base: 8, max: 24 }, storage: { base: 512, max: 2048 }, video: 22,
    panel: "xdr", nits: 600, hdr: 1600, tb: 2, magsafe: true, hdmi: true, sd: true, ports: ["2× Thunderbolt / USB 4 (USB-C)", "HDMI", "SDXC card slot", "MagSafe 3", "3.5 mm headphone jack"], displays: "1", camera: "1080p FaceTime HD", weight: 1.55,
    colours: [SG, SV],
    notes: "The cheapest way into the 14-inch Pro design with the mini-LED screen. Only two Thunderbolt ports and one external display. The 8GB version is limiting; look for 16GB." },
  { id: "macbook-pro-14-m3-pro", line: "Pro", name: "MacBook Pro 14-inch (M3 Pro / M3 Max, 2023)", short: "MacBook Pro 14 M3 Pro", year: 2023, month: 11, chips: ["M3 Pro", "M3 Max"], size: 14.2,
    cpu: "11 to 16-core CPU, 14 to 40-core GPU", ram: { base: 18, max: 128 }, storage: { base: 512, max: 8192 }, video: 18,
    panel: "xdr", nits: 600, hdr: 1600, ...proIO(4), displays: "2 (M3 Pro) or 4 (M3 Max)", camera: "1080p FaceTime HD", weight: 1.61,
    colours: [SB, SV],
    notes: "Introduced Space Black, which hides fingerprints. The M3 Max version is a workstation in a backpack; the M3 Pro is plenty for most editors and developers." },
  { id: "macbook-pro-14-m4", line: "Pro", name: "MacBook Pro 14-inch (M4, 2024)", short: "MacBook Pro 14 M4", year: 2024, month: 11, chips: ["M4"], size: 14.2,
    cpu: "10-core CPU, 10-core GPU", ram: { base: 16, max: 32 }, storage: { base: 512, max: 2048 }, video: 24,
    panel: "xdr", nits: 1000, hdr: 1600, ...proIO(4), displays: "2", camera: "12MP Center Stage", weight: 1.55,
    colours: [SB, SV],
    notes: "16GB RAM as standard, three Thunderbolt ports, a brighter screen and up to 24 hours of video. The best-value 14-inch Pro of its generation." },
  { id: "macbook-pro-14-m4-pro", line: "Pro", name: "MacBook Pro 14-inch (M4 Pro / M4 Max, 2024)", short: "MacBook Pro 14 M4 Pro", year: 2024, month: 11, chips: ["M4 Pro", "M4 Max"], size: 14.2,
    cpu: "12 to 16-core CPU, 16 to 40-core GPU", ram: { base: 24, max: 128 }, storage: { base: 512, max: 8192 }, video: 22,
    panel: "xdr", nits: 1000, hdr: 1600, ...proIO(5), displays: "2 (M4 Pro) or 4 (M4 Max)", camera: "12MP Center Stage", weight: 1.6,
    colours: [SB, SV],
    notes: "Thunderbolt 5 ports, 24GB RAM to start and big performance gains. A long-term pro machine even pre-owned." },
  { id: "macbook-pro-14-m5", line: "Pro", name: "MacBook Pro 14-inch (M5, 2025)", short: "MacBook Pro 14 M5", year: 2025, month: 10, chips: ["M5"], size: 14.2,
    cpu: "10-core CPU, 10-core GPU", ram: { base: 16, max: 32 }, storage: { base: 512, max: 4096 }, video: 24,
    panel: "xdr", nits: 1000, hdr: 1600, ...proIO(4), displays: "2", camera: "12MP Center Stage", weight: 1.55,
    colours: [SB, SV],
    notes: "The M5 brought a big jump in graphics and AI speed to the base 14-inch Pro. Same great screen and battery as the M4." },
  { id: "macbook-pro-14-m5-pro", line: "Pro", name: "MacBook Pro 14-inch (M5 Pro / M5 Max, 2026)", short: "MacBook Pro 14 M5 Pro", year: 2026, month: 3, chips: ["M5 Pro", "M5 Max"], size: 14.2,
    cpu: "15 or 18-core CPU, 16 to 40-core GPU", ram: { base: 24, max: 128 }, storage: { base: 1024, max: 8192 }, video: 22,
    panel: "xdr", nits: 1000, hdr: 1600, ...proIO(5), displays: "3 (M5 Pro) or 4 (M5 Max)", camera: "12MP Center Stage", weight: 1.6,
    colours: [SB, SV],
    notes: "The mini-LED Pro with M5 Pro or M5 Max, now starting at 1TB. Still sold alongside the new OLED model, and cheaper." },
  { id: "macbook-pro-14-m6", line: "Pro", name: "MacBook Pro 14-inch (M6, 2026)", short: "MacBook Pro 14 M6", year: 2026, month: 11, chips: ["M6"], size: 14.2,
    cpu: "12-core CPU, 12-core GPU", ram: { base: 16, max: 32 }, storage: { base: 1024, max: 4096 }, video: 24,
    panel: "xdr", nits: 1000, hdr: 1600, ...proIO(4), displays: "2", camera: "12MP Center Stage", weight: 1.55,
    colours: [SB, SV],
    notes: "The newest base MacBook Pro: the M6 chip, 1TB storage to start and 24 hours of video. Keeps the mini-LED screen; the OLED touchscreen is only on the Pro/Max models." },
  { id: "macbook-pro-14-oled", line: "Pro", name: "MacBook Pro 14-inch OLED (M5 Pro / M5 Max, 2026)", short: "MacBook Pro 14 OLED", year: 2026, month: 11, chips: ["M5 Pro", "M5 Max"], size: 14.2,
    cpu: "Up to 18-core CPU, up to 40-core GPU", ram: { base: 24, max: 128 }, storage: { base: 1024, max: 16384 }, video: 22,
    panel: "oled", nits: 2000, hdr: 2000, touch: true, ...proIO(5), displays: "Up to 4",
    colours: [], hue: "#2e2f31", newDesign: true, // cooling & Touch ID not confirmed in our sources: rows hidden
    notes: "Apple's first OLED and first touchscreen Mac, with a 'PROLED XDR' tandem OLED screen up to 2,000 nits and a thinner, lighter body. It uses the same M5 Pro and M5 Max chips as the March 2026 model, so you're paying for the screen and design." },

  /* ---------------- MacBook Pro 16-inch ---------------- */
  { id: "macbook-pro-16-m1-pro", line: "Pro", name: "MacBook Pro 16-inch (M1 Pro / M1 Max, 2021)", short: "MacBook Pro 16 M1 Pro", year: 2021, month: 10, chips: ["M1 Pro", "M1 Max"], size: 16.2,
    cpu: "10-core CPU, 16 to 32-core GPU", ram: { base: 16, max: 64 }, storage: { base: 512, max: 8192 }, video: 21,
    panel: "xdr", nits: 500, hdr: 1600, ...proIO(4), displays: "2 (M1 Pro) or 4 (M1 Max)", camera: "1080p FaceTime HD", weight: 2.1,
    colours: [SG, SV],
    notes: "Huge mini-LED screen, superb speakers and excellent battery life. Heavy at about 2.1kg, but a brilliant used workstation." },
  { id: "macbook-pro-16-m2-pro", line: "Pro", name: "MacBook Pro 16-inch (M2 Pro / M2 Max, 2023)", short: "MacBook Pro 16 M2 Pro", year: 2023, month: 1, chips: ["M2 Pro", "M2 Max"], size: 16.2,
    cpu: "12-core CPU, 19 to 38-core GPU", ram: { base: 16, max: 96 }, storage: { base: 512, max: 8192 }, video: 22,
    panel: "xdr", nits: 500, hdr: 1600, ...proIO(4), displays: "2 (M2 Pro) or 4 (M2 Max)", camera: "1080p FaceTime HD", weight: 2.15,
    colours: [SG, SV],
    notes: "The 16-inch with M2 Pro or Max and up to 22 hours of video. Big, fast and great value pre-owned for video editors." },
  { id: "macbook-pro-16-m3-pro", line: "Pro", name: "MacBook Pro 16-inch (M3 Pro / M3 Max, 2023)", short: "MacBook Pro 16 M3 Pro", year: 2023, month: 11, chips: ["M3 Pro", "M3 Max"], size: 16.2,
    cpu: "12 to 16-core CPU, 18 to 40-core GPU", ram: { base: 18, max: 128 }, storage: { base: 512, max: 8192 }, video: 22,
    panel: "xdr", nits: 600, hdr: 1600, ...proIO(4), displays: "2 (M3 Pro) or 4 (M3 Max)", camera: "1080p FaceTime HD", weight: 2.14,
    colours: [SB, SV],
    notes: "Space Black, a brighter screen and the powerful M3 Max option. A favourite with 3D artists and video editors." },
  { id: "macbook-pro-16-m4-pro", line: "Pro", name: "MacBook Pro 16-inch (M4 Pro / M4 Max, 2024)", short: "MacBook Pro 16 M4 Pro", year: 2024, month: 11, chips: ["M4 Pro", "M4 Max"], size: 16.2,
    cpu: "14 or 16-core CPU, 20 to 40-core GPU", ram: { base: 24, max: 128 }, storage: { base: 512, max: 8192 }, video: 24,
    panel: "xdr", nits: 1000, hdr: 1600, ...proIO(5), displays: "2 (M4 Pro) or 4 (M4 Max)", camera: "12MP Center Stage", weight: 2.14,
    colours: [SB, SV],
    notes: "Thunderbolt 5, a 1,000-nit screen and up to 24 hours of video. One of the best laptops ever made for heavy work." },
  { id: "macbook-pro-16-m5-pro", line: "Pro", name: "MacBook Pro 16-inch (M5 Pro / M5 Max, 2026)", short: "MacBook Pro 16 M5 Pro", year: 2026, month: 3, chips: ["M5 Pro", "M5 Max"], size: 16.2,
    cpu: "18-core CPU, 20 to 40-core GPU", ram: { base: 24, max: 128 }, storage: { base: 1024, max: 8192 }, video: 24,
    panel: "xdr", nits: 1000, hdr: 1600, ...proIO(5), displays: "3 (M5 Pro) or 4 (M5 Max)", camera: "12MP Center Stage", weight: 2.14,
    colours: [SB, SV],
    notes: "The mini-LED 16-inch with M5 Pro or M5 Max, starting at 1TB. Same chips as the new OLED model for less money." },
  { id: "macbook-pro-16-oled", line: "Pro", name: "MacBook Pro 16-inch OLED (M5 Pro / M5 Max, 2026)", short: "MacBook Pro 16 OLED", year: 2026, month: 11, chips: ["M5 Pro", "M5 Max"], size: 16.3,
    cpu: "18-core CPU, up to 40-core GPU", ram: { base: 24, max: 128 }, storage: { base: 1024, max: 16384 }, video: 24,
    panel: "oled", nits: 2000, hdr: 2000, touch: true, ...proIO(5), displays: "Up to 4",
    colours: [], hue: "#2e2f31", newDesign: true, // cooling & Touch ID not confirmed in our sources: rows hidden
    notes: "The biggest OLED touchscreen Mac: a 16.3-inch PROLED XDR screen up to 2,000 nits in a thinner, lighter body. Same M5 Pro and M5 Max chips as the March 2026 16-inch." }
];
