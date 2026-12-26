/* SAVE AS: emergency.js · LOCATION: C:/MarvelApps/dayhub/emergency.js
 * EMERGENCY HUB - its data, its reminders and calendar dates, the offline summary, search, and what every button does. emergencypages.js draws
 * every page and popup, emergencytiles.css is the look. Loaded only by emergencyhub/index.html (DH_MODE = "emergency"). Built from Scott's 12/21
 * ChatGPT design package "Rescue Red" (C:/MarvelApps/docs/new_apps/from_scott_2026-12-21/emergency_hub/): his package is the go-ahead.
 * THE RULES OF THIS APP (the limits the design sets)
 *  - A household planning organizer, not an emergency service. It never calls, texts or messages anyone, never sends an alert, never reads a
 *    location, never watches anyone, and never says anyone or anywhere is safe. "In an emergency in the U.S., call 911 from your phone."
 *  - Starts empty. Everything is what the person types, kept on this phone (S.em) unless they turn on backup. The design's people and sample
 *    records are made up and never ship. The starter checklist is generic planning tasks, added only when the person picks it.
 *  - Check-ins are notes the person writes. Weather is links to the official sites only (weather.gov, ready.gov, 911.gov), never a feed.
 *  - Checklist progress and supply counts are never a "safety score" or "readiness": they count the person's own tasks and targets.
 *  - Medical references are labels only (where a card or list is kept), never health details, and the page is not in the Google Play app.
 *  - Reminders are the engine's own (on this phone only). The offline summary leaves out every private note.
 * Every top-level name starts with em / EM. */
"use strict";

// ------------------------------------------------------------ 1. the record, S.em
const emA = v => Array.isArray(v) ? v.filter(x => x && typeof x === "object") : [];
const emO = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
const emT = (v, n = 200) => String(v == null ? "" : v).replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, " ").replace(/[ \t]+/g, " ").trim().slice(0, n);
const emT1 = (v, n = 200) => emT(v, n).replace(/\s+/g, " ");
const emIsD = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) && !isNaN(Date.parse(String(v)));
const emInt = (v, d = 0) => { const n = Math.round(Number(v)); return isFinite(n) && n >= 0 ? Math.min(n, 99999) : d; };
const EM_LISTS = ["people", "tasks", "contacts", "checkins", "places", "plans", "supplies", "docs", "meds", "pets", "cars", "rems"];
// Google Play turned down our health app (a personal developer account), so medical references are not in the Play app (as Senior Hub's medicines page)
const emMedOn = () => typeof STORE_MODE === "undefined" || !STORE_MODE;
let EM_OK = null;
function em() {
  if (EM_OK && S.em === EM_OK) return EM_OK;
  const g = emO(S.em);
  g.set = { hi: false, dark: false, ...emO(g.set) };
  EM_LISTS.forEach(k => { g[k] = emA(g[k]); });
  EM_LISTS.forEach(k => g[k].forEach(x => { x.id = emT1(x.id, 40) || uid(); }));
  g.supplies.forEach(s => { s.qty = emInt(s.qty); s.target = Math.max(1, emInt(s.target, 1)); });
  g.cars.forEach(c => { c.items = emA(c.items); c.items.forEach(i => { i.id = emT1(i.id, 40) || uid(); }); });
  S.em = g; EM_OK = g; return g;
}
const emSay = m => { if (typeof toast === "function") toast(m); };
const emPerson = id => em().people.find(p => p.id === id) || null;

// ------------------------------------------------------------ 2. words, dates
const EM_MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const emDay = d => emIsD(d) ? `${EM_MON[+d.slice(5, 7) - 1]} ${+d.slice(8)}, ${d.slice(0, 4)}` : "";
const emWhen = d => !emIsD(d) ? "" : d === today() ? "Today" : d === addDays(today(), -1) ? "Yesterday" : d === addDays(today(), 1) ? "Tomorrow" : emDay(d);
const EM_CATS = ["Communications", "Meeting places", "Supplies", "Records", "Pets", "Vehicle", "Practice"];
const EM_ROLES = ["Household", "Out-of-area contact", "Neighbor", "Work or school", "Utility", "Pet care", "Care provider", "Other"];
const EM_ST = [["msg", "Message received"], ["talk", "Talked with them"], ["follow", "Follow-up needed"]];
const EM_PLACE = ["Near home", "Outside the neighborhood", "Out of the area"];
const EM_KITS = ["Home", "Go bag", "Pet", "Vehicle", "Work"];
const EM_DOCS = ["Insurance", "Identity", "Property", "Money", "Plan copy", "Other"];
const EM_PETS = ["Dog", "Cat", "Bird", "Other"];
const emStName = k => (EM_ST.find(x => x[0] === k) || EM_ST[0])[1];
// The starter checklist: generic planning tasks (no people, no places), added only when the person picks it
const EM_STARTER = [["Write down household contact numbers", "Communications"], ["Pick an out-of-area contact", "Communications"], ["Choose a meeting place near home", "Meeting places"],
  ["Choose a meeting place outside the neighborhood", "Meeting places"], ["Check the home supply kit", "Supplies"], ["Pack or check a go bag", "Supplies"], ["List where important papers are kept", "Records"],
  ["Talk about access and support needs", "Records"], ["Make a plan for your pets", "Pets"], ["Check the vehicle kit", "Vehicle"], ["Practice the plan with everyone", "Practice"], ["Set a day to review the plan", "Practice"]];
const EM_CAR_ITEMS = ["Talk about where the kit is kept", "Check charging supplies", "Check the paper contact copy", "Check the roadside assistance card"];

// ------------------------------------------------------------ 3. what the pages count (never a score)
const emDone = () => { const T = em().tasks; return { done: T.filter(t => t.done).length, all: T.length }; };
const emBelow = s => s.qty < s.target;
const emOpenRems = () => em().rems.filter(r => !r.done);
const emLast = pid => em().checkins.filter(c => c.who === pid).sort((a, b) => (a.d + (a.at || 0)) < (b.d + (b.at || 0)) ? 1 : -1)[0] || null;
// Review alerts: made from the person's own records only. Never weather warnings, never emergencies.
function emDue() {
  const D = em(), soon = addDays(today(), 14), out = [];
  D.plans.filter(p => emIsD(p.next) && p.next <= soon).forEach(p => out.push({ d: p.next, t: p.n, sub: "Plan review", go: `plan:${p.id}` }));
  D.supplies.filter(s => emIsD(s.rev) && s.rev <= soon).forEach(s => out.push({ d: s.rev, t: s.n, sub: "Supply review", go: `supply:${s.id}` }));
  D.docs.filter(s => emIsD(s.rev) && s.rev <= soon).forEach(s => out.push({ d: s.rev, t: s.n, sub: "Document review", go: "docs" }));
  return out.sort((a, b) => a.d < b.d ? -1 : 1);
}

// ------------------------------------------------------------ 4. reminders (app.js reminderList), the calendar and the phone's own calendar
function emDates() {
  const D = em(), out = [];
  D.rems.filter(r => !r.done && emIsD(r.d)).forEach(r => out.push({ id: `r${r.id}`, d: r.d, t: r.t, sub: "Reminder" }));
  D.plans.filter(p => emIsD(p.next)).forEach(p => out.push({ id: `p${p.id}`, d: p.next, t: `Review: ${p.n}`, sub: "Plan review" }));
  D.supplies.filter(s => emIsD(s.rev)).forEach(s => out.push({ id: `s${s.id}`, d: s.rev, t: `Check: ${s.n}`, sub: "Supply review" }));
  D.docs.filter(s => emIsD(s.rev)).forEach(s => out.push({ id: `d${s.id}`, d: s.rev, t: `Review: ${s.n}`, sub: "Document review" }));
  return out.sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : 0);
}
// On this phone only, when reminders are on for Emergency Hub. Nothing goes to anyone else; they are reviews, never emergency alerts.
function emReminders() {
  if (!em().set.hi) return [];
  return emDates().map(x => { const at = atMs(x.d, "09:00"); return { key: `em:${x.id}:${x.d}`, start: at, at, title: `🗓 ${x.t}`, body: `${x.sub} in Emergency Hub` }; });
}
function emIcs() {
  const L = emDates(); if (!L.length) return emSay("No review dates to put in yet.");
  const D = d => d.replace(/-/g, ""), x2 = v => String(v || "").replace(/[\\,;]/g, m => "\\" + m).replace(/\n/g, "\\n"), now = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const ev = L.map(x => ["BEGIN:VEVENT", `UID:${x.id}-${D(x.d)}@emergencyhub`, `DTSTAMP:${now}`, `DTSTART;VALUE=DATE:${D(x.d)}`, `DTEND;VALUE=DATE:${D(addDays(x.d, 1))}`, `SUMMARY:${x2(x.t)}`, `DESCRIPTION:${x2(x.sub)} (from Emergency Hub)`, "END:VEVENT"].join("\r\n"));
  emFile("emergency-hub-reviews.ics", ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Marvel Corp//Emergency Hub//EN", ...ev, "END:VCALENDAR"].join("\r\n"), "text/calendar");
  emSay("Open the file it gives you, and touch Save. Your phone asks before it adds them.");
}
function emFile(name, text, type) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }

// ------------------------------------------------------------ 5. the offline summary: plain words, made on this phone, every private note left out
const EM_LEFT_OUT = "contact names and where numbers are kept, check-in notes, people's names, meeting places, where documents are kept, medical references and plan notes";
function emSummary() {
  const D = em(), c = emDone(), open = D.tasks.filter(t => !t.done), done = D.tasks.filter(t => t.done), L = [];
  L.push("EMERGENCY HUB - HOUSEHOLD PLANNING SUMMARY", `Made ${emDay(today())} on this phone. It does not update by itself.`, "In an emergency in the U.S., call 911 from your phone.", "");
  L.push(`CHECKLIST: ${c.done} of ${c.all} done (your own tasks, not a safety rating)`);
  open.forEach(t => L.push(`[ ] ${t.t}`)); done.forEach(t => L.push(`[x] ${t.t}`)); if (!c.all) L.push("No tasks yet.");
  L.push("", "PLANS (names and review days only)"); D.plans.forEach(p => L.push(`- ${p.n}${emIsD(p.next) ? `: next review ${emDay(p.next)}` : ""}`)); if (!D.plans.length) L.push("No plans yet.");
  L.push("", "SUPPLIES (your own targets, not official advice)"); D.supplies.forEach(s => L.push(`- ${s.n} (${s.kit}): ${s.qty} of ${s.target} ${s.unit || "items"}`)); if (!D.supplies.length) L.push("No supplies yet.");
  L.push("", "VEHICLE KITS"); D.cars.forEach(v => L.push(`- ${v.n}: ${v.items.filter(i => i.done).length} of ${v.items.length} checked`)); if (!D.cars.length) L.push("No vehicle kits yet.");
  L.push("", `LEFT OUT ON PURPOSE: ${EM_LEFT_OUT}.`, "", "OFFICIAL HELP", "911.gov - https://www.911.gov/calling-911/", "Ready.gov - https://www.ready.gov/", "National Weather Service - https://www.weather.gov/");
  return L.join("\n");
}
function emPrint(title, text) {
  const f = document.createElement("iframe"); f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0"; document.body.appendChild(f); const d = f.contentDocument;
  d.open(); d.write(`<!doctype html><title>${esc(title)}</title><style>body{font:15px/1.5 Arial,sans-serif;margin:1.6cm;color:#111;white-space:pre-wrap}</style>${esc(text)}`); d.close();
  setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { emSay("This phone can’t print from here. Use Share instead."); } setTimeout(() => f.remove(), 60000); }, 300);
}
function emPdf() {   // the Google Play app has no print screen: it makes the PDF file itself (features.js pdfMake)
  if (typeof pdfMake !== "function" || typeof pdfSave !== "function") return emFile("emergency-hub-summary.txt", emSummary(), "text/plain");
  const parts = []; emSummary().split("\n").forEach(l => parts.push(!l ? { gap: 1 } : /^[A-Z][A-Z ]{3,}/.test(l) ? { h2: l } : { p: l }));
  pdfSave("emergency-hub-summary.pdf", pdfMake("Emergency Hub summary", parts, "Emergency Hub - made on this phone"));
}
async function emShare(title, text, url) {
  try { if (navigator.share) { await navigator.share(url ? { title, text, url } : { title, text }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(url ? `${text}\n${url}` : text); emSay("Copied. Paste it in a message or an email."); } catch (e) { emSay("This phone won’t copy from here."); }
}

// ------------------------------------------------------------ 6. moving around: one step of the phone's Back for every page and popup
const EM = { page: "", arg: "", back: [], pop: null, f: {}, form: "", hist: 0, skip: 0, html: "", flt: { checklist: "all", supplies: "all" } };
const emBox = () => document.getElementById("emApp");
const EM_TOP = /^(home|welcome)$/;
const emDepth = () => (EM_TOP.test(EM.page) || !EM.page ? 0 : Math.max(1, EM.back.length)) + (EM.pop ? 1 : 0);
function emHist() { const want = emDepth(), n = EM.hist; if (want === n) return; EM.hist = want; try { if (want > n) for (let i = n + 1; i <= want; i++) history.pushState({ em: i }, ""); else { EM.skip = 1; history.go(want - n); } } catch (e) { EM.skip = 0; /* the buttons still work */ } }
const emAllowed = (page, arg) => !(!emMedOn() && (page === "meds" || (page === "edit" && /^med(:|$)/.test(arg))));
function emGo(page, arg = "", swap) {
  if (typeof EM_P === "undefined" || !EM_P[page] || !emAllowed(page, String(arg || ""))) { page = "home"; arg = ""; }
  if (EM.pop) EM.pop = null;
  const here = [EM.page, EM.arg], i = EM.back.findIndex(b => b[0] === page && b[1] === String(arg));
  if (page === "home") EM.back = []; else if (i >= 0) EM.back.length = i; else if (!swap && EM.page && (here[0] !== page || here[1] !== String(arg))) EM.back.push(here); if (EM.back.length > 20) EM.back.shift();
  if (EM.form !== `${page}:${arg || ""}`) EM.form = ""; EM.page = page; EM.arg = String(arg || "");
  emRender(true); emHist(); scrollTo(0, 0); const h = emBox() && emBox().querySelector("main h1"); if (h) { h.tabIndex = -1; try { h.focus({ preventScroll: true }); } catch (e) { /* old phone */ } }
}
function emBack() { const b = EM.back.pop(); if (b) { const keep = EM.back.slice(); emGo(b[0], b[1], true); EM.back = b[0] === "home" ? [] : keep; } else emGo(em().set.hi ? "home" : "welcome"); }
function emPop(k, o = {}) { if (k === null) EM.pop = null; else EM.pop = { k, ...o }; emRender(true); emHist(); const h = emBox() && emBox().querySelector(".em-sheet h2"); if (k && h) { h.tabIndex = -1; try { h.focus({ preventScroll: true }); } catch (e) { /* old phone */ } } }
const emForm = (page, arg, f) => { EM.form = `${page}:${arg}`; EM.f = f; emGo(page, arg); };
if (typeof window !== "undefined" && typeof MODE !== "undefined" && MODE === "emergency") window.addEventListener("popstate", e => {
  const n = Number(e.state && e.state.em) || 0; if (n === EM.hist) { EM.skip = 0; return; }          // our own step, or another layer's (Settings, the search bar)
  const ours = EM.skip || n > EM.hist; EM.skip = 0; EM.hist = n; if (ours) return emHist(); if (EM.pop) emPop(null); else emBack(); });

// ------------------------------------------------------------ 7. the forms: one table for every kind of record
const EM_K = {
  task: { btn: "Add task", L: "tasks", back: "checklist", add: "Add checklist item", edit: "Edit checklist item", sub: "A planning task for your household.", f: [
    { k: "t", l: "Task", req: 1, max: 120, ph: "For example, write down an out-of-area contact" }, { k: "cat", l: "Category", t: "sel", o: () => EM_CATS }] },
  contact: { btn: "Save contact", L: "contacts", back: "contacts", add: "Add a contact", edit: "Edit contact", sub: "A name and where their number is kept. Nothing calls or texts them.", f: [
    { k: "n", l: "Name or label", req: 1, max: 80, ph: "For example, the water company" }, { k: "role", l: "Role", t: "sel", o: () => EM_ROLES },
    { k: "ref", l: "Where their number is kept", max: 140, ph: "For example, the paper copy in the kitchen drawer" }] },
  checkin: { btn: "Save check-in note", L: "checkins", back: "checkins", add: "Log a check-in", edit: "Edit check-in", sub: "A note you write yourself. Nothing is sent, and no one is located.", f: [
    { k: "who", l: "Who", t: "who" }, { k: "st", l: "What happened", t: "sel", o: () => EM_ST }, { k: "d", l: "Day", t: "date", req: 1, past: 1 },
    { k: "note", l: "Note (stays on this phone, never in the summary)", t: "area", max: 400, ph: "For example, called from work, home by 7" }] },
  place: { btn: "Save meeting place", L: "places", back: "places", add: "Add a meeting place", edit: "Edit meeting place", sub: "Plan where your household meets. No maps, no routes, no tracking.", f: [
    { k: "n", l: "Name for it", req: 1, max: 80, ph: "For example, our neighborhood spot" }, { k: "kind", l: "Type", t: "sel", o: () => EM_PLACE },
    { k: "ref", l: "How everyone knows it", max: 160, ph: "A short description your household knows" }] },
  plan: { btn: "Save plan", L: "plans", back: "plans", add: "Create a plan", edit: "Edit plan", sub: "Write a household plan in your own words, and pick a day to review it.", f: [
    { k: "n", l: "Plan name", req: 1, max: 100, ph: "For example, household communication plan" }, { k: "owner", l: "Who looks after it (you can skip this)", max: 60, list: 1 },
    { k: "note", l: "Plan notes", t: "area", max: 2000, ph: "What you agreed on, in your own words" }, { k: "next", l: "Next review", t: "date" }] },
  supply: { btn: "Save supply", L: "supplies", back: "supplies", add: "Add a supply", edit: "Edit supply", sub: "Your own count and your own target. Targets are yours, not official advice.", f: [
    { k: "n", l: "Item", req: 1, max: 80, ph: "For example, flashlights" }, { k: "kit", l: "Kit", t: "sel", o: () => EM_KITS }, { k: "qty", l: "How many you have", t: "int", min: 0 },
    { k: "target", l: "Your own target", t: "int", min: 1 }, { k: "unit", l: "Counted in", max: 20, ph: "items" }, { k: "where", l: "Where it is kept", max: 120, ph: "For example, hall closet, top shelf" }, { k: "rev", l: "Review date", t: "date" }] },
  doc: { btn: "Save reference", L: "docs", back: "docs", add: "Add a document reference", edit: "Edit document reference", sub: "Only its name and where it is kept. No file is uploaded.", f: [
    { k: "n", l: "Document", req: 1, max: 100, ph: "For example, home insurance policy" }, { k: "cat", l: "Category", t: "sel", o: () => EM_DOCS },
    { k: "where", l: "Where it is kept", max: 120, ph: "For example, the fire safe" }, { k: "rev", l: "Review date", t: "date" }] },
  med: { btn: "Save reference", L: "meds", back: "meds", add: "Add a medical reference", edit: "Edit medical reference", sub: "Only what it is and where it is kept. Never health details.", f: [
    { k: "who", l: "Whose (you can skip this)", max: 60, list: 1 }, { k: "n", l: "What it is", req: 1, max: 80, ph: "For example, insurance card" },
    { k: "where", l: "Where it is kept", max: 120, ph: "For example, wallet, front pocket" }] },
  pet: { btn: "Save pet plan", L: "pets", back: "pets", add: "Add a pet plan", edit: "Edit pet plan", sub: "Care and carrier references. No veterinary advice.", f: [
    { k: "n", l: "Pet’s name", req: 1, max: 60 }, { k: "kind", l: "Kind", t: "sel", o: () => EM_PETS },
    { k: "care", l: "Care contact", max: 120, ph: "For example, the vet’s card on the fridge" }, { k: "stay", l: "Carrier, and where they can stay", max: 160, ph: "For example, the blue carrier in the garage" }] },
  car: { btn: "Save vehicle kit", L: "cars", back: "cars", add: "Add a vehicle kit", edit: "Edit vehicle kit", sub: "A checklist for the kit in one vehicle. Four common checks are added; change them any time.", f: [
    { k: "n", l: "Vehicle", req: 1, max: 60, ph: "For example, the family van" }] },
  rem: { btn: "Save reminder", L: "rems", back: "reminders", add: "Add a reminder", edit: "Edit reminder", sub: "A review you plan. Your phone can remind you on the day; nothing is sent to anyone.", f: [
    { k: "t", l: "What to review", req: 1, max: 100, ph: "For example, check the go bag" }, { k: "d", l: "Day", t: "date", req: 1 }] },
  person: { btn: "Save name", L: "people", back: "household", add: "Add a person", edit: "Edit name", sub: "A first name is enough. It is used for check-ins.", f: [
    { k: "n", l: "First name", req: 1, max: 40 }] },
};
const emOpt = o => Array.isArray(o) ? o : [o, o];
const emKindRec = arg => { const [kind, id] = String(arg || "").split(":"); const K = EM_K[kind]; return { kind, K, id: id || "", rec: K && id ? em()[K.L].find(x => x.id === id) || null : null }; };
// A form is filled from its record each time it opens, so a half-open page that comes back never saves empty boxes over it
function emFill(arg) {
  const { K, rec } = emKindRec(arg); if (!K) return; const f = {};
  K.f.forEach(x => { const v = rec ? rec[x.k] : undefined; f[x.k] = v != null ? String(v) : x.t === "sel" ? emOpt(x.o()[0])[0] : x.t === "int" ? String(x.min || 0) : x.t === "date" && x.past ? today() : x.k === "unit" ? "items" : ""; });
  if (!rec && /^checkin/.test(arg)) { const P = em().people; f.who = P.length === 1 ? P[0].id : ""; }
  f.nwho = ""; EM.f = f;
}
const EM_FILL = { edit: emFill, supply: id => { const s = em().supplies.find(x => x.id === id) || {}; EM.f = { qty: String(s.qty == null ? 0 : s.qty), target: String(s.target || 1), rev: s.rev || "" }; },
  plan: id => { const p = em().plans.find(x => x.id === id) || {}; EM.f = { next: p.next || "" }; }, car: () => { EM.f = { citem: "" }; }, reminders: () => { EM.f = { t: "", d: "" }; }, ask: () => { EM.f = { ask: "" }; }, search: a => { EM.f = { q: a || "" }; } };
function emSaveRec(kind, id) {
  const K = EM_K[kind], D = em(), f = EM.f; if (!K) return;
  const rec = id && id !== "new" ? D[K.L].find(x => x.id === id) : null; if (id && id !== "new" && !rec) return emSay("That one is gone.");
  const out = {};
  for (const x of K.f) {
    let v = f[x.k] == null ? "" : String(f[x.k]);
    if (x.t === "who") {
      const nw = emT1(f.nwho, 40);
      if (nw) { let p = D.people.find(y => y.n.toLowerCase() === nw.toLowerCase()); if (!p) { p = { id: uid(), n: nw }; D.people.push(p); } v = p.id; }
      if (!emPerson(v)) return emSay("Pick who it is, or type a new name.");
    } else if (x.t === "int") {
      v = v.trim(); if (!/^\d{1,5}$/.test(v)) return emSay(`${x.l}: type a whole number, like 3.`); v = +v;
      if (v < (x.min || 0)) return emSay(`${x.l}: ${x.min ? "1 or more" : "0 or more"}.`);
    } else if (x.t === "date") {
      v = v.trim(); if (v && !emIsD(v)) return emSay(`${x.l}: pick a day.`); if (x.req && !v) return emSay(`${x.l}: pick a day.`);
      if (x.past && v > today()) return emSay("A check-in can’t be on a day that hasn’t come yet.");
    } else if (x.t === "sel") { const ok = x.o().map(o => emOpt(o)[0]); if (!ok.includes(v)) v = ok[0]; }
    else { v = x.t === "area" ? emT(v, x.max || 400) : emT1(v, x.max || 120); if (x.req && !v) return emSay(`Type the ${x.l.toLowerCase().replace(/ \(.*$/, "")} first.`); }
    out[x.k] = v;
  }
  if (kind === "supply" && !out.unit) out.unit = "items";
  if (rec) Object.assign(rec, out);
  else {
    const r = { id: uid(), ...out };
    if (kind === "task") r.done = ""; if (kind === "rem") r.done = false; if (kind === "checkin") r.at = Date.now();
    if (kind === "car") r.items = EM_CAR_ITEMS.map(t => ({ id: uid(), t, done: false }));
    if (/^(contact|place|doc|med|pet)$/.test(kind)) r.rev = "";
    D[K.L].push(r);
  }
  save(); EM.form = ""; emSay(rec ? "Saved." : kind === "checkin" ? "Saved on this phone. Nothing was sent." : "Added. It stays on this phone."); emBack();
}
function emDel(kind, id) {
  const K = EM_K[kind], D = em(); if (!K) return;
  D[K.L] = D[K.L].filter(x => x.id !== id);
  if (kind === "person") D.checkins = D.checkins.filter(c => c.who !== id);
  save(); EM.pop = null; EM.form = ""; EM.back = EM.back.filter(b => !String(b[1]).includes(id)); emSay("Deleted.");
  emGo(K.back === "household" ? "household" : K.back, "", true);
}

// ------------------------------------------------------------ 8. search and hints: pages and the person's own records
const EM_IDX = [["Overview", "home", "home start"], ["Readiness checklist", "checklist", "tasks to do"], ["Emergency contacts", "contacts", "phone numbers people"], ["Family check-ins", "checkins", "log notes"],
  ["Meeting places", "places", "meet"], ["Emergency plans", "plans", "plan"], ["Supply inventory", "supplies", "kit go bag water food"], ["Document references", "docs", "papers insurance"],
  ["Medical references", "meds", "insurance card medicine list"], ["Weather resources", "weather", "storm forecast nws ready.gov"], ["Pet plans", "pets", "dog cat"], ["Vehicle kits", "cars", "car truck"],
  ["Offline access", "offline", "print summary copy paper"], ["Reminders", "reminders", "review dates"], ["Review alerts", "review", "due below target"], ["Household", "household", "people names"],
  ["Settings", "my-settings", "word size dark"], ["Help", "help", "questions"], ["Send an app to someone", "send-app", "apps share"], ["Ask", "ask", "question ai helper"]];
function emIndex() {
  const D = em(), med = emMedOn();
  return EM_IDX.filter(x => med || x[1] !== "meds").map(([t, go, w]) => ({ t, go, w, kind: "Page" }))
    .concat(D.tasks.map(x => ({ t: x.t, go: "checklist", w: x.cat, kind: "Task" })), D.contacts.map(x => ({ t: x.n, go: `edit:contact:${x.id}`, w: x.role, kind: "Contact" })),
      D.supplies.map(x => ({ t: x.n, go: `supply:${x.id}`, w: x.kit, kind: "Supply" })), D.plans.map(x => ({ t: x.n, go: `plan:${x.id}`, w: "plan", kind: "Plan" })),
      D.places.map(x => ({ t: x.n, go: `edit:place:${x.id}`, w: x.kind, kind: "Meeting place" })), D.docs.map(x => ({ t: x.n, go: `edit:doc:${x.id}`, w: x.cat, kind: "Document" })),
      med ? D.meds.map(x => ({ t: x.n, go: `edit:med:${x.id}`, w: "medical", kind: "Medical reference" })) : [], D.pets.map(x => ({ t: x.n, go: `pet:${x.id}`, w: x.kind, kind: "Pet" })),
      D.cars.map(x => ({ t: x.n, go: `car:${x.id}`, w: "vehicle", kind: "Vehicle kit" })), D.rems.map(x => ({ t: x.t, go: "reminders", w: "reminder", kind: "Reminder" })));
}
const emFind = q => { q = emT1(q, 80).toLowerCase(); if (q.length < 2) return []; return emIndex().filter(x => (x.t + " " + (x.w || "")).toLowerCase().includes(q)); };
function emHints(inp) {
  const s = inp.closest(".em-search"), ul = s && s.querySelector(".em-hints"); if (!ul) return; const raw = inp.value.trim(), q = raw.toLowerCase();
  if (q.length < 2) { ul.innerHTML = ""; return; }
  const L = emFind(raw).slice(0, 6);
  ul.innerHTML = L.map(x => { const i = x.t.toLowerCase().indexOf(q), h = i < 0 ? esc(x.t) : `${esc(x.t.slice(0, i))}<mark>${esc(x.t.slice(i, i + q.length))}</mark>${esc(x.t.slice(i + q.length))}`; return `<li><button type="button" data-emgo="${esc(x.go)}"><span class="t">${h}</span><em>${esc(x.kind)}</em></button></li>`; }).join("")
    + `<li><button type="button" data-emgo="search:${esc(raw.slice(0, 60))}"><span class="t">See everything for “${esc(raw.slice(0, 40))}”</span><em>Search</em></button></li>`;
}

// ------------------------------------------------------------ 9. drawing
function emLook() { const r = document.documentElement; if (themeOwnLook(themeIsDark(em().set.dark))) r.dataset.emdark = ""; else delete r.dataset.emdark; document.body.classList.add("emapp"); const m = document.getElementById("themeColor"); if (m) m.content = themeIsDark(em().set.dark) ? "#17171b" : "#f5f4f2"; }
window.hubThemeHook = () => emRender(true);   // 12/25 Light or dark (features.js): one switch with "Dark screen"
function emRender(force) {
  if (typeof EM_P === "undefined") return; let box = emBox();
  if (!box) { box = document.createElement("div"); box.id = "emApp"; (document.getElementById("cards") || document.body.lastElementChild).after(box); box.addEventListener("click", emTap); box.addEventListener("input", emType); box.addEventListener("change", emType); box.addEventListener("keydown", emKey); }
  if (!EM.page) { try { EM.hist = Number(history.state && history.state.em) || 0; } catch (e) { EM.hist = 0; } const h = location.hash.slice(1).split(":"), arg = h.slice(1).join(":"); const ok = em().set.hi && EM_P[h[0]] && h[0] !== "welcome" && emAllowed(h[0], arg); EM.page = em().set.hi ? (ok ? h[0] : "home") : "welcome"; EM.arg = ok ? arg : ""; }
  if (!em().set.hi && EM.page !== "welcome") { EM.page = "welcome"; EM.arg = ""; EM.back = []; EM.pop = null; }
  else if (em().set.hi && EM.page === "welcome") { EM.page = "home"; EM.arg = ""; EM.back = []; }      // set up already (an Undo after Erase): Home, not the welcome
  if (!emAllowed(EM.page, EM.arg)) { EM.page = "home"; EM.arg = ""; EM.back = []; }
  const a = document.activeElement; if (!force && a && box.contains(a) && a.matches("input, textarea, select")) return;      // never empty a half-typed box
  emLook(); const p = EM.page;
  if (EM_FILL[p] && EM.form !== `${p}:${EM.arg}`) { EM_FILL[p](EM.arg); EM.form = `${p}:${EM.arg}`; }
  let body; try { body = EM_P[p](EM.arg); } catch (e) { console.warn("Emergency Hub page", p, e); body = EM_P.home(""); }
  const html = emFrame(p, body); emHist(); if (html === EM.html) return;
  const k = a && box.contains(a) ? a.dataset.emgo || a.dataset.emact || a.id : "", y = scrollY; EM.html = html; box.innerHTML = html;
  box.querySelectorAll("[data-emf]").forEach(e => { const v = EM.f[e.dataset.emf]; if (v !== undefined && e.value !== v) e.value = v; });
  if (k) { const e = [...box.querySelectorAll("button, [id]")].find(x => x.dataset.emgo === k || x.dataset.emact === k || x.id === k); if (e) try { e.focus({ preventScroll: true }); } catch (x) { /* gone */ } }
  scrollTo(0, y); document.body.classList.toggle("em-lockscroll", !!EM.pop);
}
function emType(e) { const t = e.target, k = t.dataset && t.dataset.emf; if (!k) return; EM.f[k] = t.value; if (t.hasAttribute("data-emhint")) emHints(t); }
function emKey(e) { const t = e.target; if (e.key !== "Enter" || !t.dataset || !t.dataset.ementer || t.tagName === "TEXTAREA") return; e.preventDefault(); const [k, ...v] = t.dataset.ementer.split(":"); const f = EM_ACT[k]; if (f) f(v.join(":")); }

// ------------------------------------------------------------ 10. what every button does
const emRec = (kind, id) => { const K = EM_K[kind]; return K ? em()[K.L].find(x => x.id === id) || null : null; };
const EM_ACT = {
  close: () => emPop(null), pop: v => { const [k, ...r] = v.split("|"); emPop(k, { v: r.join("|") }); },
  start: v => { const D = em(); D.set.hi = true; if (v === "starter") EM_ACT.starter("quiet"); save(); EM.back = []; emGo("home"); },
  starter: v => { const D = em(), have = new Set(D.tasks.map(t => t.t.toLowerCase())); let n = 0; EM_STARTER.forEach(([t, cat]) => { if (!have.has(t.toLowerCase())) { D.tasks.push({ id: uid(), t, cat, done: "" }); n++; } });
    if (v !== "quiet") { save(); emRender(true); emSay(n ? `${n} planning tasks added. Change or delete any of them.` : "They are on your checklist already."); } },
  save: v => { const [kind, id] = v.split("|"); emSaveRec(kind, id); }, del: v => { const [kind, id] = v.split("|"); emDel(kind, id); },
  tick: v => { const t = em().tasks.find(x => x.id === v); if (!t) return; t.done = t.done ? "" : today(); save(); emRender(true); emSay(t.done ? "Marked done. It is your own task list, not a safety check." : "Open again."); },
  flt: v => { const [k, f] = v.split("|"); EM.flt[k] = f; emRender(true); },
  rev: v => { const [kind, id] = v.split("|"), r = emRec(kind, id); if (!r) return; if (r.rev === today()) { r.rev = r.prev || ""; } else { r.prev = r.rev || ""; r.rev = today(); } save(); emRender(true); },
  logfor: v => { emFill("checkin"); EM.f.who = v; EM.form = "edit:checkin"; emGo("edit", "checkin"); },
  planrev: v => { const p = em().plans.find(x => x.id === v); if (!p) return; const n = String(EM.f.next || "").trim(); if (n && !emIsD(n)) return emSay("Pick the next review day.");
    if (n && n <= today()) return emSay("Pick a next review day after today."); p.last = today(); p.next = n; save(); emRender(true); emSay(n ? `Review recorded. Next one ${emDay(n)}.` : "Review recorded."); },
  supsave: v => { const s = em().supplies.find(x => x.id === v), f = EM.f; if (!s) return; const q = String(f.qty || "").trim(), t = String(f.target || "").trim(), r = String(f.rev || "").trim();
    if (!/^\d{1,5}$/.test(q)) return emSay("How many you have: type a whole number, like 3."); if (!/^\d{1,5}$/.test(t) || +t < 1) return emSay("Your own target: a whole number, 1 or more.");
    if (r && !emIsD(r)) return emSay("Review date: pick a day."); s.qty = +q; s.target = +t; s.rev = r; save(); emRender(true); emSay("Saved."); },
  citem: v => { const [cid, iid] = v.split("|"), c = em().cars.find(x => x.id === cid), i = c && c.items.find(x => x.id === iid); if (!i) return; i.done = !i.done; save(); emRender(true); },
  cadd: v => { const c = em().cars.find(x => x.id === v), t = emT1(EM.f.citem, 100); if (!c) return; if (!t) return emSay("Type the check first."); c.items.push({ id: uid(), t, done: false }); EM.f.citem = ""; save(); emRender(true); },
  cdel: v => { const [cid, iid] = v.split("|"), c = em().cars.find(x => x.id === cid); if (!c) return; c.items = c.items.filter(x => x.id !== iid); save(); emRender(true); },
  radd: () => { const t = emT1(EM.f.t, 100), d = String(EM.f.d || "").trim(); if (!t) return emSay("Type what to review first."); if (!emIsD(d)) return emSay("Pick the day.");
    em().rems.push({ id: uid(), t, d, done: false }); EM.f = { t: "", d: "" }; save(); emRender(true); emSay(S.remind && S.remind.on ? "Added. Your phone reminds you that morning." : "Added. Turn on reminders to have your phone remind you."); },
  rdone: v => { const r = em().rems.find(x => x.id === v); if (!r) return; r.done = !r.done; save(); emRender(true); },
  find: v => emGo("search", emT1(EM.f[v || "q"], 60)),
  // ---- the offline copy
  sumprint: () => { EM.pop = null; emRender(true); emPrint("Emergency Hub summary", emSummary()); }, sumshare: () => emShare("Emergency Hub summary", emSummary()),
  sumtext: () => { emFile("emergency-hub-summary.txt", emSummary(), "text/plain"); emSay("Saved as a text file on this phone."); }, sumpdf: () => emPdf(),
  ics: () => emIcs(),
  // ---- settings and the engine's own pieces
  dark: () => { themeOwnToggle(em().set); save(); emRender(true); }, size: v => { textSizeSet(v === "2" ? "big" : v === "3" ? "max" : ""); emRender(true); },
  backup: () => { openSettings(); const g = document.getElementById("syncBox"); if (g) setTimeout(() => g.scrollIntoView({ block: "start" }), 60); }, engine: () => openSettings(),
  erase: () => { EM.pop = null; emRender(true); openSettings(); const g = document.getElementById("dataBox"); if (g) setTimeout(() => g.scrollIntoView({ block: "start" }), 60); },
  export: () => { if (typeof exportData === "function") exportData(); }, tell: v => { if (typeof tellUs === "function") tellUs(v === "idea" ? "idea" : "bug"); },
  update: () => typeof UPDATE !== "undefined" && UPDATE ? applyUpdate() : updCheckNow(),
  share: () => emShare("Emergency Hub", "Emergency Hub: a household preparedness organizer for your checklist, contacts, supplies and plans. From Marvel Corp.", HOME_URL),
  sendapp: v => { const a = emApps().find(x => x.id === v); if (a) emShare(a.name, `${a.name}: ${a.line}`, appSend.linkFor(a, emBox())); },
  sendall: () => emShare("Our apps", "Our apps, on one page:", "https://smarvel1963-ops.github.io/hubs/"),
  tool: v => { if (typeof bxOpen === "function") bxOpen(v); },
  askq: v => { EM.f.ask = v; emRender(true); }, ask: () => { const q = emT1(EM.f.ask, 300); if (!q) return emSay("Type or say a question first."); if (typeof askDayHub === "function") askDayHub(q); },
};
const emApps = () => window.appSend ? appSend.listFor(emBox()) : [];
function emTap(e) {
  if (e.target.classList && e.target.classList.contains("em-pop")) return emPop(null);
  const b = e.target.closest("[data-emgo], [data-emact]"); if (!b) return; const d = b.dataset;
  if (d.emact) { const i = d.emact.indexOf(":"), k = i < 0 ? d.emact : d.emact.slice(0, i), v = i < 0 ? "" : d.emact.slice(i + 1); if (EM_ACT[k]) { try { const r = EM_ACT[k](v, b); if (r && r.catch) r.catch(x => console.warn("Emergency Hub", k, x)); } catch (x) { console.warn("Emergency Hub", k, x); emSay("That didn’t work. Try it once more."); } } if (!d.emgo) return; }
  const [p, ...r] = d.emgo.split(":"); if (p === "back") return emBack(); emGo(p, r.join(":"));
}
if (typeof document !== "undefined" && typeof MODE !== "undefined" && MODE === "emergency")
  document.addEventListener("keydown", e => { if (e.key !== "Escape" || e.defaultPrevented || document.body.classList.contains("bx-on") || document.querySelector(".sheet:not(.hidden), dialog[open]")) return; if (EM.pop) emPop(null); else if (!EM_TOP.test(EM.page)) emBack(); });

// ------------------------------------------------------------ 11. what the engine's other parts ask this Hub
// Ask (app.js aiPlanner): the checklist, supply counts, plan names and review days, reminders. Never contacts, check-in notes, people's names,
// meeting places, where documents are kept, medical references or plan notes.
const emContext = () => { const D = em(), c = emDone();
  return { note: "A household planning organizer. Counts are the person's own tasks and targets, never a safety rating. Not an emergency service: in an emergency in the U.S., call 911.",
    checklist: { done: c.done, total: c.all, open: D.tasks.filter(t => !t.done).map(t => `${t.t} (${t.cat})`).slice(0, 25), finished: D.tasks.filter(t => t.done).map(t => t.t).slice(0, 25) },
    supplies: D.supplies.slice(0, 40).map(s => ({ item: s.n, kit: s.kit, have: s.qty, yourTarget: s.target, unit: s.unit || "items", reviewOn: s.rev || null })),
    plans: D.plans.slice(0, 15).map(p => ({ name: p.n, nextReview: p.next || null, lastReviewed: p.last || null })), vehicleKits: D.cars.slice(0, 6).map(v => ({ name: v.n, checks: v.items.map(i => `${i.done ? "done" : "open"}: ${i.t}`) })),
    reminders: D.rems.slice(0, 20).map(r => ({ review: r.t, on: r.d, done: !!r.done })), counts: { contacts: D.contacts.length, meetingPlaces: D.places.length, documents: D.docs.length, pets: D.pets.length } };
};
const emCount = d => { const x = emO(d && d.em); return EM_LISTS.reduce((n, k) => n + (Array.isArray(x[k]) ? x[k].length : 0), 0); };
