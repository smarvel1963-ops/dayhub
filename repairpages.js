/* SAVE AS: repairpages.js · LOCATION: C:/MarvelApps/dayhub/repairpages.js
 * REPAIR HUB - every page and popup, drawn the way Scott's design package shows them ("Design 1": a charcoal sidebar on a computer, a white
 * top bar with search, orange buttons, stat tiles, cards and tables that turn into cards on a phone; pages 21-22 are the phone layout with
 * the bottom bar Home / Diagnose / Repairs / Equipment / More). Every figure comes from the person's own entries (repair.js). The design's
 * "Workshop Pro" and "demo" words are never shown: the app is Repair Hub. Loaded after repair.js. */
"use strict";

// ------------------------------------------------------------ icons: thin line drawings, color from the text around them
const RP_ICON = {
  home: '<path d="M3 10.5 12 3l9 7.5M5 9.5V20h5v-6h4v6h5V9.5"/>',
  pulse: '<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>',
  wrench: '<path d="M14.5 5.5a4.5 4.5 0 0 0-5.9 5.6L3.8 16a2 2 0 0 0 2.9 2.9l4.9-4.9a4.5 4.5 0 0 0 5.6-5.9l-2.7 2.7-2.4-.6-.6-2.4z"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2"/><circle cx="4.5" cy="12" r="1.2"/><circle cx="4.5" cy="18" r="1.2"/>',
  box: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  scale: '<path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7a3.5 3.5 0 0 0 6 0zM19 7l-3 7a3.5 3.5 0 0 0 6 0z"/>',
  user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20.5c0-4 3.4-7 7.5-7s7.5 3 7.5 7"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  dollar: '<path d="M12 3v18M16.5 7.5c0-1.7-2-3-4.5-3s-4.5 1.3-4.5 3S9.5 10.4 12 11s4.5 1.6 4.5 3.5-2 3.5-4.5 3.5-4.5-1.4-4.5-3"/>',
  sparkle: '<path d="M12 3.5 13.8 9l5.7 1.8-5.7 1.8L12 18l-1.8-5.4L4.5 10.8 10.2 9zM19 3v3M17.5 4.5h3"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>', bell: '<path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', more: '<circle cx="5.5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18.5" cy="12" r="1.6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', chev: '<path d="m9 5 7 7-7 7"/>', back: '<path d="m15 5-7 7 7 7"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  checkc: '<circle cx="12" cy="12" r="8.5"/><path d="m8 12.3 2.7 2.7 5.3-5.5"/>', circle: '<circle cx="12" cy="12" r="8.5"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>', camera: '<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4"/>', download: '<path d="M12 4v12M7 11l5 5 5-5M4 16v4h16v-4"/>', link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  phone: '<path d="M5 4h3.5l1.5 4-2 1.5a11 11 0 0 0 6.5 6.5L16 14l4 1.5V19a1.5 1.5 0 0 1-1.6 1.5A16 16 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4z"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>', globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5z"/>',
  shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6z"/><path d="m8.8 12.2 2.2 2.2 4.3-4.4"/>',
  alert: '<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17.2v.3"/>', stop: '<path d="M8.2 3h7.6L21 8.2v7.6L15.8 21H8.2L3 15.8V8.2z"/><path d="M12 7.5v5.5M12 16v.3"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.3"/>', help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .9-1 1.6v.4M12 16.8v.3"/>',
  share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6"/>', tool: '<path d="m14 6 4-4 4 4-4 4zM16 8l-9.5 9.5a2 2 0 0 1-3-3L13 5"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>', chat: '<path d="M4 5h16v11H9l-5 4z"/>', car: '<path d="M4 16v-4l2-5h12l2 5v4M4 16h16M4 16v2h3v-2M17 16v2h3v-2"/><circle cx="7.5" cy="13" r="1"/><circle cx="16.5" cy="13" r="1"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>', star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
};
const rpI = (k, cls = "") => `<svg class="rp-i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${RP_ICON[k] || RP_ICON.info}</svg>`;
const rpLogo = () => `<span class="rp-logo" aria-hidden="true">${rpI("wrench")}</span>`;

// ------------------------------------------------------------ small pieces every page uses
const rpBadge = (t, k = "") => `<span class="rp-badge ${k}">${esc(t)}</span>`;
const rpBtn = (label, go, cls = "", icon = "") => `<button type="button" class="rp-btn ${cls}" ${go.startsWith("act:") ? `data-rpact="${esc(go.slice(4))}"` : `data-rpgo="${esc(go)}"`}>${icon ? rpI(icon) : ""}<span>${label}</span></button>`;
const rpLink = (label, go) => `<button type="button" class="rp-link" ${go.startsWith("act:") ? `data-rpact="${esc(go.slice(4))}"` : `data-rpgo="${esc(go)}"`}>${esc(label)} ${rpI("chev")}</button>`;
const rpOut = (label, url, cls = "rp-btn rp-sec sm", icon = "link") => url ? `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${rpI(icon)}<span>${esc(label)}</span></a>` : "";
const rpEmpty = (icon, title, text, label, go) => `<div class="rp-empty">${rpI(icon, "big")}<h3>${title}</h3><p>${text}</p>${label ? rpBtn(label, go, "", "plus") : ""}</div>`;
const rpCallout = (title, text, k = "") => `<div class="rp-callout ${k}" ${k === "stop" ? 'role="note"' : ""}>${rpI(k === "stop" ? "stop" : k === "warn" ? "alert" : "info")}<div><strong>${title}</strong><span>${text}</span></div></div>`;
const rpPanel = (title, body, act = "", cls = "") => `<section class="rp-panel ${cls}"><div class="rp-sh"><h2>${title}</h2>${act}</div>${body}</section>`;
const rpStat = (icon, value, label, k = "") => `<div class="rp-stat ${k}"><span class="rp-sym">${rpI(icon)}</span><strong>${value}</strong><small>${label}</small></div>`;
const rpHead = (eye, title, sub = "", acts = "") => `<div class="rp-header"><div><div class="rp-eyebrow">${eye}</div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ""}</div>${acts ? `<div class="rp-actions">${acts}</div>` : ""}</div>`;
const rpBar = p => `<span class="rp-progress" role="img" aria-label="${p}% done"><span style="width:${Math.max(0, Math.min(100, p))}%"></span></span>`;
const RP_STK = { diag: "blue", parts: "warn", pro: "alert", doing: "blue", done: "" };
const rpStBadge = st => rpBadge(rpPick(RP_ST, st), RP_STK[st] || "");
const rpRiskBadge = r => rpBadge(rpPick(RP_RISK, r), r === "stop" ? "alert" : r === "tech" ? "warn" : "blue");
const RP_CONDK = { good: "", fair: "blue", review: "warn", out: "alert" };
const rpCondBadge = c => c ? rpBadge(rpPick(RP_COND, c), RP_CONDK[c] || "") : "";
const rpMetric = (k, v) => `<div class="rp-metric"><span>${k}</span><strong>${v}</strong></div>`;
const rpRow = (icon, title, sub, right = "", go = "") => { const inner = `<span class="rp-rowico">${rpI(icon)}</span><span class="rp-grow"><strong>${title}</strong>${sub ? `<small>${sub}</small>` : ""}</span>${right ? `<span class="rp-right">${right}</span>` : ""}`;
  return go ? `<li class="rp-line"><button type="button" ${go.startsWith("act:") ? `data-rpact="${esc(go.slice(4))}"` : `data-rpgo="${esc(go)}"`}>${inner}</button></li>` : `<li class="rp-line"><div>${inner}</div></li>`; };
const rpRows = L => `<ul class="rp-lines">${L.join("")}</ul>`;
const rpChips = (on, L, act = "ftab") => `<div class="rp-filters" role="tablist">${L.map(([k, t]) => `<button type="button" role="tab" class="rp-chip${on === k ? " on" : ""}" aria-selected="${on === k}" data-rpact="${act}:${esc(k)}">${esc(t)}</button>`).join("")}</div>`;
const rpCell = (label, html) => `<td data-label="${esc(label)}">${html}</td>`;
const rpMoneyOr = (n, none = "Not set") => rpNum(n) ? esc(rpMoney(n)) : `<span class="rp-muted">${none}</span>`;
const rpThumbImg = (p, cls = "") => p.th ? `<img class="${cls}" src="${esc(p.th)}" alt="">` : `<img class="${cls}" data-rpsrc="${esc(p.file)}" alt="">`;
const rpSafeLine = () => rpCallout("Safety first", "Unplug it, or turn off its breaker, before you look inside. If it uses water, turn the water off too. Gas, wiring, water heaters, garage-door springs, brakes, airbags and anything with refrigerant: call a licensed pro.", "warn");
const rpStopBox = hits => hits.map(h => rpCallout(`Call a licensed pro: ${esc(h.t)}`, esc(h.why), "stop")).join("");
const rpCarNote = () => `<div class="rp-callout">${rpI("car")}<div><strong>Car care lives in Auto Hub</strong><span>Repair Hub keeps cars light. For maintenance, service records and car questions, use Auto Hub. ${typeof AUTOHUB_URL !== "undefined" ? `<a href="${esc(AUTOHUB_URL)}" target="_blank" rel="noopener">Open Auto Hub</a>` : ""}</span></div></div>`;
const rpTile = (it, cls = "") => it && it.th ? `<span class="rp-tile ${cls}"><img src="${esc(it.th)}" alt=""></span>` : `<span class="rp-tile ${cls}" aria-hidden="true">${esc((rpT(it && it.n, 40)[0] || "?").toUpperCase())}</span>`;
const rpManualSearch = it => it && (it.make || it.model) ? `https://www.google.com/search?q=${encodeURIComponent(`${[it.make, it.model].filter(Boolean).join(" ")} owner's manual`)}` : "";

// ------------------------------------------------------------ the frame: sidebar (computer), top bar, bottom bar (phone)
const RP_NAV = [["Workspace", [["home", "Overview", "home"], ["diagnose", "Diagnose", "pulse"], ["repairs", "My repairs", "wrench"], ["items", "Equipment", "box"]]],
  ["Resources", [["parts", "Parts & tools", "tool"], ["docs", "Manuals & warranties", "book"], ["maint", "Maintenance", "cal"], ["compare", "Repair or replace", "scale"], ["pros", "Service pros", "user"]]],
  ["Records", [["history", "Repair history", "clock"], ["costs", "Expenses", "dollar"], ["assistant", "AI assistant", "sparkle"]]]];
const RP_HOME_OF = { repair: "repairs", plan: "repairs", item: "items", alerts: "home", search: "home", more: "more", help: "settings", settings: "settings" };
const RP_EDIT_OF = { job: "repairs", item: "items", part: "parts", tool: "parts", doc: "docs", task: "maint", svc: "maint", pro: "pros", cost: "costs", me: "settings" };
const rpNavOn = p => p === "edit" ? RP_EDIT_OF[RP.arg.split(":")[0]] || "home" : RP_HOME_OF[p] || p;
function rpNavList(on) {
  const S2 = rpStats(), n = { repairs: S2.open, maint: S2.next14 };
  return RP_NAV.map(([g, L]) => `<div class="rp-navlabel">${g}</div>${L.map(([k, t, i]) => `<button type="button" data-rpgo="${k}" class="${on === k ? "on" : ""}"${on === k ? ' aria-current="page"' : ""}>${rpI(i)}<span>${t}</span>${n[k] ? `<em class="rp-count">${n[k]}</em>` : ""}</button>`).join("")}`).join("")
    + `<div class="rp-navlabel">Account</div><button type="button" data-rpgo="settings" class="${on === "settings" ? "on" : ""}"${on === "settings" ? ' aria-current="page"' : ""}>${rpI("gear")}<span>Settings</span></button>`;
}
function rpSide(on) {
  const D = rpD(), name = D.me.n || S.name || "";
  return `<aside class="rp-side" aria-label="Repair Hub menu"><div class="rp-brand">${rpLogo()}<span><strong>Repair Hub</strong><small>FIX IT · TRACK IT · OWN IT</small></span></div>
    <nav class="rp-nav">${rpNavList(on)}</nav>
    <button type="button" class="rp-sidefoot" data-rpgo="settings"><span class="rp-avatar" aria-hidden="true">${esc((name[0] || "R").toUpperCase())}</span><span><strong>${esc(name || "Your Repair Hub")}</strong><small>Everything stays on this phone</small></span></button></aside>`;
}
const RP_TITLES = { home: "Overview", diagnose: "Diagnose", repairs: "My repairs", repair: "Repair record", plan: "Repair plan", items: "Equipment", item: "Equipment record", parts: "Parts & tools", docs: "Manuals & warranties", maint: "Maintenance",
  compare: "Repair or replace", pros: "Service pros", history: "Repair history", costs: "Expenses", alerts: "Alerts", search: "Search", assistant: "AI assistant", settings: "Settings", more: "More", help: "Help", edit: "Edit" };
function rpTopbar(p) {
  const n = rpAlerts().length, back = p !== "home" ? `<button type="button" class="rp-iconbtn rp-backbtn" data-rpgo="back" aria-label="Back">${rpI("back")}</button>` : "";
  return `<header class="rp-topbar"><div class="rp-topl"><button type="button" class="rp-iconbtn rp-menubtn" data-rpact="menu" aria-label="Open the menu">${rpI("menu")}</button>${back}<strong>${esc(RP_TITLES[p] || "Repair Hub")}</strong></div>
    <div class="rp-tools"><div class="rp-search rp-topsearch"><label class="rp-sr" for="rp_tq">Search Repair Hub</label>${rpI("search")}<input type="search" id="rp_tq" data-rphint="1" placeholder="Search repairs, equipment, manuals…" autocomplete="off"><ul class="rp-hints" role="list"></ul></div>
    <button type="button" class="rp-iconbtn rp-searchbtn" data-rpgo="search" aria-label="Search Repair Hub">${rpI("search")}</button>
    <button type="button" class="rp-iconbtn" data-rpgo="alerts" aria-label="Alerts${n ? `: ${n}` : ""}">${rpI("bell")}${n ? `<i class="rp-dot"></i>` : ""}</button>
    <button type="button" class="rp-iconbtn rp-me" data-rpgo="settings" aria-label="Settings"><span class="rp-avatar sm" aria-hidden="true">${esc(((rpD().me.n || S.name || "R")[0] || "R").toUpperCase())}</span></button></div></header>`;
}
function rpTabs(on) {
  const t = /^(home|diagnose|repairs|items)$/.test(on) ? on : "more";
  return `<nav class="rp-tabs" aria-label="Repair Hub">${[["home", "Home", "home"], ["diagnose", "Diagnose", "pulse"], ["repairs", "Repairs", "wrench"], ["items", "Equipment", "box"], ["more", "More", "more"]].map(([k, l, i]) =>
    `<button type="button" data-rpgo="${k}" class="${t === k ? "on" : ""}"${t === k ? ' aria-current="page"' : ""}>${rpI(i)}<span>${l}</span></button>`).join("")}</nav>`;
}
function rpFrame(p, body) {
  const pop = RP.pop ? ' inert aria-hidden="true"' : "";
  if (p === "welcome" || !rpD().set.hi) return `<div class="rp-solo"${pop}><main class="rp-main rp-c rp-p-${p}">${body}</main></div>`;
  const on = rpNavOn(p);
  return `<div class="rp-shell"${pop}>${rpSide(on)}<div class="rp-mainwrap">${rpTopbar(p)}<main class="rp-main"><div class="rp-c rp-p-${p}">${body}</div></main></div></div>${pop ? "" : rpTabs(on)}`;
}

// ------------------------------------------------------------ the pages
const RP_P = {};
const rpHero = (h, p, acts) => `<section class="rp-hero" style="background-image:linear-gradient(90deg,#222429f5 0%,#222429c8 48%,#22242933 78%,transparent),url('workshop.jpg')"><div class="rp-herotext"><div class="rp-eyebrow">Repair Hub</div><h1>${h}</h1><p>${p}</p><div class="rp-actions">${acts}</div></div></section>`;
RP_P.welcome = () => `${rpHero("Fix it. Track it. Own it.", "Diagnose problems, organize repairs, track parts and manuals, and keep every repair record in one place.", "")}
  <section class="rp-panel rp-welcome"><h2>Welcome to Repair Hub</h2>
  <ul class="rp-promise"><li>${rpI("lock")}<span><b>It stays on this phone.</b> Your equipment, repairs, photos, manuals and receipts are kept here, not on our computers.</span></li>
    <li>${rpI("shield")}<span><b>Safety first.</b> Gas, wiring, water heaters, garage-door springs, brakes, airbags and refrigerant are for a licensed pro. Repair Hub always says so.</span></li>
    <li>${rpI("dollar")}<span><b>Your own numbers.</b> Costs and savings come only from what you type, and savings are always your own estimate.</span></li></ul>
  <label class="rp-field">Your name (you can skip this)<input type="text" id="rp_myname" data-rpf="myname" autocomplete="name" maxlength="80" placeholder="Your name" data-rpenter="start"></label>
  <div class="rp-actions">${rpBtn("Get started", "act:start", "rp-wide", "wrench")}</div><p class="rp-fine rp-c">${rpLink("How Repair Hub works", "help")}</p></section>`;

RP_P.home = () => {
  const S2 = rpStats(), open = rpOpen().sort((a, b) => (b.opened || "") < (a.opened || "") ? -1 : 1), tasks = rpTasks().slice(0, 4);
  const jobs = open.length ? rpRows(open.slice(0, 5).map(j => rpRow("wrench", esc(j.t), `${esc(rpEqName(j))}${rpBar(j.prog)}`, `${rpStBadge(j.st)}<span class="rp-open">Open ${rpI("chev")}</span>`, `repair:${j.id}`)))
    : rpEmpty("wrench", "No repairs yet", "When something breaks, start a repair record here. Track its parts, photos, costs and progress.", "Start your first repair", "edit:job:new");
  const upc = tasks.length ? rpRows(tasks.map(t => { const d = rpDue(t), it = rpItem(t.item); return rpRow("cal", esc(t.t), esc([it ? it.n : "", rpPick(RP_EVERY, t.every)].filter(Boolean).join(" · ")), `<button type="button" class="rp-chipbtn${d.n < 0 ? " late" : ""}" data-rpact="done:${t.id}">${esc(d.w)} · Mark done</button>`); }))
    : rpEmpty("cal", "No maintenance reminders yet", "Add the upkeep the maker recommends, like cleaning a dryer vent or changing a filter.", "Add your first reminder", "edit:task:new");
  return `${rpHero("Fix it. Track it. Own it.", "Diagnose problems, organize repairs, track parts and manuals, and keep every repair record in one place.", `${rpBtn("Start a repair", "edit:job:new", "", "plus")}${rpBtn("Diagnose a problem", "diagnose", "rp-sec", "pulse")}`)}
    <div class="rp-stats">${rpStat("wrench", S2.open, "Open repairs")}${rpStat("box", S2.parts, "Awaiting parts", S2.parts ? "warn" : "")}${rpStat("list", S2.items, "Equipment items")}
      ${rpStat("dollar", S2.save.n ? esc(rpMoney(S2.save.sum)) : "—", S2.save.n ? "Savings: your estimate" : "Savings: add a replace price and your costs")}</div>
    <div class="rp-split"><div>${rpPanel("Active jobs", jobs, open.length ? rpLink("All repairs", "repairs") : "")}</div>
      <div class="rp-stack"><section class="rp-assist"><div class="rp-sh"><h2>AI repair assistant</h2>${rpI("sparkle")}</div><p>Describe a problem and Repair Hub checks it for safety items first. Then send one repair to the AI helper for general help, never a guarantee.</p>
        <div class="rp-actions">${rpBtn("Diagnose a problem", "diagnose", "", "pulse")}${rpBtn("Ask the helper", "assistant", "rp-sec", "chat")}</div></section>
        ${rpPanel("Upcoming maintenance", upc, tasks.length ? rpLink("Calendar", "maint") : "")}</div></div>`;
};

RP_P.diagnose = () => {
  const D = rpD(), f = RP.f, g = RP.dg, it = rpItem(f.dg_item), hitNow = rpSafety(`${f.dg_sym || ""} ${it ? it.n : ""}`, f.dg_haz);
  const pic = RP.pend.dg_pic ? `<img class="rp-prev" src="${esc(rpPendUrl(RP.pend.dg_pic))}" alt="Your photo">` : "";
  const form = `<form class="rp-panel rp-form" onsubmit="return false"><div class="rp-sh"><h2>Symptom record</h2></div><div class="rp-fieldgrid">
    <label class="rp-field">Equipment<select id="rp_dg_item" data-rpf="dg_item"><option value="">Something not on my list</option>${D.items.map(i => `<option value="${esc(i.id)}">${esc(i.n)}</option>`).join("")}</select></label>
    ${!f.dg_item ? `<label class="rp-field">What is it?<input type="text" id="rp_dg_what" data-rpf="dg_what" maxlength="80" placeholder="For example, Dishwasher"></label>` : ""}
    <label class="rp-field">Model number or error code<input type="text" id="rp_dg_model" data-rpf="dg_model" maxlength="60" placeholder="Or leave empty if you don't know"></label>
    <label class="rp-field">Safety flags<select id="rp_dg_haz" data-rpf="dg_haz">${RP_HAZ.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join("")}</select></label>
    <label class="rp-field rp-full">Symptoms, sounds, error codes, recent changes<textarea id="rp_dg_sym" data-rpf="dg_sym" rows="5" maxlength="4000" placeholder="For example: it stops mid-cycle and shows a code, and it started after we moved it."></textarea></label>
    <div class="rp-field rp-full"><span>Photo (you can skip this; it stays on this phone and nothing looks at it automatically)</span>${pic}<div class="rp-actions"><label class="rp-btn rp-sec sm rp-file">${rpI("camera")}<span>${RP.pend.dg_pic ? "Choose another" : "Add a photo"}</span><input type="file" accept="image/*" capture="environment" data-rpf="dg_pic"></label>${RP.pend.dg_pic ? rpBtn("Remove", "act:unfile:dg_pic", "rp-sec sm", "x") : ""}</div></div></div>
    <p id="rpLiveStop" class="rp-livestop" role="status"${hitNow.length ? "" : " hidden"}>${hitNow.length ? `<b>Safety first:</b> this sounds like ${esc(hitNow.map(h => h.t.toLowerCase()).join(", "))}. Repair Hub will point you to a licensed pro.` : ""}</p>
    <div class="rp-formacts">${rpBtn("Review symptom record", "act:review", "", "check")}</div></form>`;
  let assess;
  if (!g) assess = `${rpCallout("Start with the symptoms", "Describe the problem, add the model number if you have it, and say if you noticed any danger. Repair Hub checks your words for safety items here on your phone. It can't see inside the machine, so it never guesses a cause.")}
    ${rpRows([rpRow("shield", "Safety gate", "Stops for gas, wiring, water heaters, garage-door springs, brakes, airbags and refrigerant"), rpRow("book", "Model-specific sources", "The maker's own manual for your exact model"), rpRow("wrench", "Repair plan", "A record with a checklist, parts, photos and costs")])}`;
  else {
    const stop = g.hit.length > 0, gi = rpItem(g.item), find = rpManualSearch(gi || (g.model ? { make: g.what, model: g.model } : null)), docs = g.item ? D.docs.filter(d => d.item === g.item) : [];
    assess = `<div class="rp-assess-top">${stop ? rpBadge("Stop: call a licensed pro", "alert") : rpBadge("Safety: nothing found in your words", "")}<small>Checked ${esc(rpShort(today()))} on this phone</small></div>
      ${stop ? rpStopBox(g.hit) : rpCallout("No safety item found in your words", "That doesn't make it safe: a few words or a photo can't prove that. Before you look: unplug it or turn off its breaker, and turn off the water if it uses water. Stop if anything smells, sparks, smokes or leaks.", "warn")}${stop ? "" : `<div class="rp-actions">${rpBtn("Before you start: safety checklist", "act:pop:safe", "rp-sub sm", "shield")}</div>`}
      ${g.car ? rpCarNote() : ""}
      ${rpPanel("Model-specific sources", g.model || (gi && gi.model) ? `<p>Use the maker's own manual for <b>${esc([gi ? gi.make : "", (gi && gi.model) || g.model].filter(Boolean).join(" ") || g.what)}</b>. Repair Hub never copies manuals.</p><div class="rp-actions">${docs.map(d => d.url ? rpOut(d.t, d.url) : d.file ? rpBtn(esc(d.t), `act:fopen:${d.file}`, "rp-sec sm", "file") : "").join("")}${rpOut("Find the maker's manual", find, "rp-btn rp-sec sm", "search")}</div>`
        : `<p>Find the model number on its label first: usually inside the door, on the back, or under the lid. Then look for the maker's own manual.</p>`, "", "rp-inner")}
      ${rpPanel("Repair plan", `<p>${stop ? "Open a record to keep the pro's visit, quote, photos and costs together." : "Open a repair record with a planning checklist, parts, photos and costs. Repair Hub doesn't give repair instructions: follow the maker's manual."}</p>
        <div class="rp-actions">${rpBtn(stop ? "Open a record for the pro visit" : "Start repair", "act:startdiag", "", "wrench")}${stop ? rpBtn("My service pros", "pros", "rp-sec", "user") : ""}${rpBtn("Change my answers", "act:rediag", "rp-sub", "edit")}</div>`, "", "rp-inner")}`;
  }
  return `${rpHead("Symptom check", "Diagnose a problem", "Describe what's wrong. Repair Hub checks for safety items first, then helps you plan. It can't see inside the machine, so it never guesses a cause.")}
    <div class="rp-split"><div>${form}</div><section class="rp-panel rp-assess"><div class="rp-sh"><h2>Assessment</h2></div>${assess}</section></div>`;
};

const RP_FILT = [["all", "All"], ["diag", "Diagnosing"], ["parts", "Awaiting parts"], ["pro", "Professional review"], ["doing", "In progress"], ["done", "Completed"]];
RP_P.repairs = () => {
  const D = rpD(), S2 = rpStats(), on = RP_FILT.some(x => x[0] === RP.tab) ? RP.tab : "all", L = D.jobs.filter(j => on === "all" || j.st === on).sort((a, b) => (a.st === "done") - (b.st === "done") || ((b.opened || "") < (a.opened || "") ? -1 : 1));
  const table = !D.jobs.length ? rpEmpty("wrench", "No repairs yet", "Start a repair record for anything that needs fixing. Add photos, parts and costs as you go.", "Start your first repair", "edit:job:new")
    : !L.length ? `<p class="rp-none">No repairs here.</p>`
    : `<div class="rp-tablewrap"><table class="rp-table"><thead><tr><th>Repair</th><th>Equipment</th><th>Progress</th><th>Estimate</th><th>Status</th></tr></thead><tbody>${L.map(j => `<tr>
      ${rpCell("Repair", `<button type="button" class="rp-cellbtn" data-rpgo="repair:${j.id}"><strong>${esc(j.t)}</strong><small>Opened ${esc(rpDay(j.opened))}</small></button>`)}${rpCell("Equipment", esc(rpEqName(j)))}
      ${rpCell("Progress", `${rpBar(j.prog)}<small>${j.prog}%</small>`)}${rpCell("Estimate", rpMoneyOr(j.est))}${rpCell("Status", `${rpStBadge(j.st)}${j.risk === "stop" ? rpBadge("Call a licensed pro", "alert") : ""}<button type="button" class="rp-link" data-rpgo="repair:${j.id}">Open ${rpI("chev")}</button>`)}</tr>`).join("")}</tbody></table></div>`;
  return `${rpHead("Repairs", "My repairs", "Every repair in one place: status, progress, estimates and safety.", rpBtn("Start repair", "edit:job:new", "", "plus"))}
    <div class="rp-stats">${rpStat("wrench", S2.open, "Open")}${rpStat("box", S2.parts, "Awaiting parts", S2.parts ? "warn" : "")}${rpStat("checkc", S2.done, "Completed")}${rpStat("dollar", esc(rpMoney(S2.openEst)), "Open repairs: your estimates")}</div>
    ${D.jobs.length ? rpChips(on, RP_FILT) : ""}${rpPanel("Repair register", table)}`;
};

RP_P.repair = id => {
  const D = rpD(), j = rpJob(id); if (!j) return `${rpHead("Repair", "Not found")}${rpEmpty("info", "That repair isn't here any more", "It may have been deleted.", "My repairs", "repairs")}`;
  const it = rpItem(j.item), parts = D.parts.filter(p => p.job === j.id), costs = D.costs.filter(c => c.job === j.id), spent = rpSpent(j.id), sav = rpSaving(j), hit = rpSafety(`${j.t} ${j.sym} ${j.eq || ""}`);
  const photos = `<div class="rp-photos">${j.photos.map(p => `<button type="button" class="rp-photo" data-rpact="pop:photo|${j.id}|${p.id}" aria-label="See photo from ${esc(rpDay(p.d))}">${rpThumbImg(p)}</button>`).join("")}
    <label class="rp-photo rp-addphoto">${rpI("camera")}<span>Add photo</span><input type="file" accept="image/*" capture="environment" data-rpf="__photo:${j.id}"></label></div>`;
  const partRows = parts.length ? rpRows(parts.map(p => rpRow("tool", esc(p.n), esc([p.num, rpPick(RP_PST, p.st)].filter(Boolean).join(" · ")), `${p.ok ? rpBadge("Checked fits", "") : rpBadge("Not checked", "warn")}`, `edit:part:${p.id}`))) : `<p class="rp-none">No parts yet.</p>`;
  const costRows = costs.length ? rpRows(costs.map(c => rpRow("dollar", esc(c.t), esc(`${rpPick(RP_XKIND, c.kind)} · ${rpDay(c.d)}`), `<strong>${esc(rpMoney(c.amt))}</strong>`, `edit:cost:${c.id}`))) : `<p class="rp-none">No expenses yet.</p>`;
  const tl = j.log.length ? `<ol class="rp-timeline">${j.log.slice().reverse().map(x => `<li><strong>${esc(x.t)}</strong><small>${esc(rpDay(x.d))}</small></li>`).join("")}</ol>` : `<p class="rp-none">Nothing yet.</p>`;
  return `${rpHead("Repair record", esc(j.t), `${esc(rpEqName(j))} · opened ${esc(rpDay(j.opened))}`, `${rpBtn("View repair plan", `plan:${j.id}`, "", "list")}${rpBtn("Update progress", `act:progress:${j.id}`, "rp-sec", "check")}${rpBtn("Edit", `edit:job:${j.id}`, "rp-sub", "edit")}`)}
    ${j.risk === "stop" ? (hit.length ? rpStopBox(hit) : rpCallout("Stop and seek help", "You marked this repair as one to stop on. Call a licensed pro and keep their quote, photos and costs here.", "stop")) : ""}
    ${rpIsCar(`${j.t} ${j.eq || ""} ${j.sym}`, it) ? rpCarNote() : ""}
    <div class="rp-stats">${rpStat("list", rpPick(RP_ST, j.st), "Status", j.st === "parts" ? "warn" : "")}${rpStat("pulse", `${j.prog}%`, "Progress")}${rpStat("dollar", rpNum(j.est) ? esc(rpMoney(j.est)) : "—", "Estimated DIY cost: yours")}${rpStat("shield", rpPick(RP_RISK, j.risk), "Safety review", j.risk === "stop" ? "alert" : j.risk === "tech" ? "warn" : "")}</div>
    <div class="rp-split"><div class="rp-stack">
      ${rpPanel("Repair details", `${rpBar(j.prog)}${rpMetric("Equipment", it ? `<button type="button" class="rp-link" data-rpgo="item:${it.id}">${esc(it.n)} ${rpI("chev")}</button>` : esc(rpEqName(j)))}${rpMetric("Opened", esc(rpDay(j.opened)))}${j.doneOn ? rpMetric("Completed", esc(rpDay(j.doneOn))) : ""}
        ${rpMetric("Estimate, doing it yourself", rpMoneyOr(j.est))}${rpMetric("Professional estimate", rpMoneyOr(j.pro))}${rpMetric("Spent so far (recorded)", spent ? esc(rpMoney(spent)) : `<span class="rp-muted">Nothing recorded</span>`)}
        ${sav ? rpMetric("Savings: your estimate", `${esc(rpMoney(sav))}<small>your replace price minus what you recorded</small>`) : ""}
        ${j.sym ? `<div class="rp-text"><b>Symptoms</b><p>${esc(j.sym)}</p></div>` : ""}${j.note ? `<div class="rp-text"><b>Notes</b><p>${esc(j.note)}</p></div>` : ""}`)}
      ${rpPanel("Parts and evidence", `<h3 class="rp-h3">Photos</h3>${photos}<h3 class="rp-h3">Parts & tools</h3>${partRows}<h3 class="rp-h3">Expenses</h3>${costRows}
        <div class="rp-actions">${rpBtn("Add part", `edit:part:new:job=${j.id}`, "rp-sec sm", "plus")}${rpBtn("Add expense", `edit:cost:new:job=${j.id}`, "rp-sec sm", "plus")}</div>`)}</div>
      <div class="rp-stack">${rpPanel("Repair timeline", tl)}
        ${rpPanel("Next", rpRows([rpRow("sparkle", "Ask the AI helper about this repair", "Only this one repair is sent. Photos never go.", rpI("chev"), `act:askabout:j:${j.id}`),
          rpRow("scale", "Repair or replace?", "Compare with your own numbers", rpI("chev"), `act:cpfrom:${j.id}`), rpRow("user", "My service pros", "Your own list of contacts", rpI("chev"), "pros")]))}</div></div>`;
};

RP_P.plan = id => {
  const D = rpD(), j = rpJob(id); if (!j) return `${rpHead("Repair plan", "Not found")}${rpEmpty("info", "That repair isn't here any more", "It may have been deleted.", "My repairs", "repairs")}`;
  const it = rpItem(j.item), docs = it ? D.docs.filter(d => d.item === it.id) : [], parts = D.parts.filter(p => p.job === j.id), stop = j.risk === "stop", hit = rpSafety(`${j.t} ${j.sym} ${j.eq || ""}`), done = RP_PLAN.filter(x => j.plan[x[0]]).length;
  const steps = `<ol class="rp-steps">${RP_PLAN.map(([k, t, sub], i) => { const on = j.plan[k], req = k === "safety";
    return `<li><button type="button" class="rp-step${on ? " on" : ""}" data-rpact="plan:${j.id}|${k}" aria-pressed="${on}"><span class="rp-stepn">${on ? rpI("check") : i + 1}</span><span class="rp-grow"><strong>${esc(t)}</strong><small>${esc(stop && req ? "This repair is for a licensed pro. Don't do it yourself." : sub)}</small></span>${req ? rpBadge(stop ? "Licensed pro" : "Required", stop ? "alert" : "warn") : on ? rpBadge("Done", "") : rpBadge("Pending", "blue")}</button></li>`; }).join("")}</ol>`;
  const res = rpRows([...docs.map(d => d.url ? `<li class="rp-line"><a href="${esc(d.url)}" target="_blank" rel="noopener noreferrer"><span class="rp-rowico">${rpI("book")}</span><span class="rp-grow"><strong>${esc(d.t)}</strong><small>The maker's own page</small></span><span class="rp-right">${rpI("link")}</span></a></li>` : d.file ? rpRow("file", esc(d.t), "Your own copy", rpI("chev"), `act:fopen:${d.file}`) : ""),
    !docs.length && it && (it.make || it.model) ? `<li class="rp-line"><a href="${esc(rpManualSearch(it))}" target="_blank" rel="noopener noreferrer"><span class="rp-rowico">${rpI("search")}</span><span class="rp-grow"><strong>Find the maker's manual</strong><small>${esc([it.make, it.model].filter(Boolean).join(" "))}</small></span><span class="rp-right">${rpI("link")}</span></a></li>` : "",
    rpRow("tool", "Parts for this repair", parts.length ? rpPlural(parts.length, "part") : "None yet", rpI("chev"), "parts"), rpRow("user", "Service pros", "Your own list", rpI("chev"), "pros"), rpRow("scale", "Repair or replace", "Compare with your own numbers", rpI("chev"), `act:cpfrom:${j.id}`)]);
  return `${rpHead("Safety-first planning", `Plan: ${esc(j.t)}`, esc(rpEqName(j)), rpBtn("Back to repair", `repair:${j.id}`, "rp-sec", "back"))}
    <div class="rp-stats">${rpStat("shield", stop ? "Licensed pro" : "Review", "Safety gate", stop ? "alert" : "warn")}${rpStat("book", docs.length ? rpPlural(docs.length, "document") : "Pending", "Maker's sources")}${rpStat("tool", parts.length, "Parts recorded")}${rpStat("dollar", rpNum(j.est) ? esc(rpMoney(j.est)) : "—", "Estimated cost: yours")}</div>
    ${stop ? (hit.length ? rpStopBox(hit) : rpCallout("Stop and seek help", "This repair is marked for a licensed pro.", "stop")) : ""}
    <div class="rp-split"><div class="rp-stack">${rpPanel(`Planning checklist <small>${done} of ${RP_PLAN.length}</small>`, `${rpCallout("Not repair instructions", "Repair Hub helps you plan and keep records. It doesn't give step-by-step repair steps, part numbers or settings. Follow the maker's own manual, and stop if anything feels unsafe. Safety-critical work needs qualified service.", "warn")}${steps}${j.risk === "stop" ? "" : `<div class="rp-actions">${rpBtn("Before you start: safety checklist", "act:pop:safe", "rp-sub sm", "shield")}</div>`}`)}</div>
      <div class="rp-stack">${rpPanel("Plan resources", res, it ? rpLink("Add a manual", `edit:doc:new:item=${it.id}`) : "")}${rpSafeLine()}</div></div>`;
};

RP_P.items = () => {
  const D = rpD(), S2 = rpStats(), cats = [["all", "All"], ...RP_CATS.filter(c => D.items.some(i => i.cat === c[0]))], on = cats.some(c => c[0] === RP.tab) ? RP.tab : "all", L = D.items.filter(i => on === "all" || i.cat === on).sort((a, b) => a.n.localeCompare(b.n));
  const grid = !D.items.length ? rpEmpty("box", "No equipment yet", "Add your appliances, outdoor gear, home systems, tools and electronics. Keep model numbers, manuals and repairs together.", "Add your first item", "edit:item:new")
    : `<div class="rp-grid3">${L.map(i => `<button type="button" class="rp-card rp-eq" data-rpgo="item:${i.id}">${rpTile(i)}<span class="rp-grow"><strong>${esc(i.n)}</strong>${rpCondBadge(i.cond)}<small>${esc([i.loc, i.model].filter(Boolean).join(" · ") || "No location or model yet")}</small><small>${esc(rpPick(RP_CATS, i.cat))}</small></span></button>`).join("")}</div>`;
  return `${rpHead("Equipment", "Equipment garage", "Everything you own and look after, with its model, manuals, upkeep and repairs.", rpBtn("Add equipment", "edit:item:new", "", "plus"))}
    <div class="rp-stats">${rpStat("box", S2.items, "Equipment items")}${rpStat("alert", S2.review, "Needs review", S2.review ? "warn" : "")}${rpStat("cal", S2.tasks, "Maintenance tasks")}${rpStat("book", S2.docs, "Documents")}</div>
    ${D.items.length ? rpChips(on, cats) : ""}${grid}`;
};

RP_P.item = id => {
  const D = rpD(), i = rpItem(id); if (!i) return `${rpHead("Equipment", "Not found")}${rpEmpty("info", "That item isn't here any more", "It may have been deleted.", "Equipment", "items")}`;
  const jobs = D.jobs.filter(j => j.item === i.id), svc = D.svc.filter(s => s.item === i.id).sort((a, b) => a.d < b.d ? 1 : -1), tasks = D.tasks.filter(t => t.item === i.id), docs = D.docs.filter(d => d.item === i.id), find = rpManualSearch(i);
  const hist = jobs.length || svc.length ? rpRows([...jobs.map(j => rpRow("wrench", esc(j.t), esc(`${rpPick(RP_ST, j.st)} · opened ${rpDay(j.opened)}`), rpStBadge(j.st), `repair:${j.id}`)), ...svc.map(s => rpRow("checkc", esc(s.t), esc(`Service done ${rpDay(s.d)}`), "", `edit:svc:${s.id}`))]) : `<p class="rp-none">No repairs or service recorded yet.</p>`;
  const mt = tasks.length ? rpRows(tasks.map(t => { const d = rpDue(t); return rpRow("cal", esc(t.t), esc(rpPick(RP_EVERY, t.every)), `<button type="button" class="rp-chipbtn${d.n < 0 ? " late" : ""}" data-rpact="done:${t.id}">${esc(d.w)} · Mark done</button>`); })) : `<p class="rp-none">No maintenance reminders.</p>`;
  const dc = docs.length ? rpRows(docs.map(d => d.url ? `<li class="rp-line"><a href="${esc(d.url)}" target="_blank" rel="noopener noreferrer"><span class="rp-rowico">${rpI("book")}</span><span class="rp-grow"><strong>${esc(d.t)}</strong><small>${esc(rpPick(RP_DTYPE, d.type))} · the maker's page</small></span><span class="rp-right">${rpI("link")}</span></a></li>` : rpRow("file", esc(d.t), esc(rpPick(RP_DTYPE, d.type) + (d.file ? " · your own copy" : "")), rpI("chev"), `edit:doc:${d.id}`))) : `<p class="rp-none">No manuals or warranties yet.</p>`;
  return `${rpHead(esc(rpPick(RP_CATS, i.cat)), esc(i.n), esc([i.make, i.model].filter(Boolean).join(" · ") || "Add the brand and model number from its label"), `${rpBtn("Start repair", `edit:job:new:item=${i.id}`, "", "wrench")}${rpBtn("Manuals", "docs", "rp-sec", "book")}${rpBtn("Edit", `edit:item:${i.id}`, "rp-sub", "edit")}`)}
    ${i.cat === "vehicle" ? rpCarNote() : ""}
    <div class="rp-stats">${rpStat("box", esc(rpPick(RP_CATS, i.cat)), "Type")}${rpStat("list", i.model ? esc(i.model) : "—", "Model")}${rpStat("pulse", esc(rpPick(RP_COND, i.cond) || "—"), "Condition", i.cond === "out" ? "alert" : i.cond === "review" ? "warn" : "")}${rpStat("wrench", jobs.length, "Repair records")}</div>
    <div class="rp-split"><div class="rp-stack">${rpPanel("Equipment record", `${i.pic ? `<img class="rp-itemimg" ${i.th ? `src="${esc(i.th)}"` : `data-rpsrc="${esc(i.pic)}"`} alt="${esc(i.n)}">` : ""}${rpMetric("Brand", esc(i.make || "—"))}${rpMetric("Model", esc(i.model || "—"))}${rpMetric("Location", esc(i.loc || "—"))}${rpMetric("Condition", rpCondBadge(i.cond) || "—")}
        ${i.tag ? rpMetric("Serial or tag", esc(i.tag)) : ""}${i.bought ? rpMetric("Bought", esc(rpDay(i.bought))) : ""}${rpMetric("Warranty ends", i.wend ? esc(rpDay(i.wend)) : "—")}${rpMetric("A new one would cost", rpNum(i.replace) ? `${esc(rpMoney(i.replace))}<small>your estimate</small>` : `<span class="rp-muted">Not set</span>`)}
        ${i.note ? `<div class="rp-text"><b>Notes</b><p>${esc(i.note)}</p></div>` : ""}<div class="rp-actions">${rpBtn("Ask the AI helper about it", `act:askabout:i:${i.id}`, "rp-sub sm", "sparkle")}</div>`)}
      ${rpPanel("Service history", hist, rpLink("Add a past service", `edit:svc:new:item=${i.id}`))}</div>
      <div class="rp-stack">${rpPanel("Maintenance", mt, rpLink("Add reminder", `edit:task:new:item=${i.id}`))}${rpPanel("Documents", `${dc}${find ? `<div class="rp-actions">${rpOut("Find the maker's manual", find, "rp-btn rp-sec sm", "search")}</div>` : ""}`, rpLink("Add", `edit:doc:new:item=${i.id}`))}</div></div>`;
};

RP_P.parts = () => {
  const D = rpD(), S2 = rpStats(), L = D.parts.slice().sort((a, b) => (a.st === "in") - (b.st === "in"));
  const table = !L.length ? rpEmpty("tool", "No parts yet", "Add the parts a repair needs. Copy the part number from the label, the old part or the maker's own parts list.", "Add your first part", "edit:part:new")
    : `<div class="rp-tablewrap"><table class="rp-table"><thead><tr><th>Part</th><th>Repair</th><th>Estimate</th><th>Status</th></tr></thead><tbody>${L.map(p => { const j = rpJob(p.job); return `<tr>
      ${rpCell("Part", `<button type="button" class="rp-cellbtn" data-rpgo="edit:part:${p.id}"><strong>${esc(p.n)}</strong><small>${esc(p.num ? `Part number: ${p.num}` : "No part number yet")}</small></button>`)}${rpCell("Repair", j ? `<button type="button" class="rp-link" data-rpgo="repair:${j.id}">${esc(j.t)}</button>` : `<span class="rp-muted">Not linked</span>`)}
      ${rpCell("Estimate", rpMoneyOr(p.est))}${rpCell("Status", `${rpBadge(rpPick(RP_PST, p.st), p.st === "need" ? "warn" : p.st === "in" ? "" : "blue")}<button type="button" class="rp-chipbtn${p.ok ? " ok" : ""}" data-rpact="partok:${p.id}" aria-pressed="${p.ok}">${p.ok ? `${rpI("check")} Fits: checked` : "Mark: checked it fits"}</button>`)}</tr>`; }).join("")}</tbody></table></div>`;
  const tools = D.tools.length ? rpRows(D.tools.map(t => `<li class="rp-line"><div><span class="rp-rowico">${rpI("tool")}</span><span class="rp-grow"><button type="button" class="rp-cellbtn" data-rpgo="edit:tool:${t.id}"><strong>${esc(t.n)}</strong></button></span><span class="rp-right"><button type="button" class="rp-chipbtn${t.own ? " ok" : ""}" data-rpact="toolown:${t.id}" aria-pressed="${t.own}">${t.own ? "Owned" : "Not owned"}</button></span></div></li>`))
    : rpEmpty("tool", "No tools listed", "List the tools you have, and the ones a repair needs.", "Add a tool", "edit:tool:new");
  return `${rpHead("Parts & tools", "Parts & tools", "Parts for each repair, and the tools you own.", `${rpBtn("Add part", "edit:part:new", "", "plus")}${rpBtn("Add tool", "edit:tool:new", "rp-sec", "plus")}`)}
    <div class="rp-stats">${rpStat("tool", D.parts.length, "Parts recorded")}${rpStat("alert", S2.unchecked, "Fit not checked yet", S2.unchecked ? "warn" : "")}${rpStat("dollar", esc(rpMoney(S2.partsSum)), "Parts: your estimates")}${rpStat("checkc", S2.owned, "Tools owned")}</div>
    <div class="rp-split"><div>${rpPanel("Parts list", table)}</div><div class="rp-stack">${rpPanel("Tool inventory", tools, D.tools.length ? rpLink("Add", "edit:tool:new") : "")}
      ${rpCallout("No live inventory", "Repair Hub doesn't look up parts, stock or prices. Part numbers are what you typed from the label or the maker's own list. Always check a part fits your exact model before you buy.", "warn")}</div></div>`;
};

RP_P.docs = () => {
  const D = rpD(), types = [["all", "All"], ...RP_DTYPE.filter(t => D.docs.some(d => d.type === t[0]))], on = types.some(t => t[0] === RP.tab) ? RP.tab : "all", L = D.docs.filter(d => on === "all" || d.type === on);
  const cards = !D.docs.length ? "" : `<div class="rp-grid3">${L.map(d => { const it = rpItem(d.item); return `<div class="rp-card rp-doc"><span class="rp-picon">${rpI(d.type === "warranty" ? "shield" : d.type === "receipt" ? "dollar" : "book")}</span><div class="rp-grow"><h3>${esc(d.t)}</h3><p>${esc([it ? it.n : "", rpPick(RP_DTYPE, d.type)].filter(Boolean).join(" · "))}</p>
      ${rpIsD(d.exp) ? `<p>${rpBadge(d.exp < today() ? `Ended ${rpDay(d.exp)}` : `Ends ${rpDay(d.exp)}`, d.exp < today() ? "alert" : "warn")}</p>` : ""}<div class="rp-actions">${rpOut("Maker's page", d.url)}${d.file ? rpBtn("Open my copy", `act:fopen:${d.file}`, "rp-sec sm", "file") : ""}${rpBtn("Edit", `edit:doc:${d.id}`, "rp-sub sm", "edit")}</div></div></div>`; }).join("")}</div>`;
  return `${rpHead("Documents", "Manuals & warranties", "Links to the makers' own manuals, and your own copies of manuals, warranties and receipts.", rpBtn("Add document", "edit:doc:new", "", "plus"))}
    ${D.docs.length ? rpChips(on, types) : rpEmpty("book", "No manuals or warranties yet", "Add your first one: a link to the maker's own manual page, or your own PDF or photo of a warranty or receipt.", "Add your first document", "edit:doc:new")}${cards}
    <div class="rp-split"><div>${rpPanel("Add a document", `<div class="rp-dropzone">${rpI("upload", "big")}<strong>A manual, warranty or receipt</strong><p>Paste a link to the maker's own page, or add your own PDF or photo. It stays on this phone.</p>${rpBtn("Add document", "edit:doc:new", "", "plus")}</div>`)}</div>
      <div>${rpCallout("Use official sources", "Link to the maker's own manual page, or keep your own copy. Repair Hub never copies or hosts makers' manuals, and never makes up part numbers or settings.")}</div></div>`;
};

RP_P.maint = () => {
  const D = rpD(), S2 = rpStats(), tasks = rpTasks(), svc = D.svc.slice().sort((a, b) => a.d < b.d ? 1 : -1);
  const up = tasks.length ? rpRows(tasks.map(t => { const d = rpDue(t), it = rpItem(t.item); return `<li class="rp-line"><div><span class="rp-rowico">${rpI("cal")}</span><span class="rp-grow"><button type="button" class="rp-cellbtn" data-rpgo="edit:task:${t.id}"><strong>${esc(t.t)}</strong><small>${esc([it ? it.n : "", rpPick(RP_EVERY, t.every), rpIsD(t.due) ? `due ${rpDay(t.due)}` : ""].filter(Boolean).join(" · "))}</small></button></span><span class="rp-right"><button type="button" class="rp-chipbtn${d.n < 0 ? " late" : ""}" data-rpact="done:${t.id}">${esc(d.w)} · Mark done</button></span></div></li>`; }))
    : rpEmpty("cal", "No reminders yet", "Add the upkeep the maker recommends. Repair Hub reminds you on the day.", "Add your first reminder", "edit:task:new");
  const done = svc.length ? rpRows(svc.slice(0, 30).map(s => { const it = rpItem(s.item); return rpRow("checkc", esc(s.t), esc([it ? it.n : "", rpDay(s.d)].filter(Boolean).join(" · ")), "", `edit:svc:${s.id}`); })) : `<p class="rp-none">Nothing completed yet. Mark a reminder done, or add a past service.</p>`;
  return `${rpHead("Maintenance", "Maintenance calendar", "Upkeep that keeps things working, and a record of what's done.", `${rpBtn("New reminder", "edit:task:new", "", "plus")}${rpBtn("Open calendar", "act:tool:cal", "rp-sec", "cal")}`)}
    <div class="rp-stats">${rpStat("cal", S2.tasks, "Upcoming")}${rpStat("checkc", S2.svc, "Completed")}${rpStat("box", S2.tracked, "Equipment tracked")}${rpStat("clock", S2.next14, "Next 14 days", S2.next14 ? "warn" : "")}</div>
    <div class="rp-split"><div>${rpPanel("Upcoming", up)}</div><div class="rp-stack">${rpPanel("Completed service records", done, rpLink("Add a past service", "edit:svc:new"))}
      ${rpCallout("The maker's schedule comes first", "How often to do upkeep is in the maker's manual. Use it to set each reminder.")}</div></div>`;
};

RP_P.compare = () => {
  const D = rpD(), f = RP.f, c = RP.cmp, j = rpJob(f.cp_job), it = j && rpItem(j.item);
  const money = (k, label) => `<label class="rp-field">${label}<span class="rp-money"><b aria-hidden="true">$</b><input type="text" inputmode="decimal" id="rp_${k}" data-rpf="${k}" maxlength="12" placeholder="0" autocomplete="off"></span></label>`;
  const calc = `<form class="rp-panel rp-form" onsubmit="return false"><div class="rp-sh"><h2>Cost comparison</h2></div><div class="rp-fieldgrid">
    <label class="rp-field rp-full">For which repair (you can skip this)<select id="rp_cp_job" data-rpf="cp_job"><option value="">Not a saved repair</option>${D.jobs.map(x => `<option value="${esc(x.id)}">${esc(x.t)}</option>`).join("")}</select></label>
    ${money("cp_diy", "Doing it yourself: parts and tools")}${money("cp_pro", "A pro's repair quote")}${money("cp_new", "Buying a new one")}
    <label class="rp-field">How old is it (years)<input type="text" inputmode="numeric" id="rp_cp_age" data-rpf="cp_age" maxlength="3" placeholder="For example, 8"></label>
    <label class="rp-field">Condition apart from this problem<select id="rp_cp_cond" data-rpf="cp_cond"><option value="">Not sure</option>${RP_COND.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join("")}</select></label></div>
    ${j && j.risk === "stop" ? rpCallout("This repair is for a licensed pro", "Doing it yourself isn't counted here.", "stop") : ""}
    <div class="rp-formacts">${rpBtn("Compare costs", "act:compare", "", "scale")}${rpBtn("Clear", "act:cpclear", "rp-sub")}</div></form>`;
  let out;
  if (!c) out = `<p class="rp-none">Type your own costs and press Compare costs. Nothing is looked up: these are your numbers.</p>`;
  else {
    const age = Number(c.age) || 0;
    out = `<div class="rp-big">${esc(c.cheap)}<small>is the lowest cost you typed${c.cheapN ? `: ${esc(rpMoney(c.cheapN))}` : ""}</small></div>
      ${c.half === null ? "" : rpCallout(c.half ? "Repair costs half or more of a new one" : "Repair costs less than half of a new one", c.half ? `Many people replace at that point${age >= 8 ? ", especially for an item that's " + esc(age) + " years old" : ""}. A rule of thumb, not a rule.` : `Repairing is often worth it when it's safe and the item is otherwise in good shape${c.cond === "out" || c.cond === "review" ? ", but you said its condition isn't great" : ""}. A rule of thumb, not a rule.`, c.half ? "warn" : "")}
      ${c.save ? `<p class="rp-save">${rpI("dollar")}<span><b>Your estimate:</b> repairing could cost about ${esc(rpMoney(c.save))} less than buying new. Estimates are not actual savings.</span></p>` : ""}
      ${j && it && c.neu && rpNum(it.replace) !== c.neu ? rpBtn(`Save ${esc(rpMoney(c.neu))} as the replace price for ${esc(it.n)}`, "act:cpkeep", "rp-sub sm", "check") : ""}`;
  }
  return `${rpHead("Decide", "Repair or replace", "Compare doing it yourself, a pro's repair and buying new, with your own numbers.")}
    <div class="rp-stats">${rpStat("tool", c && c.diy ? esc(rpMoney(c.diy)) : "—", "Do it yourself")}${rpStat("user", c && c.pro ? esc(rpMoney(c.pro)) : "—", "Repair by a pro")}${rpStat("box", c && c.neu ? esc(rpMoney(c.neu)) : "—", "Replace")}${rpStat("scale", c && c.cheap ? esc(c.cheap) : "—", "Lowest cost")}</div>
    <div class="rp-split"><div>${calc}</div><div class="rp-stack">${rpPanel("Comparison outcome", out, "", "rp-outcome")}
      ${rpPanel("Think about", rpRows([rpRow("shield", "Safety and reliability", "A lower price doesn't make an unsafe repair a good idea."), rpRow("book", "Warranty and service life", "Check the warranty, and how long this kind of item usually lasts."), rpRow("dollar", "Total costs", "Include parts, tools, your time, and any service call fee.")]))}</div></div>`;
};

RP_P.pros = () => {
  const D = rpD(), L = D.pros.slice().sort((a, b) => a.n.localeCompare(b.n));
  const cards = !L.length ? rpEmpty("user", "No service contacts yet", "Add the plumber, electrician or appliance tech you trust, so their number is here when something breaks.", "Add your first contact", "edit:pro:new")
    : `<div class="rp-grid2">${L.map(p => { const tel = rpT(p.tel).replace(/[^\d+]/g, ""); return `<div class="rp-card rp-person"><span class="rp-avatar" aria-hidden="true">${esc(p.n.split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase())}</span><div class="rp-grow"><h3>${esc(p.n)}</h3><p>${esc(p.trade || "Service contact")}${p.used ? ` · last worked for you ${esc(rpDay(p.used))}` : ""}</p>${rpBadge("Your contact", "blue")}
      ${p.note ? `<p class="rp-note2">${esc(p.note)}</p>` : ""}<div class="rp-actions">${tel ? `<a class="rp-btn rp-sec sm" href="tel:${esc(tel)}">${rpI("phone")}<span>Call</span></a>` : ""}${p.mail ? `<a class="rp-btn rp-sec sm" href="mailto:${esc(p.mail)}">${rpI("mail")}<span>Email</span></a>` : ""}${rpOut("Website", p.web, "rp-btn rp-sec sm", "globe")}${rpBtn("Edit", `edit:pro:${p.id}`, "rp-sub sm", "edit")}</div></div></div>`; }).join("")}</div>`;
  return `${rpHead("Service pros", "Service professionals", "Your own list of the people you call. No ratings, reviews or prices, and nothing is sold to anyone.", rpBtn("Add contact", "edit:pro:new", "", "plus"))}
    <div class="rp-split"><div>${rpPanel("Saved service contacts", cards)}</div><div>${rpPanel("When to call a pro", rpRows([rpRow("shield", "Safety-sensitive work", "Gas, wiring and panels, water heaters, garage-door springs, brakes, airbags and refrigerant. If there's danger right now, call 911."),
      rpRow("checkc", "Check qualifications", "Ask if they're licensed and insured for this kind of work."), rpRow("file", "Get written estimates", "For a big job, get more than one, in writing."), rpRow("wrench", "Check the work", "Test it before you pay, and keep the receipt here.")]))}</div></div>`;
};

RP_P.history = () => {
  const D = rpD(), S2 = rpStats(), done = D.jobs.filter(j => j.st === "done").sort((a, b) => (a.doneOn || "") < (b.doneOn || "") ? 1 : -1), pics = D.jobs.flatMap(j => j.photos.map(p => ({ ...p, j }))).sort((a, b) => a.d < b.d ? 1 : -1);
  const list = done.length ? rpRows(done.map(j => { const s = rpSpent(j.id), sv = rpSaving(j); return rpRow("checkc", esc(j.t), esc(`${rpEqName(j)} · completed ${rpDay(j.doneOn || j.opened)}${s ? ` · spent ${rpMoney(s)}` : ""}`), sv ? rpBadge(`Saved about ${rpMoney(sv)}: your estimate`, "") : "", `repair:${j.id}`); }))
    : rpEmpty("clock", "No completed repairs yet", "When you finish a repair, mark it completed. It shows here with its costs and photos.", "", "");
  const arch = pics.length ? `<div class="rp-photos">${pics.slice(0, 40).map(p => `<button type="button" class="rp-photo" data-rpact="pop:photo|${p.j.id}|${p.id}" aria-label="Photo: ${esc(p.j.t)}, ${esc(rpDay(p.d))}">${rpThumbImg(p)}</button>`).join("")}</div>` : `<p class="rp-none">No photos yet. Add them on a repair record.</p>`;
  return `${rpHead("Records", "Repair history", "Finished repairs, photos and what they cost.", rpBtn("Expenses", "costs", "rp-sec", "dollar"))}
    <div class="rp-stats">${rpStat("checkc", S2.done, "Completed jobs")}${rpStat("dollar", esc(rpMoney(S2.spent)), "Recorded expenses")}${rpStat("camera", S2.photos, "Photo references")}${rpStat("cal", S2.svc, "Maintenance completed")}</div>
    <div class="rp-split"><div>${rpPanel("Completed repairs", list)}</div><div>${rpPanel("Photo and notes archive", arch)}</div></div>`;
};

RP_P.costs = () => {
  const D = rpD(), S2 = rpStats(), L = D.costs.slice().sort((a, b) => (a.d || "") < (b.d || "") ? 1 : -1);
  const table = !L.length ? rpEmpty("dollar", "No expenses yet", "Record what you really paid for parts, tools and service calls. Keep the receipt here too.", "Record your first expense", "edit:cost:new")
    : `<div class="rp-tablewrap"><table class="rp-table"><thead><tr><th>Expense</th><th>Repair</th><th>Date</th><th>Amount</th></tr></thead><tbody>${L.map(c => { const j = rpJob(c.job); return `<tr>
      ${rpCell("Expense", `<button type="button" class="rp-cellbtn" data-rpgo="edit:cost:${c.id}"><strong>${esc(c.t)}</strong><small>${esc(rpPick(RP_XKIND, c.kind))}${c.file ? " · receipt kept" : ""}</small></button>`)}${rpCell("Repair", j ? `<button type="button" class="rp-link" data-rpgo="repair:${j.id}">${esc(j.t)}</button>` : `<span class="rp-muted">Not linked</span>`)}
      ${rpCell("Date", esc(rpDay(c.d) || "—"))}${rpCell("Amount", `<strong>${esc(rpMoney(c.amt))}</strong>${c.file ? `<button type="button" class="rp-link" data-rpact="fopen:${c.file}">Receipt</button>` : ""}`)}</tr>`; }).join("")}</tbody></table></div>`;
  return `${rpHead("Money", "Repair expenses", "What you really paid, kept with each repair.", rpBtn("Record expense", "edit:cost:new", "", "plus"))}
    <div class="rp-stats">${rpStat("dollar", esc(rpMoney(S2.spent)), "Actual recorded cost")}${rpStat("list", esc(rpMoney(S2.openEst)), "Open repairs: your estimates")}${rpStat("star", S2.save.n ? esc(rpMoney(S2.save.sum)) : "—", "Savings: your estimate")}${rpStat("file", D.costs.length, "Expense records")}</div>
    ${rpPanel("Expense ledger", table)}${rpCallout("Estimates are not actual savings", "Savings here are only your own estimate: the replace price you typed for an item, minus what you recorded for a finished repair.", "warn")}`;
};

RP_P.alerts = () => {
  const L = rpAlerts(), ic = { task: "cal", parts: "box", follow: "clock", verify: "tool", warranty: "shield" };
  return `${rpHead("Alerts", "Maintenance alerts", "Upkeep that's due, repairs waiting on parts, and warranties ending soon.")}
    ${rpPanel("What needs a look", L.length ? rpRows(L.map(a => rpRow(ic[a.k] || "bell", esc(a.t), esc(a.sub), a.k === "task" ? `<button type="button" class="rp-chipbtn" data-rpact="done:${a.id}">Mark done</button>` : rpI("chev"), a.k === "task" ? "" : a.go)))
      : rpEmpty("checkc", "Nothing needs a look right now", "Maintenance reminders, warranties and repairs waiting on parts show here.", "", ""))}`;
};

RP_P.search = () => `${rpHead("Search", "Search Repair Hub", "Find a repair, an item, a manual or a page.")}<section class="rp-panel"><div class="rp-search rp-bigsearch"><label class="rp-sr" for="rp_q">Search Repair Hub</label>${rpI("search")}<input type="search" id="rp_q" data-rphint="1" placeholder="Type a word, like washer" autocomplete="off"><ul class="rp-hints" role="list"></ul></div></section>`;

RP_P.assistant = () => {
  const on = typeof aiOn === "function" && aiOn(), s = RP.send, L = rpItemsToSend();
  const chat = RP.chat.length ? `<ol class="rp-chat">${RP.chat.map(r => `<li><p class="rp-q">${esc(r.q)}${r.item ? `<small>About: ${esc(r.item)}</small>` : ""}</p>${r.hit && r.hit.length ? rpStopBox(r.hit) : ""}<div class="rp-a${r.err ? " err" : ""}">${r.a ? esc(r.a).replace(/\n/g, "<br>") : `<span class="rp-muted">Thinking…</span>`}</div></li>`).join("")}</ol>` : "";
  return `${rpHead("AI repair assistant", "Ask the helper", "General help with one repair or item at a time. Not a guarantee.")}
    ${rpCallout("What it sees", "Only your question and the one repair or item you choose below. Photos, receipts and everything else stay on this phone. For gas, wiring, water heaters, garage-door springs, brakes, airbags and refrigerant, it will tell you to call a licensed pro.")}
    <section class="rp-panel"><div class="rp-sh"><h2>Send one item</h2></div>${s ? `<div class="rp-picked">${rpI("upload")}<span><b>${esc(s.label)}</b><small>${esc(rpT(s.text, 140))}…</small></span>${rpBtn("Don't send it", "act:unpick", "rp-sub sm", "x")}</div>`
      : L.length ? `<p>Pick a repair or an item to send with your question. Only that one goes.</p>${rpBtn("Choose a repair or item", "act:pop:pick", "rp-sec", "plus")}` : `<p>Add a repair or an item first, then send it here.</p>`}</section>
    <section class="rp-panel rp-form"><label class="rp-field">Your question<textarea id="rp_ask" data-rpf="ask" rows="3" maxlength="600" placeholder="For example, what should I check first?"></textarea></label>
      <div class="rp-filters">${["What should I check first?", "Is this safe to do myself?", "What should I ask a repair pro?", "Repair or replace: what should I think about?"].map(q => `<button type="button" class="rp-chip" data-rpact="qtask:${esc(q)}">${esc(q)}</button>`).join("")}</div>
      <div class="rp-formacts">${on ? rpBtn(RP.busy === "ask" ? "Asking…" : "Ask", "act:ask", "", "sparkle") : rpBtn("Turn on the helper", "act:yourai", "", "sparkle")}${RP.chat.length ? rpBtn("New conversation", "act:newchat", "rp-sub") : ""}</div></section>
    ${chat}`;
};

RP_P.settings = () => {
  const D = rpD(), t = typeof textSize === "function" ? textSize() : "";
  const tog = (k, title, sub) => `<li class="rp-option"><span><strong>${title}</strong><small>${sub}</small></span><button type="button" class="rp-switch${D.set[k] ? " on" : ""}" role="switch" aria-checked="${!!D.set[k]}" aria-label="${esc(title)}" data-rpact="set:${k}"><i></i></button></li>`;
  return `${rpHead("Settings", "Settings", "Reminders, text size, your copy and privacy.")}
    <div class="rp-split"><div class="rp-stack">
      ${rpPanel("You", rpRows([rpRow("user", esc(D.me.n || "Add your name"), "Shown in the menu. You can skip it.", rpI("chev"), "edit:me:me")]))}
      ${rpPanel("Reminders and alerts", `<ul class="rp-options">${tog("remind", "Maintenance reminders", "On the day upkeep is due, and 3 days before. Warranty end dates too.")}${tog("follow", "Repair follow-up", "A nudge when an open repair hasn't been updated in a week.")}${tog("monthly", "Monthly expense reminder", "On the 1st, a reminder to look at last month's repair costs.")}${tog("verify", "Part fit reminders", "Alerts for parts you haven't checked against your exact model.")}</ul><p class="rp-fine">Reminders come from your phone itself. Nothing is sent anywhere.</p>`)}
      ${rpPanel("Text size", `<div class="rp-sizes">${[["", "Regular"], ["big", "Big"], ["max", "Biggest"]].map(([k, l]) => `<button type="button" class="rp-chip${t === k ? " on" : ""}" aria-pressed="${t === k}" data-rpact="size:${k}">${l}</button>`).join("")}</div>`)}</div>
    <div class="rp-stack">${rpPanel("Privacy and safety", rpRows([rpRow("lock", "It stays on this phone", "Repairs, items, photos, manuals and receipts are kept here, never in the backup."), rpRow("sparkle", "The AI helper", "Sees only the one repair or item you choose to send. Photos never go."), rpRow("shield", "Safety first", "Some jobs are always for a licensed pro. Repair Hub never gives steps for them.")]))}
      ${rpPanel("Your copy and erasing", `<div class="rp-actions">${rpBtn("Save a copy", "act:export", "rp-sec", "download")}${rpBtn("Load a copy", "act:importpick", "rp-sec", "upload")}${rpBtn("Erase everything", "act:pop:erase", "rp-danger", "trash")}</div><input type="file" id="rpImport" accept="application/json,.json" data-rpf="__import" hidden><p class="rp-fine">A copy is one file with your records and, when they fit, your photos and files. Anyone who opens it can read it.</p>`)}
      ${rpPanel("More", `${rpRows([rpRow("sparkle", "Your AI", "Turn the helper on or off", rpI("chev"), "act:yourai"), rpRow("gear", "All settings", "Name, updates, our apps, report a problem", rpI("chev"), "act:allsettings"), rpRow("download", "Check for updates", "", rpI("chev"), "act:upd"),
        rpRow("chat", "Report a problem", "", rpI("chev"), "act:tell:bug"), rpRow("sparkle", "Send an idea", "", rpI("chev"), "act:tell:idea"), rpRow("help", "Help", "", rpI("chev"), "help")])}<p class="rp-fine"><a class="rp-link" href="privacy.html" target="_blank" rel="noopener">Privacy policy</a></p>`)}</div></div>`;
};

RP_P.more = () => {
  const tile = (go, icon, t) => `<button type="button" class="rp-card rp-moretile" ${go.startsWith("act:") ? `data-rpact="${go.slice(4)}"` : `data-rpgo="${go}"`}>${rpI(icon)}<span>${t}</span></button>`;
  return `${rpHead("More", "More", "Every part of Repair Hub.")}
    <div class="rp-grid3 rp-more">${[["parts", "tool", "Parts & tools"], ["docs", "book", "Manuals & warranties"], ["maint", "cal", "Maintenance"], ["compare", "scale", "Repair or replace"], ["pros", "user", "Service pros"], ["history", "clock", "Repair history"],
      ["costs", "dollar", "Expenses"], ["assistant", "sparkle", "AI assistant"], ["alerts", "bell", "Alerts"], ["search", "search", "Search"], ["settings", "gear", "Settings"], ["help", "help", "Help"]].map(x => tile(...x)).join("")}</div>
    ${rpPanel("Tools", `<div class="rp-actions">${rpBtn("Calendar", "act:tool:cal", "rp-sec", "cal")}${rpBtn("Notes", "act:tool:notes", "rp-sec", "file")}${rpBtn("Calculator", "act:tool:calc", "rp-sec", "list")}</div>`)}
    ${rpPanel("Tell others", `<div class="rp-actions">${rpBtn("Share Repair Hub", "act:share", "", "share")}</div><div class="rp-appsend" data-appsend="repairhub"></div>`)}
    <div class="rp-actions">${rpBtn("Report a problem", "act:tell:bug", "rp-sub", "chat")}${rpBtn("Send an idea", "act:tell:idea", "rp-sub", "sparkle")}</div>`;
};

RP_P.help = () => {
  const qa = [["Is Repair Hub safe to follow?", "Repair Hub helps you organize and plan. It doesn't give step-by-step repairs. For gas, electrical panels and wiring, water heaters, garage-door springs, car brakes and airbags, and anything with refrigerant, it always says to call a licensed pro. Before you look inside anything: unplug it or turn off its breaker, and turn off the water if it uses water."],
    ["What does Diagnose do?", "It reads the words you type, here on your phone, for safety items, and helps you find the model number and the maker's own manual. It can't see inside the machine or read a photo, so it never guesses a cause."],
    ["Where do manuals come from?", "From the makers. Add a link to the maker's own manual page, or your own PDF or photo. Repair Hub never copies or hosts manuals."],
    ["Where do part numbers come from?", "From you: the label, the old part, or the maker's own parts list. Repair Hub never makes up part numbers, torque numbers or wiring. Check every part fits your exact model."],
    ["How are savings worked out?", "Only from your own numbers: the replace price you typed for an item, minus what you recorded for a finished repair. It's always your estimate."],
    ["What does the AI helper see?", "Only your question and the one repair or item you choose to send. Photos and files never go. Its answers are general help, not a guarantee."],
    ["What about my car?", "Repair Hub keeps cars light. Auto Hub is made for car care: maintenance, service records and car questions."],
    ["Home Hub or Repair Hub?", "Home Hub is for running your home day to day. Repair Hub is for fixing things: equipment, repairs, parts, manuals and repair costs."],
    ["Where is my information?", "On this phone only. Save a copy in Settings to keep one somewhere safe. Erase in Settings removes everything."]];
  return `${rpHead("Help", "How Repair Hub works", "Plain answers.")}${rpPanel("Questions", `<div class="rp-faq">${qa.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>`)}
    ${rpD().set.hi ? "" : `<div class="rp-actions">${rpBtn("Back", "welcome", "rp-sec", "back")}</div>`}`;
};

// ------------------------------------------------------------ the one form every record uses
const rpPendUrl = f => { const k = "pend:" + f.name + f.size + f.lastModified; return RP.url[k] || (RP.url[k] = URL.createObjectURL(f)); };
function rpFileField(k, label, o, r) {
  const pend = RP.pend[k], cur = pend === null ? "" : r && r[k], acc = o.accept || "*/*";
  let show = "";
  if (pend) show = /^image\//.test(pend.type) ? `<img class="rp-prev" src="${rpPendUrl(pend)}" alt="">` : `<p class="rp-muted">${rpI("file")} ${esc(pend.name)}</p>`;
  else if (cur && r.th) show = `<img class="rp-prev" src="${esc(r.th)}" alt="">`;
  else if (cur) show = `<p class="rp-muted">${rpI("file")} ${esc(r.fname || "Your copy is saved on this phone.")}</p>`;
  return `<div class="rp-field rp-full"><span>${esc(label)}</span>${show}<div class="rp-actions"><label class="rp-btn rp-sec sm rp-file">${rpI("upload")}<span>${cur || pend ? "Choose another" : "Choose"}</span><input type="file" accept="${esc(acc)}" data-rpf="${k}"></label>${cur || pend ? rpBtn("Remove", `act:unfile:${k}`, "rp-sec sm", "x") : ""}</div></div>`;
}
RP_P.edit = arg => {
  const [type, id] = arg.split(":"), F = RP_FORMS[type]; if (!F) return RP_P.home();
  const isNew = !id || id === "new", r = isNew ? null : rpRecord(type, id), f = RP.f;
  if (!isNew && !r && !F.one) return `${rpHead("Edit", "Not found")}${rpEmpty("info", "That isn't here any more", "It may have been deleted.", "", "")}`;
  const fields = rpFieldsOf(type, f).map(([k, label, kind, o = {}]) => {
    const id2 = `rp_${k}`, L = `<span>${esc(label)}</span>`;
    if (kind === "f") return rpFileField(k, label, o, r);
    if (kind === "a") return `<label class="rp-field rp-full">${L}<textarea id="${id2}" data-rpf="${k}" rows="${o.rows || 3}" maxlength="${o.max || 8000}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ""}></textarea></label>`;
    if (kind === "s") { const opts = typeof o.o === "function" ? o.o() : o.o; return `<label class="rp-field">${L}<select id="${id2}" data-rpf="${k}">${opts.map(([v, t]) => `<option value="${esc(String(v))}">${esc(t)}</option>`).join("")}</select></label>`; }
    if (kind === "c") return `<label class="rp-check rp-full"><input type="checkbox" id="${id2}" data-rpf="${k}"><span>${esc(label)}</span></label>`;
    if (kind === "d") return `<label class="rp-field">${L}<input type="date" id="${id2}" data-rpf="${k}"${o.req ? " required" : ""}></label>`;
    if (kind === "m") return `<label class="rp-field">${L}<span class="rp-money"><b aria-hidden="true">$</b><input type="text" inputmode="decimal" id="${id2}" data-rpf="${k}" maxlength="12" placeholder="0" autocomplete="off"></span></label>`;
    if (kind === "u") return `<label class="rp-field rp-full">${L}<input type="url" inputmode="url" id="${id2}" data-rpf="${k}" maxlength="${o.max || 500}" placeholder="${esc(o.ph || "https://")}" autocomplete="off"></label>`;
    return `<label class="rp-field">${L}<input type="${o.type || "text"}" id="${id2}" data-rpf="${k}" maxlength="${o.max || 200}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ""}${o.list ? ` list="rpL_${k}"` : ""}${o.type === "email" ? ' autocomplete="email"' : o.type === "tel" ? ' autocomplete="tel"' : ""}${o.req ? " required" : ""}></label>
      ${o.list ? `<datalist id="rpL_${k}">${o.list.map(v => `<option value="${esc(v)}">`).join("")}</datalist>` : ""}`;
  }).join("");
  const notes = { job: rpSafeLine(), part: rpCallout("Part numbers come from you", "Copy it from the label, the old part or the maker's own parts list. Repair Hub never looks one up or makes one up. Check it fits your exact model."),
    doc: rpCallout("Use official sources", "Link to the maker's own page, or add your own copy. Repair Hub never copies or hosts makers' manuals."), pro: rpCallout("Your own list", "No ratings, reviews or prices. Repair Hub never shares or sells your request."),
    cost: rpCallout("What you really paid", "Savings are only ever your own estimate."), item: rpCallout("Where's the model number?", "On a label: usually inside the door, on the back, or under the lid. A photo of the label helps."),
    task: rpCallout("The maker's schedule comes first", "Check the manual for how often.") };
  const title = isNew ? (type === "job" ? "Start a repair" : type === "item" ? "Add equipment" : `Add ${/^[aeiou]/i.test(F.title) ? "an" : "a"} ${F.title.toLowerCase()}`) : type === "me" ? "About you" : `Edit ${F.title.toLowerCase()}`;
  const eye = type === "job" ? "New repair" : type === "item" ? "Equipment" : esc(F.title);
  return `${rpHead(eye, esc(title), type === "job" && isNew ? "Write down what's wrong. You can add photos, parts and costs after." : "")}<div class="rp-split rp-formsplit"><form class="rp-panel rp-form" onsubmit="return false"><div class="rp-fieldgrid">${fields}</div>
    ${RP.err ? `<p class="rp-err" role="alert">${esc(RP.err)}</p>` : ""}
    <div class="rp-formacts">${rpBtn(type === "job" && isNew ? "Create repair record" : type === "item" && isNew ? "Save equipment" : "Save", `act:save:${type}:${isNew ? "new" : id}`, "", "check")}${rpBtn("Cancel", "act:cancel", "rp-sub")}${!isNew && F.del ? rpBtn(F.del, `act:del:${type}:${id}`, "rp-danger", "trash") : ""}</div></form>
    <div class="rp-stack">${notes[type] || ""}${type === "job" ? rpPanel("Before you start", rpRows([rpRow("shield", "Unplug it or turn off the breaker", "And turn off the water if it uses water."), rpRow("stop", "Stop for safety items", "Gas, wiring, water heaters, garage-door springs, brakes, airbags, refrigerant: call a licensed pro."), rpRow("book", "Use the maker's manual", "Not a guess, and not a video for a different model.")])) : ""}</div></div>`;
};

// ------------------------------------------------------------ popups
const RP_POPS = { del: "Delete?", noai: "The helper isn't on yet", update: "Update progress", stop: "Call a licensed pro", erase: "Erase everything?", menu: "Menu", pick: "Choose one item to send", photo: "Photo", safe: "Before you start" };
const rpPopName = k => RP_POPS[k] || "Repair Hub";
function rpPopHtml(pop) {
  const x = `<button type="button" class="rp-x" data-rpact="close" aria-label="Close">${rpI("x")}</button>`;
  if (pop.k === "menu") return `${x}<div class="rp-brand">${rpLogo()}<span><strong>Repair Hub</strong><small>FIX IT · TRACK IT · OWN IT</small></span></div><h2 class="rp-sr">Menu</h2><nav class="rp-nav">${rpNavList(rpNavOn(RP.page))}</nav>`;
  if (pop.k === "del") { const [t, id] = String(pop.v || "").split(":"), r = rpRecord(t, id), n = r && (r.t || r.n) || "this";
    return `${x}<h2>Delete “${esc(n)}”?</h2><p>This can't be undone${t === "job" ? ". Its photos go too; its expenses and parts stay, not linked to a repair" : t === "item" ? ". Its repairs, manuals and reminders stay, not linked to it" : /^(doc|cost)$/.test(t) ? ", and its file goes too" : ""}.</p><div class="rp-actions rp-c">${rpBtn("Delete", `act:delyes:${t}:${id}`, "rp-danger", "trash")}${rpBtn("Keep it", "act:close", "rp-sub")}</div>`; }
  if (pop.k === "noai") return `${x}<h2>The helper isn't on yet</h2><p>Turn it on in Your AI. Only your question and the one item you choose are sent.</p><div class="rp-actions rp-c">${rpBtn("Open Your AI", "act:ai", "", "sparkle")}${rpBtn("Not now", "act:close", "rp-sub")}</div>`;
  if (pop.k === "update") { const j = rpJob(pop.v); if (!j) return `${x}<p>That repair isn't here any more.</p>`;
    return `${x}<h2>Update progress</h2><p>${esc(j.t)}</p><label class="rp-field">Where it stands<select data-rpf="up_st">${RP_ST.map(([v, t]) => `<option value="${v}"${RP.f.up_st === v ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></label>
      <label class="rp-field">Progress<select data-rpf="up_prog">${RP_PROG.map(([v, t]) => `<option value="${v}"${String(RP.f.up_prog) === v ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></label>
      <label class="rp-field">A note for the timeline (you can skip this)<input type="text" data-rpf="up_note" maxlength="200" placeholder="For example, ordered the pump"></label><div class="rp-actions rp-c">${rpBtn("Save", `act:upsave:${j.id}`, "", "check")}${rpBtn("Cancel", "act:close", "rp-sub")}</div>`; }
  if (pop.k === "stop") { const j = rpJob(pop.v), hit = j ? rpSafety(`${j.t} ${j.sym} ${j.eq || ""}`) : [];
    return `${x}<h2>This one is for a licensed pro</h2>${hit.length ? rpStopBox(hit) : "<p>You marked this repair Stop and seek help.</p>"}<p>Keep the pro's quote, photos and costs on the repair record.</p><div class="rp-actions rp-c">${rpBtn("My service pros", "pros", "", "user")}${rpBtn("Close", "act:close", "rp-sub")}</div>`; }
  if (pop.k === "safe") return `${x}<h2>Before you start</h2>${rpRows([rpRow("shield", "Unplug it or turn off the breaker", "And turn off the water if it uses water."), rpRow("stop", "Stop for safety items", "Gas, wiring, water heaters, garage-door springs, brakes, airbags, refrigerant: call a licensed pro."), rpRow("book", "Use the maker's manual", "For your exact model.")])}<div class="rp-actions rp-c">${rpBtn("Got it", "act:close", "", "check")}</div>`;
  if (pop.k === "erase") return `${x}<h2>Erase everything in Repair Hub?</h2><p>Every repair, item, photo, manual and receipt on this phone goes. It can't be undone. Save a copy first if you might want it back.</p><div class="rp-actions rp-c">${rpBtn("Save a copy first", "act:export", "", "download")}${rpBtn("Erase now", "act:erase", "rp-danger", "trash")}${rpBtn("Keep everything", "act:close", "rp-sub")}</div>`;
  if (pop.k === "pick") { const L = rpItemsToSend();
    return `${x}<h2>Choose one item to send</h2><p>Only the one you touch goes with your next question. Photos never go.</p><ul class="rp-lines rp-pick">${L.map(i => `<li class="rp-line"><button type="button" data-rpact="pick:${esc(i.k)}"><span class="rp-rowico">${rpI(i.k[0] === "j" ? "wrench" : "box")}</span><span class="rp-grow"><strong>${esc(i.label)}</strong><small>${esc(rpT(i.text, 90))}…</small></span></button></li>`).join("")}</ul>`; }
  if (pop.k === "photo") { const [jid, pid] = String(pop.v || "").split("|"), j = rpJob(jid), p = j && j.photos.find(y => y.id === pid); if (!p) return `${x}<p>That photo isn't here any more.</p>`;
    return `${x}<h2>${esc(j.t)}</h2><p class="rp-muted">${esc(rpDay(p.d))}</p><img class="rp-big-photo" data-rpsrc="${esc(p.file)}" alt="Photo for ${esc(j.t)}"><div class="rp-actions rp-c">${rpBtn("Open the repair", `repair:${j.id}`, "rp-sec", "wrench")}${rpBtn("Remove photo", `act:unphoto:${j.id}|${p.id}`, "rp-danger", "trash")}</div>`; }
  return `${x}<p>…</p>`;
}
// v2.35 the free month: its line sits at the top of the home page (npTrialHtml, ui.js; empty once paid, in the Play build or when prices are off)
if (typeof RP_P !== "undefined" && RP_P.home) { const npHome = RP_P.home; RP_P.home = (...a) => (typeof npTrialHtml === "function" ? npTrialHtml() : "") + npHome(...a); }
