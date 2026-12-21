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
 *  - The AI helper only suggests. Nothing is saved from its reading alone: the person sees every field first and taps Add (12/12: on the
 *    result card; when the AI isn't sure, on the form).
 *  - Unknown stays unknown ("Not valued yet") - never a made-up number.
 *  - Data and photos stay on this phone (S.cl in the normal backup; photos in IndexedDB "collectionhub.photos"). Where an item is kept
 *    is never sent to the AI helper.
 * THE PRICE (Scott 11/27 "we will charge for it"): 30 days free from setup, then PLAN.COLLECTION_MONTHLY on Whop, like Job Hub. Nothing
 * locks and nothing is sold until PLAN.COLLECTION_CHECKOUT_URL exists (the price + Whop product wait for Scott's yes); never in the Play
 * app (STORE_MODE).
 * THE PLAN (Scott 11/27 8:10 PM: "2.99 month and you get x amount storage then if you need more storage its a fee", "plus takes some ai
 * credits to update prices", "yes those numbers"): $2.99/month after the 30 free days, with 100 AI CREDITS a month and 10 GB of cloud photo
 * storage. AI credits are counted on the RELAY per member per month (relay v25): a photo scan (task "cscan") = 1 credit, a VALUE REFRESH
 * (task "crefresh", text only, up to 10 pieces) = 1 credit. Add-ons on the web only: +100 AI credits $0.99/month, +50 GB $1.99/month.
 * Out of credits: the app says so and offers more (web only) - typing a value by hand never needs a credit.
 * CLOUD PHOTOS (11/29, Scott: "need to build those"): a member's photos are backed up to the Photo Hub cloud (Cloudflare Worker ->
 * Backblaze B2) in Collection Hub's own place, with a CLOUD PASS the relay signs (task clcloud, ~12 hours, kept on this phone). One
 * request per photo backed up, one per photo brought back to a new phone (when the backup is restored, the pictures come back as they
 * are shown), one "how much" when the plan box opens. 10 GB with the plan, +50 GB add-ons (web only). The phone keeps every photo either
 * way; Erase never touches the cloud ("Delete my cloud photos" does); deleting a piece deletes its cloud photos.
 * SETS, KEYS + MISSING (11/29, Scott's two boards: docs/collectionhub_design_2026-11-29/): Home shows set completion rings, key pieces,
 * recently added, what's missing from the sets and the watchlist; header tabs My Collection / Sets & Progress / Key Finds / Rarity Guide /
 * Price Research; a bell for what needs the person. The pages live in collectionsets.js (fetched once, like hubai.js). Bottom bar since
 * 11/29: Collection, Inventory, Sets, Research, List on UseMart. Prices of missing pieces = the person's own or a labeled AI estimate only;
 * "recent sold" and 90-day changes wait for a real price source (Scott's call).
 * MONEY + RESEARCH TOOLS (11/30, Scott's competitor study): Mark as sold (sold pieces leave the value, lists and sets; realized profit
 * kept apart), each piece's costs (grading, shipping...), sold comparables they save, groups / tags, the Investment Dashboard (value
 * history 7d-All, Your Movers from their own values), possible grades, Should I Buy It?, Sell or hold, Variation Finder, wanted-piece
 * target prices - in collectionvalue.js (fetched with collectionsets.js). Their own data only; no market data until Scott picks a source.
 * INTELLIGENCE (11/30, Scott's research pastes, "we want auto"): a Coin Intelligence Report on coins (the PCGS cert check runs by itself,
 * research on one tap at its credit cost) and Antique Intelligence on antiques (1-3 photos) - collectionintel.js, relay v30.
 * SEVERAL ITEMS IN ONE SNAP + THREE PRICES (11/30, UseMart's appraiser patterns, Scott "can this also help collectors app"): Snap & Value
 * takes up to 4 photos; the AI says one piece / a lot / separate pieces, and "separate" adds each as its own piece. Any range shows as
 * quick sale / typical / ambitious (clTiers), labeled an estimate. clUseMartLink = opens UseMart's List an Item with the listing filled in (N195, 12/16)
 * until UseMart says it's live; the Copy listing button stays.
 * PAID VS WORTH (Scott 11/30 "hope app tracks what was paid vs current worth" - each copy AND each run): By Group rows, a set / run's
 * page and each piece show paid · worth · gain or loss (clPwHtml), gain counted only where a piece has both a cost and a value (as
 * clTotals always has), "not valued yet" counted honestly, the values' sources named.
 * INVENTORY LAYOUT (Scott 12/01, using his comics: "they need screen shot of book ... cost current value and condition then stack in line
 * 1 to whatever but the top green pills are awesome so keep them at top"): the pills stay; each row = HIS cover photo (2:3 for comics and
 * cards), title #, condition, PAID and WORTH NOW (paid shows even before a value), gain / loss once both exist. "Issue # (1 ->)" sort -
 * the default when a run / group pill or Comics is picked; copies of the same issue sit together. No photo: a cover tile with the series +
 * a big issue number, one tap to add the cover; "Snap covers in order" walks a run #1, #2, ... Covers are only ever his own photos.
 * SNAP -> ADD -> OFF THE NEED LIST (Scott 12/12: "you should be able to take a pic then have it looked up graded maybel and added to
 * collection and marked off need list"): a scan the AI is fairly sure of (high / medium) opens a RESULT CARD - the photo, what it is, how
 * it looks ("Looks like VF 20 to VF 35 (a guess from the photo)" - never "graded"; relay v33 sends gradeRange + gradeWhy, an older relay
 * only grade), the AI estimate, and one need-list line (clsNeed in collectionsets.js). One tap adds it and takes it off the Watchlist; its
 * set slot fills by the same match as always. A note then stays on the piece's page: what was marked off, UNDO (puts all of it back) and
 * "Snap the next one". Low confidence = the form first, as before - saving it marks off the same way. Several pieces in one snap: the same
 * line on each row and the total after. A guessed grade is saved as "... (photo guess)" and stays out of searches and listing titles.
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
const CL_NAV = [["home", "home", "Collection"], ["list", "coins", "Inventory"], ["sets", "target", "Sets"], ["research", "chart", "Research"], ["sellpick", "store", "List on UseMart"]];   // 11/29 board
const CL_SNAP_PHOTOS = 4;           // 11/30 photos in one snap (relay v30 numbers them; an older relay reads the first)
const CL_TABS = { covers: "Snap Covers in Order", snapmany: "Several Pieces Found", snapcard: "Is This It?", scan: "Snap & Value", list: "My Collections", item: "Item Details", edit: "Edit Item", values: "Investment Dashboard", refresh: "Refresh Values", grade: "Should I Get It Graded?",
  sell: "Sell It Through UseMart", report: "Insurance Report", prefs: "What You Collect", more: "More",
  cattop: "Top Valued", runlink: "Set Up Comic Volumes", sets: "Sets & Progress", set: "Set", missing: "Missing From My Collection", keys: "Key Finds", rarity: "Rarity Guide", research: "Price Research", watch: "Watchlist",
  sellpick: "List on UseMart", notices: "Notices", learn: "Learn", radar: "Collector Radar",
  deal: "Should I Buy It?", vars: "Variation Finder", wpiece: "Wanted Piece", coinintel: "Coin Intelligence Report", antintel: "Antique Intelligence", comicintel: "Comic Intelligence Report" };   // the last three: collectionvalue.js (11/30)   // the last eleven: collectionsets.js (11/29)
const CL_ASKS = ["What's my most valuable piece?", "Which items haven't I valued yet?", "How much have I spent on comics?", "What should I get graded first?"];
const CL_REFRESH_BATCH = 10;        // a value refresh sends up to 10 pieces a request = 1 AI credit (the relay refuses more)
const CL_FRESH_DAYS = 30;           // a refresh leaves alone a piece the person valued themselves (or found a sale for) in the last 30 days
const CL_CREDIT_NOTE = "A photo scan uses 1 AI credit; a value refresh uses 1 for every 10 pieces. Typing a value yourself never uses credits.";
const CL_USEMART = "https://usemart.net/";
const CL_AUTO_CAPS = [1, 3, 5, 10];   // 11/29 Keep values current: the most AI credits a month it may use (10 pieces a credit)
let CL_TOPCAT = "";                 // 12/05 the kind the Top Valued page shows (coins, comics...)
let CL_TAG = "", CL_MANY = null, CL_COVERQ = null;   // CL_COVERQ = { ids, i } - snapping a run's covers in order    // CL_MANY = a snap that found separate pieces { imgs, items, cat }                    // 11/30 My Collections: a group / tag filter, or "__sold" for sold pieces
let CL_ADDED = null, CL_HINT = "";  // 12/12 the last snap that was added { ids, was, names, off, U (for Undo), no, many } - the note that stays on; CL_HINT = the kind picked on the Scan page
let CL_OPEN = false, CL_TAB = "list", CL_STACK = [], CL_MSG = "", CL_CUR = "", CL_Q = "", CL_CAT = "all", CL_SORT = "new", CL_ARM = "", CL_DRAFT = null,
  CL_BUSY = false, CL_HSKIP = 0, CL_HPUSH = 0, CL_GRADE = null, CL_CRED_AT = 0, CL_RUN = null;
const CL_IMG = {};                  // photo id -> data URL, once read from IndexedDB
if (typeof document !== "undefined" && typeof MODE !== "undefined" && MODE === "collection") document.body.classList.add("clapp");

// ------------------------------------------------------------ the data (S.cl) and small helpers
const clObj = v => v && typeof v === "object" && !Array.isArray(v);
const clComps = a => (Array.isArray(a) ? a : []).filter(x => clObj(x) && clNum(x.price)).map(x => ({ d: clIsD(x.d) ? x.d : "", price: clNum(x.price), grade: clTxt(x.grade, 40),
  where: clTxt(x.where, 60), url: /^https?:\/\/[^\s"'<>]{3,290}$/i.test(String(x.url || "")) ? String(x.url) : "" })).slice(-30);   // sales they found (11/30) - a link only if it's http(s)
const clTags = a => { const seen = new Set(); return (Array.isArray(a) ? a : []).map(t => clTxt(t, 30)).filter(t => t && !seen.has(t.toLowerCase()) && seen.add(t.toLowerCase())).slice(0, 10); };   // groups / tags: the first spelling wins
const clUrlOk = u => /^https?:\/\/[^\s"'<>]{3,400}$/i.test(String(u || "")) ? String(u) : "";
function clIntelOk(v) {                // the research answer is the AI's JSON: kept only small and as data (every field is escaped where it's shown)
  if (!clObj(v) || !clIsD(v.d) || !["coin", "antique", "comic"].includes(v.kind) || !clObj(v.data)) return null;
  let n = 0; try { n = JSON.stringify(v.data).length; } catch (e) { return null; } if (n > 12000) return null;
  return { d: v.d, kind: v.kind, data: v.data, searches: Math.max(0, Math.min(20, Math.round(Number(v.searches) || 0))),
    sources: (Array.isArray(v.sources) ? v.sources : []).filter(x => clObj(x) && clUrlOk(x.url)).slice(0, 20).map(x => ({ url: clUrlOk(x.url), title: clTxt(x.title, 120), cited: clTxt(x.cited, 160) })) };
}
function clPcgsOk(v) {
  if (!clObj(v) || !clIsD(v.d)) return null;
  const o = { d: v.d, found: v.found === true, cert: clTxt(v.cert, 20) };
  if (o.found) Object.assign(o, { name: clTxt(v.name, 120), year: clTxt(v.year, 12), mint: clTxt(v.mint, 8), mintage: clTxt(v.mintage, 40), grade: clTxt(v.grade, 30), designation: clTxt(v.designation, 30),
    variety: clTxt(v.variety, 80), link: clUrlOk(v.link), priceGuide: clNum(v.priceGuide),
    sales: (Array.isArray(v.sales) ? v.sales : []).filter(x => clObj(x) && clNum(x.price)).slice(0, 10).map(x => ({ date: clTxt(x.date, 30), price: clNum(x.price), where: clTxt(x.where, 60), url: clUrlOk(x.url) })) });
  return o;
}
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
  if (!o(C.cred) || !/^\d{4}-\d{2}$/.test(C.cred.m) || !Number.isFinite(C.cred.left) || !Number.isFinite(C.cred.total)) delete C.cred;   // the relay's last word on credits
  if (!o(C.cloud)) C.cloud = {};                                   // 11/29 cloud photos: photo id -> its SHA-256 in the cloud, on/off, full, the last count
  if (!o(C.cloud.map)) C.cloud.map = {};
  for (const [k, v] of Object.entries(C.cloud.map)) if (!/^[a-z0-9]{8,20}$/.test(k) || !/^[0-9a-f]{64}$/.test(String(v))) delete C.cloud.map[k];
  if (typeof C.cloud.on !== "boolean") delete C.cloud.on;
  C.cloud.full = C.cloud.full === true;
  if (!o(C.cloud.use) || !Number.isFinite(C.cloud.use.at) || !Number.isFinite(C.cloud.use.bytes) || !Number.isFinite(C.cloud.use.limit)) delete C.cloud.use;
  if (!clIsD(C.setupDay)) C.setupDay = "";
  // 11/29 sets: which are tracked, pieces ticked / unticked by hand, the person's own or AI estimates for missing pieces; their own sets; the watchlist
  const val = v => { if (!o(v) || !clIsD(v.d) || !(clNum(v.lo) || clNum(v.hi))) return null;
    const x = { d: v.d, lo: clNum(v.lo) || clNum(v.hi), hi: Math.max(clNum(v.hi), clNum(v.lo)), src: v.src === "ai" ? "ai" : "me" }; if (clTxt(v.g)) x.g = clTxt(v.g, 40); return x; };
  // Tidied IN PLACE (never swapped for new objects): a page holding a set or a watched piece while cl() runs again must not lose its change.
  const clean = (m, keep) => { if (!o(m)) return {}; let n = 0; for (const k of Object.keys(m)) { const x = k.length <= 40 && ++n <= 2000 ? keep(m[k]) : null; if (x) m[k] = x; else delete m[k]; } return m; };
  const flag = v => v ? 1 : 0, only = (x, keys) => { for (const k of Object.keys(x)) if (!keys.includes(k)) delete x[k]; };
  if (!Array.isArray(C.custom)) C.custom = [];
  C.custom = C.custom.filter(c => o(c) && /^x[a-z0-9]{8,24}$/.test(c.id) && clTxt(c.name) && Array.isArray(c.slots)).slice(0, 20).map(c => { const run = clRun(c.run), x = { id: c.id, name: clTxt(c.name, 60),
    cat: CL_CATS.some(x => x[0] === c.cat) ? c.cat : "antiques", slots: [...new Set(c.slots.map(x => clTxt(x, 40)).filter(Boolean))].slice(0, run ? 2000 : 500), find: clTxt(c.find, 60) };
    if (run) x.run = run; return x; }).filter(c => c.slots.length);   // 12/05 a comic run's volumes (clRun) - only when it has some
  if (!o(C.sets)) C.sets = {};
  for (const [k, st] of Object.entries(C.sets)) {
    if (!/^[a-z0-9]{1,25}$/.test(k) || !o(st)) { delete C.sets[k]; continue; }
    st.on = st.on === true; st.have = clean(st.have, flag); st.not = clean(st.not, flag); st.est = clean(st.est, val); if (st.g !== undefined) st.g = clTxt(st.g, 40);
    if (!st.g) delete st.g; if (st.run !== undefined) { st.run = clRun(st.run); if (!st.run) delete st.run; }   // 12/05 a standard comics set changed to match his run
    only(st, ["on", "have", "not", "est", "g", "run"]);
  }
  if (!o(C.watch)) C.watch = {};
  for (const [k, w] of Object.entries(C.watch)) {
    if (!k || k.length > 70 || !o(w) || !clTxt(w.t)) { delete C.watch[k]; continue; }
    w.t = clTxt(w.t, 90); if (!CL_CATS.some(x => x[0] === w.cat)) w.cat = "antiques"; w.note = clTxt(w.note, 90); if (!Number.isFinite(w.at)) w.at = 0;
    w.vals = (Array.isArray(w.vals) ? w.vals : []).map(val).filter(Boolean).slice(-12); w.comps = clComps(w.comps);
    if (clNum(w.target)) w.target = clNum(w.target); else delete w.target; only(w, ["t", "cat", "note", "at", "vals", "comps", "target"]);
  }
  if (Object.keys(C.watch).length > 300) for (const k of Object.keys(C.watch).slice(300)) delete C.watch[k];
  // 11/29 Keep values current: on/off, the monthly credit cap they picked, and this month's run (month, pieces updated, credits used)
  if (!o(C.auto)) C.auto = {};
  C.auto.on = C.auto.on === true; if (!CL_AUTO_CAPS.includes(C.auto.cap)) C.auto.cap = 3;
  if (!/^\d{4}-\d{2}$/.test(C.auto.ym)) C.auto.ym = ""; for (const f of ["n", "used"]) if (!Number.isFinite(C.auto[f]) || C.auto[f] < 0) C.auto[f] = 0;
  for (const k of Object.keys(C.auto)) if (!["on", "cap", "ym", "n", "used"].includes(k)) delete C.auto[k];
  for (const [k, it] of Object.entries(C.items)) {
    if (!o(it) || !clTxt(it.t)) { delete C.items[k]; continue; }
    it.id = k; it.t = clTxt(it.t, 90); if (!CL_CATS.some(c => c[0] === it.cat)) it.cat = "antiques";
    for (const f of ["year", "maker", "ed", "grade", "cert", "where", "keep", "key", "rarity"]) it[f] = clTxt(it[f], f === "keep" || f === "where" ? 60 : 40);
    it.notes = clTxt(it.notes, 600); it.cost = clNum(it.cost); it.ins = clNum(it.ins); if (!clIsD(it.bought)) it.bought = "";
    if (!Array.isArray(it.ph)) it.ph = []; it.ph = it.ph.filter(x => typeof x === "string" && /^[a-z0-9]{8,20}$/.test(x)).slice(-6);   // the newest 6, as a save keeps
    if (!Array.isArray(it.vals)) it.vals = [];
    it.vals = it.vals.filter(v => o(v) && clIsD(v.d) && (clNum(v.lo) || clNum(v.hi))).map(v => ({ d: v.d, lo: clNum(v.lo) || clNum(v.hi), hi: Math.max(clNum(v.hi), clNum(v.lo)),
      src: ["me", "ai", "sold"].includes(v.src) ? v.src : "me", note: clTxt(v.note, 120) })).slice(-40);
    if (!Number.isFinite(it.at)) it.at = 0;
    // 11/30: sold (price, fees, shipping - realized profit), its costs, sales they saved, groups / tags
    if (o(it.sold) && clIsD(it.sold.d) && clNum(it.sold.price)) it.sold = { d: it.sold.d, price: clNum(it.sold.price), fees: clNum(it.sold.fees), ship: clNum(it.sold.ship), to: clTxt(it.sold.to, 60) }; else delete it.sold;
    it.exp = (Array.isArray(it.exp) ? it.exp : []).filter(x => o(x) && clNum(x.amt)).map(x => ({ d: clIsD(x.d) ? x.d : "", what: clTxt(x.what, 40) || "Other", amt: clNum(x.amt) })).slice(-30);
    it.comps = clComps(it.comps);
    it.tags = clTags(it.tags);
    it.intel = clIntelOk(it.intel); if (!it.intel) delete it.intel;   // 11/30 the last research (coin or antique), its pages
    it.pcgs = clPcgsOk(it.pcgs); if (!it.pcgs) delete it.pcgs;         // 11/30 the last PCGS cert check
  }
  if (!o(C.fees)) C.fees = {};                                     // the selling fees + shipping they last used (Sell or hold)
  { const p = Number(C.fees.pct); C.fees.pct = Number.isFinite(p) && C.fees.pct !== null && C.fees.pct !== "" ? Math.min(50, Math.max(0, p)) : 13; C.fees.ship = clNum(C.fees.ship);
    for (const k of Object.keys(C.fees)) if (!["pct", "ship"].includes(k)) delete C.fees[k]; }
  return C;
}
const clSet = () => !!(S.cl && S.cl.setup);
const clAllItems = () => Object.values(cl().items);
const clItems = () => clAllItems().filter(it => !it.sold);        // the collection = what they still own (11/30: sold pieces leave it)
const clSoldItems = () => clAllItems().filter(it => it.sold);
const clInvested = it => (it.cost || 0) + (it.exp || []).reduce((s, x) => s + x.amt, 0);   // what they paid + its costs (grading, shipping...)
const clItem = id => cl().items[id] || null;
const clLast = it => (it.vals && it.vals.length ? it.vals[it.vals.length - 1] : null);
const clMid = v => (v ? (v.lo + v.hi) / 2 : 0);
const clVal = it => clMid(clLast(it));
const clSrcWord = s => s === "ai" ? "AI estimate - not sold-price evidence" : s === "sold" ? "Sold for (you typed it)" : "Your estimate";
const aiOnCl = () => typeof aiOn === "function" && aiOn();   // the Play app (STORE_MODE) has no AI unless this phone has it on
// THREE PRICES from one range (UseMart's luTiers): a real range uses its ends; a single number spreads 20% each way. Always an estimate.
const clTiers = v => { const lo = clNum(v && v.lo), hi = Math.max(clNum(v && v.hi), lo); if (!lo && !hi) return null;
  return lo < hi ? { quick: lo, typical: Math.round((lo + hi) / 2), ambitious: hi } : { quick: Math.max(1, Math.round((hi || lo) * 0.8)), typical: hi || lo, ambitious: Math.round((hi || lo) * 1.2) }; };
const clTiersHtml = (v, note) => { const T = clTiers(v); if (!T) return "";
  return `<div class="cl-tiers"><span><small>QUICK SALE</small><b>${clMoney(T.quick)}</b></span><span><small>TYPICAL</small><b>${clMoney(T.typical)}</b></span><span><small>AMBITIOUS</small><b>${clMoney(T.ambitious)}</b></span></div>
    <p class="fine">${esc(note || "Estimates from this range - not an appraisal.")}</p>`; };
const clSrcShort = s => s === "ai" ? "AI est." : s === "sold" ? "sold" : "your est.";   // the short label on rows + cards
const clRange = v => !v ? "Not valued yet" : v.lo === v.hi ? clMoney(v.lo) : `${clMoney(v.lo)} – ${clMoney(v.hi)}`;
const clYm = () => today().slice(0, 7);
// ------------------------------------------------------------ AI CREDITS (the relay counts them; this is its last answer, this month)
const clMetered = () => typeof aiByKey === "function" && aiByKey();          // a member's phone (their email) - the owner's passphrase isn't metered
const clCred = () => { const c = cl().cred; return c && c.m === clYm() ? c : null; };
const clOut = () => { const c = clCred(); return clMetered() && !!c && c.left <= 0; };
function clCredSet(left, total) { if (typeof left !== "number") return; cl().cred = { m: clYm(), left: Math.max(0, Math.round(left)), total: Math.max(0, Math.round(Number(total) || (clCred() || {}).total || 0)) }; save(); }
function clCredFetch() {                      // the balance, at most every 10 minutes, only on a member's phone; no Claude call, no credit used
  if (!clMetered() || Date.now() - CL_CRED_AT < 600000 || typeof AI_URL === "undefined") return; CL_CRED_AT = Date.now();
  fetch(AI_URL, { method: "POST", body: JSON.stringify({ task: "clcredits", buyer: aiBuyer(), device: deviceId(), app: APP_ID }) }).then(r => r.json())
    .then(j => { if (typeof j.left === "number" && j.total) { clCredSet(j.left, j.total); if (CL_OPEN && !CL_BUSY && ["scan", "values", "more", "refresh"].includes(CL_TAB)) showCl(); } }).catch(() => {});
}
const clCredLine = cost => { const c = clCred(); return !clMetered() ? "" : (c ? `${c.left.toLocaleString()} of ${c.total.toLocaleString()} AI credits left this month` : "") + (cost ? `${c ? " · " : ""}${cost}` : ""); };
const clMoreCredUrl = () => !(typeof STORE_MODE !== "undefined" && STORE_MODE) && typeof PLAN !== "undefined" && PLAN.COLLECTION_CREDITS_URL ? PLAN.COLLECTION_CREDITS_URL : "";
function clOutHtml() {                        // out of credits: says so, offers more on the web, never blocks typing
  const url = clMoreCredUrl();
  return `<div class="cl-box cl-outbox"><b>You've used this month's AI credits.</b><p class="cl-hint">They refill on the 1st. You can still add and value every piece yourself.</p>
    ${url ? `<a class="cl-cta" href="${esc(url)}" target="_blank" rel="noopener">${clIco("plus")} Add 100 AI credits - ${esc(PLAN.COLLECTION_CREDITS_MONTHLY)}</a>` : ""}</div>`;
}
const clIsOutErr = e => /no AI credits left/i.test(String(e && e.message || e || ""));
// 12/05 COMIC RUNS (collectionsets.js): [{ v: volume 1-99, n: its own title, y / y2: years, iss: [[from, to], ...] (#0 allowed), a: annuals }].
// Cleaned here: bad volumes out, a volume number used once, stretches joined, 2,000 issues + annuals at most. null when nothing usable is left.
function clRun(r) {
  if (!Array.isArray(r)) return null;
  const out = [], seen = new Set(), yr = y => typeof y === "string" && /^(1[89]|20)\d\d$/.test(y); let total = 0;
  for (const R of r.slice(0, 20)) {
    if (!R || typeof R !== "object" || Array.isArray(R)) continue;
    const v = R.v; if (!Number.isInteger(v) || v < 1 || v > 99 || seen.has(v)) continue;
    const iss = (Array.isArray(R.iss) ? R.iss : []).filter(x => Array.isArray(x) && Number.isInteger(x[0]) && Number.isInteger(x[1]) && x[0] >= 0 && x[1] >= x[0] && x[1] <= 9999)
      .map(x => [x[0], x[1]]).sort((p, q) => p[0] - q[0]).reduce((L, x) => { const p = L[L.length - 1]; if (p && x[0] <= p[1] + 1) p[1] = Math.max(p[1], x[1]); else L.push(x); return L; }, []).slice(0, 8);
    const a = Number.isInteger(R.a) && R.a > 0 ? Math.min(R.a, 99) : 0, n = iss.reduce((m, [f, t]) => m + t - f + 1, 0);
    if ((!n && !a) || total + n + a > 2000) continue;
    total += n + a; seen.add(v);
    const x = { v, iss, a }, nm = clTxt(R.n, 60); if (nm) x.n = nm;
    if (yr(R.y)) { x.y = R.y; if (yr(R.y2) && R.y2 > R.y) x.y2 = R.y2; }
    out.push(x);
  }
  return out.length ? out.sort((p, q) => p.v - q.v) : null;
}
// 12/05 later - A VOLUMES LINK (Scott: "set up my new warriors and nova volumes"; his sets live only on his phone): a link to Collection Hub
// ending #clruns=<base64url of [{ name, run }]> shows "Set Up Comic Volumes" (collectionsets.js); nothing changes until he taps Set them up,
// and his pieces, ticks and prices are never touched. Read once as the page opens, then the link's tail is taken off the address.
let CL_RUNLINK = null;
function clRunLinkRead() {
  if (typeof location === "undefined" || !/^#clruns=/.test(location.hash)) return;
  try {
    const b = location.hash.slice(8).replace(/-/g, "+").replace(/_/g, "/"), L = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b), c => c.charCodeAt(0))));
    const out = (Array.isArray(L) ? L : []).slice(0, 5).map(x => ({ name: clTxt(x && x.name, 60), run: clRun(x && x.run) })).filter(x => x.name && x.run);
    if (out.length) CL_RUNLINK = out;
  } catch (e) { /* a broken link: nothing to set up */ }
  try { history.replaceState(history.state, "", location.pathname + location.search); } catch (e) { /* the tail stays on the address - harmless */ }
}
if (typeof MODE !== "undefined" && MODE === "collection") clRunLinkRead();
function clTotals(list) {
  let value = 0, invested = 0, vBoth = 0, cBoth = 0, unvalued = 0, both = 0, noCost = 0;
  for (const it of list) { const v = clVal(it), inv = clInvested(it); value += v; invested += inv; if (v && inv) { vBoth += v; cBoth += inv; both++; } if (!v) unvalued++; if (!inv) noCost++; }
  const gain = vBoth - cBoth, pct = cBoth ? Math.round(gain / cBoth * 1000) / 10 : null;
  return { value, invested, gain, pct, unvalued, n: list.length, both, noCost };
}
// 11/30 PAID VS WORTH (Scott: "hope app tracks what was paid vs current worth"): one line - paid · worth · gain/loss (gain only on pieces with both)
function clPwHtml(T) {
  const g = T.pct == null ? "–" : `${T.gain >= 0 ? "+" : "−"}${clMoney(Math.abs(T.gain))} (${T.pct >= 0 ? "+" : ""}${T.pct}%)`;
  return `<span class="cl-pwline"><span><small>PAID</small><b>${clMoney(T.invested)}</b></span><span><small>WORTH</small><b>${clMoney(T.value)}</b></span>
    <span><small>${T.pct == null ? "GAIN / LOSS" : T.gain >= 0 ? "GAIN" : "LOSS"}</small><b class="${T.pct == null ? "" : T.gain >= 0 ? "up" : "down"}">${g}</b></span></span>`;
}
// what the worth is made of: "2 your est. · 1 AI est. · 1 not valued yet" (values stay labeled)
function clPwNote(list, T) {
  const c = { me: 0, ai: 0, sold: 0 }; for (const it of list) { const v = clLast(it); if (v) c[v.src] = (c[v.src] || 0) + 1; }
  const parts = [c.me ? `${c.me} your est.` : "", c.sold ? `${c.sold} from sales` : "", c.ai ? `${c.ai} AI est.` : "", T.unvalued ? `${T.unvalued} not valued yet` : "", T.noCost ? `${T.noCost} with no cost recorded` : ""].filter(Boolean);
  return `${parts.length ? esc(parts.join(" · ")) + ". " : ""}${T.n > 1 && T.both < T.n ? `Gain counts the ${T.both} with both a cost and a value.` : ""}`;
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
    <p class="cl-lpitch">Snap & Value with ${(PLAN.COLLECTION_AI_CREDITS || 100)} AI credits a month, value refreshes, insurance reports and your photos for just <b>${price}</b> a month.</p>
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
const clPhotoDel = id => { if (!id) return; delete CL_IMG[id]; try { undoPic(clIdb, id, false, () => { const K = S.cl && S.cl.cloud; if (K && K.map) delete K.map[id]; }).catch(() => {}); } catch (e) { /* private mode */ } clCloudDel(id); };   // Undo: the cloud copy is gone, so it goes up again   // 11/29 + its cloud copy
async function clPaint(root) {
  if (typeof document === "undefined") return;
  for (const im of (root || document).querySelectorAll("img[data-climg]")) {
    const id = im.dataset.climg; if (!id || im.dataset.cldone === id) continue;
    try { let d = CL_IMG[id] || (CL_IMG[id] = await clIdb("readonly", s => s.get(id)));
      if (!d) d = await clPull(id);                                // 11/29 not on this phone (a new phone, a restored backup): from the cloud
      if (d) { im.src = d; im.dataset.cldone = id; const p = im.closest(".cl-thumb"); if (p) p.classList.add("has"); } } catch (e) { /* the drawn icon stays */ }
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
  scale: '<path d="M12 3v18M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/><path d="M21 3l-7 7"/>',
  coins: '<ellipse cx="9" cy="6" rx="6" ry="2.5"/><path d="M3 6v4c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V6"/><path d="M9 15.5c-3.3 0-6-1.1-6-2.5v4c0 1.4 2.7 2.5 6 2.5 1.2 0 2.3-.1 3.2-.4"/><ellipse cx="17" cy="14" rx="4.5" ry="2"/><path d="M12.5 14v4c0 1.1 2 2 4.5 2s4.5-.9 4.5-2v-4"/>',
  store: '<path d="M4 9l1.5-5h13L20 9"/><path d="M4 9c0 1.7 1.3 3 3 3s2.5-1.3 2.5-3c0 1.7 1.1 3 2.5 3s2.5-1.3 2.5-3c0 1.7 1.3 3 2.5 3 1.7 0 3-1.3 3-3"/><path d="M5 12v8h14v-8M10 20v-5h4v5"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>', diamond: '<path d="M6 3h12l3 6-9 12L3 9z"/><path d="M3 9h18M9 3l3 18 3-18"/>',
  crown: '<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>', spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>' };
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

// ------------------------------------------------------------ SETS, KEYS, MISSING, WATCHLIST (11/29): collectionsets.js, fetched once like hubai.js
let CL_SETS_LOAD = null, CL_SETS_FAIL = 0;
function clSetsLoad() {
  if (CL_SETS_LOAD || typeof document === "undefined" || typeof BASE_URL === "undefined" || Date.now() - CL_SETS_FAIL < 60000) return;
  const add = f => new Promise(ok => { const s = document.createElement("script"); s.src = new URL(f + "?v=" + (typeof VERSION !== "undefined" ? VERSION : ""), BASE_URL).href;
    s.onload = s.onerror = () => ok(); document.head.appendChild(s); });
  CL_SETS_LOAD = Promise.all([add("collectionsets.js"), add("collectionvalue.js"), add("collectionintel.js")])   // 11/30: the money, research + intelligence tools ride along
    .then(() => { if (typeof clsClick !== "function") { CL_SETS_LOAD = null; CL_SETS_FAIL = Date.now(); return; }   // offline the first time: try again in a minute
      try { if (CL_OPEN) showCl(); if (typeof render === "function") render(); } catch (e) { /* the next draw shows them */ } });
}
const clSetsOn = () => typeof clsClick === "function";
const clValOn = () => typeof clvClick === "function";
const clIntelOn = () => typeof cliClick === "function";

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
  const roots = ["list", "sets", "research", "sellpick"];
  const left = CL_STACK.length ? `<button class="cl-ib" data-clback="1" aria-label="Back">${clIco("back")}</button>`
    : roots.includes(CL_TAB) ? `<span class="cl-ib ghost" aria-hidden="true"></span>` : `<button class="cl-ib" data-clclose="1" aria-label="Back to Home">${clIco("back")}</button>`;
  return `<div class="cl-head">${left}<h2 class="cl-title">${esc(CL_TABS[CL_TAB] || "Collection Hub")}</h2><span class="cl-ib ghost" aria-hidden="true"></span></div>`;
}
const CL_SETS_TABS = ["sets", "set", "runlink", "missing", "keys", "watch", "rarity", "wpiece"], CL_RES_TABS = ["research", "values", "cattop", "refresh", "report", "learn", "radar", "deal", "vars"];
const clNavFor = tab => ["list", "sets", "research", "sellpick"].includes(tab) ? tab : CL_SETS_TABS.includes(tab) ? "sets" : CL_RES_TABS.includes(tab) ? "research"
  : tab === "covers" ? "list" : ["item", "edit", "grade", "sell", "coinintel", "antintel", "comicintel"].includes(tab) ? (CL_STACK.includes("sellpick") ? "sellpick" : CL_STACK.some(x => CL_RES_TABS.includes(x)) ? "research"
    : CL_STACK.some(x => CL_SETS_TABS.includes(x)) ? "sets" : CL_STACK.includes("list") ? "list" : CL_STACK.length ? "home" : "list") : "home";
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
  const P = { covers: clCoversHtml, snapmany: clSnapManyHtml, snapcard: clSnapCardHtml, scan: clScanHtml, list: clListHtml, item: clItemHtml, edit: clEditHtml, values: clValuesHtml, cattop: clTopCatHtml, refresh: clRefreshHtml, grade: clGradeHtml, sell: clSellHtml,
    report: clReportHtml, prefs: clPrefsHtml, more: clMoreHtml };
  if (P[CL_TAB]) return P[CL_TAB]();
  if (typeof CLS_PANES !== "undefined" && CLS_PANES[CL_TAB]) return CLS_PANES[CL_TAB]();
  if (typeof CLV_PANES !== "undefined" && CLV_PANES[CL_TAB]) return CLV_PANES[CL_TAB]();
  if (typeof CLI_PANES !== "undefined" && CLI_PANES[CL_TAB]) return CLI_PANES[CL_TAB]();
  if (CL_TABS[CL_TAB]) { clSetsLoad(); return `<p class="cl-hint">Loading…</p>`; }   // collectionsets.js on its way (it redraws when it lands)
  return clListHtml();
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
  if (typeof document !== "undefined") { document.body.classList.add("clapp"); setTimeout(() => { clPaint(document.getElementById("cards")); clCloudSync(); clAutoRun(); if (CL_RUNLINK && !CL_OPEN) showCl("runlink"); }, 0); }   // 12/05 a volumes link
  clSetsLoad();
  const L = clItems(), T = clTotals(L), recent = L.slice().sort((a, b) => b.at - a.at).slice(0, 2), on = clSetsOn(), bell = on ? clsNotes().length : 0;
  const newest = L.reduce((m, it) => { const v = clLast(it); return v && v.d > m ? v.d : m; }, "");
  const tabs = [["list", "coins", "My Collection"], ["sets", "target", "Sets &amp; Progress"], ["keys", "diamond", "Key Finds"], ["rarity", "chart", "Rarity Guide"], ["research", "search", "Price Research"]]
    .map(([k, i, l], n) => `<button class="cl-htab ${n ? "" : "on"}" data-cltab="${k}" data-clroot="1">${clIco(i)}<span>${l}</span></button>`).join("");
  return `<section class="card cl-home" aria-label="My Collection">
    <div class="cl-top"><button class="cl-ib" data-cltab="more" aria-label="More">${clIco("menu")}</button>${clBrand()}<button class="cl-ib cl-bell" data-cltab="notices" aria-label="Notices${bell ? ` (${bell})` : ""}">${clIco("bell")}${bell ? `<em>${bell}</em>` : ""}</button></div>
    <div class="cl-htabs">${tabs}</div>
    ${clTrialHtml()}
    <button class="cl-total" data-cltab="values"><small>TOTAL ESTIMATED VALUE</small><b>${clMoney(T.value)}</b>${T.unvalued ? `<span>${clPl(T.unvalued, "piece")} not valued yet</span>` : ""}
      ${newest ? `<span class="cl-asof">Values as of ${esc(prettyD(newest))}${cl().auto.on ? " · kept current monthly" : ""}</span>` : ""}</button>
    <div class="cl-stats"><span>${clIco("layers")}<b>${T.n.toLocaleString()}</b><small>${T.n === 1 ? "Item" : "Items"}</small></span>
      <span>${clIco("tag")}<b>${clMoney(T.invested)}</b><small>Invested</small></span>
      <span>${clIco("trend")}<b class="${T.pct == null ? "" : T.pct >= 0 ? "up" : "down"}">${T.pct == null ? "–" : (T.pct >= 0 ? "+" : "") + T.pct + "%"}</b><small>${T.pct == null ? "Gain / loss" : T.pct >= 0 ? "Value gain" : "Value loss"}</small></span></div>
    ${on ? clsHomeTop() : ""}
    <div class="cl-box"><h3>Recently Added ${L.length ? `<button class="cl-link" data-cltab="list" data-clroot="1">View all ›</button>` : ""}</h3>
      ${recent.length ? `<div class="cl-cards cl-recent">${recent.map(clCardHtml).join("")}</div>` : `<p class="cl-hint">Nothing here yet. Tap <b>Scan &amp; Add Item</b> to snap your first piece, or add one by hand.</p>`}
      <div class="cl-btns"><button class="cl-ghost" data-cltab="scan">${clIco("camera")} Snap &amp; Value</button><button class="cl-ghost" data-cladd="1">${clIco("plus")} Add by hand</button></div></div>
    ${on ? clsHomeBottom() : ""}
    ${clValOn() ? clvHomeMovers() : ""}
    <button class="cl-cta cl-scanbig" data-cltab="scan">${clIco("camera")} SCAN &amp; ADD ITEM</button>
  </section>`;
}
function clCardHtml(it) {         // Home's 2-up cards (11/29 board): photo, name, grade, value
  const v = clLast(it);
  return `<button class="cl-card" data-clitem="${esc(it.id)}">${clThumb(it, "cl-cth")}<span class="grow"><b>${esc(it.t)}</b>${it.grade ? `<small>Grade: ${esc(it.grade)}</small>` : ""}
    <small class="cl-cv">${v ? `<em>${clRange(v)}</em> · ${clSrcShort(v.src)}` : "Not valued yet"}</small></span></button>`;
}
// 12/01 INVENTORY ROW: his cover photo (2:3 for comics / cards), title #, condition, PAID + WORTH NOW, gain / loss once both exist
const clIsCover = it => ["comics", "cards"].includes(it.cat);
function clCoverHtml(it) {
  const tall = clIsCover(it) ? "tall" : "";
  if (it.ph[0]) return `<button class="cl-cover ${tall}" data-clitem="${esc(it.id)}" aria-label="Open ${esc(it.t)}"><i aria-hidden="true">${clCat(it.cat)[2]}</i><img data-climg="${esc(it.ph[0])}" alt=""></button>`;
  const n = clIssueOf(it);
  return `<label class="cl-cover ph ${tall}" aria-label="Add the cover photo of ${esc(it.t)}"><input type="file" accept="image/*" capture="environment" data-clcover="${esc(it.id)}" hidden>
    <small>${esc(clSeriesOf(it).slice(0, 30) || clCat(it.cat)[1])}</small><b>${n != null ? "#" + n : clCat(it.cat)[2]}</b><em>📷 add</em></label>`;
}
function clInvRowHtml(it) {
  const v = clLast(it), inv = clInvested(it), gn = v && inv ? clMid(v) - inv : null;
  return `<div class="cl-row cl-invrow">${clCoverHtml(it)}<button class="grow" data-clitem="${esc(it.id)}"><b>${esc(it.t)}</b><small>${esc(it.grade ? "Condition: " + it.grade : "Condition not set")}</small>${(() => { const tg = it.tags.filter(t => t.toLowerCase() !== CL_TAG.toLowerCase()).slice(0, 2); return tg.length ? `<small class="cl-rtags">${esc(tg.join(" · "))}</small>` : ""; })()}</button>
    <button class="cl-pw2" data-clitem="${esc(it.id)}"><span><small>PAID</small><b>${inv ? clMoney2(inv) : "–"}</b></span>
      <span><small>WORTH NOW</small><b class="${v ? "" : "nv"}">${v ? clMoney(clMid(v)) : "not valued yet"}</b>${v ? `<em>${esc(clSrcShort(v.src))}</em>` : ""}</span>
      ${gn != null ? `<span class="${gn >= 0 ? "up" : "down"}">${gn >= 0 ? "+" : "−"}${clMoney(Math.abs(gn))}</span>` : ""}</button></div>`;
}
async function clCoverAdd(id, file) {
  try { const it = clItem(id); if (!it) return; const pid = await clPhotoPut(await clShrink(file, 1280)), live = clItem(id); if (!live) return;
    live.ph.push(pid); live.up = Date.now(); save(); clCloudSync(true); toast("📷 Cover added ✓");
    if (CL_COVERQ && CL_COVERQ.ids[CL_COVERQ.i] === id) CL_COVERQ.i++;   // snapping a run: on to the next book
    showCl(); render();
  } catch (e) { toast("The photo couldn't be saved (" + (e.message || "the phone may be full") + ")"); }
}
// SNAP COVERS IN ORDER (12/01: "72 comics one by one is a lot"): the books shown without a cover, in list order - one photo each, then the next
function clCoversHtml() {
  const Q = CL_COVERQ; if (!Q) return `<p class="cl-hint">Pick a run in My Collections first.</p>`;
  while (Q.i < Q.ids.length && (!clItem(Q.ids[Q.i]) || clItem(Q.ids[Q.i]).ph.length)) Q.i++;   // gone, or got a cover another way
  if (Q.i >= Q.ids.length) return `<div class="cl-box cl-center"><b>🎉 Every cover is in</b><p class="cl-hint">${clPl(Q.ids.length, "book")} done.</p></div><button class="cl-cta" data-cltab="list" data-clroot="1">${clIco("layers")} Back to My Collections</button>`;
  const it = clItem(Q.ids[Q.i]), n = clIssueOf(it), next = Q.ids.slice(Q.i + 1, Q.i + 4).map(clItem).filter(Boolean);
  return `<p class="cl-hint">Book ${Q.i + 1} of ${Q.ids.length}. Take the cover photo - Collection Hub moves on to the next by itself.</p>
    <div class="cl-box cl-center"><span class="cl-cover ph tall big"><small>${esc(clSeriesOf(it))}</small><b>${n != null ? "#" + n : "?"}</b></span><h3 class="cl-center">${esc(it.t)}</h3>${it.grade ? `<small>Condition: ${esc(it.grade)}</small>` : ""}</div>
    <label class="cl-cta cl-coversnap">${clIco("camera")} Take the cover of ${esc(n != null ? "#" + n : it.t)}<input type="file" accept="image/*" capture="environment" data-clcover="${esc(it.id)}" hidden></label>
    <div class="cl-btns"><button class="cl-ghost" data-clcoverskip="1">Skip this one</button><button class="cl-ghost" data-cltab="list" data-clroot="1">Stop</button></div>
    ${next.length ? `<p class="fine">Next: ${next.map(x => esc(x.t)).join(" · ")}</p>` : ""}`;
}
function clRowHtml(it) {
  const v = clLast(it), inv = clInvested(it), gn = !it.sold && v && inv ? clMid(v) - inv : null;   // 11/30 paid -> gain, short
  return `<button class="cl-row" data-clitem="${esc(it.id)}">${clThumb(it)}<span class="grow"><b>${esc(it.t)}</b><small>${esc([clCat(it.cat)[1], it.grade].filter(Boolean).join(" · "))}</small>${gn != null ? `<small class="cl-rpw">paid ${clMoney(inv)} · <em class="${gn >= 0 ? "up" : "down"}">${gn >= 0 ? "+" : "−"}${clMoney(Math.abs(gn))}</em></small>` : ""}</span>
    ${it.sold ? `<span class="cl-rv"><b>${clMoney(it.sold.price)}</b><small>sold ${esc(prettyD(it.sold.d))}</small></span>`
      : `<span class="cl-rv"><b>${v ? clMoney(clMid(v)) : "–"}</b><small>${v ? (v.src === "ai" ? "AI est." : v.src === "sold" ? "sold" : "your est.") : "not valued"}</small></span>`}</button>`;
}

// ------------------------------------------------------------ SNAP & VALUE
function clScanHtml() {
  const ai = typeof aiOn === "function" && aiOn(), out = ai && clOut(); clCredFetch();
  return `<div class="cl-panel cl-scanp"><h3>Scan Your Item</h3><p class="cl-hint">Take a photo of a coin, comic, card or any collectible. ${ai ? "The AI helper suggests what it is and a rough value; you check every detail before anything is saved." : "Then fill in the details yourself."}</p>
    <form data-clsnap="1"><label class="cl-snap"><input type="file" name="photo" accept="image/*" multiple hidden><span class="cl-frame"><i>${clIco("camera")}</i><b>Tap to take or choose photos</b><small>up to ${CL_SNAP_PHOTOS} - front, back, labels, or several pieces</small></span></label>
      <label class="field">What kind of item? <select name="cat"><option value="">Let the AI decide</option>${CL_CATS.map(([k, n, e]) => `<option value="${k}">${e} ${esc(n)}</option>`).join("")}</select></label>
      <button class="cl-cta" ${CL_BUSY ? "disabled" : ""}>${CL_BUSY ? "Looking at your photo…" : ai && !out ? `${clIco("spark")} Identify &amp; Value` : `${clIco("plus")} Add the details`}</button></form>
    ${out ? clOutHtml() : ""}<p class="fine">${ai ? (out ? "" : esc(clCredLine("a scan uses 1")) + (clMetered() ? "." : "")) : esc(clAiMissing())} AI values are a starting guess, never sold-price evidence.</p></div>`;
}
const clAiMissing = () => typeof STORE_MODE !== "undefined" && STORE_MODE ? "Snap & Value's AI helper isn't on for this phone - you can still add every detail yourself."
  : typeof PLAN !== "undefined" && PLAN.COLLECTION_MONTHLY ? `Snap & Value's AI comes with the Collection Hub plan (${PLAN.COLLECTION_AI_CREDITS || 100} AI credits a month) - you can still add every detail yourself.`
  : "Snap & Value's AI helper isn't on for this phone yet - you can still add every detail yourself.";
async function clSnap(files, catHint) {
  CL_HINT = catHint || ""; CL_BUSY = true; showCl("scan", false);
  const imgs = [];
  try { for (const file of [].concat(files).slice(0, CL_SNAP_PHOTOS)) imgs.push(await clShrink(file, 1024)); } catch (e) { CL_BUSY = false; CL_MSG = e.message || "That photo couldn't be read"; showCl("scan", false); return; }
  const img = imgs[0], draft = { img, imgs, snap: true, yes: {}, no: {}, f: { cat: catHint || "" }, ai: null };
  if (typeof aiOn === "function" && aiOn() && !clOut() && typeof aiCall === "function") {
    try {
      const b64 = imgs.map(d => d.split(",")[1]);
      const j = await aiCall("cscan", `Category hint: ${catHint ? clCat(catHint)[1] : "unknown"}. Categories: ${CL_CATS.map(c => c[0] + " = " + c[1]).join("; ")}.`, undefined, { image: b64[0], images: b64 });   // an older relay reads image
      const C = cl(); C.scans[clYm()] = (Number(C.scans[clYm()]) || 0) + 1; clCredSet(j.cl_left, j.cl_total); save();
      const a = typeof aiJSON === "function" ? aiJSON(j.text) : null;
      const many = a ? clSnapMany(a, imgs.length, catHint) : null;
      if (many) { CL_BUSY = false; CL_MANY = { imgs, items: many, cat: catHint }; CL_CUR = ""; showCl("snapmany"); return; }
      if (a) draft.ai = clAiFields(a, catHint), draft.f = { ...draft.ai.f };
    } catch (e) {
      if (clIsOutErr(e)) { clCredSet(0); CL_MSG = "You've used this month's AI credits (they refill on the 1st) - fill in the details yourself."; }
      else CL_MSG = "The AI helper couldn't read that photo (" + (e.message || "try again") + ") - fill in the details yourself.";
    }
  }
  // 12/12 fairly sure of what it is: the result card. Not sure (or no AI): the form first, as before.
  CL_BUSY = false; CL_DRAFT = draft; CL_CUR = ""; showCl(draft.ai && draft.ai.f.t.length >= 3 && draft.ai.conf !== "low" ? "snapcard" : "edit");
}
// SEPARATE pieces in one snap (UseMart's N193): "one" unless the AI clearly found 2+ named pieces; photo numbers kept only when real.
function clSnapMany(a, nPhotos, catHint) {
  if (String(a.kind) !== "separate" || !Array.isArray(a.items)) return null;
  const items = a.items.slice(0, 10).map(x => { if (!x || typeof x !== "object") return null; const t = clTxt(x.name, 90); if (t.length < 3) return null;
    const lo = clNum(x.low), hi = Math.max(clNum(x.high), lo), photos = [...new Set((Array.isArray(x.photos) ? x.photos : []).map(n => Math.round(Number(n))).filter(n => n >= 1 && n <= nPhotos))].slice(0, 6);
    return { t, cat: CL_CATS.some(c => c[0] === x.category) ? x.category : catHint || (CL_CATS.some(c => c[0] === a.category) ? a.category : "antiques"), lo, hi: hi || lo, photos, on: true, yes: {}, no: {} }; }).filter(Boolean);
  return items.length >= 2 ? items : null;
}
function clSnapManyHtml() {
  const M = CL_MANY; if (!M) return `<p class="cl-hint">Nothing waiting.</p>`;
  const on = M.items.filter(x => x.on).length, run = { n: {}, ids: new Set() };
  return `<p class="cl-hint">The photos show ${clPl(M.items.length, "different piece")}. Add each as its own piece - you can check every detail after.</p>
    <div class="cl-list">${M.items.map((x, i) => `<label class="cl-row cl-manyrow"><input type="checkbox" data-clmany="${i}" ${x.on ? "checked" : ""}>
      <span class="cl-thumb">${x.photos[0] && M.imgs[x.photos[0] - 1] ? `<img src="${M.imgs[x.photos[0] - 1]}" alt="">` : `<i>${clCat(x.cat)[2]}</i>`}</span>
      <span class="grow"><b>${esc(x.t)}</b><small>${esc(clCat(x.cat)[1])}${x.photos.length ? ` · photo ${x.photos.join(", ")}` : ""}</small></span>
      <span class="cl-rv"><b>${x.lo ? clRange({ lo: x.lo, hi: x.hi }) : "–"}</b><small>${x.lo ? "AI est." : "not valued"}</small></span></label>${clNeedOn() ? clsNeedHtml(clsNeed(x, x.yes, x.no), String(i), x.on ? run : null) : ""}`).join("")}</div>
    <p class="fine">AI estimates - not sold-price evidence.</p>
    <button class="cl-cta" data-clmanyadd="1" ${on ? "" : "disabled"}>${clIco("plus")} Add ${clPl(on, "piece")}</button>
    <button class="cl-ghost cls-wide" data-clmanyone="1">It's one piece - add it as one</button>`;
}
async function clSnapManyAdd() {
  const M = CL_MANY; if (!M || CL_BUSY) return; CL_BUSY = true; const A = clAddedNew(true); let n = 0;
  try {
    for (const x of M.items.filter(y => y.on)) {
      const it = clSnapPiece(x, x.lo, x.hi, n);
      try { for (const k of (x.photos.length ? x.photos : [])) if (M.imgs[k - 1]) it.ph.push(await clPhotoPut(M.imgs[k - 1])); } catch (e) { /* the piece is still added */ }
      clPlace(it, A, x.yes, x.no); n++;
    }
  } finally { CL_BUSY = false; }
  CL_ADDED = n ? A : null; CL_MANY = null; save(); buzz(); clCloudSync(true); toast(`✨ Added ${clPl(n, "piece")} - check each one's details`);
  CL_STACK = []; CL_CAT = "all"; showCl("list", false); render();
}
function clAiFields(a, catHint) {       // the AI's reading, cleaned: never trusted as-is (the result card and the edit form show every field)
  const cat = CL_CATS.some(c => c[0] === a.category) ? a.category : catHint || "antiques";
  const lo = clNum(a.low), hi = Math.max(clNum(a.high), lo), lot = String(a.kind) === "lot" ? Math.max(2, Math.min(99, Math.round(Number(a.count) || 2))) : 0; let ed = clTxt(a.edition, 40);
  if (lot && !/\blots?\b/i.test(`${a.name} ${ed}`)) ed = ed ? `${clTxt(ed, 28)}, lot of ${lot}` : `Lot of ${lot}`;       // 12/12 a lot says so on the piece: it never counts as the one issue it's named after
  return { f: { cat, t: clTxt(a.name, 90), year: clTxt(a.year, 12), maker: clTxt(a.maker, 40), ed, grade: clTxt(a.grade, 40) }, lot,
    lo, hi: hi || lo, conf: ["high", "medium", "low"].includes(a.confidence) ? a.confidence : "low", note: clTxt(a.note, 160), search: clTxt(a.search, 80),
    look: clLook(a.gradeRange) || clLook(a.grade), why: clTxt(a.gradeWhy, 140) };   // 12/12 gradeRange / gradeWhy: relay v33 - an older one sends only grade
}

// ------------------------------------------------------------ 12/12 THE RESULT CARD: what it is, how it looks, the need list, one tap to add it
const clNeedOn = () => typeof clsNeed === "function" && clValOn();
const CL_GUESS = "(photo guess)";
// how it looks, in the AI's words without "looking" / "graded" - a guess from a photo is never a grade
const clLook = g => clTxt(g, 70).replace(/\b(professionally\s+)?(graded|certified|slabbed)\b/gi, " ").replace(/^\s*looks?\s+(like\s+)?/i, "").replace(/[\s-]+looking\b/gi, "").replace(/\s+/g, " ").replace(/^[\s,;-]+|[\s,;-]+$/g, "");
const clIsGrade = g => /\d|[A-Z].*[A-Z]/.test(g) || /^(good|fine|fair|poor|mint|very|near|about|choice|uncirculated)\b/i.test(g);
const clLookTxt = g => g ? `Looks ${clIsGrade(g) ? "like " + g : g[0].toLowerCase() + g.slice(1)} (a guess from the photo)` : "Can't tell its condition from this photo";
const clGuessed = (look, grade) => { const t = [look, clLook(grade), String(look || "").split(/\s+to\s+/i)[0]].find(x => x && x.length <= 26) || clTxt(look, 26); return t ? t + " " + CL_GUESS : ""; };   // 40 letters fit on a piece: a long range falls back to the AI's one grade
const clGradeQ = it => String(it.grade || "").endsWith(CL_GUESS) ? "" : it.grade || "";        // a guess stays out of searches, listing titles and saved sales
const clSnapPiece = (f, lo, hi, n) => ({ id: uid() + uid(), at: Date.now() + (n || 0), t: clTxt(f.t, 90), cat: clCat(f.cat)[0], year: clTxt(f.year, 12), maker: clTxt(f.maker, 40), ed: clTxt(f.ed, 40), grade: clTxt(f.grade, 40),
  cert: "", key: "", rarity: "", cost: 0, bought: "", where: "", ins: 0, keep: "", notes: "", ph: [], vals: lo || hi ? [{ d: today(), lo: lo || hi, hi: hi || lo, src: "ai", note: "from Snap & Value" }] : [], exp: [], comps: [], tags: [], up: Date.now() });
function clSnapCardHtml() {
  const D = CL_DRAFT, ai = D && D.ai; if (!ai) return `<p class="cl-hint">Nothing waiting - snap a piece first.</p><button class="cl-cta" data-cltab="scan" data-clroot="1">${clIco("camera")} Snap &amp; Value</button>`;
  const f = D.f, c = clCat(f.cat), N = clNeedOn() ? clsNeed(f, D.yes, D.no) : null, off = N && (N.marks.length || N.watch.length);
  return `<div class="cl-box cl-rescard"><div class="cl-resph">${D.imgs.map((d, i) => `<img src="${d}" alt="${i ? "Another photo" : "Your photo"}">`).join("")}${D.imgs.length === 1 && !ai.lot
        ? `<label class="cl-backnudge">${clIco("camera")}<b>Add a photo of the back</b><small>One side can hide wear. Saved with it - no AI credit.</small><input type="file" accept="image/*" data-clback2="1" hidden></label>` : ""}</div>
      <small class="cl-resai">${clIco("spark")} AI looked at your photo${D.imgs.length > 1 ? "s" : ""} · ${esc(ai.conf)} confidence</small><h3>${esc(f.t)}</h3>
      <p class="cl-resfacts">${[c[2] + " " + c[1], f.year, f.maker, f.ed].filter(Boolean).map(esc).join(" · ")}</p>
      ${N && N.key ? `<p class="cl-reskey">♛ ${esc(N.key[0])} - ${esc(N.key[1])}</p>` : ""}
      ${ai.lot ? `<p class="cl-resfacts">A lot of ${ai.lot} - saved as one piece, valued together</p>` : ""}
      <p class="cl-reslook"><b>${esc(clLookTxt(ai.look))}</b>${ai.why ? `<small>${esc(ai.why)}</small>` : ""}</p>
      <p class="cl-resval">${ai.lo ? `<b>${clRange({ lo: ai.lo, hi: ai.hi })}</b><small>AI estimate - not sold-price evidence</small>` : `<small>No value guess - research sold prices after you add it.</small>`}</p>
      ${ai.note ? `<p class="fine">${esc(ai.note)}</p>` : ""}</div>
    ${N ? clsNeedHtml(N, "") : ""}
    <button class="cl-cta cl-resadd" data-clsnapadd="1" ${CL_BUSY ? "disabled" : ""}>${off ? "✓ Add it + mark it off" : `${clIco("plus")} Add to my collection`}</button>
    <div class="cl-btns"><button class="cl-ghost" data-clsnapfix="1">${clIco("edit")} Fix the details</button><button class="cl-ghost" data-clsnapno="1">${clIco("camera")} Not it - try another photo</button></div>`;
}
async function clSnapAdd() {                   // the one tap: the piece, its photos, the AI estimate (labeled) and the need list
  const D = CL_DRAFT; if (!D || !D.ai || CL_BUSY) return; CL_BUSY = true;
  const it = clSnapPiece({ ...D.f, grade: clGuessed(D.ai.look, D.ai.f.grade) }, D.ai.lo, D.ai.hi), A = clAddedNew();
  try { for (const d of D.imgs.filter(Boolean).slice(0, 6)) it.ph.push(await clPhotoPut(d)); } catch (e) { CL_MSG = "The photo couldn't be saved (" + (e.message || "the phone may be full") + ") - the rest is saved"; }
  CL_BUSY = false; clPlace(it, A, D.yes, D.no); CL_ADDED = A; CL_DRAFT = null; CL_CUR = it.id; save(); buzz(); clCloudSync(true);
  toast((clSetsOn() && clsRadarNote(it)) || "✨ Added to your collection");
  CL_STACK = CL_STACK.filter(x => !["edit", "scan", "snapcard"].includes(x)); showCl("item", false); render();
}
// what was just added from a snap, and how to take it back
const clMark = id => JSON.stringify(cl().items[id] || 0);        // the whole piece as it was added: anything he changes or saves on it since ends the Undo
const clAddedNew = many => ({ ids: [], was: {}, names: [], off: {}, no: {}, many: !!many, U: { watch: {}, not: [], have: [], order: null } });
function clPlace(it, A, yes, no) {             // saved + marked off in one go (the need list is read before the piece is in)
  const N = clNeedOn() ? clsTakeOff(it, yes, no, A.U) : null; cl().items[it.id] = it; A.ids.push(it.id); A.was[it.id] = clMark(it.id); Object.assign(A.no, no || {});
  if (N) { A.names.push(...clsOffNames(N)); if (N.marks.length || N.watch.length) A.off[it.id] = 1; }
}
const clUndoOk = A => A.ids.every(id => clMark(id) === A.was[id]);
function clAddedHtml() {
  const A = CL_ADDED, L = A ? A.ids.map(clItem).filter(it => it && !it.sold) : []; if (!L.length) return "";
  const asks = clNeedOn() ? L.map(it => clsAsksHtml(clsNeed(it, {}, A.no).asks, "@" + it.id)).join("") : "", same = clUndoOk(A), off = Object.keys(A.off).length;   // changed since: no Undo
  const credit = aiOnCl() && clMetered() ? (clOut() ? "You've used this month's AI credits - you can still add the details yourself." : clCredLine("a scan uses 1") + ".") : "";
  return `<div class="cl-box cl-added" role="status"><button class="cl-addx" data-cladded="x" aria-label="Close this note">✕</button>
    <p>${A.many ? `<b>Added ${A.ids.length}</b>${off ? ` - ${off} marked off your need list` : asks ? "" : " - none were on your need list"}` : `<b>Added.</b>${off ? " Marked off your need list:" : asks ? "" : " It wasn't on your need list."}`}</p>
    ${A.names.length ? `<ul>${A.names.slice(0, 12).map(n => `<li>✓ ${esc(n)}</li>`).join("")}</ul>` : ""}${asks}
    <label class="cl-cta cl-next">${clIco("camera")} Snap the next one<input type="file" accept="image/*" multiple data-clnext="1" hidden></label>
    ${credit ? `<p class="fine cl-center">${esc(credit)}</p>` : ""}${same ? `<button class="cl-ghost cls-wide" data-cladded="undo">↩ Undo${A.many ? " all " + A.ids.length : ""}</button>` : ""}</div>`;
}
function clAddedUndo() {
  const A = CL_ADDED; if (!A) return; if (!clUndoOk(A)) { toast("That piece has changed since - Undo would lose it"); showCl(); return; }
  const C = cl(), one = clItem(A.ids[0]), n = A.ids.length;
  for (const id of A.ids) { const it = C.items[id]; if (it) { it.ph.forEach(clPhotoDel); delete C.items[id]; } }
  if (clSetsOn()) clsPutBack(A.U); CL_ADDED = null; CL_CUR = ""; save(); buzz();
  toast(`↩ Undone - ${A.many ? clPl(n, "piece") : one ? one.t : "the piece"} taken out${Object.keys(A.off).length ? ", your need list is back as it was" : ""}`);
  CL_STACK = []; showCl(A.many ? "list" : "scan", false); render();
}
function clNeedAct(v) {                        // "yes:<row>:<id>" · "no:..." · "track:<row>:<set id>" - from the card, a row, or the note after adding
  const [, act, row, id] = String(v).match(/^(yes|no|track):([^:]*):([\s\S]+)$/) || []; if (!act || !clNeedOn()) return;
  if (act === "track") { const s = clsSet(id); if (s) { clsSt(id).on = true; save(); toast(`🎯 Tracking ${s.name}`); showCl(); render(); } return; }
  const done = row[0] === "@", it = done ? clItem(row.slice(1)) : null, X = done ? CL_ADDED : row === "" ? CL_DRAFT : CL_MANY && CL_MANY.items[Number(row)]; if (!X || (done && !it)) return;
  if (act === "no") { X.no[id] = 1; showCl(); return; }
  const p = done ? it : row === "" ? X.f : X, q = clsNeed(p, {}, X.no).asks.find(a => a.id === id), yes = done ? {} : X.yes, same = done && clMark(it.id) === X.was[it.id]; if (!q) return;
  yes[id] = 1; if (q.how === "set") p.t = clTxt(q.t, 90);       // his set's own name for it: now it counts by itself
  if (done) { const N = clsTakeOff(it, yes, X.no, X.U); const hit = { marks: N.marks.filter(m => m.id === id), watch: N.watch }; if (hit.marks.length || hit.watch.length) { X.names.push(...clsOffNames(hit)); X.off[it.id] = 1; } if (same) X.was[it.id] = clMark(it.id); save(); buzz(); render(); }
  showCl();
}

// ------------------------------------------------------------ MY COLLECTIONS (list)
// ISSUE ORDER (12/01): the series (the title without "#N"), then the issue number, then the title - copies of one issue sit together
const clIssueOf = it => { const m = String(it.t || "").match(/#\s*(\d{1,5})\b/) || String(it.ed || "").match(/^\s*(?:#|no\.?\s*)?(\d{1,5})\s*$/i); return m ? Number(m[1]) : null; };
const clSeriesOf = it => String(it.t || "").replace(/\s*#\s*\d+.*$/, "").trim();
const clIssueCmp = (a, b) => { const sa = clSeriesOf(a).toLowerCase(), sb = clSeriesOf(b).toLowerCase(); if (sa !== sb) return sa.localeCompare(sb);
  const na = clIssueOf(a), nb = clIssueOf(b); if (na !== nb) return na == null ? 1 : nb == null ? -1 : na - nb; return a.t.localeCompare(b.t) || (a.at || 0) - (b.at || 0); };
function clFiltered() {
  const q = CL_Q.toLowerCase();
  let L = (CL_TAG === "__sold" ? clSoldItems() : clItems()).filter(it => (CL_CAT === "all" || it.cat === CL_CAT) && (!CL_TAG || CL_TAG === "__sold" || it.tags.some(t => t.toLowerCase() === CL_TAG.toLowerCase()))
    && (!q || [it.t, it.year, it.maker, it.ed, it.grade, it.cert, it.notes, ...it.tags].join(" ").toLowerCase().includes(q)));
  L.sort(CL_SORT === "value" ? (a, b) => clVal(b) - clVal(a) : CL_SORT === "name" ? (a, b) => a.t.localeCompare(b.t) : CL_SORT === "issue" ? clIssueCmp : (a, b) => b.at - a.at);
  return L;
}
function clListHtml() {
  const all = clItems(), L = clFiltered();
  const cats = CL_CATS.filter(c => all.some(it => it.cat === c[0]));
  const tiles = CL_CATS.map(([k, n, e]) => { const its = all.filter(it => it.cat === k); if (!its.length && !cl().cats.includes(k)) return "";
    return `<button class="cl-ctile ${CL_CAT === k ? "on" : ""}" data-clcat="${k}"><span class="cl-te">${e}</span><b>${esc(n)}</b><small>${clPl(its.length, "item")}</small><em>${clMoney(clTotals(its).value)}</em></button>`; }).join("");
  return `${CL_ADDED && CL_ADDED.many ? clAddedHtml() : ""}<form class="cl-search" data-clsearch="1"><label class="cl-inp">${clIco("search")}<input name="q" value="${esc(CL_Q)}" placeholder="Search your collection..." aria-label="Search your collection"></label><button class="cl-ghost">Search</button></form>
    <div class="cl-ctiles">${tiles || `<p class="cl-hint">Pick what you collect under More → What You Collect.</p>`}</div>
    <div class="cl-chips"><button class="cl-chip ${CL_CAT === "all" ? "on" : ""}" data-clcat="all">All (${all.length})</button>${cats.map(c => `<button class="cl-chip ${CL_CAT === c[0] ? "on" : ""}" data-clcat="${c[0]}">${c[2]} ${all.filter(it => it.cat === c[0]).length}</button>`).join("")}
      <select class="cl-sort" data-clsortsel="1" aria-label="Sort"><option value="new" ${CL_SORT === "new" ? "selected" : ""}>Newest</option><option value="value" ${CL_SORT === "value" ? "selected" : ""}>Most valuable</option><option value="name" ${CL_SORT === "name" ? "selected" : ""}>A to Z</option><option value="issue" ${CL_SORT === "issue" ? "selected" : ""}>Issue # (1 →)</option></select></div>
    ${CL_CAT !== "all" && all.some(it => it.cat === CL_CAT && clVal(it)) ? `<button class="cl-ghost cls-wide cl-topbtn" data-cltopcat="${esc(CL_CAT)}">🏆 Top valued ${esc(clCat(CL_CAT)[1])}</button>` : ""}
    ${clTagChips(all)}
    ${(() => { const need = L.filter(it => !it.sold && !it.ph.length && clIsCover(it)).length;          // 12/01 snap a run's covers #1, #2, ...
      return need >= 2 && (CL_TAG || CL_CAT === "comics") && CL_TAG !== "__sold" ? `<button class="cl-ghost cls-wide cl-coverbtn" data-clcovers="1">${clIco("camera")} Snap covers in order · ${clPl(need, "book")} without one</button>` : ""; })()}
    <div class="cl-list">${L.length ? L.map(it => it.sold ? clRowHtml(it) : clInvRowHtml(it)).join("") : `<p class="cl-hint">${CL_TAG === "__sold" ? "No sold pieces." : all.length ? "Nothing matches that search." : "No pieces yet - snap your first one."}</p>`}</div>
    <div class="cl-btns"><button class="cl-cta" data-cltab="scan">${clIco("camera")} Snap &amp; Value</button><button class="cl-ghost" data-cladd="1">${clIco("plus")} Add by hand</button></div>
    <div class="cl-btns three"><button class="cl-ghost" data-cltab="report">${clIco("shield")} Insurance Report</button><button class="cl-ghost" data-clcsv="1">${clIco("file")} Export Inventory</button><button class="cl-ghost" data-cltab="values" data-clroot="1">${clIco("chart")} Value Summary</button></div>`;
}

function clTagChips(all) {               // 11/30 groups / tags (player, year, subject - anything) + the sold pieces
  const n = {}; for (const it of all) for (const t of it.tags) { const k = t.toLowerCase(); n[k] = n[k] || [t, 0]; n[k][1]++; }
  const tags = Object.values(n).sort((a, b) => b[1] - a[1]).slice(0, 30), sold = clSoldItems().length;
  if (!tags.length && !sold) return "";
  return `<div class="cl-chips cl-tagchips">${CL_TAG ? `<button class="cl-chip" data-cltag="">✕ ${CL_TAG === "__sold" ? "Sold" : esc(CL_TAG)}</button>` : ""}
    ${tags.filter(([t]) => t.toLowerCase() !== CL_TAG.toLowerCase()).map(([t, k]) => `<button class="cl-chip" data-cltag="${esc(t)}">🏷 ${esc(t)} (${k})</button>`).join("")}
    ${sold && CL_TAG !== "__sold" ? `<button class="cl-chip" data-cltag="__sold">Sold (${sold})</button>` : ""}</div>`;
}

// ------------------------------------------------------------ ITEM DETAILS
function clResearch(it) {
  const q = encodeURIComponent([it.year, it.t, it.ed, clGradeQ(it)].filter(Boolean).join(" ").slice(0, 90));
  return [["eBay sold listings", `https://www.ebay.com/sch/i.html?_nkw=${q}&LH_Sold=1&LH_Complete=1`], ["PriceCharting", `https://www.pricecharting.com/search-products?q=${q}&type=prices`],
    ["Heritage auction archives", `https://www.ha.com/c/search-results.zx?N=0&Ntt=${q}`]];
}
function clItemHtml() {
  const it = clItem(CL_CUR); if (!it) return `<p class="cl-hint">That piece isn't here any more.</p>`;
  const c = clCat(it.cat), v = clLast(it), gain = v && it.cost ? clMid(v) - it.cost : null;
  const field = (l, x) => x ? `<div class="cl-kv"><small>${esc(l)}</small><b>${esc(x)}</b></div>` : "";
  return `${CL_ADDED && !CL_ADDED.many && CL_ADDED.ids.includes(it.id) ? clAddedHtml() : ""}${clValOn() ? clvSoldBanner(it) : ""}<div class="cl-itemtop"><div class="cl-photos">${it.ph.length ? it.ph.map(p => `<span class="cl-thumb big"><i>${c[2]}</i><img data-climg="${esc(p)}" alt="${esc(it.t)}"></span>`).join("") : `<span class="cl-thumb big"><i>${c[2]}</i></span>`}</div>
      <div class="cl-itemhd"><h2>${esc(it.t)}</h2><small>${c[2]} ${esc(c[1])}</small>${it.grade ? `<span class="cl-pill">Grade: ${esc(it.grade)}</span>` : ""}${it.tags.length ? `<span class="cl-tags">${it.tags.map(t => `<button class="cl-tag" data-cltag="${esc(t)}" data-cltab="list" data-clroot="1">🏷 ${esc(t)}</button>`).join("")}</span>` : ""}${it.cost ? `<p>My cost: <b>${clMoney2(it.cost)}</b></p>` : ""}</div></div>
    <div class="cl-est ${v && v.src === "ai" ? "ai" : ""}"><small>${v ? esc(clSrcWord(v.src)) : "Estimated value"}</small><b>${clRange(v)}</b>${v ? `<span>${esc(prettyD(v.d))}${gain != null ? ` · <em class="${gain >= 0 ? "up" : "down"}">${gain >= 0 ? "+" : "−"}${clMoney(Math.abs(gain))} vs cost</em>` : ""}</span>` : ""}</div>
    ${v && v.src === "ai" ? `<p class="fine cl-warn">An AI helper's guess from your photo - check real sold prices before you buy, sell or insure.</p>` : ""}
    ${!it.sold && (v || clInvested(it)) ? `<div class="cl-box cl-pwbox"><h3>Paid vs Worth</h3>${clPwHtml(clTotals([it]))}
      <p class="fine">${!v ? "Not valued yet - add a value to see the gain or loss. " : `Worth = your latest value (${esc(clSrcShort(v.src))}, ${esc(prettyD(v.d))}). `}${!clInvested(it) ? "No cost recorded - add what you paid to see the gain or loss." : clInvested(it) > (it.cost || 0) ? "Paid includes its costs (grading, shipping...)." : ""}</p></div>` : ""}
    <div class="cl-box"><h3>Details</h3><div class="cl-kvs">${field("Year", it.year)}${field(c[3], it.maker)}${field(c[4], it.ed)}${field("Certification #", it.cert)}${field("Key", it.key)}${field("Rarity", it.rarity)}${field("Bought", it.bought ? prettyD(it.bought) : "")}${field("Bought from", it.where)}${field("Insured for", it.ins ? clMoney2(it.ins) : "")}${field("Kept at", it.keep)}</div>
      ${it.notes ? `<p class="cl-notes">${esc(it.notes)}</p>` : ""}</div>
    <div class="cl-box"><h3>Value History</h3>${it.vals.length ? `<div class="cl-hist">${it.vals.slice().reverse().map(x => `<div><span>${esc(prettyD(x.d))}</span><b>${clRange(x)}</b><small>${esc(x.src === "ai" ? "AI estimate" : x.src === "sold" ? "Sold" : "Your estimate")}${x.note ? " · " + esc(x.note) : ""}</small></div>`).join("")}</div>` : `<p class="cl-hint">No values yet.</p>`}
      <form class="cl-addval" data-claddval="${esc(it.id)}"><input name="lo" inputmode="decimal" placeholder="Low $" aria-label="Low value"><input name="hi" inputmode="decimal" placeholder="High $" aria-label="High value">
        <select name="src" aria-label="Where this value came from"><option value="me">My estimate</option><option value="sold">A real sale I found</option></select><button class="cl-ghost">Add</button></form></div>
    ${clIntelOn() ? cliItemBox(it) : ""}
    ${clValOn() ? clvItemBoxes(it) : ""}
    ${clSetsOn() ? clsWhyHtml(it) : ""}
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
    ${D.img && !it ? `<img class="cl-scanimg" src="${D.img}" alt="Your photo">${(D.imgs || []).length > 1 ? `<p class="fine cl-center">+ ${clPl(D.imgs.length - 1, "more photo")} from your snap</p>` : ""}` : it && it.ph[0] ? `<span class="cl-thumb big"><i>${c[2]}</i><img data-climg="${esc(it.ph[0])}" alt=""></span>` : ""}
    ${ai ? `<div class="cl-aibox"><small>${clIco("spark")} AI identified (${esc(ai.conf)} confidence) - check it</small><b>${esc(ai.f.t || "Not sure what this is")}</b>
      ${ai.lot ? `<span>A lot of ${ai.lot} - saved as one piece, valued together</span>` : ""}${ai.lo ? `<span>AI estimate ${clRange({ lo: ai.lo, hi: ai.hi })} - not sold-price evidence</span>` : `<span>No value guess - research sold prices after you save.</span>`}${ai.note ? `<em>${esc(ai.note)}</em>` : ""}</div>` : ""}
    <label class="field">Kind of item <select name="cat">${CL_CATS.map(([k, n, e]) => `<option value="${k}" ${(f.cat || "") === k ? "selected" : ""}>${e} ${esc(n)}</option>`).join("")}</select></label>
    ${inp("t", "What it is *", f.t, 'maxlength="90" required placeholder="e.g. 1881 Morgan Dollar"')}
    <div class="two">${inp("year", "Year", f.year, 'maxlength="12" inputmode="numeric"')}${inp("grade", "Grade or condition", f.grade, `maxlength="40" placeholder="${esc(c[5])}"`)}</div>
    <div class="two">${inp("maker", c[3], f.maker, 'maxlength="40"')}${inp("ed", c[4], f.ed, 'maxlength="40"')}</div>
    ${inp("cert", "Certification # (graded pieces)", f.cert, 'maxlength="40"')}
    <div class="two">${inp("key", "Key note", f.key, 'maxlength="40" placeholder="e.g. Key date, 1st appearance"')}${inp("rarity", "Rarity", f.rarity, 'maxlength="40" placeholder="e.g. High, low mintage"')}</div>
    <div class="two">${inp("cost", "What I paid $", f.cost || "", 'inputmode="decimal"')}${inp("bought", "Bought on", f.bought || "", 'type="date"')}</div>
    ${inp("where", "Bought from", f.where, 'maxlength="60"')}
    <div class="two">${inp("lo", "Value low $", v ? v.lo : ai && ai.lo ? ai.lo : "", 'inputmode="decimal"')}${inp("hi", "Value high $", v ? v.hi : ai && ai.hi ? ai.hi : "", 'inputmode="decimal"')}</div>
    <p class="fine">${ai && ai.lo ? "The value boxes hold the AI's guess - change them to your own if you know better." : "Leave the value empty if you don't know it yet."}</p>
    <div class="two">${inp("ins", "Insured for $", f.ins || "", 'inputmode="decimal"')}${inp("keep", "Kept at (stays on this phone)", f.keep, 'maxlength="60" placeholder="e.g. safe, binder 3"')}</div>
    ${inp("tags", "Groups / tags (commas between)", (f.tags || []).join(", "), 'maxlength="200" placeholder="e.g. 1950s, gifts, birth-year coins"')}
    <label class="field">Notes <textarea name="notes" maxlength="600" rows="3">${esc(f.notes || "")}</textarea></label>
    <label class="cl-snap small"><input type="file" name="photo" accept="image/*" hidden><span class="cl-frame">${clIco("camera")}<b>${it && it.ph.length ? "Add another photo" : D.img ? "Use a different photo" : "Add a photo"}</b></span></label>
    <button class="cl-cta">${clIco("plus")} ${it ? "Save changes" : "Add to Collection"}</button></form>`;
}

// ------------------------------------------------------------ VALUES
function clValuesHtml() {
  const L = clItems(), T = clTotals(L);
  const rows = CL_CATS.map(([k, n, e]) => { const its = L.filter(it => it.cat === k); if (!its.length) return ""; const t = clTotals(its);
    return `<button class="cl-vrow cl-grow cl-topgo" data-cltopcat="${k}"><span>${e} ${esc(n)}</span><small>${clPl(its.length, "item")}</small><b>${clMoney(t.value)}</b><em>›</em></button>`; }).join("");
  const top = L.filter(it => clVal(it)).sort((a, b) => clVal(b) - clVal(a)).slice(0, 5);
  const gm = {}; for (const it of L) for (const t of it.tags) { const k = t.toLowerCase(); gm[k] = gm[k] || { t, its: [] }; gm[k].its.push(it); }
  const groups = Object.values(gm).sort((a, b) => clTotals(b.its).value - clTotals(a.its).value).slice(0, 12)
    .map(g => { const T = clTotals(g.its); return `<button class="cl-grow2" data-cltag="${esc(g.t)}" data-cltab="list" data-clroot="1"><span class="cl-g1"><b>🏷 ${esc(g.t)}</b><small>${clPl(g.its.length, "item")}</small></span>
      ${clPwHtml(T)}<small class="cl-g2">${clPwNote(g.its, T)}</small></button>`; }).join("");
  const ai = L.filter(it => (clLast(it) || {}).src === "ai").length;
  return `<div class="cl-total"><small>TOTAL ESTIMATED VALUE</small><b>${clMoney(T.value)}</b>${T.unvalued ? `<span>${clPl(T.unvalued, "piece")} not valued yet</span>` : ""}</div>
    <div class="cl-stats"><span><b>${clMoney(T.invested)}</b><small>Invested</small></span><span><b class="${T.gain >= 0 ? "up" : "down"}">${T.pct == null ? "–" : (T.gain >= 0 ? "+" : "−") + clMoney(Math.abs(T.gain))}</b><small>Gain / loss</small></span><span><b>${T.pct == null ? "–" : (T.pct >= 0 ? "+" : "") + T.pct + "%"}</b><small>On pieces with a cost and a value</small></span></div>
    ${ai ? `<p class="fine cl-warn">${clPl(ai, "piece")} ${ai === 1 ? "is" : "are"} valued by the AI helper's guess only - research sold prices before relying on the total.</p>` : ""}
    ${clValOn() ? clvRealizedHtml() : ""}
    <div class="cl-box"><h3>Collection Value History</h3>${clValOn() ? clvChartHtml() : clTrendSvg()}</div>
    ${clValOn() ? clvMoversHtml() : ""}
    ${L.length && (aiOnCl() || !(typeof STORE_MODE !== "undefined" && STORE_MODE)) ? `<div class="cl-box cl-refreshbox"><h3>AI Value Refresh</h3><p class="cl-hint">A fresh look at what pieces like yours have been selling for - 1 AI credit for every 10 pieces.</p>
      <button class="cl-ghost" data-cltab="refresh">${clIco("spark")} Refresh values with AI</button><p class="fine">${cl().auto.on ? "🔄 Keep values current is on - " + clPl(cl().auto.cap, "credit") + " a month at most." : "Or turn on Keep values current there - once a month, with a credit limit you pick."}</p></div>` : ""}
    ${groups ? `<div class="cl-box"><h3>By Group</h3>${groups}</div>` : ""}
    <div class="cl-box"><h3>By Collection</h3>${rows ? `${rows}<p class="fine">Tap a kind to see its most valuable pieces.</p>` : `<p class="cl-hint">Nothing valued yet.</p>`}</div>
    <div class="cl-box"><h3>Most Valuable</h3>${top.length ? top.map(clRowHtml).join("") : `<p class="cl-hint">Add values to your pieces to see them here.</p>`}</div>
    <div class="cl-btns three"><button class="cl-ghost" data-cltab="report">${clIco("shield")} Insurance Report</button><button class="cl-ghost" data-clcsv="1">${clIco("file")} Export Inventory</button><button class="cl-ghost" data-clgrade="">${clIco("scale")} Grading calculator</button></div>`;
}

// ------------------------------------------------------------ 12/05 TOP VALUED, ONE PAGE PER KIND (Scott: "we should also have a page for each type of
// collection of to valued items in that collection as well"). Coins, comics, cards...: what that kind is worth, paid vs worth, and its pieces ranked by
// value (the same value the rest of the app shows - your estimate, a sale you found, or an AI estimate, labeled on each row). Sold pieces stay out.
const CL_TOP_N = 25;
function clTopCatHtml() {
  const L = clItems(), kinds = CL_CATS.filter(c => L.some(it => it.cat === c[0]));
  if (!kinds.length) return `<p class="cl-hint">Add pieces to your collection first.</p><button class="cl-cta" data-cltab="scan">${clIco("camera")} Snap &amp; Value</button>`;
  const k = kinds.some(c => c[0] === CL_TOPCAT) ? CL_TOPCAT : kinds.map(c => c[0]).sort((a, b) => clTotals(L.filter(it => it.cat === b)).value - clTotals(L.filter(it => it.cat === a)).value)[0];
  const C = clCat(k), its = L.filter(it => it.cat === k), T = clTotals(its), all = clTotals(L).value;
  const ranked = its.filter(it => clVal(it)).sort((a, b) => clVal(b) - clVal(a)), top = ranked.slice(0, CL_TOP_N), share = all ? Math.round(T.value / all * 100) : 0;
  const best = top[0] ? clVal(top[0]) : 0, top3 = top.slice(0, 3).reduce((n, it) => n + clVal(it), 0);
  return `<div class="cl-chips cl-topchips">${kinds.map(([key, n, e]) => `<button class="cl-chip ${key === k ? "on" : ""}" data-cltopcat="${key}" aria-pressed="${key === k}">${e} ${esc(n)}</button>`).join("")}</div>
    <div class="cl-total"><small>${esc(C[1].toUpperCase())} · TOTAL VALUE</small><b>${clMoney(T.value)}</b><span>${clPl(T.n, "piece")}${kinds.length > 1 && all ? ` · ${share}% of your collection` : ""}${T.unvalued ? ` · ${T.unvalued} not valued yet` : ""}</span></div>
    <div class="cl-box"><h3>Paid vs Worth</h3>${clPwHtml(T)}<p class="fine">${clPwNote(its, T)}</p></div>
    <div class="cl-box cl-topbox"><h3>${top.length ? `Top ${top.length === 1 ? "Piece" : top.length} · Most Valuable ${esc(C[1])}` : `Most Valuable ${esc(C[1])}`}</h3>
      ${top.length ? `${top.length >= 3 && T.value ? `<p class="fine">Your top 3 are ${clMoney(top3)} - ${Math.round(top3 / T.value * 100)}% of what your ${esc(C[1].toLowerCase())} are worth.${best && top.length > 1 ? ` The best one alone is ${clMoney(best)}.` : ""}</p>` : ""}
        <ol class="cl-toplist">${top.map((it, i) => `<li><span class="cl-rank ${i < 3 ? "m" + (i + 1) : ""}" aria-label="Number ${i + 1}">${i + 1}</span>${clRowHtml(it)}</li>`).join("")}</ol>
        ${ranked.length > top.length ? `<p class="fine">Showing the top ${top.length} of ${ranked.length} valued.</p>` : ""}`
      : `<p class="cl-hint">None of your ${esc(C[1].toLowerCase())} has a value yet. Add your own estimate on a piece, or let the AI helper take a look.</p>`}
      ${T.unvalued ? `<p class="fine">${clPl(T.unvalued, "piece")} ${T.unvalued === 1 ? "isn't" : "aren't"} ranked - no value yet.</p>` : ""}</div>
    <div class="cl-btns"><button class="cl-ghost" data-clcatgo="${k}">${clIco("coins")} See all ${esc(C[1])}</button>${T.unvalued && its.length ? `<button class="cl-ghost" data-cltab="refresh">${clIco("spark")} Value the rest</button>` : `<button class="cl-ghost" data-cltab="values">${clIco("chart")} Investment Dashboard</button>`}</div>`;
}

// ------------------------------------------------------------ AI VALUE REFRESH (relay task "crefresh": text only, 10 pieces = 1 credit)
// Leaves alone a piece whose latest value the person typed (their estimate or a sale they found) in the last CL_FRESH_DAYS days -
// real evidence never gets buried under a newer AI guess. Every refreshed value is saved as "AI estimate - not sold-price evidence".
const clRefreshable = () => { const cut = addDays(today(), -CL_FRESH_DAYS); return clItems().filter(it => { const v = clLast(it); return !v || v.src === "ai" || v.d < cut; }); };
const clRefreshItem = it => { const v = clLast(it);           // never where it's kept, notes, the cert number, the cost or where it was bought
  return { id: it.id, category: clCat(it.cat)[1], name: it.t, year: it.year || undefined, maker: it.maker || undefined, edition: it.ed || undefined,
    grade: it.grade || undefined, graded: it.cert ? true : undefined, value: v ? clRange(v) : "not valued", valueSource: v ? clSrcWord(v.src) : undefined }; };
function clRefreshHtml() {
  const L = clItems(), todo = clRefreshable(), cost = Math.ceil(todo.length / CL_REFRESH_BATCH), ai = typeof aiOn === "function" && aiOn(), c = clCred(); clCredFetch();
  const R = CL_RUN;
  const res = !R ? "" : R.busy ? `<div class="cl-box"><b>${esc(R.msg)}</b><p class="cl-hint">Keep this page open - each group of 10 takes a few seconds.</p></div>`
    : `<div class="cl-box cl-rdone"><b>${R.updated ? `Updated ${clPl(R.updated, "piece")}` : "No values changed"}</b><p class="cl-hint">${R.used ? `Used ${clPl(R.used, "AI credit")}.` : ""}${R.thin ? ` ${clPl(R.thin, "piece")} had too little to go on.` : ""} New values are labeled AI estimate - not sold-price evidence.</p>${R.err ? `<p class="fine cl-warn">${esc(R.err)}</p>` : ""}</div>`;
  if (!L.length) return `<p class="cl-hint">Add pieces to your collection first.</p>`;
  const can = ai && !clOut(), afford = c && clMetered() ? Math.min(cost, c.left) : cost;
  return `${res}<div class="cl-box"><h3>Refresh Your Values</h3><p class="cl-hint">The AI helper takes a fresh look at what pieces like yours have been selling for, 10 pieces for each AI credit. New values are saved as AI estimates - not sold-price evidence - and your own values stay in each piece's history.</p>
      <div class="cl-vrow"><span>Pieces to refresh</span><b>${todo.length.toLocaleString()}</b></div>
      ${L.length - todo.length ? `<p class="fine">${clPl(L.length - todo.length, "piece")} left alone - you valued ${L.length - todo.length === 1 ? "it" : "them"} yourself in the last ${CL_FRESH_DAYS} days.</p>` : ""}
      ${todo.length ? `<div class="cl-vrow"><span>AI credits it uses</span><b>${cost}</b></div>` : ""}
      ${clMetered() && c ? `<p class="fine">${esc(clCredLine())}.</p>` : ""}</div>
    ${!todo.length ? `<p class="cl-hint">Nothing to refresh right now.</p>` : !ai ? `<p class="fine">${esc(clAiMissing().replace("Snap & Value's AI", "The AI value refresh"))}</p>`
      : !can ? clOutHtml()
      : `${afford < cost ? `<p class="fine cl-warn">You have ${clPl(afford, "credit")} left - this refresh covers the first ${Math.min(todo.length, afford * CL_REFRESH_BATCH)} pieces.</p>` : ""}
        <button class="cl-cta" data-clrefreshgo="1" ${R && R.busy ? "disabled" : ""}>${clIco("spark")} Refresh ${clPl(Math.min(todo.length, afford * CL_REFRESH_BATCH), "piece")} · ${clPl(afford, "credit")}</button>`}
    ${clAutoHtml()}<p class="fine">${CL_CREDIT_NOTE}</p>`;
}
async function clRefreshRun(list, auto) {
  if (CL_RUN && CL_RUN.busy) return;
  const todo = list || clRefreshable(), groups = [];
  for (let i = 0; i < todo.length; i += CL_REFRESH_BATCH) groups.push(todo.slice(i, i + CL_REFRESH_BATCH));
  const R = CL_RUN = { busy: true, msg: "", updated: 0, used: 0, thin: 0, err: "" };
  let done = 0;
  for (const g of groups) {
    if (clOut()) { R.err = "You've used this month's AI credits - the rest keep their values. Credits refill on the 1st."; break; }
    R.msg = `Refreshing ${done + 1}-${done + g.length} of ${todo.length}…`; if (CL_OPEN && CL_TAB === "refresh") showCl("refresh", false);
    try {
      const j = await aiCall("crefresh", JSON.stringify({ items: g.map(clRefreshItem) }));
      R.used++; clCredSet(j.cl_left, j.cl_total);
      const a = typeof aiJSON === "function" ? aiJSON(j.text) : null, got = a && Array.isArray(a.items) ? a.items : [];
      for (const it of g) {
        const x = got.find(y => y && String(y.id) === it.id), live = cl().items[it.id];
        const lo = x ? clNum(x.low) : 0, hi = x ? Math.max(clNum(x.high), lo) : 0;
        if (!live || (!lo && !hi)) { R.thin++; continue; }
        const v = { d: today(), lo: lo || hi, hi: hi || lo, src: "ai", note: "AI value refresh" }, last = clLast(live);
        if (last && last.d === v.d && last.src === "ai") live.vals[live.vals.length - 1] = v; else live.vals.push(v);   // twice in a day: one entry
        live.vals = live.vals.slice(-40); live.up = Date.now(); R.updated++;
      }
      save();
    } catch (e) {
      if (clIsOutErr(e)) { clCredSet(0); R.err = "You've used this month's AI credits - the rest keep their values. Credits refill on the 1st."; }
      else R.err = "The AI helper stopped (" + (e.message || "try again") + ") - the pieces done so far are saved.";
      break;
    }
    done += g.length;
  }
  R.busy = false;
  if (auto && (R.used || !R.err)) { const A = cl().auto; A.ym = clYm(); A.n = R.updated; A.used = R.used; save(); }   // the relay down with nothing done: try again next open
  if (CL_OPEN && CL_TAB === "refresh") showCl("refresh", false); render();
  if (!auto || R.updated) toast(R.updated ? `🔄 ${clPl(R.updated, "value")} ${auto ? "kept current" : "refreshed"}` : "No values changed");
}
// KEEP VALUES CURRENT (11/29 Scott: "running price of pieces they do"): opt-in. Once a month, when Collection Hub opens, the AI helper
// refreshes the pieces whose newest value is oldest (never one they valued themselves in the last 30 days), at most the credits they
// picked (10 pieces a credit). Saved as AI estimates - not sold-price evidence. Trial phones and phones without the AI never run it.
let CL_AUTO_TRIED = false;
function clAutoList() {
  const A = cl().auto, n = A.cap * CL_REFRESH_BATCH, c = clCred(), left = clMetered() && c ? c.left * CL_REFRESH_BATCH : n;
  return clRefreshable().sort((a, b) => ((clLast(a) || {}).d || "") < ((clLast(b) || {}).d || "") ? -1 : 1).slice(0, Math.min(n, left));
}
function clAutoRun() {
  const A = cl().auto;
  if (CL_AUTO_TRIED || !A.on || A.ym === clYm() || !(typeof aiOn === "function" && aiOn()) || clOut() || (CL_RUN && CL_RUN.busy)) return;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return;
  CL_AUTO_TRIED = true;
  const L = clAutoList();
  if (!L.length) { A.ym = clYm(); A.n = 0; A.used = 0; save(); return; }
  clRefreshRun(L, true);
}
function clAutoHtml() {
  const A = cl().auto, ai = typeof aiOn === "function" && aiOn();
  return `<div class="cl-box cl-autobox"><h3>Keep Values Current <button class="cl-chip ${A.on ? "on" : ""}" data-clauto="toggle" aria-pressed="${A.on}">${A.on ? "On" : "Off"}</button></h3>
    <p class="cl-hint">Once a month, the AI helper refreshes the values that have gone longest without a look - never one you valued yourself in the last ${CL_FRESH_DAYS} days. Saved as AI estimates, not sold-price evidence.</p>
    <label class="field">At most <select data-clautocap="1" aria-label="Most AI credits a month">${CL_AUTO_CAPS.map(n => `<option value="${n}" ${A.cap === n ? "selected" : ""}>${clPl(n, "credit")} a month (${n * CL_REFRESH_BATCH} pieces)</option>`).join("")}</select></label>
    ${A.on && A.ym === clYm() ? `<p class="fine">This month: ${clPl(A.n, "value")} updated, ${clPl(A.used, "credit")} used. Next run: the 1st.</p>` : A.on ? `<p class="fine">Runs the next time Collection Hub opens.</p>` : ""}
    ${!ai ? `<p class="fine">${esc(clAiMissing().replace("Snap & Value's AI", "Keeping values current"))}</p>` : ""}</div>`;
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
    <p class="fine">A grade isn't guaranteed - if it comes back lower, the graded value drops too.</p>
    ${clValOn() ? clvGradeHtml() : ""}`;
}

// ------------------------------------------------------------ SELL IT THROUGH USEMART
function clListing(it) {
  const c = clCat(it.cat);
  const title = [it.year, it.t, it.ed, clGradeQ(it)].filter(Boolean).join(" ").slice(0, 80);
  const facts = [`Category: ${c[1]}`, it.year ? `Year: ${it.year}` : "", it.maker ? `${c[3]}: ${it.maker}` : "", it.ed ? `${c[4]}: ${it.ed}` : "",
    it.grade ? `Grade / condition: ${it.grade}` : "", it.cert ? `Certification #: ${it.cert}` : ""].filter(Boolean);
  return { title, text: [title, "", ...facts, ...(it.notes ? ["", it.notes] : [])].join("\n").trim() };
}
// 12/16 UseMart N195 IS LIVE (its /api/health says handoff_link; Scott's master list 10.4 "Sell collectible: Collection Hub -> UseMart"):
// usemart.net/#sell?title=&price=&cat=&from=&desc= fills only EMPTY boxes on List an Item, and nothing posts until the seller presses Post.
// Everything sits after the #, so it stays on the phone until they post. Title <= 120, words <= 2000. UseMart takes out links and phone numbers;
// the same is done here, so a 10-digit certification number (it reads like a phone number) is left off instead of leaving an empty line.
// Price only from a sale they found or their own number, never from an AI guess.
const CL_UM_CAT = { coins: "antiques", comics: "antiques", cards: "antiques", games: "toys_games", toys: "toys_games", watches: "clothing", jewelry: "clothing", vinyl: "books_music", antiques: "antiques" };
function clUseMartDraft(it) {
  const L = clListing(it), v = clLast(it), T = v && v.src !== "ai" ? clTiers(v) : null;
  const scrub = s => String(s).replace(/(https?:\/\/\S*|www\.\S*|\(?\b\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b)/gi, "").trim();
  const desc = L.text.split("\n").filter(x => !/^Certification #:/.test(x) || scrub(x).length > 17).map(scrub).join("\n");
  return { title: scrub(L.title).slice(0, 120), desc: desc.slice(0, 2000), price: T ? Math.round(T.typical) : 0, cat: CL_UM_CAT[it.cat] || "antiques" };
}
function clUseMartLink(it) {
  const d = clUseMartDraft(it), e = s => encodeURIComponent(s.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/g, "")); let desc = d.desc;   // half an emoji (cut at the limit) would stop the page
  while (e(desc).length > 5200) desc = desc.slice(0, -40);   // UseMart reads the first 6,000 characters of the link
  return `${CL_USEMART}#sell?title=${e(d.title)}${d.price ? `&price=${d.price}` : ""}&cat=${d.cat}&from=${e("Collection Hub")}&desc=${e(desc)}`;
}
function clSellHtml() {
  const it = clItem(CL_CUR); if (!it) return `<p class="cl-hint">That piece isn't here any more.</p>`;
  const L = clListing(it), v = clLast(it);
  return `${clValOn() ? clvSellHoldHtml(it) : ""}<p class="cl-hint">Tap List it on UseMart and the form opens with this filled in. Add your photos there, check it, then press Post.</p>
    <div class="cl-box"><h3>${esc(L.title)}</h3><pre class="cl-listing">${esc(L.text)}</pre>
      ${v ? `<p class="fine">Pricing idea: ${v.src === "sold" ? `you found a sale at ${clRange(v)}` : `your latest ${v.src === "ai" ? "AI estimate (not sold-price evidence)" : "estimate"} is ${clRange(v)}`} - check recent sold prices first.</p>` : `<p class="fine">Check recent sold prices before you set a price.</p>`}</div>
    <div class="cl-btns"><a class="cl-cta" href="${esc(clUseMartLink(it))}" target="_blank" rel="noopener">${clIco("link")} List it on UseMart</a><button class="cl-ghost" data-clcopy="${esc(it.id)}">${clIco("copy")} Copy listing</button></div>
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
    <div class="cl-btns no-print">${CAN_PRINT ? `<button class="cl-cta" data-clprint="1">${clIco("print")} Print or save as PDF</button>` : `<button class="cl-cta" data-clpdf="1" style="grid-column:1/-1">${clIco("file")} Save as PDF</button><button class="cl-ghost" data-clrepshare="1">${clIco("link")} Share the report</button>`}<button class="cl-ghost" data-clcsv="1">${clIco("file")} Export Inventory (CSV)</button></div>`;
}
// 12/21 (Scott): the report as a PDF FILE, for the Play apps (they can't print) - the same table and the same words as the printed page.
function clReportPdf() {
  const L = clItems().slice().sort((a, b) => clVal(b) - clVal(a)), T = clTotals(L), ins = L.reduce((s, it) => s + it.ins, 0);
  return pdfMake("Collection Insurance Report", [{ h: "Collection Insurance Report" }, { p: [S.name, prettyD(today()), clPl(L.length, "item")].filter(Boolean).join(" · "), gray: true }, { gap: 10 },
    { table: { cols: [{ t: "Item", w: 0.36 }, { t: "Grade / cert", w: 0.19 }, { t: "Cost", w: 0.13, r: 1 }, { t: "Value", w: 0.18, r: 1 }, { t: "Insured", w: 0.14, r: 1 }],
      rows: L.length ? L.map(it => { const v = clLast(it); return [`${it.t}\n${[clCat(it.cat)[1], it.year].filter(Boolean).join(" · ")}`, [it.grade, it.cert ? "#" + it.cert : ""].filter(Boolean).join(" · ") || "–",
        it.cost ? clMoney(it.cost) : "–", v ? clRange(v) + (v.src === "ai" ? "*" : "") : "–", it.ins ? clMoney(it.ins) : "–"]; }) : [["No items yet.", "", "", "", ""]],
      foot: ["Total", "", clMoney(T.invested), clMoney(T.value), clMoney(ins)] } },
    { gap: 12 }, { p: "Values are the owner's own estimates, sale prices they found, or an AI helper's guess (marked *) - not appraisals. Photos are kept in Collection Hub on the owner's phone.", small: true, gray: true }],
    "Made with Collection Hub");
}
// The same report as words, for a phone that can't print (the Play apps).
function clReportText() {
  const L = clItems().slice().sort((a, b) => clVal(b) - clVal(a)), T = clTotals(L), ins = L.reduce((s, it) => s + it.ins, 0);
  return [`Collection Insurance Report${S.name ? " · " + S.name : ""} · ${prettyD(today())} · ${clPl(L.length, "item")}`, "",
    ...L.map(it => { const v = clLast(it); return `- ${it.t}${it.year ? ` (${it.year})` : ""}${[it.grade, it.cert ? "#" + it.cert : "", it.cost ? `cost ${clMoney(it.cost)}` : "", v ? `value ${clRange(v)}${v.src === "ai" ? "*" : ""}` : "", it.ins ? `insured ${clMoney(it.ins)}` : ""].filter(Boolean).map(x => ` · ${x}`).join("")}`; }), "",
    `Total: cost ${clMoney(T.invested)} · value ${clMoney(T.value)} · insured ${clMoney(ins)}`, "Values are the owner's own estimates, sale prices they found, or an AI helper's guess (marked *) - not appraisals."].join("\n");
}
function clShareText(title, text, done) {
  if (navigator.share) navigator.share({ title, text }).catch(() => {});
  else if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => toast(done), () => toast("Couldn't copy - try again"));
  else toast("Couldn't share on this phone");
}
function clCsv() {
  const q = s => { s = String(s == null ? "" : s); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;   // a typed "=..." opens as text in a spreadsheet, never as a formula
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const head = ["Item", "Category", "Year", "Maker / brand", "Edition / issue", "Grade / condition", "Certification #", "Cost", "Other costs", "Bought", "Bought from", "Value low", "Value high", "Value source", "Value date", "Insured for", "Kept at", "Groups / tags", "Sold on", "Sold for", "Selling fees", "Shipping paid", "Notes"];
  const rows = clAllItems().sort((a, b) => a.t.localeCompare(b.t)).map(it => { const v = clLast(it), ex = clInvested(it) - (it.cost || 0), S = it.sold || {};
    return [it.t, clCat(it.cat)[1], it.year, it.maker, it.ed, it.grade, it.cert, it.cost || "", ex || "", it.bought, it.where, v ? v.lo : "", v ? v.hi : "", v ? (v.src === "ai" ? "AI estimate (not sold-price evidence)" : v.src === "sold" ? "Sale price found" : "Owner's estimate") : "", v ? v.d : "", it.ins || "", it.keep,
      it.tags.join("; "), S.d || "", S.price || "", S.price ? S.fees : "", S.price ? S.ship : "", it.notes].map(q).join(","); });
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
// ------------------------------------------------------------ CLOUD PHOTOS (11/29; the plan's 10 GB) - see the header
const CL_CLOUD_URL = "https://photohub-cloud.photohub-cloud.workers.dev";
const CL_PASS_KEY = "collectionhub.cloudpass";                    // this phone's cloud pass { token, exp, gb } - from the relay
const CL_SYNC_MAX = 25;                                           // photos backed up in one pass (Cloudflare's free plan is shared)
let CL_SYNC = null, CL_SYNC_AT = 0, CL_CLOUD_MSG = "", CL_WIPING = false;
// A cloud that answers "no" (a relay without the cloud yet, a cloud not set up yet, a refused pass, a busy service): this phone waits
// CL_BACK_MS before asking again - it never keeps knocking (Cloudflare's free requests are shared, and the relay has its own limits).
let CL_BACK = 0;
const CL_BACK_MS = 30 * 60 * 1000;
const CL_PULLS = new Set();
const clCloudWho = () => clMetered() ? "member" : typeof aiPass === "function" && aiPass() ? "owner" : "";   // who can have a pass
const clCloudOn = () => !!clCloudWho() && cl().cloud.on !== false && typeof fetch !== "undefined" && typeof AI_URL !== "undefined" && Date.now() >= CL_BACK;
const clPassFor = () => clMetered() ? "m:" + String(aiBuyer()).toLowerCase() : typeof aiPass === "function" && aiPass() ? "owner" : "";   // a pass belongs to one sign-in
function clPassRead() { try { const p = JSON.parse(localStorage.getItem(CL_PASS_KEY) || "null"); return p && p.token && p.for === clPassFor() && p.exp > Date.now() / 1000 + 300 ? p : null; } catch (e) { return null; } }
async function clPass() {
  const have = clPassRead(); if (have) return have;
  const body = { task: "clcloud", app: APP_ID };
  if (clMetered()) { body.buyer = aiBuyer(); body.device = deviceId(); } else if (typeof aiPass === "function" && aiPass()) body.pass = aiPass(); else return null;
  let j = {}; try { j = await (await fetch(AI_URL, { method: "POST", body: JSON.stringify(body) })).json(); } catch (e) { return null; }
  if (!j || !j.token) { CL_BACK = Date.now() + CL_BACK_MS; CL_CLOUD_MSG = /unknown task/i.test(String(j && j.error || "")) ? "Cloud backup arrives with the next update." : ""; return null; }
  const p = { token: String(j.token), exp: Number(j.exp) || 0, gb: Number(j.gb) || 0, for: clPassFor() }; CL_CLOUD_MSG = "";
  try { localStorage.setItem(CL_PASS_KEY, JSON.stringify(p)); } catch (e) { /* private mode: asked again next time */ }
  return p;
}
async function clCloud(path, opts = {}, again = true) {           // one request to the cloud with this phone's pass (a refused pass: a new one, once)
  const p = await clPass(); if (!p) throw new Error("no cloud pass");
  const r = await fetch(CL_CLOUD_URL + path, { ...opts, headers: { ...(opts.headers || {}), Authorization: "CL " + p.token } });
  if (r.status === 401 && again) { try { localStorage.removeItem(CL_PASS_KEY); } catch (e) { /* private mode */ } return clCloud(path, opts, false); }
  if (!r.ok && r.status !== 413 && r.status !== 404) CL_BACK = Date.now() + CL_BACK_MS;   // refused again / not set up / busy: wait (full and "not here" are answers)
  return r;
}
const clBytes = d => Uint8Array.from(atob(String(d).split(",")[1] || ""), c => c.charCodeAt(0));
const clHex = async (alg, b) => [...new Uint8Array(await crypto.subtle.digest(alg, b))].map(x => x.toString(16).padStart(2, "0")).join("");
const clWaiting = () => { const M = cl().cloud.map; return clAllItems().reduce((n, it) => n + it.ph.filter(id => !M[id]).length, 0); };
function clCloudSync(now) {                                       // back up the photos not in the cloud yet - a few at a time, never twice at once
  if (CL_SYNC || !clCloudOn() || cl().cloud.full) return CL_SYNC;
  if (!now && Date.now() - CL_SYNC_AT < 60000) return null;
  CL_SYNC_AT = Date.now();
  CL_SYNC = (async () => {
    const C = cl(), want = clAllItems().flatMap(it => it.ph).filter((id, i, a) => !C.cloud.map[id] && a.indexOf(id) === i);
    let n = 0;
    for (const id of want.slice(0, CL_SYNC_MAX)) {
      const d = CL_IMG[id] || await clIdb("readonly", st => st.get(id)).catch(() => null); if (!d) continue;
      const b = clBytes(d); if (!b.length) continue;
      const sha = await clHex("SHA-256", b), sha1 = await clHex("SHA-1", b);
      const r = await clCloud("/v1/cl/photos/" + sha, { method: "PUT", body: b, headers: { "Content-Type": "image/jpeg", "X-PH-SHA1": sha1 } });
      if (r.status === 413) { const j = await r.json().catch(() => ({})); if (j.full) { C.cloud.full = true; save(); } break; }
      if (!r.ok) break;                                           // offline, busy: the next pass tries again
      C.cloud.map[id] = sha; n++; save();
    }
    if (n) delete C.cloud.use;                                    // counted fresh next time the plan box opens
  })().catch(() => { /* no pass, offline: the next pass */ }).finally(() => { CL_SYNC = null; if (CL_OPEN && CL_TAB === "more") showCl(); });
  return CL_SYNC;
}
async function clPull(id) {                                       // one photo back from the cloud onto this phone
  const sha = cl().cloud.map[id];
  if (!sha || CL_PULLS.has(id) || !clCloudOn()) return null;
  CL_PULLS.add(id);
  try {
    const r = await clCloud("/v1/cl/photos/" + sha); if (!r.ok) return null;
    const blob = await r.blob();
    const d = await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(String(f.result)); f.onerror = () => no(f.error); f.readAsDataURL(blob); });
    const dd = d.replace(/^data:[^;,]*;/, "data:image/jpeg;");
    await clIdb("readwrite", st => st.put(dd, id)); CL_IMG[id] = dd;
    return dd;
  } catch (e) { return null; } finally { CL_PULLS.delete(id); }
}
function clCloudDel(id) {                                         // a photo taken off a piece: its cloud copy goes too (unless another photo is the same picture)
  // S.cl read directly, never cl(): this runs in the middle of a save, and cl()'s tidy-up must not touch the piece being saved
  const K = S.cl && S.cl.cloud, M = K && K.map, sha = M && M[id]; if (!sha) return;
  delete M[id];
  if (Object.values(M).includes(sha) || K.on === false || !clCloudWho()) return;
  clCloud("/v1/cl/photos/" + sha, { method: "DELETE" }).then(() => { delete K.use; }).catch(() => { /* the copy stays; Delete my cloud photos clears it */ });
}
async function clCloudUse(force) {                                // how much is stored - asked when the plan box opens, at most every 6 hours
  const C = cl(); if (!clCloudOn()) return;
  if (!force && C.cloud.use && Date.now() - C.cloud.use.at < 6 * 3600 * 1000) return;
  try {
    const r = await clCloud("/v1/cl/me"); if (!r.ok) return;
    const j = await r.json();
    C.cloud.use = { at: Date.now(), bytes: Number(j.bytes) || 0, photos: Number(j.photos) || 0, limit: Number(j.limitBytes) || 0 };
    if (C.cloud.full && C.cloud.use.bytes < C.cloud.use.limit * 0.98) C.cloud.full = false;   // more room (deleted photos, a bigger plan)
    save(); if (CL_OPEN && CL_TAB === "more") showCl();
  } catch (e) { /* offline */ }
}
async function clCloudWipe() {                                    // "Delete my cloud photos": all of them, 40 a request; this phone keeps its own
  if (CL_WIPING) return; CL_WIPING = true; showCl();
  let removed = 0;
  try {
    for (let i = 0; i < 500; i++) {
      const r = await clCloud("/v1/cl/wipe", { method: "POST" }); if (!r.ok) break;
      const j = await r.json(); removed += Number(j.removed) || 0;
      if (!j.more) { const C = cl(); C.cloud.map = {}; C.cloud.full = false; delete C.cloud.use; save(); break; }
    }
  } catch (e) { /* offline: the rest stay */ }
  CL_WIPING = false; CL_ARM = ""; toast(`☁️ ${clPl(removed, "photo")} deleted from the cloud - this phone keeps its own`); showCl();
}
const clGB = b => (b / 1e9 < 0.1 ? (b / 1e6).toFixed(0) + " MB" : (b / 1e9).toFixed(1) + " GB");
function clCloudHtml() {
  const gb = (typeof PLAN !== "undefined" && PLAN.COLLECTION_CLOUD_GB) || 10, C = cl(), who = clCloudWho();
  const web = !(typeof STORE_MODE !== "undefined" && STORE_MODE), more = web && typeof PLAN !== "undefined" && PLAN.COLLECTION_STORAGE_URL;
  if (!who) { try { localStorage.removeItem(CL_PASS_KEY); } catch (e) { /* private mode */ } }   // no plan on this phone (any more): no pass kept
  if (!who) return `<p class="cl-hint">☁️ Cloud photo backup: ${gb} GB with the Collection Hub plan. Today every photo is kept on this phone.</p>`;
  if (C.cloud.on !== false) { clCloudUse(); clCloudSync(); }
  const U = C.cloud.use, wait = clWaiting();
  return `<div class="cl-cloud"><div class="cl-vrow"><span>☁️ Back up my photos to the cloud</span><button class="cl-chip ${C.cloud.on !== false ? "on" : ""}" data-clcloud="toggle" aria-pressed="${C.cloud.on !== false}">${C.cloud.on !== false ? "On" : "Off"}</button></div>
    ${C.cloud.on === false ? `<p class="fine">Off: new photos stay on this phone only.</p>`
      : `${U ? `<div class="cl-vrow"><span>${clGB(U.bytes)} of ${clGB(U.limit)} used</span><b>${clPl(U.photos, "photo")}</b></div>` : `<p class="fine">Counting what's in the cloud…</p>`}
        ${C.cloud.full ? `<p class="fine cl-warn">Your cloud storage is full - new photos stay on this phone.</p>` : wait ? `<p class="fine">${clPl(wait, "photo")} waiting to back up.</p>` : U ? `<p class="fine">Every photo is backed up. On a new phone they come back when you restore your backup.</p>` : ""}
        ${CL_CLOUD_MSG ? `<p class="fine">${esc(CL_CLOUD_MSG)}</p>` : ""}`}
    ${more ? `<a class="cl-ghost" href="${esc(PLAN.COLLECTION_STORAGE_URL)}" target="_blank" rel="noopener">${clIco("plus")} Add ${(PLAN.COLLECTION_STORAGE_GB || 50)} GB - ${esc(PLAN.COLLECTION_STORAGE_MONTHLY)}</a>` : ""}
    ${C.cloud.on !== false && (U && U.photos || Object.keys(C.cloud.map).length) ? `<button class="cl-link danger" data-clcloud="wipe">${CL_WIPING ? "Deleting…" : CL_ARM === "wipe" ? "Tap again to delete every cloud photo" : "Delete my cloud photos"}</button>` : ""}</div>`;
}
function clPlanHtml() {
  const c = clCred(), url = clMoreCredUrl(), n = (typeof PLAN !== "undefined" && PLAN.COLLECTION_AI_CREDITS) || 100, gb = (typeof PLAN !== "undefined" && PLAN.COLLECTION_CLOUD_GB) || 10; clCredFetch();
  return `<div class="cl-box cl-planbox"><h3>Your Plan, AI Credits &amp; Cloud</h3>
    <p class="cl-hint">${n} AI credits every month with the Collection Hub plan. ${CL_CREDIT_NOTE}</p>
    ${clMetered() && c ? `<div class="cl-vrow"><span>Left this month</span><b>${c.left.toLocaleString()} of ${c.total.toLocaleString()}</b></div><p class="fine">They refill on the 1st.</p>` : ""}
    ${url ? `<a class="cl-ghost" href="${esc(url)}" target="_blank" rel="noopener">${clIco("plus")} Add 100 AI credits a month - ${esc(PLAN.COLLECTION_CREDITS_MONTHLY)}</a>` : ""}
    ${clCloudHtml()}</div>`;
}
function clMoreHtml() {
  return `<div class="cl-more">
    <button class="cl-row" data-cltab="scan">${clIco("camera")}<span class="grow"><b>Snap &amp; Value</b><small>Photo in, the AI helper's guess, you check it</small></span></button>
    <button class="cl-row" data-cltab="values">${clIco("chart")}<span class="grow"><b>Investment Dashboard</b><small>Value, invested, gains, sold profit, value history, your movers</small></span></button>
    <button class="cl-row" data-cltab="deal">${clIco("scale")}<span class="grow"><b>Should I Buy It?</b><small>An asking price vs your saved sales and estimates</small></span></button>
    <button class="cl-row" data-cltab="vars">${clIco("layers")}<span class="grow"><b>Variation Finder</b><small>Mint marks, varieties and printings</small></span></button>
    <button class="cl-row" data-cltab="watch">${clIco("star")}<span class="grow"><b>Watchlist</b><small>Pieces you want</small></span></button>
    <button class="cl-row" data-cltab="missing">${clIco("search")}<span class="grow"><b>Missing From My Collection</b><small>What your tracked sets still need</small></span></button>
    <button class="cl-row" data-cltab="learn">${clIco("file")}<span class="grow"><b>Learn</b><small>Guides for what you collect</small></span></button>
    <button class="cl-row" data-cltab="radar">${clIco("target")}<span class="grow"><b>Collector Radar</b><small>Keys, sets your pieces fit, grading worth checking</small></span></button>
    <button class="cl-row" data-cltab="prefs">${clIco("layers")}<span class="grow"><b>What You Collect</b><small>The kinds that show first</small></span></button>
    <button class="cl-row" data-cltab="report">${clIco("shield")}<span class="grow"><b>Insurance Report</b><small>${CAN_PRINT ? "Print or save as PDF" : "Save it as a PDF, or share it"}</small></span></button>
    <button class="cl-row" data-clcsv="1">${clIco("file")}<span class="grow"><b>Export Inventory</b><small>A spreadsheet file (CSV) of every piece</small></span></button>
    <button class="cl-row" data-clgrade="">${clIco("scale")}<span class="grow"><b>Should I Get It Graded?</b><small>Raw vs graded, after fees</small></span></button>
    <button class="cl-row" data-clask="1">${clIco("spark")}<span class="grow"><b>Ask Collection Hub</b><small>Questions about your own collection</small></span></button>
    <button class="cl-row" data-clsettings="1">${clIco("menu")}<span class="grow"><b>Settings &amp; backup</b><small>Backup, your name, unlock</small></span></button>
    ${clPlanHtml()}
    <div class="cl-box"><h3>About values</h3><p class="cl-hint">Collection Hub labels every value: <b>your estimate</b>, a <b>real sale you found</b>, or the <b>AI helper's guess</b> from your photo (never sold-price evidence). Asking prices are never values. Research sold prices from any piece's page.</p></div></div>`;
}

// ------------------------------------------------------------ clicks
function clClick(ds) {
  if (typeof MODE === "undefined" || MODE !== "collection") return false;
  if (ds.clsettings) { hideCl(); if (typeof openSettings === "function") openSettings(); return true; }   // 11/30 fix: close this sheet, THEN Settings
  if (ds.clask) { hideCl(); if (typeof showAsk === "function") showAsk(); return true; }                   // (data-open / data-ask were handled before clClick)
  if (ds.clclose && !ds.ask && !ds.open) { hideCl(); render(); return true; }
  if (ds.clclose) { hideCl(); return false; }           // Ask / ⚙ from More: close ours, let the engine open its own
  if (ds.clback) { clBack(); return true; }
  if (clSetsOn() && clsClick(ds)) { clNavEnsure(); return true; }
  if (clValOn() && clvClick(ds)) { clNavEnsure(); return true; }
  if (clIntelOn() && cliClick(ds)) { clNavEnsure(); return true; }
  if (ds.cltopcat) { CL_TOPCAT = CL_CATS.some(c => c[0] === ds.cltopcat) ? ds.cltopcat : ""; showCl("cattop"); clNavEnsure(); return true; }   // 12/05 Top Valued, one kind
  if (ds.cltag !== undefined) { CL_TAG = ds.cltag; if (ds.clcat) CL_CAT = ds.clcat; if (CL_TAG && CL_TAG !== "__sold") CL_SORT = "issue"; if (!ds.cltab) { showCl(); return true; } }   // 12/01 a run: #1 up
  if (ds.cltab) { if (ds.clroot) CL_STACK = []; clReset(); if (ds.cltab === "scan") CL_MSG = ""; showCl(ds.cltab, !ds.clroot); clNavEnsure(); return true; }
  if (ds.clitem) { CL_CUR = ds.clitem; clReset(); showCl("item"); clNavEnsure(); return true; }
  if (ds.clcatgo) { CL_CAT = ds.clcatgo; CL_STACK = []; showCl("list", false); clNavEnsure(); return true; }
  if (ds.clcat) { CL_CAT = ds.clcat; if (CL_CAT === "comics") CL_SORT = "issue"; showCl(); return true; }
  if (ds.cladd !== undefined) { CL_DRAFT = null; CL_CUR = ""; clReset(); showCl("edit"); return true; }
  if (ds.cledit) { CL_DRAFT = null; CL_CUR = ds.cledit; clReset(); showCl("edit"); return true; }
  if (ds.clgrade !== undefined) { CL_CUR = ds.clgrade; CL_GRADE = null; showCl("grade"); return true; }
  if (ds.clsell) { CL_CUR = ds.clsell; showCl("sell"); return true; }
  if (ds.cldel) {
    if (CL_ARM !== "del:" + ds.cldel) { CL_ARM = "del:" + ds.cldel; showCl(); return true; }
    const it = clItem(ds.cldel); if (it) { it.ph.forEach(clPhotoDel); delete cl().items[ds.cldel]; save(); toast("Deleted " + it.t); }
    CL_ARM = ""; CL_STACK = []; showCl("list", false); render(); return true;
  }
  if (ds.clrefreshgo) { clRefreshRun(); return true; }
  if (ds.clmanyadd) { clSnapManyAdd(); return true; }
  if (ds.clsnapadd) { clSnapAdd(); return true; }                                                            // 12/12 the result card
  if (ds.clsnapfix) { if (CL_DRAFT) { CL_CUR = ""; clReset(); showCl("edit"); } return true; }
  if (ds.clsnapno) { CL_DRAFT = null; CL_STACK = CL_STACK.filter(x => !["scan", "snapcard"].includes(x)); clReset(); showCl("scan", false); return true; }
  if (ds.clneed) { clNeedAct(ds.clneed); return true; }
  if (ds.cladded === "undo") { clAddedUndo(); return true; }
  if (ds.cladded) { CL_ADDED = null; showCl(); return true; }
  if (ds.clcovers) { CL_COVERQ = { ids: clFiltered().filter(it => !it.sold && !it.ph.length && clIsCover(it)).map(it => it.id), i: 0 }; showCl("covers"); return true; }
  if (ds.clcoverskip) { if (CL_COVERQ) CL_COVERQ.i++; showCl(); return true; }
  if (ds.clmanyone) { const M = CL_MANY; if (!M) return true; const x = M.items[0];
    CL_DRAFT = { img: M.imgs[0], imgs: M.imgs, snap: true, yes: {}, no: {}, f: { cat: x.cat, t: x.t }, ai: null }; CL_MANY = null; CL_CUR = ""; showCl("edit"); return true; }
  if (ds.clauto === "toggle") { const A = cl().auto; A.on = !A.on; save(); toast(A.on ? `🔄 On - up to ${clPl(A.cap * CL_REFRESH_BATCH, "piece")} now, then once a month` : "Keep values current is off"); showCl(); if (A.on) { CL_AUTO_TRIED = false; clAutoRun(); } return true; }
  if (ds.clcloud === "toggle") { const C = cl(); C.cloud.on = C.cloud.on === false; save(); if (C.cloud.on) clCloudSync(true); showCl(); return true; }
  if (ds.clcloud === "wipe") { if (CL_ARM !== "wipe") { CL_ARM = "wipe"; showCl(); return true; } clCloudWipe(); return true; }
  if (ds.clcsv) { clDownload(`collection-hub-inventory-${today()}.csv`, clCsv(), "text/csv"); toast("📄 Inventory saved as a spreadsheet file"); return true; }
  if (ds.clpdf) { try { pdfSave(`collection-insurance-report-${today()}.pdf`, clReportPdf()); toast("📄 Your PDF is ready"); } catch (e) { toast("Couldn't make the PDF - Share the report still works"); } return true; }
  if (ds.clrepshare) { clShareText("Collection Insurance Report", clReportText(), "📋 Report copied"); return true; }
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
  if (t.dataset && t.dataset.clmany !== undefined && CL_MANY) { const x = CL_MANY.items[Number(t.dataset.clmany)]; if (x) { x.on = t.checked; showCl(); } return; }
  if (t.dataset && t.dataset.clsortsel) { CL_SORT = ["new", "value", "name", "issue"].includes(t.value) ? t.value : "new"; showCl(); return; }
  if (t.dataset && t.dataset.clcover && t.files && t.files[0]) { clCoverAdd(t.dataset.clcover, t.files[0]); return; }      // 12/01 one tap: the cover photo
  if (t.dataset && t.dataset.clnext && t.files && t.files.length) { const F = [...t.files]; CL_STACK = CL_STACK.filter(x => x !== "item"); clSnap(F, CL_HINT); return; }   // 12/12 Snap the next one
  if (t.dataset && t.dataset.clback2 && t.files && t.files[0] && CL_DRAFT) { const D = CL_DRAFT;
    clShrink(t.files[0], 1024).then(d => { D.imgs.push(d); toast("📷 Back photo added - it's saved with the piece"); if (CL_DRAFT === D && CL_OPEN) showCl(); }, e => toast(e.message || "That photo couldn't be read")); return; }
  if (t.dataset && t.dataset.clautocap) { const n = Number(t.value); cl().auto.cap = CL_AUTO_CAPS.includes(n) ? n : 3; save(); showCl(); return; }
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
  if (clSetsOn() && clsSubmit(f, data)) return true;
  if (clValOn() && clvSubmit(f, data)) return true;
  if (D.clsnap) {
    const inp = f.querySelector("input[name=photo]"), files = inp && inp.files ? [...inp.files].filter(x => x.size) : (data.photo && data.photo.size ? [data.photo] : []);
    if (!files.length) { CL_DRAFT = { img: "", f: { cat: CL_CATS.some(c => c[0] === data.cat) ? data.cat : "" }, ai: null }; CL_CUR = ""; showCl("edit"); return true; }
    clSnap(files, CL_CATS.some(c => c[0] === data.cat) ? data.cat : ""); return true;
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
    grade: clTxt(data.grade, 40), cert: clTxt(data.cert, 40), key: clTxt(data.key, 40), rarity: clTxt(data.rarity, 40), cost: clNum(data.cost), bought: clIsD(data.bought) ? data.bought : "", where: clTxt(data.where, 60),
    ins: clNum(data.ins), keep: clTxt(data.keep, 60), notes: clTxt(data.notes, 600), up: Date.now(),
    tags: clTags(String(data.tags || "").split(",")) });
  if (!Array.isArray(it.exp)) it.exp = []; if (!Array.isArray(it.comps)) it.comps = [];
  const lo = clNum(data.lo), hi = Math.max(clNum(data.hi), lo), last = clLast(it), ai = id === "new" && CL_DRAFT && CL_DRAFT.ai;
  if ((lo || hi) && (!last || last.lo !== (lo || hi) || last.hi !== (hi || lo)))
    it.vals.push({ d: today(), lo: lo || hi, hi: hi || lo, src: ai && ai.lo && (lo || hi) === ai.lo && (hi || lo) === ai.hi ? "ai" : "me", note: ai && ai.lo && (lo || hi) === ai.lo ? "from Snap & Value" : "" });
  try {
    const file = data.photo && data.photo.size ? data.photo : null;
    if (file) it.ph.push(await clPhotoPut(await clShrink(file, 1280)));
    else if (id === "new" && CL_DRAFT && (CL_DRAFT.imgs || [CL_DRAFT.img]).filter(Boolean).length) for (const d of (CL_DRAFT.imgs || [CL_DRAFT.img]).filter(Boolean).slice(0, 6)) it.ph.push(await clPhotoPut(d));   // 11/30 every photo of the snap
    it.ph.slice(0, -6).forEach(clPhotoDel); it.ph = it.ph.slice(-6);   // the oldest photo past 6 is removed from the phone too, not left behind
  } catch (e) { toast("The photo couldn't be saved (" + (e.message || "the phone may be full") + ") - the rest is saved"); }
  if (id === "new" && CL_DRAFT && CL_DRAFT.snap) { const A = clAddedNew(); clPlace(it, A, CL_DRAFT.yes, CL_DRAFT.no); CL_ADDED = A; }   // 12/12 off the need list, and the note that stays on
  else C.items[it.id] = it;
  save(); CL_DRAFT = null; CL_CUR = it.id; buzz(); clCloudSync(true);   // 11/29 its photo to the cloud
  toast(id === "new" ? (clSetsOn() && clsRadarNote(it)) || "✨ Added to your collection" : "Saved ✓");
  CL_STACK = CL_STACK.filter(x => !["edit", "scan", "snapcard"].includes(x)); showCl("item", false); render();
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
        value: v ? clRange(v) : "not valued", valueSource: v ? clSrcWord(v.src) : undefined, key: it.key || undefined, groups: it.tags.length ? it.tags : undefined }; }),
    sales: clValOn() ? clvContext() : undefined,
    sets: clSetsOn() ? clsContext() : undefined };
}
