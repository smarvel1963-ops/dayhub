/* SAVE AS: legacy.js · LOCATION: C:/MarvelApps/dayhub/legacy.js
 * LEGACY HUB - family history, personal records and estate organization. Its records, the rules that keep them safe and what every button
 * does. legacypages.js draws every page and popup, legacytiles.css is the look ("Green & Gold": evergreen, gold, ivory, sage). Loaded only by
 * legacyhub/index.html (DH_MODE = "legacy"). Built 12/21/2026 from Scott's ChatGPT design package
 * (C:/MarvelApps/docs/new_apps/from_scott_2026-12-21/legacy_hub/, 17 pages; his package = the go-ahead to build).
 * THE RULES OF THIS APP (the design's own caution notes are requirements):
 *  - Every record stays on this phone, in IndexedDB "legacyhub.vault" (store "rec" = the records, store "files" = pictures, videos, sound and
 *    papers). Never in S, so never in the Google Drive backup or the Google Sheet. Erase empties all of it.
 *  - Only the person's own entries. Nothing made up: a new phone shows friendly "add your first ..." boxes, never sample people or figures.
 *  - Life insurance death benefits are never counted as assets today (a policy's cash value, if typed, is).
 *  - Beneficiary shares are added up per asset or policy, never as one combined percent. Organizer only: the company's own form decides.
 *  - Final wishes are personal preferences, not legally binding. Not legal or financial advice, said where it matters.
 *  - Digital legacy keeps the service, a MASKED account hint and the person's instructions. Passwords, PINs and recovery codes are refused
 *    (lgSecret), everywhere a person types. Social Security numbers and full ID / account numbers are refused too.
 *  - Nothing is released or shared by the app. Letters & Videos and Trusted Access record who should get what; "Make a packet" is printed or
 *    sent by the person. Automatic release after a death waits for Scott (it needs consent and verification).
 *  - The AI helper gets counts and checklist progress only, plus ONE item when the person taps to send it (shown before it goes). Files never.
 *  - No prices, trials or "Pro" words until Scott sets them.
 * Every top-level name starts with lg / LG. */
"use strict";

// ------------------------------------------------------------ 1. small helpers
const lgA = v => Array.isArray(v) ? v.filter(x => x && typeof x === "object") : [];
const lgO = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
const lgT = (v, n = 200) => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]+/g, " ").replace(/[ \t]+/g, " ").trim().slice(0, n);
const lgLong = (v, n = 8000) => String(v == null ? "" : v).replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]+/g, " ").trim().slice(0, n);
const lgIsD = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ""));
const lgNum = v => { const n = Number(String(v == null ? "" : v).replace(/[$,\s]/g, "")); return isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0; };
const LG_MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const lgDay = d => lgIsD(d) ? `${LG_MON[+d.slice(5, 7) - 1]} ${+d.slice(8)}, ${d.slice(0, 4)}` : "";
const lgMoneyRaw = n => "$" + Math.round(Number(n) || 0).toLocaleString("en-US");
const lgMoney = n => LG.D && LG.D.set.hide ? "$ • • •" : lgMoneyRaw(n);
const lgSay = m => { if (typeof toast === "function") toast(m); };
const lgPlural = (n, one, many) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many || one + "s"}`;
const lgYear = d => lgIsD(d) ? d.slice(0, 4) : "";

// ------------------------------------------------------------ 2. what it keeps (the lists, their words)
const LG_GENS = [[1, "Great-grandparents"], [2, "Grandparents"], [3, "Parents, aunts and uncles"], [4, "My generation"], [5, "Children"], [6, "Grandchildren"]];
const LG_RELS = ["Me", "Spouse", "Partner", "Mother", "Father", "Son", "Daughter", "Brother", "Sister", "Grandmother", "Grandfather", "Grandson", "Granddaughter", "Aunt", "Uncle", "Cousin", "Niece", "Nephew", "Friend"];
const LG_ATYPES = [["home", "Property"], ["invest", "Investments"], ["retire", "Retirement"], ["bank", "Bank accounts"], ["vehicle", "Vehicles"], ["collect", "Collectibles"], ["business", "Business"], ["insurance", "Life insurance"], ["other", "Other"]];
const LG_DTYPES = [["mortgage", "Mortgage"], ["loan", "Loan"], ["card", "Credit card"], ["other", "Other debt"]];
const LG_OWN = [["me", "Just me"], ["joint", "Joint"], ["trust", "In a trust"], ["business", "Through a business"], ["other", "Other"]];
const LG_DCATS = [["wills", "Wills & trusts"], ["deeds", "Property deeds"], ["ins", "Insurance"], ["id", "Identification"], ["med", "Medical directives"], ["fin", "Financial records"], ["other", "Other papers"]];
const LG_KINDS = [["social", "Social accounts"], ["email", "Email"], ["subs", "Subscriptions"], ["cloud", "Cloud storage"], ["money", "Online banking and money"], ["domain", "Domain names"], ["device", "Phones and computers"], ["other", "Other"]];
const LG_TODO = [["keep", "Keep it going"], ["close", "Close it"], ["memorial", "Turn it into a memorial page"], ["move", "Move it to someone"], ["save", "Save what's in it, then close it"]];
const LG_WISH = [["funeral", "Funeral or memorial", "My preferences for a funeral, memorial service or celebration of life.", "vase"],
  ["music", "Music and readings", "Songs, readings and other meaningful pieces I'd like included.", "music"],
  ["place", "Location", "Where I'd like the service to be held, and anything special about it.", "pin"],
  ["things", "Personal belongings", "How I'd like meaningful things, heirlooms and collections passed on.", "box"],
  ["msgs", "Messages", "Notes and messages I'd like to share with family and loved ones.", "mail"],
  ["practical", "Practical instructions", "Helpful details for next steps: who to call and where things are.", "list"]];
const LG_WHEN = [["birthday", "On a birthday"], ["day", "On a special day"], ["after", "After I'm gone"], ["choose", "At a time I choose"]];
const LG_WHO = [["them", "Only the person it's for"], ["family", "A family group"], ["trusted", "My trusted contacts"]];
const LG_SECS = [["family", "Family"], ["story", "Life story"], ["memories", "Memories"], ["assets", "Assets"], ["bens", "Beneficiaries"], ["docs", "Documents"], ["digital", "Digital accounts"], ["wishes", "Final wishes"], ["letters", "Letters"]];
const LG_LVL = [["see", "Can see"], ["help", "Can see and help keep it up to date"]];
const LG_CHAP = ["Childhood", "Education", "Career", "Family", "Achievements", "Later years"];
const LG_GROUPS = [["docs", "Documents", "file"], ["assets", "Assets", "coins"], ["people", "People", "people"], ["wishes", "Wishes", "heart"]];
const LG_CHECKS = [   // the starting checklist: organizer steps the person ticks, never a legal standard
  ["docs", "Record where your will is kept", "docs"], ["docs", "Add your trust papers, if you have a trust", "docs"], ["docs", "Add your healthcare directive, if you have one", "docs"], ["docs", "Add your beneficiary paperwork", "docs"],
  ["assets", "List your key accounts", "assets"], ["assets", "Add your home or other property", "assets"], ["assets", "Record your investments and retirement", "assets"], ["assets", "Record your digital accounts", "digital"],
  ["people", "Record beneficiaries for each account", "bens"], ["people", "Choose your trusted contacts", "trusted"], ["people", "Note who your executor is, if you named one", "trusted"],
  ["wishes", "Write your final wishes", "wishes"], ["wishes", "Record your memorial preferences", "wish:funeral"], ["wishes", "Write messages to loved ones", "letters"]];
const lgPick = (L, v) => (L.find(x => String(x[0]) === String(v)) || [])[1] || "";

// ------------------------------------------------------------ 3. the record (this phone only)
const LG = { D: null, ok: false, db: false, page: "", arg: "", back: [], pop: null, f: {}, form: "", hist: 0, skip: 0, html: "", open: false, pend: {}, url: {}, chat: [], busy: "",
  tab: "all", q: "", send: null, rec: null, hidAt: 0, zoom: 1, err: "" };
function lgBlank() { return { v: 1, me: {}, set: {}, people: [], events: [], chapters: [], mems: [], albums: [], assets: [], debts: [], bens: [], docs: [], digital: [], wishes: {}, letters: [], trusted: [], log: [], checks: [], notes: [] }; }
function lgNorm(raw) {
  const D = { ...lgBlank(), ...lgO(raw) };
  D.me = { n: "", born: "", place: "", pic: "", ...lgO(D.me) };
  D.set = { hi: false, code: "", hide: false, contrast: "", motion: false, remind: true, hero: "", ...lgO(D.set) };
  ["people", "events", "chapters", "mems", "albums", "assets", "debts", "bens", "docs", "digital", "letters", "trusted", "log", "checks", "notes"].forEach(k => { D[k] = lgA(D[k]); D[k].forEach(x => { x.id = lgT(x.id, 40) || uid(); }); });
  D.wishes = lgO(D.wishes); LG_WISH.forEach(([k]) => { D.wishes[k] = { text: "", rev: "", done: false, ...lgO(D.wishes[k]) }; });
  D.people.forEach(p => { p.gen = Math.min(6, Math.max(1, Number(p.gen) || 4)); });
  D.trusted.forEach(t => { t.secs = Array.isArray(t.secs) ? t.secs.filter(s => LG_SECS.some(x => x[0] === s)) : []; t.lvl = t.lvl === "help" ? "help" : "see"; });
  D.bens.forEach(b => { b.share = Math.min(100, Math.max(0, Number(b.share) || 0)); b.role = b.role === "cont" ? "cont" : "prim"; b.ok = !!b.ok; });
  if (!D.checks.length && !lgO(raw).checks) D.checks = LG_CHECKS.map(([g, t, go]) => ({ id: uid(), g, t, go, st: "todo", due: "" }));
  D.log = D.log.slice(-120);
  return D;
}
const lgD = () => LG.D || (LG.D = lgNorm({}));

// ------------------------------------------------------------ 4. storage: IndexedDB "legacyhub.vault" (rec + files). Nothing here goes anywhere else.
let LG_DBP = null;
const lgDb = () => LG_DBP || (LG_DBP = new Promise((ok, no) => {
  if (typeof indexedDB === "undefined") return no(new Error("no IndexedDB"));
  const r = indexedDB.open("legacyhub.vault", 1);
  r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains("rec")) db.createObjectStore("rec"); if (!db.objectStoreNames.contains("files")) db.createObjectStore("files"); };
  r.onsuccess = () => { const db = r.result; db.onversionchange = () => { db.close(); LG_DBP = null; }; ok(db); };
  r.onerror = () => { LG_DBP = null; no(r.error); }; r.onblocked = () => { LG_DBP = null; no(new Error("blocked")); };
}));
async function lgIdb(store, mode, fn) { const db = await lgDb(); return new Promise((ok, no) => { const t = db.transaction(store, mode), r = fn(t.objectStore(store)); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error); }); }
async function lgLoad() {
  try { const raw = await lgIdb("rec", "readonly", s => s.get("main")); LG.D = lgNorm(raw || {}); LG.db = true; }
  catch (e) { LG.D = LG.D || lgNorm({}); LG.db = false; }
  LG.ok = true; lgRender(true); if (typeof checkReminders === "function") try { checkReminders(); } catch (e) { /* reminders wait for the next open */ }
}
let LG_SAVING = Promise.resolve();
function lgSave(quiet) {
  const D = lgD(), copy = JSON.parse(JSON.stringify(D));
  LG_SAVING = LG_SAVING.then(() => lgIdb("rec", "readwrite", s => s.put(copy, "main"))).then(() => { LG.db = true; }).catch(() => { LG.db = false; if (!quiet) lgSay("Couldn't save on this phone. Is it a private window?"); });
  if (typeof checkReminders === "function") try { checkReminders(); } catch (e) { /* next open */ }
  return LG_SAVING;
}
async function lgFilePut(file, name) {
  const id = "f" + uid() + uid(), rec = { blob: file, type: file.type || "", name: lgT(name || file.name || "file", 120), size: file.size || 0, at: Date.now() };
  await lgIdb("files", "readwrite", s => s.put(rec, id)); return id;
}
async function lgFileGet(id) { if (!id) return null; try { const r = await lgIdb("files", "readonly", s => s.get(id)); return r && r.blob ? r : null; } catch (e) { return null; } }
function lgFileDel(...ids) { ids.filter(Boolean).forEach(id => { if (LG.url[id]) { try { URL.revokeObjectURL(LG.url[id]); } catch (e) { /* gone */ } delete LG.url[id]; } lgIdb("files", "readwrite", s => s.delete(id)).catch(() => {}); }); }
async function lgFileUrl(id) { if (!id) return ""; if (LG.url[id]) return LG.url[id]; const r = await lgFileGet(id); if (!r) return ""; return (LG.url[id] = URL.createObjectURL(r.blob)); }
function lgWipe() {                                                              // Erase everything (app.js eraseVault): both stores, then the database itself
  Object.keys(LG.url).forEach(k => { try { URL.revokeObjectURL(LG.url[k]); } catch (e) { /* gone */ } }); LG.url = {}; LG.D = lgNorm({}); LG.chat = []; LG.send = null; LG.open = false; LG.page = ""; LG.back = []; LG.pop = null;
  return lgIdb("rec", "readwrite", s => s.clear()).then(() => lgIdb("files", "readwrite", s => s.clear())).catch(() => {});
}

// ------------------------------------------------------------ 5. safety rules: never a password, a PIN, a code or an ID number
const LG_SECRET_WORD = /\b(pass(?:word|code|phrase)?|pwd|pin(?: ?(?:number|code))?|security code|recovery (?:code|key|phrase|codes)|backup codes?|seed(?: phrase| words)?|mnemonic|2fa(?: code)?|otp|one[- ]time code|verification code|unlock code|login)\b/i;
const LG_SAFE_NEXT = /^(in|is in|with|kept|stored|at|on|my|the|a|an|manager|managers|vault|app|book|notebook|safe|sheet|list|protected|reset|resets|hint|holder|written|to|for|and|or|of|are|was in|lives|sits)$/i;
function lgSecret(text) {
  const s = String(text || ""); if (!s.trim()) return "";
  if (/\b\d{3}-\d{2}-\d{4}\b|\b(?:ssn|social security (?:number|no\.?|#))\b\s*(?:is|:|#|=)?\s*\d/i.test(s)) return "That looks like a Social Security number. Legacy Hub never keeps those.";
  const re = new RegExp(LG_SECRET_WORD.source + "\\s*(is|was|:|=|-)?\\s*([^\\s,.;]+(?:\\s+[^\\s,.;]+)?)", "gi"); let m;
  while ((m = re.exec(s))) {
    const sep = m[2], next = (m[3] || "").trim(), first = next.split(/\s+/)[0] || "";
    if (/\d/.test(first) && !/^\d{1,2}(st|nd|rd|th)?$/i.test(first)) return "That looks like a password, a PIN or a code. Legacy Hub never keeps those. Write where to find it instead, for example: in my password manager.";
    if (sep && first && !LG_SAFE_NEXT.test(first) && !LG_SAFE_NEXT.test(next) && !/^(in|with|at|on)\b/i.test(next)) return "That looks like a password, a PIN or a code. Legacy Hub never keeps those. Write where to find it instead, for example: in my password manager.";
  }
  if (/(^|[\s(:])(?=[^\s]*[A-Za-z])(?=[^\s]*\d)(?=[^\s]*[!#$%^&*?~+=|<>{}[\]])[^\s@/]{8,}(?=$|[\s),.;])/.test(s) && !/https?:\/\//i.test(s)) return "Part of that looks like a password. Legacy Hub never keeps passwords. Write where to find it instead.";
  if (/(^|[\s(:])(?=[^\s]*[a-z])(?=[^\s]*[A-Z])(?=[^\s]*\d)[A-Za-z\d]{9,}(?=$|[\s),.;])/.test(s)) return "Part of that looks like a password or a code. Legacy Hub never keeps those. Write where to find it instead.";
  if (/(?:^|[^\d-])\d{7,}(?:[^\d-]|$)/.test(s.replace(/\b\d{4}-\d{2}-\d{2}\b/g, ""))) return "A long number like that could be a PIN, a code or a full account number. Keep only the last 4, or write a phone number with dashes.";
  return "";
}
const lgLast4 = v => { const s = String(v || "").replace(/[^A-Za-z0-9]/g, ""); return s ? s.slice(-4) : ""; };
function lgMask(v) {                                                               // only the start of an account name is kept: ale*****@mailplus.com, cha*****
  const s = lgT(v, 120); if (!s) return ""; if (/\*{3,}/.test(s)) return s;
  const m = s.match(/^([^@\s]+)@([^@\s]+)$/); if (m) return `${m[1].slice(0, Math.min(3, Math.max(1, m[1].length - 1)))}*****@${m[2]}`;
  return `${s.slice(0, Math.min(3, Math.max(1, s.length - 1)))}*****`;
}

// ------------------------------------------------------------ 6. the numbers, always from the person's own entries
function lgTotals() {
  const D = lgD(), by = {}; let assets = 0, debts = 0, dead = 0;
  D.assets.forEach(a => { const n = a.type === "insurance" ? lgNum(a.cash) : lgNum(a.value); if (a.type === "insurance") dead += lgNum(a.value); if (!n) return; assets += n; by[a.type] = (by[a.type] || 0) + n; });
  D.debts.forEach(d => { debts += lgNum(d.value); });
  const parts = LG_ATYPES.filter(([k]) => by[k]).map(([k, t]) => ({ k, t, n: by[k], p: assets ? by[k] / assets : 0 })).sort((x, y) => y.n - x.n);
  return { assets, debts, net: assets - debts, items: D.assets.length + D.debts.length, parts, dead, kinds: parts.length };
}
// Beneficiaries: one group per asset or policy. Shares are added up INSIDE a group only - never across groups.
function lgBenGroups() {
  const D = lgD(), G = {};
  D.bens.forEach(b => { const a = b.asset && D.assets.find(x => x.id === b.asset), key = a ? a.id : "l:" + lgT(b.label || "Other", 80).toLowerCase(), g = G[key] || (G[key] = { key, name: a ? a.n : lgT(b.label, 80) || "Not linked to an asset", type: a ? a.type : "", ref: a ? a.ref : "", rows: [] }); g.rows.push(b); });
  return Object.values(G).map(g => { const sum = r => Math.round(g.rows.filter(b => b.role === r).reduce((n, b) => n + b.share, 0) * 100) / 100, prim = sum("prim"), cont = sum("cont"), hasC = g.rows.some(b => b.role === "cont");
    return { ...g, prim, cont, hasC, okP: prim === 100, okC: !hasC || cont === 100, unconf: g.rows.filter(b => !b.ok).length, rev: g.rows.map(b => b.rev).filter(lgIsD).sort().pop() || "" }; })
    .sort((x, y) => x.name.localeCompare(y.name));
}
const lgShareWords = g => !g.rows.some(b => b.role === "prim") ? "No primary beneficiary listed" : g.okP ? "Primary shares add to 100%" : `Primary shares add to ${g.prim}%, not 100%`;
function lgChecklist() { const C = lgD().checks, done = C.filter(c => c.st === "done").length; return { done, all: C.length, p: C.length ? Math.round(done / C.length * 100) : 0 }; }
function lgSignals() {                                                             // the five lines on Home: read from what is really here
  const D = lgD(), G = lgBenGroups(), w = LG_WISH.filter(([k]) => lgT(D.wishes[k].text)).length;
  return [["Key documents added", D.docs.length > 0, "docs"], ["Asset overview started", D.assets.length > 0, "assets"], ["Wishes and instructions written", w > 0, "wishes"],
    ["Beneficiary records complete", G.length > 0 && G.every(g => g.okP && g.okC && !g.unconf), "bens"], ["Trusted contacts chosen", D.trusted.length > 0, "trusted"]];
}
function lgReviewDocs() { const soon = addDays(today(), 30); return lgD().docs.filter(d => d.st === "review" || (lgIsD(d.due) && d.due <= soon)).sort((x, y) => (x.due || "9") < (y.due || "9") ? -1 : 1); }
function lgAlerts() {                                                              // the bell: what needs a look, from the person's own dates
  const D = lgD(), out = [], t = today(), soon = addDays(t, 30), exp = addDays(t, 60);
  D.docs.forEach(d => { if (d.st === "review" || (lgIsD(d.due) && d.due <= soon)) out.push({ k: "doc", t: `Review: ${d.t}`, sub: lgIsD(d.due) ? (d.due < t ? `Review was due ${lgDay(d.due)}` : `Review by ${lgDay(d.due)}`) : "Marked as needing review", go: `doc:${d.id}`, d: d.due || t });
    if (lgIsD(d.exp) && d.exp <= exp) out.push({ k: "exp", t: `${d.exp < t ? "Expired" : "Expires"}: ${d.t}`, sub: lgDay(d.exp), go: `doc:${d.id}`, d: d.exp }); });
  D.checks.filter(c => c.st !== "done" && lgIsD(c.due) && c.due <= addDays(t, 14)).forEach(c => out.push({ k: "check", t: c.t, sub: c.due < t ? `Was due ${lgDay(c.due)}` : `Due ${lgDay(c.due)}`, go: "checklist", d: c.due }));
  lgBenGroups().forEach(g => { if (!g.okP || !g.okC) out.push({ k: "ben", t: `Beneficiaries: ${g.name}`, sub: lgShareWords(g), go: "bens", d: t }); else if (g.unconf) out.push({ k: "ben", t: `Beneficiaries: ${g.name}`, sub: `${g.unconf} not confirmed with the company yet`, go: "bens", d: t }); });
  return out.sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : 0);
}
function lgNext() {                                                                // Next steps: what needs a look, then the next checklist steps
  const out = lgAlerts().slice(0, 2).map(a => ({ t: a.t, go: a.go, i: a.k === "ben" ? "people" : a.k === "check" ? "list" : "file" }));
  lgD().checks.filter(c => c.st !== "done").slice(0, 4 - out.length).forEach(c => out.push({ t: c.t, go: c.go || "checklist", i: (LG_GROUPS.find(g => g[0] === c.g) || [])[2] || "list" }));
  return out;
}
// Dates for the shared calendar (basics.js) and the phone's reminders (app.js reminderList)
function lgDates() {
  const D = lgD(), out = []; if (!LG.ok) return out;
  D.docs.forEach(d => { if (lgIsD(d.due)) out.push({ id: `dr${d.id}`, d: d.due, t: `Review: ${d.t}`, k: "r", sub: "Document review", go: `doc:${d.id}` }); if (lgIsD(d.exp)) out.push({ id: `de${d.id}`, d: d.exp, t: `Expires: ${d.t}`, k: "d", sub: "Document", go: `doc:${d.id}` }); });
  D.checks.filter(c => c.st !== "done" && lgIsD(c.due)).forEach(c => out.push({ id: `c${c.id}`, d: c.due, t: c.t, k: "r", sub: "Checklist", go: "checklist" }));
  return out.sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : 0);
}
function lgReminders() {
  const D = lgD(), out = []; if (!LG.ok || !D.set.hi || !D.set.remind) return out;
  const add = (key, day, title, body) => { if (!lgIsD(day)) return; const at = atMs(day, "09:00"); out.push({ key, start: at, at, title, body }); };
  D.docs.forEach(d => { if (lgIsD(d.due)) { add(`lgr:${d.id}:7`, addDays(d.due, -7), "📄 A document to review next week", d.t); add(`lgr:${d.id}`, d.due, "📄 Time to review a document", d.t); }
    if (lgIsD(d.exp)) { add(`lge:${d.id}:30`, addDays(d.exp, -30), "📄 A document expires in 30 days", d.t); add(`lge:${d.id}`, d.exp, "📄 A document expires today", d.t); } });
  D.checks.filter(c => c.st !== "done" && lgIsD(c.due)).forEach(c => add(`lgc:${c.id}`, c.due, "✅ A Legacy Hub step is due", c.t));
  return out;
}
// Ask (app.js aiPlanner and the Legacy Assistant): counts and checklist progress only. Money, beneficiaries, papers, accounts and letters never go,
// except the ONE item the person tapped to send (LG.send), which they saw first. Files never go.
function lgContext() {
  const D = lgD(), c = lgChecklist(), out = {
    app: "Legacy Hub", checklist: D.checks.map(x => ({ step: x.t, done: x.st === "done" })), checklistDone: `${c.done} of ${c.all}`,
    counts: { familyMembers: D.people.length, familyEvents: D.events.length, lifeStoryChapters: D.chapters.length, memories: D.mems.length, assetsRecorded: D.assets.length, debtsRecorded: D.debts.length,
      beneficiaryRecords: D.bens.length, documents: D.docs.length, digitalAccounts: D.digital.length, letters: D.letters.length, trustedContacts: D.trusted.length },
    lifeStoryChapterTitles: D.chapters.map(x => lgT(x.t, 60)), wishesWritten: LG_WISH.filter(([k]) => lgT(D.wishes[k].text)).map(w => w[1]),
    privacy: "Money amounts, beneficiaries, documents, digital accounts, letters and files are not included. Only an item the person chose to send is below." };
  if (LG.send) out.oneItemTheyChoseToSend = LG.send.text;
  return out;
}
const lgCount = () => { const D = lgD(); return ["people", "events", "chapters", "mems", "assets", "debts", "bens", "docs", "digital", "letters", "trusted", "notes"].reduce((n, k) => n + D[k].length, 0); };

// ------------------------------------------------------------ 7. the forms: one editor for every kind of record
// field: [key, label, kind, options]. kinds: t text, a big text, d date, m money, n number, s choose one, c yes/no, f file, ms tick several, p a name (family list)
const LG_FORMS = {
  me: { one: true, title: "About you", fields: [["n", "Your name", "t", { max: 80, ph: "For example, Eleanor Park" }], ["born", "Born on", "d"], ["place", "Where you were born or grew up", "t", { max: 100 }], ["pic", "Your picture", "f", { accept: "image/*" }]], after: "story" },
  person: { list: "people", title: "Family member", fields: [["n", "Name", "t", { max: 80, req: 1 }], ["rel", "How they're related to you", "t", { max: 40, list: LG_RELS, ph: "For example, Mother" }],
    ["gen", "Which row of the family tree", "s", { o: LG_GENS }], ["born", "Birthday", "d"], ["died", "Passed away on (leave empty if living)", "d"], ["tel", "Phone", "t", { type: "tel", max: 30 }], ["mail", "Email", "t", { type: "email", max: 120 }],
    ["pic", "Their picture (your own photo)", "f", { accept: "image/*" }], ["note", "A few words about them", "a", { max: 3000 }]], after: "family", del: "Remove from your family tree" },
  event: { list: "events", title: "Family milestone", fields: [["t", "What happened", "t", { max: 100, req: 1, ph: "For example, Our wedding" }], ["d", "When", "d"], ["who", "Who it's about (you can skip this)", "s", { o: () => [["", "Nobody in particular"], ...lgD().people.map(p => [p.id, p.n])] }],
    ["pic", "A picture (your own photo)", "f", { accept: "image/*" }], ["note", "The story", "a", { max: 3000 }]], after: "family", del: "Delete this milestone" },
  chapter: { list: "chapters", title: "Life story chapter", fields: [["t", "Chapter title", "t", { max: 80, req: 1, list: LG_CHAP }], ["from", "From (year)", "t", { max: 12, mode: "numeric", ph: "1952" }], ["to", "To (year, or Present)", "t", { max: 12, ph: "1969" }],
    ["text", "Your story", "a", { max: 20000, rows: 10, ph: "Write it the way you'd tell it. The mic writes down what you say." }], ["pic", "A picture (your own photo)", "f", { accept: "image/*" }], ["audio", "Your voice telling it", "f", { accept: "audio/*", rec: 1 }]], after: "story", del: "Delete this chapter" },
  mem: { list: "mems", title: "Memory", fields: [["file", "The photo or video", "f", { accept: "image/*,video/*", newOnly: 1 }], ["t", "Title", "t", { max: 100 }], ["d", "When", "d"], ["album", "Album", "s", { o: () => [["", "No album"], ...lgD().albums.map(a => [a.id, a.t]), ["new", "A new album…"]] }],
    ["newalbum", "New album name", "t", { max: 60, show: f => f.album === "new" }], ["fav", "A favorite", "c"], ["note", "The story behind it", "a", { max: 3000 }]], after: "memories", del: "Delete this memory" },
  asset: { list: "assets", title: "Asset", priv: 1, fields: [["n", "Name", "t", { max: 80, req: 1, ph: "For example, Lakeside family home" }], ["type", "Type", "s", { o: LG_ATYPES }],
    ["value", "Estimated value today", "m", { show: f => f.type !== "insurance" }], ["value", "Death benefit (paid out later, never counted as an asset today)", "m", { show: f => f.type === "insurance", alt: 1 }],
    ["cash", "Cash value today, if the policy has one (this is counted)", "m", { show: f => f.type === "insurance" }], ["owner", "Who owns it", "s", { o: LG_OWN }],
    ["where", "Where it is held or its address", "t", { max: 140 }], ["ref", "Reference: last 4 only", "t", { max: 12, ph: "Only the last 4 are kept" }], ["rev", "Last reviewed", "d"],
    ["st", "Record status", "s", { o: [["current", "Current"], ["review", "Needs review"]] }], ["pic", "A picture (your own photo)", "f", { accept: "image/*" }], ["note", "Notes for your family", "a", { max: 3000 }]], after: "assets", del: "Delete this asset" },
  debt: { list: "debts", title: "Debt", priv: 1, fields: [["n", "Name", "t", { max: 80, req: 1, ph: "For example, Home mortgage" }], ["type", "Type", "s", { o: LG_DTYPES }], ["value", "About how much is owed", "m"],
    ["ref", "Reference: last 4 only", "t", { max: 12 }], ["rev", "Last reviewed", "d"], ["note", "Notes for your family", "a", { max: 2000 }]], after: "assets", del: "Delete this debt" },
  ben: { list: "bens", title: "Beneficiary record", priv: 1, fields: [["asset", "For which asset or policy", "s", { o: () => [...lgD().assets.map(a => [a.id, a.n]), ["other", "Something not in my assets…"]] }],
    ["label", "Name of the account or policy", "t", { max: 80, show: f => f.asset === "other" || !lgD().assets.length }], ["who", "Beneficiary's name", "p", { max: 80, req: 1 }], ["rel", "Relationship", "t", { max: 40, list: LG_RELS }],
    ["role", "Primary or backup", "s", { o: [["prim", "Primary"], ["cont", "Contingent (backup)"]] }], ["share", "Their share of THIS asset or policy (%)", "n", { max: 6, mode: "decimal" }],
    ["ok", "I confirmed this with the company or on the account", "c"], ["rev", "Last reviewed", "d"]], after: "bens", del: "Delete this record" },
  doc: { list: "docs", title: "Document", priv: 1, fields: [["t", "Name", "t", { max: 100, req: 1, ph: "For example, My will" }], ["cat", "Category", "s", { o: LG_DCATS }], ["file", "A copy of it (PDF, picture or file)", "f", { accept: "application/pdf,image/*,.doc,.docx,.txt,.rtf,.odt" }],
    ["where", "Where the original is kept", "t", { max: 140, ph: "For example, fireproof box in the hall closet" }], ["rev", "Last reviewed", "d"], ["due", "Review it again by", "d"], ["exp", "Expires on (if it does)", "d"],
    ["st", "Record status", "s", { o: [["current", "Current"], ["review", "Needs review"]] }], ["share", "Mark it for my trusted contacts (nothing is sent)", "c"], ["note", "Notes", "a", { max: 3000 }]], after: "docs", del: "Delete this document" },
  digital: { list: "digital", title: "Online account", priv: 1, fields: [["s", "Service", "t", { max: 80, req: 1, ph: "For example, the email service you use" }], ["kind", "Kind", "s", { o: LG_KINDS }],
    ["hint", "Account name or email (only the start is kept)", "t", { max: 120, mask: 1 }], ["todo", "What should happen to it", "s", { o: LG_TODO }], ["how", "Instructions for your family", "a", { max: 2000, ph: "For example, download the photos first, then close it." }],
    ["rec", "Where the recovery information is (never the code itself)", "t", { max: 160, ph: "For example, in my password manager; my daughter knows how to open it" }], ["rev", "Last reviewed", "d"]], after: "digital", del: "Delete this account" },
  letter: { list: "letters", title: "Letter", priv: 1, fields: [["t", "Title", "t", { max: 100, req: 1, ph: "For example, A letter to my children" }], ["to", "For", "p", { max: 120, req: 1, ph: "Who it's for" }],
    ["text", "Your letter", "a", { max: 30000, rows: 12, show: f => f.kind !== "video" }], ["file", "The video", "f", { accept: "video/*", show: f => f.kind === "video", cam: 1 }],
    ["when", "When you'd like it given", "s", { o: LG_WHEN }], ["whenx", "More about when (you can skip this)", "t", { max: 100, ph: "For example, when Ethan turns 18" }],
    ["who", "Who you'd like to see it", "s", { o: LG_WHO }], ["st", "Is it finished?", "s", { o: [["draft", "Still a draft"], ["done", "Finished"]] }]], after: "letters", del: "Delete this" },
  trusted: { list: "trusted", title: "Trusted contact", priv: 1, fields: [["n", "Name", "p", { max: 80, req: 1 }], ["rel", "Relationship", "t", { max: 40, list: LG_RELS }], ["tel", "Phone", "t", { type: "tel", max: 30 }], ["mail", "Email", "t", { type: "email", max: 120 }],
    ["secs", "What you'd want them to see", "ms", { o: LG_SECS }], ["lvl", "Their part", "s", { o: LG_LVL }], ["pic", "Their picture (your own photo)", "f", { accept: "image/*" }]], after: "trusted", del: "Take off your list" },
  check: { list: "checks", title: "Checklist step", fields: [["t", "The step", "t", { max: 120, req: 1 }], ["g", "Group", "s", { o: LG_GROUPS.map(g => [g[0], g[1]]) }], ["due", "Do it by (you can skip this)", "d"],
    ["st", "Where it stands", "s", { o: [["todo", "Not started"], ["doing", "In progress"], ["done", "Done"]] }]], after: "checklist", del: "Delete this step" },
  note: { list: "notes", title: "Private note", fields: [["t", "Title", "t", { max: 80, req: 1 }], ["text", "Your note (it stays on this phone; the helper never reads it)", "a", { max: 8000, rows: 8 }]], after: "assistant", del: "Delete this note" },
  album: { list: "albums", title: "Album", fields: [["t", "Album name", "t", { max: 60, req: 1 }]], after: "memories", del: "Delete this album (the memories stay)" },
};
const LG_SECRET_FORMS = /^(asset|debt|doc|digital|note|ben|trusted|check|person|event|chapter|mem|me|letter|album)$/;   // every form: no password, PIN, code or SSN
const lgFieldsOf = (type, f) => (LG_FORMS[type] || { fields: [] }).fields.filter(x => !x[3] || !x[3].show || x[3].show(f));
function lgRecord(type, id) { const F = LG_FORMS[type]; if (!F) return null; if (F.one) return lgD().me; return lgD()[F.list].find(x => x.id === id) || null; }
function lgFormFill(type, id, preset) {
  const r = lgRecord(type, id), F = LG_FORMS[type], f = {};
  F.fields.forEach(([k, , kind, o]) => { if (f[k] !== undefined) return; const v = r ? r[k] : undefined; f[k] = kind === "c" ? !!v : kind === "ms" ? (Array.isArray(v) ? v.slice() : []) : kind === "m" ? (v ? String(v) : "") : v == null ? "" : String(v); });
  if (!r) {                                                                       // a new one: sensible starting values
    if (type === "person") f.gen = "4"; if (type === "asset") { f.type = "home"; f.owner = "me"; f.st = "current"; f.rev = today(); } if (type === "debt") { f.type = "mortgage"; f.rev = today(); }
    if (type === "ben") { f.asset = lgD().assets.length ? lgD().assets[0].id : "other"; f.role = "prim"; f.share = "100"; f.rev = today(); } if (type === "doc") { f.cat = "wills"; f.st = "current"; f.rev = today(); f.due = addDays(today(), 365); }
    if (type === "digital") { f.kind = "email"; f.todo = "close"; f.rev = today(); } if (type === "letter") { f.when = "after"; f.who = "them"; f.st = "draft"; } if (type === "trusted") { f.lvl = "see"; f.secs = ["family", "wishes"]; }
    if (type === "check") { f.g = "docs"; f.st = "todo"; } if (type === "mem") f.d = today();
    String(preset || "").split(",").filter(Boolean).forEach(p => { const [k, v] = p.split("="); if (k) f[k] = decodeURIComponent(v || ""); });
  }
  if (type === "letter") f.kind = r ? r.kind || "letter" : f.kind || "letter";
  if (type === "digital" && r) f.hint = r.hint || "";
  return f;
}
// Save one form. Returns "" or what is wrong (shown above the Save button).
async function lgFormSave(type, id) {
  const F = LG_FORMS[type], f = LG.f, D = lgD(); if (!F) return "This form isn't here any more.";
  const shown = lgFieldsOf(type, f);
  for (const [k, label, kind, o = {}] of shown) {
    if (o.req && !lgT(f[k])) return `Please fill in: ${label}.`;
    if ((kind === "t" || kind === "a" || kind === "p") && LG_SECRET_FORMS.test(type) && !o.mask) { const why = lgSecret(f[k]); if (why) return why; }
    if (o.mask) { const why = lgSecret(f[k]); if (why && !/^[^\s@]+(@[^\s@]+)?$/.test(lgT(f[k]))) return why; if (/\b(pass(word)?|pin)\b/i.test(f[k])) return "Only the account name or email goes here. Never a password."; }
    if (kind === "d" && f[k] && !lgIsD(f[k])) return `${label}: pick a date.`;
  }
  if (type === "ben") { const s = Number(String(f.share).replace("%", "")); if (!isFinite(s) || s < 0 || s > 100) return "The share is a percent from 0 to 100, for this one asset or policy."; if (f.asset === "other" && !lgT(f.label)) return "Type the name of the account or policy."; }
  if (type === "mem" && !id && !LG.pend.file && !lgT(f.t)) return "Pick a photo or a video, or give the memory a title.";
  if (type === "letter" && f.kind === "video" && !id && !LG.pend.file) return "Record or pick the video first.";
  let r = lgRecord(type, id), isNew = false;
  if (!r) { r = { id: uid(), at: Date.now() }; isNew = true; }
  const oldFiles = {};
  for (const [k, , kind, o = {}] of F.fields) {
    if (!shown.some(x => x[0] === k)) { if (kind !== "f" && !(o && o.alt) && r[k] !== undefined && !shown.some(x => x[0] === k)) delete r[k]; continue; }
    const v = f[k];
    if (kind === "f") { if (LG.pend[k] === null) { oldFiles[k] = r[k]; r[k] = ""; if (k === "pic") r.th = ""; } else if (LG.pend[k]) { oldFiles[k] = r[k]; try { r[k] = await lgFilePut(LG.pend[k], LG.pend[k].name); } catch (e) { return "This phone has no room for that file, or this is a private window."; } if (/^image\//.test(LG.pend[k].type)) r.th = await lgThumb(LG.pend[k]).catch(() => ""); else if (/^video\//.test(LG.pend[k].type)) { r.th = await lgVidThumb(LG.pend[k]).catch(() => ""); r.kind = type === "mem" ? "video" : r.kind; } if (type === "mem" && /^image\//.test(LG.pend[k].type)) r.kind = "photo"; if (type === "mem" && !lgIsD(f.d) && LG.pend[k].lastModified) f.d = ymd(new Date(LG.pend[k].lastModified)); } continue; }
    if (kind === "c") r[k] = !!v; else if (kind === "ms") r[k] = Array.isArray(v) ? v.slice() : []; else if (kind === "m") r[k] = lgNum(v); else if (kind === "n") r[k] = Math.min(100, Math.max(0, Number(String(v).replace("%", "")) || 0));
    else if (kind === "a") r[k] = lgLong(v, o.max || 8000); else if (kind === "s") r[k] = String(v || ""); else r[k] = lgT(v, o.max || 200);
  }
  if (type === "asset" && r.type !== "insurance") delete r.cash;
  if (type === "asset" || type === "debt") r.ref = lgLast4(r.ref);
  if (type === "digital") r.hint = lgMask(r.hint);
  if (type === "person") r.gen = Number(r.gen) || 4;
  if (type === "letter") { r.kind = f.kind === "video" ? "video" : "letter"; r.ed = today(); if (r.st === "done" && !r.stored) r.stored = today(); if (r.st !== "done") r.stored = ""; }
  if (type === "mem") { if (r.album === "new") { const t = lgT(f.newalbum, 60); if (t) { const al = D.albums.find(a => a.t.toLowerCase() === t.toLowerCase()) || { id: uid(), t }; if (!D.albums.includes(al)) D.albums.push(al); r.album = al.id; } else r.album = ""; } delete r.newalbum; if (!r.kind) r.kind = "photo"; if (!r.t) r.t = r.kind === "video" ? "A video" : "A photo"; }
  if (type === "wish") return "";
  if (F.one) Object.assign(D.me, r); else if (isNew) D[F.list].push(r);
  if (type === "trusted") lgLog(isNew ? `You added ${r.n} to your trusted contacts (${lgSecsWords(r.secs)})` : `You changed what ${r.n} would see (${lgSecsWords(r.secs)})`);
  Object.values(oldFiles).forEach(x => lgFileDel(x)); LG.pend = {};
  await lgSave(); return "";
}
const lgSecsWords = s => (s || []).length ? s.map(k => lgPick(LG_SECS, k)).join(", ") : "nothing";
function lgLog(t) { const D = lgD(); D.log = D.log.concat({ at: Date.now(), t: lgT(t, 200) }).slice(-120); }
// Small pictures for lists, made on this phone. The full photo stays in the files store.
function lgThumb(file, w = 360) { return new Promise((ok, no) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { try { const s = Math.min(1, w / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.naturalWidth * s)); c.height = Math.max(1, Math.round(im.naturalHeight * s)); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL("image/jpeg", .78)); } catch (e) { no(e); } finally { URL.revokeObjectURL(u); } }; im.onerror = () => { URL.revokeObjectURL(u); no(new Error("img")); }; im.src = u; }); }
function lgVidThumb(file, w = 360) { return new Promise((ok, no) => { const u = URL.createObjectURL(file), v = document.createElement("video"); let done = false; const end = (x, e) => { if (done) return; done = true; URL.revokeObjectURL(u); x ? ok(x) : no(e || new Error("video")); };
  v.muted = true; v.playsInline = true; v.preload = "auto"; v.onloadeddata = () => { try { v.currentTime = Math.min(1, (v.duration || 2) / 3); } catch (e) { end("", e); } };
  v.onseeked = () => { try { const s = Math.min(1, w / Math.max(v.videoWidth || w, v.videoHeight || w)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round((v.videoWidth || w) * s)); c.height = Math.max(1, Math.round((v.videoHeight || w * .56) * s)); c.getContext("2d").drawImage(v, 0, 0, c.width, c.height); end(c.toDataURL("image/jpeg", .75)); } catch (e) { end("", e); } };
  v.onerror = () => end("", new Error("video")); setTimeout(() => end("", new Error("slow")), 6000); v.src = u; }); }
function lgDelete(type, id) {
  const F = LG_FORMS[type], D = lgD(); if (!F || F.one) return; const r = D[F.list].find(x => x.id === id); if (!r) return;
  D[F.list] = D[F.list].filter(x => x !== r); ["pic", "file", "audio"].forEach(k => r[k] && lgFileDel(r[k]));
  if (type === "asset") D.bens.forEach(b => { if (b.asset === id) { b.label = b.label || r.n; b.asset = "other"; } });
  if (type === "album") D.mems.forEach(m => { if (m.album === id) m.album = ""; });
  if (type === "person") D.events.forEach(e => { if (e.who === id) e.who = ""; });
  if (type === "trusted") lgLog(`You took ${r.n} off your trusted contacts`);
  if (D.set.hero === id) D.set.hero = "";
  lgSave();
}

// ------------------------------------------------------------ 8. moving around: one step of the phone's Back for every page and popup
const LG_PRIVATE = /^(assets|bens|docs|doc|digital|letters|letter|trusted|packet|alerts|edit:(asset|debt|ben|doc|digital|letter|trusted))$/;   // behind the lock code, when one is set
const lgLocked = () => !!lgD().set.code && !LG.open;
const lgBox = () => document.getElementById("lgApp");
const lgDepth = () => (LG.page === "home" || LG.page === "welcome" || !LG.page ? 0 : Math.max(1, LG.back.length)) + (LG.pop ? 1 : 0);
function lgHist() { const want = lgDepth(), n = LG.hist; if (want === n) return; LG.hist = want; try { if (want > n) for (let i = n + 1; i <= want; i++) history.pushState({ lg: i }, ""); else { LG.skip = 1; history.go(want - n); } } catch (e) { LG.skip = 0; /* the buttons still work */ } }
function lgGo(page, arg = "", swap) {
  if (typeof LG_P === "undefined" || !LG_P[page]) page = "home"; if (LG.pop) LG.pop = null;
  const here = [LG.page, LG.arg], i = LG.back.findIndex(b => b[0] === page && b[1] === String(arg));
  if (page === "home") LG.back = []; else if (i >= 0) LG.back.length = i; else if (!swap && LG.page && LG.page !== "lock" && (here[0] !== page || here[1] !== String(arg))) LG.back.push(here); if (LG.back.length > 20) LG.back.shift();
  if (LG.form !== `${page}:${arg || ""}`) { LG.form = ""; if (page !== "edit") LG.pend = {}; } LG.page = page; LG.arg = String(arg || ""); LG.err = ""; LG.zoom = 1;
  lgRender(true); lgHist(); scrollTo(0, 0); const h = lgBox() && lgBox().querySelector("h1"); if (h) { h.tabIndex = -1; try { h.focus({ preventScroll: true }); } catch (e) { /* old phone */ } }
}
function lgBack() { const b = LG.back.pop(); if (b) { const keep = LG.back.slice(); lgGo(b[0], b[1], true); LG.back = b[0] === "home" ? [] : keep; } else lgGo(lgD().set.hi ? "home" : "welcome"); }
function lgPop(k, o = {}) { if (k === null) LG.pop = null; else LG.pop = { k, ...o }; lgRender(true); lgHist(); const h = lgBox() && lgBox().querySelector(".lg-sheet h2"); if (k && h) { h.tabIndex = -1; try { h.focus({ preventScroll: true }); } catch (e) { /* old phone */ } } }
if (typeof window !== "undefined" && typeof MODE !== "undefined" && MODE === "legacy") {
  window.addEventListener("popstate", e => {
    const n = Number(e.state && e.state.lg) || 0; if (n === LG.hist) { LG.skip = 0; return; }        // our own step, or another layer's (Settings, Your AI)
    const ours = LG.skip || n > LG.hist; LG.skip = 0; LG.hist = n; if (ours) return lgHist(); if (LG.pop) lgPop(null); else lgBack(); });
  document.addEventListener("keydown", e => { if (e.key !== "Escape" || !LG.ok || document.querySelector("#sheet:not(.hidden), dialog[open]")) return; if (LG.pop) { e.preventDefault(); history.back(); } else if (LG.page && LG.page !== "home" && LG.page !== "welcome") { e.preventDefault(); history.back(); } });   // Escape = the phone's Back
  document.addEventListener("visibilitychange", () => { if (document.hidden) LG.hidAt = Date.now(); else if (LG.open && lgD().set.code && Date.now() - LG.hidAt > 120000) { LG.open = false; if (LG_PRIVATE.test(LG.page)) lgRender(true); } });   // locks again after 2 minutes away
}
const lgEdit = (type, id = "new", preset = "") => { const arg = `${type}:${id}${preset ? ":" + preset : ""}`; LG.f = lgFormFill(type, id === "new" ? "" : id, preset); LG.pend = {}; LG.form = `edit:${arg}`; lgGo("edit", arg); };

// ------------------------------------------------------------ 9. drawing (the pages are in legacypages.js)
function lgLook() {
  const r = document.documentElement, S2 = lgD().set; if (S2.contrast === "high") r.dataset.lghi = ""; else delete r.dataset.lghi; if (S2.motion) r.dataset.lgcalm = ""; else delete r.dataset.lgcalm;
  document.body.classList.add("lgapp"); const m = document.getElementById("themeColor"); if (m) m.content = "#163a2a";
}
function lgRender(force) {
  if (typeof LG_P === "undefined") return; let box = lgBox();
  if (!box) { box = document.createElement("div"); box.id = "lgApp"; (document.getElementById("cards") || document.body.lastElementChild).after(box); box.addEventListener("click", lgTap); box.addEventListener("input", lgType); box.addEventListener("change", lgType); box.addEventListener("keydown", lgKey); lgLoad(); }
  lgLook();
  if (!LG.ok) { if (!box.innerHTML) box.innerHTML = `<main class="lg-main"><p class="lg-wait">Opening your records…</p></main>`; return; }
  if (!LG.page) { try { LG.hist = Number(history.state && history.state.lg) || 0; } catch (e) { LG.hist = 0; } LG.page = lgD().set.hi ? "home" : "welcome"; }
  if (!lgD().set.hi && LG.page !== "welcome" && LG.page !== "help") { LG.page = "welcome"; LG.arg = ""; LG.back = []; LG.pop = null; }
  const a = document.activeElement; if (!force && a && box.contains(a) && a.matches("input, textarea, select")) return;          // never empty a half-typed box
  const key = LG.page === "edit" ? "edit:" + LG.arg.split(":")[0] : LG.page, p = LG_PRIVATE.test(key) && lgLocked() ? "lock" : LG.page;
  if (p === "edit" && LG.form !== `edit:${LG.arg}`) { const [t, id, pre] = LG.arg.split(":"); LG.f = lgFormFill(t, id === "new" ? "" : id, pre); LG.form = `edit:${LG.arg}`; }
  let body; try { body = (LG_P[p] || LG_P.home)(LG.arg); } catch (e) { console.warn("Legacy Hub page", p, e); body = LG_P.home(""); }
  const tabs = lgD().set.hi && p !== "lock" && p !== "welcome" ? lgTabs(p) : "";
  const html = `<main class="lg-main"${LG.pop ? ' inert aria-hidden="true"' : ""}><section class="lg-s lg-p-${p}">${body}</section></main>${tabs}${LG.pop ? `<section class="lg-pop"><div class="lg-sheet" role="dialog" aria-modal="true" aria-label="${esc(lgPopName(LG.pop.k))}">${lgPopHtml(LG.pop)}</div></section>` : ""}`;
  lgHist(); if (html === LG.html) return; const k = a && box.contains(a) ? a.dataset.lggo || a.dataset.lgact || a.id : "", y = scrollY; LG.html = html; box.innerHTML = html;
  box.querySelectorAll("[data-lgf]").forEach(e => { const v = LG.f[e.dataset.lgf]; if (e.type === "checkbox") { if (e.dataset.lgv) e.checked = Array.isArray(v) && v.includes(e.dataset.lgv); else e.checked = !!v; } else if (v !== undefined && e.value !== v && e.type !== "file") e.value = v; });
  if (k) { const e = [...box.querySelectorAll("button, [id]")].find(x => x.dataset.lggo === k || x.dataset.lgact === k || x.id === k); if (e) try { e.focus({ preventScroll: true }); } catch (x) { /* gone */ } }
  scrollTo(0, y); lgPaint(box); document.body.classList.toggle("lg-lockscroll", !!LG.pop);
  if (window.appSend && box.querySelector("[data-appsend]")) try { appSend.scan(box); } catch (e) { /* the list comes next time */ }
  if (window.voiceFill && voiceFill.scan) try { voiceFill.scan(); } catch (e) { /* mics come with the next draw */ }
}
// Pictures, videos and sound come from the files store after the page is drawn
function lgPaint(box) {
  box.querySelectorAll("[data-lgsrc]").forEach(async el => { const id = el.dataset.lgsrc; el.removeAttribute("data-lgsrc"); const u = await lgFileUrl(id); if (!u) { el.classList.add("lg-gone"); return; } if (el.tagName === "A") el.href = u; else el.src = u; });
}
function lgType(e) {
  const t = e.target, k = t.dataset && t.dataset.lgf; if (!k) return;
  if (t.type === "file") { const file = t.files && t.files[0]; if (!file) return; if (k === "__import") { lgImport(file); t.value = ""; return; } if (t.dataset.lgmulti) { lgAddMany([...t.files]); t.value = ""; return; } LG.pend[k] = file; lgRender(true); return; }
  if (t.type === "checkbox") { if (t.dataset.lgv) { const L = Array.isArray(LG.f[k]) ? LG.f[k] : (LG.f[k] = []); if (t.checked && !L.includes(t.dataset.lgv)) L.push(t.dataset.lgv); if (!t.checked) LG.f[k] = L.filter(x => x !== t.dataset.lgv); } else LG.f[k] = t.checked; }
  else LG.f[k] = t.value;
  if (t.tagName === "SELECT" || t.type === "checkbox") { if (LG.page === "edit") lgRender(true); else if (LG.page === "packet") lgRender(true); }
  if (t.hasAttribute("data-lghint")) lgHints(t);
  const live = document.getElementById("lgLive"); if (live && t.dataset.lgmask === undefined && (t.tagName === "TEXTAREA" || t.type === "text" || t.type === "search")) { const w = lgSecret(t.value); live.textContent = w; live.hidden = !w; }   // warns while typing; Save refuses it
  if (t.dataset.lgmask !== undefined) { const p = document.getElementById("lgMaskSay"); if (p) p.textContent = t.value.trim() ? `Kept as: ${lgMask(t.value)}` : "Only the first letters are kept."; }
}
function lgKey(e) { const t = e.target; if (e.key !== "Enter" || !t.dataset || !t.dataset.lgenter || t.tagName === "TEXTAREA") return; e.preventDefault(); const f = LG_ACT[t.dataset.lgenter]; if (f) f(""); }
// Hints as you type: pages and the person's own records. Never the money or a beneficiary's share.
const LG_IDX = [["Family tree", "family", "people relatives tree", "Page"], ["My life story", "story", "chapters biography", "Page"], ["Family memories", "memories", "photos videos albums", "Page"],
  ["Assets & property", "assets", "money home accounts debts", "Page"], ["Beneficiary records", "bens", "who gets", "Page"], ["Document vault", "docs", "papers will trust deed insurance", "Page"],
  ["Digital legacy", "digital", "online accounts email social", "Page"], ["Final wishes", "wishes", "funeral memorial music", "Page"], ["Letters & videos", "letters", "messages loved ones", "Page"],
  ["Trusted access", "trusted", "people who can see", "Page"], ["Estate checklist", "checklist", "steps to do", "Page"], ["Legacy assistant", "assistant", "ask help ai", "Page"], ["Make a packet to print or send", "packet", "print pdf give", "Page"],
  ["Membership", "membership", "plan", "Page"], ["Settings", "settings", "text size lock privacy", "Page"], ["Privacy and your copy", "privacy", "save a copy erase export", "Page"], ["Help", "help", "questions", "Page"], ["What needs a look", "alerts", "reminders review", "Page"]];
function lgIndex() {
  const D = lgD(), lk = lgLocked(), r = (L, kind, go, sub) => lk && /^(Asset|Document|Online account|Letter|Trusted contact)$/.test(typeof kind === "string" ? kind : "Letter") ? [] : L.map(x => [x.t || x.n || x.s || "", go(x), sub ? sub(x) : "", kind]);
  return LG_IDX.concat(r(D.people, "Family", x => `person:${x.id}`, x => x.rel), r(D.chapters, "Life story", x => `chapter:${x.id}`), r(D.mems.filter(m => m.t), "Memory", x => `mem:${x.id}`, x => lgYear(x.d)), r(D.events, "Milestone", () => "family", x => lgDay(x.d)),
    r(D.assets, "Asset", () => "assets", x => lgPick(LG_ATYPES, x.type)), r(D.docs, "Document", x => `doc:${x.id}`, x => lgPick(LG_DCATS, x.cat)), r(D.digital, "Online account", () => "digital", x => lgPick(LG_KINDS, x.kind)),
    r(D.letters, "Letter", x => `letter:${x.id}`, x => x.to), r(D.trusted, "Trusted contact", () => "trusted", x => x.rel), r(D.notes, "Note", x => `edit:note:${x.id}`), LG_WISH.filter(([k]) => lgT(D.wishes[k].text)).map(w => [w[1], `wish:${w[0]}`, "final wishes", "Wish"]));
}
function lgHints(inp) {
  const s = inp.closest(".lg-search"), ul = s && s.querySelector(".lg-hints"); if (!ul) return; const q = inp.value.trim().toLowerCase(); if (q.length < 2) { ul.innerHTML = ""; return; }
  const L = lgIndex().filter(x => (x[0] + " " + x[2]).toLowerCase().includes(q)).slice(0, 8);
  ul.innerHTML = L.length ? L.map(([t, go, sub, kind]) => { const i = t.toLowerCase().indexOf(q), h = i < 0 ? esc(t) : `${esc(t.slice(0, i))}<mark>${esc(t.slice(i, i + q.length))}</mark>${esc(t.slice(i + q.length))}`; return `<li><button type="button" data-lggo="${esc(go)}"><span class="t">${h}${sub ? `<small>${esc(sub)}</small>` : ""}</span><em>${esc(kind)}</em></button></li>`; }).join("")
    : `<li class="none">Nothing called that yet.</li>`;
}

// ------------------------------------------------------------ 10. the things a person can do
async function lgAddMany(files) {                                                  // Add memories: several photos and videos at once
  const D = lgD(); let n = 0; lgSay(`Adding ${lgPlural(files.length, "file")}…`);
  for (const f of files.slice(0, 60)) { if (!/^(image|video)\//.test(f.type)) continue;
    try { const id = await lgFilePut(f, f.name), vid = /^video\//.test(f.type), th = await (vid ? lgVidThumb(f) : lgThumb(f)).catch(() => "");
      D.mems.push({ id: uid(), file: id, th, kind: vid ? "video" : "photo", t: lgT(f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "), 100) || (vid ? "A video" : "A photo"), d: f.lastModified ? ymd(new Date(f.lastModified)) : today(), album: LG.tab.startsWith("al:") ? LG.tab.slice(3) : "", fav: false, at: Date.now() }); n++; }
    catch (e) { lgSay("This phone has no room for more. Some were not added."); break; } }
  await lgSave(); lgRender(true); if (n) lgSay(`Added ${lgPlural(n, "memory", "memories")}. Tap one to give it a title.`);
}
function lgShareText(title, text, url) {
  try { if (navigator.share) return navigator.share(url ? { title, text, url } : { title, text }).catch(() => {}); } catch (e) { /* no share menu */ }
  try { navigator.clipboard.writeText(url ? `${text} ${url}` : text); lgSay("Copied. Paste it in a message."); } catch (e) { lgSay("This phone can't share from here."); }
}
function lgCode(s) { let h = 5381; for (const c of String(s)) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return "h" + h.toString(36); }
async function lgExport() {                                                         // Save a copy: one file with every record, and the files when they fit
  if (lgLocked()) { lgSay("Enter your lock code first."); return lgGo("lock"); }
  const D = JSON.parse(JSON.stringify(lgD())), files = {}, skipped = []; let size = 0;
  const ids = []; ["people", "events", "chapters", "mems", "assets", "docs", "letters", "trusted"].forEach(k => D[k].forEach(x => ["pic", "file", "audio"].forEach(f => x[f] && ids.push(x[f])))); if (D.me.pic) ids.push(D.me.pic);
  for (const id of [...new Set(ids)]) { const r = await lgFileGet(id); if (!r) continue; if (size + r.size > 60e6) { skipped.push(r.name); continue; } size += r.size;
    files[id] = { name: r.name, type: r.type, data: await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = () => ok(""); fr.readAsDataURL(r.blob); }) }; }
  const body = JSON.stringify({ app: "legacyhub", kind: "legacy-copy", v: typeof VERSION !== "undefined" ? VERSION : "", savedAt: new Date().toISOString(), legacy: D, files }), a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([body], { type: "application/json" })); a.download = `legacy-hub-copy-${today()}.json`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  lgSay(skipped.length ? `Copy saved. ${lgPlural(skipped.length, "large file")} didn't fit in it: save those one by one.` : "Copy saved on this phone. Keep it somewhere safe; anyone who opens it can read it.");
}
function lgImport(file) {
  const fr = new FileReader();
  fr.onload = async () => { let j; try { j = JSON.parse(fr.result); } catch (e) { return lgSay("That file isn't a Legacy Hub copy."); }
    if (!j || j.app !== "legacyhub" || !j.legacy) return lgSay("That file isn't a Legacy Hub copy.");
    const D = lgNorm(j.legacy), map = {};
    for (const [id, f] of Object.entries(lgO(j.files))) { try { const b = await (await fetch(f.data)).blob(); map[id] = await lgFilePut(new File([b], f.name || "file", { type: f.type || b.type }), f.name); } catch (e) { /* that one file stays out */ } }
    const fix = x => ["pic", "file", "audio"].forEach(k => { if (x[k]) x[k] = map[x[k]] || ""; });
    ["people", "events", "chapters", "mems", "assets", "docs", "letters", "trusted"].forEach(k => D[k].forEach(fix)); fix(D.me);
    const old = lgD(); ["people", "events", "chapters", "mems", "assets", "docs", "letters", "trusted"].forEach(k => old[k].forEach(x => ["pic", "file", "audio"].forEach(f => x[f] && lgFileDel(x[f])))); if (old.me.pic) lgFileDel(old.me.pic);
    D.set.hi = true; LG.D = D; await lgSave(); LG.pop = null; lgGo("home"); lgSay("Your copy is back on this phone."); };
  fr.readAsText(file);
}
function lgErase() { if (typeof eraseAll !== "function") return; try { ERASE_ARMED = Date.now(); } catch (e) { /* older engine asks twice */ } LG.pop = null; eraseAll(); setTimeout(() => lgRender(true), 300); }
// The packet: what the person chose, on one page to print, save as a PDF or send themselves. Nothing is sent by the app.
const LG_PACK = [["wishes", "Final wishes"], ["letters", "Letters (the words)"], ["story", "My life story"], ["family", "Family"], ["docs", "Where my documents are"], ["digital", "Online accounts and instructions"], ["assets", "Assets and debts"], ["bens", "Beneficiary records"], ["trusted", "Trusted contacts"], ["checklist", "Checklist"]];
const LG_PACK_MONEY = /^(assets|bens)$/;
function lgPacketText(secs, forWho) {
  const D = lgD(), L = [], H = t => L.push("", t.toUpperCase(), "-".repeat(Math.min(40, t.length))), P = t => L.push(t);
  P(`${D.me.n ? D.me.n + ": " : ""}Legacy Hub packet${forWho ? ` for ${forWho}` : ""}`); P(`Made ${lgDay(today())}. A personal organizer, not a legal document. Wills, trusts, beneficiary forms and directives are what count.`);
  if (secs.includes("wishes")) { H("Final wishes (personal preferences, not legally binding)"); LG_WISH.forEach(([k, t]) => { const x = D.wishes[k]; if (lgT(x.text)) { P(`${t}:`); P(x.text); P(""); } }); }
  if (secs.includes("letters")) { H("Letters"); D.letters.forEach(x => { P(`${x.t}, for ${x.to}${x.when ? `. To be given: ${lgPick(LG_WHEN, x.when).toLowerCase()}${x.whenx ? ", " + x.whenx : ""}` : ""}`); P(x.kind === "video" ? "(A video, saved on my phone in Legacy Hub.)" : x.text || ""); P(""); }); }
  if (secs.includes("story")) { H("My life story"); if (D.me.born || D.me.place) P(`Born ${lgDay(D.me.born) || ""}${D.me.place ? " in " + D.me.place : ""}`); D.chapters.forEach(c => { P(`${c.t}${c.from ? ` (${c.from}${c.to ? "–" + c.to : ""})` : ""}`); P(c.text || ""); P(""); }); }
  if (secs.includes("family")) { H("Family"); D.people.forEach(p => P(`${p.n}${p.rel ? ", " + p.rel : ""}${p.born ? `, born ${lgDay(p.born)}` : ""}${p.died ? `, passed ${lgDay(p.died)}` : ""}${p.tel ? `, phone ${p.tel}` : ""}${p.mail ? `, ${p.mail}` : ""}`)); }
  if (secs.includes("docs")) { H("Where my documents are"); D.docs.forEach(d => P(`${d.t} (${lgPick(LG_DCATS, d.cat)})${d.where ? `: ${d.where}` : ""}${d.file ? ". A copy is in Legacy Hub on my phone." : ""}`)); }
  if (secs.includes("digital")) { H("Online accounts (no passwords are kept anywhere in Legacy Hub)"); D.digital.forEach(x => P(`${x.s}${x.hint ? ` (${x.hint})` : ""}: ${lgPick(LG_TODO, x.todo)}.${x.how ? " " + x.how : ""}${x.rec ? ` Recovery information: ${x.rec}.` : ""}`)); }
  if (secs.includes("assets")) { const T = lgTotals(); H("Assets and debts (my own estimates)"); D.assets.forEach(a => P(`${a.n} (${lgPick(LG_ATYPES, a.type)}): ${a.type === "insurance" ? `death benefit ${lgMoneyRaw(a.value)}, not counted as an asset today${lgNum(a.cash) ? `; cash value ${lgMoneyRaw(a.cash)}` : ""}` : lgMoneyRaw(a.value)}${a.where ? `. Held: ${a.where}` : ""}${a.ref ? `. Ends in ${a.ref}` : ""}`));
    D.debts.forEach(d => P(`Owed: ${d.n} (${lgPick(LG_DTYPES, d.type)}) about ${lgMoneyRaw(d.value)}`)); P(`Estimated assets ${lgMoneyRaw(T.assets)}, debts ${lgMoneyRaw(T.debts)}, estimated net ${lgMoneyRaw(T.net)}.`); }
  if (secs.includes("bens")) { H("Beneficiary records (organizer only: the company's own form decides)"); lgBenGroups().forEach(g => { P(`${g.name}:`); g.rows.forEach(b => P(`  ${b.who}${b.rel ? ", " + b.rel : ""}: ${b.role === "cont" ? "contingent" : "primary"}, ${b.share}% of this one${b.ok ? ", confirmed" : ", not confirmed yet"}`)); }); }
  if (secs.includes("trusted")) { H("Trusted contacts"); D.trusted.forEach(t => P(`${t.n}${t.rel ? ", " + t.rel : ""}${t.tel ? `, ${t.tel}` : ""}${t.mail ? `, ${t.mail}` : ""}`)); }
  if (secs.includes("checklist")) { H("Checklist"); D.checks.forEach(c => P(`[${c.st === "done" ? "x" : " "}] ${c.t}`)); }
  return L.join("\n");
}
function lgPrint(title, text) {
  let el = document.getElementById("lgPrint"); if (!el) { el = document.createElement("div"); el.id = "lgPrint"; document.body.appendChild(el); }
  el.innerHTML = `<h1>${esc(title)}</h1><pre>${esc(text)}</pre>`; document.body.classList.add("lg-printing");
  const done = () => { document.body.classList.remove("lg-printing"); removeEventListener("afterprint", done); }; addEventListener("afterprint", done); setTimeout(() => { try { print(); } catch (e) { done(); } }, 60); setTimeout(done, 60000);
}
// The Legacy Assistant: its own lead, the person's counts, and only the one item they chose. Never a file.
async function lgAsk(q) {
  q = lgT(q, 600); if (!q || LG.busy === "ask") return; const why = lgSecret(q); if (why) { LG.err = why; return lgRender(true); }
  if (typeof aiOn !== "function" || !aiOn()) return lgPop("noai");
  const item = LG.send, row = { q, a: "", item: item ? item.label : "", at: Date.now() }; LG.chat.push(row); LG.busy = "ask"; LG.f.ask = ""; LG.err = ""; lgRender(true);
  const lead = "(Asked in Legacy Hub, an organizer for family history, personal records and estate organization. Answer in short, plain sentences, with numbered steps where they help. You are not a lawyer, a tax adviser or a financial adviser: never give legal, tax or investment advice, never write a will, trust, directive or other legal document, never say a paper is valid, binding or enough; for those, say to talk with a qualified lawyer or adviser. Never ask for, repeat or store passwords, PINs, recovery codes or account numbers. Use only the 'legacy' section below and the one item in it, if there is one. Say plainly when something isn't there.) ";
  try { const j = await aiCall("ask", `QUESTION: ${lead}${q}\n\nMY LEGACY HUB (JSON):\n${JSON.stringify({ legacy: lgContext() })}`); row.a = lgLong(j && j.text, 6000) || "I couldn't find an answer to that."; }
  catch (e) { row.a = `⚠️ ${(typeof aiSaid === "function" && aiSaid(e)) || "Couldn't reach the helper right now. Try again in a minute."}`; row.err = 1; }
  LG.send = null; LG.busy = ""; LG.chat = LG.chat.slice(-12); lgRender(true);
}
function lgItemsToSend() {                                                         // what the person may choose to send, one at a time
  const D = lgD(), L = [];
  D.chapters.forEach(c => L.push({ k: `ch:${c.id}`, label: `Life story: ${c.t}`, text: `Life story chapter "${c.t}"${c.from ? ` (${c.from}${c.to ? "-" + c.to : ""})` : ""}: ${lgLong(c.text, 1500)}` }));
  LG_WISH.forEach(([k, t]) => { const x = D.wishes[k]; if (lgT(x.text)) L.push({ k: `w:${k}`, label: `Final wishes: ${t}`, text: `My final wishes, ${t} (personal preferences): ${lgLong(x.text, 1500)}` }); });
  D.docs.forEach(d => L.push({ k: `d:${d.id}`, label: `Document: ${d.t}`, text: `A document I keep: "${d.t}", category ${lgPick(LG_DCATS, d.cat)}${d.rev ? `, last reviewed ${lgDay(d.rev)}` : ""}${d.exp ? `, expires ${lgDay(d.exp)}` : ""}. (Its file is not sent.)` }));
  D.assets.forEach(a => L.push({ k: `a:${a.id}`, label: `Asset: ${a.n}`, text: `An asset: "${a.n}", type ${lgPick(LG_ATYPES, a.type)}, owned ${lgPick(LG_OWN, a.owner).toLowerCase() || "(not said)"}, ${a.type === "insurance" ? `life insurance with a death benefit of ${lgMoneyRaw(a.value)} (not an asset today)` : `estimated at ${lgMoneyRaw(a.value)}`}.` }));
  lgBenGroups().forEach(g => L.push({ k: `b:${g.key}`, label: `Beneficiaries: ${g.name}`, text: `Beneficiary records for "${g.name}" (one asset or policy): ${g.rows.map(b => `${b.role === "cont" ? "contingent" : "primary"} ${b.share}%${b.ok ? " confirmed" : " not confirmed"}`).join("; ")}. ${lgShareWords(g)}.` }));
  D.digital.forEach(x => L.push({ k: `g:${x.id}`, label: `Online account: ${x.s}`, text: `An online account: ${x.s} (${lgPick(LG_KINDS, x.kind)}). What should happen: ${lgPick(LG_TODO, x.todo)}. ${lgLong(x.how, 600)}` }));
  D.checks.forEach(c => L.push({ k: `c:${c.id}`, label: `Checklist: ${c.t}`, text: `A checklist step: "${c.t}", ${c.st === "done" ? "done" : c.st === "doing" ? "in progress" : "not started"}.` }));
  return L;
}
const LG_ACT = {
  close: () => lgPop(null), pop: v => { const [k, ...r] = v.split("|"); lgPop(k, { v: r.join("|") }); }, back: () => lgBack(),
  start: () => { const D = lgD(), n = lgT(LG.f.myname, 80); if (lgSecret(n)) return lgSay("Just your name, please."); if (n) D.me.n = n; D.set.hi = true; lgSave(); if (n && !S.name) { S.name = n.split(" ")[0]; save(); } LG.back = []; lgGo("home"); lgSay("Welcome. Everything you add stays on this phone."); },
  edit: v => { const [t, id, pre] = v.split(":"); if (LG_FORMS[t]) lgEdit(t, id || "new", pre || ""); },
  save: async v => { const [t, id] = v.split(":"); LG.err = ""; const why = await lgFormSave(t, id === "new" ? "" : id); if (why) { LG.err = why; lgRender(true); const e = lgBox() && lgBox().querySelector(".lg-err"); if (e) e.scrollIntoView({ block: "center" }); return; }
    LG.form = ""; lgSay("Saved"); const after = LG_FORMS[t].after; if (LG.back.length && LG.back[LG.back.length - 1][0] !== "edit") lgBack(); else lgGo(after, "", true); },
  del: v => { const [t, id] = v.split(":"); lgPop("del", { v: `${t}:${id}` }); },
  delyes: v => { const [t, id] = v.split(":"); lgDelete(t, id); LG.pop = null; LG.form = ""; lgSay("Deleted"); const after = LG_FORMS[t].after; if (LG.back.length && !/^(edit|person|chapter|mem|doc|letter)$/.test(LG.back[LG.back.length - 1][0])) lgBack(); else lgGo(after, "", true); },
  unfile: v => { LG.pend[v] = null; lgRender(true); }, cancel: () => { LG.pend = {}; LG.form = ""; lgBack(); },
  ftab: v => { LG.tab = v || "all"; lgRender(true); }, hero: v => { lgD().set.hero = v; lgSave(); lgSay("That picture is now on Home."); lgRender(true); }, nohero: () => { lgD().set.hero = ""; lgSave(); lgRender(true); },
  fav: v => { const m = lgD().mems.find(x => x.id === v); if (!m) return; m.fav = !m.fav; lgSave(); lgRender(true); },
  zoom: v => { LG.zoom = Math.min(4, Math.max(1, LG.zoom + (v === "in" ? .5 : -.5))); const im = lgBox() && lgBox().querySelector(".lg-view img, .lg-view video"); if (im) im.style.transform = `scale(${LG.zoom})`; },
  skip: v => { const vd = lgBox() && lgBox().querySelector(".lg-view video"); if (vd) vd.currentTime = Math.max(0, vd.currentTime + Number(v || 0)); },
  full: () => { const vd = lgBox() && lgBox().querySelector(".lg-view video, .lg-view img"); if (!vd) return; try { (vd.requestFullscreen || vd.webkitRequestFullscreen || vd.webkitEnterFullscreen).call(vd); } catch (e) { lgSay("This phone can't go full screen here."); } },
  check: v => { const c = lgD().checks.find(x => x.id === v); if (!c) return; c.st = c.st === "done" ? "todo" : "done"; lgSave(); lgRender(true); },
  wish: async v => { const D = lgD(), x = D.wishes[v]; if (!x) return; const t = lgLong(LG.f.wish, 6000), why = lgSecret(t); if (why) { LG.err = why; return lgRender(true); } x.text = t; x.rev = today(); x.done = !!LG.f.wdone && !!lgT(t); await lgSave(); LG.form = ""; lgSay("Saved"); lgBack(); },
  benok: v => { const b = lgD().bens.find(x => x.id === v); if (!b) return; b.ok = true; b.rev = today(); lgSave(); lgSay("Marked as confirmed with the company."); lgRender(true); },
  docrev: v => { const d = lgD().docs.find(x => x.id === v); if (!d) return; d.rev = today(); d.st = "current"; d.due = addDays(today(), 365); lgSave(); lgSay(`Reviewed. Next review: ${lgDay(d.due)}.`); lgRender(true); },
  fopen: async v => { const r = await lgFileGet(v); if (!r) return lgSay("That file isn't on this phone any more."); const u = await lgFileUrl(v); const a = document.createElement("a"); a.href = u; a.target = "_blank"; a.rel = "noopener"; if (!/^(image|video|audio)\/|pdf/.test(r.type)) a.download = r.name; document.body.appendChild(a); a.click(); a.remove(); },
  fsave: async v => { const r = await lgFileGet(v); if (!r) return lgSay("That file isn't on this phone any more."); const a = document.createElement("a"); a.href = await lgFileUrl(v); a.download = r.name || "legacy-file"; document.body.appendChild(a); a.click(); a.remove(); },
  rmsec: v => { const [tid, sec] = v.split("|"), t = lgD().trusted.find(x => x.id === tid); if (!t) return; const on = t.secs.includes(sec); t.secs = on ? t.secs.filter(s => s !== sec) : t.secs.concat(sec); lgLog(`${on ? "Took away" : "Added"} ${lgPick(LG_SECS, sec)} for ${t.n}`); lgSave(); lgRender(true); },
  revoke: v => { const t = lgD().trusted.find(x => x.id === v); if (!t) return; t.secs = []; lgLog(`You took away everything for ${t.n}`); lgSave(); lgSay(`${t.n} is still on your list, with nothing ticked.`); lgRender(true); },
  // the packet
  pkt: () => { const secs = LG_PACK.map(x => x[0]).filter(k => LG.f["pk_" + k]); if (!secs.length) return lgSay("Tick at least one thing for the packet."); if (secs.some(k => LG_PACK_MONEY.test(k)) && !LG.f.pkok) return lgPop("pktmoney"); lgPrint(`Legacy Hub packet${LG.f.pkfor ? " for " + LG.f.pkfor : ""}`, lgPacketText(secs, lgT(LG.f.pkfor, 60))); },
  pktshare: () => { const secs = LG_PACK.map(x => x[0]).filter(k => LG.f["pk_" + k]); if (!secs.length) return lgSay("Tick at least one thing for the packet."); if (secs.some(k => LG_PACK_MONEY.test(k)) && !LG.f.pkok) return lgPop("pktmoney"); lgShareText("Legacy Hub packet", lgPacketText(secs, lgT(LG.f.pkfor, 60))); },
  pktok: () => { LG.f.pkok = true; LG.pop = null; lgRender(true); lgSay("Okay. Now make the packet."); },
  pktfor: v => { const t = lgD().trusted.find(x => x.id === v); LG_PACK.forEach(([k]) => { LG.f["pk_" + k] = t ? (k === "checklist" ? false : k === "trusted" ? true : t.secs.includes(k === "story" ? "story" : k)) : false; }); LG.f.pkfor = t ? t.n : ""; LG.f.pkok = false; lgGo("packet"); },
  wishprint: () => lgPrint("My final wishes", lgPacketText(["wishes"], "")),
  // the assistant
  ask: () => lgAsk(LG.f.ask), qtask: v => { LG.f.ask = v; lgRender(true); const i = document.getElementById("lg_ask"); if (i) i.focus(); }, newchat: () => { LG.chat = []; LG.send = null; LG.err = ""; lgRender(true); },
  pick: v => { const it = lgItemsToSend().find(x => x.k === v); if (!it) return; LG.send = it; LG.pop = null; lgRender(true); }, unpick: () => { LG.send = null; lgRender(true); }, ai: () => { LG.pop = null; lgRender(true); if (typeof yaGo === "function") yaGo(); },
  // settings
  hide: () => { const D = lgD(); D.set.hide = !D.set.hide; lgSave(); lgRender(true); }, remind: () => { const D = lgD(); D.set.remind = !D.set.remind; lgSave(); lgRender(true); },
  contrast: v => { lgD().set.contrast = v === "high" ? "high" : ""; lgSave(); lgRender(true); }, motion: () => { const D = lgD(); D.set.motion = !D.set.motion; lgSave(); lgRender(true); },
  size: v => { if (typeof textSizeSet === "function") textSizeSet(v); lgRender(true); lgSay(`Text size: ${v === "max" ? "Biggest" : v === "big" ? "Big" : "Regular"}`); },
  setcode: () => { if (lgLocked()) return lgGo("lock"); const a = String(LG.f.code1 || "").replace(/\D/g, ""), b = String(LG.f.code2 || "").replace(/\D/g, ""); if (a.length < 4) return lgSay("Use 4 to 8 numbers."); if (a !== b) return lgSay("The two codes don't match."); lgD().set.code = lgCode(a); LG.open = true; LG.f.code1 = LG.f.code2 = ""; lgSave(); LG.pop = null; lgRender(true); lgSay("Lock on. Private pages ask for the code."); },
  nocode: () => { if (!LG.open) return lgGo("lock"); lgD().set.code = ""; LG.open = false; lgSave(); LG.pop = null; lgRender(true); lgSay("Lock off."); },
  unlock: () => { const c = String(LG.f.code || "").replace(/\D/g, ""); if (lgCode(c) === lgD().set.code) { LG.open = true; LG.f.code = ""; lgRender(true); } else { LG.f.code = ""; LG.err = "That code isn't right."; lgRender(true); } },
  lock: () => { LG.open = false; lgSay("Locked."); lgGo("home"); },
  export: () => lgExport(), importpick: () => { const i = document.getElementById("lgImport"); if (i) i.click(); }, erase: () => lgErase(),
  allsettings: () => { if (typeof openSettings === "function") openSettings(); }, upd: () => { if (typeof updCheckNow === "function") updCheckNow(); },
  tell: v => { if (typeof tellUs === "function") tellUs(v === "idea" ? "idea" : "bug"); }, tool: v => { if (typeof bxOpen === "function") bxOpen(v); }, yourai: () => { if (typeof yaGo === "function") yaGo(); },
  share: () => lgShareText("Legacy Hub", "Legacy Hub: family history, personal records and estate organization, kept on your own phone. From Marvel Corp.", typeof HOME_URL !== "undefined" ? HOME_URL : location.href),
  find: () => { const i = document.getElementById("lg_q"); if (i) lgHints(i); },
  rec: () => lgRecord2(), recstop: () => { if (LG.rec && LG.rec.state === "recording") LG.rec.stop(); },
};
// Record your voice for a chapter (the phone's microphone); a phone that can't gets a file picker instead
async function lgRecord2() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") return lgSay("This phone can't record here. Pick a sound file instead.");
  try { const st = await navigator.mediaDevices.getUserMedia({ audio: true }), parts = [], r = new MediaRecorder(st); LG.rec = r;
    r.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); };
    r.onstop = () => { st.getTracks().forEach(t => t.stop()); const type = r.mimeType || "audio/webm", b = new Blob(parts, { type }); LG.rec = null; if (b.size) { LG.pend.audio = new File([b], `my-story-${today()}.${/mp4|aac|m4a/.test(type) ? "m4a" : "webm"}`, { type }); lgSay("Recorded. Touch Save to keep it."); } lgRender(true); };
    r.start(); lgRender(true); lgSay("Recording… touch Stop when you're done."); }
  catch (e) { LG.rec = null; lgSay("The microphone isn't allowed. You can pick a sound file instead."); lgRender(true); }
}
function lgTap(e) {
  const g = e.target.closest("[data-lggo]"), a = e.target.closest("[data-lgact]");
  if (a && lgBox().contains(a)) { e.preventDefault(); const [k, ...r] = a.dataset.lgact.split(":"), f = LG_ACT[k]; if (f) f(r.join(":")); return; }
  if (g && lgBox().contains(g)) { e.preventDefault(); const [p, ...r] = g.dataset.lggo.split(":"); if (p === "edit") { const [t, id, pre] = r; return lgEdit(t, id || "new", pre || ""); } if (p === "back") return lgBack(); lgGo(p, r.join(":")); return; }
  if (e.target.closest(".lg-pop") && !e.target.closest(".lg-sheet")) lgPop(null);
}
