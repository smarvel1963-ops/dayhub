/* SAVE AS: toolpages.js · LOCATION: C:/MarvelApps/dayhub/toolpages.js
 * TOOL HUB - every page and popup, drawn to Scott's design package (12/21/2026, "Design 1"): the charcoal side menu with the forge red
 * active row on a computer, the bottom tabs (Home, Tools, Locator, Kits, More) on a phone, soft red number cards, red buttons, line icons.
 * Screens, numbered as in his design: 01 Overview, 02 My Tools, 03 Tool detail, 04 Add tool, 05 Scan label, 06 Tool Locator, 07 Project Kits,
 * 08 Kit detail, 09 Create kit, 10 Maintenance, 11 Borrowed & Loaned, 12 Loan a tool, 13 Warranties, 14 Wish List, 15 Reports,
 * 16 Business Mode, 17 Settings, 18 Alerts, 19 Search results. The pictures are drawn here (no photos of real products, no brands);
 * the person can put their own workshop photo on Overview. Records and actions: tool.js. Every top-level name starts with tk / TK. */
"use strict";

const TK_ICON = {
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  wrench: '<path d="M14.5 6.5a4 4 0 0 0-5.3 5.3L4 17v3h3l5.2-5.2a4 4 0 0 0 5.3-5.3l-2.4 2.4-2.6-.6-.6-2.6z"/>',
  drill: '<path d="M4 8h11v6H4zM15 9.5h3.5M18.5 9.5 21 11l-2.5 1.5M7 14l-1.5 6h4L11 14"/>',
  ruler: '<path d="m3 15.5 12.5-12.5 5.5 5.5L8.5 21zM7 11.5l2 2M10 8.5l2 2M13 5.5l2 2"/>',
  spark: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  helmet: '<path d="M4 16a8 8 0 0 1 16 0zM3 16h18v2.5H3zM10 8.5V6h4v2.5"/>',
  box: '<rect x="3.5" y="7" width="17" height="12.5" rx="1.5"/><path d="M8.5 7V4.5h7V7M3.5 12h17M10.5 12v2.5h3V12"/>',
  pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
  kit: '<rect x="3" y="8" width="18" height="11.5" rx="2"/><path d="M9 8V5.5h6V8M3 13h18"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  swap: '<path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/>', shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6z"/><path d="m8.8 12.2 2.2 2.2 4.3-4.4"/>',
  star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>', chart: '<path d="M5 20v-7M10 20V9M15 20v-9M20 20V5"/>',
  brief: '<rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5V5h6v2.5M3.5 12.5h17"/>', cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>', bell: '<path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', chev: '<path d="m9 5 7 7-7 7"/>', back: '<path d="m15 5-7 7 7 7"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
  scan: '<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M7.5 9v6M10.5 9v6M13 9v6M16.5 9v6"/>',
  camera: '<path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z"/><circle cx="12" cy="13.2" r="3.4"/>', file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6"/>',
  trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6 7l1 13h10l1-13M10 11v6M14 11v6"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
  download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>', upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5 12 13l8.5-6.5"/>', phone: '<path d="M5 4h3.5L10 8 8 9.3a11 11 0 0 0 6.7 6.7L16 14l4 1.5V19a1.5 1.5 0 0 1-1.6 1.5C10.5 20 4 13.5 3.5 5.6A1.5 1.5 0 0 1 5 4z"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.2"/>', help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.5a2.6 2.6 0 1 1 3.4 2.5c-.6.2-.9.8-.9 1.4v.6M12 17v.2"/>',
  more: '<circle cx="5" cy="12" r="1.4" class="tk-dotf"/><circle cx="12" cy="12" r="1.4" class="tk-dotf"/><circle cx="19" cy="12" r="1.4" class="tk-dotf"/>', home: '<path d="M3 10.5 12 3l9 7.5M5 9.5V20h5v-6h4v6h5V9.5"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/>', calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 18h.01M12 18h.01"/>',
  people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="8.5" r="2.6"/><path d="M16 14.2c2.8.3 5 2.6 5 5.8"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5v-3a4 4 0 0 1 8 0v3"/>', clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', tag: '<path d="M3.5 12.5V4.5h8l9 9-8 8z"/><circle cx="8" cy="9" r="1.4"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="m3 17 5-5 4 4 3-3 6 6"/>', apps: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
};
const tkI = (n, cls = "") => `<svg class="tk-i ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${TK_ICON[n] || TK_ICON.box}</svg>`;
const tkCatIcon = k => (TK_CATS.find(c => c[0] === k) || [])[2] || "box";
const tkBadge = (t, k = "") => `<span class="tk-badge ${k}">${esc(t)}</span>`;
const tkAvBadge = t => { const a = tkAvail(t); return tkBadge(a[1], a[2]); };
const tkBtn = (label, go, cls = "", icon = "") => `<button type="button" class="tk-btn ${cls}" ${go.startsWith("act:") ? `data-tkact="${esc(go.slice(4))}"` : `data-tkgo="${esc(go)}"`}>${icon ? tkI(icon) : ""}<span>${label}</span></button>`;
const tkLink = (label, go) => `<button type="button" class="tk-link" ${go.startsWith("act:") ? `data-tkact="${esc(go.slice(4))}"` : `data-tkgo="${esc(go)}"`}>${esc(label)} <span aria-hidden="true">→</span></button>`;
const tkEmpty = (icon, title, text, acts = "") => `<div class="tk-empty">${tkI(icon, "big")}<h3>${title}</h3><p>${text}</p>${acts ? `<div class="tk-actions tk-c">${acts}</div>` : ""}</div>`;
const tkNote = (title, text, k = "") => `<div class="tk-callout ${k}" role="note"><strong>${title}</strong>${text}</div>`;
const tkPanel = (title, body, act = "", cls = "") => `<section class="tk-panel ${cls}"><div class="tk-sh"><h2>${title}</h2>${act}</div>${body}</section>`;
function tkHead(title, sub = "", acts = "", eyebrow = "Tool Hub") {
  return `<div class="tk-header"><div class="tk-ht"><div class="tk-eyebrow">${esc(eyebrow)}</div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ""}</div>${acts ? `<div class="tk-actions">${acts}</div>` : ""}</div>`;
}
function tkStatRow(L) {          // [icon, value, label, kind ("" | warn | alert), go]
  return `<div class="tk-stats">${L.map(([i, v, label, k, go]) => `<${go ? `button type="button" data-tkgo="${esc(go)}"` : "div"} class="tk-stat ${k || ""}"><span class="tk-sym">${tkI(i)}</span><strong>${v}</strong><small>${esc(label)}</small></${go ? "button" : "div"}>`).join("")}</div>`;
}
const tkRow = (icon, title, sub, right = "", go = "", act = "") => `<li class="tk-row">${go ? `<button type="button" class="tk-rowmain" data-tkgo="${esc(go)}">` : `<div class="tk-rowmain">`}<span class="tk-rowico">${tkI(icon)}</span><span class="tk-grow"><strong>${title}</strong>${sub ? `<small>${sub}</small>` : ""}</span>${go ? "</button>" : "</div>"}${right ? `<span class="tk-right">${right}</span>` : ""}${act}</li>`;
const tkToolRow = (t, right) => tkRow(tkCatIcon(t.cat), esc(t.n), esc(t.loc || "No location recorded"), right === undefined ? tkAvBadge(t) : right, `tool:${t.id}`);

// ------------------------------------------------------------ the frame: side menu (computer), top bar, bottom tabs (phone)
const TK_NAV = [["home", "Overview", "grid"], ["tools", "My Tools", "wrench"], ["locator", "Tool Locator", "pin"], ["kits", "Project Kits", "kit"], ["maint", "Maintenance", "gear"], ["loans", "Borrowed & Loaned", "swap"],
  ["wars", "Warranties", "shield"], ["wish", "Wish List", "star"], ["reports", "Reports", "chart"], ["biz", "Business Mode", "brief"], ["settings", "Settings", "cog"]];
const TK_OF = { tool: "tools", scan: "tools", kit: "kits", war: "wars", alerts: "home", search: "home", more: "more", help: "settings" };
const TK_NAME = { home: "Overview", tools: "My Tools", tool: "Tool detail", scan: "Scan tool label", locator: "Tool Locator", kits: "Project Kits", kit: "Kit detail", maint: "Maintenance", loans: "Borrowed & Loaned", wars: "Warranties", war: "Warranty", wish: "Wish List",
  reports: "Reports", biz: "Business Mode", settings: "Settings", alerts: "Alerts", search: "Search results", more: "More", help: "Help" };
const TK_EDIT_OF = { tool: "tools", loc: "locator", kit: "kits", task: "maint", loan: "loans", war: "wars", wish: "wish", crew: "biz" };
function tkFrame(p, body) {
  const t = p === "edit" ? TK.arg.split(":")[0] : "", sec = p === "edit" ? TK_EDIT_OF[t] || "home" : TK_OF[p] || p, n = tkAlerts().length;
  const name = p === "edit" ? (TK.arg.split(":")[1] === "new" ? { tool: "Add tool", kit: "Create project kit", loan: "Loan a tool", task: "New task", war: "Add warranty", wish: "Add item", loc: "Add location", crew: "Add member reference" }[t] : "Edit " + (TK_FORMS[t] || { title: "" }).title.toLowerCase()) : TK_NAME[p] || "Tool Hub";
  const side = `<aside class="tk-side" aria-label="Tool Hub menu"><div class="tk-brand">${tkLogo()}<span><b>Tool Hub</b><small>Marvel Corp</small></span></div>
    <nav class="tk-nav">${TK_NAV.map(([k, label, i]) => `<button type="button" data-tkgo="${k}"${sec === k ? ' aria-current="page" class="on"' : ""}>${tkI(i)}<span>${label}</span>${k === "loans" && tkStats().loan ? `<em class="tk-count">${tkStats().loan}</em>` : ""}</button>`).join("")}</nav>
    <div class="tk-sidefoot">${tkI("lock")}<span><b>On this device</b><small>Your tools stay here</small></span></div></aside>`;
  const back = p !== "home" ? `<button type="button" class="tk-iconbtn tk-backbtn" data-tkgo="back" aria-label="Back">${tkI("back")}</button>` : "";
  const top = `<header class="tk-top">${back}<strong class="tk-toptitle">${esc(name)}</strong><span class="tk-toptools">
    <div class="tk-search tk-topsearch" role="search"><label class="tk-sr" for="tk_q">Search tools, kits, locations</label>${tkI("search", "tk-sicon")}<input type="search" id="tk_q" data-tkf="q" data-tkhint="1" data-tkenter="find" placeholder="Search tools, kits, locations…" autocomplete="off" enterkeyhint="search"><ul class="tk-hints" role="list" hidden></ul></div>
    <button type="button" class="tk-iconbtn tk-onlyphone" data-tkgo="search" aria-label="Search">${tkI("search")}</button>
    <button type="button" class="tk-iconbtn" data-tkgo="alerts" aria-label="Alerts${n ? `: ${n}` : ""}">${tkI("bell")}${n ? `<i class="tk-dot">${n > 9 ? "9+" : n}</i>` : ""}</button>
    <button type="button" class="tk-iconbtn tk-onlywide" data-tkgo="settings" aria-label="Settings">${tkI("cog")}</button></span></header>`;
  const on = ["home", "tools", "locator", "kits"].includes(sec) ? sec : "more";
  const tabs = `<nav class="tk-tabs" aria-label="Tool Hub">${[["home", "Home", "grid"], ["tools", "Tools", "wrench"], ["locator", "Locator", "pin"], ["kits", "Kits", "kit"], ["more", "More", "more"]].map(([k, label, i]) =>
    `<button type="button" data-tkgo="${k}" ${on === k ? 'aria-current="page" class="on"' : ""}>${tkI(i)}<span>${label}</span></button>`).join("")}</nav>`;
  return `<div class="tk-shell"${TK.pop ? ' inert aria-hidden="true"' : ""}>${side}<div class="tk-body">${top}<main class="tk-main"><section class="tk-s tk-p-${p}">${body}</section>
    <p class="tk-foot">Tool Hub, a Marvel Corp app. Your tools, photos and papers stay on this device.</p></main></div>${tabs}</div>`;
}
const tkLogo = () => `<span class="tk-logo" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M20.5 6.5a5.5 5.5 0 0 0-7.3 7.3L5.5 21.5v4.9h4.9l7.7-7.7a5.5 5.5 0 0 0 7.3-7.3l-3.3 3.3-3.6-.8-.8-3.6z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg></span>`;
// The workshop picture on Overview, drawn here: a pegboard of tool outlines and a red rolling tool chest. No brands, no product photos.
function tkWorkshop() {
  const peg = [...Array(9)].map((_, i) => [...Array(4)].map((_, j) => `<circle cx="${352 + i * 30}" cy="${48 + j * 26}" r="1.6"/>`).join("")).join("");
  const wr = (x, h) => `<g transform="translate(${x} 40)"><rect x="-3" y="10" width="6" height="${h}" rx="3" fill="#c9ccd2"/><path d="M-9 4a9 9 0 0 1 18 0l-4 2v6h-10V6z" fill="#c9ccd2"/></g>`;
  const sd = (x, c) => `<g transform="translate(${x} 38)"><rect x="-5" y="0" width="10" height="30" rx="4" fill="${c}"/><rect x="-1.5" y="30" width="3" height="40" fill="#d4d6db"/></g>`;
  const drawers = [0, 1, 2, 3, 4].map(i => `<rect x="392" y="${170 + i * 17}" width="176" height="14" rx="2" fill="url(#tkRed)" stroke="#7d0b1c" stroke-width="1"/><rect x="452" y="${175 + i * 17}" width="56" height="3.5" rx="1.7" fill="#eceef1"/>`).join("");
  return `<svg class="tk-hero-art" viewBox="0 0 640 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs>
    <linearGradient id="tkWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2d33"/><stop offset="1" stop-color="#1c1d21"/></linearGradient>
    <linearGradient id="tkRed" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2263f"/><stop offset="1" stop-color="#a80f26"/></linearGradient>
    <linearGradient id="tkFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3c42"/><stop offset="1" stop-color="#17181b"/></linearGradient></defs>
    <rect width="640" height="300" fill="url(#tkWall)"/><rect x="0" y="255" width="640" height="45" fill="url(#tkFloor)"/><rect x="320" y="12" width="310" height="5" rx="2.5" fill="#f4f1e8" opacity=".85"/><rect x="320" y="17" width="310" height="22" fill="#f4f1e8" opacity=".06"/>
    <rect x="335" y="30" width="290" height="118" rx="4" fill="#33353b" stroke="#45474e"/><g fill="#1f2024">${peg}</g>
    ${wr(372, 52)}${wr(396, 60)}${wr(420, 68)}${sd(456, "#C81830")}${sd(476, "#C81830")}${sd(496, "#d8dade")}
    <g transform="translate(540 44)" fill="#c9ccd2"><path d="M-4 0h8l2 36-6 8-6-8z"/><path d="M14 0h8l2 36-6 8-6-8z" transform="rotate(14 18 22)"/></g>
    <g transform="translate(592 46)"><rect x="-3" y="10" width="6" height="58" rx="2" fill="#7a5a3a"/><rect x="-14" y="0" width="28" height="12" rx="2" fill="#c9ccd2"/></g>
    <rect x="380" y="150" width="200" height="104" rx="6" fill="url(#tkRed)"/><rect x="380" y="150" width="200" height="14" rx="5" fill="#f0f1f4" opacity=".9"/>${drawers}
    <circle cx="398" cy="262" r="8" fill="#0f1012"/><circle cx="562" cy="262" r="8" fill="#0f1012"/><rect x="596" y="112" width="44" height="143" fill="#8f0d22"/><rect x="600" y="120" width="36" height="58" rx="2" fill="#a80f26"/><rect x="600" y="186" width="36" height="62" rx="2" fill="#a80f26"/>
    <ellipse cx="480" cy="280" rx="120" ry="7" fill="#C81830" opacity=".18"/></svg>`;
}

// ------------------------------------------------------------ the pages
const TK_P = {};
// 01 Overview
TK_P.home = () => {
  const D = tkD(), s = tkStats(), cc = tkCatCounts(), tip = tkTip(), kits = D.kits.slice(0, 3), recent = D.tools.slice().sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 3), svc = tkTasksOpen().slice(0, 3);
  const hero = `<section class="tk-hero${D.set.hero ? " tk-own" : ""}">${D.set.hero ? `<div class="tk-hero-photo" data-tksrc="${esc(D.set.hero)}" role="img" aria-label="Your own workshop photo"></div>` : tkWorkshop()}
    <div class="tk-hero-c"><div class="tk-eyebrow">Tool Hub</div><h1>Every tool. Every location.</h1><p>Manage your tool inventory, project kits, service and lending in one place.</p>
    <div class="tk-actions">${tkBtn("Add tool", "edit:tool:new", "", "plus")}${D.tools.length ? "" : tkBtn("Scan label", "scan", "tk-on-dark", "scan")}</div></div></section>`;
  const stats = tkStatRow([["wrench", s.tools.toLocaleString("en-US"), "Tools", "", "tools"], ["tag", tkMoney(s.value), "Entered inventory value", "", "reports"], ["swap", s.loan, "On loan", "warn", "loans"], ["gear", s.due, "Service due", "alert", "maint"]]);
  const tipBox = tip ? `<aside class="tk-tip">${tkI("spark")}<p><b>Did you know?</b> ${esc(tip[0])}</p><div class="tk-actions">${tkBtn("Show me", tip[1], "tk-subtle sm")}<button type="button" class="tk-iconbtn sm" data-tkact="tipno" aria-label="Hide today's tip">${tkI("x")}</button></div></aside>` : "";
  if (!D.tools.length) return `${hero}${stats}${tipBox}<section class="tk-panel">${tkEmpty("wrench", "Add your first tool", "Record the tool's name, where you keep it and what you paid. Everything stays on this device.", tkBtn("Add tool", "edit:tool:new", "", "plus") + tkBtn("Scan label", "scan", "tk-secondary", "scan"))}</section>
    <div class="tk-split">${tkPanel("Project kit progress", kits.length ? kitBars(kits) : `<p class="tk-muted">No kits yet. A kit is a checklist of the tools a job needs.</p>`, tkLink("View kits", "kits"))}${tkQuick()}</div>`;
  const cats = `<div class="tk-sh tk-sh-out"><h2>Tool inventory by category</h2>${tkLink("View all", "tools")}</div><div class="tk-cats">${TK_CATS.filter(([k]) => k !== "other" || cc.other.n).map(([k, label, i]) =>
    `<button type="button" class="tk-cat" data-tkact="cat:${k}"><span class="tk-rowico">${tkI(i)}</span><span><b>${label}</b><small>${tkPlural(cc[k].n, "tool")}</small></span></button>`).join("")}</div>`;
  return `${hero}${stats}${tipBox}${cats}${tkFinder()}
    <div class="tk-grid2">${tkPanel("Recent inventory", `<ul class="tk-list">${recent.map(t => tkToolRow(t)).join("")}</ul>`, tkLink("All tools", "tools"))}
      ${tkPanel("Upcoming service", svc.length ? `<ul class="tk-list">${svc.map(x => { const t = tkTool(x.tool), b = tkDueWords(x.due); return tkRow("gear", esc(t ? t.n : "A tool"), `${esc(x.kind)} · ${tkDay(x.due)}`, tkBadge(b[0], b[1] || "blue"), "maint", `<button type="button" class="tk-btn tk-subtle sm" data-tkact="done:${x.id}">Complete</button>`); }).join("")}</ul>`
        : `<p class="tk-muted">No service planned.</p>${tkBtn("New task", "edit:task:new", "tk-subtle sm", "plus")}`, tkLink("All maintenance", "maint"))}</div>
    <div class="tk-split">${tkPanel("Project kit progress", kits.length ? kitBars(kits) : `<p class="tk-muted">No kits yet. A kit is a checklist of the tools a job needs.</p>${tkBtn("Create kit", "edit:kit:new", "tk-subtle sm", "plus")}`, tkLink("View kits", "kits"))}${tkQuick()}</div>`;
};
const kitBars = kits => kits.map(k => { const s = tkKitState(k); return `<button type="button" class="tk-kitbar" data-tkgo="kit:${k.id}"><span class="tk-kb-t"><span>${esc(k.n)}</span><b>${s.ok} / ${s.tools.length} ready</b></span><span class="tk-bar" role="img" aria-label="${s.p}% ready"><i style="width:${s.p}%"></i></span></button>`; }).join("");
const tkQuick = () => tkPanel("Quick actions", `<div class="tk-quick">${tkBtn("Scan label", "scan", "tk-subtle", "scan")}${tkBtn("Loan a tool", "edit:loan:new", "tk-subtle", "swap")}${tkBtn("Add tool", "edit:tool:new", "tk-subtle", "plus")}</div>`);
function tkFinder(title = "Tool finder") {
  const L = tkLocList();
  return `<section class="tk-panel tk-finder"><div class="tk-sh"><h2>${title}</h2></div><div class="tk-fgrid">
    <label class="tk-field">Tool name, model or ID<input type="search" data-tkf="fq" data-tkenter="locfind" placeholder="Search drill, socket, T001…" autocomplete="off"></label>
    <label class="tk-field">Storage location<select data-tkf="floc"><option value="">All locations</option>${L.map(l => `<option value="${esc(l.n)}">${esc(l.n)}</option>`).join("")}</select></label>
    ${tkBtn("Find tools", "act:locfind", "tk-find", "search")}</div></section>`;
}

// 02 My Tools
TK_P.tools = () => {
  const D = tkD(), s = tkStats(), cat = TK.cat, L = D.tools.filter(t => cat === "all" || t.cat === cat).sort((a, b) => String(a.code).localeCompare(String(b.code)));
  const per = 12, pages = Math.max(1, Math.ceil(L.length / per)); TK.pg = Math.min(TK.pg, pages); const rows = L.slice((TK.pg - 1) * per, TK.pg * per);
  const head = tkHead("My tools", "Organize and manage the complete tool inventory.", tkBtn("Add tool", "edit:tool:new", "", "plus") + tkBtn("Scan label", "scan", "tk-secondary", "scan"));
  const stats = tkStatRow([["wrench", s.tools, "Tools"], ["tag", tkMoney(s.value), "Entered inventory value"], ["swap", s.loan, "On loan", "warn", "loans"], ["gear", s.due, "Service due", "warn", "maint"]]);
  if (!D.tools.length) return `${head}${stats}<section class="tk-panel">${tkEmpty("wrench", "No tools yet", "Add your first tool and it shows up here, with where you keep it and what it's worth to you.", tkBtn("Add tool", "edit:tool:new", "", "plus"))}</section>`;
  const chips = `<div class="tk-chips" role="tablist" aria-label="Category">${[["all", "All"], ...TK_CATS.map(c => [c[0], c[1]])].filter(([k]) => k !== "other" || D.tools.some(t => t.cat === "other")).map(([k, t]) => `<button type="button" role="tab" data-tkact="cat:${k}" aria-selected="${cat === k}" class="${cat === k ? "on" : ""}">${t}</button>`).join("")}</div>`;
  const table = tkWide() ? `<div class="tk-tablewrap"><table class="tk-table"><thead><tr><th scope="col">Tool</th><th scope="col">Category</th><th scope="col">Location</th><th scope="col">Entered value</th><th scope="col">Status</th></tr></thead><tbody>${rows.map(t =>
      `<tr><td><button type="button" class="tk-cellbtn" data-tkgo="tool:${t.id}"><strong>${esc(t.n)}</strong><small>${esc([t.code, t.model].filter(Boolean).join(" · "))}</small></button></td><td>${esc(tkCat(t.cat))}</td><td>${esc(t.loc || "—")}</td><td>${tkNum(t.value) ? tkMoney(t.value) : "—"}</td><td>${tkAvBadge(t)}</td></tr>`).join("")}</tbody></table></div>`
    : `<ul class="tk-cards">${rows.map(t => `<li><button type="button" class="tk-tcard" data-tkgo="tool:${t.id}"><strong>${esc(t.n)} <span>${esc([t.code, t.model].filter(Boolean).join(" · "))}</span></strong><small>${esc([tkCat(t.cat), t.loc, tkNum(t.value) ? tkMoney(t.value) : ""].filter(Boolean).join(" · "))}</small>${tkAvBadge(t)}</button></li>`).join("")}</ul>`;
  const pager = pages > 1 ? `<div class="tk-pager">${tkBtn("Previous", "act:pg:-1", "tk-subtle")}<span>Page ${TK.pg} of ${pages} · ${tkPlural(L.length, "tool")}</span>${tkBtn("Next", "act:pg:1", "tk-subtle")}</div>` : `<p class="tk-muted tk-pagecount">${tkPlural(L.length, "tool")}</p>`;
  return `${head}${stats}${chips}<section class="tk-panel"><div class="tk-sh"><h2>Inventory register</h2></div>${L.length ? table + pager : `<p class="tk-muted">No ${esc(tkCat(cat).toLowerCase())} yet.</p>`}</section>`;
};

// 03 Tool detail
TK_P.tool = id => {
  const D = tkD(), t = tkTool(id); if (!t) return TK_P.tools();
  const a = tkAvail(t), wars = D.wars.filter(w => w.tool === id), tasks = D.tasks.filter(x => x.tool === id && !x.done), loans = D.loans.filter(l => l.tool === id).sort((x, y) => (y.out || "") < (x.out || "") ? -1 : 1), kits = D.kits.filter(k => k.tools.includes(id)), open = tkOpenLoan(id);
  const rec = [["Manufacturer", t.mfr], ["Model", t.model], ["Serial / label", t.serial], ["Tool ID", t.code], ["Location", t.loc || "Not recorded"], ["Bought", tkDay(t.bought)], ["Added", tkDay(t.added)]].filter(x => x[1]);
  return `${tkHead(esc(t.n), `${esc(t.code || "")} · ${esc(tkCat(t.cat))}`, tkBtn("All tools", "tools", "tk-secondary") + tkBtn("Edit location", "act:pop:loc|" + id, "", "pin"))}
    ${tkStatRow([[tkCatIcon(t.cat), esc(tkCat(t.cat)), "Category"], ["tag", tkNum(t.value) ? tkMoney(t.value) : "—", "Entered value"], ["check", esc(tkPick(TK_COND, t.cond)), "Condition", t.cond === "good" ? "" : "alert"], [a[0] === "loan" ? "swap" : "box", esc(a[1]), "Availability", a[0] === "in" ? "" : "warn"]])}
    ${open ? tkNote("On loan", `With ${esc(open.who)}${open.due ? `, due back ${tkDay(open.due)}` : ""}. ${tkBtn("Mark returned", "act:pop:ret|" + open.id, "tk-subtle sm")}`, "warn") : ""}
    <div class="tk-split">${tkPanel("Tool record", `<dl class="tk-dl">${rec.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl>${t.note ? `<p class="tk-notes">${esc(t.note)}</p>` : ""}
      <div class="tk-actions">${tkBtn("Update condition", "act:pop:cond|" + id, "tk-subtle")}${open ? "" : tkBtn("Loan tool", `edit:loan:new:tool=${id}`, "tk-subtle")}<label class="tk-btn tk-subtle tk-file">${tkI("camera")}<span>Add photo reference</span><input type="file" accept="image/*" data-tkf="addpic" data-tkid="${id}"></label>${tkBtn("Edit", "edit:tool:" + id, "tk-subtle", "edit")}</div>`)}
      ${tkPanel("Maintenance & warranty", `${wars.length || tasks.length ? `<ul class="tk-list">${wars.map(w => tkRow("shield", esc(w.n), w.exp ? `${w.exp < today() ? "Ended" : "Expires"} ${tkDay(w.exp)}` : "No end date recorded", "", `war:${w.id}`)).join("")}${tasks.map(x => { const b = tkDueWords(x.due); return tkRow("gear", esc(x.kind), tkDay(x.due), tkBadge(b[0], b[1] || "blue"), "maint"); }).join("")}</ul>` : `<p class="tk-muted">No warranty or service recorded for this tool.</p>`}
        <div class="tk-stack">${tkBtn("Maintenance", `edit:task:new:tool=${id}`, "tk-subtle wide", "gear")}${tkBtn("Warranty vault", `edit:war:new:tool=${id},n=${encodeURIComponent(t.n + " warranty")}${t.bought ? ",bought=" + t.bought : ""}`, "tk-subtle wide", "shield")}${tkBtn("Ask the helper about this tool", "act:askpick:tool|" + id, "tk-subtle wide", "chat")}</div>`)}</div>
    <div class="tk-grid2">${tkPanel("Loan history", loans.length ? `<ul class="tk-list">${loans.map(l => tkRow("swap", esc(l.who), `${tkDay(l.out) || "—"} to ${l.back ? tkDay(l.back) : tkIsD(l.due) ? "due " + tkDay(l.due) : "—"}`, tkBadge(l.back ? "Returned" : "On loan", l.back ? "ok" : "warn"))).join("")}</ul>` : `<p class="tk-muted">No lending records.</p>`)}
      ${tkPanel("Photo references", (t.pics || []).length ? `<div class="tk-pics">${t.pics.map(p => `<button type="button" class="tk-pic" data-tkact="pop:pic|${id}|${p.f}" aria-label="Open photo from ${esc(tkDay(p.d))}"><img src="${esc(p.th || "")}" alt="" ${p.th ? "" : `data-tksrc="${esc(p.f)}"`}></button>`).join("")}</div>` : `<p class="tk-muted">No photo references.</p>`)}</div>
    ${kits.length ? tkPanel("In these kits", `<ul class="tk-list">${kits.map(k => tkRow("kit", esc(k.n), esc(k.where || ""), "", `kit:${k.id}`)).join("")}</ul>`) : ""}`;
};

// 04 Add tool (and every other form) - one editor
TK_P.edit = arg => {
  const [type, id] = arg.split(":"), F = TK_FORMS[type]; if (!F) return TK_P.home();
  const isNew = !id || id === "new", r = isNew ? null : tkRecord(type, id), f = TK.f;
  if (!isNew && !r) return `${tkHead("Not found")}${tkEmpty("info", "That isn't here any more", "It may have been deleted.")}`;
  const D = tkD(), fields = tkFieldsOf(type, f).map(([k, label, kind, o = {}]) => {
    const id2 = `tk_${k}${o.alt ? "2" : ""}`, help = o.help ? `<small class="tk-help">${esc(o.help)}</small>` : "";
    if (kind === "a") return `<label class="tk-field full">${esc(label)}<textarea id="${id2}" data-tkf="${k}" rows="3" maxlength="${o.max || 2000}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ""}></textarea>${help}</label>`;
    if (kind === "s") return `<label class="tk-field">${esc(label)}<select id="${id2}" data-tkf="${k}">${o.o.map(([v, t]) => `<option value="${esc(String(v))}">${esc(t)}</option>`).join("")}</select>${help}</label>`;
    if (kind === "tool") { const L = D.tools.filter(t => !o.avail || tkReady(t) || t.id === f[k]);
      return `<label class="tk-field">${esc(label)}${L.length || o.any ? `<select id="${id2}" data-tkf="${k}">${o.any ? '<option value="">Not for one tool</option>' : ""}${!o.any && !f[k] ? '<option value="">Pick a tool</option>' : ""}${L.map(t => `<option value="${t.id}">${esc(t.n)}${t.code ? " · " + esc(t.code) : ""}</option>`).join("")}</select>` : `<span class="tk-muted">${D.tools.length ? "Every tool is on loan or out of service." : "No tools yet."} ${tkLink("Add tool", "edit:tool:new")}</span>`}${help}</label>`; }
    if (kind === "ms") return `<fieldset class="tk-ticks full"><legend>${esc(label)}</legend>${D.tools.length ? D.tools.map(t => `<label class="tk-check"><input type="checkbox" data-tkf="${k}" data-tkv="${t.id}"><span>${esc(t.n)} <small>${esc(t.code || "")} · ${esc(tkAvail(t)[1])}</small></span></label>`).join("") : `<p class="tk-muted">Add tools in My Tools first; you can add them to the kit later.</p>`}</fieldset>`;
    if (kind === "d") return `<label class="tk-field">${esc(label)}<input type="date" id="${id2}" data-tkf="${k}">${help}</label>`;
    if (kind === "m") return `<label class="tk-field">${esc(label)}<span class="tk-money"><b aria-hidden="true">$</b><input type="text" inputmode="decimal" id="${id2}" data-tkf="${k}" maxlength="12" placeholder="0" autocomplete="off"></span>${help}</label>`;
    if (kind === "loc") return `<label class="tk-field">${esc(label)}<input type="text" id="${id2}" data-tkf="${k}" maxlength="100" list="tkLocs" placeholder="${esc(o.ph || "")}" autocomplete="off"><datalist id="tkLocs">${tkLocList().map(l => `<option value="${esc(l.n)}">`).join("")}</datalist>${help}</label>`;
    const list = o.crew ? "tkCrew" : o.list ? `tkL_${k}` : "";
    return `<label class="tk-field">${esc(label)}<input type="${o.type || "text"}" id="${id2}" data-tkf="${k}" maxlength="${o.max || 120}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ""}${list ? ` list="${list}"` : ""}${o.type === "email" ? ' autocomplete="email"' : o.type === "tel" ? ' autocomplete="tel"' : ' autocomplete="off"'}>${help}</label>
      ${o.list ? `<datalist id="tkL_${k}">${o.list.map(v => `<option value="${esc(v)}">`).join("")}</datalist>` : ""}${o.crew ? `<datalist id="tkCrew">${[...new Set(D.crew.map(c => c.n).concat(D.loans.map(l => l.who)))].filter(Boolean).map(v => `<option value="${esc(v)}">`).join("")}</datalist>` : ""}`;
  }).join("");
  const title = isNew ? ({ tool: "Add tool", kit: "Create project kit", loan: "Loan a tool", task: "New maintenance task", war: "Add warranty", wish: "Add to your wish list", loc: "Add location", crew: "Add member reference" }[type]) : `Edit ${F.title.toLowerCase()}`;
  const sub = { tool: "Record the exact label, current location and value.", kit: "Assemble your own tool list for a specific project.", loan: "Record the borrower, due date and tool assignment.", task: "Track a service review, an inspection or a calibration date.",
    war: "Your own receipt and dates. The maker's papers decide what's covered.", wish: "Track target prices against prices you saw yourself.", loc: "Name a place you keep tools.", crew: "A name for your own records. It invites nobody." }[type] || "";
  const pic = type === "tool" ? `<section class="tk-panel tk-side-panel"><div class="tk-sh"><h2>Photo reference</h2></div>${TK.pend.pic ? `<img class="tk-prev" src="${tkPendUrl(TK.pend.pic)}" alt="The photo you picked">${tkBtn("Remove photo", "act:unpic", "tk-subtle sm", "x")}` : `<p class="tk-muted">A photo of the tool or its label helps you find it later. It stays on this device.</p>`}
      <label class="tk-btn tk-secondary tk-file">${tkI("camera")}<span>${TK.pend.pic ? "Choose another" : "Choose photo"}</span><input type="file" accept="image/*" data-tkf="pic"></label>
      ${tkNote("Confirm identification", "Always use the exact model label. A photo alone doesn't tell you specifications or what fits.")}</section>` : "";
  const side = { kit: tkNote("Start with the job", "A kit is your own checklist, not a repair procedure. Availability comes from recorded condition and loans; it doesn't mean a tool is safe to use."),
    loan: tkNote("Verify the handoff", "Check the tool's condition and the due date together. The tool shows as unavailable for kits until it's checked in. Tool Hub sends no messages; reminders are texts you send yourself.", "warn"),
    task: tkNote("Records, not certification", "Follow the maker or a qualified service provider for the steps. Don't use a tool that is unsafe or out of service.", "warn"),
    war: tkNote("Check with the maker", "Tool Hub keeps your dates and papers. It never says what a warranty covers. After saving, you can add the receipt and manual."),
    wish: tkNote("No live prices", "Prices here are ones you typed. They aren't offers, availability or advice to buy."), crew: tkNote("Tracking only", "Member references are names for check-out records. Nobody is invited, and nobody gets access.") }[type] || "";
  return `${tkHead(esc(title), sub, tkBtn("Cancel", "act:cancel", "tk-secondary"))}<div class="tk-formwrap"><form class="tk-panel tk-form" onsubmit="return false"><div class="tk-sh"><h2>${type === "tool" ? "Tool details" : type === "loan" ? "Loan details" : type === "kit" ? "Kit details" : "Details"}</h2></div><div class="tk-fieldgrid">${fields}</div>
    ${TK.err ? `<p class="tk-err" role="alert">${esc(TK.err)}</p>` : ""}
    <div class="tk-actions tk-formacts">${tkBtn(type === "tool" ? "Save tool" : type === "kit" && isNew ? "Create kit" : type === "loan" && isNew ? "Check out tool" : "Save", `act:save:${type}:${isNew ? "new" : id}`, "", "check")}${tkBtn("Cancel", "act:cancel", "tk-secondary")}${!isNew && F.del ? tkBtn(F.del, `act:del:${type}:${id}`, "tk-danger", "trash") : ""}</div></form>
    <div class="tk-formside">${pic}${side}</div></div>`;
};
const tkPendUrl = f => { const k = "pend:" + f.name + f.size + f.lastModified; return TK.url[k] || (TK.url[k] = URL.createObjectURL(f)); };

// 05 Scan tool label
TK_P.scan = () => {
  const L = TK.scanDone ? tkScanFind() : null;
  return `${tkHead("Scan tool label", "Take or pick a photo of the label, or type the barcode or model.", tkBtn("Manual entry", "edit:tool:new", "tk-secondary", "edit"))}
    <div class="tk-split"><section class="tk-panel"><div class="tk-sh"><h2>Label intake</h2></div>
      <div class="tk-fieldgrid"><div class="tk-field full">Optional label photo${TK.scanPic ? `<img class="tk-prev" src="${tkPendUrl(TK.scanPic)}" alt="Your label photo">` : ""}<label class="tk-btn tk-secondary tk-file">${tkI("camera")}<span>${TK.scanPic ? "Choose another" : "Take or choose photo"}</span><input type="file" accept="image/*" capture="environment" data-tkf="scanpic"></label>${TK.scanSaid ? `<small class="tk-help" role="status">${esc(TK.scanSaid)}</small>` : ""}</div>
      <label class="tk-field full">Model / barcode / ID<input type="search" data-tkf="scanq" data-tkenter="scanfind" value="${esc(TK.scan || "")}" placeholder="Type what the label says" autocomplete="off"></label></div>
      <div class="tk-actions">${tkBtn("Find matching record", "act:scanfind", "", "search")}</div></section>
      <section class="tk-panel"><div class="tk-sh"><h2>Identification result</h2></div>${L === null ? `<p><b>Waiting for label</b></p><p class="tk-muted">Type an identifier to search your own tools. Tool Hub doesn't identify pictures or look anything up online; check the label yourself.</p>`
        : L.length ? `<p><b>${tkPlural(L.length, "match", "matches")} in your tools</b></p><ul class="tk-list">${L.map(t => tkToolRow(t)).join("")}</ul>` : `<p><b>No match in your tools</b></p><p class="tk-muted">Nothing you recorded has “${esc(TK.scan)}”.</p>`}
        <div class="tk-actions">${tkBtn("Add a new tool", "act:scanadd", "tk-subtle", "plus")}</div></section></div>`;
};

// 06 Tool Locator
TK_P.locator = arg => {
  const D = tkD(), loc = arg ? decodeURIComponent(arg) : "", q = tkT(TK.fq, 80).toLowerCase(), L = tkLocList();
  const match = D.tools.filter(t => (!loc || tkKey(t.loc) === tkKey(loc)) && (!q || [t.n, t.code, t.model, t.serial, t.mfr].filter(Boolean).join(" ").toLowerCase().includes(q)));
  TK.f.fq = TK.fq || ""; TK.f.floc = loc;
  return `${tkHead("Tool locator", "Find tools by name, label or last recorded storage location.", tkBtn("Add location", "edit:loc:new", "", "plus"))}
    <div class="tk-split"><div>${tkFinder("Find a tool")}
      ${tkPanel(`Matching tools (${match.length})`, D.tools.length ? (match.length ? `<ul class="tk-list">${match.map(t => tkToolRow(t)).join("")}</ul>` : `<p class="tk-muted">No tools match${loc ? ` in ${esc(loc)}` : ""}.</p>`) : tkEmpty("pin", "No tools yet", "Add a tool with its storage location and you can find it here.", tkBtn("Add tool", "edit:tool:new", "", "plus")), loc || q ? tkLink("Show all", "act:locall") : "")}</div>
      <div>${tkPanel("Storage locations", L.length ? `<ul class="tk-list">${L.map(l => `<li class="tk-row"><button type="button" class="tk-rowmain" data-tkgo="locator:${esc(encodeURIComponent(l.n))}"><span class="tk-rowico">${tkI("pin")}</span><span class="tk-grow"><strong>${esc(l.n)}</strong><small>${tkPlural(l.tools.length, "tool")}</small></span></button>${l.id ? `<button type="button" class="tk-iconbtn sm" data-tkgo="edit:loc:${l.id}" aria-label="Rename ${esc(l.n)}">${tkI("edit")}</button>` : ""}</li>`).join("")}</ul>`
        : `<p class="tk-muted">No storage locations yet. Add the places you keep tools: a drawer, a shelf, a truck bin.</p>`)}
      ${tkNote("Location is a recorded value", "Tool Hub keeps the place you recorded. It isn't live tracking or GPS.")}</div></div>`;
};

// 07 Project Kits
TK_P.kits = () => {
  const D = tkD();
  return `${tkHead("Project kits", "Assemble job-specific checklists and see availability before you start.", tkBtn("Create kit", "edit:kit:new", "", "plus"))}
    ${D.kits.length ? `<div class="tk-kits">${D.kits.map(k => { const s = tkKitState(k); return `<button type="button" class="tk-kit" data-tkgo="kit:${k.id}"><span class="tk-kit-h"><b>${esc(k.n)}</b>${tkBadge("Open", "blue")}</span><span class="tk-kit-n">${s.ok}/${s.tools.length}</span>
      <small>${esc(k.where || "No project or place recorded")}</small><small>Available tools</small><span class="tk-bar"><i style="width:${s.p}%"></i></span><span class="tk-kit-f">${s.tools.length && !s.bad ? tkBadge("Ready", "ok") : s.tools.length ? tkBadge("Review missing tools", "warn") : tkBadge("No tools yet", "")}</span></button>`; }).join("")}</div>`
      : `<section class="tk-panel">${tkEmpty("kit", "No kits yet", "A kit is your checklist of the tools a job needs. Tool Hub shows which ones are ready before you start.", tkBtn("Create kit", "edit:kit:new", "", "plus"))}</section>`}
    ${tkNote("Tool readiness is not a safety inspection", "Availability comes from recorded condition and loan status. Check each tool's suitability and condition before use.", "warn")}`;
};
// 08 Kit detail
TK_P.kit = id => {
  const k = tkD().kits.find(x => x.id === id); if (!k) return TK_P.kits(); const s = tkKitState(k), borrowed = s.tools.filter(t => tkOpenLoan(t.id));
  return `${tkHead(esc(k.n), `${esc(k.where || "Project kit")} · ${tkPlural(s.tools.length, "tool")}`, tkBtn("All kits", "kits", "tk-secondary") + tkBtn("Add tool", "act:pop:kitadd|" + id, "", "plus"))}
    ${tkStatRow([["kit", s.tools.length, "Required tools"], ["check", s.ok, "Recorded available"], ["x", s.bad, "Unavailable", s.bad ? "alert" : ""], ["chart", s.p + "%", "Kit readiness"]])}
    <div class="tk-split">${tkPanel("Kit checklist", s.tools.length ? `<ul class="tk-list">${s.tools.map(t => tkRow(tkCatIcon(t.cat), esc(t.n), esc(t.loc || "No location recorded"), tkAvBadge(t), `tool:${t.id}`, `<button type="button" class="tk-iconbtn sm" data-tkact="kitrm:${id}|${t.id}" aria-label="Take ${esc(t.n)} out of this kit">${tkI("x")}</button>`)).join("")}</ul>`
        : `<p class="tk-muted">No tools in this kit yet.</p>${tkBtn("Add tool", "act:pop:kitadd|" + id, "tk-subtle sm", "plus")}`)}
      <div>${tkPanel("Planning notes", `${k.note ? `<p class="tk-notes">${esc(k.note)}</p>` : ""}${tkNote("Review tools before the job", "Check the maker's guidance and the safety equipment the job needs. Don't use a tool marked unavailable.")}
        <ul class="tk-plain"><li><b>Borrowed tools</b>${borrowed.length ? `${borrowed.map(t => `${esc(t.n)} is with ${esc(tkOpenLoan(t.id).who)}`).join("; ")}. Arrange the return before the project.` : "None of these tools are out on loan."}</li><li><b>Storage</b>Check the recorded locations.</li><li><b>Condition</b>Inspect each tool as its maker says.</li></ul>
        <div class="tk-stack">${tkBtn("Edit kit", "edit:kit:" + id, "tk-subtle wide", "edit")}${tkBtn("Ask the helper about this kit", "act:askpick:kit|" + id, "tk-subtle wide", "chat")}</div>`)}</div></div>`;
};

// 10 Maintenance
TK_P.maint = () => {
  const D = tkD(), s = tkStats(), open = tkTasksOpen(), hist = D.tasks.filter(x => x.done).sort((a, b) => a.done < b.done ? 1 : -1).slice(0, 30);
  return `${tkHead("Maintenance & calibration", "Track maker service reviews, inspection dates and calibration records.", tkBtn("New task", "edit:task:new", "", "plus"))}
    ${tkStatRow([["clock", s.due, "Due within 30 days", "warn"], ["info", s.over, "Overdue", s.over ? "alert" : ""], ["check", s.done, "Completed tasks"], ["wrench", s.tracked, "Tools tracked"]])}
    <div class="tk-split">${tkPanel("Upcoming service", open.length ? `<ul class="tk-list">${open.map(x => { const t = tkTool(x.tool), b = tkDueWords(x.due); return tkRow("gear", esc(t ? t.n : "A tool"), `${esc(x.kind)} · ${tkDay(x.due)}${Number(x.every) ? ` · ${esc(tkPick(TK_EVERY, x.every).toLowerCase())}` : ""}`, tkBadge(b[0], b[1] || "blue"), `edit:task:${x.id}`, `<button type="button" class="tk-btn tk-subtle sm" data-tkact="done:${x.id}">Complete</button>`); }).join("")}</ul>`
        : D.tools.length ? `<p class="tk-muted">No service planned.</p>${tkBtn("New task", "edit:task:new", "tk-subtle sm", "plus")}` : tkEmpty("gear", "No tools yet", "Add a tool first, then plan its service dates here.", tkBtn("Add tool", "edit:tool:new", "", "plus")))}
      ${tkPanel("Maintenance history", hist.length ? `<ul class="tk-list">${hist.map(x => { const t = tkTool(x.tool); return tkRow("check", esc(t ? t.n : "A tool"), `${esc(x.kind)} · done ${tkDay(x.done)}`, "", "", `<button type="button" class="tk-link" data-tkact="undone:${x.id}">Undo</button>`); }).join("")}</ul>` : `<p class="tk-muted">No completed service tasks.</p>`)}</div>
    ${tkNote("Service records are not automatic safety certification", "Confirm maintenance and calibration steps with the maker or a qualified service provider. Don't use equipment that is unsafe or out of service.", "warn")}`;
};

// 11 Borrowed & Loaned
TK_P.loans = () => {
  const D = tkD(), out = D.loans.filter(l => l.dir === "out" && !l.back), inn = D.loans.filter(l => l.dir === "in" && !l.back), hist = D.loans.filter(l => l.back).sort((a, b) => a.back < b.back ? 1 : -1).slice(0, 30);
  const who = new Set(out.map(l => tkKey(l.who))).size, avail = D.tools.filter(tkReady).length;
  const loanRow = l => { const t = tkTool(l.tool), late = tkIsD(l.due) && l.due < today(); return tkRow("swap", esc(l.dir === "in" ? tkT(l.what) || "A borrowed tool" : t ? t.n : "A tool"), `${l.dir === "in" ? "From" : ""} ${esc(l.who)}${tkIsD(l.due) ? ` · due ${tkDay(l.due)}` : ""}`.trim(), tkBadge(late ? "Overdue" : l.dir === "in" ? "Borrowed" : "On loan", late ? "alert" : "warn"), `edit:loan:${l.id}`,
    `<span class="tk-rowacts">${l.dir === "out" ? `<button type="button" class="tk-btn tk-subtle sm" data-tkact="pop:remind|${l.id}">Remind</button>` : ""}<button type="button" class="tk-btn sm" data-tkact="pop:ret|${l.id}">${l.dir === "in" ? "Gave back" : "Return"}</button></span>`); };
  return `${tkHead("Borrowed & loaned", "See who has a tool and when it is expected back.", tkBtn("Loan a tool", "edit:loan:new", "", "plus") + tkBtn("I borrowed one", "edit:loan:new:dir=in", "tk-secondary", "swap"))}
    ${tkStatRow([["swap", out.length, "Tools on loan", "warn"], ["check", hist.length, "Returned"], ["wrench", avail, "Available tools"], ["people", who, "Current borrowers"]])}
    <div class="tk-split"><div>${tkPanel("Open loans", out.length ? `<ul class="tk-list">${out.map(loanRow).join("")}</ul>` : `<p class="tk-muted">No tools out on loan.</p>`)}
      ${inn.length ? tkPanel("Borrowed from others", `<ul class="tk-list">${inn.map(loanRow).join("")}</ul>`) : ""}</div>
      ${tkPanel("Return history", hist.length ? `<ul class="tk-list">${hist.map(l => { const t = tkTool(l.tool); return tkRow("check", esc(l.dir === "in" ? tkT(l.what) || "A borrowed tool" : t ? t.n : "A tool"), `${esc(l.who)} · back ${tkDay(l.back)}`, tkBadge(l.dir === "in" ? "Given back" : "Returned", "ok")); }).join("")}</ul>` : `<p class="tk-muted">No returned loans yet.</p>`)}</div>
    ${tkNote("Check-in and check-out", "A loan updates recorded availability and kit readiness. Tool Hub never sends a message on its own: Remind opens a text or an email on your phone for you to send.")}`;
};

// 13 Warranties
TK_P.wars = () => {
  const D = tkD(), docs = D.wars.reduce((n, w) => n + (w.files || []).length, 0), tools = new Set(D.wars.map(w => w.tool).filter(Boolean)).size;
  return `${tkHead("Warranty vault", "Organize warranty dates, receipts and tool documents.", tkBtn("Add warranty", "edit:war:new", "", "plus"))}
    ${tkStatRow([["shield", D.wars.length, "Warranty records"], ["file", docs, "Document references"], ["wrench", tools, "Tools covered by a record"]])}
    <div class="tk-split">${tkPanel("Warranty records", D.wars.length ? `<ul class="tk-list">${D.wars.slice().sort((a, b) => (a.exp || "9") < (b.exp || "9") ? -1 : 1).map(w => { const t = tkTool(w.tool); return tkRow("shield", esc(w.n), `${esc(t ? t.n : "Not linked to a tool")}${w.exp ? ` · ${w.exp < today() ? "ended" : "expires"} ${tkDay(w.exp)}` : ""}`, tkBadge("Review", "blue"), `war:${w.id}`); }).join("")}</ul>`
        : tkEmpty("shield", "No warranties yet", "Keep the end date, where the receipt is, and a photo of the receipt and manual.", tkBtn("Add warranty", "edit:war:new", "", "plus")))}
      <div>${tkNote("Source documents are authoritative", "Confirm warranty terms, coverage and dates with the maker. Tool Hub keeps your dates and papers; it never says what's covered.")}
        ${tkPanel("Document management", `<ul class="tk-plain"><li><b>Receipts</b>Keep the original proof of purchase.</li><li><b>Manuals</b>Match the exact model.</li><li><b>Where it's kept</b>Your copies stay on this device.</li></ul>`)}</div></div>`;
};
TK_P.war = id => {
  const w = tkD().wars.find(x => x.id === id); if (!w) return TK_P.wars(); const t = tkTool(w.tool), n = tkDaysTo(w.exp);
  return `${tkHead(esc(w.n), t ? esc(t.n) : "Not linked to a tool", tkBtn("All warranties", "wars", "tk-secondary") + tkBtn("Edit", "edit:war:" + id, "", "edit"))}
    ${tkStatRow([["cal", tkDay(w.bought) || "—", "Bought"], ["shield", tkDay(w.exp) || "—", "Warranty ends", n !== null && n < 60 ? "warn" : ""], ["file", (w.files || []).length, "Papers saved"]])}
    <div class="tk-split">${tkPanel("Receipts and manuals", `${(w.files || []).length ? `<ul class="tk-list">${w.files.map(x => tkRow(/^image\//.test(x.type) ? "image" : "file", esc(x.n), `${x.kind === "manual" ? "Manual" : "Receipt"} · saved ${tkDay(x.d)}`, "", "", `<span class="tk-rowacts"><button type="button" class="tk-btn tk-subtle sm" data-tkact="fopen:${x.f}">Open</button><button type="button" class="tk-iconbtn sm" data-tkact="frm:${id}|${x.f}" aria-label="Remove ${esc(x.n)}">${tkI("trash")}</button></span>`)).join("")}</ul>` : `<p class="tk-muted">No papers saved yet.</p>`}
        <div class="tk-actions"><label class="tk-btn tk-subtle tk-file">${tkI("upload")}<span>Add receipt</span><input type="file" accept="image/*,application/pdf" data-tkf="warfile" data-tkid="${id}" data-tkkind="receipt"></label><label class="tk-btn tk-subtle tk-file">${tkI("file")}<span>Add manual</span><input type="file" accept="image/*,application/pdf" data-tkf="warfile" data-tkid="${id}" data-tkkind="manual"></label></div>`)}
      <div>${tkPanel("Your notes", `<dl class="tk-dl">${w.where ? `<dt>Original receipt</dt><dd>${esc(w.where)}</dd>` : ""}</dl>${w.note ? `<p class="tk-notes">${esc(w.note)}</p>` : `<p class="tk-muted">No notes.</p>`}`)}
        ${tkNote("Check with the maker", "What a warranty covers, and how to claim it, comes from the maker's own papers. Tool Hub doesn't decide that.", "warn")}</div></div>`;
};

// 14 Wish List
TK_P.wish = () => {
  const D = tkD(), L = D.wish.filter(w => !w.got), got = D.wish.filter(w => w.got), budget = L.reduce((n, w) => n + tkNum(w.target), 0), at = L.filter(w => tkWishState(w)[1] === "ok").length;
  return `${tkHead("Wish list & price watch", "Track target prices against prices you saw yourself.", tkBtn("Add item", "edit:wish:new", "", "plus"))}
    ${tkStatRow([["star", L.length, "Wish list items"], ["tag", tkMoney(budget), "Target budget"], ["check", at, "At or below target"], ["edit", "Manual", "Price source"]])}
    ${tkPanel("Price watch list", L.length ? (tkWide() ? `<div class="tk-tablewrap"><table class="tk-table"><thead><tr><th scope="col">Tool</th><th scope="col">Target</th><th scope="col">Price you saw</th><th scope="col">Where</th><th scope="col">Status</th><th scope="col"><span class="tk-sr">Actions</span></th></tr></thead><tbody>${L.map(w => { const s = tkWishState(w);
        return `<tr><td><button type="button" class="tk-cellbtn" data-tkgo="edit:wish:${w.id}"><strong>${esc(w.n)}</strong></button></td><td>${tkNum(w.target) ? tkMoney(w.target) : "—"}</td><td>${tkNum(w.seen) ? tkMoney(w.seen) : "—"}</td><td>${esc(w.src || "—")}${tkIsD(w.seenAt) ? `<small>${tkDay(w.seenAt)}</small>` : ""}</td><td>${tkBadge(s[0], s[1])}</td><td><button type="button" class="tk-btn tk-subtle sm" data-tkact="got:${w.id}">Got it</button></td></tr>`; }).join("")}</tbody></table></div>`
        : `<ul class="tk-list">${L.map(w => { const s = tkWishState(w); return tkRow("star", esc(w.n), `Target ${tkNum(w.target) ? tkMoney(w.target) : "—"} · saw ${tkNum(w.seen) ? tkMoney(w.seen) : "—"}${w.src ? " · " + esc(w.src) : ""}`, tkBadge(s[0], s[1]), `edit:wish:${w.id}`, `<button type="button" class="tk-btn tk-subtle sm" data-tkact="got:${w.id}">Got it</button>`); }).join("")}</ul>`)
      : tkEmpty("star", "Your wish list is empty", "Add a tool you want, your target price, and a price when you see one.", tkBtn("Add item", "edit:wish:new", "", "plus")))}
    ${got.length ? tkPanel("Got them", `<ul class="tk-list">${got.map(w => tkRow("check", esc(w.n), "Bought", "", "", `<button type="button" class="tk-link" data-tkact="got:${w.id}">Undo</button>`)).join("")}</ul>`) : ""}
    ${tkNote("No live prices", "Prices here are ones you typed. They aren't verified offers, availability or advice to buy. Tool Hub never looks up prices.", "warn")}`;
};

// 15 Reports
TK_P.reports = () => {
  const D = tkD(), s = tkStats(), cc = tkCatCounts(), max = Math.max(1, ...TK_CATS.map(([k]) => cc[k].v)), maxN = Math.max(1, ...TK_CATS.map(([k]) => cc[k].n)), act = D.log.slice().reverse().slice(0, 12);
  const cats = TK_CATS.filter(([k]) => k !== "other" || cc.other.n);
  return `${tkHead("Inventory reports", "Your entered values, tool counts by category and recent activity.", tkBtn("Export CSV", "act:csv", "", "download"))}
    ${tkStatRow([["wrench", s.tools, "Inventory count"], ["tag", tkMoney(s.value), "Entered inventory value"], ["swap", s.loan, "On loan", "warn"], ["gear", s.due, "Service due", "alert"]])}
    <div class="tk-grid2">${tkPanel("Value by category", D.tools.length ? `<ul class="tk-bars">${cats.map(([k, label]) => `<li><span>${label}</span><span class="tk-bar"><i style="width:${Math.round(cc[k].v / max * 100)}%"></i></span><b>${tkMoney(Math.round(cc[k].v))}</b></li>`).join("")}</ul>` : `<p class="tk-muted">Add tools with an entered value to see this.</p>`)}
      ${tkPanel("Inventory counts", D.tools.length ? `<ul class="tk-bars">${cats.map(([k, label]) => `<li><span>${label}</span><span class="tk-bar tk-bar-dark"><i style="width:${Math.round(cc[k].n / maxN * 100)}%"></i></span><b>${tkPlural(cc[k].n, "tool")}</b></li>`).join("")}</ul>` : `<p class="tk-muted">No tools yet.</p>`)}</div>
    ${tkPanel("Recent activity", act.length ? `<ul class="tk-list">${act.map(x => tkRow("clock", esc(x.t), tkDay(x.d) || new Date(x.at).toLocaleDateString())).join("")}</ul>` : `<p class="tk-muted">Nothing yet. Adding, lending and servicing tools shows up here.</p>`)}
    <p class="tk-fine">Entered values are your own numbers. They aren't appraisals or verified replacement prices.</p>`;
};

// 16 Business Mode
TK_P.biz = () => {
  const D = tkD(), out = D.loans.filter(l => l.dir === "out" && !l.back), by = {};
  out.forEach(l => { (by[l.who] = by[l.who] || []).push(tkTool(l.tool)); });
  return `${tkHead("Business workspace", "Organize the workshop by people, storage and job kits.", tkBtn("Add member reference", "edit:crew:new", "", "plus"))}
    ${tkStatRow([["people", D.crew.length, "Member references"], ["pin", tkLocList().length, "Storage locations"], ["kit", D.kits.length, "Project kits"], ["swap", out.length, "Current loans", "warn"]])}
    <div class="tk-split"><div>${tkPanel("Team references", D.crew.length ? `<ul class="tk-list">${D.crew.map(c => tkRow("people", esc(c.n), esc([c.role || "Member", c.area].filter(Boolean).join(" · ")), (by[c.n] || []).length ? tkBadge(`Has ${tkPlural(by[c.n].length, "tool")}`, "warn") : "", `edit:crew:${c.id}`, `<button type="button" class="tk-btn tk-subtle sm" data-tkgo="edit:loan:new:who=${encodeURIComponent(c.n)}">Check out</button>`)).join("")}</ul>`
        : tkEmpty("people", "No member references yet", "Add your crew's names to record who checked out which tool.", tkBtn("Add member reference", "edit:crew:new", "", "plus")))}
      ${tkPanel("Who has what", Object.keys(by).length ? `<ul class="tk-list">${Object.entries(by).map(([w, ts]) => tkRow("swap", esc(w), esc(ts.filter(Boolean).map(t => t.n).join(", ")))).join("")}</ul>` : `<p class="tk-muted">Nothing is checked out right now.</p>`, tkLink("Borrowed & Loaned", "loans"))}</div>
      <div>${tkNote("Tracking only", "Member references are names for your own records. Tool Hub doesn't invite anyone or give anyone access, and it does no payroll, tax or accounting.")}
        ${tkPanel("Workspace controls", `<ul class="tk-plain"><li><b>Locations</b>Assign drawers and vehicle bins in ${tkLink("Tool Locator", "locator")}</li><li><b>Custody</b>Record check-in and check-out in ${tkLink("Borrowed & Loaned", "loans")}</li><li><b>Job kits</b>Build a kit per job in ${tkLink("Project Kits", "kits")}</li><li><b>Audit trail</b>Inventory movements and condition changes in ${tkLink("Reports", "reports")}</li></ul>`)}</div></div>`;
};

// 17 Settings
TK_P.settings = () => {
  const s = tkD().set, ts = typeof textSize === "function" ? textSize() : "";
  const sw = (on, act, t, sub) => `<li><button type="button" class="tk-sw" data-tkact="${act}" role="switch" aria-checked="${!!on}"><span class="tk-grow"><b>${t}</b>${sub ? `<small>${sub}</small>` : ""}</span><i class="tk-toggle${on ? " on" : ""}" aria-hidden="true"></i></button></li>`;
  return `${tkHead("Settings", "Reminders, text size and your own data.")}
    <div class="tk-split"><div>${tkPanel("Notifications", `<ul class="tk-rows">${sw(s.svc, "sw:svc", "Service reminders", "A note from your phone the day before and the day of")}${sw(s.loan, "sw:loan", "Loan return reminders", "On the day a tool is due back")}${sw(s.war, "sw:war", "Warranty expiry", "30 days before and on the day")}${sw(s.wish, "sw:wish", "Wish list alerts", "In Alerts when a price you typed is at your target")}</ul>
      <p class="tk-fine">Reminders come from this phone only and need the app's reminders turned on in All settings. Tool Hub sends nothing to anyone else.</p>`)}
      ${tkPanel("Text size", `<div class="tk-seg">${(typeof TEXT_SIZES !== "undefined" ? TEXT_SIZES : [["", "Regular"], ["big", "Big"], ["max", "Biggest"]]).map(([k, t]) => `<button type="button" data-tkact="size:${k}" aria-pressed="${ts === k}" class="${ts === k ? "on" : ""}">${t}</button>`).join("")}</div>`)}
      ${tkPanel("Easier to see", `<ul class="tk-rows">${sw(s.contrast === "high", "contrast", "Stronger contrast", "Darker words and edges")}${sw(s.motion, "sw:motion", "Calmer screen", "No sliding or fading")}${sw(s.tip !== "off", "tips", "Daily tip on Overview", "One short “Did you know?” a day")}</ul>`)}
      ${tkPanel("Overview picture", `<p class="tk-muted">Use your own workshop photo at the top of Overview. It stays on this device.</p><div class="tk-actions"><label class="tk-btn tk-subtle tk-file">${tkI("camera")}<span>Choose my photo</span><input type="file" accept="image/*" data-tkf="hero"></label>${s.hero ? tkBtn("Use the drawn picture", "act:nohero", "tk-secondary") : ""}</div>`)}</div>
      <div>${tkPanel("Privacy and workspace", `<ul class="tk-plain"><li><b>On this device</b>Your tools, photos, receipts and manuals stay on this device. They aren't in the Google backup and aren't sent to us.</li><li><b>The helper</b>Sees only the one tool or kit you choose to send.</li><li><b>Business Mode</b>Names for your own records. Nobody is invited or given access.</li></ul>`)}
      ${tkPanel("Your copy", `<p class="tk-muted">One file with your records, and your photos and papers when they fit. Anyone who opens it can read it.</p><div class="tk-actions">${tkBtn("Save a copy", "act:export", "", "download")}${tkBtn("Load a copy", "act:importpick", "tk-secondary", "upload")}${tkBtn("Export CSV", "act:csv", "tk-secondary", "file")}</div><input type="file" id="tkImport" accept="application/json,.json" data-tkf="__import" hidden>`)}
      ${tkPanel("Erase everything", `<p class="tk-muted">Removes every tool, kit, loan, warranty, photo and paper in Tool Hub from this device.</p>${tkBtn("Erase everything", "act:pop:erase", "tk-danger", "trash")}`)}
      ${tkPanel("More", `<ul class="tk-rows"><li><button type="button" class="tk-sw" data-tkgo="help"><span class="tk-grow"><b>Help</b><small>Plain answers</small></span>${tkI("chev")}</button></li><li><button type="button" class="tk-sw" data-tkact="yourai"><span class="tk-grow"><b>Your AI</b><small>Turn the helper on or off</small></span>${tkI("chev")}</button></li><li><button type="button" class="tk-sw" data-tkact="allsettings"><span class="tk-grow"><b>All settings</b><small>Name, reminders, updates, apps, report a problem</small></span>${tkI("chev")}</button></li></ul>`)}</div></div>
    ${tkAbout()}`;
};
function tkAbout() {
  const ver = typeof VERSION !== "undefined" ? VERSION : "", tile = (act, i, t) => `<button type="button" class="tk-tile" data-tkact="${act}">${tkI(i)}<span>${t}</span></button>`;
  return `<div class="tk-grid2">${tkPanel("Handy tools", `<div class="tk-tiles3">${tile("tool:cal", "cal", "Calendar")}${tile("tool:notes", "edit", "Notes")}${tile("tool:calc", "calc", "Calculator")}</div>`)}
    ${tkPanel("Tell others", `<div class="tk-actions">${tkBtn("Share Tool Hub", "act:share", "", "share")}</div><div class="tk-appsend" data-appsend="toolhub"></div>`)}</div>
    <section class="tk-panel tk-aboutapp"><p><b>Tool Hub</b>, a Marvel Corp app. Version ${esc(ver)}.</p><div class="tk-actions">${tkBtn("Check for updates", "act:upd", "tk-secondary sm", "download")}${tkBtn("Report a problem", "act:tell:bug", "tk-secondary sm", "chat")}${tkBtn("Send an idea", "act:tell:idea", "tk-secondary sm", "spark")}</div></section>`;
}

// 18 Alerts
TK_P.alerts = () => {
  const L = tkAlerts(), icon = { svc: "gear", loan: "swap", war: "shield", wish: "star" };
  return `${tkHead("Alerts", "Upcoming service, loans, warranty dates and prices at your target.")}
    ${tkPanel("Open reminders", L.length ? `<ul class="tk-list">${L.map(x => tkRow(icon[x.k], esc(x.t), esc(x.sub), tkBadge(x.badge[0], x.badge[1] || "blue"), x.go, x.k === "svc" ? `<button type="button" class="tk-btn tk-subtle sm" data-tkact="done:${x.id}">Complete</button>` : x.k === "loan" ? `<button type="button" class="tk-btn tk-subtle sm" data-tkact="pop:ret|${x.id}">Return</button>` : "")).join("")}</ul>`
      : tkEmpty("bell", "Nothing needs a look", "Service due in the next 30 days, loans due back this week, warranties ending soon and wish list prices at your target show up here."))}
    <p class="tk-fine">Alerts come from your own dates and prices. Turn each kind on or off in ${tkLink("Settings", "settings")}</p>`;
};

// 19 Search results
TK_P.search = q => {
  q = q || TK.q || ""; const R = tkSearch(q), n = Object.values(R).reduce((a, b) => a + b.length, 0);
  const sec = (title, L, row) => L.length ? tkPanel(`${title} (${L.length})`, `<ul class="tk-list">${L.map(row).join("")}</ul>`) : "";
  return `${tkHead("Search results", q ? `Results for “${esc(q)}”` : "Find a tool, a kit, a place or a person.")}
    <div class="tk-search tk-bigsearch" role="search"><label class="tk-sr" for="tk_q2">Search Tool Hub</label>${tkI("search", "tk-sicon")}<input type="search" id="tk_q2" data-tkf="q" data-tkhint="1" data-tkenter="find" value="${esc(q)}" placeholder="Tool name, model, ID, place or person" autocomplete="off" enterkeyhint="search"><ul class="tk-hints" role="list" hidden></ul></div>
    ${!q ? "" : n ? sec("Matching tools", R.tools, t => tkToolRow(t)) + sec("Kits", R.kits, k => tkRow("kit", esc(k.n), esc(k.where || ""), "", `kit:${k.id}`)) + sec("Storage locations", R.locs, l => tkRow("pin", esc(l.n), tkPlural(l.tools.length, "tool"), "", `locator:${encodeURIComponent(l.n)}`))
      + sec("Loans", R.loans, l => tkRow("swap", esc(l.who), esc(l.dir === "in" ? `lent you ${l.what}` : (tkTool(l.tool) || {}).n || ""), tkBadge(l.back ? "Returned" : "Open", l.back ? "ok" : "warn"), "loans")) + sec("Warranties", R.wars, w => tkRow("shield", esc(w.n), w.exp ? `Ends ${tkDay(w.exp)}` : "", "", `war:${w.id}`))
      + sec("Wish list", R.wish, w => tkRow("star", esc(w.n), "", "", "wish")) + sec("Member references", R.crew, c => tkRow("people", esc(c.n), esc(c.role || ""), "", "biz"))
      : tkPanel("Matching records (0)", `<p class="tk-muted">Nothing matches “${esc(q)}”.</p>${tkBtn("Add tool", "edit:tool:new", "tk-subtle sm", "plus")}`)}`;
};

// More (the phone's fifth tab) and Help
TK_P.more = () => `${tkHead("More", "Every part of Tool Hub.")}<div class="tk-tiles">${TK_NAV.filter(x => x[0] !== "home").concat([["alerts", "Alerts", "bell"], ["scan", "Scan label", "scan"], ["help", "Help", "help"]]).map(([k, t, i]) => `<button type="button" class="tk-tile" data-tkgo="${k}">${tkI(i)}<span>${t}</span></button>`).join("")}</div>${tkAbout()}`;
TK_P.help = () => {
  const Q = [["Where are my tools kept?", "On this device only, inside Tool Hub: records, photos, receipts and manuals. They aren't sent to us and aren't in the other Hubs' Google backup. Save a copy now and then (Settings, Your copy)."],
    ["What is the entered value?", "Your own number: what you paid or what the tool is worth to you. Tool Hub never looks up or makes up a price, and it isn't an appraisal."],
    ["Does Tool Hub know where my tools are?", "It knows the place you recorded. It isn't GPS or live tracking, so update the location when you move a tool."],
    ["Will it text the person who borrowed my tool?", "No. Remind opens a text or an email on your phone, already written, and you decide whether to send it."],
    ["Does a ready kit mean the tools are safe to use?", "No. Ready means the tools are recorded in good condition and not on loan. Check each tool the way its maker says before you use it."],
    ["What does my warranty cover?", "Only the maker can say. Tool Hub keeps your dates, the receipt and the manual so they're easy to find. Check with the maker."],
    ["What does the helper see?", "Only the one tool or kit you choose to send with your question, shown to you first. Never your other tools, prices, people, photos or papers."],
    ["What is Business Mode?", "Names of your crew for check-out records, job kits and reports. It doesn't invite anyone, give anyone access, or do payroll, tax or accounting."]];
  return `${tkHead("Help", "Plain answers about Tool Hub.")}<section class="tk-panel">${Q.map(([q, a]) => `<details class="tk-qa"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</section>
    <div class="tk-actions">${tkBtn("Report a problem", "act:tell:bug", "tk-secondary", "chat")}${tkBtn("Send an idea", "act:tell:idea", "tk-secondary", "spark")}</div>`;
};

// ------------------------------------------------------------ popups
const TK_POPS = { del: "Delete?", cond: "Update condition", loc: "Edit location", ret: "Mark returned", remind: "Remind", kitadd: "Add tools to the kit", ask: "Ask the helper", noai: "The helper isn't on yet", erase: "Erase everything?", pic: "Photo reference", gotadd: "Add it to your tools?" };
const tkPopName = k => TK_POPS[k] || "Tool Hub";
function tkPopHtml(pop) {
  const x = `<button type="button" class="tk-x" data-tkact="close" aria-label="Close">${tkI("x")}</button>`, D = tkD(), v = String(pop.v || "");
  if (pop.k === "del") { const [t, id] = v.split(":"), r = tkRecord(t, id), n = r && (r.n || r.what || r.kind || r.who) || "this";
    return `${x}<h2>Delete “${esc(n)}”?</h2><p>This can't be undone${t === "tool" ? ". Its photos, loans and service tasks go too, and it comes out of every kit" : t === "war" ? ", and its saved papers go too" : ""}.</p><div class="tk-actions tk-c">${tkBtn("Delete", `act:delyes:${t}:${id}`, "tk-danger", "trash")}${tkBtn("Keep it", "act:close", "tk-secondary")}</div>`; }
  if (pop.k === "cond") { const t = tkTool(v); if (!t) return x;
    return `${x}<h2>Condition of ${esc(t.n)}</h2><p class="tk-muted">Your own check. It sets whether the tool counts as ready in kits.</p><div class="tk-stack">${TK_COND.map(([k, label]) => `<button type="button" class="tk-btn ${t.cond === k ? "" : "tk-secondary"} wide" data-tkact="cond:${v}|${k}" aria-pressed="${t.cond === k}">${label}</button>`).join("")}</div>`; }
  if (pop.k === "loc") { const t = tkTool(v); if (!t) return x; if (TK.f.newloc === undefined || TK.f.locFor !== v) { TK.f.newloc = t.loc || ""; TK.f.locFor = v; }
    return `${x}<h2>Where is ${esc(t.n)} kept?</h2><label class="tk-field">Storage location<input type="text" data-tkf="newloc" list="tkLocs2" maxlength="100" data-tkenter="setloc:${v}" autocomplete="off"><datalist id="tkLocs2">${tkLocList().map(l => `<option value="${esc(l.n)}">`).join("")}</datalist></label>
      <p class="tk-fine">The place you record. It isn't GPS.</p><div class="tk-actions tk-c">${tkBtn("Save location", "act:setloc:" + v, "", "pin")}${tkBtn("Cancel", "act:close", "tk-secondary")}</div>`; }
  if (pop.k === "ret") { const l = D.loans.find(y => y.id === v); if (!l) return x; const t = tkTool(l.tool); if (TK.f.retFor !== v) { TK.f.retcond = t ? t.cond : ""; TK.f.retFor = v; }
    return `${x}<h2>${l.dir === "in" ? `Gave back ${esc(tkT(l.what) || "the tool")}?` : `${esc(t ? t.n : "Tool")} is back?`}</h2><p>${l.dir === "in" ? `Marks it given back to ${esc(l.who)} today.` : `Marks it returned by ${esc(l.who)} today.`}</p>
      ${t ? `<label class="tk-field">Condition now<select data-tkf="retcond">${TK_COND.map(([k, label]) => `<option value="${k}">${label}</option>`).join("")}</select></label>` : ""}<div class="tk-actions tk-c">${tkBtn(l.dir === "in" ? "Yes, given back" : "Yes, returned", "act:ret:" + v, "", "check")}${tkBtn("Not yet", "act:close", "tk-secondary")}</div>`; }
  if (pop.k === "remind") { const l = D.loans.find(y => y.id === v); if (!l) return x;
    return `${x}<h2>Remind ${esc(l.who)}</h2><p class="tk-muted">This opens a message on your phone. You read it and send it yourself; Tool Hub sends nothing.</p><blockquote class="tk-quote">${esc(tkRemindText(l))}</blockquote>
      <div class="tk-stack">${l.tel ? tkBtn("Open a text", `act:remind:${v}|text`, "wide", "phone") : ""}${l.mail ? tkBtn("Open an email", `act:remind:${v}|mail`, "tk-secondary wide", "mail") : ""}${tkBtn(l.tel || l.mail ? "Share another way" : "Share or copy it", `act:remind:${v}|share`, "tk-secondary wide", "share")}</div>
      ${l.tel || l.mail ? "" : `<p class="tk-fine">Add their phone or email to the loan to open a text or an email straight away.</p>`}`; }
  if (pop.k === "kitadd") { const k = D.kits.find(y => y.id === v); if (!k) return x; const L = D.tools.filter(t => !k.tools.includes(t.id)); if (!Array.isArray(TK.f.kitpick) || TK.f.kitFor !== v) { TK.f.kitpick = []; TK.f.kitFor = v; }
    return `${x}<h2>Add tools to ${esc(k.n)}</h2>${L.length ? `<fieldset class="tk-ticks"><legend class="tk-sr">Tools</legend>${L.map(t => `<label class="tk-check"><input type="checkbox" data-tkf="kitpick" data-tkv="${t.id}"><span>${esc(t.n)} <small>${esc(t.code || "")} · ${esc(tkAvail(t)[1])}</small></span></label>`).join("")}</fieldset><div class="tk-actions tk-c">${tkBtn("Add to kit", "act:kitadd:" + v, "", "plus")}${tkBtn("Cancel", "act:close", "tk-secondary")}</div>`
      : `<p>Every tool is already in this kit.</p>${tkBtn("Add a new tool", "edit:tool:new", "tk-secondary", "plus")}`}`; }
  if (pop.k === "ask") { const it = TK.send; if (!it) return x;
    return `${x}<h2>Ask about ${esc(it.label.replace(/^\w+: /, ""))}</h2><p class="tk-muted">Only this goes with your question. Your other tools, prices, people, photos and papers stay on this device.</p><blockquote class="tk-quote">${esc(it.text)}</blockquote>
      ${TK.ans ? `<div class="tk-answer" role="status"><p class="tk-q"><b>You asked:</b> ${esc(TK.ans.q)}</p>${TK.busy === "ask" ? `<p class="tk-muted">Thinking…</p>` : `<p class="tk-a">${esc(TK.ans.a).replace(/\n/g, "<br>")}</p>`}</div>` : ""}
      <label class="tk-field">Your question<textarea data-tkf="ask" id="tk_ask" rows="2" maxlength="500" placeholder="For example: how should I store it over winter?"></textarea></label>
      <div class="tk-actions tk-c">${tkBtn(TK.busy === "ask" ? "Asking…" : "Ask", "act:ask", "", "chat")}${tkBtn("Done", "act:unpick", "tk-secondary")}</div><p class="tk-fine">General help, not a safety check. Follow the maker's manual.</p>`; }
  if (pop.k === "noai") return `${x}<h2>The helper isn't on yet</h2><p>Turn it on in Your AI. Only your question and the one tool or kit you picked are sent.</p><div class="tk-actions tk-c">${tkBtn("Open Your AI", "act:ai", "", "spark")}${tkBtn("Not now", "act:close", "tk-secondary")}</div>`;
  if (pop.k === "erase") return `${x}<h2>Erase everything in Tool Hub?</h2><p>Every tool, kit, loan, warranty, photo and paper on this device goes. It can't be undone. Save a copy first if you might want it back.</p><div class="tk-actions tk-c">${tkBtn("Save a copy first", "act:export", "", "download")}${tkBtn("Erase now", "act:erase", "tk-danger", "trash")}${tkBtn("Keep everything", "act:close", "tk-secondary")}</div>`;
  if (pop.k === "pic") { const [tid, f] = v.split("|"), t = tkTool(tid); if (!t) return x;
    return `${x}<h2>${esc(t.n)}</h2><img class="tk-big" data-tksrc="${esc(f)}" alt="Your photo of ${esc(t.n)}"><div class="tk-actions tk-c">${tkBtn("Remove photo", `act:rmpic:${tid}|${f}`, "tk-danger", "trash")}${tkBtn("Close", "act:close", "tk-secondary")}</div>`; }
  if (pop.k === "gotadd") { const w = D.wish.find(y => y.id === v); if (!w) return x;
    return `${x}<h2>Got ${esc(w.n)}?</h2><p>Add it to My Tools now, with the price you typed as its entered value.</p><div class="tk-actions tk-c">${tkBtn("Add to my tools", "act:gotadd:" + v, "", "plus")}${tkBtn("Not now", "act:close", "tk-secondary")}</div>`; }
  return `${x}<p>…</p>`;
}
// The category cards on Overview open My Tools on that category
Object.assign(TK_ACT, { cat: v => { TK.cat = v || "all"; TK.pg = 1; if (TK.page === "home") tkGo("tools"); else tkRender(true); } });
// v2.35 the free month: its line sits at the top of the home page (npTrialHtml, ui.js; empty once paid, in the Play build or when prices are off)
if (typeof TK_P !== "undefined" && TK_P.home) { const npHome = TK_P.home; TK_P.home = (...a) => (typeof npTrialHtml === "function" ? npTrialHtml() : "") + npHome(...a); }
