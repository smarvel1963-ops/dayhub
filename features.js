/* SAVE AS: features.js · LOCATION: C:/MarvelApps/dayhub/features.js
 * DAY HUB SWITCHBOARD (Scott 10/3: "make it a workable and saleable project and
 * then have things to turn on once approved"). Loaded FIRST (before app.js) by
 * index.html and ../cruisehub/index.html.
 *
 * Every switch defaults OFF. OFF = Day Hub behaves like v0.39 for everyone,
 * except GMAIL off hides the Gmail connect from phones that never connected it.
 * Each switch waits for an approval - see docs/LAUNCH_SWITCHES.md for what,
 * the steps, how to flip it, and how to check it worked.
 *
 * To turn one on for EVERYONE: change false -> true here, bump the version
 * (app.js VERSION, version.json, sw.js CACHE), run the tests, push.
 * To try one on ONE phone first: Settings -> tap the version line 7 times ->
 * Owner switches. That is stored on that phone only (localStorage
 * "dayhub.owner") and never leaves it.
 */
"use strict";
const SWITCHES = Object.freeze({
  PRO_GATE: true,     // ON 2026-10-03 (Scott "go": Whop product live). OFF = everything free, no Pro section anywhere.
  TRAVEL_CAL: false,  // Cruise Hub + Trip Hub: trips, port days, final payments, bookings and plans on Google Calendar (the Passes promise it; only plain events went). OFF until Scott says go.
  PRO_LAPSE: true,    // ON 2026-11-01 (Scott "Yes, fix it"): Calendar sync + Drive backup PAUSE when Pro ends, with notices + smarter re-checks (v1.58b). OFF = they keep running after Pro ends, as before.
  AI_PUBLIC: true,    // ON 2026-10-03 (Scott: "turn it on"). Relay also needs Script Property AI_PUBLIC=true. OFF = only the owner passphrase works.
  GMAIL: false,       // Gmail -> plans. Waits on Google's restricted-scope verification.
  STORE: true,        // ON 2026-12-16 (Scott's master list, part 5 "Google Play download link"): "Get it on Google Play" for the Hubs in PLAY_ON below.
  CRUISE_PASS: true,  // ON 2026-10-07 (Scott: "go"). Whop prod_D1Rb57NYoYxR5 + relay v5 (deploy v10) live; unlock tested OK with the 10/7 test buy.
  TRIP_PASS: true,    // ON 2026-10-11 (Scott: "get it completed and listed today"). Whop prod_xFJeMtq6FYVgk + relay v6 (deploy v11) + TRIP_PRODUCT_ID live.
  AI_CREDITS: true,   // ON 2026-10-11 (Scott "ok"). Whop packs visible, relay v8 (deploy 13) counts PAYMENTS; marvelcalls test buy = 200 questions.
  AUTO_PASS: true,    // ON 2026-10-14 (Scott "yes do 1-5"). Whop "Auto Hub Pro" prod_JZvlJLr71aVz4 $2.99/mo, 30-day trial; relay v14 (deploy 19). Free = 1 car since 11/18 (Scott "only allow 1 for free pay for more"; 2 from 11/09, 1 before).
  UNIVERSE_PASS: false, // Hub Universe Pro - one membership, Pro in every hub (Scott 10/17 "yes to hub universe pro"). OFF until Scott sets the price + Whop product.
  CHALLENGES: false,  // Health Hub friend step challenges (Scott 10/17: "step competitions against friends"). OFF until the relay has a "challenge" task.
  FAMILY_SYNC: true,  // Family Hub sharing between phones (Scott 10/25: "A - use Firebase free plan"; 11/07 "Phase B: all phones"). Needs the Firestore rules published.
  COOKING_PASS: true, // ON 2026-11-15 (Scott: "pricing free for 2 weeks then 2.99 month", "or 1 year for 19.99"). Cooking Hub: 14 days free from setup, then $2.99/month or $19.99/year on Whop. Nothing pauses and nothing is sold until COOKING_CHECKOUT_URL is set (the Whop product); never in the Play app.
  JOB_PASS: true,     // ON 2026-11-18 (Scott: "4.99 month"). Job Hub: 30 days free from setup, then $4.99/month on Whop (prod_FSHoDPP73YMO7); Day Hub Pro also unlocks it. Nothing locks and nothing is sold until JOB_CHECKOUT_URL is set; never in the Play app.
  NEW_HUB_PRICES: true, // ON 2026-12-22 (Scott "Go in order" on the suggested prices): the ten new Hubs - 30 days free, then each Hub's own plan on Whop (PLAN.NEW_HUBS). A Hub sells and locks only once its Whop link is in PLAN.NEW_HUBS; never in the Play app.
  COLLECTION_PASS: true, // ON 2026-11-27 (Scott: "we will charge for it cause need storage for pics and ai for values"). Collection Hub: 30 days free from setup, then COLLECTION_MONTHLY on Whop; Day Hub Pro also unlocks it. Nothing locks and nothing is sold until the price and COLLECTION_CHECKOUT_URL are set (Scott's yes + his Whop product); never in the Play app.
  FAMILY_PASS: true,  // ON 2026-11-08 (Scott "Yes, build it"). Family Hub: $25 a year since v1.72 (was $25 once), Whop prod_uPpRIheUlmL76, relay v19. OFF = no Buy button and nothing pauses after the trial.
  HUB_PAN: true,      // ON 2026-11-08 (Scott: "all our apps"). Every Hub opens on its art, then glides down to the part you use (shell.js). OFF = opens at the top and stays.
  MONEY_PASS: true,   // ON 2026-10-18 (Scott "relay done"). Money Hub Pro $2.99/mo, 30-day trial, Whop prod_xg2i3uygnEw5s; relay v18 PASSES moneyhub; Day Hub Pro also unlocks it. Free = 3 accounts, no CSV / Reports.
  HOME_VALUE: true,   // ON 2026-10-14 (Scott: "get it done"). Home Hub "Hub Predicted Value" card (homevalue.js), Redfin ZIP data in hpv/.
  TINY_TIPSTER: true, // ON 2026-11-21 (Scott: "Yes, build it"; 11/05: what he asks for lands ON). v1.74 Tiny Tipster in every Hub (tipster.js): one tip or reminder a day on Home, on this phone only - no AI, no network. OFF = no character at all and no Settings row.
  APP_SEND: true,     // ON 2026-11-24 (Scott: "all apps at bottom of app list need to be able to forward app install to anyone but sending them to app on whop"). v1.78 appsend.js: "Send an app to someone" as the last row of the Hub family list - the app's Whop page (its own page without one, and always in the Play app). OFF = no row.
  VOICE_FILL: true,   // ON 2026-11-24 (Scott: "all aps must have microphone to right on any box for use to voice fill any input box all apps old and new"). v1.78 voicefill.js: a mic at the right end of every typing box in every Hub (ui.js loads it). OFF = no mics.
  GOOGLE_SHEET: true, // ON 2026-12-12 (Scott 11/25: "Link the apps to Google Sheets", 12/12: "Yes, start it"). v2.07 sheets.js: Day, Money and Home Hub, and since v2.12 Auto, Trip, Collection and Job Hub, fill in their own tabs of one "My Hubs" sheet in the person's own Google Drive. Part of Pro like backup; nothing happens until they tap Connect. OFF = no box and nothing is sent; sheets already made stay in their Drives.
  MONEY_BIZ: true,    // ON 2026-12-13 (Scott 11/25 "bills, budgets, projects, businesses", 12/12 "Yes, start it"). v2.11 Money Hub: "Which business?" on bills and entries, a page per business, and a Businesses tab in the Google Sheet. Until they add one: only the way in (More -> Businesses, and a button on the + page). OFF = hidden; what was picked stays saved.
  MARVEL_BAR: true,   // ON 2026-12-12 (Scott: "Yes, build it"). v2.09 marvelbar.js: one box, "What would you like to do?", at the top of every Hub - finds the person's own things, opens pages and tools, adds what they say. On the phone, by rules: no AI, no network, nothing sent. Each person can turn it off in Settings. OFF = no box and no Settings row.
  DOWNLOAD_COUNT: true, // ON 2026-12-16 (Scott 11/20: "every app should at very bottom with update vol number say how many downloads", "Play + website"). v2.26 downloads.js: "Version 2.26 · 1,234 downloads" in Settings and as Home's last line. OFF = the version alone, nothing asked or sent.
  WEB_VISIT_COUNT: true, // ON 2026-11-21 (Scott: "like to know how popular all our stuff is"). The Hub WEBSITES in a browser add one to UseMart's anonymous visit count per page open (ui.js webVisit). NEVER inside an installed app (Play apps "MarvelHubApp", home-screen installs) - the apps' "no analytics in the app" promise stays true. OFF = nothing sent.
});

// Scott approved 10/3: $4.99/mo or $29.99/yr, contact smarvel1963@gmail.com.
// Sold on WHOP only (never Stripe-direct). Product "Day Hub Pro" prod_xD6LAe50BRN9C
// in Marvel Corp (biz_loYMoMQKy5XhM0); the buyer unlocks with the EMAIL they
// bought with (Whop has no license-key app for this business) - v0.41.
const PLAN = Object.freeze({
  NAME: "Day Hub Pro",
  MONTHLY: "$4.99/month",
  YEARLY: "$29.99/year",
  WHOP_CHECKOUT_URL: "https://whop.com/commander-marvel-por-picks/day-hub-pro",
  MANAGE_URL: "https://whop.com/@me/settings/memberships/",   // the buyer's own Whop page: change the card, change or stop the plan (12/16, master list 6.7). Web only.
  CONTACT_EMAIL: "smarvel1963@gmail.com",
  // What Pro unlocks. Everything else (all the cards, reminders, budget, lists,
  // trips...) is free forever and works with no account.
  PRO_FEATURES: ["ai", "gcal", "mail", "sync"],
  RECHECK_DAYS: 7,    // the purchase is re-checked with Whop once a week
  GRACE_DAYS: 14,     // ...and stays good this long past that if the phone can't reach the check
  MAX_PHONES: 3,      // must match MAX_PHONES in relay/Code.gs (the relay enforces it)
  // CRUISE HUB PASS (Scott 10/4: "cruise app 9.99 per year as many cruises as you want that year").
  // A second Whop product; Cruise Hub only. Day Hub Pro ALSO unlocks Cruise Hub. Shown while CRUISE_PASS is on.
  CRUISE_NAME: "Cruise Hub Pass",
  CRUISE_YEARLY: "$9.99/year",
  // Whop product "Cruise Hub Pass" prod_D1Rb57NYoYxR5 (Marvel Corp), created 10/7, hidden until CRUISE_PASS is on.
  CRUISE_CHECKOUT_URL: "https://whop.com/commander-marvel-por-picks/cruise-hub-pass",
  // TRIP HUB PASS (Scott 10/11, same model as the Cruise Hub Pass): $9.99/year, every trip that year.
  // Trip Hub only; Day Hub Pro ALSO unlocks Trip Hub. The AI stays Day Hub Pro (the relay checks Day Hub Pro for AI).
  TRIP_NAME: "Trip Hub Pass",
  TRIP_YEARLY: "$9.99/year",
  // Whop product "Trip Hub Pass" prod_xFJeMtq6FYVgk (Marvel Corp), created 10/11; Discover application submitted.
  TRIP_CHECKOUT_URL: "https://whop.com/commander-marvel-por-picks/trip-hub-pass",
  // HUB AI CREDITS (Scott 10/11: 100 for $2.99 / 500 for $9.99). One-time packs, work in EVERY hub,
  // one credit per AI answer; Day Hub Pro still gets its free questions a day first. Shown while AI_CREDITS is on.
  AI_CREDITS_NAME: "Hub AI Credits",
  // Whop one-time products (Marvel Corp, visible 10/11), each access auto-expires after
  // 1 day so a buyer can top up again; the relay still counts expired packs. Relay v7 Script Property AI_CREDIT_PRODUCTS.
  // AUTO HUB PRO (Scott 10/14: "2.99 month"). Auto Hub only; free = 1 car (11/18). Shown while AUTO_PASS is on.
  AUTO_NAME: "Auto Hub Pro",
  AUTO_MONTHLY: "$2.99/month",
  AUTO_CHECKOUT_URL: "https://whop.com/commander-marvel-por-picks/auto-hub-pro",   // prod_JZvlJLr71aVz4
  // MONEY HUB PRO (Scott 10/15: "$2.99/mo"). Money Hub only. Shown while MONEY_PASS is on.
  MONEY_NAME: "Money Hub Pro",
  MONEY_MONTHLY: "$2.99/month",
  MONEY_CHECKOUT_URL: "https://whop.com/commander-marvel-por-picks/money-hub-pro",   // prod_xg2i3uygnEw5s, created 10/18, 30-day trial
  // FAMILY HUB (Scott 11/07: "1 time price of 25 ... invite all his family to it for free"; "Free trial first"). Family Hub only; Day Hub Pro doesn't include it.
  FAMILY_NAME: "Family Hub",
  FAMILY_PRICE: "$25/year",       // v1.72 Scott 11/19: "$25 once per year" (was "$25 once"; families that bought it once keep it for good)
  FAMILY_CHECKOUT_URL: "https://whop.com/commander-marvel-por-picks/family-hub-a5",   // prod_uPpRIheUlmL76, created 11/08, hidden from the store page (the link works)
  // COOKING HUB (Scott 11/15: "pricing free for 2 weeks then 2.99 month"). Cooking Hub only; Day Hub Pro also unlocks it (the relay's pattern).
  COOKING_NAME: "Cooking Hub",
  COOKING_MONTHLY: "$2.99/month",
  COOKING_YEARLY: "$19.99/year",   // Scott 11/15: "or 1 year for 19.99" - both plans on the one Whop product (one link, one purchase check)
  COOKING_TRIAL_DAYS: 14,
  COOKING_CHECKOUT_URL: "https://whop.com/commander-marvel-por-picks/cooking-hub-44",   // prod_YbfZgnB1WQdgG, created 11/15 ($2.99/month + $19.99/year), relay v21
  // JOB HUB (Scott 11/18: "4.99 month"). Job Hub only; Day Hub Pro also unlocks it (the relay's pattern). 30 days free (the app gives them, not Whop).
  JOB_NAME: "Job Hub",
  JOB_MONTHLY: "$4.99/month",
  JOB_TRIAL_DAYS: 30,
  JOB_CHECKOUT_URL: "https://whop.com/commander-marvel-por-picks/job-hub-marvel",   // prod_FSHoDPP73YMO7, created 11/18 ($4.99/month, no Whop trial, no fake discount, no affiliate rate), relay v23
  // COLLECTION HUB (Scott 11/27: "we will charge for it"). Collection Hub only; Day Hub Pro also unlocks it (the relay's pattern). 30 days free (the app gives them, not Whop).
  COLLECTION_NAME: "Collection Hub",
  // THE PLAN (Scott 11/27 ~8:10 PM: "2.99 month and you get x amount storage then if you need more storage its a fee", "plus takes some
  // ai credits to update prices", "yes those numbers"): $2.99/month after 30 free days, 100 AI credits a month (counted on the relay, v25:
  // a scan = 1, a value refresh = 1 per 10 pieces), 10 GB of cloud photo storage (coming - photos stay on the phone until it's built).
  COLLECTION_MONTHLY: "$2.99/month",
  COLLECTION_TRIAL_DAYS: 30,
  COLLECTION_CHECKOUT_URL: "",      // the Whop link once Scott creates the "Collection Hub" product ($2.99/month) - empty = nothing sells, nothing locks
  COLLECTION_AI_CREDITS: 100,       // a month with the plan (the relay's CL_CREDITS)
  COLLECTION_CLOUD_GB: 10,          // with the plan, once cloud photo storage exists
  COLLECTION_CREDITS_MONTHLY: "$0.99/month",   // add-on: +100 AI credits a month, can be bought more than once (the relay's CL_PACK)
  COLLECTION_CREDITS_URL: "",       // its Whop link once Scott creates it - empty = no add-on offered
  COLLECTION_STORAGE_MONTHLY: "$1.99/month",   // add-on: +50 GB of cloud photo storage (11/29 the cloud is built - relay v29 + photohub-cloud /v1/cl/)
  COLLECTION_STORAGE_GB: 50,
  COLLECTION_STORAGE_URL: "",       // its Whop link once Scott creates it - empty = no storage add-on offered (the relay's COLLECTION_STORAGE_PRODUCT_ID)
  // THE NEW HUBS (Scott 12/22 "Go in order" on the prices he was shown at 4:33 PM, each after 30 days free). One row per Hub (its MODE).
  // url = the Hub's Whop link once Scott creates its product. Empty = nothing sells and nothing locks (the Job / Collection rule).
  // The relay's matching Script Property (GRANT_PRODUCT_ID ...) is set at the same time. Day Hub Pro unlocks every one of them too.
  NEW_HUBS: {   // Whop products created 12/22 (Scott clicked Create on each; Claude filled them in): no Whop trial, no strikethrough discount, no affiliate rate
    grant:     { name: "Grant Hub",     icon: "🌿", price: "$4.99/month",                say: "$4.99 a month",                        trial: 30, url: "https://whop.com/commander-marvel-por-picks/grant-hub" },   // prod_Qh1ZY5EAPP2Y6
    senior:    { name: "Senior Hub",    icon: "🧓", price: "$2.99/month or $19.99/year", say: "$2.99 a month or $19.99 a year",       trial: 30, url: "https://whop.com/commander-marvel-por-picks/senior-hub" },   // prod_3AXqvit8x0k7x
    knowledge: { name: "Knowledge Hub", icon: "📚", price: "$2.99/month or $19.99/year", say: "$2.99 a month or $19.99 a year",       trial: 30, url: "https://whop.com/commander-marvel-por-picks/knowledge-hub-a8" },   // prod_MmALiFRu6rbNn
    repair:    { name: "Repair Hub",    icon: "🔧", price: "$2.99/month or $19.99/year", say: "$2.99 a month or $19.99 a year",       trial: 30, url: "https://whop.com/commander-marvel-por-picks/repair-hub" },   // prod_Fj3XhcJJYl7Bn
    legacy:    { name: "Legacy Hub",    icon: "🌳", price: "$19.99/year",                say: "$19.99 a year",                        trial: 30, url: "https://whop.com/commander-marvel-por-picks/legacy-hub-23" },   // prod_sDRw4JoVdKjSB
    emergency: { name: "Emergency Hub", icon: "🚨", price: "$9.99/year",                 say: "$9.99 a year",                         trial: 30, url: "https://whop.com/commander-marvel-por-picks/emergency-hub-56" },   // prod_d5yM6mXLIXBLm
    faith:     { name: "Faith Hub",     icon: "🕊️", price: "$9.99/year",                 say: "$9.99 a year",                         trial: 30, url: "https://whop.com/commander-marvel-por-picks/faith-hub" },   // prod_FgtZfPFkl7Hpt
    savings:   { name: "Savings Hub",   icon: "💰", price: "$9.99/year",                 say: "$9.99 a year",                         trial: 30, url: "https://whop.com/commander-marvel-por-picks/savings-hub" },   // prod_qphaNq7mpVHuN
    insurance: { name: "Insurance Hub", icon: "🛡️", price: "$9.99/year",                 say: "$9.99 a year",                         trial: 30, url: "https://whop.com/commander-marvel-por-picks/insurance-hub-e8" },   // prod_N1aytFYNGL6MS
    tool:      { name: "Tool Hub",      icon: "🧰", price: "$9.99 once",                 say: "$9.99 once - pay one time, keep it",   trial: 30, url: "https://whop.com/commander-marvel-por-picks/tool-hub", once: true },   // prod_f535TbHFb7Z3R
  },
  UNIVERSE_NAME: "Hub Universe Pro",
  UNIVERSE_CHECKOUT_URL: "",         // the Whop link once Scott creates "Hub Universe Pro" (price not set yet)
  AI_PACKS: [{ n: 100, price: "$2.99", url: "https://whop.com/commander-marvel-por-picks/hub-ai-credits-100-questions" },   // prod_PZs1nowbQqbau
             { n: 500, price: "$9.99", url: "https://whop.com/commander-marvel-por-picks/hub-ai-credits-500-questions" }],  // prod_8ZVor6HNWoWLP
});

// v1.50 STORE MODE (Google Play, Scott 10/17). The Play Store app (a Trusted Web Activity) opens start_url
// ".../?src=play". For that session the app shows NO price, NO buy button and NO Whop link (Google's payments rule);
// unlocking with an email someone already has (Pro, a Pass, AI credits, a friends pass) still works.
// sessionStorage, not localStorage: the Play app shares Chrome's storage, and the web app in Chrome keeps its buttons.
const STORE_MODE = (() => {
  try { if (/[?&]src=play(&|$)/.test(location.search)) sessionStorage.setItem("hub.store", "play"); return sessionStorage.getItem("hub.store") === "play"; }
  catch (e) { return typeof location !== "undefined" && /[?&]src=play(&|$)/.test(location.search); }
})();
// v1.56 (Scott 10/21 "build play mode now"): a link from the Play app to ANOTHER hub opens outside the app's own address,
// in a fresh tab that hasn't seen ?src=play - so in store mode every hub link carries the flag, and that hub hides its
// prices / Whop links too. The web app's links stay plain.
// v2.23 (found by the store pictures 12/16): the Google Play apps have no print screen, so window.print() does nothing there. A print or "Save as PDF" button
// is drawn only where it works; in the Play apps Share stands in its place. Every print button asks this one line.
// 12/21: and where a page printed to make a PDF, the Play apps now make the PDF file itself (pdfMake below), beside Share.
const CAN_PRINT = !STORE_MODE && !/MarvelHubApp|; wv\)/.test(typeof navigator !== "undefined" && navigator.userAgent || "") && typeof window !== "undefined" && typeof window.print === "function";
// 12/21 (Scott, "whichever is best"): a real PDF FILE where the phone can't print. The Play apps have no print screen, so there the Trip / Cruise
// wrap-up and the Collection insurance report make the PDF themselves and save it (the Play app asks where to keep it; Chrome downloads it). The website keeps
// its print buttons. Plain letter-size pages in Helvetica, a font every PDF reader has: headings, words, simple tables, page numbers. Letters that font
// can't draw (emoji) are left out. pdfMake(title, parts, foot) -> Blob. A part is { h }, { h2 }, { p, small, gray, bold }, { gap }, or
// { table: { cols: [{ t, w, r }], rows: [[...]], foot, head } } - w = its share of the width, r = right-aligned, head: false = no header row;
// a cell may hold "\n" for a second, smaller grey line.
const PDF_MAP = { 0x20ac: 128, 0x201a: 130, 0x192: 131, 0x201e: 132, 0x2026: 133, 0x2020: 134, 0x2021: 135, 0x2c6: 136, 0x2030: 137, 0x160: 138, 0x2039: 139, 0x152: 140,
  0x17d: 142, 0x2018: 145, 0x2019: 146, 0x201c: 147, 0x201d: 148, 0x2022: 149, 0x2013: 150, 0x2014: 151, 0x2dc: 152, 0x2122: 153, 0x161: 154, 0x203a: 155, 0x153: 156, 0x17e: 158, 0x178: 159 };
const PDF_SUB = { "\u2192": "->", "\u2190": "<-", "\u2248": "~", "\u2212": "-", "\u00a0": " ", "\u2009": " ", "\u202f": " " };
const PDF_WD = [   // Helvetica and Helvetica-Bold letter widths, space to ~ (thousandths of the letter size)
  [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,
   667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584],
  [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,
   667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584]];
function pdfStr(s) {   // words -> the letters the PDF's own font reads (one byte each); line breaks kept, emoji left out and the gaps they leave closed up
  let o = "";
  for (const ch of String(s == null ? "" : s).normalize("NFC")) {
    if (PDF_SUB[ch] !== undefined) { o += PDF_SUB[ch]; continue; }
    const u = ch.codePointAt(0);
    o += u === 10 ? "\n" : u === 9 || u === 13 ? " " : u >= 32 && u < 127 || u > 160 && u <= 255 ? ch : PDF_MAP[u] ? String.fromCharCode(PDF_MAP[u]) : "";
  }
  return o.split("\n").map(l => l.replace(/ {2,}/g, " ").trim()).join("\n");
}
const pdfCw = (c, b) => c >= 32 && c < 127 ? PDF_WD[b ? 1 : 0][c - 32] : c === 151 || c === 133 || c === 137 ? 1000 : c === 149 ? 350 : c >= 145 && c <= 148 ? 333 : c >= 192 && c <= 222 ? 722 : 556;
const pdfW = (s, size, b) => [...s].reduce((n, ch) => n + pdfCw(ch.charCodeAt(0), b), 0) * size / 1000;
function pdfWrap(s, size, b, room) {   // one pdfStr line -> lines that fit the room (a word longer than the room is cut)
  const out = []; let line = "";
  for (let word of s.split(" ").filter(Boolean)) {
    while (pdfW(word, size, b) > room) { let k = word.length - 1; while (k > 1 && pdfW(word.slice(0, k), size, b) > room) k--; if (line) { out.push(line); line = ""; } out.push(word.slice(0, k)); word = word.slice(k); }
    const next = line ? line + " " + word : word;
    if (line && pdfW(next, size, b) > room) { out.push(line); line = word; } else line = next;
  }
  out.push(line); return out;
}
const pdfEsc = s => s.replace(/[\\()]/g, "\\$&").replace(/[\x80-\xff]/g, c => "\\" + c.charCodeAt(0).toString(8).padStart(3, "0"));
function pdfMake(title, parts, foot) {
  const PW = 612, PH = 792, M = 50, X1 = PW - M, TW = X1 - M, pages = [];
  let ops, y;
  const page = () => { ops = []; pages.push(ops); y = PH - M; };
  const need = h => { if (y - h >= M + 20) return false; page(); return true; };
  const text = (s, x, yy, size, b, gray) => { if (s) ops.push(`${gray ? "0.42" : "0"} g BT /F${b ? 2 : 1} ${size} Tf ${x.toFixed(1)} ${yy.toFixed(1)} Td (${pdfEsc(s)}) Tj ET`); };
  const rule = (yy, g, w) => ops.push(`${g} G ${w} w ${M} ${yy.toFixed(1)} m ${X1} ${yy.toFixed(1)} l S`);
  const lines = (s, size, b, gray) => { for (const para of pdfStr(s).split("\n")) for (const l of pdfWrap(para, size, b, TW)) { need(size * 1.45); y -= size * 1.45; text(l, M, y, size, b, gray); } };
  const table = T => {
    const xs = [], ws = T.cols.map(c => c.w * TW); ws.reduce((x, w) => (xs.push(x), x + w), M);
    const S = 9.5, pad = 4, cell = (v, i, b) => pdfStr(v).split("\n").map((s, k) => ({ size: k ? S - 1.5 : S, b: b && !k, gray: k > 0, ls: pdfWrap(s, k ? S - 1.5 : S, b && !k, ws[i] - pad * 2) }));
    const row = (vals, kind) => {
      const cs = vals.map((v, i) => cell(v, i, kind !== "body")), h = Math.max(...cs.map(c => c.reduce((n, p) => n + p.ls.length * p.size * 1.3, 0))) + 7;
      if (need(h) && kind !== "head" && T.head !== false) row(T.cols.map(c => c.t), "head");
      if (kind === "foot") rule(y, 0.2, 0.8);
      cs.forEach((c, i) => { let yy = y - 2; c.forEach(p => p.ls.forEach(l => { yy -= p.size * 1.3; text(l, T.cols[i].r ? xs[i] + ws[i] - pad - pdfW(l, p.size, p.b) : xs[i] + pad, yy, p.size, p.b, p.gray || kind === "head"); })); });
      y -= h; if (kind !== "foot") rule(y + 2, kind === "head" ? 0.35 : 0.86, kind === "head" ? 0.8 : 0.5);
    };
    if (T.head !== false) row(T.cols.map(c => c.t), "head");
    (T.rows || []).forEach(r => row(r, "body")); if (T.foot) row(T.foot, "foot");
  };
  page();
  for (const P of parts) {
    if (P.gap) y -= P.gap;
    else if (P.h) { lines(P.h, 19, true); y -= 3; }
    else if (P.h2) { need(46); y -= 12; lines(P.h2, 12.5, true); rule(y - 5, 0.35, 0.8); y -= 9; }
    else if (P.table) table(P.table);
    else if (P.p !== undefined) lines(P.p, P.small ? 8.5 : 10.5, !!P.bold, !!P.gray);
  }
  const n = pages.length, T = pdfStr(title), F = pdfStr(foot || "");
  pages.forEach((o, i) => { ops = o; text(`${T} - page ${i + 1} of ${n}`, M, 30, 8, false, true); text(F, X1 - pdfW(F, 8, false), 30, 8, false, true); });
  const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
    `<< /Title (${pdfEsc(T)}) /Producer (Marvel Corp) /CreationDate (D:${new Date().toISOString().replace(/\D/g, "").slice(0, 14)}Z) >>`], kids = [];
  pages.forEach(o => { const c = o.join("\n"); objs.push(`<< /Length ${c.length} >>\nstream\n${c}\nendstream`);
    objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${objs.length} 0 R >>`); kids.push(objs.length); });
  objs[1] = `<< /Type /Pages /Kids [${kids.map(k => k + " 0 R").join(" ")}] /Count ${kids.length} >>`;
  let out = "%PDF-1.4\n%\xe2\xe3\xcf\xd3\n"; const at = [];
  objs.forEach((o, i) => { at.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map(x => String(x).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${out.length}\n%%EOF\n`;
  return new Blob([Uint8Array.from(out, c => c.charCodeAt(0))], { type: "application/pdf" });
}
function pdfSave(name, blob) {   // the Play app takes the file and asks where to keep it (its hub_bridge.js); Chrome downloads it
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = String(name).replace(/[\\/:*?"<>|]+/g, "_");
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
// The Hubs that are PUBLIC on Google Play (each address opened 12/16). Add a Hub here the day Google publishes it; a Hub that isn't public never shows a link.
const PLAY_ON = Object.freeze(["dayhub", "moneyhub", "autohub", "pethub", "familyhub", "cookinghub"]);
const playLink = () => typeof APP_ID !== "undefined" && PLAY_ON.includes(APP_ID) && switchOn("STORE") ? "https://play.google.com/store/apps/details?id=com.marvelcorp." + APP_ID : "";
const hubHref = u => STORE_MODE && u ? u + (u.includes("?") ? "&" : "?") + "src=play" : u;

const OWNER_KEY = "dayhub.owner";
const ownerSwitches = () => { try { return JSON.parse(localStorage.getItem(OWNER_KEY) || "{}") || {}; } catch (e) { return {}; } };
function setOwnerSwitch(name, val) {
  const o = ownerSwitches();
  if (val) o[name] = true; else delete o[name];
  try { localStorage.setItem(OWNER_KEY, JSON.stringify(o)); } catch (e) { /* private mode */ }
}
// A switch is on when the switchboard says so, or this phone's owner turned it on.
const switchOn = name => !!SWITCHES[name] || !!ownerSwitches()[name];

// TEXT SIZE (Scott's master list 12/16, 1.10: "Accessible to customers of different ages"). Regular, Big or Biggest, for every Hub on this phone (they share
// one address, so one pick covers them all; each Google Play app keeps its own). The page is laid out as if the phone were a little narrower and the phone
// makes it fill the screen, so words, buttons and pictures all grow together and nothing is cut off. A browser that doesn't do that (a computer) gets the page
// zoomed instead. Never narrower than 300: below that the pages have no room. Runs here, before the first drawing, so nothing jumps.
const TEXT_KEY = "hub.textsize", TEXT_SIZES = Object.freeze([["", "Regular", 1], ["big", "Big", 1.15], ["max", "Biggest", 1.3]]);
const textSize = () => { try { const k = localStorage.getItem(TEXT_KEY) || ""; return TEXT_SIZES.some(x => x[0] === k) ? k : ""; } catch (e) { return ""; } };
const TEXT_VIEW = "width=device-width, initial-scale=1, viewport-fit=cover";
function textSizeApply(turned) {
  const A = textSizeApply, m = document.querySelector('meta[name="viewport"]'), h = document.documentElement, k = TEXT_SIZES.find(x => x[0] === textSize())[2]; if (!m) return;
  if (turned || !A.full) A.full = innerWidth;                                  // the phone's own width, read while the page is at its own width
  const zoom = () => { m.content = TEXT_VIEW; A.scale = 1; A.how = "zoom"; h.style.zoom = String(Math.min(k, Math.max(1, A.full / 300))); };
  h.dataset.text = textSize(); h.style.zoom = ""; A.scale = 1;
  if (k === 1) { if (m.content !== TEXT_VIEW) m.content = TEXT_VIEW; return; }
  if (A.how === "zoom") return zoom();
  const w = Math.max(300, Math.round(A.full / k)); if (w >= A.full) { m.content = TEXT_VIEW; return; }
  m.content = `width=${w}, viewport-fit=cover`; A.scale = A.full / w;
  requestAnimationFrame(() => requestAnimationFrame(() => { if (m.content.startsWith("width=" + w) && innerWidth > w + 12) zoom(); }));
}
function textSizeSet(k) { try { if (k) localStorage.setItem(TEXT_KEY, k); else localStorage.removeItem(TEXT_KEY); } catch (e) { /* private mode: for this visit only */ } textSizeApply(); }
if (typeof document !== "undefined") {
  if (textSize()) textSizeApply();
  addEventListener("orientationchange", () => { if (!textSize()) { textSizeApply.full = 0; return; } document.documentElement.style.zoom = ""; document.querySelector('meta[name="viewport"]').content = TEXT_VIEW; setTimeout(() => textSizeApply(true), 250); });
}
