/* SAVE AS: collection.js · LOCATION: C:/MarvelApps/dayhub/collection.js
 * COLLECTION HUB (app #13; Scott 11/26 "add app for coollections ro be saved tracked and shared", 11/27 his concept + design board:
 * docs/collectionhub_design_2026-11-27/, then "yes but we will charge for it cause need storage for pics and ai for values").
 * Runs at /collectionhub/ with window.DH_MODE = "collection". "Collect it. Track it. Value it."
 * PAGES: Welcome · Home (total estimated value, items, invested, gain / loss, categories, value trend, recent additions) · Snap & Value
 * (photo -> the AI helper suggests what it is + a rough range -> the person checks every field) · My Collections (search, categories,
 * sort) · Item Details (photos, grade, cert #, cost, estimate + where it came from, value history, research links, grading, sell) ·
 * Edit Item · Values (totals, per category, most valuable) · Should I Get It Graded? · Sell It Through UseMart · Insurance Report ·
 * What You Collect · More. Bottom bar: Home, Scan, Collection, Values, More.
 * RULES (the concept's, kept):
 *  - Values are labeled by where they came from: "Your estimate", "AI estimate - not sold-price evidence", or a sale price the person
 *    typed. An asking price is never shown as a value. Real sold-price evidence comes from a licensed source later (PriceCharting /
 *    PCGS / GoCollect - prices + terms are Scott's call); until then "Research sold prices" links out (eBay sold listings, PriceCharting,
 *    Heritage auction archives) and the person types what they found.
 *  - The AI helper only suggests. Nothing is saved from its reading alone: the person checks every field first.
 *  - Unknown stays unknown ("Not valued yet") - never a made-up number.
 *  - Data and photos stay on this phone (S.cl in the normal backup; photos in IndexedDB "collectionhub.photos"). Where an item is kept
 *    is never sent to the AI helper.
 * THE PRICE (Scott 11/27 "we will charge for it"): 30 days free from setup, then PLAN.COLLECTION_MONTHLY on Whop, like Job Hub. Nothing
 * locks and nothing is sold until PLAN.COLLECTION_CHECKOUT_URL exists (the price + Whop product wait for Scott's yes); never in the Play
 * app (STORE_MODE). Snap & Value scans are capped per month on this phone (CL_SCAN_CAP) - each is one AI call (relay task "cscan").
 * Loaded after ships.js, before basics.js / ui.js (collection mode). Every top-level name is cl / CL.
 */
"use strict";
const CL_CATS = [
  ["coins", "Coins & Currency", "🪙", "Mint / country", "Mint mark / variety", "e.g. MS 64, VF 30"],
  ["comics", "Comic Books", "📚", "Publisher", "Issue #", "e.g. CGC 8.0"],
  ["cards", "Trading Cards", "🃏", "Brand / set", "Card # / parallel", "e.g. PSA 9"],
  ["games", "Video Games", "🎮", "Platform", "Edition / region", "e.g. CIB, sealed, loose"],
  ["toys", "Toys & Figures", "🧸", "Brand", "Line / wave", "e.g. mint in box"],
  ["watches", "Watches", "⌚", "Brand", "Model / reference", "e.g. excellent, box + papers"],
  ["jewelry", "Jewelry", "💍", "Maker", "Metal / stones", "e.g. 14k, appraised"],
  ["vinyl", "Vinyl & Music", "💿", "Artist", "Pressing / label", "e.g. VG+, NM"],
  ["antiques", "Antiques & More", "🏺", "Maker", "Model / period", "e.g. excellent, small chip"]];
const CL_NAV = [["home", "home", "Home"], ["scan", "camera", "Scan"], ["list", "layers", "Collection"], ["values", "chart", "Values"], ["more", "menu", "More"]];
const CL_TABS = { scan: "Snap & Value", list: "My Collections", item: "Item Details", edit: "Edit Item", values: "Values", grade: "Should I Get It Graded?",
  sell: "Sell It Through UseMart", report: "Insurance Report", prefs: "What You Collect", more: "More" };
const CL_ASKS = ["What's my most valuable piece?", "Which items haven't I valued yet?", "How much have I spent on comics?", "What should I get graded first?"];
const CL_SCAN_CAP = 60;             // Snap & Value scans a month on this phone (each one = one AI call; the relay has its own daily caps)
const CL_USEMART = "https://usemart.net/";
let CL_OPEN = false, CL_TAB = "list", CL_STACK = [], CL_MSG = "", CL_CUR = "", CL_Q = "", CL_CAT = "all", CL_SORT = "new", CL_ARM = "", CL_DRAFT = null,
  CL_BUSY = false, CL_HSKIP = 0, CL_HPUSH = 0, CL_GRADE = null;
const CL_IMG = {};                  // photo id -> data URL, once read from IndexedDB
if (typeof document !== "undefined" && typeof MODE !== "undefined" && MODE === "collection") document.body.classList.add("clapp");

// ------------------------------------------------------------ the data (S.cl) and small helpers
const clTxt = (v, n = 80) => String(v == null ? "" : v).trim().slice(0, n);
const clNum = v => { const n = Number(String(v == null ? "" : v).replace(/[$,\s]/g, "")); return isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0; };
const clIsD = v => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const clPl = (n, w) => `${n.toLocaleString()} ${w}${n === 1 ? "" : "s"}`;
const clCat = id => CL_CATS.find(c => c[0] === id) || CL_CATS[CL_CATS.length - 1];
const clMoney = n => "$" + Math.round(Number(n) || 0).toLocaleString("en-US");
const clMoney2 = n => typeof money === "function" ? money(n) : "$" + (Number(n) || 0).toFixed(2);
function cl() {
  if (!S.cl || typeof S.cl !== "object" || Array.isArray(S.cl)) S.cl = {};
  const C = S.cl, o = v => v && typeof v === "object" && !Array.isArray(v);
  // A backup file or Drive copy is outside data: shapes and numbers are checked before they reach the page.
  if (!o(C.items)) C.items = {};
  if (!Array.isArray(C.cats)) C.cats = []; C.cats = C.cats.filter(k => CL_CATS.some(c => c[0] === k)).slice(0, 9);
  if (!o(C.scans)) C.scans = {};
  if (!clIsD(C.setupDay)) C.setupDay = "";
  for (const [k, it] of Object.entries(C.items)) {
    if (!o(it) || !clTxt(it.t)) { delete C.items[k]; continue; }
    it.id = k; it.t = clTxt(it.t, 90); if (!CL_CATS.some(c => c[0] === it.cat)) it.cat = "antiques";
    for (const f of ["year", "maker", "ed", "grade", "cert", "where", "keep"]) it[f] = clTxt(it[f], f === "keep" || f === "where" ? 60 : 40);
    it.notes = clTxt(it.notes, 600); it.cost = clNum(it.cost); it.ins = clNum(it.ins); if (!clIsD(it.bought)) it.bought = "";
    if (!Array.isArray(it.ph)) it.ph = []; it.ph = it.ph.filter(x => typeof x === "string" && /^[a-z0-9]{8,20}$/.test(x)).slice(0, 6);
    if (!Array.isArray(it.vals)) it.vals = [];
    it.vals = it.vals.filter(v => o(v) && clIsD(v.d) && (clNum(v.lo) || clNum(v.hi))).map(v => ({ d: v.d, lo: clNum(v.lo) || clNum(v.hi), hi: Math.max(clNum(v.hi), clNum(v.lo)),
      src: ["me", "ai", "sold"].includes(v.src) ? v.src : "me", note: clTxt(v.note, 120) })).slice(-40);
    if (!Number.isFinite(it.at)) it.at = 0;
  }
  return C;
}
const clSet = () => !!(S.cl && S.cl.setup);
const clItems = () => Object.values(cl().items);
const clItem = id => cl().items[id] || null;
const clLast = it => (it.vals && it.vals.length ? it.vals[it.vals.length - 1] : null);
const clMid = v => (v ? (v.lo + v.hi) / 2 : 0);
const clVal = it => clMid(clLast(it));
const clSrcWord = s => s === "ai" ? "AI estimate - not sold-price evidence" : s === "sold" ? "Sold for (you typed it)" : "Your estimate";
const clRange = v => !v ? "Not valued yet" : v.lo === v.hi ? clMoney(v.lo) : `${clMoney(v.lo)} – ${clMoney(v.hi)}`;
const clYm = () => today().slice(0, 7);
const clScansLeft = () => Math.max(0, CL_SCAN_CAP - (Number(cl().scans[clYm()]) || 0));
function clTotals(list) {
  let value = 0, invested = 0, vBoth = 0, cBoth = 0, unvalued = 0;
  for (const it of list) { const v = clVal(it); value += v; invested += it.cost; if (v && it.cost) { vBoth += v; cBoth += it.cost; } if (!v) unvalued++; }
  const gain = vBoth - cBoth, pct = cBoth ? Math.round(gain / cBoth * 1000) / 10 : null;
  return { value, invested, gain, pct, unvalued, n: list.length };
}

// ------------------------------------------------------------ THE PRICE: 30 days free, then the monthly plan (once it exists)
const clSells = () => typeof collectionPass === "function" && collectionPass() && !(typeof STORE_MODE !== "undefined" && STORE_MODE) && !!(typeof PLAN !== "undefined" && PLAN.COLLECTION_CHECKOUT_URL);
function clTrial() { const C = S.cl || {}, days = (typeof PLAN !== "undefined" && PLAN.COLLECTION_TRIAL_DAYS) || 30, used = clIsD(C.setupDay) ? Math.max(0, -daysUntil(C.setupDay)) : 0;
  return { paid: typeof isPro === "function" && isPro(), left: Math.max(0, days - used) }; }
const clPaused = () => clSells() && clSet() && (t => !t.paid && !t.left)(clTrial());
function clLockHtml() {
  const T = clTotals(clItems()), price = esc(String(PLAN.COLLECTION_MONTHLY || "").replace("/month", ""));
  return `<section class="hub-lock cl-lock" aria-label="Collection Hub - keep your collection working">
    <div class="cl-lbrand">${clLogo()}<b>COLLECTION HUB</b><small>by Marvel Corp</small></div>
    <h2>Keep your collection <span class="g">working.</span></h2><p class="cl-lsub">Your free month has ended.</p>
    ${T.n ? `<div class="cl-lmonth"><span><b>${T.n.toLocaleString()}</b><small>${T.n === 1 ? "item" : "items"} tracked</small></span><span><b>${clMoney(T.value)}</b><small>estimated value</small></span></div>` : ""}
    <p class="cl-lpitch">Snap & Value, value tracking, insurance reports and your photos for just <b>${price}</b> a month.</p>
    <div class="cl-lprice"><b>${price}</b><span>/month</span><small>Cancel anytime</small></div>
    <a class="hl-buy" href="${esc(PLAN.COLLECTION_CHECKOUT_URL)}" target="_blank" rel="noopener">Keep Collection Hub working for me</a>
    <button class="hl-link" data-open="sheet">Already subscribed? Restore access</button>
    <button class="hl-link" data-data="export">Save or export my information</button>
    <p class="cl-lsafe">${clIco("lock")}<span>Your collection and photos stay on this device.</span></p></section>`;
}
function clTrialHtml() {
  if (!clSells() || !clSet()) return "";
  const T = clTrial(); if (T.paid || !T.left) return "";
  return `<div class="cl-trialbar">${clIco("star")}<span class="grow"><b>Free for ${T.left} more day${T.left === 1 ? "" : "s"}</b><small>Then ${esc(PLAN.COLLECTION_MONTHLY)}, cancel any time.</small></span><button class="cl-link" data-open="sheet">Already subscribed?</button></div>`;
}

// ------------------------------------------------------------ photos (this phone's own IndexedDB: collectionhub.photos)
let CL_DB = null;
const clDb = () => CL_DB || (CL_DB = new Promise((ok, no) => { const r = indexedDB.open("collectionhub.photos", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("pics"); r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); CL_DB = null; }; ok(r.result); }; r.onerror = () => { CL_DB = null; no(r.error); }; }));
const clIdb = async (mode, fn) => { const db = await clDb(); return new Promise((ok, no) => { const t = db.transaction("pics", mode), s = t.objectStore("pics"), r = fn(s);
  t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error || new Error("not saved")); }); };   // abort = a full phone
async function clShrink(file, max) {
  const url = URL.createObjectURL(file);
  try { const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("that isn't a photo")); i.src = url; });
    const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", .85);
  } finally { URL.revokeObjectURL(url); }
}
async function clPhotoPut(data) { const id = uid() + uid(); await clIdb("readwrite", s => s.put(data, id)); CL_IMG[id] = data; return id; }
const clPhotoDel = id => { if (!id) return; delete CL_IMG[id]; try { clIdb("readwrite", s => s.delete(id)).catch(() => {}); } catch (e) { /* private mode */ } };
async function clPaint(root) {
  if (typeof document === "undefined") return;
  for (const im of (root || document).querySelectorAll("img[data-climg]")) {
    const id = im.dataset.climg; if (!id || im.dataset.cldone === id) continue;
    try { const d = CL_IMG[id] || (CL_IMG[id] = await clIdb("readonly", s => s.get(id))); if (d) { im.src = d; im.dataset.cldone = id; const p = im.closest(".cl-thumb"); if (p) p.classList.add("has"); } } catch (e) { /* the drawn icon stays */ }
  }
}
const clThumb = (it, cls = "") => `<span class="cl-thumb ${cls}"><i aria-hidden="true">${clCat(it.cat)[2]}</i>${it.ph && it.ph[0] ? `<img data-climg="${esc(it.ph[0])}" alt="">` : ""}</span>`;

// ------------------------------------------------------------ the look: icons, brand, value ring
const CL_I = {
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>', camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="4"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>', chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', plus: '<path d="M12 5v14M5 12h14"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>', file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>', tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', edit: '<path d="M4 20h4l11-11-4-4L4 16z"/>', star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1"/><path d="M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
  print: '<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2"/><rect x="6" y="14" width="12" height="7"/>', lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  scale: '<path d="M12 3v18M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z"/>', spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>' };
const clIco = (n, cls = "") => `<svg class="cl-i ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CL_I[n] || ""}</svg>`;
const clLogo = () => `<svg class="cl-logo" viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="clLg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe58a"/><stop offset="1" stop-color="#d79a22"/></linearGradient></defs>
  <path d="M20 4l15 8-15 8-15-8z" fill="url(#clLg)"/><path d="M5 19l15 8 15-8" fill="none" stroke="url(#clLg)" stroke-width="3"/><path d="M5 26l15 8 15-8" fill="none" stroke="url(#clLg)" stroke-width="3" opacity=".7"/></svg>`;
const clBrand = () => `<span class="cl-brand">${clLogo()}<span class="cl-bt"><b>COLLECTION <span class="g">HUB</span></b><small>by Marvel Corp</small></span></span>`;
function clTrendSvg() {
  // The person's own value entries month by month (each item's latest value on or before the month's end). Nothing made up.
  const ends = []; for (let i = 5; i >= 0; i--) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i + 1); d.setDate(0); ends.push(ymd(d)); }
  const pts = ends.map(e => clItems().reduce((s, it) => { const v = (it.vals || []).filter(x => x.d <= e).pop(); return s + clMid(v); }, 0));
  const have = pts.filter(x => x > 0).length;
  if (have < 2) return `<p class="cl-hint">Your value trend fills in as you value pieces over the months.</p>`;
  const mx = Math.max(...pts), mn = Math.min(...pts.filter(x => x > 0)), span = Math.max(1, mx - mn), W = 300, H = 70;
  const f0 = pts.findIndex(x => x > 0), xy = pts.map((v, i) => [Math.round(i * (W / 5)), Math.round(H - 8 - (v - mn) / span * (H - 16))]).slice(f0);   // the line starts at the first month with a value
  // The % is like for like: only pieces that already had a value at the line's start, then vs now - adding pieces is not a gain.
  const e0 = ends[f0], had = clItems().map(it => [(it.vals || []).filter(x => x.d <= e0).pop(), clLast(it)]).filter(([a]) => a);
  const then = had.reduce((s, [a]) => s + clMid(a), 0), now = had.reduce((s, [, b]) => s + clMid(b), 0), ch = then ? Math.round((now - then) / then * 1000) / 10 : 0;
  const last = pts[pts.length - 1], mon = new Date(e0 + "T12:00:00").toLocaleDateString("en-US", { month: "short" });
  return `<div class="cl-trend"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="Collection value over the last 6 months"><polyline points="${xy.map(p => p.join(",")).join(" ")}" fill="none" stroke="#39e07a" stroke-width="3"/>${xy.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="#39e07a"/>`).join("")}</svg>
    <span class="cl-trendlab"><b>${clMoney(last)}</b><small class="${ch >= 0 ? "up" : "down"}">${ch >= 0 ? "+" : ""}${ch}% on pieces valued since ${esc(mon)}</small></span></div>`;
}

// ------------------------------------------------------------ sheet + navigation (Job Hub's pattern)
function clSheet() {
  let el = document.getElementById("clSheet");
  if (!el) { el = document.createElement("div"); el.id = "clSheet"; el.className = "sheet hidden"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); document.body.appendChild(el); }
  return el;
}
function clReset() { CL_MSG = ""; CL_ARM = ""; }
function hideCl(fromPop) {
  const el = document.getElementById("clSheet"); if (el) el.classList.add("hidden"); CL_OPEN = false; CL_STACK = []; clReset(); clNavEnsure();
  if (!fromPop && CL_HPUSH) { CL_HPUSH = 0; CL_HSKIP++; try { history.back(); } catch (e) { CL_HSKIP = 0; } }
}
function showCl(tab, push) {
  if (clPaused()) { if (CL_OPEN) hideCl(true); if (typeof render === "function") render(); return; }
  const el = clSheet(), old = el.querySelector(".sheet-body"), same = CL_OPEN && (!tab || tab === CL_TAB), keep = same && old ? old.scrollTop : 0;
  if (tab && tab !== CL_TAB && push !== false && CL_OPEN) CL_STACK.push(CL_TAB);
  if (tab) CL_TAB = tab; if (!CL_OPEN) clHist(); CL_OPEN = true;
  el.setAttribute("aria-label", CL_TABS[CL_TAB] || "Collection Hub");
  el.innerHTML = `<div class="sheet-body cl-sheet cl-t-${CL_TAB}">${clHeadHtml()}<div class="cl-pane">${clPane()}</div><p class="fine cl-msg" id="clMsg">${CL_MSG ? "⚠️ " + esc(CL_MSG) : ""}</p>
    <nav class="cl-tabs" aria-label="Collection Hub">${clNavHtml(CL_TAB)}</nav></div>`;
  el.classList.remove("hidden");
  if (keep) { const b = el.querySelector(".sheet-body"); b.style.animation = "none"; b.scrollTop = keep; }
  clPaint(el);
}
function clHeadHtml() {
  const roots = ["scan", "list", "values", "more"];
  const left = CL_STACK.length ? `<button class="cl-ib" data-clback="1" aria-label="Back">${clIco("back")}</button>`
    : roots.includes(CL_TAB) ? `<span class="cl-ib ghost" aria-hidden="true"></span>` : `<button class="cl-ib" data-clclose="1" aria-label="Back to Home">${clIco("back")}</button>`;
  return `<div class="cl-head">${left}<h2 class="cl-title">${esc(CL_TABS[CL_TAB] || "Collection Hub")}</h2><span class="cl-ib ghost" aria-hidden="true"></span></div>`;
}
const clNavFor = tab => ["scan", "list", "values", "more"].includes(tab) ? tab : ["item", "edit", "grade", "sell"].includes(tab) ? (CL_STACK.includes("values") ? "values" : CL_STACK.includes("scan") ? "scan" : "list")
  : tab === "report" ? "values" : tab === "prefs" ? "more" : "home";
function clNavHtml(on) {
  return CL_NAV.map(([k, i, l]) => `<button class="${clNavFor(on) === k ? "on" : ""}" ${k === "home" ? 'data-clclose="1"' : `data-cltab="${k}" data-clroot="1"`}
    aria-current="${clNavFor(on) === k ? "page" : "false"}">${clIco(i)}<span>${l}</span></button>`).join("");
}
function clNavEnsure() {
  if (typeof document === "undefined") return;
  document.body.classList.toggle("cl", clSet());
  let n = document.getElementById("clNav");
  if (!clSet()) { if (n) n.remove(); return; }
  if (!n) { n = document.createElement("nav"); n.id = "clNav"; n.className = "cl-nav"; n.setAttribute("aria-label", "Collection Hub"); document.body.appendChild(n); }
  n.innerHTML = clNavHtml(CL_OPEN ? CL_TAB : "home");
}
function clPane() {
  const P = { scan: clScanHtml, list: clListHtml, item: clItemHtml, edit: clEditHtml, values: clValuesHtml, grade: clGradeHtml, sell: clSellHtml,
    report: clReportHtml, prefs: clPrefsHtml, more: clMoreHtml };
  return (P[CL_TAB] || clListHtml)();
}
function clBack() { if (CL_STACK.length) { clReset(); showCl(CL_STACK.pop(), false); } else hideCl(); }
function clHist() { try { history.pushState({ cl: 1 }, ""); CL_HPUSH = 1; } catch (e) { /* the back arrow still works */ } }
if (typeof window !== "undefined") window.addEventListener("popstate", () => {
  if (typeof MODE === "undefined" || MODE !== "collection") return;
  if (CL_HSKIP) { CL_HSKIP--; return; }
  if (!CL_OPEN) return;
  CL_HPUSH = 0;
  if (CL_STACK.length) { clBack(); clHist(); } else hideCl(true);
});

// ------------------------------------------------------------ WELCOME
const clCatChecks = (on, name = "cats") => `<div class="cl-catpick">${CL_CATS.map(([k, n, e]) => `<label class="cl-chk"><input type="checkbox" name="${name}" value="${k}" ${on.includes(k) ? "checked" : ""}><span>${e} ${esc(n)}</span></label>`).join("")}</div>`;
function clSetupHtml() {
  clNavEnsure(); if (CL_OPEN) hideCl();
  if (typeof document !== "undefined") document.body.classList.add("clapp");
  return `<section class="card cl-home cl-hello" aria-label="Welcome to Collection Hub">
    <div class="cl-top">${clBrand()}</div>
    <div class="cl-hero"><h1>Collect it.<br>Track it.<br><span class="g">Value it.</span></h1>
      <p>Coins, comics, cards, games, toys, watches, jewelry, vinyl and antiques - every piece, what you paid, what it's worth and where the proof is.</p></div>
    <form class="cl-panel" data-clsetup="1"><h3>What do you collect?</h3>${clCatChecks(cl().cats)}
      <button class="cl-cta">${clIco("star")} Start my collection</button></form>
    <div class="cl-feats"><span>${clIco("camera")}<b>Snap &amp;<br>Value</b></span><span>${clIco("trend")}<b>Track<br>Value</b></span><span>${clIco("shield")}<b>Insure &amp;<br>Export</b></span></div>
    <p class="fine cl-center">Everything stays on this phone. Values are always labeled - yours, the AI helper's guess, or a real sale.</p></section>`;
}

// ------------------------------------------------------------ HOME: My Collection
function clDashHtml() {
  clNavEnsure();
  if (typeof document !== "undefined") { document.body.classList.add("clapp"); setTimeout(() => clPaint(document.getElementById("cards")), 0); }
  const L = clItems(), T = clTotals(L), mine = cl().cats.length ? cl().cats : CL_CATS.map(c => c[0]);
  const byCat = k => L.filter(it => it.cat === k), recent = L.slice().sort((a, b) => b.at - a.at).slice(0, 3);
  const tiles = mine.slice(0, 5).map(k => { const c = clCat(k), n = byCat(k).length;
    return `<button class="cl-tile" data-clcatgo="${k}"><span class="cl-te">${c[2]}</span><b>${esc(k.charAt(0).toUpperCase() + k.slice(1))}</b><small>${clPl(n, "item")}</small></button>`; }).join("")   // Coins, Comics, Cards, Games...
    + `<button class="cl-tile" data-cltab="prefs"><span class="cl-te">🧰</span><b>More</b><small>${CL_CATS.length - Math.min(5, mine.length)} more kinds</small></button>`;
  return `<section class="card cl-home" aria-label="My Collection">
    <div class="cl-top"><button class="cl-ib" data-cltab="more" aria-label="More">${clIco("menu")}</button>${clBrand()}<button class="cl-ib" data-cltab="scan" aria-label="Snap &amp; Value">${clIco("camera")}</button></div>
    ${clTrialHtml()}
    <div class="cl-total"><small>TOTAL ESTIMATED VALUE</small><b>${clMoney(T.value)}</b>${T.unvalued ? `<span>${clPl(T.unvalued, "piece")} not valued yet</span>` : ""}</div>
    <div class="cl-stats"><span>${clIco("layers")}<b>${T.n.toLocaleString()}</b><small>${T.n === 1 ? "Item" : "Items"}</small></span>
      <span>${clIco("tag")}<b>${clMoney(T.invested)}</b><small>Invested</small></span>
      <span>${clIco("trend")}<b class="${T.pct == null ? "" : T.pct >= 0 ? "up" : "down"}">${T.pct == null ? "–" : (T.pct >= 0 ? "+" : "") + T.pct + "%"}</b><small>${T.pct == null ? "Gain / loss" : T.pct >= 0 ? "Value gain" : "Value loss"}</small></span></div>
    <div class="cl-tiles">${tiles}</div>
    <div class="cl-box"><h3>Collection Value Trend</h3>${clTrendSvg()}</div>
    <div class="cl-box"><h3>Recent Additions ${L.length ? `<button class="cl-link" data-cltab="list" data-clroot="1">View all ›</button>` : ""}</h3>
      ${recent.length ? recent.map(it => clRowHtml(it)).join("") : `<p class="cl-hint">Nothing here yet. Tap <b>Scan</b> to snap your first piece, or add one by hand.</p>`}
      <div class="cl-btns"><button class="cl-cta" data-cltab="scan">${clIco("camera")} Snap &amp; Value</button><button class="cl-ghost" data-cladd="1">${clIco("plus")} Add by hand</button></div></div>
  </section>`;
}
function clRowHtml(it) {
  const v = clLast(it);
  return `<button class="cl-row" data-clitem="${esc(it.id)}">${clThumb(it)}<span class="grow"><b>${esc(it.t)}</b><small>${esc([clCat(it.cat)[1], it.grade].filter(Boolean).join(" · "))}</small></span>
    <span class="cl-rv"><b>${v ? clMoney(clMid(v)) : "–"}</b><small>${v ? (v.src === "ai" ? "AI est." : v.src === "sold" ? "sold" : "your est.") : "not valued"}</small></span></button>`;
}

// ------------------------------------------------------------ SNAP & VALUE
function clScanHtml() {
  const left = clScansLeft(), ai = typeof aiOn === "function" && aiOn();
  return `<div class="cl-panel cl-scanp"><h3>Scan Your Item</h3><p class="cl-hint">Take a photo of a coin, comic, card or any collectible. ${ai ? "The AI helper suggests what it is and a rough value; you check every detail before anything is saved." : "Then fill in the details yourself."}</p>
    <form data-clsnap="1"><label class="cl-snap"><input type="file" name="photo" accept="image/*" capture="environment" hidden><span class="cl-frame"><i>${clIco("camera")}</i><b>Tap to take a photo</b><small>or choose one</small></span></label>
      <label class="field">What kind of item? <select name="cat"><option value="">Let the AI decide</option>${CL_CATS.map(([k, n, e]) => `<option value="${k}">${e} ${esc(n)}</option>`).join("")}</select></label>
      <button class="cl-cta" ${CL_BUSY ? "disabled" : ""}>${CL_BUSY ? "Looking at your photo…" : ai && left ? `${clIco("spark")} Identify &amp; Value` : `${clIco("plus")} Add the details`}</button></form>
    <p class="fine">${ai ? `${clPl(left, "scan")} left this month on this phone.` : esc(clAiMissing())} AI values are a starting guess, never sold-price evidence.</p></div>`;
}
const clAiMissing = () => typeof STORE_MODE !== "undefined" && STORE_MODE ? "Snap & Value's AI helper isn't on for this phone - you can still add every detail yourself."
  : "Snap & Value's AI helper isn't on for this phone yet - you can still add every detail yourself.";
async function clSnap(file, catHint) {
  CL_BUSY = true; showCl("scan", false);
  let img = "";
  try { img = await clShrink(file, 1024); } catch (e) { CL_BUSY = false; CL_MSG = e.message || "That photo couldn't be read"; showCl("scan", false); return; }
  const draft = { img, f: { cat: catHint || "" }, ai: null };
  if (typeof aiOn === "function" && aiOn() && clScansLeft() > 0 && typeof aiCall === "function") {
    try {
      const j = await aiCall("cscan", `Category hint: ${catHint ? clCat(catHint)[1] : "unknown"}. Categories: ${CL_CATS.map(c => c[0] + " = " + c[1]).join("; ")}.`, undefined, { image: img.split(",")[1] });
      const C = cl(); C.scans[clYm()] = (Number(C.scans[clYm()]) || 0) + 1; save();
      const a = typeof aiJSON === "function" ? aiJSON(j.text) : null;
      if (a) draft.ai = clAiFields(a, catHint), draft.f = { ...draft.ai.f };
    } catch (e) { CL_MSG = "The AI helper couldn't read that photo (" + (e.message || "try again") + ") - fill in the details yourself."; }
  }
  CL_BUSY = false; CL_DRAFT = draft; CL_CUR = ""; showCl("edit");
}
function clAiFields(a, catHint) {       // the AI's reading, cleaned: never trusted as-is (the edit form shows every field)
  const cat = CL_CATS.some(c => c[0] === a.category) ? a.category : catHint || "antiques";
  const lo = clNum(a.low), hi = Math.max(clNum(a.high), lo);
  return { f: { cat, t: clTxt(a.name, 90), year: clTxt(a.year, 12), maker: clTxt(a.maker, 40), ed: clTxt(a.edition, 40), grade: clTxt(a.grade, 40) },
    lo, hi: hi || lo, conf: ["high", "medium", "low"].includes(a.confidence) ? a.confidence : "low", note: clTxt(a.note, 160), search: clTxt(a.search, 80) };
}

// ------------------------------------------------------------ MY COLLECTIONS (list)
function clFiltered() {
  const q = CL_Q.toLowerCase();
  let L = clItems().filter(it => (CL_CAT === "all" || it.cat === CL_CAT) && (!q || [it.t, it.year, it.maker, it.ed, it.grade, it.cert, it.notes].join(" ").toLowerCase().includes(q)));
  L.sort(CL_SORT === "value" ? (a, b) => clVal(b) - clVal(a) : CL_SORT === "name" ? (a, b) => a.t.localeCompare(b.t) : (a, b) => b.at - a.at);
  return L;
}
function clListHtml() {
  const all = clItems(), L = clFiltered();
  const cats = CL_CATS.filter(c => all.some(it => it.cat === c[0]));
  const tiles = CL_CATS.map(([k, n, e]) => { const its = all.filter(it => it.cat === k); if (!its.length && !cl().cats.includes(k)) return "";
    return `<button class="cl-ctile ${CL_CAT === k ? "on" : ""}" data-clcat="${k}"><span class="cl-te">${e}</span><b>${esc(n)}</b><small>${clPl(its.length, "item")}</small><em>${clMoney(clTotals(its).value)}</em></button>`; }).join("");
  return `<form class="cl-search" data-clsearch="1"><label class="cl-inp">${clIco("search")}<input name="q" value="${esc(CL_Q)}" placeholder="Search your collection..." aria-label="Search your collection"></label><button class="cl-ghost">Search</button></form>
    <div class="cl-ctiles">${tiles || `<p class="cl-hint">Pick what you collect under More → What You Collect.</p>`}</div>
    <div class="cl-chips"><button class="cl-chip ${CL_CAT === "all" ? "on" : ""}" data-clcat="all">All (${all.length})</button>${cats.map(c => `<button class="cl-chip ${CL_CAT === c[0] ? "on" : ""}" data-clcat="${c[0]}">${c[2]} ${all.filter(it => it.cat === c[0]).length}</button>`).join("")}
      <select class="cl-sort" data-clsortsel="1" aria-label="Sort"><option value="new" ${CL_SORT === "new" ? "selected" : ""}>Newest</option><option value="value" ${CL_SORT === "value" ? "selected" : ""}>Most valuable</option><option value="name" ${CL_SORT === "name" ? "selected" : ""}>A to Z</option></select></div>
    <div class="cl-list">${L.length ? L.map(clRowHtml).join("") : `<p class="cl-hint">${all.length ? "Nothing matches that search." : "No pieces yet - snap your first one."}</p>`}</div>
    <div class="cl-btns"><button class="cl-cta" data-cltab="scan">${clIco("camera")} Snap &amp; Value</button><button class="cl-ghost" data-cladd="1">${clIco("plus")} Add by hand</button></div>
    <div class="cl-btns three"><button class="cl-ghost" data-cltab="report">${clIco("shield")} Insurance Report</button><button class="cl-ghost" data-clcsv="1">${clIco("file")} Export Inventory</button><button class="cl-ghost" data-cltab="values" data-clroot="1">${clIco("chart")} Value Summary</button></div>`;
}

// ------------------------------------------------------------ ITEM DETAILS
function clResearch(it) {
  const q = encodeURIComponent([it.year, it.t, it.ed, it.grade].filter(Boolean).join(" ").slice(0, 90));
  return [["eBay sold listings", `https://www.ebay.com/sch/i.html?_nkw=${q}&LH_Sold=1&LH_Complete=1`], ["PriceCharting", `https://www.pricecharting.com/search-products?q=${q}&type=prices`],
    ["Heritage auction archives", `https://www.ha.com/c/search-results.zx?N=0&Ntt=${q}`]];
}
function clItemHtml() {
  const it = clItem(CL_CUR); if (!it) return `<p class="cl-hint">That piece isn't here any more.</p>`;
  const c = clCat(it.cat), v = clLast(it), gain = v && it.cost ? clMid(v) - it.cost : null;
  const field = (l, x) => x ? `<div class="cl-kv"><small>${esc(l)}</small><b>${esc(x)}</b></div>` : "";
  return `<div class="cl-itemtop"><div class="cl-photos">${it.ph.length ? it.ph.map(p => `<span class="cl-thumb big"><i>${c[2]}</i><img data-climg="${esc(p)}" alt="${esc(it.t)}"></span>`).join("") : `<span class="cl-thumb big"><i>${c[2]}</i></span>`}</div>
      <div class="cl-itemhd"><h2>${esc(it.t)}</h2><small>${c[2]} ${esc(c[1])}</small>${it.grade ? `<span class="cl-pill">Grade: ${esc(it.grade)}</span>` : ""}${it.cost ? `<p>My cost: <b>${clMoney2(it.cost)}</b></p>` : ""}</div></div>
    <div class="cl-est ${v && v.src === "ai" ? "ai" : ""}"><small>${v ? esc(clSrcWord(v.src)) : "Estimated value"}</small><b>${clRange(v)}</b>${v ? `<span>${esc(prettyD(v.d))}${gain != null ? ` · <em class="${gain >= 0 ? "up" : "down"}">${gain >= 0 ? "+" : "−"}${clMoney(Math.abs(gain))} vs cost</em>` : ""}</span>` : ""}</div>
    ${v && v.src === "ai" ? `<p class="fine cl-warn">An AI helper's guess from your photo - check real sold prices before you buy, sell or insure.</p>` : ""}
    <div class="cl-box"><h3>Details</h3><div class="cl-kvs">${field("Year", it.year)}${field(c[3], it.maker)}${field(c[4], it.ed)}${field("Certification #", it.cert)}${field("Bought", it.bought ? prettyD(it.bought) : "")}${field("Bought from", it.where)}${field("Insured for", it.ins ? clMoney2(it.ins) : "")}${field("Kept at", it.keep)}</div>
      ${it.notes ? `<p class="cl-notes">${esc(it.notes)}</p>` : ""}</div>
    <div class="cl-box"><h3>Value History</h3>${it.vals.length ? `<div class="cl-hist">${it.vals.slice().reverse().map(x => `<div><span>${esc(prettyD(x.d))}</span><b>${clRange(x)}</b><small>${esc(x.src === "ai" ? "AI estimate" : x.src === "sold" ? "Sold" : "Your estimate")}${x.note ? " · " + esc(x.note) : ""}</small></div>`).join("")}</div>` : `<p class="cl-hint">No values yet.</p>`}
      <form class="cl-addval" data-claddval="${esc(it.id)}"><input name="lo" inputmode="decimal" placeholder="Low $" aria-label="Low value"><input name="hi" inputmode="decimal" placeholder="High $" aria-label="High value">
        <select name="src" aria-label="Where this value came from"><option value="me">My estimate</option><option value="sold">A real sale I found</option></select><button class="cl-ghost">Add</button></form></div>
    <div class="cl-box"><h3>Research Sold Prices</h3><p class="cl-hint">Look at what pieces like this actually SOLD for (not asking prices), then add the value above.</p>
      <div class="cl-links">${clResearch(it).map(([n, u]) => `<a class="cl-ghost" href="${esc(u)}" target="_blank" rel="noopener">${clIco("link")} ${esc(n)}</a>`).join("")}</div></div>
    <div class="cl-btns"><button class="cl-ghost" data-clgrade="${esc(it.id)}">${clIco("scale")} Should I get it graded?</button><button class="cl-ghost" data-clsell="${esc(it.id)}">${clIco("tag")} Sell it through UseMart</button></div>
    <div class="cl-btns"><button class="cl-ghost" data-cledit="${esc(it.id)}">${clIco("edit")} Edit</button><button class="cl-ghost danger" data-cldel="${esc(it.id)}">${CL_ARM === "del:" + it.id ? "Tap again to delete" : clIco("trash") + " Delete"}</button></div>`;
}
const prettyD = d => clIsD(d) ? new Date(d + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "";

// ------------------------------------------------------------ EDIT ITEM (also the review screen after Snap & Value)
function clEditHtml() {
  const it = CL_CUR ? clItem(CL_CUR) : null, D = CL_DRAFT || {}, f = it || D.f || {}, ai = !it && D.ai, c = clCat(f.cat || "antiques"), v = it ? clLast(it) : null;
  const inp = (n, l, val, more = "") => `<label class="field">${esc(l)} <input name="${n}" value="${esc(val == null ? "" : val)}" ${more}></label>`;
  return `<form class="cl-form" data-clsave="${esc(it ? it.id : "new")}">
    ${D.img && !it ? `<img class="cl-scanimg" src="${D.img}" alt="Your photo">` : it && it.ph[0] ? `<span class="cl-thumb big"><i>${c[2]}</i><img data-climg="${esc(it.ph[0])}" alt=""></span>` : ""}
    ${ai ? `<div class="cl-aibox"><small>${clIco("spark")} AI identified (${esc(ai.conf)} confidence) - check it</small><b>${esc(ai.f.t || "Not sure what this is")}</b>
      ${ai.lo ? `<span>AI estimate ${clRange({ lo: ai.lo, hi: ai.hi })} - not sold-price evidence</span>` : `<span>No value guess - research sold prices after you save.</span>`}${ai.note ? `<em>${esc(ai.note)}</em>` : ""}</div>` : ""}
    <label class="field">Kind of item <select name="cat">${CL_CATS.map(([k, n, e]) => `<option value="${k}" ${(f.cat || "") === k ? "selected" : ""}>${e} ${esc(n)}</option>`).join("")}</select></label>
    ${inp("t", "What it is *", f.t, 'maxlength="90" required placeholder="e.g. 1881 Morgan Dollar"')}
    <div class="two">${inp("year", "Year", f.year, 'maxlength="12" inputmode="numeric"')}${inp("grade", "Grade or condition", f.grade, `maxlength="40" placeholder="${esc(c[5])}"`)}</div>
    <div class="two">${inp("maker", c[3], f.maker, 'maxlength="40"')}${inp("ed", c[4], f.ed, 'maxlength="40"')}</div>
    ${inp("cert", "Certification # (graded pieces)", f.cert, 'maxlength="40"')}
    <div class="two">${inp("cost", "What I paid $", f.cost || "", 'inputmode="decimal"')}${inp("bought", "Bought on", f.bought || "", 'type="date"')}</div>
    ${inp("where", "Bought from", f.where, 'maxlength="60"')}
    <div class="two">${inp("lo", "Value low $", v ? v.lo : ai && ai.lo ? ai.lo : "", 'inputmode="decimal"')}${inp("hi", "Value high $", v ? v.hi : ai && ai.hi ? ai.hi : "", 'inputmode="decimal"')}</div>
    <p class="fine">${ai && ai.lo ? "The value boxes hold the AI's guess - change them to your own if you know better." : "Leave the value empty if you don't know it yet."}</p>
    <div class="two">${inp("ins", "Insured for $", f.ins || "", 'inputmode="decimal"')}${inp("keep", "Kept at (stays on this phone)", f.keep, 'maxlength="60" placeholder="e.g. safe, binder 3"')}</div>
    <label class="field">Notes <textarea name="notes" maxlength="600" rows="3">${esc(f.notes || "")}</textarea></label>
    <label class="cl-snap small"><input type="file" name="photo" accept="image/*" hidden><span class="cl-frame">${clIco("camera")}<b>${it && it.ph.length ? "Add another photo" : D.img ? "Use a different photo" : "Add a photo"}</b></span></label>
    <button class="cl-cta">${clIco("plus")} ${it ? "Save changes" : "Add to Collection"}</button></form>`;
}

// ------------------------------------------------------------ VALUES
function clValuesHtml() {
  const L = clItems(), T = clTotals(L);
  const rows = CL_CATS.map(([k, n, e]) => { const its = L.filter(it => it.cat === k); if (!its.length) return ""; const t = clTotals(its);
    return `<div class="cl-vrow"><span>${e} ${esc(n)}</span><small>${clPl(its.length, "item")}</small><b>${clMoney(t.value)}</b></div>`; }).join("");
  const top = L.filter(it => clVal(it)).sort((a, b) => clVal(b) - clVal(a)).slice(0, 5);
  const ai = L.filter(it => (clLast(it) || {}).src === "ai").length;
  return `<div class="cl-total"><small>TOTAL ESTIMATED VALUE</small><b>${clMoney(T.value)}</b>${T.unvalued ? `<span>${clPl(T.unvalued, "piece")} not valued yet</span>` : ""}</div>
    <div class="cl-stats"><span><b>${clMoney(T.invested)}</b><small>Invested</small></span><span><b class="${T.gain >= 0 ? "up" : "down"}">${T.pct == null ? "–" : (T.gain >= 0 ? "+" : "−") + clMoney(Math.abs(T.gain))}</b><small>Gain / loss</small></span><span><b>${T.pct == null ? "–" : (T.pct >= 0 ? "+" : "") + T.pct + "%"}</b><small>On pieces with a cost and a value</small></span></div>
    ${ai ? `<p class="fine cl-warn">${clPl(ai, "piece")} ${ai === 1 ? "is" : "are"} valued by the AI helper's guess only - research sold prices before relying on the total.</p>` : ""}
    <div class="cl-box"><h3>By Collection</h3>${rows || `<p class="cl-hint">Nothing valued yet.</p>`}</div>
    <div class="cl-box"><h3>Most Valuable</h3>${top.length ? top.map(clRowHtml).join("") : `<p class="cl-hint">Add values to your pieces to see them here.</p>`}</div>
    <div class="cl-btns three"><button class="cl-ghost" data-cltab="report">${clIco("shield")} Insurance Report</button><button class="cl-ghost" data-clcsv="1">${clIco("file")} Export Inventory</button><button class="cl-ghost" data-clgrade="">${clIco("scale")} Grading calculator</button></div>`;
}

// ------------------------------------------------------------ SHOULD I GET IT GRADED?
function clGradeMath(g) {
  const p = Math.min(50, Math.max(0, Number(g.pct) || 0)) / 100, raw = clNum(g.raw), graded = clNum(g.graded), fee = clNum(g.fee), ship = clNum(g.ship);
  const netRaw = Math.round(raw * (1 - p) * 100) / 100, netGraded = Math.round((graded * (1 - p) - fee - ship) * 100) / 100, diff = Math.round((netGraded - netRaw) * 100) / 100;
  const word = !raw || !graded ? "" : diff > Math.max(20, raw * 0.1) ? "Worth grading" : diff < 0 ? "Not worth it" : "Close call";
  return { netRaw, netGraded, diff, word };
}
function clGradeHtml() {
  const it = CL_CUR ? clItem(CL_CUR) : null, G = CL_GRADE || { raw: it ? clVal(it) || "" : "", graded: "", fee: "", ship: "", pct: 13 };
  const m = clGradeMath(G);
  const inp = (n, l, more = "") => `<label class="field">${esc(l)} <input name="${n}" value="${esc(G[n] === 0 ? "0" : G[n] || "")}" inputmode="decimal" ${more}></label>`;
  return `${it ? `<p class="cl-hint">For <b>${esc(it.t)}</b>.</p>` : ""}<form class="cl-form" data-clgradecalc="1">
    <div class="two">${inp("raw", "Value as it is (raw) $")}${inp("graded", "Value if graded $")}</div>
    <div class="two">${inp("fee", "Grading fee $")}${inp("ship", "Shipping + insurance, both ways $")}</div>
    ${inp("pct", "Selling fees % (eBay is about 13%)")}
    <button class="cl-cta">${clIco("scale")} Work it out</button></form>
    ${m.word ? `<div class="cl-verdict ${m.word === "Worth grading" ? "up" : m.word === "Not worth it" ? "down" : ""}"><b>${m.word}</b>
      <div class="cl-vrow"><span>Sell it raw - you keep</span><b>${clMoney2(m.netRaw)}</b></div><div class="cl-vrow"><span>Grade it, then sell - you keep</span><b>${clMoney2(m.netGraded)}</b></div>
      <div class="cl-vrow"><span>Difference</span><b class="${m.diff >= 0 ? "up" : "down"}">${m.diff >= 0 ? "+" : "−"}${clMoney2(Math.abs(m.diff))}</b></div></div>` : `<p class="cl-hint">Put in both values to see if grading pays. Use sold prices for each grade, not asking prices.</p>`}
    <p class="fine">A grade isn't guaranteed - if it comes back lower, the graded value drops too.</p>`;
}

// ------------------------------------------------------------ SELL IT THROUGH USEMART
function clListing(it) {
  const c = clCat(it.cat);
  const title = [it.year, it.t, it.ed, it.grade].filter(Boolean).join(" ").slice(0, 80);
  const facts = [`Category: ${c[1]}`, it.year ? `Year: ${it.year}` : "", it.maker ? `${c[3]}: ${it.maker}` : "", it.ed ? `${c[4]}: ${it.ed}` : "",
    it.grade ? `Grade / condition: ${it.grade}` : "", it.cert ? `Certification #: ${it.cert}` : ""].filter(Boolean);
  return { title, text: [title, "", ...facts, ...(it.notes ? ["", it.notes] : [])].join("\n").trim() };
}
function clSellHtml() {
  const it = clItem(CL_CUR); if (!it) return `<p class="cl-hint">That piece isn't here any more.</p>`;
  const L = clListing(it), v = clLast(it);
  return `<p class="cl-hint">Your listing, ready to paste into UseMart. Add the photos there from your phone's gallery.</p>
    <div class="cl-box"><h3>${esc(L.title)}</h3><pre class="cl-listing">${esc(L.text)}</pre>
      ${v ? `<p class="fine">Pricing idea: ${v.src === "sold" ? `you found a sale at ${clRange(v)}` : `your latest ${v.src === "ai" ? "AI estimate (not sold-price evidence)" : "estimate"} is ${clRange(v)}`} - check recent sold prices first.</p>` : `<p class="fine">Check recent sold prices before you set a price.</p>`}</div>
    <div class="cl-btns"><button class="cl-cta" data-clcopy="${esc(it.id)}">${clIco("copy")} Copy listing</button><a class="cl-ghost" href="${CL_USEMART}" target="_blank" rel="noopener">${clIco("link")} Open UseMart</a></div>
    <p class="fine">Selling somewhere else? The same text works anywhere you're allowed to list.</p>`;
}

// ------------------------------------------------------------ INSURANCE REPORT + CSV
function clReportHtml() {
  const L = clItems().slice().sort((a, b) => clVal(b) - clVal(a)), T = clTotals(L), ins = L.reduce((s, it) => s + it.ins, 0);
  return `<div class="cl-report"><div class="cl-rhead">${clLogo()}<span><b>Collection Insurance Report</b><small>${esc(S.name ? S.name + " · " : "")}${esc(prettyD(today()))} · ${clPl(L.length, "item")}</small></span></div>
    <table class="cl-table"><thead><tr><th>Item</th><th>Grade / cert</th><th>Cost</th><th>Value</th><th>Insured</th></tr></thead><tbody>
      ${L.map(it => { const v = clLast(it); return `<tr><td><b>${esc(it.t)}</b><small>${esc(clCat(it.cat)[1])}${it.year ? " · " + esc(it.year) : ""}</small></td><td>${esc([it.grade, it.cert ? "#" + it.cert : ""].filter(Boolean).join(" · ") || "–")}</td>
        <td>${it.cost ? clMoney(it.cost) : "–"}</td><td>${v ? clRange(v) + (v.src === "ai" ? "*" : "") : "–"}</td><td>${it.ins ? clMoney(it.ins) : "–"}</td></tr>`; }).join("") || `<tr><td colspan="5">No items yet.</td></tr>`}</tbody>
      <tfoot><tr><td><b>Total</b></td><td></td><td>${clMoney(T.invested)}</td><td>${clMoney(T.value)}</td><td>${clMoney(ins)}</td></tr></tfoot></table>
    <p class="fine">Values are the owner's own estimates, sale prices they found, or an AI helper's guess (marked *) - not appraisals. Photos are kept in Collection Hub on the owner's phone.</p></div>
    <div class="cl-btns no-print"><button class="cl-cta" data-clprint="1">${clIco("print")} Print or save as PDF</button><button class="cl-ghost" data-clcsv="1">${clIco("file")} Export Inventory (CSV)</button></div>`;
}
function clCsv() {
  const q = s => { s = String(s == null ? "" : s); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;   // a typed "=..." opens as text in a spreadsheet, never as a formula
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const head = ["Item", "Category", "Year", "Maker / brand", "Edition / issue", "Grade / condition", "Certification #", "Cost", "Bought", "Bought from", "Value low", "Value high", "Value source", "Value date", "Insured for", "Kept at", "Notes"];
  const rows = clItems().sort((a, b) => a.t.localeCompare(b.t)).map(it => { const v = clLast(it);
    return [it.t, clCat(it.cat)[1], it.year, it.maker, it.ed, it.grade, it.cert, it.cost || "", it.bought, it.where, v ? v.lo : "", v ? v.hi : "", v ? (v.src === "ai" ? "AI estimate (not sold-price evidence)" : v.src === "sold" ? "Sale price found" : "Owner's estimate") : "", v ? v.d : "", it.ins || "", it.keep, it.notes].map(q).join(","); });
  return [head.join(","), ...rows].join("\r\n") + "\r\n";
}
function clDownload(name, text, type) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}

// ------------------------------------------------------------ WHAT YOU COLLECT + MORE
function clPrefsHtml() {
  return `<form class="cl-panel" data-clprefs="1"><h3>What do you collect?</h3><p class="cl-hint">These show first on Home and in My Collections. You can add any kind of piece either way.</p>${clCatChecks(cl().cats)}<button class="cl-cta">Save</button></form>`;
}
function clMoreHtml() {
  return `<div class="cl-more">
    <button class="cl-row" data-cltab="prefs">${clIco("layers")}<span class="grow"><b>What You Collect</b><small>The kinds that show first</small></span></button>
    <button class="cl-row" data-cltab="report">${clIco("shield")}<span class="grow"><b>Insurance Report</b><small>Print or save as PDF</small></span></button>
    <button class="cl-row" data-clcsv="1">${clIco("file")}<span class="grow"><b>Export Inventory</b><small>A spreadsheet file (CSV) of every piece</small></span></button>
    <button class="cl-row" data-clgrade="">${clIco("scale")}<span class="grow"><b>Should I Get It Graded?</b><small>Raw vs graded, after fees</small></span></button>
    <button class="cl-row" data-clclose="1" data-ask="1">${clIco("spark")}<span class="grow"><b>Ask Collection Hub</b><small>Questions about your own collection</small></span></button>
    <button class="cl-row" data-clclose="1" data-open="sheet">${clIco("menu")}<span class="grow"><b>Settings &amp; backup</b><small>Backup, your name, unlock</small></span></button>
    <div class="cl-box"><h3>About values</h3><p class="cl-hint">Collection Hub labels every value: <b>your estimate</b>, a <b>real sale you found</b>, or the <b>AI helper's guess</b> from your photo (never sold-price evidence). Asking prices are never values. Research sold prices from any piece's page.</p></div></div>`;
}

// ------------------------------------------------------------ clicks
function clClick(ds) {
  if (typeof MODE === "undefined" || MODE !== "collection") return false;
  if (ds.clclose && !ds.ask && !ds.open) { hideCl(); render(); return true; }
  if (ds.clclose) { hideCl(); return false; }           // Ask / ⚙ from More: close ours, let the engine open its own
  if (ds.clback) { clBack(); return true; }
  if (ds.cltab) { if (ds.clroot) CL_STACK = []; clReset(); if (ds.cltab === "scan") CL_MSG = ""; showCl(ds.cltab, !ds.clroot); clNavEnsure(); return true; }
  if (ds.clitem) { CL_CUR = ds.clitem; clReset(); showCl("item"); clNavEnsure(); return true; }
  if (ds.clcatgo) { CL_CAT = ds.clcatgo; CL_STACK = []; showCl("list", false); clNavEnsure(); return true; }
  if (ds.clcat) { CL_CAT = ds.clcat; showCl(); return true; }
  if (ds.cladd !== undefined) { CL_DRAFT = null; CL_CUR = ""; clReset(); showCl("edit"); return true; }
  if (ds.cledit) { CL_DRAFT = null; CL_CUR = ds.cledit; clReset(); showCl("edit"); return true; }
  if (ds.clgrade !== undefined) { CL_CUR = ds.clgrade; CL_GRADE = null; showCl("grade"); return true; }
  if (ds.clsell) { CL_CUR = ds.clsell; showCl("sell"); return true; }
  if (ds.cldel) {
    if (CL_ARM !== "del:" + ds.cldel) { CL_ARM = "del:" + ds.cldel; showCl(); return true; }
    const it = clItem(ds.cldel); if (it) { it.ph.forEach(clPhotoDel); delete cl().items[ds.cldel]; save(); toast("Deleted " + it.t); }
    CL_ARM = ""; CL_STACK = []; showCl("list", false); render(); return true;
  }
  if (ds.clcsv) { clDownload(`collection-hub-inventory-${today()}.csv`, clCsv(), "text/csv"); toast("📄 Inventory saved as a spreadsheet file"); return true; }
  if (ds.clprint) { try { window.print(); } catch (e) { toast("Printing isn't available here - export the CSV instead"); } return true; }
  if (ds.clcopy) {
    const it = clItem(ds.clcopy); if (!it) return true; const L = clListing(it);
    (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(L.text) : Promise.reject()).then(() => toast("📋 Listing copied - paste it into UseMart"), () => toast("Couldn't copy - press and hold the text to copy it"));
    return true;
  }
  return false;
}
if (typeof document !== "undefined") document.addEventListener("change", e => {
  if (typeof MODE === "undefined" || MODE !== "collection" || !e.target) return;
  const t = e.target;
  if (t.dataset && t.dataset.clsortsel) { CL_SORT = ["new", "value", "name"].includes(t.value) ? t.value : "new"; showCl(); return; }
  if (t.type === "file" && t.name === "photo" && t.files && t.files[0]) {   // show the picked photo right away
    const drop = t.closest("label"); if (!drop) return; const url = URL.createObjectURL(t.files[0]); let im = drop.querySelector("img.cl-preview");
    if (!im) { im = document.createElement("img"); im.className = "cl-preview"; im.alt = "The photo you picked"; drop.appendChild(im); } im.src = url; drop.classList.add("has");
  }
});

// ------------------------------------------------------------ forms
function clSubmit(f, data) {
  if (typeof MODE === "undefined" || MODE !== "collection") return false;
  const D = f.dataset, C = cl();
  if (D.clsetup || D.clprefs) {
    C.cats = (new FormData(f)).getAll("cats").filter(k => CL_CATS.some(c => c[0] === k));
    if (D.clsetup) { C.setup = true; C.setupDay = today(); save(); clNavEnsure(); render(); buzz(); window.scrollTo(0, 0); toast("✨ Your collection is ready - snap your first piece"); return true; }
    save(); toast("Saved ✓"); CL_STACK = []; showCl("more", false); render(); return true;
  }
  if (D.clsearch) { CL_Q = clTxt(data.q, 60); showCl(); return true; }
  if (D.clsnap) {
    const file = data.photo && data.photo.size ? data.photo : null;
    if (!file) { CL_DRAFT = { img: "", f: { cat: CL_CATS.some(c => c[0] === data.cat) ? data.cat : "" }, ai: null }; CL_CUR = ""; showCl("edit"); return true; }
    clSnap(file, CL_CATS.some(c => c[0] === data.cat) ? data.cat : ""); return true;
  }
  if (D.clgradecalc) { CL_GRADE = { raw: clNum(data.raw), graded: clNum(data.graded), fee: clNum(data.fee), ship: clNum(data.ship), pct: Math.min(50, Math.max(0, Number(data.pct) || 0)) }; showCl(); return true; }
  if (D.claddval) {
    const it = clItem(D.claddval), lo = clNum(data.lo), hi = Math.max(clNum(data.hi), lo);
    if (!it) return true; if (!lo && !hi) { toast("Type a value first"); return true; }
    it.vals.push({ d: today(), lo: lo || hi, hi: hi || lo, src: data.src === "sold" ? "sold" : "me", note: "" }); it.up = Date.now(); save(); toast("Value added ✓"); showCl(); render(); return true;
  }
  if (D.clsave) { clSaveItem(f, data, D.clsave); return true; }
  return false;
}
async function clSaveItem(f, data, id) {
  const C = cl(), t = clTxt(data.t, 90); if (!t) { toast("What is it? Give it a name first"); return; }
  const it = id !== "new" && C.items[id] ? C.items[id] : { id: uid() + uid(), at: Date.now(), ph: [], vals: [] };
  Object.assign(it, { t, cat: CL_CATS.some(c => c[0] === data.cat) ? data.cat : "antiques", year: clTxt(data.year, 12), maker: clTxt(data.maker, 40), ed: clTxt(data.ed, 40),
    grade: clTxt(data.grade, 40), cert: clTxt(data.cert, 40), cost: clNum(data.cost), bought: clIsD(data.bought) ? data.bought : "", where: clTxt(data.where, 60),
    ins: clNum(data.ins), keep: clTxt(data.keep, 60), notes: clTxt(data.notes, 600), up: Date.now() });
  const lo = clNum(data.lo), hi = Math.max(clNum(data.hi), lo), last = clLast(it), ai = id === "new" && CL_DRAFT && CL_DRAFT.ai;
  if ((lo || hi) && (!last || last.lo !== (lo || hi) || last.hi !== (hi || lo)))
    it.vals.push({ d: today(), lo: lo || hi, hi: hi || lo, src: ai && ai.lo && (lo || hi) === ai.lo && (hi || lo) === ai.hi ? "ai" : "me", note: ai && ai.lo && (lo || hi) === ai.lo ? "from Snap & Value" : "" });
  try {
    const file = data.photo && data.photo.size ? data.photo : null;
    if (file) it.ph.push(await clPhotoPut(await clShrink(file, 1280)));
    else if (id === "new" && CL_DRAFT && CL_DRAFT.img) it.ph.push(await clPhotoPut(CL_DRAFT.img));
    it.ph.slice(0, -6).forEach(clPhotoDel); it.ph = it.ph.slice(-6);   // the oldest photo past 6 is removed from the phone too, not left behind
  } catch (e) { toast("The photo couldn't be saved (" + (e.message || "the phone may be full") + ") - the rest is saved"); }
  C.items[it.id] = it; save(); CL_DRAFT = null; CL_CUR = it.id; buzz();
  toast(id === "new" ? "✨ Added to your collection" : "Saved ✓");
  CL_STACK = CL_STACK.filter(x => x !== "edit" && x !== "scan"); showCl("item", false); render();
}

// ------------------------------------------------------------ engine hooks: Life pulse, Ask
function clPulse(add) {
  if (typeof MODE === "undefined" || MODE !== "collection" || !clSet()) return;
  const L = clItems(), unv = L.filter(it => !clVal(it)).length, ai = L.filter(it => (clLast(it) || {}).src === "ai").length;
  if (unv) add(5, "🏷️", `${clPl(unv, "piece")} not valued yet`, null);
  if (ai) add(3, "🔎", `${clPl(ai, "AI estimate")} to check against sold prices`, null);
}
function clContext() {
  if (!clSet()) return {};
  const L = clItems(), T = clTotals(L);
  return { about: "This is the person's own Collection Hub on their phone: their collectibles, what they paid and the values they recorded. Help with organizing, valuing (always say an estimate is not an appraisal and to check sold prices), grading and selling. Never invent prices; where items are kept is private and not included.",
    totals: { items: T.n, estimatedValue: clMoney(T.value), invested: clMoney(T.invested), notValuedYet: T.unvalued },
    byCategory: CL_CATS.map(([k, n]) => { const its = L.filter(it => it.cat === k); return its.length ? { category: n, items: its.length, value: clMoney(clTotals(its).value) } : null; }).filter(Boolean),
    items: L.slice().sort((a, b) => clVal(b) - clVal(a)).slice(0, 40).map(it => { const v = clLast(it);
      return { name: it.t, category: clCat(it.cat)[1], year: it.year || undefined, grade: it.grade || undefined, certified: it.cert ? true : undefined, cost: it.cost ? clMoney(it.cost) : undefined,
        value: v ? clRange(v) : "not valued", valueSource: v ? clSrcWord(v.src) : undefined }; }) };
}
