/* SAVE AS: legacypages.js · LOCATION: C:/MarvelApps/dayhub/legacypages.js
 * LEGACY HUB - every page and popup, drawn the way Scott's design package shows them ("Green & Gold": evergreen header with leaves, gold
 * buttons, ivory page, sage cards; page 17 is the phone layout: My Legacy, the Legacy Readiness ring, Total Assets, Document Review, Quick
 * Actions, bottom bar Home / Family / Records / More). Pictures are the person's own photos or the simple drawings below, never pictures of
 * real-looking people. Every figure on every page comes from the person's own entries (legacy.js). Loaded after legacy.js. */
"use strict";

// ------------------------------------------------------------ icons: thin line drawings, color from the text around them
const LG_ICON = {
  home: '<path d="M3 10.5 12 3l9 7.5M5 9.5V20h5v-6h4v6h5V9.5"/>',
  people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="8.5" r="2.6"/><path d="M16 14.2c2.8.3 5 2.6 5 5.8"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="m3 17 5-5 4 4 3-3 6 6"/>',
  coins: '<ellipse cx="12" cy="6" rx="7" ry="2.6"/><path d="M5 6v4c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6M5 10v4c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-4M5 14v4c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-4"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6"/>',
  heart: '<path d="M12 20s-7-4.4-9-8.6C1.6 8.4 3.4 5 6.8 5c2 0 3.4 1.1 5.2 3 1.8-1.9 3.2-3 5.2-3 3.4 0 5.2 3.4 3.8 6.4C19 15.6 12 20 12 20z"/>',
  shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6z"/><path d="m8.8 12.2 2.2 2.2 4.3-4.4"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>', bell: '<path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', chev: '<path d="m9 5 7 7-7 7"/>', back: '<path d="m15 5-7 7 7 7"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  checkc: '<circle cx="12" cy="12" r="8.5"/><path d="m8 12.3 2.7 2.7 5.3-5.5"/>', circle: '<circle cx="12" cy="12" r="8.5"/>', half: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17" class="lg-fillhalf"/>',
  upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>', download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  gift: '<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8c-1.5-3-5-3.5-5-1.2C7 8 9.5 8 12 8c2.5 0 5 0 5-1.2 0-2.3-3.5-1.8-5 1.2"/>',
  more: '<circle cx="5" cy="12" r="1.4" class="lg-dotf"/><circle cx="12" cy="12" r="1.4" class="lg-dotf"/><circle cx="19" cy="12" r="1.4" class="lg-dotf"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>', lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5v-3a4 4 0 0 1 8 0v3"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5 12 13l8.5-6.5"/>', phone: '<path d="M5 4h3.5L10 8 8 9.3a11 11 0 0 0 6.7 6.7L16 14l4 1.5V19a1.5 1.5 0 0 1-1.6 1.5C10.5 20 4 13.5 3.5 5.6A1.5 1.5 0 0 1 5 4z"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>', play: '<path d="M8 5.5v13l11-6.5z"/>',
  star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>', trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>', print: '<path d="M7 9V3.5h10V9M7 17H4.5v-7a1 1 0 0 1 1-1h13a1 1 0 0 1 1 1v7H17M7 14h10v6.5H7z"/>',
  share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/>',
  sparkle: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.5 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.5-3.5-8.5s1-5.9 3.5-8.5"/>',
  vase: '<path d="M9 3h6M10 3v3c-3 1.5-4.5 4-4.5 7.2 0 4 2.8 7.8 6.5 7.8s6.5-3.8 6.5-7.8C18.5 10 17 7.5 14 6V3"/>',
  music: '<path d="M9 18V5.5l11-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>', pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
  box: '<rect x="3.5" y="4" width="17" height="5" rx="1"/><path d="M5 9v10.5h14V9M10 13h4"/>', leaf: '<path d="M5 19C5 10 11 4.5 20 4c-.3 9-6 15-15 15zM5 19c3-4 6-7 10-9.5"/>',
  book: '<path d="M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-.5V19c-2.5-1.5-5.5-1.5-8 .5-2.5-2-5.5-2-8-.5zM12 6v13.5"/>', video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10.5 21 7.5v9l-5-3"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.2"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', user: '<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20.5c0-4 3.4-6.8 7.5-6.8s7.5 2.8 7.5 6.8"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/>', scale: '<path d="M12 4v16M6 20h12M5 7h14M7.5 7l-3 6.5a3 3 0 0 0 6 0zM16.5 7l-3 6.5a3 3 0 0 0 6 0z"/>',
  chart: '<path d="M5 20v-7M10 20V9M15 20v-9M20 20V5"/>', bank: '<path d="M3.5 9.5 12 4.5l8.5 5M5 10v8M9.7 10v8M14.3 10v8M19 10v8M3.5 20h17"/>',
  car: '<path d="m5 12 2-5h10l2 5M4 12h16v5H4zM6 17v2M18 17v2"/><circle cx="7.5" cy="14.5" r="1"/><circle cx="16.5" cy="14.5" r="1"/>', frame: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="m4 16 4.5-4.5 3.5 3.5 2.5-2.5 5.5 5.5"/><circle cx="9" cy="9" r="1.5"/>',
  brief: '<rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5V5h6v2.5M3.5 12.5h17"/>', umbrella: '<path d="M3 12a9 9 0 0 1 18 0zM12 12v6.5a2 2 0 0 1-4 0M12 3v.5"/>',
  cloud: '<path d="M7 18h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.6-1.5A4.5 4.5 0 0 0 7 18z"/>', eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="m3 3 18 18M10.6 6c.5-.1.9-.1 1.4-.1C18 5.9 21.5 12 21.5 12a17 17 0 0 1-3 3.6M6.4 6.9C3.9 8.5 2.5 12 2.5 12S6 18.5 12 18.5c1.6 0 3-.4 4.2-1"/>',
  help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.5a2.6 2.6 0 1 1 3.4 2.5c-.6.2-.9.8-.9 1.4v.6M12 17v.2"/>', zin: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2M8 11h6M11 8v6"/>',
  zout: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2M8 11h6"/>', rew: '<path d="M11 7 5 12l6 5zM19 7l-6 5 6 5z"/>', fwd: '<path d="m13 7 6 5-6 5zM5 7l6 5-6 5z"/>',
  full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>', clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2"/>',
  tools: '<path d="M14.5 6.5a4 4 0 0 0-5.3 5.3L4 17v3h3l5.2-5.2a4 4 0 0 0 5.3-5.3l-2.4 2.4-2.6-.6-.6-2.6z"/>', apps: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
};
const lgI = (n, cls = "") => `<svg class="lg-i ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${LG_ICON[n] || LG_ICON.circle}</svg>`;
const LG_AICON = { home: "home", invest: "chart", retire: "umbrella", bank: "bank", vehicle: "car", collect: "frame", business: "brief", insurance: "shield", other: "box", mortgage: "home", loan: "scale", card: "coins" };
const LG_DICON = { wills: "scale", deeds: "home", ins: "shield", id: "user", med: "heart", fin: "coins", other: "file" };
const LG_KICON = { social: "chat", email: "mail", subs: "play", cloud: "cloud", money: "bank", domain: "globe", device: "phone", other: "globe" };
const LG_PAL = ["#1f4d2e", "#5e8a4f", "#b9822b", "#e2bf74", "#a9bf98", "#7b6a45", "#d8cfb8", "#3f7a5a", "#efe3c4"];

// ------------------------------------------------------------ drawings: the sprig, the leaves, and a lake with pines at sundown (no people)
const lgLogo = () => `<svg class="lg-logo" viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16 29V7"/><path d="M16 12c-3.5-.5-5.5-3-5.5-6 3.2.4 5.5 2.7 5.5 6zm0 0c3.5-.5 5.5-3 5.5-6-3.2.4-5.5 2.7-5.5 6zm0 7c-4-.6-6.5-3.4-6.5-7 3.7.5 6.5 3.1 6.5 7zm0 0c4-.6 6.5-3.4 6.5-7-3.7.5-6.5 3.1-6.5 7zm0 7c-4.5-.6-7.5-3.8-7.5-7.8 4.2.6 7.5 3.5 7.5 7.8zm0 0c4.5-.6 7.5-3.8 7.5-7.8-4.2.6-7.5 3.5-7.5 7.8zM16 7c-1-1.6-1-3.4 0-5 1 1.6 1 3.4 0 5z"/></g></svg>`;
const lgLeaves = () => `<svg class="lg-leaves" viewBox="0 0 140 70" aria-hidden="true"><path d="M-6 52C14 20 46 10 84 12 62 32 34 50-6 52z" fill="#2c5a38"/><path d="M-6 52C24 38 46 28 78 15" stroke="#3f7149" stroke-width="1.4" fill="none"/><path d="M30 70C40 48 64 36 96 34 82 52 60 66 30 70z" fill="#244b30"/><path d="M8 20C18 6 36 0 56 2 44 14 28 22 8 20z" fill="#35663f"/></svg>`;
const lgPine = (x, y, w, h) => { const p = (a, b) => `${(x + a * w).toFixed(1)},${(y + b * h).toFixed(1)}`; return `<polygon points="${[p(0, 0), p(-.33, .34), p(-.14, .34), p(-.43, .64), p(-.2, .64), p(-.5, .9), p(.5, .9), p(.2, .64), p(.43, .64), p(.14, .34), p(.33, .34)].join(" ")}"/><rect x="${(x - w * .06).toFixed(1)}" y="${(y + h * .9).toFixed(1)}" width="${(w * .12).toFixed(1)}" height="${(h * .1).toFixed(1)}"/>`; };
const LG_PINES_L = [[18, 74, 26, 62], [40, 84, 22, 52], [62, 92, 18, 42], [6, 98, 20, 46], [84, 100, 14, 32]].map(a => lgPine(...a)).join("");
const LG_PINES_R = [[352, 86, 22, 50], [374, 76, 26, 62], [392, 92, 18, 42], [330, 98, 16, 34]].map(a => lgPine(...a)).join("");
function lgScene(kind = "lake", label = "") {
  const sun = kind === "wish" ? [300, 92] : kind === "story" ? [120, 88] : [270, 96];
  return `<svg class="lg-scene" viewBox="0 0 400 170" preserveAspectRatio="xMidYMid slice" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}>
    <defs><linearGradient id="lgSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9dcb3"/><stop offset=".7" stop-color="#f7edd2"/></linearGradient>
    <linearGradient id="lgLake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6dfc0"/><stop offset="1" stop-color="#9db49b"/></linearGradient></defs>
    <rect width="400" height="170" fill="url(#lgSky)"/><circle cx="${sun[0]}" cy="${sun[1]}" r="24" fill="#f2c870" opacity=".9"/><circle cx="${sun[0]}" cy="${sun[1]}" r="38" fill="#f2c870" opacity=".18"/>
    <path d="M0 104 52 70l34 18 48-40 52 34 38-22 56 36 40-26 46 24 34-14v40H0z" fill="#b8c9a6"/>
    <path d="M0 112 40 92l44 14 50-26 46 22 54-18 50 20 44-16 72 14v18H0z" fill="#7f9f71"/>
    <path d="M0 118h400v6H0z" fill="#4f7552"/><rect y="122" width="400" height="48" fill="url(#lgLake)"/>
    <g stroke="#f3d38e" stroke-width="2" stroke-linecap="round" opacity=".85"><path d="M${sun[0] - 30} 132h60M${sun[0] - 22} 140h44M${sun[0] - 14} 148h28M${sun[0] - 8} 156h16"/></g>
    <g fill="#1d4430">${LG_PINES_L}${LG_PINES_R}</g><path d="M0 146c30-8 70-10 110 0v24H0z" fill="#2f5a3a"/><path d="M300 152c30-8 66-8 100-2v20H300z" fill="#2f5a3a"/></svg>`;
}

// ------------------------------------------------------------ small pieces every page uses
const lgFace = (r, name, cls = "") => { r = r || {}; const ini = lgT(name, 60).split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "♥";
  return r.th ? `<span class="lg-face ${cls}"><img src="${esc(r.th)}" alt=""></span>` : r.pic ? `<span class="lg-face ${cls}"><img data-lgsrc="${esc(r.pic)}" alt=""></span>` : `<span class="lg-face lg-ini ${cls}" aria-hidden="true">${esc(ini)}</span>`; };
const lgBadge = (t, k = "") => `<span class="lg-badge ${k}">${esc(t)}</span>`;
const lgBtn = (label, go, cls = "", icon = "") => `<button type="button" class="lg-btn ${cls}" ${go.startsWith("act:") ? `data-lgact="${esc(go.slice(4))}"` : `data-lggo="${esc(go)}"`}>${icon ? lgI(icon) : ""}<span>${label}</span></button>`;
const lgEmpty = (icon, title, text, label, go) => `<div class="lg-empty">${lgI(icon, "big")}<h3>${title}</h3><p>${text}</p>${label ? lgBtn(label, go, "lg-gold", "plus") : ""}</div>`;
const lgNote = (t, k = "") => `<p class="lg-note ${k}">${lgI(k === "warn" ? "shield" : "info")}<span>${t}</span></p>`;
const lgSec = (title, body, act = "") => `<section class="lg-card"><div class="lg-card-h"><h2>${title}</h2>${act}</div>${body}</section>`;
const lgLink = (label, go) => `<button type="button" class="lg-link" data-lggo="${esc(go)}">${esc(label)} ${lgI("chev")}</button>`;
function lgRing(p, big, small, cls = "") {
  const r = 52, c = 2 * Math.PI * r, d = c * Math.max(0, Math.min(100, p)) / 100;
  return `<svg class="lg-ring ${cls}" viewBox="0 0 132 132" role="img" aria-label="${esc(big)} ${esc(small)}"><circle cx="66" cy="66" r="${r}" class="lg-ring-bg"/><circle cx="66" cy="66" r="${r}" class="lg-ring-fg" stroke-dasharray="${d.toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 66 66)"/><text x="66" y="68" class="lg-ring-n">${esc(big)}</text><text x="66" y="90" class="lg-ring-l">${esc(small)}</text></svg>`;
}
function lgDonut(parts, total) {
  const r = 50, c = 2 * Math.PI * r; let off = 0;
  const segs = parts.map((p, i) => { const len = c * p.p, s = `<circle cx="66" cy="66" r="${r}" fill="none" stroke="${LG_PAL[i % LG_PAL.length]}" stroke-width="20" stroke-dasharray="${len.toFixed(2)} ${(c - len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 66 66)"/>`; off += len; return s; }).join("");
  return `<svg class="lg-donut" viewBox="0 0 132 132" role="img" aria-label="Estimated assets ${esc(lgMoney(total))}">${segs}<text x="66" y="64" class="lg-dn">${esc(lgMoney(total))}</text><text x="66" y="82" class="lg-dnl">estimated</text></svg>`;
}
function lgTop(title, sub = "", act = "") {
  const D = lgD(), n = lgAlerts().length, back = LG.page !== "home" ? `<button type="button" class="lg-back" data-lggo="back" aria-label="Back">${lgI("back")}</button>` : "";
  return `<header class="lg-band">${lgLeaves()}${back}<span class="lg-brand">${lgLogo()}<b>Legacy Hub</b></span><span class="lg-tools">
    <button type="button" data-lggo="search" aria-label="Search Legacy Hub">${lgI("search")}</button>
    <button type="button" data-lggo="alerts" aria-label="What needs a look${n ? `: ${n}` : ""}">${lgI("bell")}${n ? `<i class="lg-dot"></i>` : ""}</button>
    <button type="button" class="lg-mebtn" data-lggo="settings" aria-label="Settings and your profile">${lgFace(D.me, D.me.n || S.name || "Me")}</button></span></header>
    <div class="lg-title"><h1>${title}</h1>${sub ? `<p class="lg-sub">${sub}</p>` : ""}${act}</div>`;
}
const LG_TABMAP = { home: "home", family: "family", person: "family", story: "family", chapter: "family", memories: "family", mem: "family", more: "more", settings: "more", membership: "more", assistant: "more", privacy: "more", help: "more", search: "more", alerts: "home" };
function lgTabs(p) {
  const on = p === "edit" ? (/^(person|event|chapter|mem|album|me)$/.test(LG.arg.split(":")[0]) ? "family" : /^note$/.test(LG.arg.split(":")[0]) ? "more" : "records") : LG_TABMAP[p] || "records";
  return `<nav class="lg-tabs" aria-label="Legacy Hub">${[["home", "Home", "home"], ["family", "Family", "people"], ["records", "Records", "file"], ["more", "More", "more"]].map(([k, t, i]) =>
    `<button type="button" data-lggo="${k}" ${on === k ? 'aria-current="page" class="on"' : ""}>${lgI(i)}<span>${t}</span></button>`).join("")}</nav>`;
}
const lgLockedCard = title => lgSec(title, `<p class="lg-muted">${lgI("lock")} Locked. ${lgBtn("Open with my code", "lock", "lg-ghost sm")}</p>`);
const lgFamTabs = on => `<div class="lg-chips" role="tablist">${[["family", "Family tree"], ["story", "Life story"], ["memories", "Memories"]].map(([k, t]) => `<button type="button" role="tab" data-lggo="${k}" aria-selected="${on === k}" class="${on === k ? "on" : ""}">${t}</button>`).join("")}</div>`;
const lgRev = d => lgIsD(d) ? `Last reviewed ${lgDay(d)}` : "Not reviewed yet";
const lgStatus = st => st === "review" ? lgBadge("Needs review", "warn") : lgBadge("Current", "ok");

// ------------------------------------------------------------ the pages
const LG_P = {};
LG_P.welcome = () => `<div class="lg-welcome"><header class="lg-band lg-band-w">${lgLeaves()}<span class="lg-brand">${lgLogo()}<b>Legacy Hub</b></span></header>
  <figure class="lg-hero lg-hero-art">${lgScene("lake", "A quiet lake with pine trees at sundown")}</figure>
  <div class="lg-title"><h1>Welcome to Legacy Hub</h1><p class="lg-sub">Protect what matters, celebrate your story, and create a lasting legacy for your family.</p></div>
  <ul class="lg-promise"><li>${lgI("lock")}<span><b>It stays on this phone.</b> Your records, pictures and papers are kept here, not on our computers.</span></li>
    <li>${lgI("shield")}<span><b>Never a password.</b> Legacy Hub keeps where things are and what you want done, never passwords, PINs or codes.</span></li>
    <li>${lgI("info")}<span><b>An organizer, not a lawyer.</b> It isn't legal or financial advice, and it doesn't make a will.</span></li></ul>
  <label class="lg-field">Your name (you can skip this)<input type="text" id="lg_myname" data-lgf="myname" autocomplete="name" maxlength="80" placeholder="Your name" data-lgenter="start"></label>
  ${lgBtn("Start my legacy", "act:start", "lg-gold lg-wide", "leaf")}<p class="lg-fine lg-c">${lgLink("How Legacy Hub works", "help")}</p></div>`;

LG_P.home = () => {
  const D = lgD(), c = lgChecklist(), sig = lgSignals(), T = lgTotals(), lk = lgLocked(), docs = lgReviewDocs(), hm = D.set.hero && D.mems.find(m => m.id === D.set.hero), nx = lgNext();
  const hero = hm ? `<figure class="lg-hero"><img ${hm.kind === "video" ? `src="${esc(hm.th || "")}"` : `data-lgsrc="${esc(hm.file)}"`} alt="${esc(hm.t || "Family photo")}"><button type="button" class="lg-hero-btn" data-lggo="memories">${lgI("image")} Change</button></figure>`
    : `<figure class="lg-hero lg-hero-art">${lgScene("lake")}<button type="button" class="lg-hero-btn" data-lggo="memories">${lgI("image")} Add a family photo</button></figure>`;
  const ready = `<section class="lg-card lg-ready"><h2>Legacy Readiness</h2><div class="lg-ready-in">${lgRing(c.p, `${c.p}%`, "of my list")}<div class="lg-ready-r"><ul class="lg-sig">${sig.map(([t, ok, go]) => `<li class="${ok ? "ok" : ""}"><button type="button" data-lggo="${go}">${lgI(ok ? "checkc" : "circle")}<span>${t}</span><span class="lg-sr">${ok ? " (done)" : " (not yet)"}</span></button></li>`).join("")}</ul>
    ${lgBtn(c.done ? "Continue setup" : "Start setup", "checklist", "lg-gold lg-wide", "")}</div></div><p class="lg-fine">This is your own progress list. It doesn't mean your papers are legally complete.</p></section>`;
  const assets = lk ? lgLockedCard("Total Assets") : !D.assets.length && !D.debts.length ? lgSec("Total Assets", lgEmpty("coins", "No assets recorded yet", "Add your home, accounts and other things of value. Your own estimates, kept on this phone.", "Add your first asset", "edit:asset:new"))
    : `<section class="lg-card lg-total"><button type="button" class="lg-total-b" data-lggo="assets"><span class="lg-total-l">${lgI("coins", "lg-round")}<span><b>Total Assets</b><strong>${esc(lgMoney(T.assets))}</strong><small>${T.kinds ? `Across ${lgPlural(T.kinds, "asset type")}` : "Nothing counted yet"}</small></span></span>
      <ul class="lg-legend">${T.parts.slice(0, 5).map((p, i) => `<li><i style="background:${LG_PAL[i]}"></i><span>${esc(p.t)}</span><em>${Math.round(p.p * 100)}%</em></li>`).join("")}</ul></button>
      <p class="lg-fine">Your own estimates. ${T.dead ? "Life insurance death benefits aren't counted. " : ""}${T.debts ? `Debts recorded: ${esc(lgMoney(T.debts))}.` : ""}</p></section>`;
  const dr = lk ? lgLockedCard("Document Review") : lgSec("Document Review", !D.docs.length ? lgEmpty("file", "No documents yet", "Add your will, deeds, insurance and other papers, or just note where they are kept.", "Add a document", "edit:doc:new")
    : docs.length ? `<ul class="lg-rows">${docs.slice(0, 3).map(d => `<li><button type="button" data-lggo="doc:${d.id}">${lgI(LG_DICON[d.cat] || "file", "lg-round")}<span class="lg-rt"><b>${esc(d.t)}</b><small>${lgIsD(d.due) ? (d.due < today() ? `Review was due ${lgDay(d.due)}` : `Review by ${lgDay(d.due)}`) : lgRev(d.rev)}</small></span>${lgBadge("Needs review", "warn")}</button></li>`).join("")}</ul>`
    : `<p class="lg-muted">${lgI("checkc")} Nothing needs a review right now. ${lgPlural(D.docs.length, "document")} on file.</p>`, D.docs.length ? lgLink("View all documents", "docs") : "");
  const qa = `<h2 class="lg-h2">Quick Actions</h2><div class="lg-qa">${[["Add Beneficiaries", "edit:ben:new", "people"], ["Upload Document", "edit:doc:new", "upload"], ["Confirm Access", "trusted", "shield"], ["Add a Wish", "wishes", "gift"]].map(([t, g, i]) => `<button type="button" data-lggo="${g}">${lgI(i)}<span>${t}</span></button>`).join("")}</div>`;
  const next = nx.length ? lgSec("Next steps", `<ul class="lg-rows">${nx.map(x => `<li><button type="button" data-lggo="${esc(x.go)}">${lgI(x.i, "lg-round")}<span class="lg-rt"><b>${esc(x.t)}</b></span>${lgI("chev")}</button></li>`).join("")}</ul>`) : "";
  return `${lgTop("My Legacy", `${(D.me.n || S.name) ? `Hello, ${esc((D.me.n || S.name).split(" ")[0])}. ` : ""}Protect what matters, celebrate your story, and create a lasting legacy for your family.`)}${hero}${ready}${assets}${dr}${qa}${next}`;
};

LG_P.family = () => {
  const D = lgD(), ev = D.events.slice().sort((a, b) => (a.d || "9") < (b.d || "9") ? -1 : 1);
  const tree = !D.people.length ? lgEmpty("people", "Start your family tree", "Add yourself, your parents, children and grandchildren. Use your own photos, or none at all.", "Add your first family member", "edit:person:new")
    : `<div class="lg-tree">${LG_GENS.filter(([g]) => D.people.some(p => p.gen === g)).map(([g, t]) => `<div class="lg-gen"><span class="lg-genl">${esc(t)}</span><div class="lg-genrow">${D.people.filter(p => p.gen === g).map(p => `<button type="button" class="lg-node${p.died ? " lg-past" : ""}" data-lggo="person:${p.id}">${lgFace(p, p.n, "big")}<b>${esc(p.n)}</b><small>${esc(p.rel || "")}${p.died ? " · in memory" : ""}</small></button>`).join("")}</div></div>`).join("")}</div>`;
  const tl = `<div class="lg-card-h"><h2>Family Timeline</h2>${lgBtn("Add a milestone", "edit:event:new", "lg-ghost sm", "plus")}</div>${ev.length ? `<ol class="lg-tl">${ev.map(e => `<li><button type="button" data-lggo="edit:event:${e.id}">${e.th ? `<img src="${esc(e.th)}" alt="">` : `<span class="lg-tlart">${lgI("star")}</span>`}<b>${esc(e.t)}</b><small>${lgIsD(e.d) ? lgDay(e.d) : "No date"}</small></button></li>`).join("")}</ol>` : `<p class="lg-muted">Weddings, births, moves, graduations: add the days your family remembers.</p>`}`;
  return `${lgTop("Our Family", "A connected view of your family, their details, and your shared story.")}${lgFamTabs("family")}
    ${lgSec(`Family Tree${D.people.length ? ` <small>(${D.people.length})</small>` : ""}`, tree, D.people.length ? lgBtn("Add family member", "edit:person:new", "lg-gold sm", "plus") : "")}<section class="lg-card">${tl}</section>`;
};
LG_P.person = id => {
  const D = lgD(), p = D.people.find(x => x.id === id); if (!p) return LG_P.family();
  const ev = D.events.filter(e => e.who === p.id), tel = lgT(p.tel).replace(/[^\d+]/g, "");
  return `${lgTop(esc(p.n), esc([p.rel, p.died ? "in memory" : ""].filter(Boolean).join(" · ")))}<section class="lg-card lg-person">${lgFace(p, p.n, "huge")}
    <dl class="lg-dl">${p.rel ? `<dt>${lgI("people")}Relationship</dt><dd>${esc(p.rel)}</dd>` : ""}${p.born ? `<dt>${lgI("cal")}Birthday</dt><dd>${lgDay(p.born)}</dd>` : ""}${p.died ? `<dt>${lgI("leaf")}Passed away</dt><dd>${lgDay(p.died)}</dd>` : ""}<dt>${lgI("people")}Row in the tree</dt><dd>${esc(lgPick(LG_GENS, p.gen))}</dd></dl>
    ${tel || p.mail ? `<h2 class="lg-h2">Contact</h2><div class="lg-contact">${tel ? `<a class="lg-btn lg-sage" href="tel:${esc(tel)}">${lgI("phone")}<span>Call</span></a>` : ""}${p.mail ? `<a class="lg-btn lg-sage" href="mailto:${esc(p.mail)}">${lgI("mail")}<span>Email</span></a>` : ""}${tel ? `<a class="lg-btn lg-sage" href="sms:${esc(tel)}">${lgI("chat")}<span>Message</span></a>` : ""}</div>` : ""}
    ${p.note ? `<h2 class="lg-h2">About ${esc(p.n.split(" ")[0])}</h2><p class="lg-prose">${esc(p.note)}</p>` : ""}
    ${ev.length ? `<h2 class="lg-h2">Milestones</h2><ul class="lg-rows">${ev.map(e => `<li><button type="button" data-lggo="edit:event:${e.id}">${lgI("star", "lg-round")}<span class="lg-rt"><b>${esc(e.t)}</b><small>${lgDay(e.d)}</small></span>${lgI("chev")}</button></li>`).join("")}</ul>` : ""}
    <div class="lg-acts">${lgBtn("Edit", `edit:person:${p.id}`, "lg-gold", "edit")}${lgBtn("Add a milestone", `edit:event:new:who=${p.id}`, "lg-ghost", "plus")}</div></section>`;
};

LG_P.story = () => {
  const D = lgD(), me = D.me, ch = D.chapters.slice().sort((a, b) => (parseInt(a.from) || 9999) - (parseInt(b.from) || 9999)), left = LG_CHAP.filter(t => !D.chapters.some(c => c.t.toLowerCase() === t.toLowerCase()));
  const about = `<section class="lg-card lg-about">${lgFace(me, me.n || S.name || "Me", "big")}<div><h2>${esc(me.n || "About you")}</h2><p class="lg-muted">${me.born ? `Born ${lgDay(me.born)}` : "Add when and where you were born."}${me.place ? ` · ${esc(me.place)}` : ""}</p>${lgBtn(me.n ? "Edit" : "Add about you", "edit:me:me", "lg-ghost sm", "edit")}</div></section>`;
  const list = ch.length ? `<ol class="lg-chap">${ch.map(c => `<li><button type="button" data-lggo="chapter:${c.id}">${c.th ? `<img src="${esc(c.th)}" alt="">` : `<span class="lg-chart">${lgI("book")}</span>`}<span class="lg-rt"><b>${esc(c.t)}</b><small>${esc([c.from, c.to].filter(Boolean).join("–"))}${c.audio ? " · with your voice" : ""}</small><span class="lg-ex">${esc(lgT(c.text, 140))}${(c.text || "").length > 140 ? "…" : ""}</span></span></button></li>`).join("")}</ol>`
    : lgEmpty("book", "Write your first chapter", "Tell it the way you would at the kitchen table. Type it, or touch the mic and say it.", "Write a chapter", "edit:chapter:new");
  return `${lgTop("My Life Story", "The moments, people and lessons you want remembered.")}${lgFamTabs("story")}<figure class="lg-banner">${lgScene("story")}</figure>${about}
    ${lgSec("Chapters", list, ch.length ? lgBtn("Add a chapter", "edit:chapter:new", "lg-gold sm", "plus") : "")}
    ${left.length ? `<p class="lg-muted">Ideas for chapters:</p><div class="lg-chips">${left.map(t => `<button type="button" data-lggo="edit:chapter:new:t=${encodeURIComponent(t)}">${lgI("plus")}${esc(t)}</button>`).join("")}</div>` : ""}`;
};
LG_P.chapter = id => {
  const c = lgD().chapters.find(x => x.id === id); if (!c) return LG_P.story();
  return `${lgTop(esc(c.t), esc([c.from, c.to].filter(Boolean).join("–")))}<article class="lg-card lg-read">${c.pic ? `<img class="lg-readpic" data-lgsrc="${esc(c.pic)}" alt="">` : ""}
    ${c.audio ? `<p class="lg-muted">${lgI("mic")} Your voice</p><audio controls preload="none" data-lgsrc="${esc(c.audio)}"></audio>` : ""}<div class="lg-prose">${esc(c.text || "Nothing written yet.").replace(/\n/g, "<br>")}</div>
    <div class="lg-acts">${lgBtn("Edit", `edit:chapter:${c.id}`, "lg-gold", "edit")}${lgBtn("Ask the helper about it", `act:askabout:ch:${c.id}`, "lg-ghost", "sparkle")}</div></article>`;
};

LG_P.memories = () => {
  const D = lgD(), tab = LG.tab || "all", L = D.mems.filter(m => tab === "all" ? true : tab === "photos" ? m.kind !== "video" : tab === "videos" ? m.kind === "video" : tab === "fav" ? m.fav : tab.startsWith("al:") ? m.album === tab.slice(3) : true).sort((a, b) => (b.d || "") < (a.d || "") ? -1 : 1);
  const chips = [["all", "All"], ["photos", "Photos"], ["videos", "Videos"], ["fav", "Favorites"], ...D.albums.map(a => ["al:" + a.id, a.t])];
  const add = `<label class="lg-btn lg-gold sm lg-file">${lgI("upload")}<span>Add photos and videos</span><input type="file" accept="image/*,video/*" multiple data-lgf="__many" data-lgmulti="1"></label>`;
  return `${lgTop("Family Memories", "Your own photos and videos, kept on this phone.")}${lgFamTabs("memories")}
    <div class="lg-chips" role="tablist" aria-label="Show">${chips.map(([k, t]) => `<button type="button" role="tab" data-lgact="ftab:${esc(k)}" aria-selected="${tab === k}" class="${tab === k ? "on" : ""}">${esc(t)}</button>`).join("")}<button type="button" data-lggo="edit:album:new">${lgI("plus")}New album</button></div>
    <section class="lg-card"><div class="lg-card-h"><h2>${D.mems.length ? `${lgPlural(L.length, "memory", "memories")}` : "Memories"}</h2>${add}</div>
    ${!D.mems.length ? lgEmpty("image", "Add your first memory", "Pick photos and videos from this phone. They stay here, and only you decide who sees them.", "", "") : !L.length ? `<p class="lg-muted">Nothing here yet.</p>`
      : `<div class="lg-grid">${L.map(m => `<button type="button" data-lggo="mem:${m.id}" aria-label="${esc(m.t)}${m.kind === "video" ? ", video" : ""}">${m.th ? `<img src="${esc(m.th)}" alt="">` : `<span class="lg-gridart">${lgI(m.kind === "video" ? "video" : "image")}</span>`}${m.kind === "video" ? `<i class="lg-vid">${lgI("play")}</i>` : ""}${m.fav ? `<i class="lg-fav">${lgI("star")}</i>` : ""}<span>${esc(m.t)}</span></button>`).join("")}</div>`}
    ${tab.startsWith("al:") ? `<div class="lg-acts">${lgBtn("Rename or delete this album", `edit:album:${tab.slice(3)}`, "lg-ghost sm", "edit")}</div>` : ""}</section>`;
};
LG_P.mem = id => {
  const D = lgD(), m = D.mems.find(x => x.id === id); if (!m) return LG_P.memories(); const al = D.albums.find(a => a.id === m.album), vid = m.kind === "video";
  return `${lgTop(esc(m.t), esc([lgDay(m.d), al ? al.t : ""].filter(Boolean).join(" · ")))}<section class="lg-card"><div class="lg-view">${vid ? `<video controls playsinline preload="metadata" data-lgsrc="${esc(m.file)}"${m.th ? ` poster="${esc(m.th)}"` : ""}></video>` : `<img data-lgsrc="${esc(m.file)}" alt="${esc(m.t)}">`}</div>
    <div class="lg-viewbar">${vid ? `${lgBtn("Back 10 seconds", "act:skip:-10", "lg-ghost sm", "rew")}${lgBtn("Ahead 10 seconds", "act:skip:10", "lg-ghost sm", "fwd")}` : `${lgBtn("Smaller", "act:zoom:out", "lg-ghost sm", "zout")}${lgBtn("Bigger", "act:zoom:in", "lg-ghost sm", "zin")}`}${lgBtn("Full screen", "act:full", "lg-ghost sm", "full")}</div>
    ${m.note ? `<p class="lg-prose">${esc(m.note)}</p>` : ""}
    <div class="lg-acts">${lgBtn(m.fav ? "A favorite" : "Make a favorite", `act:fav:${m.id}`, m.fav ? "lg-sage" : "lg-ghost", "star")}${vid ? "" : D.set.hero === m.id ? lgBtn("On Home now", "act:nohero", "lg-sage", "home") : lgBtn("Show on Home", `act:hero:${m.id}`, "lg-ghost", "home")}
      ${lgBtn("Save a copy", `act:fsave:${m.file}`, "lg-ghost", "download")}${lgBtn("Edit", `edit:mem:${m.id}`, "lg-gold", "edit")}</div></section>`;
};

LG_P.records = () => {
  const D = lgD(), T = lgTotals(), G = lgBenGroups(), w = LG_WISH.filter(([k]) => D.wishes[k].done).length, c = lgChecklist(), lk = lgLocked();
  const row = (go, icon, t, sub) => `<li><button type="button" data-lggo="${go}">${lgI(icon, "lg-round")}<span class="lg-rt"><b>${t}</b><small>${sub}</small></span>${lgI("chev")}</button></li>`;
  return `${lgTop("Records", "Everything your family would need, in one place.")}<div class="lg-search lg-search-in"><label class="lg-sr" for="lg_q">Search your records</label><input type="search" id="lg_q" data-lghint="1" placeholder="Search your records" autocomplete="off"><ul class="lg-hints" role="list"></ul></div>
    <section class="lg-card"><ul class="lg-rows">${[
      row("assets", "coins", "Assets & Property", lk ? "Locked" : D.assets.length || D.debts.length ? `${lgPlural(D.assets.length, "asset")} · ${lgPlural(D.debts.length, "debt")} · ${esc(lgMoney(T.assets))} estimated` : "Nothing recorded yet"),
      row("bens", "people", "Beneficiary Records", lk ? "Locked" : G.length ? `${lgPlural(G.length, "asset or policy", "assets or policies")}${G.some(g => !g.okP || !g.okC) ? " · some shares don't add to 100%" : ""}` : "Nothing recorded yet"),
      row("docs", "file", "Document Vault", lk ? "Locked" : D.docs.length ? `${lgPlural(D.docs.length, "document")}${lgReviewDocs().length ? ` · ${lgReviewDocs().length} to review` : ""}` : "Nothing added yet"),
      row("digital", "globe", "Digital Legacy", lk ? "Locked" : D.digital.length ? lgPlural(D.digital.length, "online account") : "Nothing recorded yet"),
      row("wishes", "heart", "Final Wishes", `${w} of ${LG_WISH.length} parts finished`),
      row("letters", "mail", "Letters & Videos", lk ? "Locked" : D.letters.length ? lgPlural(D.letters.length, "letter or video", "letters and videos") : "Nothing written yet"),
      row("trusted", "shield", "Trusted Access", lk ? "Locked" : D.trusted.length ? lgPlural(D.trusted.length, "trusted contact") : "No one chosen yet"),
      row("checklist", "list", "Estate Checklist", `${c.done} of ${c.all} steps done`), row("packet", "print", "Make a packet", "Print it or send it yourself")].join("")}</ul></section>
    ${lgNote("Legacy Hub is an organizer. It isn't legal or financial advice. Your will, trust and the forms you signed with each company are what count.")}`;
};

LG_P.assets = () => {
  const D = lgD(), T = lgTotals(), hide = D.set.hide;
  const stat = (i, t, v, cls = "") => `<div class="lg-stat ${cls}">${lgI(i, "lg-round")}<span>${t}</span><strong>${v}</strong></div>`;
  const arow = a => { const ins = a.type === "insurance"; return `<li><button type="button" data-lggo="edit:asset:${a.id}">${a.th ? `<img class="lg-thumb" src="${esc(a.th)}" alt="">` : lgI(LG_AICON[a.type] || "box", "lg-round")}<span class="lg-rt"><b>${esc(a.n)}</b><small>${lgBadge(lgPick(LG_ATYPES, a.type) || "Other", "plain")} ${esc(lgRev(a.rev))}</small></span>
    <span class="lg-val">${ins ? `<strong>${esc(lgMoney(lgNum(a.cash)))}</strong><small>cash value${lgNum(a.value) ? ` · death benefit ${esc(lgMoney(a.value))}, not counted` : ""}</small>` : `<strong>${esc(lgMoney(a.value))}</strong>`}${lgStatus(a.st)}</span></button></li>`; };
  const body = !D.assets.length && !D.debts.length ? lgEmpty("coins", "Add your first asset", "Your home, bank and retirement accounts, investments, cars, collections. Use your own estimate; keep only the last 4 of any account number.", "Add an asset", "edit:asset:new") : `
    <div class="lg-stats">${stat("coins", "Estimated assets", esc(lgMoney(T.assets)))}${stat("scale", "Recorded debts", esc(lgMoney(T.debts)))}${stat("chart", "Estimated net", esc(T.net < 0 && !hide ? "-" + lgMoneyRaw(-T.net) : lgMoney(T.net)), "lg-sagebg")}${stat("box", "Recorded items", String(T.items))}</div>
    ${T.parts.length ? lgSec("Asset Allocation", `<div class="lg-alloc">${lgDonut(T.parts, T.assets)}<ul class="lg-legend lg-legend-l">${T.parts.map((p, i) => `<li><i style="background:${LG_PAL[i % LG_PAL.length]}"></i><span>${esc(p.t)}</span><em>${Math.round(p.p * 100)}%</em><b>${esc(lgMoney(p.n))}</b></li>`).join("")}</ul></div>`) : ""}
    ${lgSec(`Assets <small>(${D.assets.length})</small>`, D.assets.length ? `<ul class="lg-rows lg-arows">${D.assets.map(arow).join("")}</ul>` : `<p class="lg-muted">No assets yet.</p>`, lgBtn("Add asset", "edit:asset:new", "lg-gold sm", "plus"))}
    ${lgSec(`Debts <small>(${D.debts.length})</small>`, D.debts.length ? `<ul class="lg-rows lg-arows">${D.debts.map(d => `<li><button type="button" data-lggo="edit:debt:${d.id}">${lgI(LG_AICON[d.type] || "scale", "lg-round")}<span class="lg-rt"><b>${esc(d.n)}</b><small>${lgBadge(lgPick(LG_DTYPES, d.type), "plain")} ${esc(lgRev(d.rev))}</small></span><span class="lg-val"><strong>${esc(lgMoney(d.value))}</strong></span></button></li>`).join("")}</ul>` : `<p class="lg-muted">Mortgages, loans and cards you'd want your family to know about.</p>`, lgBtn("Add debt", "edit:debt:new", "lg-ghost sm", "plus"))}`;
  return `${lgTop("Assets & Property", "Catalog your family's assets, property and other valued items.", `<button type="button" class="lg-link" data-lgact="hide">${lgI(hide ? "eye" : "eyeoff")} ${hide ? "Show amounts" : "Hide amounts"}</button>`)}${body}
    ${lgNote("Your own estimates, not an appraisal and not financial advice. A life insurance death benefit is paid out later, so it is never counted as an asset today; only a policy's cash value is.")}`;
};

LG_P.bens = () => {
  const D = lgD(), G = lgBenGroups();
  const card = g => `<section class="lg-card lg-ben"><div class="lg-card-h"><h2>${lgI(g.type ? LG_AICON[g.type] || "box" : "file")} <span>${esc(g.name)}${g.ref ? `<small class="lg-ref">Account ending in ${esc(g.ref)}</small>` : ""}</span></h2></div>
    <p class="lg-share ${g.okP && g.okC ? "ok" : "warn"}">${lgI(g.okP && g.okC ? "checkc" : "info")}<span>${esc(lgShareWords(g))}${g.hasC ? (g.okC ? "; contingent shares add to 100%" : `; contingent shares add to ${g.cont}%, not 100%`) : ""}.</span></p>
    <ul class="lg-rows">${g.rows.slice().sort((a, b) => a.role < b.role ? 1 : -1).map(b => `<li><button type="button" data-lggo="edit:ben:${b.id}">${lgI("user", "lg-round")}<span class="lg-rt"><b>${esc(b.who)}</b><small>${esc([b.rel, b.role === "cont" ? "Contingent (backup)" : "Primary"].filter(Boolean).join(" · "))}</small></span><span class="lg-val"><strong>${b.share}%</strong>${b.ok ? lgBadge("Confirmed", "ok") : lgBadge("Not confirmed", "warn")}</span></button></li>`).join("")}</ul>
    <div class="lg-acts">${lgBtn("Add someone", `edit:ben:new:${g.key.startsWith("l:") ? `asset=other,label=${encodeURIComponent(g.name)}` : `asset=${g.key}`}`, "lg-ghost sm", "plus")}${g.rows.filter(b => !b.ok).slice(0, 1).map(b => lgBtn("I confirmed these with the company", `act:benok:${b.id}`, "lg-sage sm", "check")).join("")}</div></section>`;
  return `${lgTop("Beneficiary Records", "Who you named on each account or policy, kept together.", lgBtn("Add beneficiary", "edit:ben:new", "lg-gold sm", "plus"))}
    ${lgNote("Shares are added up for each asset or policy on its own, never as one total. The beneficiary form you signed with each company decides who gets it, so check that it matches.", "")}
    ${G.length ? G.map(card).join("") : lgSec("Beneficiaries", lgEmpty("people", "No beneficiary records yet", D.assets.length ? "Pick an asset or policy and add who you named on it." : "Add your assets first, or add a record for any account or policy.", "Add a beneficiary record", "edit:ben:new"))}`;
};

LG_P.docs = () => {
  const D = lgD(), tab = LG.tab && LG.tab.startsWith("dc:") ? LG.tab.slice(3) : "all", L = D.docs.filter(d => tab === "all" || d.cat === tab), t = today();
  const st = d => lgIsD(d.exp) && d.exp < t ? lgBadge("Expired", "no") : d.st === "review" || (lgIsD(d.due) && d.due <= addDays(t, 30)) ? lgBadge("Needs review", "warn") : lgBadge("Current", "ok");
  return `${lgTop("Document Vault", "Keep copies of important papers, and where the originals are.", lgBtn("Add document", "edit:doc:new", "lg-gold sm", "upload"))}
    <div class="lg-chips" role="tablist"><button type="button" role="tab" data-lgact="ftab:all" aria-selected="${tab === "all"}" class="${tab === "all" ? "on" : ""}">All (${D.docs.length})</button>${LG_DCATS.map(([k, n]) => { const c = D.docs.filter(d => d.cat === k).length; return c ? `<button type="button" role="tab" data-lgact="ftab:dc:${k}" aria-selected="${tab === k}" class="${tab === k ? "on" : ""}">${esc(n)} (${c})</button>` : ""; }).join("")}</div>
    ${lgSec("Documents", !D.docs.length ? lgEmpty("file", "Add your first document", "A will, a deed, an insurance policy. Add a copy, or just write where the original is kept.", "Add a document", "edit:doc:new")
      : `<ul class="lg-rows">${L.map(d => `<li><button type="button" data-lggo="doc:${d.id}">${d.th ? `<img class="lg-thumb" src="${esc(d.th)}" alt="">` : lgI(LG_DICON[d.cat] || "file", "lg-round")}<span class="lg-rt"><b>${esc(d.t)}</b><small>${esc(lgPick(LG_DCATS, d.cat))} · ${esc(lgRev(d.rev))}${d.file ? " · copy saved" : ""}</small></span>${st(d)}</button></li>`).join("")}</ul>`)}
    ${lgNote("Never type ID numbers here, like a Social Security or passport number. Note whose document it is, where it is and when it expires.")}`;
};
LG_P.doc = id => {
  const d = lgD().docs.find(x => x.id === id); if (!d) return LG_P.docs();
  return `${lgTop(esc(d.t), esc(lgPick(LG_DCATS, d.cat)))}<section class="lg-card">${d.th ? `<img class="lg-readpic" src="${esc(d.th)}" alt="">` : ""}
    <dl class="lg-dl"><dt>${lgI("pin")}Original kept</dt><dd>${esc(d.where || "Not written yet")}</dd><dt>${lgI("cal")}Last reviewed</dt><dd>${lgIsD(d.rev) ? lgDay(d.rev) : "Not yet"}</dd>${d.due ? `<dt>${lgI("clock")}Review again by</dt><dd>${lgDay(d.due)}</dd>` : ""}${d.exp ? `<dt>${lgI("info")}Expires</dt><dd>${lgDay(d.exp)}</dd>` : ""}<dt>${lgI("shield")}For trusted contacts</dt><dd>${d.share ? "Marked (nothing is sent)" : "Not marked"}</dd></dl>
    ${d.note ? `<p class="lg-prose">${esc(d.note)}</p>` : ""}
    <div class="lg-acts">${d.file ? `${lgBtn("Open the copy", `act:fopen:${d.file}`, "lg-sage", "file")}${lgBtn("Save the copy", `act:fsave:${d.file}`, "lg-ghost", "download")}` : ""}${lgBtn("I reviewed it today", `act:docrev:${d.id}`, "lg-ghost", "check")}${lgBtn("Edit", `edit:doc:${d.id}`, "lg-gold", "edit")}</div></section>`;
};

LG_P.digital = () => {
  const D = lgD(), by = LG_KINDS.map(([k, t]) => [k, t, D.digital.filter(x => x.kind === k).length]).filter(x => x[2]);
  return `${lgTop("Digital Legacy", "Your online accounts, and what you'd like done with each one.", lgBtn("Add account", "edit:digital:new", "lg-gold sm", "plus"))}
    <p class="lg-note warn">${lgI("lock")}<span><b>Never store passwords, PINs or recovery codes here.</b> Keep only the service, the start of the account name, and your instructions. Write <i>where</i> the recovery information is, like “in my password manager”.</span></p>
    ${by.length ? `<div class="lg-kinds">${by.map(([k, t, n]) => `<span>${lgI(LG_KICON[k] || "globe")}<b>${n}</b> ${esc(t)}</span>`).join("")}</div>` : ""}
    ${lgSec("Accounts", !D.digital.length ? lgEmpty("globe", "Add your first online account", "Email, social media, photos in the cloud, subscriptions. Say what should happen to each one.", "Add an account", "edit:digital:new")
      : `<ul class="lg-rows">${D.digital.map(x => `<li><button type="button" data-lggo="edit:digital:${x.id}">${lgI(LG_KICON[x.kind] || "globe", "lg-round")}<span class="lg-rt"><b>${esc(x.s)}</b><small>${esc([x.hint, lgPick(LG_KINDS, x.kind)].filter(Boolean).join(" · "))}</small>${x.how ? `<span class="lg-ex">${esc(lgT(x.how, 110))}</span>` : ""}</span>${lgBadge(lgPick(LG_TODO, x.todo) || "Not decided", x.todo === "close" ? "plain" : "ok")}</button></li>`).join("")}</ul>`)}`;
};

LG_P.wishes = () => {
  const D = lgD(), done = LG_WISH.filter(([k]) => D.wishes[k].done).length, p = Math.round(done / LG_WISH.length * 100);
  const st = x => x.done ? lgBadge("Complete", "ok") : lgT(x.text) ? lgBadge("In progress", "warn") : lgBadge("Not started", "plain");
  return `${lgTop("My Final Wishes", "Record your personal preferences for how you'd like to be remembered and cared for.", `<div class="lg-acts">${lgBtn("Print summary", "act:wishprint", "lg-ghost sm", "print")}</div>`)}
    <section class="lg-card lg-ready"><h2>Overall Completion</h2><div class="lg-ready-in">${lgRing(p, `${p}%`, "complete")}<ul class="lg-sig">${LG_WISH.map(([k, t]) => `<li class="${D.wishes[k].done ? "ok" : ""}"><button type="button" data-lggo="wish:${k}">${lgI(D.wishes[k].done ? "checkc" : "circle")}<span>${t}</span></button></li>`).join("")}</ul></div></section>
    <p class="lg-note">${lgI("info")}<span><b>Important:</b> Recording your preferences here doesn't create legal directives (such as a will, trust, or advance healthcare directive). They are personal wishes, not legally binding.</span></p>
    <div class="lg-wishes">${LG_WISH.map(([k, t, d, i]) => { const x = D.wishes[k]; return `<button type="button" class="lg-wish" data-lggo="wish:${k}"><span class="lg-wishi">${lgI(i)}</span><span class="lg-rt"><b>${t}</b><small>${d}</small><span class="lg-wishf">${lgI("cal")} ${lgIsD(x.rev) ? `Last reviewed ${lgDay(x.rev)}` : "Not written yet"} ${st(x)}</span></span>${lgI("chev")}</button>`; }).join("")}</div>`;
};
LG_P.wish = k => {
  const D = lgD(), w = LG_WISH.find(x => x[0] === k); if (!w) return LG_P.wishes(); const x = D.wishes[k];
  if (LG.form !== `wish:${k}`) { LG.f = { wish: x.text || "", wdone: !!x.done }; LG.form = `wish:${k}`; }
  return `${lgTop(esc(w[1]), esc(w[2]))}<section class="lg-card"><label class="lg-field">In your own words<textarea id="lg_wish" data-lgf="wish" rows="10" maxlength="6000" placeholder="Type, or touch the mic and say it."></textarea></label>
    <p id="lgLive" class="lg-err" role="status" hidden></p>${LG.err ? `<p class="lg-err" role="alert">${esc(LG.err)}</p>` : ""}
    <label class="lg-check"><input type="checkbox" data-lgf="wdone"><span>This part is finished</span></label>
    <div class="lg-acts">${lgBtn("Save", `act:wish:${k}`, "lg-gold", "check")}${lgBtn("Cancel", "act:cancel", "lg-ghost")}</div>
    <p class="lg-fine">A personal wish, not legally binding. If something must be followed, put it in your will or another legal paper with a lawyer's help.</p></section>`;
};

LG_P.letters = () => {
  const D = lgD(), L = D.letters.slice().sort((a, b) => (b.ed || "") < (a.ed || "") ? -1 : 1);
  return `${lgTop("Letters & Videos", "Words and messages for the people you love.")}
    <div class="lg-qa lg-qa2"><button type="button" data-lggo="edit:letter:new:kind=letter">${lgI("mail")}<span>Write a letter</span></button><button type="button" data-lggo="edit:letter:new:kind=video">${lgI("video")}<span>Record a video</span></button></div>
    <p class="lg-note">${lgI("info")}<span>Legacy Hub never sends these on its own. It keeps who each one is for and when you'd like it given. To give one, print it or ${lgLink("make a packet", "packet")}.</span></p>
    ${lgSec(`Your letters and videos${L.length ? ` <small>(${L.length})</small>` : ""}`, !L.length ? lgEmpty("mail", "Write your first letter", "A letter to your children, a birthday message for a grandchild, a thank-you to a friend.", "Write a letter", "edit:letter:new:kind=letter")
      : `<ul class="lg-rows">${L.map(x => `<li><button type="button" data-lggo="letter:${x.id}">${x.kind === "video" && x.th ? `<img class="lg-thumb" src="${esc(x.th)}" alt="">` : lgI(x.kind === "video" ? "video" : "mail", "lg-round")}<span class="lg-rt"><b>${esc(x.t)}</b><small>For ${esc(x.to)} · ${esc(lgPick(LG_WHEN, x.when) || "")}${x.whenx ? ", " + esc(x.whenx) : ""}</small></span>${x.st === "done" ? lgBadge("Finished", "ok") : lgBadge("Draft", "warn")}</button></li>`).join("")}</ul>`)}
    <p class="lg-fine">Giving letters to people automatically after a death isn't part of Legacy Hub yet. It would need your consent and a safe way to check who is asking.</p>`;
};
LG_P.letter = id => {
  const x = lgD().letters.find(l => l.id === id); if (!x) return LG_P.letters();
  return `${lgTop(esc(x.t), `For ${esc(x.to)}`)}<article class="lg-card lg-read lg-letter">${x.kind === "video" ? (x.file ? `<div class="lg-view"><video controls playsinline preload="metadata" data-lgsrc="${esc(x.file)}"${x.th ? ` poster="${esc(x.th)}"` : ""}></video></div>` : `<p class="lg-muted">The video isn't on this phone.</p>`) : `<div class="lg-prose lg-paper">${esc(x.text || "Nothing written yet.").replace(/\n/g, "<br>")}</div>`}
    <dl class="lg-dl"><dt>${lgI("clock")}To be given</dt><dd>${esc(lgPick(LG_WHEN, x.when))}${x.whenx ? ", " + esc(x.whenx) : ""}</dd><dt>${lgI("eye")}Who should see it</dt><dd>${esc(lgPick(LG_WHO, x.who))}</dd><dt>${lgI("checkc")}Status</dt><dd>${x.st === "done" ? `Finished${x.stored ? " " + lgDay(x.stored) : ""}` : "Still a draft"}</dd></dl>
    <div class="lg-acts">${x.kind !== "video" ? lgBtn("Print it", `act:printletter:${x.id}`, "lg-ghost", "print") : x.file ? lgBtn("Save the video", `act:fsave:${x.file}`, "lg-ghost", "download") : ""}${lgBtn("Edit", `edit:letter:${x.id}`, "lg-gold", "edit")}</div></article>`;
};

LG_P.trusted = () => {
  const D = lgD(), log = D.log.slice(-8).reverse();
  const card = t => { const tel = lgT(t.tel).replace(/[^\d+]/g, ""); return `<section class="lg-card lg-trust"><div class="lg-trust-h">${lgFace(t, t.n, "big")}<div><h2>${esc(t.n)}</h2><p class="lg-muted">${esc([t.rel, lgPick(LG_LVL, t.lvl)].filter(Boolean).join(" · "))}</p>${lgBadge("Listed: nothing shared", "plain")}</div></div>
    <p class="lg-muted">What you'd want ${esc(t.n.split(" ")[0])} to see (touch to change):</p><div class="lg-chips lg-secs">${LG_SECS.map(([k, n]) => `<button type="button" data-lgact="rmsec:${t.id}|${k}" aria-pressed="${t.secs.includes(k)}" class="${t.secs.includes(k) ? "on" : ""}">${t.secs.includes(k) ? lgI("check") : ""}${esc(n)}</button>`).join("")}</div>
    <div class="lg-acts">${tel ? `<a class="lg-btn lg-sage sm" href="tel:${esc(tel)}">${lgI("phone")}<span>Call</span></a>` : ""}${t.mail ? `<a class="lg-btn lg-sage sm" href="mailto:${esc(t.mail)}">${lgI("mail")}<span>Email</span></a>` : ""}${lgBtn("Make a packet for them", `act:pktfor:${t.id}`, "lg-gold sm", "print")}${lgBtn("Take away everything", `act:revoke:${t.id}`, "lg-ghost sm", "x")}${lgBtn("Edit", `edit:trusted:${t.id}`, "lg-ghost sm", "edit")}</div></section>`; };
  return `${lgTop("Trusted Access", "The people you'd want to help, and what you'd want each one to see.", lgBtn("Add trusted contact", "edit:trusted:new", "lg-gold sm", "plus"))}
    <p class="lg-note">${lgI("shield")}<span><b>Listing someone here shares nothing.</b> No one gets in and nothing is sent. To give someone your information, ${lgLink("make a packet", "packet")} and hand it to them yourself.</span></p>
    ${D.trusted.length ? D.trusted.map(card).join("") : lgSec("Trusted contacts", lgEmpty("shield", "Choose your trusted contacts", "Your executor, a grown child, a close friend. Note what you'd want each one to see.", "Add a trusted contact", "edit:trusted:new"))}
    ${log.length ? lgSec("Changes you made", `<ul class="lg-log">${log.map(l => `<li><small>${esc(new Date(l.at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }))}</small> ${esc(l.t)}</li>`).join("")}</ul>`) : ""}
    <p class="lg-fine">Letting trusted contacts in, or releasing information after a death, isn't part of Legacy Hub yet. It would need your consent and a safe way to check who is asking.</p>`;
};

LG_P.checklist = () => {
  const D = lgD(), c = lgChecklist();
  return `${lgTop("Estate Checklist", "Simple steps to get your records in order.", lgBtn("Add a step", "edit:check:new", "lg-ghost sm", "plus"))}
    <section class="lg-card lg-ready"><div class="lg-ready-in">${lgRing(c.p, `${c.p}%`, "done")}<div><h2>${c.done} of ${c.all} steps done</h2><p class="lg-muted">Touch a step to tick it. This is your own progress list, not a legal standard, and a full list doesn't mean your papers are legally complete.</p></div></div></section>
    ${LG_GROUPS.map(([g, t, i]) => { const L = D.checks.filter(x => x.g === g); return L.length ? lgSec(`${lgI(i)} ${t}`, `<ul class="lg-checks">${L.map(x => `<li class="${x.st}"><button type="button" class="lg-tick" data-lgact="check:${x.id}" aria-pressed="${x.st === "done"}">${lgI(x.st === "done" ? "checkc" : x.st === "doing" ? "half" : "circle")}<span><b>${esc(x.t)}</b>${x.due ? `<small>${x.st === "done" ? "Done" : `By ${lgDay(x.due)}`}</small>` : x.st === "doing" ? "<small>In progress</small>" : ""}</span></button>${x.go && LG_P[x.go.split(":")[0]] ? `<button type="button" class="lg-mini" data-lggo="${esc(x.go)}" aria-label="Go to it: ${esc(x.t)}">${lgI("chev")}</button>` : ""}<button type="button" class="lg-mini" data-lggo="edit:check:${x.id}" aria-label="Change: ${esc(x.t)}">${lgI("edit")}</button></li>`).join("")}</ul>`) : ""; }).join("")}`;
};

LG_P.assistant = () => {
  const D = lgD(), it = LG.send, items = lgItemsToSend().length, tasks = ["What should I add next?", "Help me start my life story", "What papers do families usually keep together?", "What questions should I ask a lawyer?"];
  return `${lgTop("Legacy Assistant", "Plain answers to help you get organized.")}
    <p class="lg-note">${lgI("info")}<span>Not legal or financial advice. The helper sees how many records you have and your checklist. Money, beneficiaries, papers, accounts, letters and files stay on this phone, unless you choose one item to send. Never type a password.</span></p>
    <section class="lg-card lg-chat">${LG.chat.length ? `<ol class="lg-msgs">${LG.chat.map(m => `<li class="lg-q">${esc(m.q)}${m.item ? `<small>${lgI("upload")} with: ${esc(m.item)}</small>` : ""}</li><li class="lg-a${m.err ? " lg-aerr" : ""}">${m.a ? esc(m.a).replace(/\n/g, "<br>") : `<span class="lg-wait">Thinking…</span>`}</li>`).join("")}</ol>` : `<div class="lg-chips lg-tasks">${tasks.map(t => `<button type="button" data-lgact="qtask:${esc(t)}">${lgI("sparkle")}${esc(t)}</button>`).join("")}</div>`}
      ${it ? `<div class="lg-sending"><b>Sending with your next question:</b><p>${esc(it.label)}</p>${lgBtn("Don't send it", "act:unpick", "lg-ghost sm", "x")}</div>` : items ? lgBtn("Choose one item to send", "act:pop:pick", "lg-ghost sm", "upload") : ""}
      <label class="lg-field">Your question<textarea id="lg_ask" data-lgf="ask" rows="3" maxlength="600" placeholder="Ask in your own words"></textarea></label><p id="lgLive" class="lg-err" role="status" hidden></p>${LG.err ? `<p class="lg-err" role="alert">${esc(LG.err)}</p>` : ""}
      <div class="lg-acts">${lgBtn(LG.busy === "ask" ? "Asking…" : "Ask", "act:ask", "lg-gold", "sparkle")}${LG.chat.length ? lgBtn("Start over", "act:newchat", "lg-ghost", "") : ""}</div></section>
    ${lgSec(`Private notes <small>(${D.notes.length})</small>`, `<p class="lg-muted">Questions for your lawyer, names to remember, ideas. They stay on this phone; the helper never reads them.</p>${D.notes.length ? `<ul class="lg-rows">${D.notes.map(n => `<li><button type="button" data-lggo="edit:note:${n.id}">${lgI("edit", "lg-round")}<span class="lg-rt"><b>${esc(n.t)}</b><small>${esc(lgT(n.text, 80))}</small></span></button></li>`).join("")}</ul>` : ""}`, lgBtn("Add a note", "edit:note:new", "lg-ghost sm", "plus"))}`;
};

LG_P.packet = () => {
  const D = lgD(); if (!("pk_wishes" in LG.f)) { LG_PACK.forEach(([k]) => { LG.f["pk_" + k] = /^(wishes|letters|docs|digital|trusted)$/.test(k); }); LG.f.pkfor = LG.f.pkfor || ""; }
  const secs = LG_PACK.map(x => x[0]).filter(k => LG.f["pk_" + k]), money = secs.some(k => LG_PACK_MONEY.test(k)), pre = secs.length ? lgPacketText(secs, lgT(LG.f.pkfor, 60)) : "";
  return `${lgTop("Make a packet", "Print it, save it as a PDF, or send it yourself. Legacy Hub never sends anything on its own.")}
    <section class="lg-card"><label class="lg-field">Who it's for (you can skip this)<input type="text" data-lgf="pkfor" list="lgPeople" maxlength="60" placeholder="For example, my daughter"></label>${lgPeopleList()}
    <fieldset class="lg-ticks"><legend>What goes in it</legend>${LG_PACK.map(([k, t]) => `<label class="lg-check"><input type="checkbox" data-lgf="pk_${k}"><span>${esc(t)}${LG_PACK_MONEY.test(k) ? " (money)" : ""}</span></label>`).join("")}</fieldset>
    ${money ? `<p class="lg-note warn">${lgI("shield")}<span>This packet includes money amounts or beneficiaries. Anyone who sees it can read them.</span></p>` : ""}
    <div class="lg-acts">${lgBtn("Print or save as PDF", "act:pkt", "lg-gold", "print")}${lgBtn("Send it myself", "act:pktshare", "lg-ghost", "share")}</div>
    ${pre ? `<details class="lg-pre"><summary>See what's in it</summary><pre>${esc(pre)}</pre></details>` : ""}</section>
    <p class="lg-fine">Videos, photos and saved papers stay on this phone; the packet says where they are. Sending things automatically after a death isn't part of Legacy Hub yet: it needs your consent and a safe way to check who is asking, so it waits.</p>`;
};
const lgPeopleList = () => { const D = lgD(), N = [...new Set([...D.people.map(p => p.n), ...D.trusted.map(t => t.n)].filter(Boolean))]; return `<datalist id="lgPeople">${N.map(n => `<option value="${esc(n)}">`).join("")}</datalist>`; };

LG_P.alerts = () => {
  const A = lgAlerts();
  return `${lgTop("What needs a look", "From your own review dates, checklist and records.")}${lgSec("Reminders", A.length ? `<ul class="lg-rows">${A.map(a => `<li><button type="button" data-lggo="${esc(a.go)}">${lgI(a.k === "ben" ? "people" : a.k === "check" ? "list" : "file", "lg-round")}<span class="lg-rt"><b>${esc(a.t)}</b><small>${esc(a.sub)}</small></span>${lgI("chev")}</button></li>`).join("")}</ul>`
    : `<p class="lg-muted">${lgI("checkc")} Nothing needs a look right now.</p>`)}<p class="lg-fine">${lgD().set.remind ? "The phone reminds you at 9 AM a week before a review date, and 30 days before something expires." : "Reminders are off. Turn them on in Settings."}</p>`;
};

LG_P.search = () => `${lgTop("Search", "Find a page, a person or one of your records.")}<div class="lg-search"><label class="lg-sr" for="lg_q">Search Legacy Hub</label><input type="search" id="lg_q" data-lghint="1" placeholder="Type a name or a word" autocomplete="off"><ul class="lg-hints" role="list"></ul></div>
  <div class="lg-chips">${[["Family tree", "family"], ["Documents", "docs"], ["Final wishes", "wishes"], ["Checklist", "checklist"], ["Make a packet", "packet"]].map(([t, g]) => `<button type="button" data-lggo="${g}">${esc(t)}</button>`).join("")}</div>`;

LG_P.more = () => {
  const ver = typeof VERSION !== "undefined" ? VERSION : "";
  const tile = (go, i, t) => `<button type="button" ${go.startsWith("act:") ? `data-lgact="${go.slice(4)}"` : `data-lggo="${go}"`}>${lgI(i)}<span>${t}</span></button>`;
  return `${lgTop("More", "Every part of Legacy Hub.")}<div class="lg-tiles">${[["family", "people", "Family Tree"], ["story", "book", "Life Story"], ["memories", "image", "Memories"], ["assets", "coins", "Assets"], ["bens", "people", "Beneficiaries"], ["docs", "file", "Documents"], ["digital", "globe", "Digital Legacy"], ["wishes", "heart", "Final Wishes"],
    ["letters", "mail", "Letters & Videos"], ["trusted", "shield", "Trusted Access"], ["checklist", "list", "Checklist"], ["assistant", "sparkle", "Legacy Assistant"], ["packet", "print", "Make a Packet"], ["membership", "star", "Membership"], ["settings", "gear", "Settings"], ["help", "help", "Help"]].map(x => tile(...x)).join("")}</div>
    ${lgSec("Handy tools", `<div class="lg-tiles lg-tiles3">${tile("act:tool:cal", "cal", "Calendar")}${tile("act:tool:notes", "edit", "Notes")}${tile("act:tool:calc", "tools", "Calculator")}</div>`)}
    ${lgSec("Tell others", `<div class="lg-acts">${lgBtn("Share Legacy Hub", "act:share", "lg-gold", "share")}</div><div class="lg-appsend" data-appsend="legacyhub"></div>`)}
    <section class="lg-card lg-about-app"><p><b>Legacy Hub</b>, a Marvel Corp app. Version ${esc(ver)}.</p><div class="lg-acts">${lgBtn("Check for updates", "act:upd", "lg-ghost sm", "download")}${lgBtn("Report a problem", "act:tell:bug", "lg-ghost sm", "chat")}${lgBtn("Send an idea", "act:tell:idea", "lg-ghost sm", "sparkle")}</div></section>`;
};

LG_P.settings = () => {
  const D = lgD(), s = D.set, ts = typeof textSize === "function" ? textSize() : "";
  const sw = (on, act, t, sub) => `<li><button type="button" class="lg-sw" data-lgact="${act}" role="switch" aria-checked="${!!on}"><span class="lg-rt"><b>${t}</b>${sub ? `<small>${sub}</small>` : ""}</span><i class="lg-toggle${on ? " on" : ""}"></i></button></li>`;
  return `${lgTop("Settings", "Make Legacy Hub comfortable and private.")}
    <section class="lg-card lg-about"><button type="button" class="lg-meedit" data-lggo="edit:me:me">${lgFace(D.me, D.me.n || S.name || "Me", "big")}<span class="lg-rt"><b>${esc(D.me.n || "Add your name and picture")}</b><small>Your profile</small></span>${lgI("chev")}</button></section>
    ${lgSec("Text size", `<div class="lg-seg">${(typeof TEXT_SIZES !== "undefined" ? TEXT_SIZES : [["", "Regular"], ["big", "Big"], ["max", "Biggest"]]).map(([k, t]) => `<button type="button" data-lgact="size:${k}" aria-pressed="${ts === k}" class="${ts === k ? "on" : ""}">${t}</button>`).join("")}</div>`)}
    ${lgSec("Easier to see", `<ul class="lg-rows lg-sws">${sw(s.contrast === "high", `contrast:${s.contrast === "high" ? "" : "high"}`, "Stronger contrast", "Darker words and edges")}${sw(s.motion, "motion", "Calmer screen", "No sliding or fading")}</ul>`)}
    ${lgSec("Privacy", `<ul class="lg-rows lg-sws">${sw(s.hide, "hide", "Hide money amounts", "Show $ • • • until you turn this off")}${sw(s.remind, "remind", "Review reminders", "A note from the phone at 9 AM before review dates")}
      <li><button type="button" ${s.code && !LG.open ? 'data-lggo="lock"' : `data-lgact="${s.code ? "pop:nocode" : "pop:code"}"`}>${lgI("lock", "lg-round")}<span class="lg-rt"><b>${s.code ? "Lock code is on" : "Lock private pages with a code"}</b><small>${s.code ? (LG.open ? "Open now. Touch to lock again or turn it off." : "Locked") : "Assets, beneficiaries, papers, accounts, letters, trusted contacts"}</small></span>${lgI("chev")}</button></li>
      <li><button type="button" data-lggo="privacy">${lgI("download", "lg-round")}<span class="lg-rt"><b>Your copy and erasing</b><small>Save a copy, load a copy, erase everything</small></span>${lgI("chev")}</button></li></ul>`)}
    ${lgSec("More", `<ul class="lg-rows"><li><button type="button" data-lggo="membership">${lgI("star", "lg-round")}<span class="lg-rt"><b>Membership</b></span>${lgI("chev")}</button></li><li><button type="button" data-lggo="help">${lgI("help", "lg-round")}<span class="lg-rt"><b>Help</b></span>${lgI("chev")}</button></li>
      <li><button type="button" data-lgact="yourai">${lgI("sparkle", "lg-round")}<span class="lg-rt"><b>Your AI</b><small>Turn the helper on or off</small></span>${lgI("chev")}</button></li><li><button type="button" data-lgact="allsettings">${lgI("gear", "lg-round")}<span class="lg-rt"><b>All settings</b><small>Name, updates, apps, report a problem</small></span>${lgI("chev")}</button></li></ul>`)}`;
};

LG_P.privacy = () => `${lgTop("Your copy and erasing", "Your records belong to you.")}
  ${lgSec("Where your records are", `<ul class="lg-plain"><li>Everything you add to Legacy Hub is kept on this phone only: records, pictures, videos, sound and papers.</li><li>It isn't in the Google backup the other Hubs can use, and it isn't sent to us.</li><li>The helper gets counts and your checklist, plus one item only when you choose to send it.</li><li>If this phone is lost or reset, your records go with it. Save a copy now and then, and keep it somewhere safe.</li></ul>`)}
  ${lgSec("Save a copy", `<p class="lg-muted">One file with your records, and your pictures and papers when they fit. Anyone who opens the file can read it.</p><div class="lg-acts">${lgBtn("Save a copy", "act:export", "lg-gold", "download")}${lgBtn("Load a copy", "act:importpick", "lg-ghost", "upload")}</div><input type="file" id="lgImport" accept="application/json,.json" data-lgf="__import" hidden>`)}
  ${lgSec("Erase everything", `<p class="lg-muted">Removes every Legacy Hub record, picture, video, letter and paper from this phone.</p>${lgBtn("Erase everything", "act:pop:erase", "lg-danger", "trash")}`)}`;

LG_P.membership = () => {
  const D = lgD(); setTimeout(lgStoreFill, 0);
  return `${lgTop("Membership", "Your plan and what Legacy Hub keeps for you.")}
    ${lgSec("Your plan", `<p>Plans for Legacy Hub aren't set yet. Everything you see works today.</p>`)}
    ${lgSec("What's on this phone", `<dl class="lg-dl"><dt>${lgI("people")}Family members</dt><dd>${D.people.length}</dd><dt>${lgI("image")}Memories</dt><dd>${D.mems.length}</dd><dt>${lgI("file")}Documents</dt><dd>${D.docs.length}</dd><dt>${lgI("mail")}Letters and videos</dt><dd>${D.letters.length}</dd><dt>${lgI("cloud")}Space used</dt><dd id="lgStore">Checking…</dd></dl>`)}
    <p class="lg-fine">Your records stay on this phone whatever plan you are on.</p>`;
};
async function lgStoreFill() { const e = document.getElementById("lgStore"); if (!e) return; try { const s = await navigator.storage.estimate(); e.textContent = s && s.usage != null ? `About ${(s.usage / 1048576).toFixed(s.usage < 10485760 ? 1 : 0)} MB` : "Not shown on this phone"; } catch (x) { e.textContent = "Not shown on this phone"; } }

LG_P.help = () => {
  const Q = [["Where are my records kept?", "On this phone only, inside Legacy Hub. They aren't sent to us and they aren't in the other Hubs' Google backup. Save a copy now and then (Settings, Your copy)."],
    ["Is this a will?", "No. Legacy Hub is an organizer. It isn't legal or financial advice, and it doesn't make a will, a trust or a healthcare directive. Your final wishes here are personal preferences, not legally binding."],
    ["Why won't it keep my passwords?", "A list of passwords is the first thing a thief wants. Write where the passwords are instead, like “in my password manager”, and who knows how to open it."],
    ["How do my family get this information?", "Make a packet: tick what goes in, then print it, save it as a PDF, or send it yourself. Legacy Hub never sends anything on its own."],
    ["What does the readiness number mean?", "It's how much of your own checklist you've ticked. It doesn't mean your papers are legally complete."],
    ["Why are beneficiary shares shown per account?", "Each account or policy has its own beneficiaries. Their shares should add to 100% for that one account, so Legacy Hub adds them up one account at a time."],
    ["Why isn't my life insurance in my total?", "A death benefit is paid out later, so it isn't an asset you have today. If your policy has a cash value, type it and that part is counted."],
    ["Can the helper see my money?", "No. It sees how many records you have and your checklist. It only sees one item, like one asset, if you choose it and send it with a question."]];
  return `${lgTop("Help", "Plain answers about Legacy Hub.")}<section class="lg-card">${Q.map(([q, a]) => `<details class="lg-qa-d"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</section>
    <div class="lg-acts">${lgBtn("Report a problem", "act:tell:bug", "lg-ghost", "chat")}${lgBtn("Send an idea", "act:tell:idea", "lg-ghost", "sparkle")}</div>`;
};

LG_P.lock = () => `${lgTop("Locked", "These pages are behind your lock code.")}<section class="lg-card lg-lock">${lgI("lock", "big")}<label class="lg-field">Your code<input type="password" inputmode="numeric" autocomplete="off" maxlength="8" id="lg_code" data-lgf="code" data-lgenter="unlock"></label>
  ${LG.err ? `<p class="lg-err" role="alert">${esc(LG.err)}</p>` : ""}<div class="lg-acts">${lgBtn("Open", "act:unlock", "lg-gold", "lock")}${lgBtn("Go home", "home", "lg-ghost")}</div>
  <p class="lg-fine">Forgot it? The code can't be shown. You can erase Legacy Hub and load a saved copy, in Settings, Your copy and erasing.</p></section>`;

// ------------------------------------------------------------ the one form every record uses
const lgPendUrl = f => { const k = "pend:" + f.name + f.size + f.lastModified; return LG.url[k] || (LG.url[k] = URL.createObjectURL(f)); };
function lgFileField(k, label, o, r) {
  const pend = LG.pend[k], cur = pend === null ? "" : r && r[k], acc = o.accept || "*/*", isImg = /image/.test(acc) && !/video|pdf/.test(acc);
  let show = "";
  if (pend) show = /^image\//.test(pend.type) ? `<img class="lg-prev" src="${lgPendUrl(pend)}" alt="">` : /^video\//.test(pend.type) ? `<video class="lg-prev" src="${lgPendUrl(pend)}" controls playsinline></video>` : /^audio\//.test(pend.type) ? `<audio src="${lgPendUrl(pend)}" controls></audio>` : `<p class="lg-muted">${lgI("file")} ${esc(pend.name)}</p>`;
  else if (cur && r && r.th && k !== "audio") show = `<img class="lg-prev" src="${esc(r.th)}" alt="">`;
  else if (cur) show = isImg || (k === "pic") ? `<img class="lg-prev" data-lgsrc="${esc(cur)}" alt="">` : /audio/.test(acc) ? `<audio controls preload="none" data-lgsrc="${esc(cur)}"></audio>` : /video/.test(acc) && !/image/.test(acc) ? `<video class="lg-prev" controls playsinline preload="metadata" data-lgsrc="${esc(cur)}"></video>` : `<p class="lg-muted">${lgI("file")} A copy is saved.</p>`;
  const pick = (t, extra = "") => `<label class="lg-btn lg-ghost sm lg-file">${lgI("upload")}<span>${t}</span><input type="file" accept="${esc(acc)}" data-lgf="${k}"${extra}></label>`;
  const rec = o.rec ? (LG.rec ? lgBtn("Stop recording", "act:recstop", "lg-danger sm", "stop") : lgBtn("Record my voice", "act:rec", "lg-sage sm", "mic")) : "";
  return `<div class="lg-field lg-filef"><span>${esc(label)}</span>${show}<div class="lg-acts">${rec}${o.cam ? pick("Record now", ' capture="user"') : ""}${o.newOnly && cur ? "" : pick(cur || pend ? "Choose another" : o.cam ? "Choose a video" : "Choose", "")}${(cur || pend) && !o.newOnly ? lgBtn("Remove", `act:unfile:${k}`, "lg-ghost sm", "x") : ""}</div></div>`;
}
LG_P.edit = arg => {
  const [type, id] = arg.split(":"), F = LG_FORMS[type]; if (!F) return LG_P.home();
  const isNew = !id || id === "new", r = isNew ? null : lgRecord(type, id), f = LG.f;
  if (!isNew && !r && !F.one) return `${lgTop("Not found")}${lgEmpty("info", "That isn't here any more", "It may have been deleted.", "", "")}`;
  const fields = lgFieldsOf(type, f).map(([k, label, kind, o = {}]) => {
    const req = o.req ? " required" : "", id2 = `lg_${k}`, L = `<span>${esc(label)}${o.req ? "" : ""}</span>`;
    if (kind === "f") return lgFileField(k, label, o, r);
    if (kind === "a") return `<label class="lg-field">${L}<textarea id="${id2}" data-lgf="${k}" rows="${o.rows || 4}" maxlength="${o.max || 8000}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ""}></textarea></label>`;
    if (kind === "s") { const opts = typeof o.o === "function" ? o.o() : o.o; return `<label class="lg-field">${L}<select id="${id2}" data-lgf="${k}">${opts.map(([v, t]) => `<option value="${esc(String(v))}">${esc(t)}</option>`).join("")}</select></label>`; }
    if (kind === "c") return `<label class="lg-check"><input type="checkbox" id="${id2}" data-lgf="${k}"><span>${esc(label)}</span></label>`;
    if (kind === "ms") return `<fieldset class="lg-ticks"><legend>${esc(label)}</legend>${o.o.map(([v, t]) => `<label class="lg-check"><input type="checkbox" data-lgf="${k}" data-lgv="${esc(v)}"><span>${esc(t)}</span></label>`).join("")}</fieldset>`;
    if (kind === "d") return `<label class="lg-field">${L}<input type="date" id="${id2}" data-lgf="${k}"></label>`;
    if (kind === "m") return `<label class="lg-field">${L}<span class="lg-money"><b aria-hidden="true">$</b><input type="text" inputmode="decimal" id="${id2}" data-lgf="${k}" maxlength="16" placeholder="0" autocomplete="off"></span></label>`;
    if (kind === "n") return `<label class="lg-field">${L}<span class="lg-money lg-pct"><input type="text" inputmode="decimal" id="${id2}" data-lgf="${k}" maxlength="6" autocomplete="off"><b aria-hidden="true">%</b></span></label>`;
    const list = kind === "p" ? "lgPeople" : o.list ? `lgL_${k}` : "";
    return `<label class="lg-field">${L}<input type="${o.type || "text"}" id="${id2}" data-lgf="${k}" maxlength="${o.max || 200}"${o.mode ? ` inputmode="${o.mode}"` : ""}${o.ph ? ` placeholder="${esc(o.ph)}"` : ""}${list ? ` list="${list}"` : ""}${o.mask ? ' data-lgmask autocomplete="off"' : ""}${o.type === "email" ? ' autocomplete="email"' : o.type === "tel" ? ' autocomplete="tel"' : ""}${req}></label>
      ${o.list ? `<datalist id="lgL_${k}">${o.list.map(v => `<option value="${esc(v)}">`).join("")}</datalist>` : ""}${o.mask ? `<p id="lgMaskSay" class="lg-fine">${f[k] ? `Kept as: ${esc(lgMask(f[k]))}` : "Only the first letters are kept."}</p>` : ""}`;
  }).join("");
  const notes = { asset: lgNote("Your own estimate, kept on this phone. Keep only the last 4 of an account number. A life insurance death benefit is never counted as an asset today."),
    debt: lgNote("Keep only the last 4 of an account number."), ben: lgNote("Shares are for this one asset or policy. The beneficiary form you signed with the company is what decides who gets it."),
    digital: `<p class="lg-note warn">${lgI("lock")}<span><b>No passwords, PINs or recovery codes.</b> They won't be saved. Write where they are instead.</span></p>`,
    doc: lgNote("Never type ID numbers like a Social Security or passport number."), letter: lgNote("Nothing is sent by Legacy Hub. You print it or make a packet when the time comes."),
    trusted: lgNote("Listing someone shares nothing. No one gets in and nothing is sent."), check: lgNote("Your own step. Not a legal standard."), note: lgNote("A private note. It stays on this phone, and the helper never reads it.") };
  const title = `${isNew ? (type === "letter" && f.kind === "video" ? "Add a video" : `Add ${/^[aeiou]/i.test(F.title) ? "an" : "a"} ${F.title.toLowerCase()}`) : type === "me" ? "About you" : `Edit ${F.title.toLowerCase()}`}`;
  return `${lgTop(esc(title))}<form class="lg-card lg-form" onsubmit="return false">${notes[type] || ""}${fields}${lgPeopleList()}
    <p id="lgLive" class="lg-err" role="status" hidden></p>${LG.err ? `<p class="lg-err" role="alert">${esc(LG.err)}</p>` : ""}
    <div class="lg-acts lg-formacts">${lgBtn("Save", `act:save:${type}:${isNew ? "new" : id}`, "lg-gold", "check")}${lgBtn("Cancel", "act:cancel", "lg-ghost")}${!isNew && F.del ? lgBtn(F.del, `act:del:${type}:${id}`, "lg-danger", "trash") : ""}</div></form>`;
};

// ------------------------------------------------------------ popups
const LG_POPS = { del: "Delete?", noai: "The helper isn't on yet", pktmoney: "Money in the packet", pick: "Choose one item to send", code: "Lock code", nocode: "Lock code", erase: "Erase everything?" };
const lgPopName = k => LG_POPS[k] || "Legacy Hub";
function lgPopHtml(pop) {
  const x = `<button type="button" class="lg-x" data-lgact="close" aria-label="Close">${lgI("x")}</button>`;
  if (pop.k === "del") { const [t, id] = String(pop.v || "").split(":"), r = lgRecord(t, id), n = r && (r.t || r.n || r.s || r.who) || "this";
    return `${x}<h2>Delete “${esc(n)}”?</h2><p>This can't be undone${/^(mem|doc|letter|chapter|person|asset|trusted)$/.test(t) ? ", and its picture or file goes too" : ""}.</p><div class="lg-acts lg-c">${lgBtn("Delete", `act:delyes:${t}:${id}`, "lg-danger", "trash")}${lgBtn("Keep it", "act:close", "lg-ghost")}</div>`; }
  if (pop.k === "noai") return `${x}<h2>The helper isn't on yet</h2><p>Turn it on in Your AI. Your Legacy Hub records stay on this phone; only your question, your counts and checklist, and one item you choose are sent.</p><div class="lg-acts lg-c">${lgBtn("Open Your AI", "act:ai", "lg-gold", "sparkle")}${lgBtn("Not now", "act:close", "lg-ghost")}</div>`;
  if (pop.k === "pktmoney") return `${x}<h2>This packet shows money</h2><p>It includes money amounts or beneficiaries. Anyone who sees the packet can read them. Only give it to someone you trust.</p><div class="lg-acts lg-c">${lgBtn("Yes, include them", "act:pktok", "lg-gold", "check")}${lgBtn("Go back", "act:close", "lg-ghost")}</div>`;
  if (pop.k === "pick") { const L = lgItemsToSend();
    return `${x}<h2>Choose one item to send</h2><p>Only the one you touch goes with your next question. Files never go.</p><ul class="lg-rows lg-pick">${L.map(i => `<li><button type="button" data-lgact="pick:${esc(i.k)}">${lgI("upload", "lg-round")}<span class="lg-rt"><b>${esc(i.label)}</b><small>${esc(lgT(i.text, 90))}…</small></span></button></li>`).join("")}</ul>`; }
  if (pop.k === "code") return `${x}<h2>Lock private pages</h2><p>Pick 4 to 8 numbers. Assets, beneficiaries, papers, accounts, letters and trusted contacts will ask for it. It is a privacy screen on this phone, not encryption.</p>
    <label class="lg-field">New code<input type="password" inputmode="numeric" maxlength="8" autocomplete="new-password" data-lgf="code1"></label><label class="lg-field">The same code again<input type="password" inputmode="numeric" maxlength="8" autocomplete="new-password" data-lgf="code2" data-lgenter="setcode"></label>
    <div class="lg-acts lg-c">${lgBtn("Turn on the lock", "act:setcode", "lg-gold", "lock")}${lgBtn("Cancel", "act:close", "lg-ghost")}</div>`;
  if (pop.k === "nocode") return `${x}<h2>Lock code</h2><p>Private pages are open now.</p><div class="lg-acts lg-c">${lgBtn("Lock them now", "act:lock", "lg-gold", "lock")}${lgBtn("Turn the lock off", "act:nocode", "lg-ghost", "x")}</div>`;
  if (pop.k === "erase") return `${x}<h2>Erase everything in Legacy Hub?</h2><p>Every record, picture, video, letter and paper on this phone goes. It can't be undone. Save a copy first if you might want it back.</p><div class="lg-acts lg-c">${lgBtn("Save a copy first", "act:export", "lg-gold", "download")}${lgBtn("Erase now", "act:erase", "lg-danger", "trash")}${lgBtn("Keep everything", "act:close", "lg-ghost")}</div>`;
  return `${x}<p>…</p>`;
}
// small actions that only the pages use
Object.assign(LG_ACT, {
  printletter: v => { const l = lgD().letters.find(x => x.id === v); if (l) lgPrint(l.t, `${l.t}\nFor ${l.to}\n\n${l.text || ""}`); },
  askabout: v => { const it = lgItemsToSend().find(x => x.k === v); if (it) LG.send = it; lgGo("assistant"); },
});
// v2.35 the free month: its line sits at the top of the home page (npTrialHtml, ui.js; empty once paid, in the Play build or when prices are off)
if (typeof LG_P !== "undefined" && LG_P.home) { const npHome = LG_P.home; LG_P.home = (...a) => (typeof npTrialHtml === "function" ? npTrialHtml() : "") + npHome(...a); }
