/* ==========================================================================
   BUDDAH: PRODUCT ART
   Every product picture on the site is drawn here as SVG, recoloured per
   colour option. No photos needed; swap for real photos later if you want
   (see README).
   ========================================================================== */
(function () {
  "use strict";

  let uid = 0;

  /* ---- colour helpers -------------------------------------------------- */
  function hexToRgb(hex) {
    const h = hex.replace("#", "");
    const n = parseInt(h.length === 3 ? h.split("").map(c => c + c).join("") : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHex(r, g, b) {
    return "#" + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  }
  // amt -1..1 : negative darkens, positive lightens
  function shade(hex, amt) {
    const [r, g, b] = hexToRgb(hex);
    const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
    return rgbToHex(r + (t - r) * p, g + (t - g) * p, b + (t - b) * p);
  }
  function lum(hex) {
    const [r, g, b] = hexToRgb(hex).map(v => {
      v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  const isLight = hex => lum(hex) > 0.45;

  /* ---- shared bits ----------------------------------------------------- */
  const shadow = (cx, cy, rx) =>
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.11}" fill="#000" opacity=".13"/>`;

  function bodyGrad(id, c) {
    return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${shade(c, 0.16)}"/>
      <stop offset=".55" stop-color="${c}"/>
      <stop offset="1" stop-color="${shade(c, -0.14)}"/>
    </linearGradient>`;
  }

  function lens(x, y, r, ring) {
    return `<circle cx="${x}" cy="${y}" r="${r + 1.8}" fill="${ring}"/>
      <circle cx="${x}" cy="${y}" r="${r}" fill="#0d0e10"/>
      <circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="#1d2530"/>
      <circle cx="${x - r * 0.3}" cy="${y - r * 0.32}" r="${r * 0.2}" fill="#fff" opacity=".55"/>`;
  }

  function cameraBlock(kind, x, y, c) {
    const mod = isLight(c) ? shade(c, -0.08) : shade(c, 0.1);
    const ring = isLight(c) ? shade(c, -0.25) : shade(c, 0.22);
    switch (kind) {
      case "square":
        return `<rect x="${x}" y="${y}" width="40" height="40" rx="11" fill="${mod}" stroke="${shade(c, -0.2)}" stroke-width=".8"/>
          ${lens(x + 11, y + 11, 6.2, ring)}${lens(x + 11, y + 29, 6.2, ring)}${lens(x + 28, y + 20, 6.2, ring)}
          <circle cx="${x + 30}" cy="${y + 7}" r="2.2" fill="#f3e9c6"/><circle cx="${x + 30}" cy="${y + 33}" r="1.6" fill="#222"/>`;
      case "duo":
        return `<rect x="${x}" y="${y}" width="34" height="34" rx="10" fill="${mod}" stroke="${shade(c, -0.2)}" stroke-width=".8"/>
          ${lens(x + 10, y + 10, 5.6, ring)}${lens(x + 24, y + 24, 5.6, ring)}
          <circle cx="${x + 25}" cy="${y + 9}" r="2" fill="#f3e9c6"/>`;
      case "column":
        return `${lens(x + 9, y + 9, 6, ring)}${lens(x + 9, y + 26, 6, ring)}${lens(x + 9, y + 43, 6, ring)}
          <circle cx="${x + 24}" cy="${y + 8}" r="2" fill="#f3e9c6"/>`;
      case "single":
        return `${lens(x + 9, y + 9, 6, ring)}<circle cx="${x + 9}" cy="${y + 24}" r="2" fill="#f3e9c6"/>`;
      case "pair":
        return `<rect x="${x}" y="${y}" width="17" height="38" rx="8.5" fill="${mod}" stroke="${shade(c, -0.2)}" stroke-width=".8"/>
          ${lens(x + 8.5, y + 9.5, 5.6, ring)}${lens(x + 8.5, y + 28.5, 5.6, ring)}<circle cx="${x + 25}" cy="${y + 19}" r="2" fill="#f3e9c6"/>`;
      case "column2":
        return `${lens(x + 9, y + 9, 6, ring)}${lens(x + 9, y + 26, 6, ring)}
          <circle cx="${x + 24}" cy="${y + 8}" r="2" fill="#f3e9c6"/>`;
      case "column4":
        return `${lens(x + 9, y + 9, 6, ring)}${lens(x + 9, y + 26, 6, ring)}${lens(x + 9, y + 43, 6, ring)}
          ${lens(x + 26, y + 18, 4.6, ring)}<circle cx="${x + 26}" cy="${y + 34}" r="2" fill="#f3e9c6"/>`;
      case "visor":
        return `<rect x="${x - 8}" y="${y}" width="76" height="20" rx="10" fill="#17181a"/>
          <rect x="${x - 8}" y="${y}" width="76" height="20" rx="10" fill="url(#visorSheen)" opacity=".35"/>
          ${lens(x + 10, y + 10, 5.6, "#2b2d31")}${lens(x + 27, y + 10, 5.6, "#2b2d31")}
          <circle cx="${x + 46}" cy="${y + 10}" r="2.4" fill="#f3e9c6"/>`;
      default: return "";
    }
  }

  /* ---- drawings -------------------------------------------------------- */
  const draw = {

    phone(c, p) {
      const g = "g" + (++uid);
      const edge = shade(c, -0.28);
      const cam = p.camera || "duo";
      const camX = cam === "visor" ? 70 : 70, camY = cam === "visor" ? 40 : 28;
      return `<defs>${bodyGrad(g, c)}
          <linearGradient id="visorSheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
        </defs>
        ${shadow(100, 188, 46)}
        <rect x="61" y="14" width="78" height="168" rx="17" fill="${edge}"/>
        <rect x="63" y="15.5" width="74" height="165" rx="15.5" fill="url(#${g})"/>
        <path d="M70 20 Q66 60 72 176" stroke="#fff" stroke-width="2" opacity=".18" fill="none" stroke-linecap="round"/>
        <rect x="139" y="52" width="2" height="22" rx="1" fill="${edge}"/>
        <rect x="59" y="46" width="2" height="12" rx="1" fill="${edge}"/>
        <rect x="59" y="62" width="2" height="18" rx="1" fill="${edge}"/>
        ${cameraBlock(cam, camX, camY, c)}`;
    },

    phoneFront(c) {
      const g = "s" + (++uid);
      const edge = shade(c, -0.35);
      return `<defs>
          <linearGradient id="${g}" x1="0" y1="0" x2=".6" y2="1">
            <stop offset="0" stop-color="var(--screen-a, #ff5a1f)"/><stop offset=".55" stop-color="var(--screen-b, #ffb02e)"/><stop offset="1" stop-color="var(--screen-c, #f6e7c8)"/>
          </linearGradient>
          <clipPath id="${g}c"><rect x="65" y="18" width="70" height="160" rx="13"/></clipPath>
        </defs>
        ${shadow(100, 188, 46)}
        <rect x="61" y="14" width="78" height="168" rx="17" fill="${edge}"/>
        <rect x="63" y="16" width="74" height="164" rx="15" fill="#0b0b0c"/>
        <g clip-path="url(#${g}c)">
          <rect x="65" y="18" width="70" height="160" fill="url(#${g})"/>
          <circle cx="132" cy="150" r="46" fill="#15130f" opacity=".9"/>
          <circle cx="132" cy="150" r="28" fill="var(--accent, #ff5a1f)"/>
          <path d="M65 118 Q100 96 135 122 V178 H65Z" fill="#15130f" opacity=".12"/>
        </g>
        <rect x="88" y="23" width="24" height="7" rx="3.5" fill="#0b0b0c"/>
        <text x="100" y="62" text-anchor="middle" font-family="Bricolage Grotesque, system-ui, sans-serif" font-weight="600" font-size="22" fill="#15130f" data-live-time>12:00</text>
        <text x="100" y="44" text-anchor="middle" font-family="JetBrains Mono, ui-monospace, monospace" font-size="5.5" letter-spacing=".8" fill="#15130f" opacity=".75" data-live-date>TODAY</text>
        <rect x="88" y="171" width="24" height="2" rx="1" fill="#15130f" opacity=".5"/>`;
    },

    case(c, p) {
      const g = "g" + (++uid);
      const clear = /clear/i.test(p.name);
      const fill = clear ? "rgba(225,235,242,.55)" : `url(#${g})`;
      const lip = clear ? "rgba(160,180,195,.9)" : shade(c, -0.18);
      const hole = p.camera === "column"
        ? `<rect x="72" y="26" width="22" height="58" rx="11" fill="#151618"/>
           ${lens(83, 35, 5.5, "#2b2d31")}${lens(83, 55, 5.5, "#2b2d31")}${lens(83, 75, 5.5, "#2b2d31")}`
        : p.camera === "square"
        ? `<rect x="68" y="24" width="48" height="48" rx="13" fill="#151618"/>
           ${lens(81, 37, 6, "#2b2d31")}${lens(81, 58, 6, "#2b2d31")}${lens(101, 47, 6, "#2b2d31")}`
        : `<rect x="68" y="24" width="40" height="40" rx="12" fill="#151618"/>
           ${lens(80, 36, 5.6, "#2b2d31")}${lens(96, 52, 5.6, "#2b2d31")}`;
      const inner = clear
        ? `<rect x="64" y="17" width="72" height="162" rx="14" fill="#d9c6c0"/>
           <circle cx="100" cy="112" r="27" fill="none" stroke="#9aa9b4" stroke-width="3" opacity=".8"/>
           <path d="M100 85v-6" stroke="#9aa9b4" stroke-width="3" opacity=".8"/>`
        : "";
      return `<defs>${bodyGrad(g, c)}</defs>
        ${shadow(100, 190, 48)}
        ${inner}
        <rect x="57" y="10" width="86" height="176" rx="21" fill="${fill}" stroke="${lip}" stroke-width="2.5"/>
        <rect x="61" y="14" width="78" height="168" rx="18" fill="none" stroke="#fff" stroke-opacity="${clear ? ".7" : ".12"}" stroke-width="1.2"/>
        ${hole}
        <rect x="141" y="50" width="4" height="26" rx="2" fill="${lip}"/>
        <rect x="55" y="46" width="4" height="34" rx="2" fill="${lip}"/>
        ${clear ? `<path d="M68 150 L120 20" stroke="#fff" stroke-width="7" opacity=".35" stroke-linecap="round"/>` : ""}`;
    },

    charger(c, p) {
      const g = "g" + (++uid);
      const ports = /65/.test(p.id) ? 2 : 1;
      const port = x => `<rect x="${x}" y="150" width="20" height="7" rx="3.5" fill="${isLight(c) ? "#2a2b2e" : "#0c0c0d"}"/>
        <rect x="${x + 5}" y="152.5" width="10" height="2" rx="1" fill="#8b8e94"/>`;
      return `<defs>${bodyGrad(g, c)}</defs>
        ${shadow(100, 184, 44)}
        <rect x="82" y="22" width="9" height="34" rx="2.5" fill="#b9bcc0"/><rect x="109" y="22" width="9" height="34" rx="2.5" fill="#b9bcc0"/>
        <rect x="82" y="22" width="3" height="34" fill="#fff" opacity=".5"/><rect x="109" y="22" width="3" height="34" fill="#fff" opacity=".5"/>
        <rect x="56" y="52" width="88" height="120" rx="16" fill="url(#${g})" stroke="${shade(c, -0.18)}" stroke-width="1.2"/>
        <rect x="56" y="52" width="88" height="16" rx="8" fill="#fff" opacity=".08"/>
        ${ports === 2 ? port(66) + port(114) : port(90)}
        <text x="100" y="108" text-anchor="middle" font-family="JetBrains Mono, monospace" font-weight="700" font-size="16" fill="${isLight(c) ? "#33363a" : "#e8e6e1"}">${ports === 2 ? "65W" : "20W"}</text>
        <text x="100" y="122" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6" letter-spacing="1" fill="${isLight(c) ? "#777" : "#aaa"}">${ports === 2 ? "GaN · PD" : "USB-C · PD"}</text>`;
    },

    cable(c) {
      const dark = shade(c, -0.3), light = shade(c, 0.25);
      const path = "M38 150 C38 70 160 70 160 112 C160 156 64 156 70 112 C76 74 150 70 150 40";
      return `${shadow(100, 186, 60)}
        <path d="${path}" fill="none" stroke="${dark}" stroke-width="11" stroke-linecap="round"/>
        <path d="${path}" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/>
        <path d="${path}" fill="none" stroke="${light}" stroke-width="8" stroke-dasharray="2.5 3.5" opacity=".7"/>
        <g transform="translate(150 40) rotate(-90)"><rect x="-4" y="-8" width="18" height="16" rx="4" fill="#d6d7d9"/><rect x="12" y="-5" width="16" height="10" rx="4" fill="#a7aaae"/><rect x="-4" y="-8" width="18" height="5" rx="2.5" fill="#fff" opacity=".4"/></g>
        <g transform="translate(38 150) rotate(90)"><rect x="-4" y="-8" width="18" height="16" rx="4" fill="#d6d7d9"/><rect x="12" y="-5" width="16" height="10" rx="4" fill="#a7aaae"/></g>`;
    },

    buds(c) {
      const g = "g" + (++uid);
      const edge = isLight(c) ? "#c7c6c1" : shade(c, 0.18);
      const bud = (x, flip) => `<g transform="translate(${x} 0) ${flip ? "scale(-1 1)" : ""}">
          <rect x="-7" y="80" width="14" height="48" rx="7" fill="url(#${g})" stroke="${edge}" stroke-width="1"/>
          <ellipse cx="-2" cy="78" rx="16" ry="15" fill="url(#${g})" stroke="${edge}" stroke-width="1"/>
          <ellipse cx="-10" cy="74" rx="7" ry="8" fill="${isLight(c) ? "#3c3d40" : "#0d0d0e"}"/>
          <circle cx="2" cy="72" r="2" fill="#fff" opacity=".6"/>
        </g>`;
      return `<defs>${bodyGrad(g, c)}</defs>
        ${shadow(100, 186, 56)}
        <path d="M44 118 Q44 100 62 100 H138 Q156 100 156 118 V150 Q156 178 128 178 H72 Q44 178 44 150Z" fill="url(#${g})" stroke="${edge}" stroke-width="1.2"/>
        <path d="M44 118 H156" stroke="${edge}" stroke-width="1.2"/>
        <circle cx="100" cy="140" r="2.5" fill="#57c28a"/>
        ${bud(80, false)}${bud(120, true)}`;
    },

    headphones(c) {
      const g = "g" + (++uid);
      const pad = isLight(c) ? shade(c, -0.1) : shade(c, 0.12);
      return `<defs>${bodyGrad(g, c)}</defs>
        ${shadow(100, 186, 60)}
        <path d="M46 120 V96 a54 54 0 0 1 108 0 V120" fill="none" stroke="${shade(c, -0.15)}" stroke-width="12" stroke-linecap="round"/>
        <path d="M52 96 a48 48 0 0 1 96 0" fill="none" stroke="${pad}" stroke-width="5" stroke-linecap="round"/>
        <rect x="30" y="108" width="36" height="66" rx="18" fill="url(#${g})" stroke="${shade(c, -0.2)}"/>
        <rect x="134" y="108" width="36" height="66" rx="18" fill="url(#${g})" stroke="${shade(c, -0.2)}"/>
        <rect x="58" y="116" width="10" height="50" rx="5" fill="${pad}"/>
        <rect x="132" y="116" width="10" height="50" rx="5" fill="${pad}"/>`;
    },

    powerbank(c, p) {
      const g = "g" + (++uid);
      const cap = /20k/.test(p.id) ? "20K" : "10K";
      return `<defs>${bodyGrad(g, c)}</defs>
        ${shadow(100, 186, 46)}
        <rect x="58" y="22" width="84" height="156" rx="16" fill="url(#${g})" stroke="${shade(c, -0.2)}" stroke-width="1.2"/>
        <rect x="62" y="26" width="10" height="148" rx="5" fill="#fff" opacity=".08"/>
        ${[0, 1, 2, 3].map(i => `<circle cx="${86 + i * 9.5}" cy="150" r="2.6" fill="${i < 3 ? "#57c28a" : (isLight(c) ? "#bbb" : "#444")}"/>`).join("")}
        <rect x="88" y="168" width="24" height="5" rx="2.5" fill="#111"/>
        <text x="100" y="96" text-anchor="middle" font-family="JetBrains Mono, monospace" font-weight="700" font-size="13" fill="${isLight(c) ? "#3a3b3e" : "#e6e3dc"}">${cap}</text>
        <text x="100" y="108" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="5.5" letter-spacing="1" fill="${isLight(c) ? "#777" : "#999"}">mAh · 20W</text>`;
    },

    glass(c) {
      const tint = c;
      return `${shadow(104, 188, 48)}
        <g transform="rotate(-8 100 100)">
          <rect x="66" y="18" width="78" height="166" rx="16" fill="#1a1b1e"/>
          <rect x="60" y="12" width="78" height="166" rx="16" fill="${tint}" fill-opacity=".55" stroke="#9fb3bf" stroke-width="1.5"/>
          <path d="M70 120 L128 30" stroke="#fff" stroke-width="10" opacity=".45" stroke-linecap="round"/>
          <path d="M78 150 L130 70" stroke="#fff" stroke-width="4" opacity=".35" stroke-linecap="round"/>
          <rect x="88" y="20" width="22" height="6" rx="3" fill="#1a1b1e" opacity=".7"/>
          <path d="M138 146 V162 a16 16 0 0 1-16 16 H112 Z" fill="#fff" stroke="#9fb3bf" stroke-width="1.2"/>
        </g>
        <text x="152" y="62" font-family="JetBrains Mono, monospace" font-size="7" fill="#7b8389">9H</text>`;
    },

    watch(c) {
      const g = "g" + (++uid);
      return `<defs>${bodyGrad(g, c)}</defs>
        ${shadow(100, 190, 36)}
        <path d="M76 20 H124 L120 62 H80Z" fill="url(#${g})"/>
        <path d="M80 138 H120 L124 182 H76Z" fill="url(#${g})"/>
        ${[0, 1, 2, 3].map(i => `<circle cx="100" cy="${152 + i * 8}" r="2" fill="${shade(c, -0.25)}"/>`).join("")}
        <rect x="64" y="54" width="72" height="90" rx="22" fill="#2a2b2e"/>
        <rect x="69" y="59" width="62" height="80" rx="18" fill="#060607"/>
        <rect x="136" y="82" width="5" height="18" rx="2.5" fill="#3b3c40"/>
        <circle cx="100" cy="99" r="22" fill="none" stroke="#2a2b2e" stroke-width="5"/>
        <path d="M100 77 a22 22 0 1 1 -20.7 29.5" fill="none" stroke="var(--accent, #ff5a1f)" stroke-width="5" stroke-linecap="round"/>
        <text x="100" y="98" text-anchor="middle" font-family="JetBrains Mono, monospace" font-weight="700" font-size="11" fill="#fff">8,412</text>
        <text x="100" y="108" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="5" fill="#999">STEPS</text>`;
    },

    laptop(c, p) {
      const g = "g" + (++uid), w = "w" + uid;
      const mac = p.os !== "windows";
      const edge = shade(c, -0.25);
      const wall = mac
        ? `<linearGradient id="${w}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(c, 0.35)}"/><stop offset=".5" stop-color="var(--accent, #ff5a1f)"/><stop offset="1" stop-color="#15130f"/></linearGradient>`
        : `<linearGradient id="${w}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9cc3ff"/><stop offset=".6" stop-color="#2f62d9"/><stop offset="1" stop-color="#10275e"/></linearGradient>`;
      const screen = mac
        ? `<rect x="30" y="40" width="140" height="92" rx="3" fill="url(#${w})"/>
           <circle cx="128" cy="98" r="30" fill="#15130f" opacity=".35"/>
           <rect x="30" y="40" width="140" height="6" fill="#000" opacity=".25"/>
           <rect x="92" y="38" width="16" height="6" rx="2" fill="#0b0b0c"/>`
        : `<rect x="32" y="42" width="136" height="88" rx="1" fill="url(#${w})"/>
           <path d="M70 120 Q100 70 150 64" stroke="#fff" stroke-width="10" opacity=".18" fill="none"/>
           <rect x="32" y="123" width="136" height="7" fill="#0f1a33" opacity=".85"/>
           ${[0, 1, 2, 3, 4].map(i => `<rect x="${86 + i * 6}" y="125" width="4" height="3" rx="1" fill="#fff" opacity=".7"/>`).join("")}`;
      return `<defs>${bodyGrad(g, c)}${wall}</defs>
        ${shadow(100, 176, 86)}
        <rect x="24" y="32" width="152" height="108" rx="8" fill="${mac ? "#0b0b0c" : "#161718"}" stroke="${edge}" stroke-width="2.5"/>
        ${screen}
        <path d="M8 142 H192 L184 158 Q182 162 176 162 H24 Q18 162 16 158 Z" fill="url(#${g})" stroke="${edge}" stroke-width="1"/>
        <path d="M8 142 H192" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"/>
        ${mac ? `<path d="M84 142 H116 Q116 147 111 147 H89 Q84 147 84 142Z" fill="${shade(c, -0.18)}"/>` : `<circle cx="22" cy="150" r="1.6" fill="#7cf0a0"/>`}`;
    },

    sleeve(c) {
      const g = "g" + (++uid);
      const stitch = isLight(c) ? shade(c, -0.3) : shade(c, 0.35);
      return `<defs>${bodyGrad(g, c)}</defs>
        ${shadow(100, 176, 80)}
        <rect x="22" y="36" width="156" height="128" rx="18" fill="url(#${g})" stroke="${shade(c, -0.25)}" stroke-width="1.5"/>
        <rect x="30" y="44" width="140" height="112" rx="13" fill="none" stroke="${stitch}" stroke-width="1.2" stroke-dasharray="4 3"/>
        <rect x="44" y="96" width="112" height="56" rx="10" fill="${shade(c, -0.08)}" stroke="${shade(c, -0.25)}"/>
        <path d="M44 104 H156" stroke="${stitch}" stroke-width="1" stroke-dasharray="4 3"/>
        <rect x="88" y="28" width="24" height="18" rx="5" fill="#b48a5e" stroke="${shade("#b48a5e", -0.3)}"/>
        <circle cx="100" cy="40" r="3" fill="#2a2a2a"/>
        <text x="100" y="132" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7" letter-spacing="1.5" fill="${stitch}">BUDDHA THE PLUG</text>`;
    },

    carmount(c) {
      return `${shadow(100, 186, 50)}
        <g fill="#2c2d30">${[0, 1, 2, 3].map(i => `<rect x="34" y="${96 + i * 16}" width="132" height="8" rx="4"/>`).join("")}</g>
        <rect x="92" y="100" width="16" height="46" rx="4" fill="${shade(c, 0.12)}"/>
        <circle cx="100" cy="84" r="44" fill="${c}" stroke="${shade(c, 0.2)}" stroke-width="3"/>
        <circle cx="100" cy="84" r="32" fill="none" stroke="${shade(c, 0.3)}" stroke-width="2" stroke-dasharray="3 3"/>
        <circle cx="100" cy="84" r="5" fill="var(--accent, #ff5a1f)"/>`;
    }
  };

  /**
   * Render product art.
   * @param {object} product  item from BUDDAH.products
   * @param {string} [colour] hex, defaults to first colour
   * @param {string} [kind]   override drawing (e.g. "phoneFront")
   */
  function render(product, colour, kind) {
    const c = colour || (product.colours && product.colours[0][1]) || "#2b2d30";
    const fn = draw[kind || product.art] || draw.phone;
    return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${product.name || "Phone"}">${fn(c, product)}</svg>`;
  }

  window.BuddahArt = { render, shade, isLight };
})();
