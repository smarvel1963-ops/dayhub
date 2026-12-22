/* SAVE AS: tool.js · LOCATION: C:/MarvelApps/dayhub/tool.js
 * TOOL HUB - every tool, every location: the tool inventory, storage locations, project kits, maintenance, lending, warranties, a wish list,
 * reports and a business (crew) mode. Its records, the rules that keep them honest and what every button does. toolpages.js draws every page
 * and popup; tooltiles.css is the look (Scott's "Forge Red": charcoal navigation, forge red buttons, soft red cards). Loaded only by
 * toolhub/index.html (DH_MODE = "tool"). Built 12/21/2026 from Scott's ChatGPT design package
 * (C:/MarvelApps/docs/new_apps/from_scott_2026-12-21/tool_hub/, 23 pages + his clickable prototype; his package = the go-ahead to build).
 * THE RULES OF THIS APP (Scott's, and the design's own caution notes):
 *  - The app is "Tool Hub". "Forge Red" is only the look's name and never shows to the person.
 *  - Every record stays on this phone, in IndexedDB "toolhub.vault" (store "rec" = the records, store "files" = photos, receipts, manuals).
 *    Never in S, so never in the Google Drive backup or the Google Sheet. Erase empties all of it.
 *  - Only the person's own entries. A new phone shows friendly "add your first tool" boxes; none of the design's sample tools or numbers.
 *  - Values are the person's own entered prices, always called "entered value". Tool Hub never makes up or looks up a price.
 *  - No real tool brands in the app's own words or pictures (the person types their own maker's name).
 *  - Locations are what the person recorded, never GPS. Kit readiness comes from recorded condition and loans; it is not a safety check.
 *  - Borrowed & Loaned is the person's own record. Nothing is sent: "Remind" opens a text or an email on the phone for the person to send.
 *  - Warranties: the person's own receipts and dates. Tool Hub never says what a warranty covers: "check with the maker".
 *  - Business Mode is tracking only (crew check-out, job kits, reports): no payroll, tax or accounting, invites nobody, grants nothing.
 *  - The AI helper sees only the ONE tool or kit the person taps to send (shown first). Photos and files never go.
 *  - No prices, trials or "Pro" words until Scott sets them.
 * Every top-level name starts with tk / TK. */
"use strict";

// ------------------------------------------------------------ 1. small helpers
const tkA = v => Array.isArray(v) ? v.filter(x => x && typeof x === "object") : [];
const tkO = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
const tkT = (v, n = 200) => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]+/g, " ").replace(/[ \t]+/g, " ").trim().slice(0, n);
const tkLong = (v, n = 4000) => String(v == null ? "" : v).replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]+/g, " ").trim().slice(0, n);
const tkIsD = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ""));
const tkNum = v => { const n = Number(String(v == null ? "" : v).replace(/[$,\s]/g, "")); return isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0; };
const TK_MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const tkDay = d => tkIsD(d) ? `${TK_MON[+d.slice(5, 7) - 1]} ${+d.slice(8)}, ${d.slice(0, 4)}` : "";
const tkMoney = n => { const v = Number(n) || 0; return "$" + (v % 1 ? v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : v.toLocaleString("en-US")); };
const tkSay = m => { if (typeof toast === "function") toast(m); };
const tkPlural = (n, one, many) => `${Number(n).toLocaleString("en-US")} ${n === 1 ? one : many || one + "s"}`;
const tkDaysTo = d => tkIsD(d) ? Math.round((new Date(d + "T12:00:00") - new Date(today() + "T12:00:00")) / 86400000) : null;
const tkKey = s => tkT(s, 160).toLowerCase();

// ------------------------------------------------------------ 2. what it keeps (the lists, their words)
const TK_CATS = [["power", "Power Tools", "drill"], ["hand", "Hand Tools", "wrench"], ["measure", "Measuring", "ruler"], ["special", "Specialty", "spark"], ["safety", "Safety Gear", "helmet"], ["other", "Other", "box"]];
const TK_COND = [["good", "Good"], ["fair", "Fair"], ["repair", "Needs repair"], ["out", "Out of service"]];
const TK_KINDS = ["Manufacturer service review", "Condition inspection", "Calibration review", "Maintenance review", "Routine inspection", "Battery check", "Clean and oil", "Blade or bit check"];
const TK_EVERY = [["0", "Just once"], ["30", "Every month"], ["90", "Every 3 months"], ["180", "Every 6 months"], ["365", "Every year"]];
const TK_ROLES = ["Member", "Lead", "Apprentice", "Owner", "Helper"];
const tkPick = (L, v) => (L.find(x => String(x[0]) === String(v)) || [])[1] || "";
const tkCat = k => tkPick(TK_CATS, k) || "Other";

// ------------------------------------------------------------ 3. the record (this phone only)
const TK = { D: null, ok: false, db: false, page: "", arg: "", back: [], pop: null, f: {}, form: "", hist: 0, skip: 0, html: "", pend: {}, url: {}, busy: "",
  send: null, err: "", q: "", loc: "", cat: "all", pg: 1, ans: null, scan: "", scanPic: null, scanSaid: "" };
function tkBlank() { return { v: 1, set: {}, tools: [], locs: [], kits: [], tasks: [], loans: [], wars: [], wish: [], crew: [], log: [] }; }
function tkNorm(raw) {
  const D = { ...tkBlank(), ...tkO(raw) };
  D.set = { svc: true, loan: true, war: true, wish: true, contrast: "", motion: false, hero: "", next: 1, tip: "", ...tkO(D.set) };
  ["tools", "locs", "kits", "tasks", "loans", "wars", "wish", "crew", "log"].forEach(k => { D[k] = tkA(D[k]); D[k].forEach(x => { x.id = tkT(x.id, 40) || uid(); }); });
  D.tools.forEach(t => { t.pics = tkA(t.pics); if (!TK_CATS.some(c => c[0] === t.cat)) t.cat = "other"; if (!TK_COND.some(c => c[0] === t.cond)) t.cond = "good"; t.value = tkNum(t.value); });
  D.kits.forEach(k => { k.tools = Array.isArray(k.tools) ? k.tools.filter(id => typeof id === "string") : []; });
  D.wars.forEach(w => { w.files = tkA(w.files); });
  D.loans.forEach(l => { l.dir = l.dir === "in" ? "in" : "out"; });
  D.set.next = Math.max(1, Number(D.set.next) || 1, ...D.tools.map(t => Number(String(t.code || "").replace(/\D/g, "")) + 1 || 1));
  D.log = D.log.slice(-150);
  return D;
}
const tkD = () => TK.D || (TK.D = tkNorm({}));

// ------------------------------------------------------------ 4. storage: IndexedDB "toolhub.vault" (rec + files). Nothing here goes anywhere else.
let TK_DBP = null;
const tkDb = () => TK_DBP || (TK_DBP = new Promise((ok, no) => {
  if (typeof indexedDB === "undefined") return no(new Error("no IndexedDB"));
  const r = indexedDB.open("toolhub.vault", 1);
  r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains("rec")) db.createObjectStore("rec"); if (!db.objectStoreNames.contains("files")) db.createObjectStore("files"); };
  r.onsuccess = () => { const db = r.result; db.onversionchange = () => { db.close(); TK_DBP = null; }; ok(db); };
  r.onerror = () => { TK_DBP = null; no(r.error); }; r.onblocked = () => { TK_DBP = null; no(new Error("blocked")); };
}));
async function tkIdb(store, mode, fn) { const db = await tkDb(); return new Promise((ok, no) => { const t = db.transaction(store, mode), r = fn(t.objectStore(store)); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error); }); }
async function tkLoad() {
  try { const raw = await tkIdb("rec", "readonly", s => s.get("main")); TK.D = tkNorm(raw || {}); TK.db = true; }
  catch (e) { TK.D = TK.D || tkNorm({}); TK.db = false; }
  TK.ok = true; tkRender(true); if (typeof checkReminders === "function") try { checkReminders(); } catch (e) { /* reminders wait for the next open */ }
}
let TK_SAVING = Promise.resolve();
function tkSave(quiet) {
  const copy = JSON.parse(JSON.stringify(tkD()));
  TK_SAVING = TK_SAVING.then(() => tkIdb("rec", "readwrite", s => s.put(copy, "main"))).then(() => { TK.db = true; }).catch(() => { TK.db = false; if (!quiet) tkSay("Couldn't save on this phone. Is it a private window?"); });
  if (typeof checkReminders === "function") try { checkReminders(); } catch (e) { /* next open */ }
  return TK_SAVING;
}
async function tkFilePut(file, name) { const id = "f" + uid() + uid(); await tkIdb("files", "readwrite", s => s.put({ blob: file, type: file.type || "", name: tkT(name || file.name || "file", 120), size: file.size || 0, at: Date.now() }, id)); return id; }
async function tkFileGet(id) { if (!id) return null; try { const r = await tkIdb("files", "readonly", s => s.get(id)); return r && r.blob ? r : null; } catch (e) { return null; } }
function tkFileDel(...ids) { ids.filter(Boolean).forEach(id => { if (TK.url[id]) { try { URL.revokeObjectURL(TK.url[id]); } catch (e) { /* gone */ } delete TK.url[id]; } tkIdb("files", "readwrite", s => s.delete(id)).catch(() => {}); }); }
async function tkFileUrl(id) { if (!id) return ""; if (TK.url[id]) return TK.url[id]; const r = await tkFileGet(id); if (!r) return ""; return (TK.url[id] = URL.createObjectURL(r.blob)); }
function tkWipe() {                                                              // Erase everything (app.js eraseVault): both stores
  Object.keys(TK.url).forEach(k => { try { URL.revokeObjectURL(TK.url[k]); } catch (e) { /* gone */ } }); TK.url = {}; TK.D = tkNorm({}); TK.send = null; TK.ans = null; TK.page = ""; TK.back = []; TK.pop = null;
  return tkIdb("rec", "readwrite", s => s.clear()).then(() => tkIdb("files", "readwrite", s => s.clear())).catch(() => {});
}
// Small pictures for lists, made on this phone. The full photo stays in the files store.
function tkThumb(file, w = 360) { return new Promise((ok, no) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { try { const s = Math.min(1, w / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.naturalWidth * s)); c.height = Math.max(1, Math.round(im.naturalHeight * s)); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL("image/jpeg", .78)); } catch (e) { no(e); } finally { URL.revokeObjectURL(u); } }; im.onerror = () => { URL.revokeObjectURL(u); no(new Error("img")); }; im.src = u; }); }

// ------------------------------------------------------------ 5. what is true right now, always from the person's own entries
const tkTool = id => tkD().tools.find(t => t.id === id) || null;
const tkOpenLoan = id => tkD().loans.find(l => l.dir === "out" && l.tool === id && !l.back) || null;
function tkAvail(t) {                                                              // [key, words, badge kind]: from recorded condition and loans only
  if (!t) return ["gone", "Not in your tools", "alert"];
  if (tkOpenLoan(t.id)) return ["loan", "On loan", "warn"];
  if (t.cond === "out") return ["out", "Out of service", "alert"];
  if (t.cond === "repair") return ["repair", "Needs repair", "alert"];
  return ["in", "In stock", "ok"];
}
const tkReady = t => tkAvail(t)[0] === "in";
function tkStats() {
  const D = tkD(), t = today(), soon = addDays(t, 30);
  const due = D.tasks.filter(x => !x.done && tkIsD(x.due) && x.due <= soon), over = due.filter(x => x.due < t);
  return { tools: D.tools.length, value: Math.round(D.tools.reduce((n, x) => n + tkNum(x.value), 0) * 100) / 100, loan: D.loans.filter(l => l.dir === "out" && !l.back).length,
    borrowed: D.loans.filter(l => l.dir === "in" && !l.back).length, due: due.length, over: over.length, done: D.tasks.filter(x => x.done).length,
    tracked: new Set(D.tasks.map(x => x.tool).filter(Boolean)).size };
}
function tkCatCounts() { const D = tkD(), out = {}; TK_CATS.forEach(([k]) => { out[k] = { n: 0, v: 0 }; }); D.tools.forEach(t => { out[t.cat].n++; out[t.cat].v += tkNum(t.value); }); return out; }
function tkLocList() {                                                             // every storage location: the ones added + any typed on a tool
  const D = tkD(), M = new Map();
  D.locs.forEach(l => M.set(tkKey(l.n), { id: l.id, n: l.n, tools: [] }));
  D.tools.forEach(t => { const k = tkKey(t.loc); if (!k) return; if (!M.has(k)) M.set(k, { id: "", n: t.loc, tools: [] }); M.get(k).tools.push(t); });
  return [...M.values()].sort((a, b) => a.n.localeCompare(b.n));
}
function tkKitState(k) {
  const D = tkD(), tools = k.tools.map(id => D.tools.find(t => t.id === id)).filter(Boolean), ok = tools.filter(tkReady).length;
  return { tools, ok, bad: tools.length - ok, p: tools.length ? Math.round(ok / tools.length * 100) : 0 };
}
function tkTasksOpen() { return tkD().tasks.filter(x => !x.done).sort((a, b) => (a.due || "9") < (b.due || "9") ? -1 : 1); }
function tkDueWords(d) {
  const n = tkDaysTo(d); if (n === null) return ["No date", ""];
  if (n < 0) return [`Overdue ${tkPlural(-n, "day")}`, "alert"]; if (n === 0) return ["Due today", "alert"]; if (n === 1) return ["Tomorrow", "warn"]; return [`${n} days`, n <= 7 ? "warn" : ""];
}
function tkWishState(w) { const t = tkNum(w.target), s = tkNum(w.seen); if (!s) return ["No price typed yet", ""]; if (!t) return ["No target set", ""]; return s <= t ? ["At or below target", "ok"] : ["Above target", "warn"]; }
function tkAlerts() {                                                              // the bell: what needs a look, from the person's own dates and prices
  const D = tkD(), S2 = D.set, out = [], t = today();
  if (S2.svc) tkTasksOpen().filter(x => tkIsD(x.due) && x.due <= addDays(t, 30)).forEach(x => { const tl = tkTool(x.tool); out.push({ k: "svc", t: tl ? tl.n : "A tool", sub: `${x.kind} · ${tkDay(x.due)}`, badge: tkDueWords(x.due), go: "maint", d: x.due, id: x.id }); });
  if (S2.loan) D.loans.filter(l => !l.back && tkIsD(l.due) && l.due <= addDays(t, 7)).forEach(l => { const tl = tkTool(l.tool); out.push({ k: "loan", t: l.dir === "in" ? `${tkT(l.what) || "A borrowed tool"} (borrowed)` : tl ? tl.n : "A tool", sub: `${l.dir === "in" ? "From" : "With"} ${l.who} · due ${tkDay(l.due)}`, badge: [l.due < t ? "Overdue" : "Due back soon", l.due < t ? "alert" : "warn"], go: "loans", d: l.due, id: l.id }); });
  if (S2.war) D.wars.filter(w => tkIsD(w.exp) && w.exp <= addDays(t, 60)).forEach(w => out.push({ k: "war", t: w.n || "A warranty", sub: `${w.exp < t ? "Expired" : "Expires"} ${tkDay(w.exp)}`, badge: [w.exp < t ? "Expired" : "Expiring", w.exp < t ? "alert" : "warn"], go: `war:${w.id}`, d: w.exp, id: w.id }));
  if (S2.wish) D.wish.filter(w => !w.got && tkWishState(w)[1] === "ok").forEach(w => out.push({ k: "wish", t: w.n, sub: `You saw it at ${tkMoney(w.seen)} (your target ${tkMoney(w.target)})`, badge: ["At target", "ok"], go: "wish", d: t, id: w.id }));
  return out.sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : 0);
}
// Dates for the shared calendar (basics.js) and the phone's reminders (app.js reminderList)
function tkDates() {
  const D = tkD(), out = []; if (!TK.ok) return out;
  tkTasksOpen().filter(x => tkIsD(x.due)).forEach(x => { const t = tkTool(x.tool); out.push({ d: x.due, t: `${x.kind}: ${t ? t.n : "a tool"}`, k: "svc" }); });
  D.loans.filter(l => !l.back && tkIsD(l.due)).forEach(l => { const t = tkTool(l.tool); out.push({ d: l.due, t: l.dir === "in" ? `Give back ${tkT(l.what) || "a borrowed tool"} to ${l.who}` : `${t ? t.n : "A tool"} due back from ${l.who}`, k: "loan" }); });
  D.wars.filter(w => tkIsD(w.exp)).forEach(w => out.push({ d: w.exp, t: `Warranty ends: ${w.n}`, k: "war" }));
  return out.sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : 0);
}
function tkReminders() {
  const D = tkD(), S2 = D.set, out = []; if (!TK.ok) return out;
  const add = (key, day, title, body) => { if (!tkIsD(day)) return; const at = atMs(day, "09:00"); out.push({ key, start: at, at, title, body }); };
  if (S2.svc) tkTasksOpen().filter(x => tkIsD(x.due)).forEach(x => { const t = tkTool(x.tool), n = t ? t.n : "A tool"; add(`tks:${x.id}:1`, addDays(x.due, -1), "🔧 Tool service tomorrow", `${n}: ${x.kind}`); add(`tks:${x.id}`, x.due, "🔧 Tool service due today", `${n}: ${x.kind}`); });
  if (S2.loan) D.loans.filter(l => !l.back && tkIsD(l.due)).forEach(l => { const t = tkTool(l.tool); add(`tkl:${l.id}`, l.due, l.dir === "in" ? "🧰 A borrowed tool goes back today" : "🧰 A loaned tool is due back today", l.dir === "in" ? `${tkT(l.what)} to ${l.who}` : `${t ? t.n : "A tool"} from ${l.who}`); });
  if (S2.war) D.wars.filter(w => tkIsD(w.exp)).forEach(w => { add(`tkw:${w.id}:30`, addDays(w.exp, -30), "🛡️ A tool warranty ends in 30 days", w.n); add(`tkw:${w.id}`, w.exp, "🛡️ A tool warranty ends today", w.n); });
  return out;
}
// Ask (app.js aiPlanner and the tool / kit pages): ONLY the one tool or kit the person tapped to send. Nothing else, never a photo or a file.
function tkContext() {
  return { app: "Tool Hub", oneItemTheyChoseToSend: TK.send ? TK.send.text : "(none chosen)",
    privacy: "Only the one tool or kit the person tapped to send is here. Their other tools, places, people, prices, photos and papers are not included." };
}
function tkItemText(kind, id) {                                                    // what goes, word for word (shown before it is sent)
  const D = tkD();
  if (kind === "tool") { const t = tkTool(id); if (!t) return null;
    return { label: `Tool: ${t.n}`, text: `A tool: "${t.n}", ${tkCat(t.cat)}${t.mfr ? `, made by ${t.mfr}` : ""}${t.model ? `, model ${t.model}` : ""}. Condition: ${tkPick(TK_COND, t.cond)}. ${tkAvail(t)[1]}.${tkIsD(t.bought) ? ` Bought ${tkDay(t.bought)}.` : ""}` }; }
  if (kind === "kit") { const k = D.kits.find(x => x.id === id); if (!k) return null; const s = tkKitState(k);
    return { label: `Kit: ${k.n}`, text: `A project kit: "${k.n}"${k.where ? ` for ${k.where}` : ""}, ${tkPlural(s.tools.length, "tool")}: ${s.tools.map(t => `${t.n} (${tkAvail(t)[1].toLowerCase()})`).join(", ") || "none yet"}.` }; }
  return null;
}

// ------------------------------------------------------------ 6. the forms: one editor for every kind of record
// field: [key, label, kind, options]. kinds: t text, a big text, d date, m money, s choose one, ms tick several (tools), loc a storage location, tool pick a tool
const TK_FORMS = {
  tool: { list: "tools", title: "Tool", fields: [["n", "Tool name", "t", { max: 80, req: 1, ph: "For example, Cordless drill" }], ["cat", "Category", "s", { o: TK_CATS }],
    ["mfr", "Manufacturer", "t", { max: 60, ph: "The maker's name on the label" }], ["model", "Model number", "t", { max: 60, ph: "Exactly as the label says" }],
    ["serial", "Serial or asset label", "t", { max: 60 }], ["loc", "Storage location", "loc", { ph: "For example, Garage / Shelf B / Level 2" }],
    ["cond", "Condition", "s", { o: TK_COND }], ["value", "Entered value ($)", "m", { help: "What you paid or think it's worth. Your own number, never a market price." }],
    ["bought", "Bought on (you can skip this)", "d"], ["note", "Notes", "a", { max: 2000 }]], after: "tools", del: "Delete this tool" },
  loc: { list: "locs", title: "Storage location", fields: [["n", "Location", "t", { max: 100, req: 1, ph: "For example, Garage / Cabinet A / Drawer 2", help: "Use / between the room, the cabinet and the drawer." }]], after: "locator", del: "Delete this location (the tools stay)" },
  kit: { list: "kits", title: "Project kit", fields: [["n", "Kit name", "t", { max: 80, req: 1, ph: "For example, Deck build kit" }], ["where", "Project or location", "t", { max: 80, ph: "For example, Weekend project" }],
    ["tools", "Tools in this kit", "ms"], ["note", "Planning notes", "a", { max: 2000 }]], after: "kits", del: "Delete this kit (the tools stay)" },
  task: { list: "tasks", title: "Maintenance task", fields: [["tool", "Tool", "tool", { req: 1 }], ["kind", "What needs doing", "t", { max: 80, req: 1, list: TK_KINDS }], ["due", "Due on", "d", { req: 1 }],
    ["every", "Repeat", "s", { o: TK_EVERY }], ["note", "Notes (the maker's manual has the steps)", "a", { max: 1500 }]], after: "maint", del: "Delete this task" },
  loan: { list: "loans", title: "Loan", fields: [["dir", "Which way", "s", { o: [["out", "I'm loaning one of my tools"], ["in", "I borrowed a tool from someone"]] }],
    ["tool", "Available tool", "tool", { avail: 1, show: f => f.dir !== "in" }], ["what", "What you borrowed", "t", { max: 80, show: f => f.dir === "in", ph: "For example, Tile saw" }],
    ["who", "Borrower name", "t", { max: 60, req: 1, crew: 1, show: f => f.dir !== "in" }], ["who", "Who you borrowed it from", "t", { max: 60, req: 1, alt: 1, show: f => f.dir === "in" }],
    ["tel", "Their phone (for a reminder text you send)", "t", { type: "tel", max: 30 }], ["mail", "Their email (you can skip this)", "t", { type: "email", max: 120 }],
    ["out", "Handed over on", "d"], ["due", "Return due date", "d"], ["note", "Notes", "a", { max: 1000 }]], after: "loans", del: "Delete this loan record" },
  war: { list: "wars", title: "Warranty", fields: [["tool", "Tool (you can skip this)", "tool", { any: 1 }], ["n", "Name", "t", { max: 80, req: 1, ph: "For example, Cordless drill warranty" }],
    ["bought", "Bought on", "d"], ["exp", "Warranty ends on", "d"], ["where", "Where the original receipt is kept", "t", { max: 120, ph: "For example, Receipts folder in the office" }],
    ["note", "Notes", "a", { max: 1500, ph: "Your own notes. The maker's papers decide what's covered." }]], after: "wars", del: "Delete this warranty" },
  wish: { list: "wish", title: "Wish list item", fields: [["n", "Tool", "t", { max: 80, req: 1, ph: "For example, Compact inspection camera" }], ["target", "Target price", "m"],
    ["seen", "Price you saw", "m", { help: "Typed by you. Tool Hub never looks up prices." }], ["src", "Where you saw it", "t", { max: 80, ph: "For example, the hardware store on Main" }], ["seenAt", "When you saw it", "d"],
    ["note", "Notes", "a", { max: 1000 }]], after: "wish", del: "Delete this item" },
  crew: { list: "crew", title: "Member reference", fields: [["n", "Name", "t", { max: 60, req: 1 }], ["role", "Role", "t", { max: 40, list: TK_ROLES }], ["area", "Usual area", "t", { max: 60, ph: "For example, Work truck" }],
    ["tel", "Phone (you can skip this)", "t", { type: "tel", max: 30 }]], after: "biz", del: "Take off the list" },
};
const tkFieldsOf = (type, f) => (TK_FORMS[type] || { fields: [] }).fields.filter(x => !x[3] || !x[3].show || x[3].show(f));
function tkRecord(type, id) { const F = TK_FORMS[type]; return F ? tkD()[F.list].find(x => x.id === id) || null : null; }
function tkFormFill(type, id, preset) {
  const r = tkRecord(type, id), F = TK_FORMS[type], f = {};
  F.fields.forEach(([k, , kind]) => { if (f[k] !== undefined) return; const v = r ? r[k] : undefined; f[k] = kind === "ms" ? (Array.isArray(v) ? v.slice() : []) : kind === "m" ? (v ? String(v) : "") : v == null ? "" : String(v); });
  if (!r) {                                                                       // a new one: sensible starting values
    if (type === "tool") { f.cat = "power"; f.cond = "good"; f.loc = TK.loc || ""; }
    if (type === "task") { f.kind = TK_KINDS[1]; f.due = addDays(today(), 7); f.every = "0"; }
    if (type === "loan") { f.dir = "out"; f.out = today(); f.due = addDays(today(), 7); const av = tkD().tools.filter(tkReady); f.tool = av.length ? av[0].id : ""; }
    if (type === "wish") f.seenAt = today();
    String(preset || "").split(",").filter(Boolean).forEach(p => { const [k, v] = p.split("="); if (k) f[k] = decodeURIComponent(v || ""); });
    if (type === "kit" && f.first) { f.tools = [f.first]; delete f.first; }
  }
  return f;
}
// Save one form. Returns "" or what is wrong (shown above the Save button).
async function tkFormSave(type, id) {
  const F = TK_FORMS[type], f = TK.f, D = tkD(); if (!F) return "This form isn't here any more.";
  const shown = tkFieldsOf(type, f);
  for (const [k, label, kind, o = {}] of shown) {
    if (o.req && !(kind === "ms" ? (f[k] || []).length : tkT(f[k]))) return kind === "tool" ? (o.avail && !tkD().tools.some(tkReady) ? "Every tool is on loan or out of service right now." : "Pick a tool first. Add one in My Tools if it isn't there.") : `Please fill in: ${label}.`;
    if (kind === "d" && f[k] && !tkIsD(f[k])) return `${label}: pick a date.`;
    if (kind === "m" && tkT(f[k]) && !tkNum(f[k]) && Number(String(f[k]).replace(/[$,\s]/g, "")) !== 0) return `${label}: type a number, like 125.`;
  }
  if (type === "loan" && f.dir !== "in") { const t = tkTool(f.tool), cur = tkOpenLoan(f.tool); if (!t) return "Pick a tool first. Add one in My Tools if it isn't there."; if (cur && cur.id !== id) return `${t.n} is already on loan to ${cur.who}. Mark it returned first.`; if (!id && !tkReady(t)) return `${t.n} is marked ${tkAvail(t)[1].toLowerCase()}. Update its condition first.`; }
  if (type === "loan" && tkIsD(f.due) && tkIsD(f.out) && f.due < f.out) return "The return date is before the day it was handed over.";
  if (type === "war" && tkIsD(f.exp) && tkIsD(f.bought) && f.exp < f.bought) return "The warranty end date is before the day it was bought.";
  if (type === "loc") { const k = tkKey(f.n), dup = D.locs.find(l => tkKey(l.n) === k && l.id !== id); if (dup) return "That location is already on your list."; }
  let r = tkRecord(type, id), isNew = false, old = r ? { ...r } : null;
  if (!r) { r = { id: uid(), at: Date.now() }; isNew = true; }
  for (const [k, , kind, o = {}] of F.fields) {
    if (!shown.some(x => x[0] === k)) { if (!shown.some(x => x[0] === k) && r[k] !== undefined && kind !== "ms") delete r[k]; continue; }
    const v = f[k];
    if (kind === "ms") r[k] = Array.isArray(v) ? v.filter(x => tkTool(x)) : []; else if (kind === "m") r[k] = tkNum(v);
    else if (kind === "a") r[k] = tkLong(v, o.max || 2000); else if (kind === "s" || kind === "tool") r[k] = String(v || ""); else r[k] = tkT(v, o.max || 120);
  }
  if (type === "tool") {
    if (isNew) { r.code = "T" + String(D.set.next).padStart(3, "0"); D.set.next++; r.added = today(); r.pics = []; }
    if (TK.pend.pic) { try { const fid = await tkFilePut(TK.pend.pic, TK.pend.pic.name); r.pics = (r.pics || []).concat({ f: fid, th: await tkThumb(TK.pend.pic).catch(() => ""), d: today(), n: tkT(TK.pend.pic.name, 80) }); } catch (e) { return "This phone has no room for that photo, or this is a private window."; } }
    if (r.loc && !D.locs.some(l => tkKey(l.n) === tkKey(r.loc))) D.locs.push({ id: uid(), n: r.loc, at: Date.now() });
  }
  if (type === "loc" && old && old.n !== r.n) D.tools.forEach(t => { if (tkKey(t.loc) === tkKey(old.n)) t.loc = r.n; });
  if (type === "loan" && r.dir === "in") delete r.tool;
  if (type === "task") r.every = String(Number(r.every) || 0);
  if (isNew) D[F.list].push(r);
  const tn = r.tool && tkTool(r.tool) ? tkTool(r.tool).n : "";
  tkLog(type === "tool" ? (isNew ? `${r.n} recorded` : `${r.n} updated`) : type === "loan" ? (isNew ? (r.dir === "in" ? `Borrowed ${r.what} from ${r.who}` : `${tn} loaned to ${r.who}`) : "Loan record updated")
    : type === "kit" ? (isNew ? `Kit created: ${r.n}` : `Kit updated: ${r.n}`) : type === "task" ? (isNew ? `Service planned: ${tn}` : `Service task updated: ${tn}`) : type === "war" ? (isNew ? `Warranty added: ${r.n}` : `Warranty updated: ${r.n}`)
    : type === "loc" ? (isNew ? `Location added: ${r.n}` : `Location renamed: ${r.n}`) : type === "wish" ? (isNew ? `Wish list: ${r.n}` : `Wish list updated: ${r.n}`) : `Member reference: ${r.n}`);
  TK.pend = {}; TK.lastSaved = r.id;
  await tkSave(); return "";
}
function tkLog(t) { const D = tkD(); D.log = D.log.concat({ at: Date.now(), d: today(), t: tkT(t, 160) }).slice(-150); }
function tkDelete(type, id) {
  const F = TK_FORMS[type], D = tkD(); if (!F) return; const r = D[F.list].find(x => x.id === id); if (!r) return;
  D[F.list] = D[F.list].filter(x => x !== r);
  if (type === "tool") { (r.pics || []).forEach(p => tkFileDel(p.f)); D.kits.forEach(k => { k.tools = k.tools.filter(x => x !== id); }); D.tasks = D.tasks.filter(x => x.tool !== id); D.loans = D.loans.filter(l => l.tool !== id); D.wars.forEach(w => { if (w.tool === id) w.tool = ""; }); tkLog(`${r.n} deleted`); }
  if (type === "war") (r.files || []).forEach(x => tkFileDel(x.f));
  if (type === "loc") tkLog(`Location deleted: ${r.n}`);
  if (D.set.hero && type === "tool" && (r.pics || []).some(p => p.f === D.set.hero)) D.set.hero = "";
  tkSave();
}

// ------------------------------------------------------------ 7. moving around: one step of the phone's Back for every page and popup
const tkBox = () => document.getElementById("tkApp");
const tkDepth = () => (TK.page === "home" || !TK.page ? 0 : Math.max(1, TK.back.length)) + (TK.pop ? 1 : 0);
function tkHist() { const want = tkDepth(), n = TK.hist; if (want === n) return; TK.hist = want; try { if (want > n) for (let i = n + 1; i <= want; i++) history.pushState({ tk: i }, ""); else { TK.skip = 1; history.go(want - n); } } catch (e) { TK.skip = 0; /* the buttons still work */ } }
function tkGo(page, arg = "", swap) {
  if (typeof TK_P === "undefined" || !TK_P[page]) page = "home"; if (TK.pop) TK.pop = null;
  const here = [TK.page, TK.arg], i = TK.back.findIndex(b => b[0] === page && b[1] === String(arg));
  if (page === "home") TK.back = []; else if (i >= 0 && !arg) TK.back.length = i; else if (!swap && TK.page && (here[0] !== page || here[1] !== String(arg))) TK.back.push(here); if (TK.back.length > 20) TK.back.shift();
  if (TK.form !== `${page}:${arg || ""}`) { TK.form = ""; if (page !== "edit") TK.pend = {}; }
  if (page !== TK.page && page !== "tool") TK.ans = null;
  TK.page = page; TK.arg = String(arg || ""); TK.err = "";
  tkRender(true); tkHist(); scrollTo(0, 0); const h = tkBox() && tkBox().querySelector("h1"); if (h) { h.tabIndex = -1; try { h.focus({ preventScroll: true }); } catch (e) { /* old phone */ } }
}
function tkBack() { const b = TK.back.pop(); if (b) { const keep = TK.back.slice(); tkGo(b[0], b[1], true); TK.back = b[0] === "home" ? [] : keep; } else tkGo("home"); }
function tkPop(k, o = {}) { if (k === null) TK.pop = null; else TK.pop = { k, ...o }; TK.err = ""; tkRender(true); tkHist(); const h = tkBox() && tkBox().querySelector(".tk-sheet h2"); if (k && h) { h.tabIndex = -1; try { h.focus({ preventScroll: true }); } catch (e) { /* old phone */ } } }
if (typeof window !== "undefined" && typeof MODE !== "undefined" && MODE === "tool") {
  window.addEventListener("popstate", e => {
    const n = Number(e.state && e.state.tk) || 0; if (n === TK.hist) { TK.skip = 0; return; }        // our own step, or another layer's (Settings, Your AI)
    const ours = TK.skip || n > TK.hist; TK.skip = 0; TK.hist = n; if (ours) return tkHist(); if (TK.pop) tkPop(null); else tkBack(); });
  document.addEventListener("keydown", e => { if (e.key !== "Escape" || !TK.ok || document.querySelector("#sheet:not(.hidden), dialog[open]")) return; if (TK.pop || (TK.page && TK.page !== "home")) { e.preventDefault(); history.back(); } });   // Escape = the phone's Back
  window.addEventListener("resize", () => { if (TK.ok) { TK.html = ""; tkRender(); } });
}
const tkEdit = (type, id = "new", preset = "") => { const arg = `${type}:${id}${preset ? ":" + preset : ""}`; TK.f = tkFormFill(type, id === "new" ? "" : id, preset); TK.pend = {}; TK.form = `edit:${arg}`; tkGo("edit", arg); };

// ------------------------------------------------------------ 8. drawing (the pages are in toolpages.js)
const tkWide = () => innerWidth >= 900;
function tkLook() {
  const r = document.documentElement, s = tkD().set; if (s.contrast === "high") r.dataset.tkhi = ""; else delete r.dataset.tkhi; if (s.motion) r.dataset.tkcalm = ""; else delete r.dataset.tkcalm;
  document.body.classList.add("tkapp"); const m = document.getElementById("themeColor"); if (m) m.content = "#222329";
}
function tkRender(force) {
  if (typeof TK_P === "undefined") return; let box = tkBox();
  if (!box) { box = document.createElement("div"); box.id = "tkApp"; (document.getElementById("cards") || document.body.lastElementChild).after(box); box.addEventListener("click", tkTap); box.addEventListener("input", tkType); box.addEventListener("change", tkType); box.addEventListener("keydown", tkKeyDown); tkLoad(); }
  tkLook();
  if (!TK.ok) { if (!box.innerHTML) box.innerHTML = `<main class="tk-main"><p class="tk-wait">Opening your tools…</p></main>`; return; }
  if (!TK.page) { try { TK.hist = Number(history.state && history.state.tk) || 0; } catch (e) { TK.hist = 0; } TK.page = "home"; }
  const a = document.activeElement; if (!force && a && box.contains(a) && a.matches("input, textarea, select")) return;          // never empty a half-typed box
  const p = TK.page;
  if (p === "edit" && TK.form !== `edit:${TK.arg}`) { const [t, id, pre] = TK.arg.split(":"); if (TK_FORMS[t]) { TK.f = tkFormFill(t, id === "new" ? "" : id, pre); TK.form = `edit:${TK.arg}`; } }
  let body; try { body = (TK_P[p] || TK_P.home)(TK.arg); } catch (e) { console.warn("Tool Hub page", p, e); body = TK_P.home(""); }
  const html = tkFrame(p, body) + (TK.pop ? `<section class="tk-pop"><div class="tk-sheet" role="dialog" aria-modal="true" aria-label="${esc(tkPopName(TK.pop.k))}">${tkPopHtml(TK.pop)}</div></section>` : "");
  tkHist(); if (html === TK.html) return; const k = a && box.contains(a) ? a.dataset.tkgo || a.dataset.tkact || a.id : "", y = scrollY; TK.html = html; box.innerHTML = html;
  box.querySelectorAll("[data-tkf]").forEach(e => { const v = TK.f[e.dataset.tkf]; if (e.type === "checkbox") { if (e.dataset.tkv) e.checked = Array.isArray(v) && v.includes(e.dataset.tkv); else e.checked = !!v; } else if (v !== undefined && e.value !== v && e.type !== "file") e.value = v; });
  const q = box.querySelector("#tk_q"); if (q && TK.q && !q.value) q.value = TK.q;
  if (k) { const e = [...box.querySelectorAll("button, [id]")].find(x => x.dataset.tkgo === k || x.dataset.tkact === k || x.id === k); if (e) try { e.focus({ preventScroll: true }); } catch (x) { /* gone */ } }
  scrollTo(0, y); tkPaint(box); document.body.classList.toggle("tk-lockscroll", !!TK.pop);
  if (window.appSend && box.querySelector("[data-appsend]")) try { appSend.scan(box); } catch (e) { /* the list comes next time */ }
  if (window.voiceFill && voiceFill.scan) try { voiceFill.scan(); } catch (e) { /* mics come with the next draw */ }
}
// Photos and papers come from the files store after the page is drawn
function tkPaint(box) {
  box.querySelectorAll("[data-tksrc]").forEach(async el => { const id = el.dataset.tksrc; el.removeAttribute("data-tksrc"); const u = await tkFileUrl(id); if (!u) { el.classList.add("tk-gone"); return; } if (el.tagName === "A") el.href = u; else if (el.tagName === "DIV") el.style.backgroundImage = `url("${u}")`; else el.src = u; });
}
function tkType(e) {
  const t = e.target, k = t.dataset && t.dataset.tkf; if (!k) return;
  if (t.type === "file") { const file = t.files && t.files[0]; if (!file) return; t.value = ""; const f = TK_FILE[k]; if (f) return f(file, t); TK.pend[k] = file; tkRender(true); return; }
  if (t.type === "checkbox") { if (t.dataset.tkv) { const L = Array.isArray(TK.f[k]) ? TK.f[k] : (TK.f[k] = []); if (t.checked && !L.includes(t.dataset.tkv)) L.push(t.dataset.tkv); if (!t.checked) TK.f[k] = L.filter(x => x !== t.dataset.tkv); } else TK.f[k] = t.checked; }
  else TK.f[k] = t.value;
  if (k === "q") TK.q = t.value;
  if (t.tagName === "SELECT" && (TK.page === "edit" || t.dataset.tkredraw)) { if (k === "dir") TK.err = ""; tkRender(true); }
  if (e.type === "input" && t.hasAttribute("data-tkhint")) tkHints(t);          // only while typing: a redraw on the blur a tap causes would lose the tap
}
function tkKeyDown(e) { const t = e.target; if (e.key !== "Enter" || !t.dataset || !t.dataset.tkenter || t.tagName === "TEXTAREA") return; e.preventDefault(); const [k, ...r] = t.dataset.tkenter.split(":"), f = TK_ACT[k]; if (f) f(r.join(":")); }
// Hints as you type (the top search): pages and the person's own records. Never a price.
const TK_IDX = [["Overview", "home", "home start dashboard"], ["My Tools", "tools", "inventory register list"], ["Add tool", "edit:tool:new", "new record"], ["Scan label", "scan", "barcode model label photo"],
  ["Tool Locator", "locator", "find where storage location drawer shelf"], ["Project Kits", "kits", "job checklist kit"], ["Create kit", "edit:kit:new", "new kit"], ["Maintenance", "maint", "service calibration inspection"],
  ["Borrowed & Loaned", "loans", "lend borrow loan who has"], ["Loan a tool", "edit:loan:new", "check out lend"], ["Warranties", "wars", "receipt manual warranty vault"], ["Wish List", "wish", "price watch want buy"],
  ["Reports", "reports", "csv export value counts"], ["Business Mode", "biz", "crew team members job"], ["Alerts", "alerts", "reminders due"], ["Settings", "settings", "text size privacy copy erase"], ["Help", "help", "questions"]];
function tkIndex() {
  const D = tkD(), r = (L, kind, go, sub) => L.map(x => [x.n || x.what || "", go(x), sub ? sub(x) : "", kind]);
  return TK_IDX.map(x => [x[0], x[1], x[2], "Page"]).concat(r(D.tools, "Tool", x => `tool:${x.id}`, x => [x.code, x.model, x.serial, x.mfr, x.loc].filter(Boolean).join(" · ")),
    tkLocList().map(l => [l.n, `locator:${encodeURIComponent(l.n)}`, tkPlural(l.tools.length, "tool"), "Location"]), r(D.kits, "Kit", x => `kit:${x.id}`, x => x.where),
    D.loans.filter(l => !l.back).map(l => [l.who, "loans", l.dir === "in" ? `lent you ${l.what}` : `has ${(tkTool(l.tool) || {}).n || "a tool"}`, "Loan"]), r(D.wars, "Warranty", x => `war:${x.id}`, x => x.exp ? `ends ${tkDay(x.exp)}` : ""),
    r(D.wish, "Wish list", () => "wish"), r(D.crew, "Member", () => "biz", x => x.role));
}
function tkHints(inp) {
  const s = inp.closest(".tk-search"), ul = s && s.querySelector(".tk-hints"); if (!ul) return; const q = inp.value.trim().toLowerCase(); if (q.length < 2) { ul.innerHTML = ""; ul.hidden = true; return; }
  const L = tkIndex().filter(x => (x[0] + " " + x[2]).toLowerCase().includes(q)).slice(0, 8); ul.hidden = false;
  ul.innerHTML = (L.length ? L.map(([t, go, sub, kind]) => { const i = t.toLowerCase().indexOf(q), h = i < 0 ? esc(t) : `${esc(t.slice(0, i))}<mark>${esc(t.slice(i, i + q.length))}</mark>${esc(t.slice(i + q.length))}`; return `<li><button type="button" data-tkgo="${esc(go)}"><span class="t">${h}${sub ? `<small>${esc(sub)}</small>` : ""}</span><em>${esc(kind)}</em></button></li>`; }).join("")
    : `<li class="none">Nothing called that yet.</li>`) + `<li><button type="button" data-tkact="find" class="tk-all"><span class="t">See every match for “${esc(inp.value.trim())}”</span></button></li>`;
}
function tkSearch(q) {                                                              // Search results (screen 19)
  const D = tkD(), w = tkT(q, 80).toLowerCase(); if (!w) return { tools: [], kits: [], locs: [], loans: [], wars: [], wish: [], crew: [] };
  const has = (...v) => v.filter(Boolean).join(" ").toLowerCase().includes(w);
  return { tools: D.tools.filter(t => has(t.n, t.code, t.mfr, t.model, t.serial, t.loc, tkCat(t.cat), t.note)), kits: D.kits.filter(k => has(k.n, k.where, k.note)), locs: tkLocList().filter(l => has(l.n)),
    loans: D.loans.filter(l => has(l.who, l.what, (tkTool(l.tool) || {}).n)), wars: D.wars.filter(x => has(x.n, x.where, (tkTool(x.tool) || {}).n)), wish: D.wish.filter(x => has(x.n, x.src)), crew: D.crew.filter(x => has(x.n, x.role, x.area)) };
}

// ------------------------------------------------------------ 9. the things a person can do
function tkShareText(title, text, url) {
  try { if (navigator.share) return navigator.share(url ? { title, text, url } : { title, text }).catch(() => {}); } catch (e) { /* no share menu */ }
  try { navigator.clipboard.writeText(url ? `${text} ${url}` : text); tkSay("Copied. Paste it in a message."); } catch (e) { tkSay("This phone can't share from here."); }
}
function tkOpenLink(href) { const a = document.createElement("a"); a.href = href; a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove(); }
// A loan reminder: a text or an email that opens on THIS phone, written for the person to read and send themselves. Tool Hub sends nothing.
function tkRemindText(l) { const t = tkTool(l.tool), me = (typeof S !== "undefined" && S.name) || ""; return `Hi ${l.who.split(" ")[0]}, just a friendly reminder about my ${t ? t.n.toLowerCase() : "tool"}${tkIsD(l.due) ? `, due back ${tkDay(l.due)}` : ""}. Thanks!${me ? " " + me : ""}`; }
function tkRemind(id, how) {
  const l = tkD().loans.find(x => x.id === id); if (!l) return; const body = tkRemindText(l);
  if (how === "text" && l.tel) return tkOpenLink(`sms:${l.tel.replace(/[^\d+]/g, "")}?&body=${encodeURIComponent(body)}`);
  if (how === "mail" && l.mail) return tkOpenLink(`mailto:${encodeURIComponent(l.mail)}?subject=${encodeURIComponent("A friendly reminder")}&body=${encodeURIComponent(body)}`);
  tkShareText("A friendly reminder", body);
}
function tkCsv() {                                                                  // Reports -> Export CSV: the person's own register, on this phone
  const D = tkD(), q = v => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
  const rows = [["Tool ID", "Tool", "Category", "Manufacturer", "Model", "Serial or asset label", "Storage location", "Condition", "Availability", "Entered value", "Bought on", "Added on", "Notes"]]
    .concat(D.tools.map(t => [t.code, t.n, tkCat(t.cat), t.mfr, t.model, t.serial, t.loc, tkPick(TK_COND, t.cond), tkAvail(t)[1], tkNum(t.value) ? tkNum(t.value).toFixed(2) : "", t.bought, t.added, t.note]));
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map(r => r.map(q).join(",")).join("\r\n")], { type: "text/csv" })); a.download = `tool-hub-inventory-${today()}.csv`;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); tkSay(`Saved ${tkPlural(D.tools.length, "tool")} as a spreadsheet file (CSV).`);
}
async function tkExport() {                                                         // Save a copy: one file with every record, and the photos and papers when they fit
  const D = JSON.parse(JSON.stringify(tkD())), files = {}, skipped = []; let size = 0;
  const ids = []; D.tools.forEach(t => (t.pics || []).forEach(p => ids.push(p.f))); D.wars.forEach(w => (w.files || []).forEach(x => ids.push(x.f)));
  for (const id of [...new Set(ids.filter(Boolean))]) { const r = await tkFileGet(id); if (!r) continue; if (size + r.size > 60e6) { skipped.push(r.name); continue; } size += r.size;
    files[id] = { name: r.name, type: r.type, data: await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = () => ok(""); fr.readAsDataURL(r.blob); }) }; }
  const body = JSON.stringify({ app: "toolhub", kind: "tool-copy", v: typeof VERSION !== "undefined" ? VERSION : "", savedAt: new Date().toISOString(), tools: D, files }), a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([body], { type: "application/json" })); a.download = `tool-hub-copy-${today()}.json`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  tkSay(skipped.length ? `Copy saved. ${tkPlural(skipped.length, "large file")} didn't fit in it.` : "Copy saved on this phone. Keep it somewhere safe.");
}
function tkImport(file) {
  const fr = new FileReader();
  fr.onload = async () => { let j; try { j = JSON.parse(fr.result); } catch (e) { return tkSay("That file isn't a Tool Hub copy."); }
    if (!j || j.app !== "toolhub" || !j.tools) return tkSay("That file isn't a Tool Hub copy.");
    const D = tkNorm(j.tools), map = {};
    for (const [id, f] of Object.entries(tkO(j.files))) { try { const b = await (await fetch(f.data)).blob(); map[id] = await tkFilePut(new File([b], f.name || "file", { type: f.type || b.type }), f.name); } catch (e) { /* that one file stays out */ } }
    D.tools.forEach(t => { t.pics = t.pics.filter(p => map[p.f]).map(p => ({ ...p, f: map[p.f] })); }); D.wars.forEach(w => { w.files = w.files.filter(x => map[x.f]).map(x => ({ ...x, f: map[x.f] })); });
    if (D.set.hero) D.set.hero = map[D.set.hero] || "";
    const old = tkD(); old.tools.forEach(t => (t.pics || []).forEach(p => tkFileDel(p.f))); old.wars.forEach(w => (w.files || []).forEach(x => tkFileDel(x.f)));
    TK.D = D; await tkSave(); TK.pop = null; tkGo("home"); tkSay("Your copy is back on this phone."); };
  fr.readAsText(file);
}
function tkErase() { if (typeof eraseAll !== "function") return; try { ERASE_ARMED = Date.now(); } catch (e) { /* older engine asks twice */ } TK.pop = null; eraseAll(); setTimeout(() => tkRender(true), 300); }
// The helper: its own lead and ONLY the one tool or kit the person tapped (shown first). Never a photo or a file.
async function tkAsk(q) {
  q = tkT(q, 500); if (!q || TK.busy === "ask") return; if (!TK.send) return tkSay("Pick the tool or kit to ask about first.");
  if (typeof aiOn !== "function" || !aiOn()) return tkPop("noai");
  TK.busy = "ask"; TK.ans = { q, a: "", item: TK.send.label }; TK.f.ask = ""; tkRender(true);
  const lead = "(Asked in Tool Hub, a tool inventory organizer. Answer in short, plain sentences, with numbered steps where they help. Use ONLY the one tool or kit below. For care, repair, calibration and safety, give general good practice and say to follow the maker's manual; never say a tool is safe to use. Never say what a warranty covers: say to check with the maker. Never give or guess a price or a value. Say plainly when you don't know.) ";
  try { const j = await aiCall("ask", `QUESTION: ${lead}${q}\n\nTOOL HUB (JSON):\n${JSON.stringify({ tool: tkContext() })}`); TK.ans.a = tkLong(j && j.text, 5000) || "I couldn't find an answer to that."; }
  catch (e) { TK.ans.a = `⚠️ ${(typeof aiSaid === "function" && aiSaid(e)) || "Couldn't reach the helper right now. Try again in a minute."}`; TK.ans.err = 1; }
  TK.busy = ""; tkRender(true);
}
// Scan a label (screen 05): the person types what the label says. If this phone can read a barcode from the photo on the phone itself
// (BarcodeDetector), it fills the box for them to check. Nothing is sent anywhere and no picture is "identified".
async function tkReadCode(file) {
  TK.scanPic = file; TK.scanSaid = ""; tkRender(true);
  if (typeof BarcodeDetector === "undefined") { TK.scanSaid = "Type the model, barcode or ID from the label. This phone can't read barcodes from a photo."; return tkRender(true); }
  try { const bmp = await createImageBitmap(file), got = await new BarcodeDetector().detect(bmp), v = got && got[0] && got[0].rawValue;
    if (v) { TK.scan = tkT(v, 60); TK.f.scanq = TK.scan; TK.scanSaid = "Read from the barcode on this phone. Check it against the label."; } else TK.scanSaid = "No barcode found in that photo. Type what the label says."; }
  catch (e) { TK.scanSaid = "Couldn't read a barcode from that photo. Type what the label says."; }
  tkRender(true);
}
function tkScanFind() { const v = tkT(TK.scan, 60).toLowerCase(); if (!v) return []; return tkD().tools.filter(t => [t.code, t.model, t.serial, t.n].some(x => x && String(x).toLowerCase().includes(v))); }
function tkTip() {                                                                   // one "Did you know?" a day, from the six below, in turn
  const D = tkD(), d = today(); if (D.set.tip === "off") return null; const n = Math.floor(new Date(d + "T12:00:00").getTime() / 86400000) % TK_TIPS.length;
  return D.set.tipHid === d ? null : TK_TIPS[n];
}
const TK_TIPS = [["Scan a label: type the model or barcode and Tool Hub finds the matching tool in your list.", "scan"],
  ["Tap a storage location in Tool Locator to see every tool you recorded there.", "locator"],
  ["A project kit shows what's ready before you start: tools on loan or needing repair show up right away.", "kits"],
  ["Set a service task to repeat, and the next one is planned when you mark it complete.", "maint"],
  ["Lent a tool? Remind opens a text on your phone, written for you to send yourself.", "loans"],
  ["Reports can save your whole list as a spreadsheet file, handy for your own records.", "reports"]];
const TK_FILE = {
  pic: (file) => { TK.pend.pic = file; tkRender(true); },                                                          // a photo on the Add tool form
  addpic: async (file, input) => { const t = tkTool(input.dataset.tkid); if (!t) return; if (!/^image\//.test(file.type)) return tkSay("Pick a photo.");      // Add photo reference
    try { const fid = await tkFilePut(file, file.name); t.pics = (t.pics || []).concat({ f: fid, th: await tkThumb(file).catch(() => ""), d: today(), n: tkT(file.name, 80) }); tkLog(`Photo added: ${t.n}`); await tkSave(); tkSay("Photo reference added."); tkRender(true); }
    catch (e) { tkSay("This phone has no room for that photo, or this is a private window."); } },
  warfile: async (file, input) => { const w = tkD().wars.find(x => x.id === input.dataset.tkid); if (!w) return;                                    // a receipt or a manual
    try { const fid = await tkFilePut(file, file.name); w.files = (w.files || []).concat({ f: fid, n: tkT(file.name, 100), type: file.type || "", kind: input.dataset.tkkind || "receipt", d: today() }); tkLog(`Document added: ${w.n}`); await tkSave(); tkSay("Saved on this phone."); tkRender(true); }
    catch (e) { tkSay("This phone has no room for that file, or this is a private window."); } },
  scanpic: file => tkReadCode(file),
  hero: async file => { if (!/^image\//.test(file.type)) return tkSay("Pick a photo."); try { const D = tkD(), old = D.set.hero; D.set.hero = await tkFilePut(file, file.name); if (old) tkFileDel(old); await tkSave(); tkSay("Your photo is on Overview now."); tkRender(true); } catch (e) { tkSay("This phone has no room for that photo."); } },
  __import: file => tkImport(file),
};
const TK_ACT = {
  close: () => tkPop(null), pop: v => { const [k, ...r] = v.split("|"); tkPop(k, { v: r.join("|") }); }, back: () => tkBack(),
  edit: v => { const [t, id, pre] = v.split(":"); if (TK_FORMS[t]) tkEdit(t, id || "new", pre || ""); },
  save: async v => { const [t, id] = v.split(":"); TK.err = ""; const why = await tkFormSave(t, id === "new" ? "" : id); if (why) { TK.err = why; tkRender(true); const e = tkBox() && tkBox().querySelector(".tk-err"); if (e) e.scrollIntoView({ block: "center" }); return; }
    TK.form = ""; tkSay("Saved"); const nid = TK.lastSaved; if (t === "tool" && id === "new") return tkGo("tool", nid, true); if (t === "kit" && id === "new") return tkGo("kit", nid, true); if (t === "war" && id === "new") return tkGo("war", nid, true);
    if (TK.back.length && TK.back[TK.back.length - 1][0] !== "edit") tkBack(); else tkGo(TK_FORMS[t].after, "", true); },
  del: v => tkPop("del", { v }),
  delyes: v => { const [t, id] = v.split(":"); tkDelete(t, id); TK.pop = null; TK.form = ""; tkSay("Deleted"); TK.back = TK.back.filter(b => !(b[1] === id || (b[0] === "edit" && b[1].includes(id)))); tkGo(TK_FORMS[t].after, "", true); },
  cancel: () => { TK.pend = {}; TK.form = ""; tkBack(); }, unpic: () => { TK.pend.pic = null; tkRender(true); },
  cat: v => { TK.cat = v || "all"; TK.pg = 1; tkRender(true); }, pg: v => { TK.pg = Math.max(1, TK.pg + Number(v || 0)); tkRender(true); scrollTo(0, 0); },
  find: () => { const i = document.getElementById("tk_q"), q = tkT(TK.q || (i && i.value), 80); TK.q = q; if (!q) return tkSay("Type a tool name, model or ID."); tkGo("search", q, TK.page === "search"); },
  locfind: () => { const q = tkT(TK.f.fq, 80), l = TK.f.floc || ""; TK.loc = l; TK.fq = q; tkGo("locator", l ? encodeURIComponent(l) : "", TK.page === "locator"); },
  locall: () => { TK.fq = ""; TK.f.fq = ""; TK.f.floc = ""; TK.loc = ""; tkGo("locator", "", true); },
  // tools
  cond: v => { const [id, c] = v.split("|"), t = tkTool(id); if (!t || !TK_COND.some(x => x[0] === c)) return; t.cond = c; tkLog(`${t.n}: condition ${tkPick(TK_COND, c).toLowerCase()}`); tkSave(); TK.pop = null; tkSay(`Condition: ${tkPick(TK_COND, c)}`); tkRender(true); },
  setloc: v => { const t = tkTool(v); if (!t) return; const n = tkT(TK.f.newloc, 100); t.loc = n; if (n && !tkD().locs.some(l => tkKey(l.n) === tkKey(n))) tkD().locs.push({ id: uid(), n, at: Date.now() }); tkLog(`${t.n} moved to ${n || "no location"}`); tkSave(); TK.pop = null; tkSay("Location saved"); tkRender(true); },
  rmpic: v => { const [id, f] = v.split("|"), t = tkTool(id); if (!t) return; t.pics = (t.pics || []).filter(p => p.f !== f); tkFileDel(f); if (tkD().set.hero === f) tkD().set.hero = ""; tkSave(); TK.pop = null; tkSay("Photo removed"); tkRender(true); },
  // kits
  kitadd: v => { const k = tkD().kits.find(x => x.id === v); if (!k) return; const add = (TK.f.kitpick || []).filter(id => tkTool(id) && !k.tools.includes(id)); if (!add.length) return tkSay("Tick at least one tool."); k.tools = k.tools.concat(add); TK.f.kitpick = []; tkLog(`Kit updated: ${k.n}`); tkSave(); TK.pop = null; tkSay(`Added ${tkPlural(add.length, "tool")}`); tkRender(true); },
  kitrm: v => { const [kid, tid] = v.split("|"), k = tkD().kits.find(x => x.id === kid); if (!k) return; k.tools = k.tools.filter(x => x !== tid); tkSave(); tkSay("Taken out of the kit"); tkRender(true); },
  // maintenance
  done: v => { const D = tkD(), x = D.tasks.find(y => y.id === v); if (!x || x.done) return; x.done = today(); const t = tkTool(x.tool); tkLog(`Service done: ${t ? t.n : "a tool"} (${x.kind})`);
    const ev = Number(x.every) || 0; if (ev) { const nx = { id: uid(), at: Date.now(), tool: x.tool, kind: x.kind, due: addDays(today(), ev), every: String(ev), note: x.note || "" }; D.tasks.push(nx); tkSay(`Done. Next one: ${tkDay(nx.due)}.`); } else tkSay("Marked complete");
    tkSave(); TK.pop = null; tkRender(true); },
  undone: v => { const x = tkD().tasks.find(y => y.id === v); if (!x) return; x.done = ""; tkSave(); tkRender(true); },
  // loans
  ret: v => { const l = tkD().loans.find(x => x.id === v); if (!l || l.back) return; l.back = today(); const t = tkTool(l.tool), c = TK.f.retcond;
    if (t && TK_COND.some(x => x[0] === c)) t.cond = c; tkLog(l.dir === "in" ? `Gave back ${l.what} to ${l.who}` : `${t ? t.n : "A tool"} returned by ${l.who}`); tkSave(); TK.pop = null; tkSay("Marked returned"); tkRender(true); },
  remind: v => { const [id, how] = v.split("|"); tkRemind(id, how); },
  // warranties
  fopen: async v => { const r = await tkFileGet(v); if (!r) return tkSay("That file isn't on this phone any more."); const a = document.createElement("a"); a.href = await tkFileUrl(v); a.target = "_blank"; a.rel = "noopener"; if (!/^image\/|pdf/.test(r.type)) a.download = r.name; document.body.appendChild(a); a.click(); a.remove(); },
  frm: v => { const [wid, f] = v.split("|"), w = tkD().wars.find(x => x.id === wid); if (!w) return; w.files = w.files.filter(x => x.f !== f); tkFileDel(f); tkSave(); tkSay("Removed"); tkRender(true); },
  // wish list
  got: v => { const w = tkD().wish.find(x => x.id === v); if (!w) return; w.got = !w.got; tkLog(w.got ? `Got it: ${w.n}` : `Back on the wish list: ${w.n}`); tkSave(); tkRender(true); if (w.got) tkPop("gotadd", { v }); },
  gotadd: v => { const w = tkD().wish.find(x => x.id === v); TK.pop = null; if (!w) return; tkEdit("tool", "new", `n=${encodeURIComponent(w.n)}${tkNum(w.seen) ? `,value=${tkNum(w.seen)}` : ""},bought=${today()}`); },
  // scan
  scanfind: () => { TK.scan = tkT(TK.f.scanq, 60); TK.scanDone = true; tkRender(true); },
  scanadd: () => { const v = tkT(TK.f.scanq || TK.scan, 60); TK.pend = {}; const pic = TK.scanPic; tkEdit("tool", "new", v ? `model=${encodeURIComponent(v)}` : ""); if (pic) { TK.pend.pic = pic; tkRender(true); } },
  // the helper
  askpick: v => { const [k, id] = v.split("|"), it = tkItemText(k, id); if (!it) return; TK.send = it; TK.ans = null; tkPop("ask"); },
  ask: () => tkAsk(TK.f.ask), unpick: () => { TK.send = null; TK.ans = null; TK.pop = null; tkRender(true); }, ai: () => { TK.pop = null; tkRender(true); if (typeof yaGo === "function") yaGo(); },
  // overview
  tipno: () => { tkD().set.tipHid = today(); tkSave(); tkRender(true); }, heropick: () => { const i = document.getElementById("tkHeroPick"); if (i) i.click(); },
  nohero: () => { const D = tkD(); if (D.set.hero) tkFileDel(D.set.hero); D.set.hero = ""; tkSave(); tkRender(true); },
  // settings
  sw: v => { const D = tkD(); if (!["svc", "loan", "war", "wish", "motion"].includes(v)) return; D.set[v] = !D.set[v]; tkSave(); tkRender(true); },
  contrast: () => { const D = tkD(); D.set.contrast = D.set.contrast === "high" ? "" : "high"; tkSave(); tkRender(true); },
  tips: () => { const D = tkD(); D.set.tip = D.set.tip === "off" ? "" : "off"; D.set.tipHid = ""; tkSave(); tkRender(true); },
  size: v => { if (typeof textSizeSet === "function") textSizeSet(v); TK.html = ""; tkRender(true); tkSay(`Text size: ${v === "max" ? "Biggest" : v === "big" ? "Big" : "Regular"}`); },
  csv: () => tkCsv(), export: () => tkExport(), importpick: () => { const i = document.getElementById("tkImport"); if (i) i.click(); }, erase: () => tkErase(),
  allsettings: () => { if (typeof openSettings === "function") openSettings(); }, upd: () => { if (typeof updCheckNow === "function") updCheckNow(); },
  tell: v => { if (typeof tellUs === "function") tellUs(v === "idea" ? "idea" : "bug"); }, tool: v => { if (typeof bxOpen === "function") bxOpen(v); }, yourai: () => { if (typeof yaGo === "function") yaGo(); },
  share: () => tkShareText("Tool Hub", "Tool Hub: every tool, every location. Your tools, storage spots, project kits, service and lending, kept on your own phone. From Marvel Corp.", typeof HOME_URL !== "undefined" ? HOME_URL : location.href),
};
function tkTap(e) {
  const g = e.target.closest("[data-tkgo]"), a = e.target.closest("[data-tkact]");
  if (a && tkBox().contains(a)) { e.preventDefault(); const [k, ...r] = a.dataset.tkact.split(":"), f = TK_ACT[k]; if (f) f(r.join(":")); return; }
  if (g && tkBox().contains(g)) { e.preventDefault(); const [p, ...r] = g.dataset.tkgo.split(":"); if (p === "edit") { const [t, id, ...pre] = r; return tkEdit(t, id || "new", pre.join(":") || ""); } if (p === "back") return tkBack(); tkGo(p, r.join(":")); return; }
  if (e.target.closest(".tk-pop") && !e.target.closest(".tk-sheet")) tkPop(null);
}
