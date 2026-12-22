/* SAVE AS: repair.js · LOCATION: C:/MarvelApps/dayhub/repair.js
 * REPAIR HUB - fix it, track it, own it: home equipment, repairs, parts, manuals, maintenance and repair-or-replace. Its records, the rules
 * that keep people safe, and what every button does. repairpages.js draws every page and popup, repairtiles.css is the look ("Design 1":
 * charcoal sidebar, orange buttons, light gray page). Loaded only by repairhub/index.html (DH_MODE = "repair"). Built 12/21/2026 from Scott's
 * ChatGPT design package (C:/MarvelApps/docs/new_apps/from_scott_2026-12-21/repair_hub/, 23 pages; his package = the go-ahead to build).
 * THE RULES OF THIS APP:
 *  - Every record stays on this phone, in IndexedDB "repairhub.vault" (store "rec" = the records, store "files" = photos, manuals and
 *    receipts). Never in S, so never in the Google Drive backup or the Google Sheet. Erase empties all of it.
 *  - Only the person's own entries. A new phone shows friendly "add your first ..." boxes, never the design's sample washer, mower or $340.
 *  - Savings are only ever the person's own replace price minus their own recorded repair cost, and are always labeled as their estimate.
 *  - SAFETY FIRST (rpSafety): gas, electrical panels and wiring, water heaters, garage-door springs, car brakes and airbags, refrigerant,
 *    smoke / sparks / carbon monoxide get a plain "call a licensed pro" stop, never do-it-yourself steps. Every plan says unplug it or turn
 *    off the breaker, and the water, first. Nothing invents part numbers, torque numbers or wiring: the person types what the label says.
 *  - Manuals: a link to the maker's own page or the person's own file. Makers' manuals are never copied or hosted.
 *  - Service pros: the person's own list. No ratings, reviews, prices, paid leads or "book a pro" deals.
 *  - The AI helper sees only the ONE repair or item the person taps to send (shown first). Photos and files never go.
 *  - Cars stay light here: Auto Hub keeps car care. No prices, trials or "Pro" words until Scott sets them.
 * Every top-level name starts with rp / RP. */
"use strict";

// ------------------------------------------------------------ 1. small helpers
const rpA = v => Array.isArray(v) ? v.filter(x => x && typeof x === "object") : [];
const rpO = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
const rpT = (v, n = 200) => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]+/g, " ").replace(/[ \t]+/g, " ").trim().slice(0, n);
const rpLong = (v, n = 8000) => String(v == null ? "" : v).replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]+/g, " ").trim().slice(0, n);
const rpIsD = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v || "")); if (!m) return false; const d = new Date(+m[1], +m[2] - 1, +m[3]); return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3]; };   // a real day, not Feb 31
const rpNum = v => { const n = Number(String(v == null ? "" : v).replace(/[$,\s]/g, "")); return isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0; };
const RP_MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const rpDay = d => rpIsD(d) ? `${RP_MON[+d.slice(5, 7) - 1]} ${+d.slice(8)}, ${d.slice(0, 4)}` : "";
const rpShort = d => rpIsD(d) ? `${RP_MON[+d.slice(5, 7) - 1]} ${+d.slice(8)}` : "";
const rpMoney = n => { n = Number(n) || 0; const a = Math.abs(n); return (n < 0 ? "-" : "") + "$" + a.toLocaleString("en-US", { minimumFractionDigits: a % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
const rpSay = m => { if (typeof toast === "function") toast(m); };
const rpPlural = (n, one, many) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many || one + "s"}`;
const rpPick = (L, v) => (L.find(x => String(x[0]) === String(v)) || [])[1] || "";
const rpDays = (from, to) => Math.round((parseDay(to) - parseDay(from)) / 864e5);
function rpUrl(v) {                                                               // only a real web address (https or http), never javascript: or a file
  const s = rpT(v, 500); if (!s) return ""; let u; try { u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) ? s : "https://" + s); } catch (e) { return ""; }
  return /^https?:$/.test(u.protocol) && /\./.test(u.hostname) ? u.href : "";
}

// ------------------------------------------------------------ 2. what it keeps (the lists, their words)
const RP_CATS = [["appliance", "Appliance"], ["outdoor", "Outdoor"], ["system", "Home system"], ["tool", "Tool"], ["electronics", "Electronics"], ["vehicle", "Car or truck"], ["other", "Other"]];
const RP_COND = [["good", "Good"], ["fair", "Fair"], ["review", "Needs review"], ["out", "Not working"]];
const RP_ST = [["diag", "Diagnosing"], ["parts", "Awaiting parts"], ["pro", "Professional review"], ["doing", "In progress"], ["done", "Completed"]];
const RP_RISK = [["review", "Review required"], ["tech", "Technician recommended"], ["stop", "Stop and seek help"]];
const RP_HAZ = [["unknown", "Unknown / not checked yet"], ["none", "No obvious hazard seen"], ["risk", "Electrical, gas, smoke or injury risk"]];
const RP_PST = [["need", "Needed"], ["ordered", "Ordered"], ["have", "Have it"], ["in", "Installed"]];
const RP_DTYPE = [["manual", "Manual"], ["warranty", "Warranty"], ["receipt", "Receipt"], ["guide", "Care guide"], ["other", "Other"]];
const RP_EVERY = [["0", "Just once"], ["30", "Every month"], ["90", "Every 3 months"], ["180", "Every 6 months"], ["365", "Every year"]];
const RP_XKIND = [["part", "Parts"], ["tool", "Tools"], ["pro", "Professional service"], ["other", "Other"]];
const RP_PROG = [["0", "Just started (0%)"], ["25", "A quarter done (25%)"], ["50", "Halfway (50%)"], ["75", "Almost done (75%)"], ["100", "Finished (100%)"]];
const RP_TRADES = ["Appliance repair", "Plumber", "Electrician", "Heating and cooling (HVAC)", "Garage door", "Handyman", "Small engine and mower", "Electronics repair", "Gas company", "Locksmith", "Roofer", "Auto mechanic"];
const RP_PLAN = [["model", "Confirm the item and its exact model", "Use the label or the manual, not a guess."], ["safety", "Review safety and skill requirements", "Unplug it or turn off its breaker, and the water, first. Stop if it involves a safety item."],
  ["parts", "Check parts and the maker's documents", "Part numbers come from the label, the old part or the maker's own list."], ["outcome", "Record the outcome and the costs", "What you did, what it cost, and whether it worked."]];

// ------------------------------------------------------------ 3. SAFETY FIRST: the jobs that are always for a licensed pro
const RP_STOP = [
  ["gas", "Gas", /\b(gas (?:lines?|leak\w*|valves?|smell|odou?r|pipes?|piping|meter|stove|range|oven|dryer|grill|fireplace|logs?|insert|furnace|heater|water heater|boiler|burners?|cooktop|hob|appliance|connector|regulator|supply|shut-?off)|smell(?:s|ed|ing)? (?:of |like )?gas|natural gas|propane|lp gas|pilot lights?|rotten eggs?|carbon monoxide|co (?:alarm|detector)|heat exchanger|furnace burner)\b/i,
    "If you smell gas, leave now and call the gas company or 911 from outside. Gas lines, valves, burners and pilot lights are for a licensed pro. A carbon monoxide alarm means get everyone out and call 911."],
  ["power", "Electrical panels and wiring", /\b(breaker (?:box|panel)|electric(?:al)? panel|fuse box|service panel|main panel|sub ?panel|wiring|rewir\w*|hard-?wired|junction box|wire (?:a|the|an) (?:outlet|switch|light|fixture)|240 ?v(?:olts?)?|220 ?v(?:olts?)?|exposed wires?|bare wires?|live wires?|frayed (?:cord|wire)|melted (?:plug|outlet|cord))\b/i,
    "Panels, wiring and anything hard-wired are for a licensed electrician. Don't open a panel or touch wires."],
  ["fire", "Smoke, sparks or a burning smell", /\b(smok(?:e|ed|es|ing)(?! ?(?:detectors?|alarms?)\b)|spark(?:s|ed|ing)?(?! ?plugs?\b)|arc(?:ed|ing)|burning smell|smell(?:s|ed|ing)? (?:like )?burning|scorch\w*|on fire|caught fire|flames?)\b/i,
    "Unplug it or turn off its breaker only if you can do that safely, keep away, and call a licensed pro or the maker's service. If there is fire, get out and call 911."],
  ["heater", "Water heaters", /\b((?:hot )?water heater|tankless heater|boiler|t ?& ?p valve|pressure relief valve|relief valve)\b/i,
    "Water heaters work with gas or high power, high pressure and scalding water. Call a licensed plumber."],
  ["spring", "Garage-door springs and cables", /\b(garage door (?:spring|cable|torsion)\w*|garage (?:door )?springs?|torsion springs?|extension springs?|garage door cables?)\b/i,
    "Garage-door springs and cables hold enormous force and can badly hurt you. Call a garage-door pro. Don't loosen or adjust them."],
  ["brakes", "Car brakes and airbags", /\b(brakes?|brake (?:pad|pads|line|lines|fluid|caliper|calipers|rotor|rotors|pedal)|abs light|air ?bags?|srs light|seat ?belt pretensioner)\b/i,
    "Brakes and airbags are safety systems. Have a licensed mechanic do the work. Auto Hub keeps your car care."],
  ["cool", "Refrigerant", /\b(refrigerant|freon|r-?22|r-?410a?|r-?134a|sealed system|(?:ac|a\/c|air conditioner) recharge|recharg\w* (?:the )?(?:ac|a\/c|air conditioner|fridge|refrigerator|freezer)|(?:fridge|refrigerator|freezer|a\/?c|air conditioner|heat pump|mini[- ]split) compressor|coolant leak)\b/i,
    "Anything with refrigerant needs a certified technician (it's the law, and it's dangerous). Call an appliance or heating and cooling pro."],
  ["microwave", "Inside a microwave", /\b(microwave (?:capacitor|magnetron|transformer|diode)|inside (?:the|a|my) microwave)\b/i,
    "A microwave holds a deadly charge inside, even unplugged. Don't open the case. Call the maker's service or replace it."],
];
// Read words for the safety items. Returns [{k, t, why}] - empty means nothing found (not "safe": a photo or a few words can't prove that).
function rpSafety(text, haz) {
  const s = String(text || ""), out = RP_STOP.filter(x => x[2].test(s)).map(([k, t, , why]) => ({ k, t, why }));
  if (haz === "risk" && !out.length) out.push({ k: "risk", t: "A hazard you noticed", why: "You marked an electrical, gas, smoke or injury risk. Stop, keep away, and call a licensed pro. If anyone is in danger, call 911." });
  return out;
}
const RP_CAR = /\b(car|cars|truck|suv|minivan|pickup|transmission|oil change|tires?|tyres?|alternator|check engine|radiator|muffler|catalytic|windshield|wiper blades?)\b/i;
const rpIsCar = (text, item) => item ? item.cat === "vehicle" : RP_CAR.test(String(text || ""));     // a listed item goes by its own category: a mower's engine is not a car

// ------------------------------------------------------------ 4. the record (this phone only)
const RP = { D: null, ok: false, db: false, page: "", arg: "", back: [], pop: null, f: {}, form: "", hist: 0, skip: 0, html: "", pend: {}, url: {}, chat: [], busy: "",
  tab: "all", send: null, err: "", dg: null, cmp: null };
function rpBlank() { return { v: 1, me: {}, set: {}, items: [], jobs: [], parts: [], tools: [], docs: [], tasks: [], svc: [], pros: [], costs: [] }; }
const RP_LISTS = ["items", "jobs", "parts", "tools", "docs", "tasks", "svc", "pros", "costs"];
function rpNorm(raw) {
  const D = { ...rpBlank(), ...rpO(raw) };
  D.me = { n: "", ...rpO(D.me) };
  D.set = { hi: false, remind: true, follow: true, monthly: false, verify: true, ...rpO(D.set) };
  RP_LISTS.forEach(k => { D[k] = rpA(D[k]); D[k].forEach(x => { x.id = rpT(x.id, 40) || uid(); }); });
  D.jobs.forEach(j => { if (!RP_ST.some(s => s[0] === j.st)) j.st = "diag"; if (!RP_RISK.some(s => s[0] === j.risk)) j.risk = "review"; j.prog = Math.min(100, Math.max(0, Number(j.prog) || 0));
    j.photos = rpA(j.photos); j.log = rpA(j.log).slice(-80); j.plan = { model: false, safety: false, parts: false, outcome: false, ...rpO(j.plan) }; if (!rpIsD(j.opened)) j.opened = today(); });
  D.tasks.forEach(t => { t.every = String(Number(t.every) || 0); });
  D.tools.forEach(t => { t.own = !!t.own; }); D.parts.forEach(p => { p.ok = !!p.ok; if (!RP_PST.some(s => s[0] === p.st)) p.st = "need"; });
  return D;
}
const rpD = () => RP.D || (RP.D = rpNorm({}));
const rpItem = id => id ? rpD().items.find(x => x.id === id) || null : null;
const rpJob = id => id ? rpD().jobs.find(x => x.id === id) || null : null;
const rpEqName = j => { const it = rpItem(j.item); return it ? it.n : rpT(j.eq, 80) || "Not linked to an item"; };

// ------------------------------------------------------------ 5. storage: IndexedDB "repairhub.vault" (rec + files). Nothing here goes anywhere else.
let RP_DBP = null;
const rpDb = () => RP_DBP || (RP_DBP = new Promise((ok, no) => {
  if (typeof indexedDB === "undefined") return no(new Error("no IndexedDB"));
  const open = v => { const r = v ? indexedDB.open("repairhub.vault", v) : indexedDB.open("repairhub.vault");
    r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains("rec")) db.createObjectStore("rec"); if (!db.objectStoreNames.contains("files")) db.createObjectStore("files"); };
    r.onsuccess = () => { const db = r.result;
      if (!db.objectStoreNames.contains("rec") || !db.objectStoreNames.contains("files")) { const n = db.version + 1; db.close(); return open(n); }   // an empty store left behind (an erase cut short): add the two parts
      db.onversionchange = () => { db.close(); RP_DBP = null; }; ok(db); };
    r.onerror = () => { RP_DBP = null; no(r.error); }; r.onblocked = () => { RP_DBP = null; no(new Error("blocked")); }; };
  open(0);
}));
async function rpIdb(store, mode, fn) { const db = await rpDb(); return new Promise((ok, no) => { const t = db.transaction(store, mode), r = fn(t.objectStore(store)); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error); }); }
async function rpLoad() {
  try { const raw = await rpIdb("rec", "readonly", s => s.get("main")); RP.D = rpNorm(raw || {}); RP.db = true; }
  catch (e) { RP.D = RP.D || rpNorm({}); RP.db = false; }
  RP.ok = true; rpRender(true); if (typeof checkReminders === "function") try { checkReminders(); } catch (e) { /* reminders wait for the next open */ }
}
let RP_SAVING = Promise.resolve();
function rpSave(quiet) {
  const copy = JSON.parse(JSON.stringify(rpD()));
  RP_SAVING = RP_SAVING.then(() => rpIdb("rec", "readwrite", s => s.put(copy, "main"))).then(() => { RP.db = true; }).catch(() => { RP.db = false; if (!quiet) rpSay("Couldn't save on this phone. Is it a private window?"); });
  if (typeof checkReminders === "function") try { checkReminders(); } catch (e) { /* next open */ }
  return RP_SAVING;
}
async function rpFilePut(file, name) {
  const id = "f" + uid() + uid(), rec = { blob: file, type: file.type || "", name: rpT(name || file.name || "file", 120), size: file.size || 0, at: Date.now() };
  await rpIdb("files", "readwrite", s => s.put(rec, id)); return id;
}
async function rpFileGet(id) { if (!id) return null; try { const r = await rpIdb("files", "readonly", s => s.get(id)); return r && r.blob ? r : null; } catch (e) { return null; } }
function rpFileDel(...ids) { ids.filter(Boolean).forEach(id => { if (RP.url[id]) { try { URL.revokeObjectURL(RP.url[id]); } catch (e) { /* gone */ } delete RP.url[id]; } rpIdb("files", "readwrite", s => s.delete(id)).catch(() => {}); }); }
async function rpFileUrl(id) { if (!id) return ""; if (RP.url[id]) return RP.url[id]; const r = await rpFileGet(id); if (!r) return ""; return (RP.url[id] = URL.createObjectURL(r.blob)); }
function rpWipe() {                                                              // Erase everything (app.js eraseVault): both stores
  Object.keys(RP.url).forEach(k => { try { URL.revokeObjectURL(RP.url[k]); } catch (e) { /* gone */ } }); RP.url = {}; RP.D = rpNorm({}); RP.chat = []; RP.send = null; RP.page = ""; RP.back = []; RP.pop = null; RP.dg = null; RP.cmp = null; RP.f = {};
  return rpIdb("rec", "readwrite", s => s.clear()).then(() => rpIdb("files", "readwrite", s => s.clear())).catch(() => {});
}
function rpThumb(file, w = 360) { return new Promise((ok, no) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { try { const s = Math.min(1, w / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.naturalWidth * s)); c.height = Math.max(1, Math.round(im.naturalHeight * s)); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL("image/jpeg", .78)); } catch (e) { no(e); } URL.revokeObjectURL(u); }; im.onerror = e => { URL.revokeObjectURL(u); no(e); }; im.src = u; }); }

// ------------------------------------------------------------ 6. the numbers, always from the person's own entries
const rpOpen = () => rpD().jobs.filter(j => j.st !== "done");
const rpSpent = jobId => rpD().costs.filter(c => c.job === jobId).reduce((n, c) => n + rpNum(c.amt), 0);
// Savings: ONLY a finished repair with the person's own replace price AND their own recorded costs. Their estimate, never ours.
function rpSaving(j) {
  const it = rpItem(j.item), spent = rpSpent(j.id), price = it ? rpNum(it.replace) : 0;
  return j.st === "done" && price > 0 && spent > 0 && price > spent ? Math.round((price - spent) * 100) / 100 : 0;
}
function rpSavings() { const L = rpD().jobs.map(j => [j, rpSaving(j)]).filter(x => x[1] > 0); return { n: L.length, sum: L.reduce((s, x) => s + x[1], 0) }; }
function rpStats() {
  const D = rpD(), open = rpOpen(), t = today(), soon = addDays(t, 14);
  return { open: open.length, parts: open.filter(j => j.st === "parts").length, done: D.jobs.filter(j => j.st === "done").length, items: D.items.length,
    openEst: open.reduce((n, j) => n + rpNum(j.est), 0), spent: D.costs.reduce((n, c) => n + rpNum(c.amt), 0), save: rpSavings(),
    review: D.items.filter(i => i.cond === "review" || i.cond === "out").length, tasks: D.tasks.length, docs: D.docs.length, next14: D.tasks.filter(x => rpIsD(x.due) && x.due <= soon).length,
    photos: D.jobs.reduce((n, j) => n + j.photos.length, 0), svc: D.svc.length, unchecked: D.parts.filter(p => !p.ok && p.st !== "in").length, partsSum: D.parts.reduce((n, p) => n + rpNum(p.est), 0),
    owned: D.tools.filter(x => x.own).length, tracked: new Set(D.tasks.map(x => x.item).filter(Boolean)).size };
}
const rpDue = t => { if (!rpIsD(t.due)) return { n: 9999, w: "No date" }; const n = rpDays(today(), t.due); return { n, w: n < 0 ? `${rpPlural(-n, "day")} overdue` : n === 0 ? "Due today" : `${rpPlural(n, "day")}` }; };
const rpTasks = () => rpD().tasks.slice().sort((a, b) => (a.due || "9") < (b.due || "9") ? -1 : 1);
function rpAlerts() {                                                              // the bell: what needs a look, from the person's own dates and records
  const D = rpD(), out = [], t = today(), soon = addDays(t, 14), wsoon = addDays(t, 60);
  D.tasks.forEach(x => { if (rpIsD(x.due) && x.due <= soon) out.push({ k: "task", t: x.t, sub: `${x.item && rpItem(x.item) ? rpItem(x.item).n + " · " : ""}${x.due < t ? `Was due ${rpDay(x.due)}` : x.due === t ? "Due today" : `Due ${rpDay(x.due)}`}`, go: "maint", id: x.id, d: x.due }); });
  D.jobs.filter(j => j.st === "parts").forEach(j => out.push({ k: "parts", t: `Waiting on parts: ${j.t}`, sub: rpEqName(j), go: `repair:${j.id}`, d: t }));
  if (D.set.follow) D.jobs.filter(j => j.st !== "done" && rpLastTouch(j) <= addDays(t, -7)).forEach(j => out.push({ k: "follow", t: `No update in a week: ${j.t}`, sub: `Last update ${rpDay(rpLastTouch(j))}`, go: `repair:${j.id}`, d: rpLastTouch(j) }));
  if (D.set.verify) D.parts.filter(p => !p.ok && p.st !== "in").forEach(p => out.push({ k: "verify", t: `Check it fits: ${p.n}`, sub: "Not checked against your exact model yet", go: "parts", d: t }));
  D.items.forEach(i => { if (rpIsD(i.wend) && i.wend >= addDays(t, -30) && i.wend <= wsoon) out.push({ k: "warranty", t: `${i.wend < t ? "Warranty ended" : "Warranty ends"}: ${i.n}`, sub: rpDay(i.wend), go: `item:${i.id}`, d: i.wend }); });
  D.docs.forEach(x => { if (rpIsD(x.exp) && x.exp >= addDays(t, -30) && x.exp <= wsoon) out.push({ k: "warranty", t: `${x.exp < t ? "Ended" : "Ends"}: ${x.t}`, sub: rpDay(x.exp), go: "docs", d: x.exp }); });
  return out.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
}
const rpLastTouch = j => { const L = j.log.map(x => x.d).filter(rpIsD).sort(); return L.pop() || j.opened || today(); };
// Dates for the shared calendar (basics.js) and the phone's reminders (app.js reminderList)
function rpDates() {
  const D = rpD(), out = []; if (!RP.ok) return out;
  D.tasks.forEach(x => { if (rpIsD(x.due)) out.push({ id: `rt${x.id}`, d: x.due, t: x.t, k: "r", sub: "Maintenance", go: "maint" }); });
  D.items.forEach(i => { if (rpIsD(i.wend)) out.push({ id: `rw${i.id}`, d: i.wend, t: `Warranty ends: ${i.n}`, k: "d", sub: "Warranty", go: `item:${i.id}` }); });
  return out.sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : 0);
}
function rpReminders() {
  const D = rpD(), out = []; if (!RP.ok || !D.set.hi) return out;
  const add = (key, day, title, body) => { if (!rpIsD(day)) return; const at = atMs(day, "09:00"); out.push({ key, start: at, at, title, body }); };
  if (D.set.remind) {
    D.tasks.forEach(x => { if (rpIsD(x.due)) { add(`rpt:${x.id}:${x.due}:3`, addDays(x.due, -3), "🔧 Maintenance in 3 days", x.t); add(`rpt:${x.id}:${x.due}`, x.due, "🔧 Maintenance is due today", x.t); } });
    D.items.forEach(i => { if (rpIsD(i.wend)) { add(`rpw:${i.id}:30`, addDays(i.wend, -30), "🧾 A warranty ends in 30 days", i.n); add(`rpw:${i.id}`, i.wend, "🧾 A warranty ends today", i.n); } });
  }
  if (D.set.follow) D.jobs.filter(j => j.st !== "done").forEach(j => { const d = addDays(rpLastTouch(j), 7); add(`rpf:${j.id}:${d}`, d, "🛠️ How is this repair going?", j.t); });
  if (D.set.monthly) { const t = today(), next = ymd(new Date(+t.slice(0, 4), +t.slice(5, 7), 1)); add(`rpm:${next}`, next, "💵 Your monthly repair costs", "Open Repair Hub to see last month's expenses."); }   // the 1st of next month
  return out;
}

// ------------------------------------------------------------ 7. the forms: one editor for every kind of record
// field: [key, label, kind, options]. kinds: t text, a big text, d date, m money, s choose one, c yes/no, f file, u web address
const rpItemOpts = (none = "Not linked to an item") => () => [["", none], ...rpD().items.map(i => [i.id, i.n])];
const rpJobOpts = () => [["", "Not linked to a repair"], ...rpD().jobs.map(j => [j.id, `${j.t}${j.st === "done" ? " (completed)" : ""}`])];
const RP_FORMS = {
  me: { one: true, title: "About you", fields: [["n", "Your name (you can skip this)", "t", { max: 80 }]], after: "settings" },
  item: { list: "items", title: "Equipment", fields: [["n", "Item name", "t", { max: 80, req: 1, ph: "For example, Washing machine" }], ["cat", "Category", "s", { o: RP_CATS }],
    ["make", "Manufacturer", "t", { max: 60, ph: "The brand on the label" }], ["model", "Model number", "t", { max: 60, ph: "Exactly as on the label" }], ["loc", "Location", "t", { max: 60, ph: "For example, Laundry room" }],
    ["cond", "Condition", "s", { o: RP_COND }], ["tag", "Serial number or your own tag (you can skip this)", "t", { max: 60 }], ["bought", "Bought on", "d"], ["wend", "Warranty ends on", "d"],
    ["replace", "What a new one would cost (your own estimate)", "m"], ["pic", "A photo of it (stays on this phone)", "f", { accept: "image/*" }], ["note", "Notes", "a", { max: 3000 }]], after: "items", del: "Delete this item" },
  job: { list: "jobs", title: "Repair", fields: [["t", "Repair title", "t", { max: 100, req: 1, ph: "For example, Washer won't drain" }], ["item", "Equipment", "s", { o: rpItemOpts("Something not on my list") }],
    ["eq", "What is it?", "t", { max: 80, show: f => !f.item, ph: "For example, Kitchen faucet" }], ["est", "Estimated repair cost, doing it yourself (your estimate)", "m"], ["pro", "Estimated professional service (a quote you got)", "m"],
    ["risk", "Safety review", "s", { o: RP_RISK }], ["st", "Where it stands", "s", { o: RP_ST }], ["prog", "Progress", "s", { o: RP_PROG }], ["opened", "Opened on", "d"],
    ["sym", "Describe the symptoms", "a", { max: 4000, rows: 5, ph: "What happens, any sounds or error codes, and what changed recently" }], ["note", "Notes", "a", { max: 4000 }]], after: "repairs", del: "Delete this repair" },
  part: { list: "parts", title: "Part", fields: [["n", "Part name", "t", { max: 80, req: 1, ph: "For example, Drain pump" }], ["job", "For which repair", "s", { o: rpJobOpts }],
    ["num", "Part number, exactly as on the label or the maker's own list", "t", { max: 60 }], ["est", "Estimated price (your estimate)", "m"], ["st", "Where it stands", "s", { o: RP_PST }],
    ["ok", "I checked that it fits my exact model", "c"], ["where", "Where to get it (a store, or its web address)", "t", { max: 200 }], ["note", "Notes", "a", { max: 2000 }]], after: "parts", del: "Delete this part" },
  tool: { list: "tools", title: "Tool", fields: [["n", "Tool name", "t", { max: 80, req: 1, ph: "For example, Multimeter" }], ["own", "I own this", "c"], ["note", "Notes", "a", { max: 1000 }]], after: "parts", del: "Delete this tool" },
  doc: { list: "docs", title: "Document", fields: [["t", "Document name", "t", { max: 100, req: 1, ph: "For example, Washer owner's manual" }], ["item", "For which item", "s", { o: rpItemOpts() }],
    ["type", "Type", "s", { o: RP_DTYPE }], ["url", "Link to the maker's own page (you can skip this)", "u", { max: 500, ph: "https://" }], ["file", "Your own copy: a PDF or a photo (stays on this phone)", "f", { accept: "application/pdf,image/*" }],
    ["exp", "Warranty ends on (for a warranty)", "d"], ["note", "Notes", "a", { max: 2000 }]], after: "docs", del: "Delete this document" },
  task: { list: "tasks", title: "Maintenance reminder", fields: [["t", "What to do", "t", { max: 100, req: 1, ph: "For example, Clean the dryer vent" }], ["item", "For which item", "s", { o: rpItemOpts() }],
    ["due", "Next due", "d", { req: 1 }], ["every", "How often", "s", { o: RP_EVERY }], ["note", "Notes", "a", { max: 2000, ph: "The maker's schedule comes first: check the manual." }]], after: "maint", del: "Delete this reminder" },
  svc: { list: "svc", title: "Service record", fields: [["t", "What was done", "t", { max: 100, req: 1 }], ["item", "For which item", "s", { o: rpItemOpts() }], ["d", "Done on", "d", { req: 1 }], ["note", "Notes", "a", { max: 2000 }]], after: "maint", del: "Delete this record" },
  pro: { list: "pros", title: "Service contact", fields: [["n", "Name or business", "t", { max: 80, req: 1 }], ["trade", "What they do", "t", { max: 60, list: RP_TRADES }], ["tel", "Phone", "t", { type: "tel", max: 30 }],
    ["mail", "Email", "t", { type: "email", max: 120 }], ["web", "Website (you can skip this)", "u", { max: 300 }], ["used", "Last time they worked for you", "d"], ["note", "Your own notes", "a", { max: 2000, ph: "For example, licensed and insured; gave a written estimate" }]], after: "pros", del: "Take off your list" },
  cost: { list: "costs", title: "Expense", fields: [["t", "What it was for", "t", { max: 100, req: 1, ph: "For example, Drain pump" }], ["job", "For which repair", "s", { o: rpJobOpts }], ["kind", "Kind", "s", { o: RP_XKIND }],
    ["amt", "What you paid", "m", { req: 1 }], ["d", "Paid on", "d"], ["file", "The receipt (stays on this phone)", "f", { accept: "application/pdf,image/*" }], ["note", "Notes", "a", { max: 2000 }]], after: "costs", del: "Delete this expense" },
};
const rpFieldsOf = (type, f) => (RP_FORMS[type] || { fields: [] }).fields.filter(x => !x[3] || !x[3].show || x[3].show(f));
function rpRecord(type, id) { const F = RP_FORMS[type]; if (!F) return null; if (F.one) return rpD().me; return rpD()[F.list].find(x => x.id === id) || null; }
function rpFormFill(type, id, preset) {
  const r = rpRecord(type, id), F = RP_FORMS[type], f = {};
  F.fields.forEach(([k, , kind]) => { if (f[k] !== undefined) return; const v = r ? r[k] : undefined; f[k] = kind === "c" ? !!v : kind === "m" ? (v ? String(v) : "") : v == null ? "" : String(v); });
  if (!r) {                                                                       // a new one: sensible starting values
    if (type === "item") { f.cat = "appliance"; f.cond = "good"; } if (type === "job") { f.item = ""; f.risk = "review"; f.st = "diag"; f.prog = "0"; f.opened = today(); }
    if (type === "part") f.st = "need"; if (type === "tool") f.own = true; if (type === "doc") f.type = "manual"; if (type === "task") { f.due = addDays(today(), 30); f.every = "90"; }
    if (type === "svc") f.d = today(); if (type === "cost") { f.kind = "part"; f.d = today(); }
    String(preset || "").split(",").filter(Boolean).forEach(p => { const [k, v] = p.split("="); if (k) f[k] = decodeURIComponent(v || ""); });
  }
  return f;
}
// Save one form. Returns "" or what is wrong (shown above the Save button).
async function rpFormSave(type, id) {
  const F = RP_FORMS[type], f = RP.f, D = rpD(); if (!F) return "This form isn't here any more.";
  const shown = rpFieldsOf(type, f);
  for (const [k, label, kind, o = {}] of shown) {
    if (o.req && !rpT(f[k])) return `Please fill in: ${label}.`;
    if (kind === "d" && f[k] && !rpIsD(f[k])) return `${label}: pick a date.`;
    if (kind === "u" && rpT(f[k]) && !rpUrl(f[k])) return "That web address doesn't look right. It should start with https://";
    if (kind === "m" && rpT(f[k]) && !rpNum(f[k]) && !/^\$?\s*0+(\.0+)?$/.test(rpT(f[k]))) return `${label}: type a number, like 45 or 45.50.`;
  }
  if (type === "cost" && !rpNum(f.amt)) return "Type what you paid, like 45 or 45.50.";
  if (type === "pro" && rpT(f.tel) && rpT(f.tel).replace(/\D/g, "").length < 7) return "Phone: type the number, like 501-555-0101.";
  if (type === "pro" && rpT(f.mail) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rpT(f.mail))) return "Email: that address doesn't look right.";
  let r = rpRecord(type, id), isNew = false;
  if (!r) { r = { id: uid(), at: Date.now() }; isNew = true; }
  const was = { st: r.st, prog: r.prog, risk: r.risk }, oldFiles = [];
  for (const [k, , kind, o = {}] of F.fields) {
    if (!shown.some(x => x[0] === k)) { if (kind !== "f" && r[k] !== undefined) delete r[k]; continue; }
    const v = f[k];
    if (kind === "f") { if (RP.pend[k] === null) { oldFiles.push(r[k]); r[k] = ""; if (k === "pic") r.th = ""; }
      else if (RP.pend[k]) { oldFiles.push(r[k]); try { r[k] = await rpFilePut(RP.pend[k], RP.pend[k].name); } catch (e) { return "This phone has no room for that file, or this is a private window."; } r.fname = rpT(RP.pend[k].name, 120);
        if (/^image\//.test(RP.pend[k].type)) r.th = await rpThumb(RP.pend[k]).catch(() => ""); else if (k === "pic") r.th = ""; }
      continue; }
    if (kind === "c") r[k] = !!v; else if (kind === "m") r[k] = rpNum(v); else if (kind === "u") r[k] = rpUrl(v); else if (kind === "a") r[k] = rpLong(v, o.max || 8000); else if (kind === "s") r[k] = String(v || ""); else r[k] = rpT(v, o.max || 200);
  }
  let said = "Saved";
  if (type === "job") {
    r.prog = Math.min(100, Math.max(0, Number(r.prog) || 0)); r.photos = rpA(r.photos); r.log = rpA(r.log); r.plan = { model: false, safety: false, parts: false, outcome: false, ...rpO(r.plan) };
    if (r.item) delete r.eq; if (r.st === "done") { r.prog = 100; if (!rpIsD(r.doneOn)) r.doneOn = today(); } else delete r.doneOn;
    const hit = rpSafety(`${r.t} ${r.sym} ${r.eq || ""}`);
    if (hit.length && r.risk !== "stop") { r.risk = "stop"; said = `Saved. Safety: this involves ${hit[0].t.toLowerCase()}, so it's marked Stop and seek help.`; }
    if (isNew) rpLog(r, "Repair record opened"); else { if (was.st !== r.st) rpLog(r, `Status: ${rpPick(RP_ST, r.st)}`); if (Number(was.prog) !== r.prog && r.st !== "done") rpLog(r, `Progress: ${r.prog}%`); if (was.risk !== r.risk) rpLog(r, `Safety review: ${rpPick(RP_RISK, r.risk)}`); }
  }
  if (type === "cost" && r.job) { const j = rpJob(r.job); if (j) rpLog(j, `Expense recorded: ${r.t}, ${rpMoney(r.amt)}`); }
  if (type === "part" && r.job && isNew) { const j = rpJob(r.job); if (j) rpLog(j, `Part added: ${r.n}`); }
  if (type === "svc" && !rpIsD(r.d)) r.d = today();
  if (F.one) Object.assign(rpD().me, r); else if (isNew) D[F.list].push(r);
  oldFiles.forEach(x => rpFileDel(x)); RP.pend = {}; RP.said = said;
  await rpSave(); return "";
}
function rpLog(j, t) { j.log = rpA(j.log).concat({ at: Date.now(), d: today(), t: rpT(t, 200) }).slice(-80); }
function rpDelete(type, id) {
  const F = RP_FORMS[type], D = rpD(); if (!F || F.one) return; const r = D[F.list].find(x => x.id === id); if (!r) return;
  D[F.list] = D[F.list].filter(x => x !== r); ["pic", "file"].forEach(k => r[k] && rpFileDel(r[k]));
  if (type === "job") { r.photos.forEach(p => rpFileDel(p.file)); D.costs.forEach(c => { if (c.job === id) c.job = ""; }); D.parts.forEach(p => { if (p.job === id) p.job = ""; }); if (RP.send && RP.send.k === `j:${id}`) RP.send = null; }
  if (type === "item") { D.jobs.forEach(j => { if (j.item === id) { j.item = ""; j.eq = j.eq || r.n; } }); ["docs", "tasks", "svc"].forEach(k => D[k].forEach(x => { if (x.item === id) x.item = ""; })); if (RP.send && RP.send.k === `i:${id}`) RP.send = null; }
  rpSave();
}

// ------------------------------------------------------------ 8. moving around: one step of the phone's Back for every page and popup
const rpBox = () => document.getElementById("rpApp");
const rpDepth = () => (RP.page === "home" || RP.page === "welcome" || !RP.page ? 0 : Math.max(1, RP.back.length)) + (RP.pop ? 1 : 0);
function rpHist() { const want = rpDepth(), n = RP.hist; if (want === n) return; RP.hist = want; try { if (want > n) for (let i = n + 1; i <= want; i++) history.pushState({ rp: i }, ""); else { RP.skip = 1; history.go(want - n); } } catch (e) { RP.skip = 0; /* the buttons still work */ } }
function rpGo(page, arg = "", swap) {
  if (typeof RP_P === "undefined" || !RP_P[page]) page = "home"; if (RP.pop) RP.pop = null;
  const here = [RP.page, RP.arg], i = RP.back.findIndex(b => b[0] === page && b[1] === String(arg));
  if (page === "home") RP.back = []; else if (i >= 0) RP.back.length = i; else if (!swap && RP.page && (here[0] !== page || here[1] !== String(arg))) RP.back.push(here); if (RP.back.length > 20) RP.back.shift();
  if (RP.form !== `${page}:${arg || ""}`) { RP.form = ""; if (page !== "edit") RP.pend = {}; } RP.page = page; RP.arg = String(arg || ""); RP.err = "";
  rpRender(true); rpHist(); scrollTo(0, 0); const h = rpBox() && rpBox().querySelector("h1"); if (h) { h.tabIndex = -1; try { h.focus({ preventScroll: true }); } catch (e) { /* old phone */ } }
}
function rpBack() { const b = RP.back.pop(); if (b) { const keep = RP.back.slice(); rpGo(b[0], b[1], true); RP.back = b[0] === "home" ? [] : keep; } else rpGo(rpD().set.hi ? "home" : "welcome"); }
function rpPop(k, o = {}) { if (k === null) RP.pop = null; else RP.pop = { k, ...o }; rpRender(true); rpHist(); const h = rpBox() && rpBox().querySelector(".rp-sheet h2"); if (k && h) { h.tabIndex = -1; try { h.focus({ preventScroll: true }); } catch (e) { /* old phone */ } } }
if (typeof window !== "undefined" && typeof MODE !== "undefined" && MODE === "repair") {
  window.addEventListener("popstate", e => {
    const n = Number(e.state && e.state.rp) || 0; if (n === RP.hist) { RP.skip = 0; return; }        // our own step, or another layer's (Settings, Your AI)
    const ours = RP.skip || n > RP.hist; RP.skip = 0; RP.hist = n; if (ours) return rpHist(); if (RP.pop) rpPop(null); else rpBack(); });
  document.addEventListener("keydown", e => { if (e.key !== "Escape" || !RP.ok || document.querySelector("#sheet:not(.hidden), dialog[open]")) return; if (RP.pop || (RP.page && RP.page !== "home" && RP.page !== "welcome")) { e.preventDefault(); history.back(); } });   // Escape = the phone's Back
}
const rpEdit = (type, id = "new", preset = "") => { const arg = `${type}:${id}${preset ? ":" + preset : ""}`; RP.f = rpFormFill(type, id === "new" ? "" : id, preset); RP.pend = {}; RP.form = `edit:${arg}`; rpGo("edit", arg); };

// ------------------------------------------------------------ 9. drawing (the pages are in repairpages.js)
function rpLook() { document.body.classList.add("rpapp"); const m = document.getElementById("themeColor"); if (m) m.content = "#25282e"; }
function rpRender(force) {
  if (typeof RP_P === "undefined") return; let box = rpBox();
  if (!box) { box = document.createElement("div"); box.id = "rpApp"; (document.getElementById("cards") || document.body.lastElementChild).after(box); box.addEventListener("click", rpTap); box.addEventListener("input", rpType); box.addEventListener("change", rpType); box.addEventListener("keydown", rpKey); rpLoad(); }
  rpLook();
  if (!RP.ok) { if (!box.innerHTML) box.innerHTML = `<main class="rp-wait"><p>Opening Repair Hub…</p></main>`; return; }
  if (!RP.page) { try { RP.hist = Number(history.state && history.state.rp) || 0; } catch (e) { RP.hist = 0; } RP.page = rpD().set.hi ? "home" : "welcome"; }
  if (!rpD().set.hi && RP.page !== "welcome" && RP.page !== "help") { RP.page = "welcome"; RP.arg = ""; RP.back = []; RP.pop = null; }
  const a = document.activeElement; if (!force && a && box.contains(a) && a.matches("input, textarea, select")) return;          // never empty a half-typed box
  const p = RP.page;
  if (p === "edit" && RP.form !== `edit:${RP.arg}`) { const [t, id, pre] = RP.arg.split(":"); RP.f = rpFormFill(t, id === "new" ? "" : id, pre); RP.form = `edit:${RP.arg}`; }
  let body; try { body = (RP_P[p] || RP_P.home)(RP.arg); } catch (e) { console.warn("Repair Hub page", p, e); body = RP_P.home(""); }
  const html = rpFrame(p, body) + (RP.pop ? `<section class="rp-pop${RP.pop.k === "menu" ? " rp-pop-menu" : ""}"><div class="rp-sheet" role="dialog" aria-modal="true" aria-label="${esc(rpPopName(RP.pop.k))}">${rpPopHtml(RP.pop)}</div></section>` : "");
  rpHist(); if (html === RP.html) return; const k = a && box.contains(a) ? a.dataset.rpgo || a.dataset.rpact || a.id : "", y = scrollY; RP.html = html; box.innerHTML = html;
  box.querySelectorAll("[data-rpf]").forEach(e => { const v = RP.f[e.dataset.rpf]; if (e.type === "checkbox") e.checked = !!v; else if (v !== undefined && e.value !== v && e.type !== "file") e.value = v; });
  if (k) { const e = [...box.querySelectorAll("button, [id]")].find(x => x.dataset.rpgo === k || x.dataset.rpact === k || x.id === k); if (e) try { e.focus({ preventScroll: true }); } catch (x) { /* gone */ } }
  scrollTo(0, y); rpPaint(box); document.body.classList.toggle("rp-lockscroll", !!RP.pop);
  if (window.appSend && box.querySelector("[data-appsend]")) try { appSend.scan(box); } catch (e) { /* the list comes next time */ }
  if (window.voiceFill && voiceFill.scan) try { voiceFill.scan(); } catch (e) { /* mics come with the next draw */ }
}
function rpPaint(box) {                                                            // photos and files come from the files store after the page is drawn
  box.querySelectorAll("[data-rpsrc]").forEach(async el => { const id = el.dataset.rpsrc; el.removeAttribute("data-rpsrc"); const u = await rpFileUrl(id); if (!u) { el.classList.add("rp-gone"); return; } if (el.tagName === "A") el.href = u; else el.src = u; });
}
function rpType(e) {
  const t = e.target, k = t.dataset && t.dataset.rpf; if (e.type === "input" && t.hasAttribute && t.hasAttribute("data-rphint")) rpHints(t); if (!k) return;     // hints while typing only: a rebuild on "change" (leaving the box) would eat the tap on a hint
  if (t.type === "file") { const file = t.files && t.files[0]; if (!file) return; t.value = "";
    if (k === "__import") return rpImport(file); if (k.startsWith("__photo:")) return rpAddPhoto(k.slice(8), file);
    RP.pend[k] = file; rpRender(true); return; }
  RP.f[k] = t.type === "checkbox" ? t.checked : t.value;
  if (k === "cp_job") { const j = rpJob(t.value), it = j && rpItem(j.item); if (j) { RP.f.cp_diy = j.est ? String(j.est) : ""; RP.f.cp_pro = j.pro ? String(j.pro) : ""; RP.f.cp_new = it && it.replace ? String(it.replace) : RP.f.cp_new || ""; } RP.cmp = null; }
  if (t.tagName === "SELECT" && /^(edit|compare|diagnose)$/.test(RP.page)) rpRender(true);
  if (k === "dg_sym" || k === "dg_haz" || k === "dg_item") { const w = document.getElementById("rpLiveStop"); if (w) { const it = rpItem(RP.f.dg_item), hit = rpSafety(`${RP.f.dg_sym || ""} ${it ? it.n : ""}`, RP.f.dg_haz); w.hidden = !hit.length; w.innerHTML = hit.length ? `<b>Safety first:</b> this sounds like ${esc(hit.map(h => h.t.toLowerCase()).join(", "))}. Repair Hub will point you to a licensed pro.` : ""; } }
}
function rpKey(e) { const t = e.target; if (e.key !== "Enter" || !t.dataset || !t.dataset.rpenter || t.tagName === "TEXTAREA") return; e.preventDefault(); const f = RP_ACT[t.dataset.rpenter]; if (f) f(""); }
// Hints as you type: pages and the person's own records
const RP_IDX = [["Overview", "home", "home dashboard", "Page"], ["Diagnose a problem", "diagnose", "symptoms broken not working", "Page"], ["My repairs", "repairs", "jobs open", "Page"], ["Start a repair", "edit:job:new", "new repair fix", "Page"],
  ["Equipment garage", "items", "appliances tools items", "Page"], ["Add equipment", "edit:item:new", "new item appliance", "Page"], ["Parts & tools", "parts", "parts tools inventory", "Page"], ["Manuals & warranties", "docs", "manual warranty receipt documents", "Page"],
  ["Maintenance calendar", "maint", "reminders schedule upkeep", "Page"], ["Repair or replace", "compare", "cost compare buy new", "Page"], ["Service professionals", "pros", "pro plumber electrician technician contacts", "Page"],
  ["Repair history", "history", "completed done photos", "Page"], ["Repair expenses", "costs", "money spent receipts", "Page"], ["Maintenance alerts", "alerts", "reminders due", "Page"], ["AI repair assistant", "assistant", "ask help ai", "Page"],
  ["Settings", "settings", "text size reminders privacy", "Page"], ["Save a copy or erase", "settings", "export backup erase delete", "Page"], ["Help", "help", "questions safety", "Page"]];
function rpIndex() {
  const D = rpD(), r = (L, kind, go, sub) => L.map(x => [x.t || x.n || "", go(x), sub ? sub(x) : "", kind]);
  return RP_IDX.concat(r(D.jobs, "Repair", x => `repair:${x.id}`, x => `${rpEqName(x)} · ${rpPick(RP_ST, x.st)}`), r(D.items, "Equipment", x => `item:${x.id}`, x => [x.make, x.model].filter(Boolean).join(" ") || rpPick(RP_CATS, x.cat)),
    r(D.docs, "Manual", () => "docs", x => rpPick(RP_DTYPE, x.type)), r(D.parts, "Part", () => "parts", x => x.num || rpPick(RP_PST, x.st)), r(D.tasks, "Maintenance", () => "maint", x => rpDay(x.due)), r(D.pros, "Service contact", () => "pros", x => x.trade), r(D.tools, "Tool", () => "parts", x => x.own ? "Owned" : "Not owned"));
}
function rpHints(inp) {
  const s = inp.closest(".rp-search"), ul = s && s.querySelector(".rp-hints"); if (!ul) return; const q = inp.value.trim().toLowerCase(); if (q.length < 2) { ul.innerHTML = ""; return; }
  const L = rpIndex().filter(x => (x[0] + " " + x[2]).toLowerCase().includes(q)).slice(0, 8);
  ul.innerHTML = L.length ? L.map(([t, go, sub, kind]) => { const i = t.toLowerCase().indexOf(q), h = i < 0 ? esc(t) : `${esc(t.slice(0, i))}<mark>${esc(t.slice(i, i + q.length))}</mark>${esc(t.slice(i + q.length))}`; return `<li><button type="button" data-rpgo="${esc(go)}"><span class="t">${h}${sub ? `<small>${esc(sub)}</small>` : ""}</span><em>${esc(kind)}</em></button></li>`; }).join("")
    : `<li class="none">Nothing called that yet.</li>`;
}

// ------------------------------------------------------------ 10. the things a person can do
async function rpAddPhoto(jobId, file) {
  const j = rpJob(jobId); if (!j) return; if (!/^image\//.test(file.type)) return rpSay("Pick a photo.");
  try { const id = await rpFilePut(file, file.name), th = await rpThumb(file).catch(() => ""); j.photos.push({ id: uid(), file: id, th, d: today() }); rpLog(j, "Photo added"); await rpSave(); rpRender(true); rpSay("Photo added. It stays on this phone."); }
  catch (e) { rpSay("This phone has no room for that photo, or this is a private window."); }
}
function rpShareText(title, text, url) {
  try { if (navigator.share) return navigator.share(url ? { title, text, url } : { title, text }).catch(() => {}); } catch (e) { /* no share menu */ }
  try { navigator.clipboard.writeText(url ? `${text} ${url}` : text); rpSay("Copied. Paste it in a message."); } catch (e) { rpSay("This phone can't share from here."); }
}
// Diagnose: the person's own words, read for the safety items here on the phone. No model looks at the photo; nothing is sent.
function rpReview() {
  const f = RP.f, it = rpItem(f.dg_item), sym = rpLong(f.dg_sym, 4000);
  if (!sym && !it && !rpT(f.dg_what)) return rpSay("Pick the item, or describe what's wrong.");
  const text = `${sym} ${it ? `${it.n} ${it.cat === "vehicle" ? "car" : ""}` : rpT(f.dg_what)}`;
  RP.dg = { item: it ? it.id : "", what: it ? it.n : rpT(f.dg_what, 80), model: rpT(f.dg_model, 60), haz: f.dg_haz || "unknown", sym, hit: rpSafety(text, f.dg_haz), car: rpIsCar(text, it), at: Date.now() };
  rpRender(true); const p = rpBox() && rpBox().querySelector(".rp-assess"); if (p) p.scrollIntoView({ block: "start", behavior: "smooth" });
}
async function rpStartFromDiag() {
  const g = RP.dg; if (!g) return rpSay("Review the symptom record first.");
  const D = rpD(), stop = g.hit.length > 0, j = { id: uid(), at: Date.now(), t: rpT(g.sym.split(/[.\n!?]/)[0], 80) || `Fix: ${g.what || "an item"}`, item: g.item, est: 0, pro: 0, risk: stop ? "stop" : "review",
    st: stop ? "pro" : "diag", prog: 0, opened: today(), sym: g.sym, note: g.model && !g.item ? `Model or code: ${g.model}` : "", photos: [], log: [], plan: { model: !!g.model, safety: false, parts: false, outcome: false } };
  if (!g.item) j.eq = g.what || "";
  if (g.model && g.item) { const it = rpItem(g.item); if (it && !it.model) it.model = g.model; }
  rpLog(j, stop ? `Repair record opened. Safety: ${g.hit.map(h => h.t).join(", ")}, so it's for a licensed pro` : "Repair record opened from Diagnose");
  if (RP.pend.dg_pic) { try { const id = await rpFilePut(RP.pend.dg_pic, RP.pend.dg_pic.name), th = await rpThumb(RP.pend.dg_pic).catch(() => ""); j.photos.push({ id: uid(), file: id, th, d: today() }); } catch (e) { /* the record still opens */ } }
  D.jobs.push(j); await rpSave(); RP.dg = null; RP.pend = {}; ["dg_item", "dg_what", "dg_model", "dg_haz", "dg_sym"].forEach(k => delete RP.f[k]);
  rpGo("repair", j.id); rpSay(stop ? "Repair record opened. This one is for a licensed pro." : "Repair record opened.");
}
function rpCompare() {
  const f = RP.f, diy = rpNum(f.cp_diy), pro = rpNum(f.cp_pro), neu = rpNum(f.cp_new), j = rpJob(f.cp_job), stop = j && j.risk === "stop";
  if (!diy && !pro && !neu) return rpSay("Type at least one cost.");
  const opts = [[!stop && diy, "Repair it yourself"], [pro, "Have a pro repair it"], [neu, "Replace it"]].filter(x => x[0]).sort((a, b) => a[0] - b[0]);
  const fix = Math.min(...[stop ? 0 : diy, pro].filter(Boolean).concat(Infinity));
  RP.cmp = { diy, pro, neu, stop, cheap: opts[0] ? opts[0][1] : "", cheapN: opts[0] ? opts[0][0] : 0, fix: isFinite(fix) ? fix : 0, half: isFinite(fix) && neu ? fix >= neu / 2 : null, save: isFinite(fix) && neu > fix ? Math.round((neu - fix) * 100) / 100 : 0,
    age: rpT(f.cp_age, 3), cond: f.cp_cond || "" };
  rpRender(true); rpSay("Comparison updated"); const p = rpBox() && rpBox().querySelector(".rp-outcome"); if (p) p.scrollIntoView({ block: "start", behavior: "smooth" });
}
function rpMarkDone(id) {
  const D = rpD(), x = D.tasks.find(t => t.id === id); if (!x) return;
  D.svc.push({ id: uid(), at: Date.now(), t: x.t, item: x.item, d: today(), note: "" });
  const n = Number(x.every) || 0; if (n > 0) { x.due = addDays(today(), n); rpSay(`Done. Next time: ${rpDay(x.due)}.`); } else { D.tasks = D.tasks.filter(t => t !== x); rpSay("Done. It's in your completed service records."); }
  rpSave(); rpRender(true);
}
// The AI repair assistant: its own lead and ONLY the one repair or item the person chose. Photos and files never go.
const RP_LEAD = "(Asked in Repair Hub, an organizer for home equipment, repairs, parts, manuals and maintenance. Answer in short, plain sentences. Give numbered steps only for simple, low-risk checks. SAFETY FIRST: always say to unplug it or turn off its breaker, and to turn off the water if it uses water, before looking inside. Never give do-it-yourself steps for gas lines or gas appliances' burners, valves or pilot lights, electrical panels or wiring, water heaters, garage-door springs or cables, car brakes, airbags, the inside of a microwave, or anything with refrigerant: for those say plainly to call a licensed pro, and if someone smells gas or sees smoke or sparks, to get out and call the gas company or 911. Never make up part numbers, torque numbers, wiring colors, model details or prices; when you aren't sure, say so and point to the maker's own manual or support line. This is general help, not a guarantee. Keep car questions short and mention that Auto Hub keeps car care. Use only the one item below, if there is one. Say plainly when something isn't there.) ";
function rpContext() {
  const out = { app: "Repair Hub", privacy: "Only the one repair or item the person chose to send is included. Nothing else from Repair Hub is sent. Photos and files never go." };
  if (RP.send) out.oneItemTheyChoseToSend = RP.send.text;
  return out;
}
async function rpAsk(q) {
  q = rpT(q, 600); if (!q || RP.busy === "ask") return;
  if (typeof aiOn !== "function" || !aiOn()) return rpPop("noai");
  const item = RP.send, hit = rpSafety(`${q} ${item ? item.text : ""}`), row = { q, a: "", item: item ? item.label : "", hit, at: Date.now() }; RP.chat.push(row); RP.busy = "ask"; RP.f.ask = ""; RP.err = ""; rpRender(true);
  try { const j = await aiCall("ask", `QUESTION: ${RP_LEAD}${q}\n\nMY REPAIR HUB (JSON):\n${JSON.stringify({ repair: rpContext() })}`); row.a = rpLong(j && j.text, 6000) || "I couldn't find an answer to that."; }
  catch (e) { row.a = `⚠️ ${(typeof aiSaid === "function" && aiSaid(e)) || "Couldn't reach the helper right now. Try again in a minute."}`; row.err = 1; }
  RP.busy = ""; RP.chat = RP.chat.slice(-12); rpRender(true);
}
function rpItemsToSend() {                                                         // what the person may choose to send, one at a time
  const D = rpD(), L = [];
  D.jobs.forEach(j => { const it = rpItem(j.item); L.push({ k: `j:${j.id}`, label: `Repair: ${j.t}`, text: `A repair: "${j.t}". Equipment: ${rpEqName(j)}${it && (it.make || it.model) ? ` (${[it.make, it.model].filter(Boolean).join(" ")})` : ""}${it ? `, category ${rpPick(RP_CATS, it.cat).toLowerCase()}` : ""}. Status: ${rpPick(RP_ST, j.st)}, ${j.prog}% done. Safety review: ${rpPick(RP_RISK, j.risk)}. Symptoms: ${rpLong(j.sym, 1500) || "(not written)"}${j.note ? `. Notes: ${rpLong(j.note, 600)}` : ""}. Parts listed: ${D.parts.filter(p => p.job === j.id).map(p => `${p.n}${p.num ? ` (${p.num}, typed by me)` : ""}`).join("; ") || "none"}. (Photos are not sent.)` }); });
  D.items.forEach(i => L.push({ k: `i:${i.id}`, label: `Equipment: ${i.n}`, text: `An item: "${i.n}", ${rpPick(RP_CATS, i.cat).toLowerCase()}${i.make ? `, made by ${i.make}` : ""}${i.model ? `, model ${i.model}` : ""}. Condition: ${rpPick(RP_COND, i.cond) || "not said"}.${i.bought ? ` Bought ${rpDay(i.bought)}.` : ""}${i.wend ? ` Warranty ends ${rpDay(i.wend)}.` : ""} Repairs recorded: ${D.jobs.filter(j => j.item === i.id).length}.${i.note ? ` Notes: ${rpLong(i.note, 600)}` : ""} (Photos are not sent.)` }));
  return L;
}
const rpCount = () => { const D = rpD(); return RP_LISTS.reduce((n, k) => n + D[k].length, 0); };
async function rpExport() {                                                         // Save a copy: one file with every record, and the files when they fit
  const D = JSON.parse(JSON.stringify(rpD())), files = {}, skipped = []; let size = 0;
  const ids = []; ["items", "docs", "costs"].forEach(k => D[k].forEach(x => ["pic", "file"].forEach(f => x[f] && ids.push(x[f])))); D.jobs.forEach(j => j.photos.forEach(p => p.file && ids.push(p.file)));
  for (const id of [...new Set(ids)]) { const r = await rpFileGet(id); if (!r) continue; if (size + r.size > 60e6) { skipped.push(r.name); continue; } size += r.size;
    files[id] = { name: r.name, type: r.type, data: await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = () => ok(""); fr.readAsDataURL(r.blob); }) }; }
  const body = JSON.stringify({ app: "repairhub", kind: "repair-copy", v: typeof VERSION !== "undefined" ? VERSION : "", savedAt: new Date().toISOString(), repair: D, files }), a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([body], { type: "application/json" })); a.download = `repair-hub-copy-${today()}.json`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  rpSay(skipped.length ? `Copy saved. ${rpPlural(skipped.length, "large file")} didn't fit in it.` : "Copy saved on this phone. Keep it somewhere safe.");
}
function rpImport(file) {
  const fr = new FileReader();
  fr.onload = async () => { let j; try { j = JSON.parse(fr.result); } catch (e) { return rpSay("That file isn't a Repair Hub copy."); }
    if (!j || j.app !== "repairhub" || !j.repair) return rpSay("That file isn't a Repair Hub copy.");
    const D = rpNorm(j.repair), map = {};
    for (const [id, f] of Object.entries(rpO(j.files))) { try { const b = await (await fetch(f.data)).blob(); map[id] = await rpFilePut(new File([b], f.name || "file", { type: f.type || b.type }), f.name); } catch (e) { /* that one file stays out */ } }
    const fix = x => ["pic", "file"].forEach(k => { if (x[k]) x[k] = map[x[k]] || ""; });
    ["items", "docs", "costs"].forEach(k => D[k].forEach(fix)); D.jobs.forEach(j2 => { j2.photos = j2.photos.map(p => ({ ...p, file: map[p.file] || "" })).filter(p => p.file); });
    const old = rpD(); ["items", "docs", "costs"].forEach(k => old[k].forEach(x => ["pic", "file"].forEach(f => x[f] && rpFileDel(x[f])))); old.jobs.forEach(j2 => j2.photos.forEach(p => rpFileDel(p.file)));
    D.set.hi = true; RP.D = D; await rpSave(); RP.pop = null; rpGo("home"); rpSay("Your copy is back on this phone."); };
  fr.readAsText(file);
}
function rpErase() { if (typeof eraseAll !== "function") return; try { ERASE_ARMED = Date.now(); } catch (e) { /* older engine asks twice */ } RP.pop = null; eraseAll(); setTimeout(() => rpRender(true), 300); }
const RP_ACT = {
  close: () => rpPop(null), pop: v => { const [k, ...r] = v.split("|"); rpPop(k, { v: r.join("|") }); }, back: () => rpBack(),
  start: () => { const D = rpD(), n = rpT(RP.f.myname, 80); if (n) D.me.n = n; D.set.hi = true; rpSave(); if (n && !S.name) { S.name = n.split(" ")[0]; save(); } RP.back = []; rpGo("home"); rpSay("Welcome. Everything you add stays on this phone."); },
  edit: v => { const [t, id, pre] = v.split(":"); if (RP_FORMS[t]) rpEdit(t, id || "new", pre || ""); },
  save: async v => { const [t, id] = v.split(":"); RP.err = ""; const why = await rpFormSave(t, id === "new" ? "" : id); if (why) { RP.err = why; rpRender(true); const e = rpBox() && rpBox().querySelector(".rp-err"); if (e) e.scrollIntoView({ block: "center" }); return; }
    RP.form = ""; rpSay(RP.said || "Saved"); RP.said = ""; const after = RP_FORMS[t].after;
    if (t === "job" && id === "new") { const j = rpD().jobs[rpD().jobs.length - 1]; RP.back = RP.back.filter(b => b[0] !== "edit"); return rpGo("repair", j.id, true); }
    if (t === "item" && id === "new") { const it = rpD().items[rpD().items.length - 1]; RP.back = RP.back.filter(b => b[0] !== "edit"); return rpGo("item", it.id, true); }
    if (RP.back.length && RP.back[RP.back.length - 1][0] !== "edit") rpBack(); else rpGo(after, "", true); },
  del: v => rpPop("del", { v }),
  delyes: v => { const [t, id] = v.split(":"); rpDelete(t, id); RP.pop = null; RP.form = ""; rpSay("Deleted"); const after = RP_FORMS[t].after; RP.back = RP.back.filter(b => !(b[1] === id || b[1].startsWith(`${t}:${id}`))); if (RP.back.length && RP.back[RP.back.length - 1][0] !== "edit") rpBack(); else rpGo(after, "", true); },
  unfile: v => { RP.pend[v] = null; rpRender(true); }, cancel: () => { RP.pend = {}; RP.form = ""; rpBack(); },
  ftab: v => { RP.tab = v || "all"; rpRender(true); },
  // repairs
  progress: v => { const j = rpJob(v); if (!j) return; RP.f.up_st = j.st; RP.f.up_prog = String(j.prog); RP.f.up_note = ""; rpPop("update", { v }); },
  upsave: v => { const j = rpJob(v); if (!j) return; const st = RP.f.up_st || j.st, pr = Math.min(100, Math.max(0, Number(RP.f.up_prog) || 0)), note = rpT(RP.f.up_note, 200);
    if (st !== j.st) rpLog(j, `Status: ${rpPick(RP_ST, st)}`); if (pr !== j.prog && st !== "done") rpLog(j, `Progress: ${pr}%`); if (note) rpLog(j, note);
    j.st = st; j.prog = st === "done" ? 100 : pr; if (st === "done") j.doneOn = j.doneOn || today(); else delete j.doneOn; rpSave(); RP.pop = null; rpRender(true); rpSay(st === "done" ? "Marked completed. Record what it cost in Expenses." : "Progress saved."); },
  plan: v => { const [id, k] = v.split("|"), j = rpJob(id); if (!j || !(k in j.plan)) return; if (k === "safety" && j.risk === "stop" && !j.plan.safety) return rpPop("stop", { v: id }); j.plan[k] = !j.plan[k]; if (j.plan[k]) rpLog(j, `Plan: ${(RP_PLAN.find(x => x[0] === k) || [])[1]}`); rpSave(); rpRender(true); },
  photo: v => { const i = document.querySelector(`#rpApp input[data-rpf="__photo:${v}"]`); if (i) i.click(); },
  unphoto: v => { const [jid, pid] = v.split("|"), j = rpJob(jid); if (!j) return; const p = j.photos.find(x => x.id === pid); if (!p) return; j.photos = j.photos.filter(x => x !== p); rpFileDel(p.file); rpSave(); RP.pop = null; rpRender(true); rpSay("Photo removed."); },
  done: v => rpMarkDone(v),
  // diagnose
  review: () => rpReview(), startdiag: () => rpStartFromDiag(), rediag: () => { RP.dg = null; rpRender(true); },
  // repair or replace
  compare: () => rpCompare(), cpclear: () => { ["cp_diy", "cp_pro", "cp_new", "cp_age", "cp_cond", "cp_job"].forEach(k => delete RP.f[k]); RP.cmp = null; rpRender(true); },
  cpfrom: v => { const j = rpJob(v); RP.f.cp_job = v; if (j) { RP.f.cp_diy = j.est ? String(j.est) : ""; RP.f.cp_pro = j.pro ? String(j.pro) : ""; const it = rpItem(j.item); RP.f.cp_new = it && it.replace ? String(it.replace) : ""; } RP.cmp = null; rpGo("compare"); },
  cpkeep: () => { const j = rpJob(RP.f.cp_job), it = j && rpItem(j.item), n = rpNum(RP.f.cp_new); if (!it || !n) return; it.replace = n; rpSave(); rpSay(`Saved ${rpMoney(n)} as the replace price for ${it.n}.`); rpRender(true); },
  // parts and tools
  partok: v => { const p = rpD().parts.find(x => x.id === v); if (!p) return; p.ok = !p.ok; rpSave(); rpRender(true); },
  toolown: v => { const t = rpD().tools.find(x => x.id === v); if (!t) return; t.own = !t.own; rpSave(); rpRender(true); },
  // files
  fopen: async v => { const r = await rpFileGet(v); if (!r) return rpSay("That file isn't on this phone any more."); const u = await rpFileUrl(v), a = document.createElement("a"); a.href = u; a.target = "_blank"; a.rel = "noopener"; if (!/^image\/|pdf/.test(r.type)) a.download = r.name; document.body.appendChild(a); a.click(); a.remove(); },
  // the assistant
  ask: () => rpAsk(RP.f.ask), qtask: v => { RP.f.ask = v; rpRender(true); const i = document.getElementById("rp_ask"); if (i) i.focus(); }, newchat: () => { RP.chat = []; RP.send = null; RP.err = ""; rpRender(true); },
  pick: v => { const it = rpItemsToSend().find(x => x.k === v); if (!it) return; RP.send = it; RP.pop = null; rpRender(true); }, unpick: () => { RP.send = null; rpRender(true); },
  askabout: v => { const it = rpItemsToSend().find(x => x.k === v); if (it) RP.send = it; rpGo("assistant"); }, ai: () => { RP.pop = null; rpRender(true); if (typeof yaGo === "function") yaGo(); },
  // settings
  set: v => { const D = rpD(); if (!(v in D.set)) return; D.set[v] = !D.set[v]; rpSave(); rpRender(true); },
  size: v => { if (typeof textSizeSet === "function") textSizeSet(v); rpRender(true); rpSay(`Text size: ${v === "max" ? "Biggest" : v === "big" ? "Big" : "Regular"}`); },
  export: () => rpExport(), importpick: () => { const i = document.getElementById("rpImport"); if (i) i.click(); }, erase: () => rpErase(),
  allsettings: () => { RP.pop = null; rpRender(true); if (typeof openSettings === "function") openSettings(); }, upd: () => { if (typeof updCheckNow === "function") updCheckNow(); },
  tell: v => { if (typeof tellUs === "function") tellUs(v === "idea" ? "idea" : "bug"); }, tool: v => { RP.pop = null; rpRender(true); if (typeof bxOpen === "function") bxOpen(v); }, yourai: () => { if (typeof yaGo === "function") yaGo(); },
  share: () => rpShareText("Repair Hub", "Repair Hub: keep your equipment, repairs, parts, manuals and maintenance in one place, on your own phone. From Marvel Corp.", typeof HOME_URL !== "undefined" ? HOME_URL : location.href),
  find: () => { const i = document.getElementById("rp_q"); if (i) rpHints(i); },
  menu: () => rpPop("menu"),
};
function rpTap(e) {
  const g = e.target.closest("[data-rpgo]"), a = e.target.closest("[data-rpact]");
  if (a && rpBox().contains(a)) { e.preventDefault(); const [k, ...r] = a.dataset.rpact.split(":"), f = RP_ACT[k]; if (f) f(r.join(":")); return; }
  if (g && rpBox().contains(g)) { e.preventDefault(); const [p, ...r] = g.dataset.rpgo.split(":"); if (p === "edit") { const [t, id, pre] = r; return rpEdit(t, id || "new", pre || ""); } if (p === "back") return rpBack(); rpGo(p, r.join(":")); return; }
  if (e.target.closest(".rp-pop") && !e.target.closest(".rp-sheet")) rpPop(null);
}
