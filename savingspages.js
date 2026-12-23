/* SAVE AS: savingspages.js · LOCATION: C:/MarvelApps/dayhub/savingspages.js
 * SAVINGS HUB's pages - every screen of Scott's design package (12/21/2026): Overview, Deal Finder, Deal detail, Grocery Compare, Shopping Lists,
 * Shopping list, Create list, Coupons, Price Alerts (+ one alert), Create price alert, Bill Watch, Subscriptions (+ one), Savings Goals, Goal detail,
 * Create goal, Discounts, Cashback, Savings Ledger, Record savings, Reports, Settings, Alerts, Search results; on a phone the bottom bar
 * (Home, Deals, Lists, Goals, More). Plus the pages every Hub has: Help, What's new, Send an app, Privacy, Ask.
 * The look is the design's ("Sunrise Saver"), drawn by savingstiles.css; the words are the design's, with the samples taken out: a new phone shows
 * friendly empty pages, never made-up prices, stores or savings. Every page is a function of its argument that returns HTML (savings.js draws it).
 */
"use strict";
// ------------------------------------------------------------ icons (line drawings, 24 x 24)
const SV_I = {
  home: '<path d="M3.5 11 12 3.5l8.5 7.5M6 9.5V20h4.5v-5.5h3V20H18V9.5"/>', tag: '<path d="M3.5 12.5V4h8.5l8.5 8.5-8.5 8.5z"/><circle cx="8" cy="8.5" r="1.5"/>',
  scale: '<path d="M12 3.5v17M6 20.5h12M4.5 7h15M7.5 7l-3 7a3 3 0 0 0 6 0zM16.5 7l-3 7a3 3 0 0 0 6 0z"/>', list: '<path d="M9.5 6h10.5M9.5 12h10.5M9.5 18h10.5"/><path d="m3.5 6 1.2 1.2L7 5M3.5 12l1.2 1.2L7 11M3.5 18l1.2 1.2L7 17"/>',
  scissors: '<circle cx="6" cy="7" r="2.6"/><circle cx="6" cy="17" r="2.6"/><path d="M8.2 8.4 20 17M8.2 15.6 20 7"/>', bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>',
  receipt: '<path d="M6 3h12v18l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4L6 21z"/><path d="M9 8h6M9 12h6M9 16h3"/>', repeat: '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>', star: '<path d="m12 3.5 2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.9l-5.3 3 1.2-6L3.4 9.8l6-.7z"/>',
  coins: '<circle cx="9" cy="9" r="5.5"/><path d="M14.6 6.7a5.5 5.5 0 1 1-6 9.8M9 6.5v5M7.2 8h2.9a1 1 0 0 1 0 2"/>', ledger: '<path d="M5 3.5h12.5A1.5 1.5 0 0 1 19 5v15.5H6.5A1.5 1.5 0 0 1 5 19z"/><path d="m8.5 11.5 2.2 2.2 4.8-4.8"/>',
  chart: '<path d="M5 20v-6M10 20V10M15 20V6M20 20v-8M3 21h18"/>', gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>', plus: '<path d="M12 5v14M5 12h14"/>', camera: '<path d="M3.5 8h4l1.5-2.5h6L16.5 8h4v11.5h-17z"/><circle cx="12" cy="13.3" r="3.6"/>',
  trash: '<path d="M4.5 7h15M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>', edit: '<path d="M4 20h4L19.5 8.5l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>', back: '<path d="M15 5 8 12l7 7"/>', chev: '<path d="m9 5 7 7-7 7"/>',
  out: '<path d="M13.5 4.5h6v6M19.5 4.5 11 13M17 14v5.5H4.5V7H10"/>', send: '<path d="M21 3 3 10.5l7 2.5 2.5 7z"/><path d="m21 3-11 10"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.5v.5M12 16.8v.1"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>', idea: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', print: '<path d="M7 8V3.5h10V8M7 17H4V8.5h16V17h-3M7 14h10v6.5H7z"/>', down: '<path d="M12 4v11M7 10.5l5 5 5-5M4.5 20h15"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="m4.5 12.5 5 5 10-11"/>', cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 2.8V7M16 2.8V7"/>',
  calc: '<rect x="5" y="2.8" width="14" height="18.4" rx="1.5"/><path d="M8.3 6h7.4v3.5H8.3zM8.5 13h.01M12 13h.01M15.5 13h.01M8.5 17h.01M12 17h.01M15.5 17h.01"/>', note: '<path d="M4.5 3.5h15v11l-5 6h-10zM14.5 20.5v-6h5M8 8h8M8 12h5"/>',
  more: '<path d="M4 7h16M4 12h16M4 17h16"/>', shield: '<path d="M12 3 4.5 6v6c0 4.5 3.2 7.5 7.5 9 4.3-1.5 7.5-4.5 7.5-9V6z"/><path d="m9 12 2 2 4-4"/>', refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3L19.5 9M19.5 4v5h-5"/>',
  photo: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m3.5 17 5-4.5 4 3.5 3-2.5 5 4"/>', words: '<path d="M3 19 8.5 5 14 19M5 14.5h7M15 19l3-8 3 8M16 16.5h4"/>',
  up: '<path d="M3.5 17 9 11.5l4 4 7.5-8M15 7.5h5.5V13"/>', lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>', copy: '<rect x="8" y="8" width="12.5" height="12.5" rx="2"/><path d="M16 8V4.5H3.5V16H8"/>',
  hubs: '<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M10.8 7.2 6.2 15.8M13.2 7.2l4.6 8.6M7.5 18h9"/>',
};
const svIc = (n, s = 24, w = 1.9) => `<svg class="sv-i" style="width:${s / 16}rem;height:${s / 16}rem" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SV_I[n] || SV_I.star}</svg>`;
const SV_SUN = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 27a12 12 0 0 1 24 0z" fill="#542b3c"/><path d="M20 6v5M8.7 10.7l3.5 3.5M31.3 10.7l-3.5 3.5M3.5 22h4.5M32 22h4.5" stroke="#542b3c" stroke-width="2.6" stroke-linecap="round"/><path d="M3.5 31h33" stroke="#542b3c" stroke-width="2.6" stroke-linecap="round"/></svg>';

// ------------------------------------------------------------ building blocks
const svAt = o => `${o.go ? ` data-svgo="${esc(o.go)}"` : ""}${o.act ? ` data-svact="${esc(o.act)}"` : ""}${o.root ? ' data-svroot="1"' : ""}${o.label ? ` aria-label="${esc(o.label)}"` : ""}${o.x ? " " + o.x : ""}`;
const svBtn = (icon, t, o = {}) => `<button type="button" class="sv-btn ${o.c || ""}"${svAt(o)}>${icon ? svIc(icon, 22) : ""}<span>${esc(t)}</span></button>`;
const svLk = (t, o = {}) => `<button type="button" class="sv-lk"${svAt(o)}>${esc(t)} <span aria-hidden="true">→</span></button>`;
const svBadge = (t, c = "") => `<span class="sv-badge ${c}">${esc(t)}</span>`;
const svStat = (icon, v, label, c = "") => `<div class="sv-stat ${c}"><div class="sym">${svIc(icon, 20, 2.2)}</div><strong>${esc(v)}</strong><small>${esc(label)}</small></div>`;
const svStats = (...a) => `<div class="sv-stats">${a.join("")}</div>`;
const svPanel = (t, body, act = "", c = "") => `<section class="sv-panel ${c}"><div class="sv-sh"><h2>${esc(t)}</h2>${act}</div>${body}</section>`;
const svRow = (icon, t, sub = "", right = "", o = {}) => { const tag = o.go || o.act ? "button" : "div"; return `<${tag}${tag === "button" ? ' type="button"' : ""} class="sv-row${tag === "button" ? " tap" : ""}"${svAt(o)}><span class="ico">${svIc(icon, 22)}</span><span class="grow"><strong>${esc(t)}</strong>${sub ? `<small>${esc(sub)}</small>` : ""}</span>${right ? `<span class="right">${right}</span>` : ""}${tag === "button" && o.chev !== false ? `<span class="chev">${svIc("chev", 18)}</span>` : ""}</${tag}>`; };
const svMetric = (l, v) => v === "" || v == null ? "" : `<div class="sv-metric"><span>${esc(l)}</span><strong>${v}</strong></div>`;
const svCall = (t, s) => `<div class="sv-call"><strong>${esc(t)}</strong>${esc(s)}</div>`;
const svProg = n => `<div class="sv-prog" role="img" aria-label="${Math.round(n)} percent"><span style="width:${Math.min(100, Math.max(0, n))}%"></span></div>`;
const svGrid = (n, ...x) => `<div class="sv-grid${n}">${x.join("")}</div>`;
const svEmpty = (t, btn = "") => `<div class="sv-empty"><p>${esc(t)}</p>${btn}</div>`;
const svHead = (t, sub = "", acts = "") => `<div class="sv-head"><div><p class="sv-eye">Savings Hub</p><h1>${esc(t)}</h1>${sub ? `<p>${esc(sub)}</p>` : ""}</div>${acts ? `<div class="sv-acts">${acts}</div>` : ""}</div>`;
const svFine = t => `<p class="sv-fine">${t}</p>`;
const svChips = (L, cur, act) => `<div class="sv-chips" role="group">${L.map(([v, t]) => `<button type="button" class="sv-chip${v === cur ? " on" : ""}" aria-pressed="${v === cur}" data-svact="${esc(act)}:${esc(v)}">${esc(t)}</button>`).join("")}</div>`;
const svPhotoBox = (kind, id, pid, label) => pid ? `<div class="sv-photo"><button type="button" class="sv-thumb" data-svact="view:${esc(pid)}" aria-label="See the photo bigger"><img data-svimg="${esc(pid)}" alt="${esc(label)}" hidden></button><div class="sv-acts">${svBtn("camera", "New photo", { act: `photo:${kind}|${id}`, c: "sec" })}${svBtn("x", "Take photo off", { act: `nophoto:${kind}|${id}`, c: "sec" })}</div></div>`
  : `<div class="sv-photo none">${svBtn("camera", "Add a photo", { act: `photo:${kind}|${id}`, c: "sec" })}<small>${esc(label)}. It stays on this phone.</small></div>`;
// A table that turns into cards on a phone (each cell says what it is)
const svTable = (h, rows, cap = "") => `<div class="sv-tw"><table class="sv-table">${cap ? `<caption>${esc(cap)}</caption>` : ""}<thead><tr>${h.map(x => `<th scope="col">${esc(x)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((x, i) => `<td data-label="${esc(h[i])}">${x}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
// One box of a form, bound to SV.f[k]
function svField(label, k, type = "text", o = {}) {
  const id = o.id || "sv_" + k, e = SV.err && SV.err[k], d = e ? ` aria-invalid="true" aria-describedby="${id}_err"` : o.help ? ` aria-describedby="${id}_help"` : "", full = o.full || type === "area" ? " full" : "";
  let box;
  if (type === "area") box = `<textarea id="${id}" data-svf="${k}" rows="${o.rows || 3}" maxlength="${o.max || 800}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ""}${d}></textarea>`;
  else if (type === "select") box = `<select id="${id}" data-svf="${k}"${o.re ? ' data-svre="1"' : ""}${d}>${o.opts.map(x => { const [v, t] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(v)}">${esc(t)}</option>`; }).join("")}</select>`;
  else { const money = type === "money", it = money ? "text" : type === "num" ? "text" : type === "date" ? "date" : type === "url" ? "url" : "text";
    box = `${money ? '<span class="cur" aria-hidden="true">$</span>' : ""}<input id="${id}" data-svf="${k}" type="${it}"${money || type === "num" ? ' inputmode="decimal"' : ""}${type === "date" && o.max === "today" ? ` max="${today()}"` : ""}${o.max && type !== "date" ? ` maxlength="${o.max}"` : money ? ' maxlength="12"' : ""}${o.ph ? ` placeholder="${esc(o.ph)}"` : money ? ' placeholder="0.00"' : ""}${o.dl ? ` list="svdl_${o.dl}"` : ""}${o.enter ? ` data-sventer="${esc(o.enter)}"` : ""}${o.live ? ` data-svlive="${o.live}"` : ""}${o.req ? ' aria-required="true"' : ""} autocomplete="off"${d}>`; }
  return `<div class="sv-field${full}"><label for="${id}">${esc(label)}${o.req ? ' <span class="req" aria-hidden="true">*</span>' : ""}</label><div class="sv-box${type === "money" ? " money" : ""}">${box}</div>${o.help ? `<small id="${id}_help" class="help">${esc(o.help)}</small>` : ""}${e ? `<p class="sv-err" id="${id}_err" role="alert">${esc(e)}</p>` : ""}</div>`;
}
// The names and stores the person already typed, offered as they type (a list on the phone, never sent anywhere)
const svDatalists = () => { const D = sv(), uniq = L => [...new Map(L.filter(Boolean).map(x => [svQ(x), x])).values()].slice(0, 80);
  return `<datalist id="svdl_names">${uniq([...D.offers, ...D.ledger, ...D.coupons, ...D.watch].map(x => x.t)).map(x => `<option value="${esc(x)}">`).join("")}</datalist><datalist id="svdl_stores">${uniq([...D.offers, ...D.ledger, ...D.coupons, ...D.watch, ...D.lists].map(x => x.store)).map(x => `<option value="${esc(x)}">`).join("")}</datalist>`; };

// ------------------------------------------------------------ the frame: side menu (computer), top bar, bottom bar (phone)
const SV_NAV = [["home", "home", "Overview"], ["deals", "tag", "Deal Finder", "Shop smart"], ["grocery", "scale", "Grocery Compare"], ["lists", "list", "Shopping Lists"], ["coupons", "scissors", "Coupons"], ["watch", "bell", "Price Alerts"],
  ["bills", "receipt", "Bill Watch", "Recurring costs"], ["subs", "repeat", "Subscriptions"], ["goals", "target", "Savings Goals"], ["discounts", "star", "Discounts", "Rewards"], ["cashback", "coins", "Cashback"],
  ["ledger", "ledger", "Savings Ledger", "Your savings"], ["reports", "chart", "Reports"], ["settings", "gear", "Settings"]];
const SV_MNAV = [["home", "home", "Home"], ["deals", "tag", "Deals"], ["lists", "list", "Lists"], ["goals", "target", "Goals"], ["more", "more", "More"]];
const SV_BASEOF = { offer: "deals", list: "lists", alert: "watch", sub: "subs", goal: "goals", alerts: "", search: "", ask: "", help: "settings", new: "settings", "send-app": "settings", privacy: "settings" };
const SV_EDITBASE = { offer: "deals", list: "lists", coupon: "coupons", watch: "watch", bill: "bills", sub: "subs", goal: "goals", disc: "discounts", cash: "cashback", ledger: "ledger" };
const SV_MBASE = { home: "home", deals: "deals", offer: "deals", grocery: "deals", lists: "lists", list: "lists", goals: "goals", goal: "goals" };
const SV_TITLE = { home: "Overview", deals: "Deal Finder", offer: "Deal detail", grocery: "Grocery Compare", lists: "Shopping Lists", list: "Shopping list", coupons: "Coupons", watch: "Price Alerts", alert: "Price alert", bills: "Bill Watch",
  subs: "Subscriptions", sub: "Subscription", goals: "Savings Goals", goal: "Goal detail", discounts: "Discounts", cashback: "Cashback", ledger: "Savings Ledger", reports: "Reports", settings: "Settings", alerts: "Alerts", search: "Search results",
  more: "More", help: "Help", new: "What's new", "send-app": "Send an app", privacy: "Privacy", ask: "Ask" };
function svTitleOf(p, arg) { if (p === "edit") { const [k, id] = String(arg || "").split("|"); return SV_KIND[k] ? SV_KIND[k].t[id ? 1 : 0] : "Edit"; } return SV_TITLE[p] || "Savings Hub"; }
function svFrame(p, body) {
  const pop = SV.pop ? `<section class="sv-pop"><div class="sv-sheet" role="dialog" aria-modal="true" aria-label="${esc(svPopName(SV.pop.k))}">${svPopHtml(SV.pop)}</div></section>` : "", inert = SV.pop ? ' inert aria-hidden="true"' : "";
  if (p === "welcome") return `<div class="sv-welcome"${inert}>${body}</div>${pop}`;
  const base = p === "edit" ? SV_EDITBASE[String(SV.arg).split("|")[0]] || "" : SV_BASEOF[p] !== undefined ? SV_BASEOF[p] : p, mb = SV_MBASE[p] || (p === "edit" ? SV_MBASE[base] || "more" : "more"), n = svAlerts().length;
  let side = "";
  SV_NAV.forEach(([g, i, t, grp]) => { if (grp) side += `<p class="sv-navl">${esc(grp)}</p>`; side += `<button type="button" data-svact="nav:${g}"${base === g ? ' class="on" aria-current="page"' : ""}>${svIc(i, 22)}<span>${esc(t)}</span></button>`; });
  const top = !SV_ROOT.has(p) || p === "more";
  return `<div class="sv-shell"${inert}>
<aside class="sv-side" aria-label="Savings Hub menu"><div class="sv-brand"><span class="sv-logo">${SV_SUN}</span><span><strong>Savings Hub</strong><small>MARVEL CORP</small></span></div><nav class="sv-nav" aria-label="Pages">${side}</nav>
<div class="sv-sidefoot">${svIc("shield", 22)}<span><strong>On this phone</strong><small>What you type stays here.</small></span></div></aside>
<div class="sv-mainc"><header class="sv-top">${top && p !== "more" ? `<button type="button" class="sv-rd" data-svgo="back" aria-label="Go back">${svIc("back", 24, 2.3)}</button>` : `<span class="sv-mlogo">${SV_SUN}</span>`}<p class="sv-crumb">${esc(svTitleOf(p, SV.arg))}</p>
<div class="sv-search sv-tsearch"><div class="sv-box"><span class="lead">${svIc("search", 20)}</span><input id="sv_tq" data-svf="q" type="search" data-svhint data-sventer="search" placeholder="Search your savings" aria-label="Search your savings" autocomplete="off" enterkeyhint="search"></div><ul class="sv-hints"></ul></div>
<button type="button" class="sv-ib sv-msearch" data-svgo="search" aria-label="Search">${svIc("search", 22)}</button><button type="button" class="sv-ib" data-svact="bell" aria-label="Alerts${n ? `, ${n} to look at` : ""}">${svIc("bell", 22)}${n ? `<b class="sv-dot">${n > 9 ? "9+" : n}</b>` : ""}</button><button type="button" class="sv-ib" data-svact="nav:settings" aria-label="Settings">${svIc("gear", 22)}</button></header>
<main class="sv-content" id="svMain">${body}</main></div></div>
<nav class="sv-mnav" aria-label="Main"${inert}>${SV_MNAV.map(([g, i, t]) => `<button type="button" data-svact="nav:${g}"${mb === g ? ' class="on" aria-current="page"' : ""}>${svIc(i, 24)}<span>${t}</span></button>`).join("")}</nav>${svDatalists()}${pop}`;
}

// ------------------------------------------------------------ small pieces used by several pages
// Short money for the chart's labels ($45, $1.2k): six months must fit across a small phone. The full amounts are in its label for screen readers.
const svMk = c => { const d = Math.round((Number(c) || 0) / 100); return d < 1000 ? `$${d}` : d < 1e6 ? `$${(d / 1000).toFixed(d < 1e4 ? 1 : 0).replace(/[.]0$/, "")}k` : `$${(d / 1e6).toFixed(1)}m`; };
function svChart() {
  const M = svMonths(6), max = Math.max(1, ...M.map(x => x.v));
  return `<div class="sv-chart" role="img" aria-label="Recorded savings by month: ${M.map(x => `${x.label} ${svM(x.v)}`).join(", ")}">${M.map((x, i) => `<div class="col"><strong>${svMk(x.v)}</strong><div class="bar${i === 5 ? " now" : ""}" style="height:${Math.round(x.v / max * 100)}%"></div><small>${x.label}</small></div>`).join("")}</div>`;
}
const svBars = (L, max) => L.map(([l, v]) => `<div class="sv-barl"><span>${esc(l)}</span>${svProg(max ? v / max * 100 : 0)}<strong>${svM(v)}</strong></div>`).join("");
function svOfferCard(o) {
  const off = svOff(o), up = svUnitPrice(o), size = svSizeWords(o);
  return `<article class="sv-card sv-deal"><div class="pi">${svIc("tag", 22)}</div><h3>${esc(o.t)}</h3>${off ? svBadge(`${off}% off`, "blue") : svBadge(o.cat || "Offer", "plain")}
<p>${esc([o.store, size].filter(Boolean).join(" · ") || "No store or size yet")}</p><strong class="pr">${svM(o.price)}${svCt(o.was) > svCt(o.price) ? ` <s>${svM(o.was)}</s>` : ""}</strong>${up ? `<small>${esc(svPerWords(up))}</small>` : ""}
<small class="${svOld(o) ? "old" : ""}">${o.seen ? `Seen ${esc(svAgo(o.seen))}${svOld(o) ? ". Check the price again." : ""}` : "No date"}</small>${svBtn("", "View offer", { go: `offer:${o.id}`, c: "sec" })}</article>`;
}
const svTipNow = () => { const s = sv().set, n = Math.floor(parseDay(today()).getTime() / 864e5); return SV_TIPS[((n + (Number(s.tip) || 0)) % SV_TIPS.length + SV_TIPS.length) % SV_TIPS.length]; };
const SV_TIPGO = { grocery: "grocery", record: "record", subs: "subs", watch: "watch", coupons: "coupons" };
const svStatus = (t, c) => svBadge(t, c);

// ------------------------------------------------------------ the pages
const SV_P = {
  welcome: () => `<section class="sv-hero big"><div class="hc"><span class="sv-logo lg">${SV_SUN}</span><p class="sv-eye">Welcome to Savings Hub</p><h1>Every little saving adds up.</h1><p>Track what you actually saved, not just the offers you found.</p></div></section>
<div class="sv-steps"><article class="sv-card"><span class="n">1</span><h2>Note the prices you find</h2><p>Type a price or take a photo of the tag. Savings Hub lines them up and compares them per ounce, per item or per roll.</p></article>
<article class="sv-card"><span class="n">2</span><h2>Keep it all in one place</h2><p>Shopping lists, coupons, price targets, bills, subscriptions and goals, with reminders before things are due.</p></article>
<article class="sv-card"><span class="n">3</span><h2>Record what you really saved</h2><p>Only money you really didn't spend counts. Your total is always one you can show, line by line.</p></article></div>
${svCall("Every price is yours", "Savings Hub doesn't read store prices or collect coupons for you. The prices and offers in it are the ones you enter, and everything stays on this phone.")}
<div class="sv-acts wide">${svBtn("check", "Start", { act: "start" })}${svBtn("", "Skip", { act: "skip", c: "sec" })}</div>`,

  home: () => {
    const D = sv(), m = svMonthSaved(), hits = D.watch.filter(svHit), groc = D.offers.filter(o => o.cat === "Groceries").sort((a, b) => svOff(b) - svOff(a) || (a.seen < b.seen ? 1 : -1)).slice(0, 3);
    const g = D.goals.slice().sort((a, b) => svGoalPct(b) - svGoalPct(a)).find(x => svGoalPct(x) < 100) || D.goals[0], al = svAlerts(), tip = D.set.tips ? svTipNow() : null;
    const explore = al.length ? al.slice(0, 4).map(x => svRow(x.i, x.t, x.sub, svBadge(x.b[0], x.b[1]), { go: x.go })).join("")
      : svRow("bell", "Price alerts", hits.length ? `${hits.length} at or under your target` : "Set a target price for something you want", svLk("Review", { go: "watch", root: 1 })) + svRow("repeat", "Subscription review", "List what you pay for every month", svLk("Review", { go: "subs", root: 1 }))
        + svRow("star", "Member discounts", "Kinds of discount to ask about", svLk("Explore", { go: "discounts", root: 1 })) + svRow("scale", "Grocery run", "Compare the prices you found, per unit", svLk("Compare", { go: "grocery", root: 1 }));
    return `<section class="sv-hero"><div class="hc"><p class="sv-eye">Your recorded savings this month</p><h1>${svM(m)}</h1><p>${D.ledger.length ? "Every little saving adds up. Track what you actually saved, not just the offers you found." : "Nothing recorded yet. When you pay less than you would have, record it here and watch it add up."}</p>${svBtn("plus", D.ledger.length ? "Record savings" : "Record your first saving", { act: "record" })}</div></section>`
      + svStats(svStat("up", svM(svYearSaved()), "Recorded savings this year"), svStat("target", String(D.goals.length), "Savings goals"), svStat("bell", String(hits.length), "Targets reached", "warn"), svStat("repeat", svM(svSubsMonthly()), "Monthly subscriptions"))
      + (tip ? `<section class="sv-tip" aria-label="Tip"><span class="ico">${svIc("idea", 24)}</span><p><b>Tip.</b> ${esc(tip[0])}</p><div class="sv-acts">${svLk("Show me", { go: SV_TIPGO[tip[1]] || "help", root: tip[1] !== "record" ? 1 : 0 })}<button type="button" class="sv-lk" data-svact="tipnext">Next tip</button><button type="button" class="sv-lk" data-svact="tipoff">Hide tips</button></div></section>` : "")
      + svGrid(2, svPanel("Monthly savings", svChart(), svLk("Reports", { act: "nav:reports" })), svPanel("Savings to explore", explore, al.length ? svLk("All alerts", { go: "alerts" }) : ""))
      + `<div class="sv-cats">${[["tag", "Deal Finder", "Your offers", "deals"], ["receipt", "Bill Watch", "Review recurring bills", "bills"], ["target", "Savings Goals", "Track progress", "goals"], ["scissors", "Coupons", "Keep coupons", "coupons"]].map(([i, t, s, g]) => `<button type="button" class="sv-cat" data-svact="nav:${g}"><span class="pi">${svIc(i, 24)}</span><span><b>${t}</b><small>${s}</small></span></button>`).join("")}</div>`
      + `<div class="sv-split">${svPanel("Grocery savings", groc.length ? groc.map(o => svRow("tag", o.t, [o.store, svSizeWords(o), svPerWords(svUnitPrice(o))].filter(Boolean).join(" · "), svBadge(svM(o.price), "plain") + svLk("View", { go: `offer:${o.id}` }))).join("") : svEmpty("Add the grocery prices you see, and compare them per unit.", svBtn("plus", "Add an offer", { act: "newx:offer", c: "sec" })), svLk("Compare", { act: "nav:grocery" }))
      + svPanel("Goal progress", (g ? svRow("target", g.t, `${svM(svGoalHave(g))} of ${svM(g.target)}`, svBadge(`${svGoalPct(g)}%`), { go: `goal:${g.id}` }) + svProg(svGoalPct(g)) : svEmpty("Saving up for something? Set a goal and add to it.", svBtn("plus", "Create goal", { act: "newx:goal", c: "sec" })))
        + svCall("Keep offers separate", "An offer you found or a target reached is not a recorded saving until you confirm it."), svLk("Goals", { act: "nav:goals" }))}</div>`;
  },

  deals: () => {
    const D = sv(), cats = ["All", ...SV_CATS.filter(c => D.offers.some(o => o.cat === c))], cur = cats.includes(SV.cat) ? SV.cat : "All", L = D.offers.filter(o => cur === "All" || o.cat === cur).sort((a, b) => (b.seen || "") < (a.seen || "") ? -1 : (b.seen || "") > (a.seen || "") ? 1 : svOff(b) - svOff(a));
    return svHead("Deal Finder", "The offers you saw, side by side. Every price here is one you entered.", svBtn("plus", "Add an offer", { act: "newx:offer" }) + svBtn("scale", "Compare per unit", { act: "nav:grocery", c: "sec" }))
      + (D.offers.length ? svChips(cats.map(c => [c, c]), cur, "cat") + `<div class="sv-cards">${L.map(svOfferCard).join("")}</div>`
        : svPanel("No offers yet", svEmpty("When you see a good price in a store, a flyer or online, add it here. Then compare it with other stores and record what you save.", svBtn("plus", "Add your first offer", { act: "newx:offer" }))))
      + svCall("Price freshness", "Prices change. An offer older than 2 weeks is marked, so check the store's own price before you buy.");
  },

  offer: id => {
    const o = svGet("offers", id); if (!o) return SV_P.deals(); const up = svUnitPrice(o), D = sv(), off = svOff(o), same = D.offers.filter(x => x.id !== o.id && svQ(x.t) === svQ(o.t));
    if (SV.f.dl_qty === undefined) SV.f.dl_qty = "1"; if (!D.lists.some(l => l.id === SV.f.dl_list)) SV.f.dl_list = D.lists[0] ? D.lists[0].id : "";
    const cmp = [o, ...same].map(x => [x, svUnitPrice(x)]), kind = up ? up.kind : "", ok = cmp.filter(([, u]) => u && u.kind === kind).sort((a, b) => a[1].per - b[1].per), low = ok[0] && ok.length > 1 ? ok[0][0].id : "";
    return svHead(o.t, [o.store, o.seen ? `seen ${svAgo(o.seen)}` : ""].filter(Boolean).join(" · "), svBtn("check", "I bought it", { act: `bought:${o.id}` }) + svBtn("edit", "Edit", { go: `edit:offer|${o.id}`, c: "sec" }))
      + svStats(svStat("tag", svM(o.price), "Offer price"), svStat("receipt", svCt(o.was) ? svM(o.was) : "Not entered", "Regular price"), svStat("up", off ? svM(svCt(o.was) - svCt(o.price)) : "$0.00", off ? `If you buy it (${off}% off)` : "If you buy it", "warn"), svStat("scale", up ? svPerWords(up) : "Add a size", "Unit price"))
      + svGrid(2, svPanel("Offer information", svMetric("Store", esc(o.store || "Not entered")) + svMetric("Kind", esc(o.cat || "")) + svMetric("Size", esc(svSizeWords(o) || "Not entered")) + svMetric("Seen", o.seen ? esc(svDay(o.seen)) : "")
          + (o.url ? `<div class="sv-metric"><span>Link</span><a href="${esc(o.url)}" target="_blank" rel="noopener">Open it ${svIc("out", 16)}</a></div>` : "") + (o.note ? `<p class="sv-note">${esc(o.note)}</p>` : "") + svPhotoBox("offer", o.id, o.photo, "A photo of the price tag or flyer")),
        svPanel("Save to shopping list", (D.lists.length ? svField("List", "dl_list", "select", { opts: D.lists.map(l => [l.id, l.t]) }) : `<p class="sv-fine">You have no list yet. Adding makes one called Shopping list.</p>`) + svField("How many", "dl_qty", "num", { max: 3 })
          + svBtn("plus", "Add to list", { act: `tolist:${o.id}` }) + `<div class="sv-acts">${svBtn("bell", "Create price alert", { act: `alertfrom:${o.id}`, c: "sec" })}${svBtn("spark", "Ask about this", { act: `ask:offer|${o.id}`, c: "sec" })}</div>`))
      + svPanel("Compare similar packages", same.length ? svTable(["Store", "Package", "Price", "Price per unit"], cmp.map(([x, u]) => [`<strong>${esc(x.store || "No store")}</strong>${x.id === o.id ? "<small>This offer</small>" : ""}`, esc(svSizeWords(x) || "No size"), svM(x.price), u && u.kind === kind ? `${esc(svPerWords(u))} ${x.id === low ? svBadge("Lowest per unit") : ""}` : `<small>${u ? "A different kind of size" : "Add a size to compare"}</small>`]))
        : svEmpty(`Add “${o.t}” from another store, with the same name, and they line up here.`, svBtn("plus", "Add the same item", { act: "newx:offer", c: "sec", x: "" })))
      + svCall("Keep offers separate", "This offer isn't counted as a saving. When you buy it, tap I bought it and check the numbers before you record it.")
      + `<div class="sv-acts end">${svBtn("trash", "Delete offer", { act: `sure:offer|${o.id}`, c: "red" })}</div>`;
  },

  grocery: () => {
    const D = sv(), G = new Map(); D.offers.forEach(o => { const k = svQ(o.t); if (!G.has(k)) G.set(k, []); G.get(k).push(o); });
    const names = [...G.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])), cur = G.has(SV.gq) ? SV.gq : names[0] ? names[0][0] : "", L = G.get(cur) || [];
    const rows = L.map(o => [o, svUnitPrice(o)]), kinds = {}; rows.forEach(([, u]) => { if (u) kinds[u.kind] = (kinds[u.kind] || 0) + 1; });
    const main = Object.keys(kinds).sort((a, b) => kinds[b] - kinds[a])[0] || "", ok = rows.filter(([, u]) => u && u.kind === main).sort((a, b) => a[1].per - b[1].per), rest = rows.filter(r => !ok.includes(r)), low = ok.length > 1 ? ok[0][0].id : "";
    return svHead("Grocery Compare", "Compare like for like: the price per ounce, per fluid ounce or per item, from the prices you entered.", svBtn("plus", "Add a price", { act: "newx:offer" }))
      + (names.length ? svChips(names.map(([k, L2]) => [k, `${L2[0].t} (${L2.length})`]), cur, "gq")
        + svTable(["Product", "Store", "Package", "Price", "Price per unit"], [...ok, ...rest].map(([o, u]) => [`<button type="button" class="sv-tl" data-svgo="offer:${esc(o.id)}">${esc(o.t)}</button>`, esc(o.store || "No store"), esc(svSizeWords(o) || "No size"), svM(o.price),
          u && u.kind === main ? `<strong>${esc(svPerWords(u))}</strong> ${o.id === low ? svBadge("Lowest per unit") : ""}` : `<small>${u ? "A different kind of size: not compared" : "Add a size to compare"}</small>`]), `Prices for ${L[0] ? L[0].t : ""}`)
        + (ok.length > 1 ? svFine(`The lowest per unit is ${esc(svPerWords(ok[0][1]))} at ${esc(ok[0][0].store || "the first store")}: ${esc(svM(Math.round((ok[ok.length - 1][1].per - ok[0][1].per))))} less per ${main === "c" ? "item" : SV_BASEW[main]} than the highest.`) : svFine("Add the same item from another store, with the same name, to compare."))
        : svPanel("Nothing to compare yet", svEmpty("Add prices for the same item at two stores, with the same name, and they line up here per unit.", svBtn("plus", "Add a price", { act: "newx:offer" }))))
      + svCall("Compare like for like", "Only the same kind of size is compared: weight with weight, liquid with liquid, counts with counts. The prices are the ones you entered, so check them at the store.");
  },

  lists: () => {
    const L = sv().lists;
    return svHead("Shopping Lists", "Plan what to get. An estimated basket is planning only, not a saving.", svBtn("plus", "Create list", { act: "newx:list" }))
      + (L.length ? `<div class="sv-cards">${L.map(l => { const n = l.items.length, k = l.items.filter(i => i.done).length; return `<article class="sv-card"><div class="pi">${svIc("list", 22)}</div><h3>${esc(l.t)}</h3><p>${esc([l.store, l.day ? svShort(l.day) : ""].filter(Boolean).join(" · ") || "Any store")}</p>`
          + `${svBadge(`${k}/${n} checked`, k && k === n ? "" : "plain")}${svProg(n ? k / n * 100 : 0)}<small>Estimated basket ${svM(svListEst(l))}</small>${svBtn("", "Open list", { go: `list:${l.id}`, c: "sec" })}</article>`; }).join("")}</div>`
        : svPanel("No lists yet", svEmpty("Make a list for your next trip to the store. Add items, or add offers from Deal Finder.", svBtn("plus", "Create your first list", { act: "newx:list" }))))
      + svCall("Planning only", "A list's total is an estimate from the prices you typed. Only what you record in Savings Ledger counts as saved.");
  },

  list: id => {
    const l = svGet("lists", id); if (!l) return SV_P.lists(); if (SV.f.li_qty === undefined) SV.f.li_qty = "1";
    const n = l.items.length, k = l.items.filter(i => i.done).length, items = l.items.slice().sort((a, b) => a.done - b.done);
    return svHead(l.t, [l.store, l.day ? `Shopping ${svDay(l.day)}` : ""].filter(Boolean).join(" · ") || "Your list", svBtn("edit", "Edit list", { go: `edit:list|${l.id}`, c: "sec" }) + svBtn("spark", "Ask about this", { act: `ask:list|${l.id}`, c: "sec" }))
      + svStats(svStat("list", String(n), "Items"), svStat("check", String(k), "Checked"), svStat("receipt", svM(svListEst(l)), "Estimated total"), svStat("up", svM(svListPot(l)), "If you buy at the offer prices", "warn"))
      + svPanel("Items", n ? `<ul class="sv-items">${items.map(i => { const o = i.offer ? svGet("offers", i.offer) : null; return `<li class="${i.done ? "done" : ""}"><button type="button" class="sv-tick" role="checkbox" aria-checked="${!!i.done}" data-svact="tick:${l.id}|${i.id}"><span class="box">${i.done ? svIc("check", 18, 3) : ""}</span><span class="t"><strong>${i.qty > 1 ? `${i.qty} × ` : ""}${esc(i.t)}</strong><small>${[svCt(i.est) ? `about ${svM(svCt(i.est) * i.qty)}` : "No price", o ? `from your offer at ${o.store || "a store"}` : ""].filter(Boolean).join(" · ")}</small></span></button>`
          + `<span class="ia">${i.done ? svLk("Record saving", { act: `itemrecord:${l.id}|${i.id}` }) : ""}<button type="button" class="sv-x" data-svact="itemdel:${l.id}|${i.id}" aria-label="Take ${esc(i.t)} off the list">${svIc("x", 18)}</button></span></li>`; }).join("")}</ul>`
          + (k ? `<div class="sv-acts">${svBtn("trash", "Clear checked items", { act: `clearticked:${l.id}`, c: "sec" })}</div>` : "") : svEmpty("Nothing on this list yet. Add the first item below."))
      + svPanel("Add a product", `<div class="sv-fg">${svField("What to get", "li_t", "text", { dl: "names", max: 90, enter: `additem:${l.id}`, ph: "For example, Eggs" })}${svField("How many", "li_qty", "num", { max: 3 })}${svField("Price each, if you know it", "li_est", "money", { enter: `additem:${l.id}` })}</div>`
          + svBtn("plus", "Add to list", { act: `additem:${l.id}` }) + svFine("If the name matches an offer you saved, its price is used."))
      + `<div class="sv-acts end">${svBtn("trash", "Delete list", { act: `sure:list|${l.id}`, c: "red" })}</div>`;
  },

  coupons: () => {
    const D = sv(), C = D.coupons, st = c => svCouponSt(c), wk = addDays(today(), 7), soon = C.filter(c => st(c) === "saved" && svIsD(c.exp) && c.exp <= wk);
    const card = c => `<article class="sv-card sv-coupon ${st(c)}"><div class="pi">${svIc("scissors", 22)}</div><h3>${esc(c.t)}</h3>${svBadge(svCouponVal(c), "blue")}<p>${esc(c.store || "Any store")}${svCt(c.min) ? ` · when you spend ${svM(c.min)}` : ""}</p>`
      + `<small>${st(c) === "used" ? `Used ${esc(svShort(c.used))}` : st(c) === "expired" ? `Ended ${esc(svShort(c.exp))}` : c.exp ? `Ends ${esc(svShort(c.exp))}` : "No end date"}${c.code ? ` · Code ${esc(c.code)}` : ""}</small>`
      + (c.photo ? `<button type="button" class="sv-thumb sm" data-svact="view:${esc(c.photo)}" aria-label="See the coupon photo"><img data-svimg="${esc(c.photo)}" alt="Coupon photo" hidden></button>` : "")
      + `<div class="sv-acts">${st(c) === "used" ? svBtn("refresh", "Not used", { act: `unused:${c.id}`, c: "sec" }) : st(c) === "saved" ? svBtn("check", "Mark used", { act: `used:${c.id}` }) : ""}${svBtn("edit", "Edit", { go: `edit:coupon|${c.id}`, c: "sec" })}</div></article>`;
    const grp = (t, L) => L.length ? `<h2 class="sv-h2">${esc(t)}</h2><div class="sv-cards">${L.map(card).join("")}</div>` : "";
    return svHead("Coupons", "Keep the coupons you have, see when they end, and mark them used.", svBtn("plus", "Save a coupon", { act: "newx:coupon" }))
      + svStats(svStat("scissors", String(C.filter(c => st(c) === "saved").length), "Saved"), svStat("bell", String(soon.length), "Ending in 7 days", "warn"), svStat("check", String(C.filter(c => st(c) === "used").length), "Used"), svStat("x", String(C.filter(c => st(c) === "expired").length), "Ended"))
      + (C.length ? grp("Ready to use", C.filter(c => st(c) === "saved").sort((a, b) => (a.exp || "9") < (b.exp || "9") ? -1 : 1)) + grp("Used", C.filter(c => st(c) === "used")) + grp("Ended", C.filter(c => st(c) === "expired"))
        : svPanel("No coupons yet", svEmpty("Got a coupon in the mail, in a flyer or in an app? Save it here with its end date, or take a photo of it.", svBtn("plus", "Save your first coupon", { act: "newx:coupon" }))))
      + svCall("No redemption integration", "Savings Hub keeps your coupons; you use them at the store. Mark one used and you can record what it saved you.");
  },

  watch: () => {
    const W = sv().watch, hit = W.filter(svHit), seen = W.reduce((n, w) => n + w.hist.length, 0);
    return svHead("Price Alerts", "Set a target price. Each time you see a price, add it, and you'll know when it's at or under your target.", svBtn("plus", "Create price alert", { act: "newx:watch" }))
      + svStats(svStat("bell", String(W.length), "Watched"), svStat("check", String(hit.length), "Targets reached", "warn"), svStat("up", String(W.filter(w => svLast(w) && !svHit(w)).length), "Above target"), svStat("edit", String(seen), "Prices you entered"))
      + (W.length ? svTable(["Item", "Target", "Last seen", "Status", ""], W.map(w => { const l = svLast(w); return [`<strong>${esc(w.t)}</strong><small>${esc(w.store || "Any store")}</small>`, svM(w.target), l ? `${svM(l.p)}<small>${esc(svShort(l.d))}</small>` : "<small>No price yet</small>",
          svHit(w) ? svBadge("Target met") : l ? svBadge("Above target", "warn") : svBadge("Waiting", "plain"), svLk("Open", { go: `alert:${w.id}` })]; }))
        : svPanel("No price alerts yet", svEmpty("Want something when the price is right? Set your target price here.", svBtn("plus", "Create your first alert", { act: "newx:watch" }))))
      + svCall("No live polling", "Savings Hub doesn't check stores. Add the price each time you see it, and the alert tells you when it reaches your target.");
  },

  alert: id => {
    const w = svGet("watch", id); if (!w) return SV_P.watch(); const H = svHist(w), l = H[H.length - 1], lo = H.reduce((m, h) => m == null || svCt(h.p) < m ? svCt(h.p) : m, null);
    if (SV.f.wp_d === undefined) SV.f.wp_d = today();
    return svHead(w.t, [w.store, svHit(w) ? "At or under your target" : ""].filter(Boolean).join(" · ") || "Price alert", svBtn("edit", "Edit", { go: `edit:watch|${w.id}`, c: "sec" }) + svBtn("spark", "Ask about this", { act: `ask:watch|${w.id}`, c: "sec" }))
      + svStats(svStat("target", svM(w.target), "Your target"), svStat("tag", l ? svM(l.p) : "None yet", l ? `Last seen ${svShort(l.d)}` : "Last seen", svHit(w) ? "warn" : ""), svStat("up", lo != null ? svM(lo) : "None yet", "Lowest you saw"), svStat("edit", String(H.length), "Prices you entered"))
      + svGrid(2, svPanel("Update observed price", `<div class="sv-fg">${svField("Price you saw", "wp_p", "money", { enter: `seen:${w.id}` })}${svField("Day", "wp_d", "date", { max: "today" })}</div>` + svBtn("plus", "Save this price", { act: `seen:${w.id}` }) + (w.url ? `<p><a href="${esc(w.url)}" target="_blank" rel="noopener">Open your link ${svIc("out", 16)}</a></p>` : "")),
        svPanel("Prices you saw", H.length ? `<ul class="sv-hist">${H.map((h, i) => [h, i]).reverse().map(([h, i]) => `<li><span>${esc(svDay(h.d))}</span><strong>${svM(h.p)}</strong>${svCt(h.p) <= svCt(w.target) ? svBadge("At target") : ""}<button type="button" class="sv-x" data-svact="seendel:${w.id}|${i}" aria-label="Take off the price of ${esc(svDay(h.d))}">${svIc("x", 18)}</button></li>`).join("")}</ul>` : svEmpty("No prices yet. Add the first one you see.")))
      + (w.note ? svPanel("Note", `<p class="sv-note">${esc(w.note)}</p>`) : "") + `<div class="sv-acts end">${svBtn("trash", "Delete alert", { act: `sure:watch|${w.id}`, c: "red" })}</div>`;
  },

  bills: () => {
    const B = sv().bills, ch = B.map(svBillChange).filter(x => x != null), net = ch.reduce((n, x) => n + x, 0), need = B.filter(b => !b.rev);
    return svHead("Bill Watch", "Your recurring bills, this time and last time. Watch for a bill that creeps up.", svBtn("plus", "Add a bill", { act: "newx:bill" }))
      + svStats(svStat("receipt", svM(svBillsMonthly()), "Monthly bills"), svStat("up", ch.length ? (net > 0 ? "+" : "") + svM(net) : "$0.00", "Net change vs last time", net > 0 ? "alert" : ""), svStat("bell", String(need.length), "Need review", "warn"), svStat("check", String(B.length - need.length), "Reviewed"))
      + (B.length ? svTable(["Bill", "This time", "Last time", "Change", "Next due", "Status", ""], B.map(b => { const c = svBillChange(b), n = svNextOf(b.due, b.every); return [`<strong>${esc(b.t)}</strong><small>${esc(b.cat || "")}</small>`, svM(b.amt), b.prev === "" || b.prev == null ? "<small>Not entered</small>" : svM(b.prev),
          c == null ? "<small>-</small>" : c > 0 ? svBadge(`Up ${svM(c)}`, "alert") : c < 0 ? svBadge(`Down ${svM(-c)}`) : svBadge("Same", "plain"), n ? esc(svShort(n)) : "<small>No date</small>",
          b.rev ? `${svBadge("Reviewed")} <button type="button" class="sv-lk" data-svact="reopen:${b.id}">Reopen</button>` : `${svBadge("Need review", "warn")} <button type="button" class="sv-lk" data-svact="reviewed:${b.id}">Mark reviewed</button>`, svLk("Edit", { go: `edit:bill|${b.id}` })]; }))
        : svPanel("No bills yet", svEmpty("Add the bills you pay, with this time's amount and last time's, and see which ones went up.", svBtn("plus", "Add your first bill", { act: "newx:bill" }))))
      + svCall("Review before changing", "Check your contract before you switch or cancel anything. Savings Hub never connects to a bank or contacts a company.");
  },

  subs: () => {
    const L = sv().subs, act = L.filter(s => s.st !== "ended");
    return svHead("Subscriptions", "What you pay for again and again. Mark one Review to think it over.", svBtn("plus", "Add subscription", { act: "newx:sub" }))
      + svStats(svStat("repeat", svM(svSubsMonthly()), "Monthly active cost"), svStat("up", svM(svSubsMonthly() * 12), "Yearly"), svStat("bell", String(L.filter(s => s.st === "review").length), "Flagged for review", "warn"), svStat("x", String(L.filter(s => s.st === "ended").length), "Ended"))
      + (L.length ? svTable(["Subscription", "Price", "Next payment", "Status", ""], L.slice().sort((a, b) => (a.st === "ended") - (b.st === "ended")).map(s => { const n = s.st === "ended" ? "" : svNextOf(s.next, s.every), S2 = SV_ST[s.st] || SV_ST.active;
          return [`<strong>${esc(s.t)}</strong><small>${esc((SV_EVERY[s.every] || SV_EVERY.month)[0])}</small>`, `${svM(s.amt)}<small>${svM(svPerMonth(s))} a month</small>`, n ? esc(svShort(n)) : `<small>${s.st === "ended" ? `Ended ${esc(svShort(s.ended || ""))}` : "No date"}</small>`, svBadge(S2[0], S2[1]), svLk("Open", { go: `sub:${s.id}` })]; }))
        : svPanel("No subscriptions yet", svEmpty("Streaming, apps, clubs, boxes: list what you pay for, with your own note on how to cancel each one.", svBtn("plus", "Add your first subscription", { act: "newx:sub" }))))
      + svCall("Manual confirmation", `Savings Hub never cancels anything. ${act.length ? "Use your own note on how to cancel, then mark it Ended here." : "Keep your own note on how to cancel each one."}`);
  },

  sub: id => {
    const s = svGet("subs", id); if (!s) return SV_P.subs(); const n = s.st === "ended" ? "" : svNextOf(s.next, s.every);
    return svHead(s.t, `${svM(s.amt)} · ${(SV_EVERY[s.every] || SV_EVERY.month)[0].toLowerCase()}`, svBtn("edit", "Edit", { go: `edit:sub|${s.id}`, c: "sec" }) + svBtn("spark", "Ask about this", { act: `ask:sub|${s.id}`, c: "sec" }))
      + svStats(svStat("repeat", svM(s.amt), "Price"), svStat("cal", svM(svPerMonth(s)), "A month"), svStat("up", svM(svPerMonth(s) * 12), "A year"), svStat("bell", n ? svShort(n) : s.st === "ended" ? "Ended" : "No date", "Next payment", "warn"))
      + svPanel("Status", `<div class="sv-seg" role="group" aria-label="Status">${Object.entries(SV_ST).map(([k, v]) => `<button type="button" class="${s.st === k ? "on" : ""}" aria-pressed="${s.st === k}" data-svact="substate:${s.id}|${k}">${esc(v[0])}</button>`).join("")}</div>`
        + svFine(s.st === "review" ? "It stays on your Alerts page until you decide." : s.st === "ended" ? `You marked it ended${s.ended ? ` on ${esc(svDay(s.ended))}` : ""}.` : "Active: it renews on its own."))
      + svPanel("How to cancel", (s.how ? `<p class="sv-how">${esc(s.how)}</p>` : svEmpty("No note yet. Write down how to cancel it while you remember: where to click, who to call, by what day.", svBtn("edit", "Add your note", { go: `edit:sub|${s.id}`, c: "sec" })))
        + (s.url ? `<p><a class="sv-btn sec" href="${esc(s.url)}" target="_blank" rel="noopener">${svIc("out", 20)}<span>Open where you manage it</span></a></p>` : "") + svFine("Your own note. Savings Hub never cancels anything for you."))
      + (s.note ? svPanel("Note", `<p class="sv-note">${esc(s.note)}</p>`) : "") + `<div class="sv-acts end">${svBtn("trash", "Delete", { act: `sure:sub|${s.id}`, c: "red" })}</div>`;
  },

  goals: () => {
    const G = sv().goals, have = G.reduce((n, g) => n + svGoalHave(g), 0), need = G.reduce((n, g) => n + svCt(g.target), 0);
    return svHead("Savings Goals", "Put money aside for the things you want, and watch each goal fill up.", svBtn("plus", "Create goal", { act: "newx:goal" }))
      + svStats(svStat("target", String(G.length), "Goals"), svStat("coins", svM(have), "Set aside so far"), svStat("up", svM(need), "Goal amounts"), svStat("check", String(G.filter(g => svGoalPct(g) >= 100).length), "Reached", "warn"))
      + (G.length ? `<div class="sv-cards">${G.map(g => `<article class="sv-card"><div class="pi">${svIc("target", 22)}</div><h3>${esc(g.t)}</h3>${svBadge(`${svGoalPct(g)}%`, svGoalPct(g) >= 100 ? "" : "plain")}<p>${svM(svGoalHave(g))} of ${svM(g.target)}</p>${svProg(svGoalPct(g))}<small>${g.by ? `By ${esc(svDay(g.by))}` : "No date"}</small>${svBtn("", "Open goal", { go: `goal:${g.id}`, c: "sec" })}</article>`).join("")}</div>`
        : svPanel("No goals yet", svEmpty("Saving for new tires, a trip or a rainy day? Make a goal and add to it as you go.", svBtn("plus", "Create your first goal", { act: "newx:goal" }))))
      + svCall("Planning only", "Money you set aside for a goal is kept apart from your recorded savings, so nothing is counted twice.");
  },

  goal: id => {
    const g = svGet("goals", id); if (!g) return SV_P.goals(); const have = svGoalHave(g), left = Math.max(0, svCt(g.target) - have); if (SV.f.ga_d === undefined) SV.f.ga_d = today();
    const per = g.by && left && g.by > today() ? Math.ceil(left / Math.max(1, Math.round((parseDay(g.by) - parseDay(today())) / (7 * 864e5)))) : 0;
    return svHead(g.t, g.by ? `Reach it by ${svDay(g.by)}` : "Your goal", svBtn("edit", "Edit", { go: `edit:goal|${g.id}`, c: "sec" }) + svBtn("spark", "Ask about this", { act: `ask:goal|${g.id}`, c: "sec" }))
      + svStats(svStat("target", svM(g.target), "Goal"), svStat("coins", svM(have), "Set aside"), svStat("up", svM(left), "Still to go", "warn"), svStat("cal", per ? svM(per) : "-", per ? "A week to make it in time" : "A week"))
      + svPanel(`${svGoalPct(g)}% there`, svProg(svGoalPct(g)) + (svGoalPct(g) >= 100 ? svFine("You reached it. Well done!") : ""))
      + svGrid(2, svPanel("Add money set aside", `<div class="sv-fg">${svField("Amount", "ga_amt", "money", { enter: `addgoal:${g.id}` })}${svField("Day", "ga_d", "date", { max: "today" })}</div>${svField("Note, if you like", "ga_note", "text", { max: 120 })}` + svBtn("plus", "Add it", { act: `addgoal:${g.id}` })),
        svPanel("What you put in", g.adds.length ? `<ul class="sv-hist">${g.adds.slice().sort((a, b) => a.d < b.d ? 1 : -1).map(a => `<li><span>${esc(svDay(a.d))}${a.note ? `<small>${esc(a.note)}</small>` : ""}</span><strong>${svM(a.amt)}</strong><button type="button" class="sv-x" data-svact="adddel:${g.id}|${a.id}" aria-label="Take off ${esc(svM(a.amt))} from ${esc(svDay(a.d))}">${svIc("x", 18)}</button></li>`).join("")}</ul>` : svEmpty("Nothing yet. Add the first amount you set aside.")))
      + svCall("Planning only", "Money you set aside is not a saving. It shows here, not in your recorded savings.") + `<div class="sv-acts end">${svBtn("trash", "Delete goal", { act: `sure:goal|${g.id}`, c: "red" })}</div>`;
  },

  discounts: () => {
    const D = sv(), mine = D.disc, has = k => mine.some(x => x.kind === k && x.from === "kind");
    return svHead("Discounts", "Kinds of discount worth asking about, and the ones you already have.", svBtn("plus", "Add your own", { act: "newx:disc" }))
      + svPanel("Your discounts", mine.length ? mine.map(x => svRow("star", x.t, [x.where, x.need ? `Show: ${x.need}` : ""].filter(Boolean).join(" · ") || (SV_DISC.find(k => k[0] === x.kind) || ["", "", "Ask where you shop."])[2], svLk("Edit", { go: `edit:disc|${x.id}` }))).join("")
        : svEmpty("Nothing saved yet. Save a kind below, or add one you have."))
      + `<h2 class="sv-h2">Kinds to ask about</h2><div class="sv-cards">${SV_DISC.map(([k, t, s]) => `<article class="sv-card"><div class="pi">${svIc("star", 22)}</div><h3>${esc(t)}</h3><p>${esc(s)}</p>${has(k) ? svBtn("x", "Remove saved kind", { act: `dropdisc:${k}`, c: "sec" }) : svBtn("plus", "Save to my discounts", { act: `keepdisc:${k}`, c: "sec" })}</article>`).join("")}</div>`
      + svCall("Not a verified directory", "These are kinds of discount many places offer, not a promise. The store's own rule decides: ask before you pay.");
  },

  cashback: () => {
    const C = sv().cash;
    return svHead("Cashback", "Rewards and cashback you're waiting for, kept apart until you really get them.", svBtn("plus", "Track a reward", { act: "newx:cash" }))
      + svStats(svStat("coins", svM(svCashSum("pending")), "Pending", "warn"), svStat("check", svM(svCashSum("confirmed")), "Confirmed"), svStat("list", String(C.length), "Records"), svStat("ledger", String(C.filter(c => c.led).length), "Added to recorded savings"))
      + (C.length ? svTable(["From", "Amount", "Earned", "Expected", "Status", ""], C.slice().sort((a, b) => (a.st === "confirmed") - (b.st === "confirmed")).map(c => [`<strong>${esc(c.t)}</strong>${c.note ? `<small>${esc(c.note)}</small>` : ""}`, svM(c.amt), c.d ? esc(svShort(c.d)) : "<small>-</small>", c.exp ? esc(svShort(c.exp)) : "<small>-</small>",
          c.st === "confirmed" ? `${svBadge("Confirmed")}${c.led ? "<small>In your savings</small>" : ""} <button type="button" class="sv-lk" data-svact="pending:${c.id}">Back to pending</button>` : `${svBadge("Pending", "warn")} <button type="button" class="sv-lk" data-svact="confirm:${c.id}">Mark confirmed</button>`, svLk("Edit", { go: `edit:cash|${c.id}` })]))
        : svPanel("No rewards yet", svEmpty("Waiting for cashback, a rebate or store rewards? Track it here until it arrives.", svBtn("plus", "Track your first reward", { act: "newx:cash" }))))
      + svCall("Two numbers, kept apart", "A pending reward is not a saving. When you have it, mark it confirmed and choose whether to add it to your recorded savings, once.");
  },

  ledger: () => {
    const D = sv(), L = D.ledger.slice().sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : (b.at || 0) - (a.at || 0));
    return svHead("Savings Ledger", "Every saving you recorded, line by line.", svBtn("plus", "Record savings", { act: "record" }) + svBtn("chart", "View reports", { act: "nav:reports", c: "sec" }))
      + svStats(svStat("up", svM(svMonthSaved()), "This month"), svStat("coins", svM(svYearSaved()), "This year"), svStat("list", String(L.length), "Records"), svStat("photo", String(L.filter(x => x.photo).length), "With a receipt photo"))
      + (L.length ? svTable(["Date", "Item", "Would have paid", "Paid", "Saved", ""], L.map(x => [esc(svShort(x.d)), `<strong>${esc(x.t)}</strong><small>${esc([x.store, (SV_HOW.find(h => h[0] === x.how) || ["", ""])[1]].filter(Boolean).join(" · "))}</small>`, svM(x.ref), svM(x.paid), `<strong class="sv-pos">${svM(svSaved(x))}</strong>`, svLk("Edit", { go: `edit:ledger|${x.id}` })]))
        : svPanel("Record your first saving", svEmpty("Paid less than the regular price? Used a coupon? Found it cheaper at another store? Record it here: the price you would have paid, and the price you paid.", svBtn("plus", "Record savings", { act: "record" }))))
      + svCall("What counts?", "Only actual savings. A sale you didn't use, a lower advertised price, a goal contribution or an unconfirmed reward does not count.");
  },

  edit: arg => {
    const [kind, id] = String(arg || "").split("|"), K = SV_KIND[kind]; if (!K) return SV_P.home(); const r = id ? svGet(K.list, id) : null; if (id && !r) return SV_P[K.back] ? SV_P[K.back]("") : SV_P.home();
    const subs = { offer: "A price you saw in a store, a flyer or online.", list: "A list for your next shopping trip.", coupon: "A coupon you have. Add its end date and you'll be reminded.", watch: "Something you want, and the price you'd pay for it.",
      bill: "A bill you pay. Last time's amount shows whether it went up.", sub: "Something you pay for again and again.", goal: "Something you're saving up for.", disc: "A discount you have, or want to remember to ask for.",
      cash: "A reward or cashback you're waiting for.", ledger: "Only a real saving: the price you would have paid, and the price you paid." };
    const F = K.fields.filter(([, , , o]) => !(o.only === "new" && r) && !(o.when && !o.when(SV.f)));
    const pid = r ? r.photo : SV.f.photo;
    return svHead(K.t[id ? 1 : 0], subs[kind] || "")
      + `<form class="sv-panel sv-form" onsubmit="return false" novalidate><div class="sv-fg">${F.map(([k, l, type, o]) => svField(l, k, type, { ...o, live: kind === "ledger" && (k === "ref" || k === "paid") ? "saving" : "", full: o.full })).join("")}</div>`
      + (kind === "ledger" ? `<p class="sv-live" id="svLiveSave" role="status">${(() => { const a = svC(SV.f.ref), b = svC(SV.f.paid); return a > 0 && b != null && !isNaN(b) && b < a ? `You saved ${svM(a - b)}` : "Type both prices to see the saving"; })()}</p>` : "")
      + (K.photo ? svPhotoBox(kind, id || "", pid, K.photo) : "")
      + `<div class="sv-formacts">${svBtn("check", kind === "ledger" && !id ? "Record it" : "Save", { act: `save:${kind}|${id || ""}` })}${svBtn("", "Cancel", { go: "back", c: "sec" })}${r ? svBtn("trash", "Delete", { act: `sure:${kind}|${id}`, c: "red" }) : ""}</div></form>`
      + (kind === "ledger" ? svCall("No double counting", "Record each saving once. If you already added this one from a coupon or a reward, it's in your ledger.") : kind === "offer" ? svCall("Price freshness", "Write down the day you saw the price. Prices change, so check the store's own price before you buy.") : "");
  },

  reports: () => {
    const D = sv(), y = today().slice(0, 4), L = svLedIn(y), byCat = {}, byHow = {}; L.forEach(x => { byCat[x.cat || "Other"] = (byCat[x.cat || "Other"] || 0) + svSaved(x); const h = (SV_HOW.find(z => z[0] === x.how) || SV_HOW[SV_HOW.length - 1])[1]; byHow[h] = (byHow[h] || 0) + svSaved(x); });
    const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]), hows = Object.entries(byHow).sort((a, b) => b[1] - a[1]), set = D.goals.reduce((n, g) => n + g.adds.filter(a => a.d.startsWith(y)).reduce((m, a) => m + svCt(a.amt), 0), 0), big = L.slice().sort((a, b) => svSaved(b) - svSaved(a))[0];
    return svHead("Reports", `What you recorded in ${y}, from your own ledger.`, svBtn("down", "Save a spreadsheet", { act: "csv", c: "sec" }) + svBtn("print", "Print", { act: "print", c: "sec" }))
      + svStats(svStat("up", svM(svMonthSaved()), "This month"), svStat("coins", svM(svYearSaved()), "This year"), svStat("list", String(L.length), "Records this year"), svStat("target", svM(set), "Set aside for goals (not savings)"))
      + svPanel("Monthly savings", svChart())
      + svGrid(2, svPanel("By kind, this year", cats.length ? svBars(cats, cats[0][1]) : svEmpty("Record a saving and it shows here.")), svPanel("How you saved, this year", hows.length ? svBars(hows, hows[0][1]) : svEmpty("Record a saving and it shows here.")))
      + svPanel("Report checks", svRow("photo", "Savings without a receipt photo", `${D.ledger.filter(x => !x.photo).length} of ${D.ledger.length}`) + svRow("cal", "Savings this month", String(svLedIn(today().slice(0, 7)).length)) + (big ? svRow("star", "Biggest saving this year", `${big.t}: ${svM(svSaved(big))}`, "", { go: `edit:ledger|${big.id}` }) : "") + svRow("coins", "Rewards still pending (not counted)", svM(svCashSum("pending"))))
      + svCall("Keep documentation", "A receipt photo backs up each saving. The spreadsheet has every line, for your own records.");
  },

  settings: () => {
    const k = textSize(), s = sv().set, L = typeof aiLeft === "function" && typeof aiOn === "function" && aiOn() ? aiLeft() : null, sw = (t, on, act, sub = "") => `<button type="button" class="sv-sw" role="switch" aria-checked="${!!on}" data-svact="${esc(act)}"><span class="t">${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ""}</span><u>${on ? "On" : "Off"}</u><em></em></button>`;
    return svHead("Settings", "Make Savings Hub yours.")
      + svPanel("Word size", `<div class="sv-seg three" role="group" aria-label="Word size">${[["1", "Normal", ""], ["2", "Bigger", "big"], ["3", "Biggest", "max"]].map(([n, w, v]) => `<button type="button" class="${k === v ? "on" : ""}" aria-pressed="${k === v}" data-svact="size:${n}" style="font-size:${[1.05, 1.2, 1.38][n - 1]}rem">${w}</button>`).join("")}</div>`)
      + svPanel("Reminders", sw("Bills before they're due", s.remBills, "rem:remBills", "2 days before, and on the day") + sw("Subscriptions before they renew", s.remSubs, "rem:remSubs", "3 days before") + sw("Coupons before they end", s.remCoupons, "rem:remCoupons", "2 days before")
        + svRow("bell", "Phone reminders", S.remind && S.remind.on ? "On" : "Off. Turn on so your phone can remind you", "", { act: "remind" }) + sw("Tips on Overview", s.tips, "tips", "One small tip a day"))
      + svPanel("Your data", svRow("refresh", "Back up", S.sync && S.sync.on ? "On, to your own Google account" : "Off. Turn on to keep a copy in your own Google account", "", { act: "backup" }) + svRow("down", "Save a spreadsheet of your savings", "", "", { act: "csv", chev: false })
        + svRow("copy", "Export everything", "One file you keep", "", { act: "export", chev: false }) + svRow("shield", "Privacy", "What stays on this phone", "", { go: "privacy" }) + svRow("cal", "Calendar, calculator and notes", "Your tools", "", { act: "tools:cal" }))
      + svPanel("Help and sharing", svRow("spark", "AI answers", !L ? "The AI helper is off" : typeof L.n === "number" ? `${L.n} left` : "On", "", { go: "ask" }) + svRow("help", "Help", "", "", { go: "help" }) + svRow("star", "What's new", "", "", { go: "new" })
        + svRow("flag", "Report a problem", "", "", { act: "tell:bug", chev: false }) + svRow("idea", "Send an idea", "", "", { act: "tell:idea", chev: false })
        + svRow("send", "Share this app", "Send Savings Hub to a friend", "", { act: "share", chev: false }) + svRow("hubs", "Send an app to someone", `All ${svApps().length || 17} of our apps`, "", { go: "send-app" }) + svRow("gear", "More settings", "Your name, reminders, backup, the AI helper", "", { act: "engine" }))
      + `<button type="button" class="sv-alink" data-svact="update">${typeof verSay === "function" ? verSay() : `Version ${esc(VERSION)}`}. Check for updates</button>` + `<div class="sv-acts end">${svBtn("trash", "Erase everything", { act: "erase", c: "red" })}</div>`;
  },

  alerts: () => { const A = svAlerts();
    return svHead("Alerts", "What needs a look, from your own entries.") + svPanel(A.length ? `${A.length} to look at` : "All clear", A.length ? A.map(x => svRow(x.i, x.t, x.sub, svBadge(x.b[0], x.b[1]), { go: x.go })).join("") : svEmpty("Nothing needs you right now. Targets met, renewals, bills due and coupons ending show here."))
      + svCall("From your own entries", "Alerts are worked out on this phone from what you entered. Savings Hub doesn't watch stores. Your phone reminds you when reminders are on in Settings."); },

  search: q => {
    const raw = String(q || SV.f.q || "").trim(), s = raw.toLowerCase(), R = s.length < 2 ? [] : svIndex().filter(x => (x[0] + " " + x[2]).toLowerCase().includes(s)), groups = {};
    R.forEach(x => { (groups[x[3]] = groups[x[3]] || []).push(x); });
    const ic = { Page: "chev", Offer: "tag", List: "list", Coupon: "scissors", "Price alert": "bell", Bill: "receipt", Subscription: "repeat", Goal: "target", Discount: "star", Reward: "coins", Saving: "ledger" };
    if (SV.f.q === undefined || (raw && SV.f.q !== raw)) SV.f.q = raw;
    return svHead("Search results", raw ? `Matches for “${raw}”` : "Search your offers, lists, coupons, bills and savings.")
      + `<div class="sv-search sv-psearch"><div class="sv-box"><span class="lead">${svIc("search", 22)}</span><input id="sv_q" data-svf="q" type="search" data-svhint data-sventer="search" placeholder="Search your savings" aria-label="Search your savings" autocomplete="off" enterkeyhint="search"></div><ul class="sv-hints"></ul></div>${svBtn("search", "Search", { act: "search" })}`
      + (raw.length >= 2 ? (R.length ? Object.entries(groups).map(([g, L]) => svPanel(g === "Page" ? "Pages" : `${g}s`, L.slice(0, 30).map(([t, go, more]) => svRow(ic[g] || "chev", t, g === "Page" ? "" : more.slice(0, 80), "", { go })).join(""))).join("") : svPanel("No matches", svEmpty("Nothing matches. Try a shorter word."))) : "");
  },

  more: () => { const tile = (g, i, t, o = {}) => `<button type="button" class="sv-cat"${svAt({ act: o.act || `nav:${g}`, go: o.go })}><span class="pi">${svIc(i, 24)}</span><span><b>${esc(t)}</b>${o.sub ? `<small>${esc(o.sub)}</small>` : ""}</span></button>`;
    return svHead("More", "Everything in Savings Hub.")
      + `<h2 class="sv-h2">Shop smart</h2><div class="sv-cats">${tile("grocery", "scale", "Grocery Compare")}${tile("coupons", "scissors", "Coupons")}${tile("watch", "bell", "Price Alerts")}${tile("deals", "tag", "Deal Finder")}</div>`
      + `<h2 class="sv-h2">Recurring costs</h2><div class="sv-cats">${tile("bills", "receipt", "Bill Watch")}${tile("subs", "repeat", "Subscriptions")}${tile("goals", "target", "Savings Goals")}</div>`
      + `<h2 class="sv-h2">Rewards</h2><div class="sv-cats">${tile("discounts", "star", "Discounts")}${tile("cashback", "coins", "Cashback")}</div>`
      + `<h2 class="sv-h2">Your savings</h2><div class="sv-cats">${tile("ledger", "ledger", "Savings Ledger")}${tile("", "plus", "Record savings", { act: "record" })}${tile("reports", "chart", "Reports")}${tile("", "bell", "Alerts", { act: "bell" })}</div>`
      + `<h2 class="sv-h2">Tools</h2><div class="sv-cats">${tile("", "cal", "Calendar", { act: "tools:cal" })}${tile("", "calc", "Calculator", { act: "tools:calc" })}${tile("", "note", "Notes", { act: "tools:notes" })}${tile("", "spark", "Ask", { act: "ask" })}</div>`
      + svPanel("Settings and help", svRow("gear", "Settings", "Word size, reminders, backup", "", { act: "nav:settings" }) + svRow("help", "Help", "", "", { go: "help" }) + svRow("star", "What's new", "", "", { go: "new" }) + svRow("send", "Share this app", "Send Savings Hub to a friend", "", { act: "share", chev: false })
        + svRow("hubs", "Send an app to someone", "All of our apps", "", { go: "send-app" }) + svRow("shield", "Privacy", "", "", { go: "privacy" })); },

  help: () => svHead("Help", "Questions people ask.")
    + svPanel("Questions", [["Where do the prices come from?", "From you. Savings Hub doesn't read store prices, coupons or cashback sites. You type a price or take a photo, and it compares them for you."],
      ["What counts as a saving?", "Only money you really didn't spend: the price you would have paid, minus the price you paid. Offers, price targets, goals and pending rewards are kept apart."],
      ["Can it cancel a subscription for me?", "No. Keep your own note on how to cancel. Savings Hub reminds you before it renews and keeps your note handy."],
      ["Does it connect to my bank?", "No, never. Your bills and subscriptions are what you type in."],
      ["How does Grocery Compare work?", "Give the same item the same name at each store, with its size. It works out the price per ounce, per fluid ounce or per item and shows the lowest."],
      ["Who sees what I type?", "Only you. It stays on this phone. A backup goes to your own Google account, only if you turn it on."]].map(([q, a]) => `<details class="sv-q"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join(""))
    + svPanel("Tips", `<ol class="sv-tips">${SV_TIPS.map(t => `<li>${esc(t[0])}</li>`).join("")}</ol>`)
    + svPanel("More help", svRow("star", "What's new", "", "", { go: "new" }) + svRow("flag", "Report a problem", "", "", { act: "tell:bug", chev: false }) + svRow("idea", "Send an idea", "", "", { act: "tell:idea", chev: false }) + svRow("shield", "Privacy", "", "", { go: "privacy" })),

  new: () => { const L = Object.entries(typeof NOTES !== "undefined" && NOTES || {}).flatMap(([v, n]) => (Array.isArray(n) ? n : [n]).map(x => String(x)).filter(x => /Savings Hub:/.test(x)).map(x => [v, x.replace(/^.*?Savings Hub:\s*/, "")])).slice(0, 12);
    return svHead("What's new", typeof VERSION !== "undefined" ? `Version ${VERSION}` : "") + (typeof UPDATE !== "undefined" && UPDATE ? svBtn("refresh", "Get the new one", { act: "update" }) : svPanel("You have the newest one", svFine(`${typeof verSay === "function" ? verSay() : ""}`)))
      + (L.length ? svPanel("New in Savings Hub", L.map(([v, x]) => svRow("check", x, `Version ${v}`)).join("")) : svPanel("New in Savings Hub", svEmpty("This is the first one. New things will show here."))); },

  "send-app": () => { const L = svApps(); return svHead("Send an app", "Send one of our apps to someone, or the whole list.") + svBtn("send", "Send the whole list", { act: "sendall" })
      + `<div class="sv-panel sv-applist">${L.map(a => `<button type="button" class="sv-row tap app" data-svact="sendapp:${esc(a.id)}"><img class="sv-ap" src="${esc(a.pic)}" alt="" loading="lazy"><span class="grow"><strong>${esc(a.name)}</strong><small>${esc(a.line)}</small></span><em class="send">Send</em></button>`).join("")}</div>`
      + (L.length ? "" : svPanel("The list needs the internet", svFine("Try again in a minute."))); },

  privacy: () => svHead("Privacy", "What you type stays on this phone.")
    + svPanel("Your information", svRow("lock", "Everything stays on this phone", "No account, no ads, nothing sold") + svRow("photo", "Photos stay on this phone", "Never in the backup, never sent") + svRow("shield", "No bank, no store accounts", "We never ask for a bank number, a card number or a password")
      + svRow("spark", "Ask sends one thing", "Only what you chose to ask about, when the AI helper is on") + svRow("copy", "Export everything", "One file you keep", "", { act: "export", chev: false }) + svRow("down", "Save a spreadsheet of your savings", "", "", { act: "csv", chev: false })
      + `<a class="sv-row tap" href="privacy.html" target="_blank" rel="noopener"><span class="ico">${svIc("note", 22)}</span><span class="grow"><strong>Read the privacy page</strong></span><span class="chev">${svIc("out", 18)}</span></a>`)
    + `<div class="sv-acts end">${svBtn("trash", "Erase everything", { act: "erase", c: "red" })}</div>` + svFine("Erase asks first and offers you a copy. It deletes your Savings Hub information and photos from this phone."),

  ask: () => {
    const on = typeof aiOn === "function" && aiOn(), A = SV.ask, K = A && SV_KIND[A.k], r = K && svGet(K.list, A.id), name = r ? r.t : "";
    const chips = !r ? ["How do I compare unit prices?", "What's a good way to cut my bills?", "How do I know a sale is real?"]
      : A.k === "offer" ? ["Is this a good price per unit?", "What should I check before I buy it?"] : A.k === "sub" ? ["Is this worth keeping?", "What should I ask before I cancel?"] : A.k === "bill" ? ["Why might this bill have gone up?", "What can I ask to lower it?"]
      : A.k === "goal" ? ["How much should I put aside each week?", "How can I reach this sooner?"] : A.k === "coupon" ? ["Can I use this with a sale?", "What should I watch for in the fine print?"] : ["What should I know about this?"];
    return svHead("Ask", r ? `About: ${name}` : "Ask in plain words.")
      + (r ? svPanel("You're asking about", svRow({ offer: "tag", coupon: "scissors", watch: "bell", bill: "receipt", sub: "repeat", goal: "target", ledger: "ledger", cash: "coins", disc: "star", list: "list" }[A.k] || "spark", name, "Only this one thing is sent. Nothing else you typed, and no photos."), `<button type="button" class="sv-lk" data-svact="askclear">Ask about something else</button>`)
        : svPanel("Pick something to ask about", svFine("Open an offer, a coupon, a bill or a goal and tap Ask about this. Or ask a general question here: nothing you typed is sent with it.")))
      + `<div class="sv-chips">${chips.map(q => `<button type="button" class="sv-chip" data-svact="askq:${esc(q)}">${esc(q)}</button>`).join("")}</div>`
      + svPanel("Your question", svField("Ask a question", "ask", "area", { rows: 2, max: 300, ph: "Type or say a question" }) + svBtn("send", "Ask", { act: "asknow" }))
      + (on ? "" : svPanel("The AI helper is off", svFine("Turn it on in Settings, AI helper.") + svBtn("gear", "Open Settings", { act: "engine", c: "sec" })))
      + svFine("Answers can be wrong. Check prices and rules with the store or the company.");
  },
};

// ------------------------------------------------------------ the popups
const SV_POPS = { sure: "Delete it?", dup: "Already recorded?", billdown: "Your bill went down", subend: "Subscription ended", cashled: "Add it to your savings?", usedask: "Coupon used", photo: "Photo" };
const svPopName = k => SV_POPS[k] || "Savings Hub";
function svPopHtml(P) {
  const no = svBtn("x", "No, go back", { act: "close", c: "sec" }), later = svBtn("", "Not now", { act: "close", c: "sec" });
  if (P.k === "sure") { const [k, id] = String(P.v || "").split("|"), K = SV_KIND[k], r = K && svGet(K.list, id); const what = { offer: "this offer", list: "this list and its items", coupon: "this coupon", watch: "this price alert and its prices", bill: "this bill", sub: "this subscription and your note", goal: "this goal and what you put in", disc: "this discount", cash: "this reward", ledger: "this saving" }[k] || "it";
    return `<h2>Delete ${esc(what)}?</h2><p>${esc(r ? r.t : "")}${k === "cash" && r && r.led ? ". The saving you recorded from it stays in your ledger." : ""}</p><p class="sv-fine">You can undo it for a few seconds.</p>${svBtn("trash", "Yes, delete it", { act: `del:${k}|${id}`, c: "red" })}${no}`; }
  if (P.k === "dup") return "<h2>Already recorded?</h2><p>A saving with the same day, item and prices is already in your ledger. Recording it again would count it twice.</p>" + svBtn("ledger", "See my ledger", { act: "close", go: "ledger", c: "sec" }) + svBtn("check", "It's another one: record it", { act: "dupok" }) + no;
  if (P.k === "billdown") { const b = svGet("bills", P.v); if (!b) return later; const d = svCt(P.old) - svCt(b.amt);
    return `<h2>Your bill went down</h2><p>${esc(b.t)}: ${svM(P.old)} before, ${svM(b.amt)} now. That's ${svM(d)} less.</p><p class="sv-fine">Record it as a saving only if you lowered it yourself (a new plan, a better rate). Check the numbers first.</p>` + svBtn("plus", "Record the saving", { act: `billrecord:${b.id}` }) + later; }
  if (P.k === "subend") { const s = svGet("subs", P.v); if (!s) return later;
    return `<h2>Subscription ended</h2><p>${esc(s.t)}: ${svM(s.amt)} ${(SV_EVERY[s.every] || SV_EVERY.month)[2]} you no longer pay.</p><p class="sv-fine">When the next payment would have come, record it as a saving. Savings Hub doesn't count it by itself.</p>` + svBtn("plus", "Record a saving now", { act: `subrecord:${s.id}` }) + later; }
  if (P.k === "cashled") { const c = svGet("cash", P.v); if (!c) return later;
    return `<h2>Add it to your savings?</h2><p>${esc(c.t)}: ${svM(c.amt)}, confirmed. Add it to your recorded savings once, or keep it apart.</p>` + svBtn("plus", "Yes, add it once", { act: `cashled:${c.id}` }) + svBtn("", "No, keep it apart", { act: "close", c: "sec" }); }
  if (P.k === "usedask") { const c = svGet("coupons", P.v); if (!c) return later;
    return `<h2>Coupon used</h2><p>${esc(c.t)}: ${esc(svCouponVal(c))}. Want to record what it saved you? You type the prices from your receipt.</p>` + svBtn("plus", "Record the saving", { act: `couponrecord:${c.id}` }) + later; }
  if (P.k === "photo") return `<h2>Photo</h2><div class="sv-big"><img data-svimg="${esc(P.v)}" alt="Your photo" hidden></div>` + svBtn("check", "Close", { act: "close" });
  return svBtn("check", "OK", { act: "close" });
}
// What Print prints: this year's recorded savings, line by line, with the total
function svReportHtml() {
  const y = today().slice(0, 4), L = svLedIn(y).slice().sort((a, b) => a.d < b.d ? -1 : 1);
  return `<p>Recorded savings in ${esc(y)}: <b>${svM(svSumSaved(L))}</b> (${L.length} records). Printed ${esc(svDay(today()))}.</p><table><tr><th>Date</th><th>Item</th><th>Store</th><th class="n">Would have paid</th><th class="n">Paid</th><th class="n">Saved</th></tr>`
    + L.map(x => `<tr><td>${esc(x.d)}</td><td>${esc(x.t)}</td><td>${esc(x.store || "")}</td><td class="n">${svM(x.ref)}</td><td class="n">${svM(x.paid)}</td><td class="n">${svM(svSaved(x))}</td></tr>`).join("") + "</table><p>Every line was recorded by hand in Savings Hub.</p>";
}
// v2.35 the free month: its line sits at the top of the home page (npTrialHtml, ui.js; empty once paid, in the Play build or when prices are off)
if (typeof SV_P !== "undefined" && SV_P.home) { const npHome = SV_P.home; SV_P.home = (...a) => (typeof npTrialHtml === "function" ? npTrialHtml() : "") + npHome(...a); }
