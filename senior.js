/* SAVE AS: senior.js · LOCATION: C:/MarvelApps/dayhub/senior.js
 * SENIOR HUB - app #14 of the Hub family (Scott 12/15 picked "Big buttons"; 12/16 "Yes, build it"). Plan: C:/MarvelApps/docs/new_apps/senior_hub/
 * SENIOR_HUB_PLAN.md; the pages he approved: .../designs/. Runs on the shared Hub engine (DH_MODE = "senior"), its own page and data (seniorhub.v1),
 * photos in seniorhub.photos (this phone only). Files: senior.js (data, helpers, taps), seniorpages.js (every page), seniorscam.js (the list of
 * tricks), seniortiles.css (the look).
 *
 * HOW IT IS BUILT, AND WHY IT IS NOT LIKE THE OTHER HUBS:
 *  - one page at a time in its own box (#snApp). The engine redraws every minute; this only touches the page when something on it changed, and never
 *    while someone is typing, so a half-typed word is never lost.
 *  - every button has words and a picture. 12/21 Active Life: the numbers are hidden on screen (five tabs at the bottom instead); the number keys still work on a computer.
 *  - never more than two taps from Today; Back is always top left and does what the phone's own Back does.
 *  - plans are the engine's own events (S.events), so the calendar, Google Calendar, search and backup know them. Everything else is in S.sn.
 *  - it never says someone owes money, qualifies, is sick or is safe. "Looks normal" always says what to do if it asks for money.
 * Every top-level name is sn / SN. Tests: tests/test_senior.py. */
"use strict";

// ------------------------------------------------------------ 1. the record
const SN_COLORS = [["sky", "Sky"], ["garden", "Garden"], ["coastal", "Coastal"], ["heritage", "Heritage"]];
const SN_FOLD = [["house", "home", "House"], ["car", "car", "Car"], ["insurance", "shield", "Insurance"], ["taxes", "bill", "Taxes"], ["cards", "star", "Cards and IDs"]];
// 2.31 (Scott 12/21: "senior can have a place for them to store photos of their med list", "allergies as well"): pictures of the medicine list and
// of the allergies, and a typed allergies line that shows on the Emergency card. On this phone only, and never in what the AI helper sees.
// NOT in the Google Play app: Play lets only company accounts publish health features (Health Hub was turned down 10/22), so there it stays hidden
// and that app's Health form stays "none". Not behind the papers lock: it is meant for the doctor and for whoever comes to help.
const SN_MEDS_MAX = 6, snMedsOn = () => typeof STORE_MODE === "undefined" || !STORE_MODE;
const snPhs = v => (Array.isArray(v) ? v : []).filter(x => typeof x === "string" && x && x.length < 100).slice(0, SN_MEDS_MAX);
const snArr = v => (Array.isArray(v) ? v : []).filter(x => x && typeof x === "object" && !Array.isArray(x) && SAFE_ID.test(String(x.id || "")));
const snObj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
const snTxt = (v, n = 200) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n);
const snIsD = d => typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(parseDay(d)) && ymd(parseDay(d)) === d;
const snIsT = t => typeof t === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
let SN_OK = null;                                                              // the record that was already checked (a restored backup or Undo is a new one)
function sn() {
  if (S.sn && S.sn === SN_OK) return S.sn;
  const d = S.sn = snObj(S.sn);
  d.set = { hi: false, color: "sky", dark: false, talk: false, rate: "slow", quiet: true, ...snObj(d.set) }; if (!SN_COLORS.some(c => c[0] === d.set.color)) d.set.color = "sky";
  ["people", "bills", "letters", "checks", "papers", "again"].forEach(k => { d[k] = snArr(d[k]); }); d.saved = (Array.isArray(d.saved) ? d.saved : []).filter(x => typeof x === "string").slice(0, 40);
  d.people.forEach(p => { p.n = snTxt(p.n, 40) || "Someone"; p.rel = snTxt(p.rel, 40); p.tel = snTxt(p.tel, 60); });
  d.bills = d.bills.filter(b => snIsD(b.due)); d.bills.forEach(b => { b.who = snTxt(b.who, 60) || "A bill"; b.amt = Math.max(0, Number(b.amt) || 0); b.log = (Array.isArray(b.log) ? b.log : []).filter(x => x && snIsD(x.on)); });
  d.act = (Array.isArray(d.act) ? d.act : []).filter(x => x && typeof x.t === "string" && Number(x.at) > 0).slice(-300);
  d.done = snObj(d.done); d.card = snObj(d.card); d.share = { day: true, bills: true, scam: true, act: false, ...snObj(d.share) }; d.fired = snObj(d.fired); d.lock = d.lock && typeof d.lock === "object" && d.lock.h ? d.lock : null;
  const M = d.meds = snObj(d.meds); M.list = snPhs(M.list); M.allerg = snPhs(M.allerg); M.atext = snTxt(M.atext, 200);   // 2.31
  SN_OK = d; return d;
}
const snBy = (k, id) => sn()[k].find(x => x.id === id) || null;
const snMain = () => sn().people.find(p => p.main) || null;
const snLog = t => { sn().act.push({ at: Date.now(), t: snTxt(t, 160) }); if (S.sn.act.length > 300) S.sn.act.splice(0, S.sn.act.length - 300); };
const snSave = () => { save(); snRender(true); };

// ------------------------------------------------------------ 2. days, times, phone numbers
const snDay = (d, cap = true) => { const n = daysUntil(d); if (n === 0) return cap ? "Today" : "today"; if (n === 1) return cap ? "Tomorrow" : "tomorrow";
  if (n === -1) return cap ? "Yesterday" : "yesterday"; const p = parseDay(d); return n > 1 && n < 7 ? p.toLocaleDateString("en-US", { weekday: "long" }) : p.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }); };
const snLong = d => parseDay(d).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
const snShort = d => parseDay(d).toLocaleDateString("en-US", { month: "long", day: "numeric" });
const snHm = t => { if (!snIsT(t)) return ""; const [h, m] = t.split(":").map(Number); return `${(h + 11) % 12 + 1}:${pad(m)}`; };
const snHmP = t => snIsT(t) ? `${snHm(t)} ${Number(t.slice(0, 2)) < 12 ? "AM" : "PM"}` : "";
const snShift = (t, n) => { const [h, m] = t.split(":").map(Number), x = Math.min(1435, Math.max(0, h * 60 + m + n)); return `${pad(Math.floor(x / 60))}:${pad(x % 60)}`; };
const snClock = at => { const d = new Date(at); return snHm(hhmm(d)); };
// The first whole phone number in what is written: "(501) 555-0188 ext. 23", "1-800-MEDICARE (1-800-633-4227)", "1-877-486-2048 (TTY: 711)". Letters are the
// letters on the phone's own keys. Anything that isn't a whole number gives "" and gets no Call button. snTel shows exactly the number snDial dials.
const snKeys = w => w.toLowerCase().replace(/[^a-z0-9]/g, "").replace(/[a-z]/g, c => "22233344455566677778889999"["abcdefghijklmnopqrstuvwxyz".indexOf(c)]);
function snDial(t) {
  const s = String(t || "").slice(0, 80), d = s.replace(/\D/g, ""); let m = s.match(/(?:^|[^\d])(\+?1[\s.()-]*)?\(?(\d{3})\)?[\s.()-]*(\d{3})[\s.-]*(\d{4})(?!\d)/);
  if (/^\s*\+(?!1)/.test(s)) return d.length >= 8 && d.length <= 15 ? "+" + d : ""; if (m) return (m[1] ? "1" : "") + m[2] + m[3] + m[4];
  if ((m = s.match(/(?:^|[^\w])(?:\+?1[\s.-]*)?\(?(8(?:00|88|77|66|55|44|33))\)?[\s.-]*([a-z0-9]+(?:[\s-][a-z0-9]+)?)/i)) && /[a-z]/i.test(m[2]) && snKeys(m[2]).length >= 7) return "1" + m[1] + snKeys(m[2]).slice(0, 7);
  return (d.length === 7 && /^\D*\d{3}[\s.-]?\d{4}\D*$/.test(s)) || (d.length === 3 && /^\D*\d{3}\D*$/.test(s)) ? d : "";
}
const snTel = t => { const d = snDial(t), n = d.replace(/^1(?=\d{10}$)/, ""), x = String(t || "").match(/\b(?:ext|extension|x)\.?\s*(\d{1,6})\b/i);
  return !d ? snTxt(t, 30) : (n.length === 10 ? `(${n.slice(0, 3)}) ${n.slice(3, 6)}-${n.slice(6)}` : n.length === 7 ? `${n.slice(0, 3)}-${n.slice(3)}` : d) + (x ? ` ext. ${x[1]}` : ""); };
const snBadTel = t => !!t && !snDial(t);
// "$84.10", "84,10", "1,234.50", "84 dollars and 10 cents" -> the amount. Empty = 0. null = can't be read, so the app asks instead of guessing.
function snAmt(v) {
  let t = String(v == null ? "" : v).toLowerCase().replace(/\s+/g, " ").trim().replace(/[.,]$/, ""), m; if (!t) return 0; const n = x => Number(x.replace(/[, ]/g, ""));
  if (m = t.match(/^\$? ?(\d[\d,]*) ?(?:dollars?|bucks)?,? (?:and )?(\d{1,2}) ?(?:cents?|¢)$/)) return n(m[1]) + Number(m[2]) / 100; if (m = t.match(/^(\d{1,2}) ?(?:cents?|¢)$/)) return Number(m[1]) / 100;
  t = t.replace(/ ?(dollars?|bucks|usd)$/, "").replace(/^\$ ?/, ""); if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(t) || /^\d{1,7}(\.\d{1,2})?$/.test(t)) return n(t); if (/^\d{1,7},\d{2}$/.test(t)) return Number(t.replace(",", ".")); return null;
}
// The name on a letter, without what comes after it: cut at a comma, or at a period after a whole word ("Dr.", "St." and "U.S." are part of the name)
const snWho1 = w => String(w || "").replace(/(?:,|([a-z]{4})\.(?=\s|$)).*$/i, "$1").trim();
// "45", "1 hour", "1 1/2 hours", "an hour and a half", "half an hour", "1 hour 20 minutes" -> minutes. Empty = 0. null = can't be read, so the app asks.
function snMins(v) {
  let t = String(v == null ? "" : v).toLowerCase().replace(/½/g, " 1/2").replace(/\b(about|around|maybe|one way|by car|drive|away)\b/g, " ").replace(/[.,]$/, "").replace(/\s+/g, " ").trim(), m, n = 0; if (!t) return 0;
  t = t.replace(/\bhalf an? hour\b/g, "30 minutes").replace(/\b(a|an|one) hour and a half\b/g, "90 minutes").replace(/\bquarter of an hour\b/g, "15 minutes").replace(/\ban? hour\b/g, "1 hour").replace(new RegExp(`\\b(${Object.keys(SN_NUM).join("|")})\\b`, "g"), w => SN_NUM[w]).replace(/\b(\d+) hours? and a half\b/g, (x, h) => `${h * 60 + 30} minutes`);
  if (m = t.match(/^(\d{1,2})? ?(?:and )?1\/2 ?(?:hours?|hrs?|h)\b/)) { n += (Number(m[1]) || 0) * 60 + 30; t = t.slice(m[0].length); } else if (m = t.match(/^(\d{1,2}(?:\.\d+)?) ?(?:hours?|hrs?|h)\b/)) { n += Number(m[1]) * 60; t = t.slice(m[0].length); } else if (m = t.match(/^(\d):([0-5]\d)$/)) return m[1] * 60 + Number(m[2]);
  t = t.replace(/^[ ,]*(and )?/, ""); if (t) { if (!(m = t.match(/^(\d{1,3}) ?(?:minutes?|mins?|m)?$/))) return null; n += Number(m[1]); } n = Math.round(n); return n <= 600 ? n : null;
}
const snWhere = w => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(w);

// ------------------------------------------------------------ 3. the plans (the engine's events) and the bills
const SN_LEAD = 30, SN_GO = 60;                                                // minutes before: at home, and when she has to go somewhere
const snRide = e => { const n = Math.round(Number(e && e.ride)); return n > 0 && n <= 600 ? n : 0; };            // minutes on the road, as she typed it; never a guess
const snLead = e => e.lead === 0 ? 0 : Number(e.lead) > 0 ? Number(e.lead) : snRide(e) ? Math.max(SN_GO, snRide(e) + 30) : e.where ? SN_GO : SN_LEAD;
const SN_REPS = { daily: "every day", weekdays: "every weekday", weekly: "every week", monthly: "every month", yearly: "every year" }, snRepW = r => SN_REPS[r] || "", snCap1 = t => t ? t[0].toUpperCase() + t.slice(1) : "";
const snOcc = d => S.events.filter(e => e && e.title && occursOn(e, d)).map(e => ({ k: "e", id: e.id, d, t: snIsT(e.time) ? e.time : "", title: e.title, e, done: !!sn().done[`${e.id}|${d}`] }))
  .concat(S.gcal && S.gcal.connected ? (S.gcal.events || []).filter(e => e.day === d && e.title).map(e => ({ k: "g", id: e.id, d, t: snIsT(e.time) ? e.time : "", title: e.title, e, done: !!sn().done[`g${e.id}|${d}`] })) : [])
  .sort((a, b) => (a.t || "00").localeCompare(b.t || "00"));
const snBillsOn = d => sn().bills.filter(b => !b.off && b.due === d);
const snWords = o => [o.t ? snHm(o.t) : "Any time", o.e.who ? `with ${o.e.who}` : "", o.k === "e" && o.e.rep && o.e.rep !== "none" ? snRepW(o.e.rep) : ""].filter(Boolean).join(", ");
function snNext() {                                                            // what the top of Today shows: the next thing with a time, or the next one at all
  const t = nowT(), L = snOcc(today()).filter(o => !o.done), late = snShift(t, -30);
  return L.find(o => o.t && o.t >= late) || null;
}
function snNeed(skip) {                                                        // the white line under it: one thing to tick off
  const t = today(), L = snOcc(t).filter(o => !o.done && (!skip || o.id !== skip.id)), b = sn().bills.filter(x => !x.off && !snBillBad(x) && daysUntil(x.due) <= 1).sort((a, z) => a.due.localeCompare(z.due))[0];
  const now = L.find(o => o.t && o.t <= nowT()), p = now || (b && daysUntil(b.due) <= 0 ? null : L[0]);
  if (p) return { act: `did:${p.k === "g" ? "g" : ""}${p.id}|${t}`, t: p.title, s: p.t ? `${snHm(p.t)} today` : "Today" };
  return b ? { act: `paid:${b.id}`, t: `${b.who}${b.amt ? `, ${money(b.amt)}` : ""}`, s: daysUntil(b.due) < 0 ? `It was due ${snShort(b.due)}` : `Pay by ${snDay(b.due, false)}` } : null;
}
// The letter this bill came from turned out to be a trick (another page of it, read later): the bill stays quiet and says so
const snBillBad = b => sn().letters.find(L => L.bill === b.id && L.scam === "stop") || (b.bad ? { id: "" } : null);
// "Done" with its Undo stays under Today for a short while, not until the next visit
const snDid = () => SN.did && Date.now() - SN.did.at < 15000 && SN.did.day === today() ? SN.did : null, snDidSet = (act, t) => { SN.did = { act, t, at: Date.now(), day: today() }; setTimeout(() => { if (!snDid()) SN.did = null; snRender(); }, 15200); };
const snMonth = d => d.slice(0, 7);
const snLast = d => { const [y, m] = d.split("-").map(Number); return new Date(y, m, 0).getDate(); };
// The day of the month a bill really comes: a bill of the 31st that sits on February 28 is still a bill of the 31st
const snDom = (b, due) => b.dom && (due === b.due || (Number(due.slice(8)) === snLast(due) && b.dom > snLast(due))) ? b.dom : Number(due.slice(8));
function snNextDue(due, dom, rep) { const [y, m] = due.split("-").map(Number); if (rep === "yearly") return ymd(new Date(y + 1, m - 1, Math.min(dom, new Date(y + 1, m, 0).getDate()))); return ymd(new Date(y, m, Math.min(dom, new Date(y, m + 1, 0).getDate()))); }
const snPaidNow = b => { const l = b.log[b.log.length - 1]; return l && snMonth(l.on) === snMonth(today()) ? l : null; };
function snBillGroups() {
  const end = snMonth(today()) + "-31", B = sn().bills, pay = B.filter(b => !b.off && b.due <= end).sort((a, b) => a.due.localeCompare(b.due)), paid = B.filter(b => snPaidNow(b) && !pay.includes(b));
  return { pay, paid, later: B.filter(b => !b.off && !pay.includes(b) && !paid.includes(b)).sort((a, b) => a.due.localeCompare(b.due)), sum: pay.reduce((n, b) => n + (snBillBad(b) ? 0 : b.amt), 0) };
}
function snPay(id) { const b = snBy("bills", id); if (!b || b.off) return; b.log.push({ on: today(), amt: b.amt, due: b.due }); if (b.log.length > 36) b.log.shift(); b.was = b.amt;
  b.dom = b.dom || Number(b.due.slice(8)); if (b.rep) b.due = snNextDue(b.due, b.dom, b.rep); else b.off = true; snLog(`You paid ${b.who}, ${money(b.amt)}.`); }
function snUnpay(id) { const b = snBy("bills", id), l = b && b.log.pop(); if (!l) return; b.due = snIsD(l.due) ? l.due : b.due; b.amt = Number(l.amt) || b.amt; delete b.off; }
const snBillNote = b => { const was = Number(b.was) || 0, d = b.amt - was; if (!was || !b.amt) return b.note || "";
  return Math.abs(d) < .5 ? "The same as last time." : `${money(Math.abs(d)).replace(/\.00$/, "")} ${d > 0 ? "more" : "less"} than last time.`; };

// ------------------------------------------------------------ 4. reminders (the engine rings them: app.js reminderList asks here)
// Quiet hours are for what comes from somewhere else (her Google Calendar). Her own plans, and "tell me again", ring when she asked for them.
const snQuiet = (at, st) => { if (!sn().set.quiet) return at; const d = new Date(at), h = d.getHours(); if (h >= 7 && h < 21) return at;   // 9 at night to 7 in the morning
  const m = new Date(at); if (h >= 21) m.setDate(m.getDate() + 1); m.setHours(7, 0, 0, 0); return m.getTime() < st ? m.getTime() : at; };              // an early start still rings
const SN_AHEAD = 45;                                                           // days handed to the phone at a time (app.js alarmItems; the phone holds 60 reminders)
const snStill = r => { if (!r || !r.k) return true; if (r.k === "plan") { const o = snOcc(snIsD(r.d) ? r.d : today()).find(x => x.id === r.id); return !!o && !o.done; }
  if (r.k === "bill") { const b = snBy("bills", r.id); return !!b && !b.off && !snBillBad(b) && (!r.due || b.due === r.due); }
  if (r.k === "letter") { const L = snBy("letters", r.id), b = L && L.bill && snBy("bills", L.bill); return !!L && L.scam !== "stop" && !(b && L.by && (b.off || b.due > L.by)); } return true; };
function snReminders() {
  const out = [], D = sn(), add = (key, start, at, title, body, ref) => out.push({ key, start, at: ref && ref.g ? snQuiet(at, start) : at, title, body, ref });
  for (let i = -1; i <= SN_AHEAD; i++) { const day = addDays(today(), i);
    snOcc(day).filter(o => !o.done).forEach(o => { const st = o.t ? atMs(day, o.t) : atMs(day, "20:00"), at = o.t ? st - snLead(o.e) * 60000 : atMs(day, "09:00");
      add(`sn:${o.k}${o.id}:${day}${o.t}`, st, at, o.e.where && o.t ? "Time to get ready" : "A reminder", `${o.title}${o.t ? `, ${snHm(o.t)}` : ""}${o.e.who ? `, with ${o.e.who}` : ""}.`, { k: "plan", id: o.id, d: day, g: o.k === "g" }); });
    D.bills.filter(b => !b.off && b.rem !== false && !snBillBad(b) && (b.due === day || addDays(b.due, -1) === day)).forEach(b => { const st = atMs(day, "20:00");
      add(`snb:${b.id}:${day}`, st, atMs(day, "09:00"), "A bill", `${b.who}, ${money(b.amt)}. Pay by ${b.due === day ? "today" : "tomorrow"}.`, { k: "bill", id: b.id, due: b.due }); });
  }
  D.again.forEach(a => { const at = Number(a.at); if (at && snStill(a.ref)) add(`sna:${a.id}`, at + 12 * 3600000, at, a.t || "A reminder", a.b || "", a.ref ? { ...a.ref, g: false } : a.ref); });   // she asked for this one herself: quiet hours are not for it
  return out;
}
// Will this plan ring with the app closed? Only where the phone itself said it takes the reminders, and this one is on the list it gets.
const snPhone = () => ALARM.live && ALARM.info && ALARM.info.notif !== false && S.remind.on;
const snRings = o => !!(snPhone() && alarmItems().some(x => x.k === `sn:${o.k}${o.id}:${o.d}${o.t}`));
const snRingNote = () => ALARM.live && ALARM.info && ALARM.info.notif === false ? "Nothing can ring. Notifications are off for Senior Hub in your phone’s settings. Ask someone to help you turn them on." : ALARM.live ? (S.remind.on ? "" : "Reminders are off. You can turn them on in Settings.") : "A reminder rings while this app is open, or was used a short time ago. For a must, open the plan and touch “Make sure it rings.”";
function snDue() {                                                             // app.js checkReminders, every 30 seconds: the same reminder, big, while the app is open
  if (document.hidden || SN.pop || !sn().set.hi) return; const now = Date.now(), F = sn().fired;
  Object.keys(F).forEach(k => { if (now - F[k] > 4 * 864e5) delete F[k]; });
  const r = snReminders().find(x => !F[x.key] && x.at <= now && x.at > now - 2 * 3600000 && x.start > now - 15 * 60000); if (!r) return;
  F[r.key] = now; saveLocal(); SN.due = r; snPop("due"); if (sn().set.talk) snSpeak(`${r.title}. ${r.body}`);
}
function snAgain(min, t, b, ref) { sn().again = sn().again.filter(a => Number(a.at) > Date.now() - 864e5).concat({ id: uid(), at: Date.now() + min * 60000, t, b, ref }).slice(-40); }
function snRemAt(day, t, title, body, ref) { sn().again = sn().again.concat({ id: uid(), at: atMs(day, t), t: title, b: body, ref }).slice(-40); }
async function snAskBell() {                                                   // the phone asks once, the first time something is worth reminding about
  if (S.remind.on || !("Notification" in window) || Notification.permission === "denied" || SN.asked || navigator.webdriver) return; SN.asked = true;
  try { const p = Notification.permission === "granted" ? "granted" : await Notification.requestPermission(); if (p === "granted") { S.remind.on = true; saveLocal(); checkReminders(); snRender(true); } } catch (e) { /* the app still reminds while it is open */ }
}

// ------------------------------------------------------------ 5. photos: on this phone only (never in the backup; the app says so)
let SN_DB = null; const SN_IMG = {};
const snDb = () => SN_DB || (SN_DB = new Promise((ok, no) => { const r = indexedDB.open("seniorhub.photos", 1); r.onupgradeneeded = () => r.result.createObjectStore("pics");
  r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); SN_DB = null; }; ok(r.result); }; r.onerror = () => { SN_DB = null; no(r.error); }; }));
const snIdb = async (mode, fn) => { const db = await snDb(); return new Promise((ok, no) => { const t = db.transaction("pics", mode), r = fn(t.objectStore("pics")); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error || new Error("not saved")); }); };
async function snShrink(file, max) {
  const url = URL.createObjectURL(file);
  try { const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("not a picture")); i.src = url; }), k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k)); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", .82); } finally { URL.revokeObjectURL(url); }
}
async function snPut(data) { const id = uid() + uid(); SN_IMG[id] = data; try { await snIdb("readwrite", s => s.put(data, id)); } catch (e) { snSay("This phone is full, so the picture may not stay."); } return id; }
const snGet = async id => { if (!id) return ""; if (SN_IMG[id]) return SN_IMG[id]; try { const d = await snIdb("readonly", s => s.get(id)); if (d) SN_IMG[id] = d; return d || ""; } catch (e) { return ""; } };
// Throwing a picture away: it really goes; a copy waits only while the Undo button shows (ui.js undoNow runs UNDO_PICS).
const snDrop = id => { if (!id) return; const was = snGet(id), gone = was.then(() => { delete SN_IMG[id]; return snIdb("readwrite", s => s.delete(id)); }).catch(() => {});
  UNDO_PICS.push(async () => { await gone; const d = await was; if (d) { SN_IMG[id] = d; await snIdb("readwrite", s => s.put(d, id)); } }); };
async function snPaint(root) { for (const im of root.querySelectorAll("img[data-snimg]")) { const d = await snGet(im.dataset.snimg); if (d) im.src = d; else { im.hidden = true; const n = im.nextElementSibling; if (n && n.matches(".sn-gone")) n.hidden = false; } } }
const snFile = d => { const b = atob(d.split(",")[1]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new File([a], "picture.jpg", { type: "image/jpeg" }); };
function snPick(cam, then) { const i = document.createElement("input"); i.type = "file"; i.accept = "image/*"; if (cam) i.setAttribute("capture", "environment"); i.style.display = "none"; i.id = "snFile"; const old = document.getElementById("snFile"); if (old) old.remove();
  i.onchange = () => { const f = [...i.files]; i.remove(); if (f.length) then(f[0]); }; document.body.appendChild(i); i.click(); }

// ------------------------------------------------------------ 6. talking and listening
const snSay = (m, undo) => toast(m, !!undo);
function snSpeak(text, out) {                                                  // out = reading a page: its button says Stop until the voice is done
  try { if (!("speechSynthesis" in window)) return false; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(text).slice(0, 1500)), me = SN.say = out ? uid() : ""; u.lang = "en-US"; u.rate = sn().set.rate === "slow" ? .85 : 1;
    u.onend = u.onerror = () => { if (me && SN.say === me) { SN.say = ""; snRender(); } }; speechSynthesis.speak(u); if (out) snRender(); return true; } catch (e) { SN.say = ""; return false; }
}
const snHush = () => { SN.say = ""; try { if ("speechSynthesis" in window) speechSynthesis.cancel(); } catch (e) { /* no speech */ } };
const snCap = () => { const c = window.Capacitor; return c && c.Plugins && c.Plugins.SpeechRecognition; };
const snEars = () => !!(snCap() || window.SpeechRecognition || window.webkitSpeechRecognition);
function snHear(got, lost) {                                                   // one sentence; gives back a way to stop
  const C = snCap(), SR = window.SpeechRecognition || window.webkitSpeechRecognition; let over = false; const end = (f, x) => { if (!over) { over = true; f(x); } };
  if (C) { (async () => { try { if (C.requestPermissions) await C.requestPermissions(); const r = await C.start({ language: "en-US", maxResults: 1, partialResults: false, popup: true }); const t = r && r.matches && r.matches[0]; end(t ? got : lost, t || "none"); } catch (e) { end(lost, "none"); } })(); return () => { over = true; try { C.stop(); } catch (e) { /* stopped */ } }; }
  if (!SR) { end(lost, "cant"); return () => {}; }
  const r = new SR(); r.lang = "en-US"; r.interimResults = false; r.maxAlternatives = 1;
  r.onresult = e => end(got, e.results[0][0].transcript); r.onerror = e => end(lost, e.error === "not-allowed" || e.error === "service-not-allowed" ? "blocked" : "none"); r.onend = () => end(lost, "none");
  try { r.start(); } catch (e) { end(lost, "none"); } return () => { over = true; try { r.abort(); } catch (e) { /* stopped */ } };
}
// What she said -> what to do. Pure (tests call it): { go } a page, { call }, { text }, { add: {title, day, time, rep} }, { tell } or { ask } when it isn't sure.
const SN_NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 }, SN_N = Object.keys(SN_NUM).join("|") + "|1[0-2]|[1-9]", SN_MIN = { fifteen: "15", thirty: "30", "forty five": "45", "forty-five": "45", "oh five": "05", ten: "10", twenty: "20" };
// "Friday at ten", "half past two", "ten thirty", "three o'clock": the words people say, as the numbers the engine reads
const snNumT = s => { const h = w => SN_NUM[w.toLowerCase()] || Number(w); return String(s)
  .replace(new RegExp(`\\b(?:at\\s+)?(half|quarter|a quarter) past (${SN_N})\\b`, "gi"), (m, q, n) => `at ${h(n)}:${/half/i.test(q) ? "30" : "15"}`)
  .replace(new RegExp(`\\b(?:at\\s+)?(?:a )?quarter (?:to|till|of) (${SN_N})\\b`, "gi"), (m, n) => `at ${h(n) === 1 ? 12 : h(n) - 1}:45`)
  .replace(new RegExp(`\\b(?:at|by|around|about)\\s+(${SN_N})[ -](fifteen|thirty|forty[ -]five|oh five|twenty)\\b`, "gi"), (m, n, x) => `at ${h(n)}:${SN_MIN[x.toLowerCase()]}`)
  .replace(new RegExp(`\\b(?:(?:at|by|around|about)\\s+)?(${SN_N})\\s*o['’ ]?clock\\b`, "gi"), (m, n) => `at ${h(n)}`)
  .replace(new RegExp(`\\bat\\s+(${Object.keys(SN_NUM).join("|")})\\b`, "gi"), (m, n) => `at ${h(n)}`)
  .replace(new RegExp(`\\b(${Object.keys(SN_NUM).join("|")})\\s+([ap]\\.?\\s?m\\b\\.?|in the (?:morning|afternoon|evening))`, "gi"), (m, n, x) => `at ${h(n)} ${/^a|morning/i.test(x) ? "am" : "pm"}`)
  .replace(/\bat (\d{1,2})(:\d\d)? in the (morning|afternoon|evening)\b/gi, (m, n, x, w) => `at ${n}${x || ""} ${/morning/i.test(w) ? "am" : "pm"}`); };
// dumpWhen with those words. A time that is already over today means the next time it comes round.
const SN_WD = "(?:sun|mon|tues|wednes|thurs|fri|satur)day", SN_DATE = "(?:(?:the\\s+)?\\d{1,2}(?:st|nd|rd|th)\\b|(?:jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\\.?\\s+\\d|\\d{1,2}/\\d)";
// "in 20 minutes", "in half an hour", "in an hour and a half", "in two hours" -> minutes from now
const SN_IN = new RegExp(`\\bin\\s+(?:about\\s+)?(half an?|an?|a couple(?: of)?|\\d{1,3}|fifteen|twenty|thirty|forty[ -]five|${Object.keys(SN_NUM).join("|")})\\s*(minutes?|mins?|hours?|hrs?)(\\s+and\\s+a\\s+half)?\\b`, "i");
const snInMin = m => { const q = m[1].toLowerCase(), n = /^half/.test(q) ? .5 : /^an?$/.test(q) ? 1 : /^a couple/.test(q) ? 2 : { fifteen: 15, twenty: 20, thirty: 30 }[q] || (/^forty/.test(q) ? 45 : SN_NUM[q] || Number(q)); return Math.round((n + (m[3] ? .5 : 0)) * (/^h/i.test(m[2]) ? 60 : 1)); };
function snWhen(text) {
  let t = String(text), soon = 0; const inM = t.match(SN_IN); if (inM) { soon = snInMin(inM); if (soon > 0 && soon <= 1440) t = t.replace(inM[0], " "); else soon = 0; }
  t = t.replace(new RegExp(`\\b(?:(?:on|this|next)\\s+)?${SN_WD},?\\s+(?=${SN_DATE})`, "gi"), "");                  // "Friday October 16th": the date says which Friday
  const w = dumpWhen(snNumT(t)), am = /\b\d{1,2}(:\d\d)?\s*a\.?m\b|\bmorning\b/i.test(text), night = /\b(tonight|nights?|nightly|evenings?)\b/i.test(text) && !/\bnight before\b/i.test(text);
  if (soon) { const d = new Date(Date.now() + soon * 60000); w.day = ymd(d); w.time = hhmm(d); w.soon = soon; return w; }
  if (!w.time && w.rep === "daily") w.time = /\bevery\s*(night|evening)\b|\bnightly\b/i.test(text) ? "20:00" : /\bevery\s*morning\b/i.test(text) ? "09:00" : w.time;
  if (w.time && w.time < "12:00" && night && !am) w.time = snShift(w.time, 720);                                        // "every night at 9", "tomorrow night at 8"
  if (w.day && new RegExp(`\\bnext\\s+${SN_WD}\\b`, "i").test(t)) { const d = addDays(w.day, -7), p = parseDay(today()); if (d > today() && daysUntil(d) > (7 - p.getDay()) % 7) w.day = d; }   // "next Tuesday" said on Thursday is the coming one, like the button
  if (w.time && w.time <= nowT()) { if (!w.day && !w.rep) w.day = addDays(today(), 1); else if (w.day === today()) { const l = snShift(w.time, 720); if (w.time < "12:00" && l > nowT() && l <= "21:00" && !am) w.time = l; } } return w;
}
// The plan that words like "the hair appointment tomorrow" are about
const SN_SMALL = new Set("the and for with when what where time day cancel take off remove delete call not going that this have has does did will you your one can are was were change move skip reschedule please going".split(" "));
function snFindSaid(text, any) {
  const w = snWhen(text), W = String(w.rest || text).toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(" ").filter(x => x.length > 2 && !SN_SMALL.has(x)); let best = null; if (!W.length) return null;
  for (let i = 0; i <= 60; i++) { const d = addDays(today(), i); if (w.day && !any && w.day !== d) continue; snOcc(d).forEach(o => { const T = `${o.title} ${o.e.who || ""}`.toLowerCase(), n = o.done ? 0 : W.filter(x => T.includes(x)).length; if (n && (!best || n > best.n)) best = { n, o }; }); }
  return best ? best.o : w.day && !any ? snFindSaid(text, true) : null;
}
const snKeyOf = o => `${o.k === "g" ? "g" : ""}${o.id}|${o.d}`;
function snSaid(raw) {
  const t0 = snTxt(raw, 4000), t = t0.replace(/^(?:(?:hey|ok|okay)[, ]+)?(?:please|can you|could you|would you|i want to|i'?d like to|i would like to|i need to|i have to)[, ]+(?:please )?(?=\S)/i, ""), q = t.toLowerCase().replace(/[‘’]/g, "'").replace(/[.?!,]/g, ""), P = sn().people;
  // the whole name, then the first name, then who they are to her. "My daughter-in-law" is never the daughter, and a name that isn't on her list is nobody (the list opens).
  const who = s => { const c = x => ` ${String(x || "").toLowerCase().replace(/['’]s\b/g, "").replace(/[^a-z0-9à-ÿ ]/g, " ").replace(/\s+/g, " ").trim()} `, w = c(s).replace(/^ (my|the) /, " "); if (!w.trim()) return null;
    const n = P.find(p => c(p.n) === w) || P.filter(p => p.n.length > 1).find(p => w.includes(c(p.n))) || P.find(p => w.includes(` ${c(p.n).trim().split(" ")[0]} `)); if (n) return n;
    const r = P.filter(p => c(p.rel).trim() && w.includes(c(p.rel)) && !(/ in law | step | great | ex /.test(w) && !/ in law | step | great | ex /.test(c(p.rel)))).sort((a, b) => b.rel.length - a.rel.length || (b.main ? 1 : 0) - (a.main ? 1 : 0))[0]; if (!r) return null;
    return w.replace(c(r.rel), " ").split(" ").some(x => x.length > 2 && !/^(now|right|back|phone|cell|home|today|please|again|for|the|her|his|their|and|house|number|mobile|up)$/.test(x)) ? null : r; };
  let m; if (!q) return { ask: t0 };
  const mine = /^(remind|remember|don'?t (let me )?forget|add|put)\b/.test(q), told = SN_TOLD.test(q);
  if (!mine && /\b(911|9 1 1|nine one one|ambulance)\b|\bcall (the )?(police|fire department)\b|\bi (just )?(fell|have fallen)\b|\bi'?ve (just )?(fallen|had a (bad )?fall)\b|\bi (just )?had a (bad )?fall\b|\bi (can'?t|cannot|can not) (get up|breathe)\b|^emergency$/.test(q)) return { go: "card" };
  if (!mine && !told && /\bi('?m| am|'?ve| have| think i)\b.{0,30}\b(heart attack|a stroke|chest pains?)\b|\bmy chest (hurts?|is hurting)\b|^(help )?(chest pains?|heart attack|stroke)$/.test(q)) return { go: "card" };
  // Somebody wants something from her: the scam check comes before "a plan for today"
  if (!mine) { const r = snTold(t0); if (r.v === "stop" || (told && r.v && !P.some(p => q.split(" ").includes(p.n.toLowerCase().split(" ")[0])))) return { scam: t0, call: told && /\b(called|calls|calling|phone|says|said)\b/.test(q) }; }
  if (!mine && (m = q.match(/^(cancel|call off|skip|take off|delete|remove|i'?m not going to|i am not going to|change|move|reschedule)\b/))) { const o = snFindSaid(t); if (o) return { plan: snKeyOf(o) }; if (/^(cancel|call off|skip|resched)/.test(m[1])) return { go: "my-day" }; }
  const ques = !mine && (/^(what|what's|whats|when|when's|where|where's|who|who's|whose|which|why|how|did|do|does|is|are|am|was|were|have|has|should|will)\b/.test(q) || /\?\s*$/.test(t0)), w = snWhen(t);
  if (/\b(scam|trick|real or fake|is (this|it) (real|safe|true))\b/.test(q) && !mine) return { go: "scam-ask" };
  if (ques) {
    if (/\bwhat time is it\b|\bwhat day is (it|today)\b|\bwhat is the (date|time)\b|\bwhat'?s the (date|time)\b/.test(q)) return { tell: "clock" };
    if (/\b(what'?s|what is|whats)\b.*\bnext\b/.test(q)) return { tell: "next" };
    if (w.day && !/\b(bills?|pay|paid|owe)\b/.test(q) && /\b(what|what'?s|anything|plans?|calendar|busy|free|happening|scheduled)\b/.test(q)) return { tell: "day", day: w.day };
    if (/^(when|when's|what time|what day|where)\b/.test(q)) { const o = snFindSaid(t); if (o) return { tell: "plan", plan: snKeyOf(o) }; }
    if (/\b(what'?s|what is|whats)\b.*\b(day|plans?)\b/.test(q)) return { tell: "next" };
  }
  const chore = !ques && (mine || /\b(remind|remember|don'?t forget)\b/.test(q) || (t.length < 200 && !!(w.day || w.time)));
  if (!chore && (m = q.match(/^(please )?(call|phone|ring|dial)\s+(.+)$/))) { const p = who(m[3]); return p ? { call: p.id } : { go: "people" }; }
  if (!chore && (m = q.match(/^(please )?(text|message|write to|send a message to)\s+(.+)$/))) { const p = who(m[3]); return p ? { text: p.id } : { go: "people" }; }
  if (/^(my )?(day|calendar|plans?)$/.test(q)) return { tell: "next" };
  if (!ques && (m = t.match(/\b(?:remind me(?: to| about| that)?|remember(?: to)?|don['’]?t (?:let me )?forget(?: to)?|add|put)\b\s+(.*)/i) || (chore ? [t, t] : null))) { const x = snWhen(m[1]); return { add: { title: snTitle(dumpClean(x.rest) || m[1]), day: x.day || "", time: x.time || "", rep: x.rep || "", ...(x.soon && (mine || x.soon <= 45) ? { lead: 0 } : {}) } }; }
  const L = [[/\bread\b.*\b(letter|mail|this)\b|\b(letter|mail)\b/, "letter-photo"], ...(snMedsOn() ? [[/\b(medicines?|medications?|meds|pills?|prescriptions?|allerg\w*)\b/, "meds"]] : []), [/\bbills?\b|\b(pay|paid)\b/, "bills"], [/\b(papers?|title|deed|insurance)\b/, "papers"], [/\b(saving|savings|benefits?|discounts?)\b/, "savings"], [/\b(things to do|places?|eat|restaurants?|bored)\b/, "fun"], [/\b(emergency)\b/, "card"],
    [/\b(calculator|add up|how much is)\b/, "calc"], [/\b(setting|settings|bigger|color|dark)\b/, "my-settings"], [/\b(people|family|phone numbers?)\b/, "people"], [/\b(local help|near me|ride|meals?)\b/, "near"], [/\b(help|lost|stuck)\b/, "help"], [/\b(home|today|start)\b/, "today"]];
  const g = L.find(x => x[0].test(q)); return g ? { go: g[1] } : { ask: t0 };
}
function snTell(r) {                                                           // the answer in one sentence, from her own list
  const one = o => `${o.title}${o.t ? ` at ${snHm(o.t)}` : ""}${o.e.who ? `, with ${o.e.who}` : ""}`;
  if (r.tell === "clock") return `It is ${snHmP(nowT())}, ${snLong(today())}.`;
  if (r.tell === "plan") { const o = snFindPlan(r.plan); return o ? `${one(o)}. ${snDay(o.d)}${snDay(o.d) === snLong(o.d) ? "" : `, ${snShort(o.d)}`}.` : "I can’t find that on your list."; }
  if (r.tell === "day") { const L = snOcc(r.day).filter(o => !o.done); return L.length ? `${snDay(r.day)}: ${L.map(one).join(". ")}.` : `Nothing is on your list for ${snDay(r.day, false)}.`; }
  const o = snNext(); return o ? `Next is ${o.title}, at ${snHm(o.t)}${o.e.who ? `, with ${o.e.who}` : ""}.` : "Nothing else has a time today.";
}
const snTitle = s => { const t = snTxt(s, 90).replace(/^(to|about|that|me to)\s+/i, "").replace(/[.,;]+$/, "").replace(/\bmy\b/g, "your").replace(/\bMy\b/g, "Your"); return t ? t[0].toUpperCase() + t.slice(1) : ""; };

// ------------------------------------------------------------ 7. the AI helper: read a letter, check a message
// It works where the AI helper is on (aiOn). Without it, or without internet, the app says so and everything else still works.
const snAi = () => typeof aiOn === "function" && aiOn();
const snClean = (o, K) => { const r = {}; K.forEach(([k, n]) => { r[k] = snTxt(o && o[k], n); }); return r; };
// Why the helper didn't answer: not there (yet), used up for now, or busy
const snWhyNot = e => { const m = String(e && e.message || e); return /unknown task|switched on|active for|isn't on|no PASS|API key|passphrase|confirm your email/i.test(m) ? "noai" : /limit|left|tomorrow|today/i.test(m) ? "limit" : "busy"; };
async function snReadLetter(file, add, have) {                                 // have = the picture it already took (the reader was busy)
  const job = SN.job = uid(), old = add ? snBy("letters", add) : null; SN.why = ""; snPop("reading");
  let id = have && await snGet(have) ? have : ""; if (!id) { let pic = ""; try { if (!file) throw new Error("no picture"); pic = await snShrink(file, 1568); } catch (e) { if (SN.job === job) snPop("notpic"); return; } id = await snPut(pic); }
  SN.newpic = id; const ph = (old ? old.ph : []).concat(id).slice(0, 3); SN.pic = ph; if (SN.job !== job) return;
  const fail = w => { if (SN.job !== job) return; SN.why = w; snPop("cantread"); };
  if (navigator.onLine === false) return fail("off"); if (!snAi()) return fail("noai");
  let a = null; try { const b64 = []; for (const p of ph) b64.push((await snGet(p)).split(",")[1]); const j = await aiCall("sread", `Today is ${snLong(today())}, ${today()}.`, undefined, { image: b64[0], images: b64 }); a = aiJSON(j.text); } catch (e) { return fail(snWhyNot(e)); }
  if (SN.job !== job) return; if (!a || a.blurry || !snTxt(a.says)) return fail("blurry");
  const L = { id: old ? old.id : uid(), at: Date.now(), day: today(), ...snClean(a, [["who", 90], ["says", 600], ["want", 160], ["unsure", 300], ["tel", 60]]), by: snIsD(a.by) ? a.by : "", amt: Math.max(0, Number(a.amount) || 0), ph };
  const r = snLetterTricks(`${L.who}. ${L.says} ${L.want} ${L.unsure}`), v = snWorse(snWorse(r.v || "", a.scam === "stop" || a.scam === "care" ? a.scam : ""), old ? old.scam || "" : ""); L.scam = v;
  L.why = v ? [...new Set(r.why.concat(snTxt(a.scamwhy, 160) || [], old && old.scam ? old.why || [] : []))].slice(0, 3) : []; L.do = v ? SN_LETTER_DO[v] : ""; if (old && old.bill) L.bill = old.bill;
  sn().letters = [L, ...sn().letters.filter(x => x.id !== L.id)].slice(0, 200); snLog("I read a letter to you."); save(); SN.fresh = L.id; SN.pop = null; snGo("letter", L.id, true);
  if (sn().set.talk) snSpeak(snReadOut(), true);
}
// The list on the phone answers first. A clear trick needs no AI. Anything else asks the AI helper too, and the more careful answer wins.
async function snCheck(text, o = {}) {
  const t = snTxt(text, 6000), r = o.hit ? { v: o.v || "stop", why: o.why || [], do: o.do || "" } : snTold(t); let v = r.v, why = r.why.slice(), todo = r.do, ai = false, got = "";
  if (!t && !o.file && !o.hit) { snSay("Type what it said, or say it."); return; }
  const job = SN.job = uid();
  if (v !== "stop" && !o.hit && snAi() && navigator.onLine !== false) {
    snPop("checking");
    try { let x = {}; if (o.file) { const p = await snShrink(o.file, 1568); x = { image: p.split(",")[1], images: [p.split(",")[1]] }; }
      const j = await aiCall("sscam", t || "Read the picture.", undefined, x), a = aiJSON(j.text) || {}; if (SN.job !== job) return; got = snTxt(a.text, 600);
      if (got) { const r2 = snTricks(got); if (SN_LEVEL[r2.v] > (SN_LEVEL[v] || 0)) { v = r2.v; why = r2.why; todo = r2.do; } }
      if (["fine", "care", "stop"].includes(a.v)) { ai = true; const w = snWorse(v, a.v); if (w !== v) { v = w; why = (Array.isArray(a.why) ? a.why : []).map(x2 => snTxt(x2, 120)).filter(Boolean).slice(0, 3).concat(why).slice(0, 3); todo = snTxt(a.do, 200) || todo; } else if (!why.length) why = (Array.isArray(a.why) ? a.why : []).map(x2 => snTxt(x2, 120)).filter(Boolean).slice(0, 3); } }
    catch (e) { if (SN.job !== job) return; if (o.file && !t) { SN.why = snWhyNot(e); snPop("cantpic"); return; } }
  } else if (o.file && !t) { SN.why = navigator.onLine === false ? "off" : "noai"; snPop("cantpic"); return; }
  if (!v) { v = "care"; why = ["I found none of the common tricks.", "I can’t tell if it is real."]; }
  const C = { id: uid(), at: Date.now(), v, text: snTxt(t || got || o.t || "The picture you showed me", 300), why, do: todo, src: o.src || "message", ai }; if (o.hit) C.hit = o.hit;
  sn().checks = [C, ...sn().checks].slice(0, 100); snLog(`You checked a ${C.src === "call" ? "phone call" : "message"}. ${v === "stop" ? "It looked like a scam." : v === "care" ? "I said to be careful." : "It looked normal."}`); save(); SN.pop = null; SN.f = {}; snGo("scam", C.id, true);
  if (sn().set.talk) snSpeak(snReadOut(), true);
}

// ------------------------------------------------------------ 8. sending to a person: always her own text message, and only when she touches Send
const snSms = (tel, body) => `sms:${snDial(tel)}${isIOS() ? "&" : "?"}body=${encodeURIComponent(body)}`;
function snBody(what) {                                                        // the words that go. kind:id
  const [k, id] = String(what).split(":"), me = snTxt(S.name, 40), hi = me ? `From ${me}, with Senior Hub:\n` : "";
  if (k === "letter") { const L = snBy("letters", id); return L ? `${hi}I got a letter.${L.scam === "stop" ? " The app says STOP, it looks like a scam." : L.scam ? " The app says to be careful with it." : ""}\nFrom: ${L.who}\nIt says: ${L.says}\nThey want: ${L.want || "nothing"}${L.unsure ? `\nNot sure: ${L.unsure}` : ""}` : ""; }
  if (k === "scam") { const C = snBy("checks", id); return C ? `${hi}I got this: “${C.text}”\nThe scam check said: ${C.v === "stop" ? "Stop, it looks like a scam." : C.v === "care" ? "Be careful." : "It looks normal."}\nCan you look at it with me?` : ""; }
  if (k === "bill") { const b = snBy("bills", id); return b ? `${hi}A bill: ${b.who}, ${money(b.amt)}, ${b.off ? "paid" : `pay by ${snLong(b.due)}`}.` : ""; }
  if (k === "paper") { const p = snBy("papers", id); return p ? `${hi}A paper: ${p.t}.${p.where ? ` The real one is here: ${p.where}` : ""}` : ""; }
  if (k === "meds") { const M = sn().meds; return `${hi}${M.list.length ? "My medicine list is in the picture." : "My medicines and allergies."}${M.atext ? `\nI am allergic to: ${M.atext}` : ""}`; }
  if (k === "spot") { const p = (SN.spots || []).find(x => x.id === id); return p ? `${hi}Do you want to go to ${p.n} with me? It is in ${p.t}${p.st ? `, ${p.st}` : ""}.${/^https:\/\//.test(p.site || "") ? `\n${p.site}` : ""}` : ""; }
  if (k === "day") return snShareText();
  if (k === "month") { const from = Date.now() - 31 * 864e5; return `${hi}What I did in the last month:\n` + sn().act.filter(a => a.at > from).map(a => `${snShort(ymd(new Date(a.at)))}: ${a.t}`).slice(-60).join("\n"); }
  return "";
}
function snShareText() {                                                       // "My day", with only what is switched on
  const H = sn().share, t = today(), L = [], me = snTxt(S.name, 40);
  if (H.day) { const d = snOcc(t), n = snOcc(addDays(t, 1)); L.push("Today: " + (d.length ? d.map(o => `${o.title}${o.t ? " " + snHm(o.t) : ""}${o.e.who ? ` (with ${o.e.who})` : ""}${o.done ? ", done" : ""}`).join("; ") : "nothing planned") + "."); if (n.length) L.push("Tomorrow: " + n.map(o => `${o.title}${o.t ? " " + snHm(o.t) : ""}`).join("; ") + "."); }
  if (H.bills) { const g = snBillGroups(); L.push(g.pay.length ? "Bills to pay: " + g.pay.map(b => `${b.who} by ${snShort(b.due)}`).join("; ") + "." : "No bills to pay this month."); if (g.paid.length) L.push("Paid: " + g.paid.map(b => b.who).join(", ") + "."); }
  if (H.scam) { const c = sn().checks.filter(x => x.at > Date.now() - 7 * 864e5); if (c.length) L.push("Scam checks this week: " + c.slice(0, 5).map(x => `“${x.text.slice(0, 40)}” ${x.v === "stop" ? "(a scam)" : x.v === "care" ? "(be careful)" : "(normal)"}`).join("; ") + "."); }
  if (H.act) { const a = sn().act.filter(x => ymd(new Date(x.at)) === t); if (a.length) L.push("What I did: " + a.slice(-8).map(x => x.t).join(" ")); }
  return `${me ? `${me}’s day` : "My day"}, from Senior Hub:\n` + (L.join("\n") || "Nothing is switched on to share.");
}
const snPics = what => { const [k, id] = String(what).split(":"); return k === "letter" ? (snBy("letters", id) || {}).ph || [] : k === "paper" ? [].concat((snBy("papers", id) || {}).ph || []) : k === "bill" ? [].concat((snBy("bills", id) || {}).ph || []) : k === "meds" ? [...sn().meds.list, ...sn().meds.allerg] : []; };
async function snSendOut(text, title, pics) {                                  // "Someone else": the phone's own share list, or copied
  try { const files = []; for (const p of pics || []) { const d = await snGet(p); if (d) files.push(snFile(d)); } const x = files.length && navigator.canShare && navigator.canShare({ files }) ? { files, text, title } : { text, title };
    if (navigator.share) { await navigator.share(x); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(text); snSay("Copied. You can paste it in a message."); } catch (e) { snSay("This phone can’t send it from here."); }
}

// ------------------------------------------------------------ 9. the lock on My papers: 4 numbers, kept scrambled on this phone
const SN_LOCK_MS = 120000, SN_FORGOT = 864e5;
async function snHash(code, salt) { const b = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${code}`))); return [...b].map(x => x.toString(16).padStart(2, "0")).join(""); }
const snLocked = () => !!sn().lock && !SN.open;
const SN_PRIVATE = /^(papers|folder|paper|letters)$/;
const snHidden = () => { if (!snLocked()) return false; const p = SN.page, a = SN.arg; if (SN_PRIVATE.test(p)) return true; if (p === "paper-edit") return !!a; if (p === "letter") return a !== SN.fresh;
  if (p === "see") { const L = snBy("letters", SN.fresh || ""); return !!a && !(L && L.ph.includes(a)) && !sn().bills.some(b => b.ph === a); } return false; };
// The real time from our own website, so a changed clock doesn't open the papers early. 0 = no internet.
async function snTrueNow() { try { const r = await fetch(new URL("version.json", BASE_URL).href + "?t=" + Date.now(), { cache: "no-store" }), d = Date.parse(r.headers.get("date") || ""); return r.ok && d ? d : 0; } catch (e) { return 0; } }
async function snCode(n) {
  SN.code = n === "x" ? (SN.code || "").slice(0, -1) : ((SN.code || "") + n).slice(0, 4); snRender(true); if (SN.code.length < 4) return;
  const c = SN.code; SN.code = "";
  if (SN.pop && SN.pop.k === "setlock") {
    if (!SN.pop.first) { SN.pop = { k: "setlock", first: c }; return snRender(true); }
    if (SN.pop.first !== c) { SN.pop = { k: "setlock", bad: true }; return snRender(true); }
    const salt = uid() + uid(); sn().lock = { salt, h: await snHash(c, salt) }; SN.open = true; SN.pop = null; save(); snSay("Your papers are locked now."); return snRender(true);
  }
  if (await snHash(c, sn().lock.salt) === sn().lock.h) { SN.open = true; SN.bad = 0; delete sn().lock.forgot; saveLocal(); } else SN.bad = (SN.bad || 0) + 1;
  snRender(true);
}

// ------------------------------------------------------------ 10. moving around
const SN = { page: "", arg: "", back: [], pop: null, f: {}, form: "", draft: null, hist: 0, skip: 0, html: "", key: "", job: "", say: "", to: "", open: false, stop: null };
const snOver = () => document.body.classList.contains("bx-on") || !!document.querySelector(".sheet:not(.hidden), dialog[open], #mbPanel:not(.hidden)");   // Tools, Settings or the search box lies over this page
const snBox = () => document.getElementById("snApp");
// The phone's Back: one step for every page and popup, put there by the touch that opened it (a browser skips steps a page adds by itself). state.sn = how deep.
const snDepth = () => (SN.page === "today" || SN.page === "welcome" || !SN.page ? 0 : Math.max(1, SN.back.length)) + (SN.pop ? 1 : 0);
function snHist() { const want = snDepth(), n = SN.hist; if (want === n) return; SN.hist = want; try { if (want > n) for (let i = n + 1; i <= want; i++) history.pushState({ sn: i }, ""); else { SN.skip = 1; history.go(want - n); } } catch (e) { SN.skip = 0; /* the buttons still work */ } }
function snAfter(f) { if (!SN.skip) return f(); SN.after = f; clearTimeout(SN.aft); SN.aft = setTimeout(snAfterNow, 900); }   // dialing, a message or the search box: after our own step back, or that step would close it again
function snAfterNow() { clearTimeout(SN.aft); SN.skip = 0; const f = SN.after; SN.after = null; if (f) f(); }
function snGo(page, arg = "", swap) {
  if (!SN_P[page]) page = "today"; snEarsOff(); snHush(); if (SN.pop) SN.pop = null;
  const here = [SN.page, SN.arg], i = SN.back.findIndex(b => b[0] === page && b[1] === arg);
  if (page === "today") SN.back = []; else if (i >= 0) SN.back.length = i; else if (!swap && SN.page && SN.page !== "lock" && (here[0] !== page || here[1] !== arg)) SN.back.push(here); if (SN.back.length > 20) SN.back.shift();
  if (page !== "person-edit") { SN.mainNew = false; SN.ppic = undefined; } if (SN.form !== `${page}:${arg || ""}`) SN.form = ""; if (!/^(letters|letter|see)$/.test(page)) SN.to = ""; SN.page = page; SN.arg = String(arg || ""); SN.zoom = false; if (page !== "today") SN.did = null; snRender(true); snHist(); scrollTo(0, 0); const h = snBox() && snBox().querySelector("h1"); if (h) { h.tabIndex = -1; try { h.focus({ preventScroll: true }); } catch (e) { /* old phone */ } }
}
function snBack() { const b = SN.back.pop(); if (b) { const keep = SN.back.slice(); snGo(b[0], b[1], true); SN.back = b[0] === "today" ? [] : keep; } else snGo("today"); }
function snPop(k, o = {}) { const A = document.activeElement, from = SN.from; if (k === null) { snEarsOff(); SN.pop = null; SN.from = ""; } else { if (!SN.pop) SN.from = A && A.closest && A.closest("#snApp main") ? A.dataset.snact || A.dataset.sngo || "" : ""; SN.pop = { k, ...o }; } snRender(true); snHist(); const b = snBox() && snBox().querySelector(".sn-pop h2"); if (k && b) { b.tabIndex = -1; try { b.focus({ preventScroll: true }); } catch (e) { /* old phone */ } }
  if (k === null && from && snBox()) { const e = [...snBox().querySelectorAll("main button")].find(x => x.dataset.snact === from || x.dataset.sngo === from); if (e) try { e.focus({ preventScroll: true }); } catch (x) { /* gone */ } } }
const snEarsOff = () => { if (SN.stop) { const f = SN.stop; SN.stop = null; f(); } };
if (typeof window !== "undefined" && typeof MODE !== "undefined" && MODE === "senior") window.addEventListener("popstate", e => {
  const n = Number(e.state && e.state.sn) || 0; if (n === SN.hist) { SN.skip = 0; setTimeout(snAfterNow, 0); return; }          // our own step, or another layer's (Tools, Settings, the search box)
  const ours = SN.skip || n > SN.hist; SN.skip = 0; SN.hist = n; if (ours) return snHist(); if (SN.pop) { SN.job = ""; snPop(null); } else snBack(); });
// ---- 12. A form is filled from its record every time it opens, so a half-open page that comes back never saves empty boxes over it
const SN_FORM = {
  add: () => { const d = SN.draft; SN.f = { what: d ? d.src || d.title || "" : "" }; }, "add-time": () => { SN.f = { ttime: SN.draft ? SN.draft.time : "" }; },
  "add-more": () => { const d = SN.draft || {}; SN.f = { where: d.where || "", who: d.who || "", ptel: d.tel || "", ride: d.ride ? String(d.ride) : "" }; },
  "person-edit": a => { const p = a && snBy("people", a); SN.f = p ? { pn: p.n, prel: p.rel, ptel: p.tel } : {}; SN.ppic = p ? p.pic || "" : undefined; },
  "bill-edit": a => { const b = a && snBy("bills", a); SN.bfrom = ""; SN.f = b ? { bwho: b.who, bamt: b.amt ? b.amt.toFixed(2) : "", bdue: b.due, btel: b.tel || "" } : {}; SN.brep = b ? b.rep || "" : "monthly"; },
  "card-edit": () => { const c = sn().card; SN.f = { cn: c.n || S.name || "", caddr: c.addr || "", cnote: c.note || "" }; },
  "med-edit": () => { SN.f = { matext: sn().meds.atext || "" }; },
  "paper-edit": a => { const p = a && snBy("papers", a); SN.f = { pt: p ? p.t : "", pwhere: p ? p.where || "" : "" }; SN.pp = p ? p.ph || "" : ""; SN.pf = p ? p.f : "house"; } };
function snForm(page, arg, f, more) { SN.form = `${page}:${arg}`; SN.f = f; if (more) Object.assign(SN, more); snGo(page, arg); }   // a new form that starts with something in it

// ------------------------------------------------------------ 11. drawing
function snLook() { const r = document.documentElement, s = sn().set; r.dataset.sncolor = s.color; if (themeOwnLook(themeIsDark(s.dark))) r.dataset.sndark = ""; else delete r.dataset.sndark; document.body.classList.add("snapp"); const m = document.getElementById("themeColor"); if (m) m.content = getComputedStyle(r).getPropertyValue("--sn-blue").trim() || "#1a3fae";   /* the phone's top line matches the blue bar */ }
window.hubThemeHook = () => snRender(true);   // 12/25 Light or dark (features.js): one switch with "Dark screen"
function snRender(force) {
  let box = snBox(); if (!box) { box = document.createElement("div"); box.id = "snApp"; document.getElementById("cards").after(box); box.addEventListener("click", snTap); box.addEventListener("input", snType); }
  if (!SN.page) { try { SN.hist = Number(history.state && history.state.sn) || 0; } catch (e) { SN.hist = 0; } SN.page = sn().set.hi ? "today" : "welcome"; const h = location.hash.slice(1).split(":"); if (sn().set.hi && SN_P[h[0]]) { SN.page = h[0]; SN.arg = h[1] || ""; } }
  if (!sn().set.hi && !SN.page.startsWith("welcome")) { SN.page = "welcome"; SN.arg = ""; SN.back = []; SN.pop = null; SN.open = false; SN.f = {}; SN.form = ""; }
  if (SN.page.startsWith("welcome") && sn().set.hi) SN.page = "today";           // Undo after Start over
  const a = document.activeElement; if (!force && a && box.contains(a) && a.matches("input, textarea, select")) return;         // never empty a half-typed box
  snLook(); const p = snHidden() ? "lock" : SN.page;
  if (SN_FORM[p] && SN.form !== `${p}:${SN.arg}`) { SN_FORM[p](SN.arg); SN.form = `${p}:${SN.arg}`; }
  let body; try { body = SN_P[p](SN.arg) || SN_P.today(""); } catch (e) { console.warn("Senior Hub page", p, e); body = SN_P.today(""); }
  const tab = snTab(p), nav = SN.page.startsWith("welcome") ? "" : `<nav aria-label="Menu"${SN.pop ? " inert" : ""}><strong>${SN_MARK}Senior Hub</strong>${SN_TABS.map(([g, i, t]) => `<button type="button" data-sngo="${g}"${g === tab ? ' class="sn-on" aria-current="page"' : ""}>${snIc(i, 30)}<span>${t}</span></button>`).join("")}</nav>`;
  const html = `${nav}<main${SN.pop ? " inert aria-hidden=\"true\"" : ""}><section class="sn-s sn-on sn-p-${p}${nav ? " sn-tabbed" : ""}${SN.zoom ? " sn-zoomed" : ""}">${snBar()}${body}</section></main>${SN.pop ? `<section class="sn-s sn-pop sn-on"><div class="sn-sheet" role="dialog" aria-modal="true" aria-label="${esc(snPopName(SN.pop.k))}">${snPopHtml(SN.pop)}</div></section>` : ""}`;
  snHist(); if (html === SN.html) return; const k = a && box.contains(a) ? a.dataset.sngo || a.dataset.snact || a.id : "", y = scrollY; SN.html = html; box.innerHTML = html;
  if (SN.f) box.querySelectorAll("[data-snf]").forEach(e => { const v = SN.f[e.dataset.snf]; if (v !== undefined && e.value !== v) e.value = v; });
  if (k) { const e = [...box.querySelectorAll("button, [id]")].find(x => x.dataset.sngo === k || x.dataset.snact === k || x.id === k); if (e) try { e.focus({ preventScroll: true }); } catch (x) { /* gone */ } }
  scrollTo(0, y); snPaint(box); document.body.classList.toggle("sn-lockscroll", !!SN.pop);
}
function snFindOffer(v) { const w = String(v || "").toLowerCase().split(/\s+/).filter(Boolean); let n = 0; snBox().querySelectorAll(".sn-offer").forEach(c => { const on = w.every(x => c.dataset.q.includes(x)); c.hidden = !on; n += on; }); const z = document.getElementById("snNone"); if (z) z.hidden = n > 0; }
function snType(e) { const k = e.target.dataset && e.target.dataset.snf; if (!k) return; SN.f[k] = e.target.value; if (e.target.maxLength > 300 && e.target.value.length >= e.target.maxLength) snSay("That is as much as I can read at once. Check it in two parts."); if (k === "what") snWhenLine(); if (k === "q") snFindOffer(e.target.value); if (k === "heard") snEarsOff(); if (k === "ttime" && snIsT(e.target.value) && SN.draft) { SN.draft.time = e.target.value; const n = document.getElementById("snTime"); if (n) n.textContent = snHmP(SN.draft.time); } }
const snReadOut = () => [...snBox().querySelectorAll(".sn-on:not(.sn-pop) .sn-read")].map(x => x.innerText.replace(/\n+/g, ". ")).join(". ");
function snTap(e) {
  const pop = e.target.classList && e.target.classList.contains("sn-pop") ? e.target : null; if (pop) { SN.job = ""; snPop(null); return; }
  const b = e.target.closest("[data-sngo], [data-snact]"); if (!b) return; const d = b.dataset;
  if (d.snact) { const i = d.snact.indexOf(":"), k = i < 0 ? d.snact : d.snact.slice(0, i), v = i < 0 ? "" : d.snact.slice(i + 1); if (SN_ACT[k]) { try { const r = SN_ACT[k](v, b); if (r && r.catch) r.catch(x => { console.warn("Senior Hub", k, x); }); } catch (x) { console.warn("Senior Hub", k, x); snSay("That didn’t work. Try it once more."); } } if (!d.sngo) return; }
  const [p, ...r] = d.sngo.split(":"); if (p === "back") return snBack(); snGo(p, r.join(":"));
}
if (typeof document !== "undefined" && typeof MODE !== "undefined" && MODE === "senior") {
  document.addEventListener("keydown", e => { if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return; const t = e.target; if (snOver()) return;
    if (e.key === "Escape") { if (SN.pop) { SN.job = ""; snPop(null); } else if (SN.page !== "welcome") snBack(); return; }
    if (SN.page === "calc" && !SN.pop) { const c = /^[\d.+]$/.test(e.key) ? e.key : { "-": "−", "*": "×", x: "×", "/": "÷", "=": "=", Enter: "=", Delete: "Clear", c: "Clear" }[e.key]; if (c && !(e.key === "Enter" && t && t.matches && t.matches("button"))) { e.preventDefault(); return snNum(c); } }
    if (!/^\d$/.test(e.key) || (t && t.matches && t.matches("input, textarea, select"))) return; const s = snBox().querySelector(".sn-pop.sn-on") || snBox().querySelector("main .sn-on"); if (!s) return;
    if (s.querySelector(".sn-pad[data-code]")) { e.preventDefault(); snCode(e.key); return; } const b = [...s.querySelectorAll("button")].find(x => { const i = x.querySelector("i"); return i && i.textContent.trim() === e.key; }); if (b) { e.preventDefault(); b.click(); } });
  let gone = 0; document.addEventListener("visibilitychange", () => { if (document.hidden) { gone = Date.now(); snEarsOff(); snHush(); SN.did = null; } else { if (SN.open && gone && Date.now() - gone > SN_LOCK_MS) { SN.open = false; SN.fresh = ""; if (snHidden()) { SN.pop = null; SN.f = {}; snRender(true); } } snRender(); } });
}

// ------------------------------------------------------------ 12. what every button does
const snKeep = k => snTxt(SN.f[k], 300);
function snWhenLine() { const el = document.getElementById("snWhen"); if (!el) return; const w = snWhen(SN.f.what || ""); el.innerHTML = w.day || w.time ? snWide("", "check", `${w.day ? snDay(w.day) : "Today"}${w.time ? ` at ${snHmP(w.time)}` : ""}`, { act: "addnext", c: "sn-go", sub: "I heard that. Touch to go on." }) : ""; }
function snNewPlan(o) { SN.draft = { id: "", title: "", day: "", time: "", rep: "", rep0: "", where: "", who: "", tel: "", ride: 0, ...o }; SN.f = { what: SN.draft.title }; if (o && (o.day || o.time)) SN.draft.src = SN.draft.title; }
function snNextHour(day) { if (day !== today()) return "10:00"; const h = new Date().getHours() + 1; return h > 23 ? "23:55" : `${pad(Math.max(8, h))}:00`; }
function snToTime(day) { const d = SN.draft || (snNewPlan({}), SN.draft), said = SN.f.what || d.title || "", w = snWhen(said), other = d.src !== undefined && d.src !== said;   // another sentence than last time: its own day and time
  if (other && d.id) { if (w.day) d.day = w.day; if (w.time) d.time = w.time; if (w.rep) d.rep = w.rep; } else if (other) { d.time = ""; d.rep = ""; d.rep0 = ""; d.day = ""; } if (day) d.day = day; const title = snTitle(dumpClean(w.rest) || SN.f.what || d.title); if (!title) { snSay("Say or type what it is first."); const i = document.getElementById("snWhat"); if (i) i.focus(); return; }
  if (w.soon && (w.soon <= 45 || /\b(remind|remember|forget)\b/i.test(said))) d.lead = 0; else if (other) delete d.lead;
  d.src = said; d.title = title; d.day = d.day || w.day || today(); d.time = d.time || w.time || snNextHour(d.day); d.rep = d.rep || w.rep || ""; d.rep0 = d.rep || d.rep0 || ""; SN.f = {}; snGo("add-time"); }
const snFindPlan = v => { const [id, d] = String(v).split("|"); const day = snIsD(d) ? d : today(); return snOcc(day).find(o => (o.k === "g" ? "g" : "") + o.id === id) || (S.events.find(e => e.id === id) ? { k: "e", id, d: day, t: S.events.find(e => e.id === id).time || "", title: S.events.find(e => e.id === id).title, e: S.events.find(e => e.id === id), done: false } : null); };
const SN_ACT = {
  close: () => { SN.job = ""; snPop(null); }, pop: v => { const [k, ...r] = v.split("|"); snPop(k, { v: r.join("|") }); },
  read: () => { if (SN.say) { snHush(); return snRender(true); } if (!snSpeak(snReadOut(), true)) snSay("This phone can’t read out loud."); }, hush: () => { snHush(); snRender(true); },
  // ---- setting up
  name: () => { S.name = snTxt(SN.f.name !== undefined ? SN.f.name : S.name, 40); save(); snGo("welcome-size"); }, size: v => { textSizeSet(v === "1" ? "" : v === "2" ? "big" : "max"); snSay(`Words are now: ${["", "Normal", "Bigger", "Biggest"][v]}`); snRender(true); },
  ready: () => { sn().set.hi = true; save(); SN.back = []; snGo("today"); }, helperfirst: () => { sn().set.hi = true; save(); SN.back = [["today", ""]]; SN.f = {}; SN.mainNew = true; snGo("person-edit", "", true); },
  // ---- plans
  did: v => { const [id, day] = v.split("|"), d = snIsD(day) ? day : today(); v = `${id}|${d}`; const D = sn().done, k = v, on = D[k] = !D[k]; if (!on) delete D[k]; Object.keys(D).forEach(x => { if (x.slice(-10) < addDays(today(), -40)) delete D[x]; }); const o = snFindPlan(v); if (on && o) snDidSet(`did:${v}`, o.title); else SN.did = null; if (on && o) snLog(`${o.title}. Done.`); snSave(); snSay(on ? "Good. That’s done." : "OK, put back."); },
  paid: v => { snPay(v); const b = snBy("bills", v); snDidSet(`unpaid:${v}`, b ? b.who : ""); snSave(); snSay("Good. Marked paid today."); if (SN.page === "bill") snGo("bills"); },
  unpaid: v => { snUnpay(v); SN.did = null; snSave(); snSay("OK, it is back on your list."); },
  add: v => { snNewPlan({ title: v || "" }); snGo("add"); }, addday: v => { if (!SN.draft) snNewPlan({}); snToTime(v); }, addnext: () => { if (!SN.draft) snNewPlan({}); snToTime(); },
  otherday: (v, b) => { const i = document.getElementById("snDate"); if (i) { i.hidden = false; try { i.showPicker(); } catch (e) { i.focus(); } i.onchange = () => { const g = document.getElementById("snDateGo"); if (g) g.innerHTML = snIsD(i.value) ? snWide(SN.draft && SN.draft.day ? 7 : 6, "check", snDay(i.value) === snLong(i.value) ? snLong(i.value) : `${snDay(i.value)}, ${snShort(i.value)}`, { act: `addday:${i.value}`, c: "sn-go", sub: "Touch to use this day." }) : ""; }; } },
  shift: v => { const d = SN.draft, t = snShift(d.time, +v); if (+v < 0 && !d.rep && d.day === today() && t <= nowT()) return snSay(`${snHmP(t)} is already over today.`); d.time = t; SN.f.ttime = t; snRender(true); const n = document.getElementById("snTime"); if (n) n.setAttribute("aria-live", "polite"); },
  weekly: () => { const d = SN.draft; d.rep0 = d.rep || d.rep0 || "weekly"; d.rep = d.rep ? "" : d.rep0; snRender(true); snSay(d.rep ? `It comes back ${snRepW(d.rep)} now.` : "Just this once."); }, redo: () => snGo("add"),
  more: () => snGo("add-more"), moredone: () => { const tel = snTxt(SN.f.ptel, 60), ride = snMins(SN.f.ride); if (ride === null) return snSay("I can’t read how long the ride is. Type the minutes, like this: 45"); if (snBadTel(tel)) return snSay("That phone number is not whole. Check it, or leave it empty."); Object.assign(SN.draft, { where: snKeep("where"), who: snTxt(SN.f.who, 60), tel, ride }); SN.f = {}; snBack(); },
  saveplan: () => { const d = SN.draft; if (!d || !d.title) return snGo("add"); const now = Date.now(), st = atMs(d.day, d.time); if (!d.rep && st <= now) return snPop("past");   // never a reminder for a time that is over
    let e = d.id ? S.events.find(x => x.id === d.id) : null; const was = e ? { rep: e.rep || "none", day: e.day, time: e.time } : null; if (e) snap(); else { e = { id: uid() }; S.events.push(e); }
    // a plan that comes back keeps its first day, unless the day or the repeat was changed; one that stops coming back stays on the day she opened
    const day = was && d.rep && d.rep === was.rep && d.day === d.day0 ? was.day : d.day; Object.assign(e, { day, time: d.time, title: d.title, where: d.where || "", rep: d.rep || "none" }); ["who", "tel", "ride"].forEach(k => { if (d[k]) e[k] = d[k]; else delete e[k]; }); if (d.lead === 0 || d.lead > 0) e.lead = d.lead; else delete e.lead;
    if (Array.isArray(e.skip)) { e.skip = d.rep ? e.skip.filter(x => x !== d.day) : []; if (!e.skip.length) delete e.skip; } if (was && was.time !== d.time) delete sn().done[`${e.id}|${d.day}`];
    if (was) { const moved = was.time !== d.time || (d.day0 || was.day) !== d.day; sn().again = sn().again.filter(a => !(a.ref && a.ref.k === "plan" && a.ref.id === e.id && (moved || a.soon))).map(a => a.ref && a.ref.k === "plan" && a.ref.id === e.id ? { ...a, b: `${e.title}.` } : a); }
    const at = st - snLead(e) * 60000, hm = x => snHmP(hhmm(new Date(x))); let say;
    if (d.rep) say = `Saved. It comes back ${snRepW(d.rep)}. I remind you at ${hm(at)}.`; else if (at > now) say = `Saved. The reminder is for ${hm(at)}${d.day === today() ? "" : `, ${snDay(ymd(new Date(at)), false)}`}.`;
    else { const n = Math.max(now + 60000, st - 300000), key = `sn:e${e.id}:${d.day}${d.time}`; sn().fired[key] = S.remind.fired[key] = now; sn().again = sn().again.concat({ id: uid(), at: n, t: "A reminder", b: `${e.title}, ${snHm(e.time)}.`, soon: 1, ref: { k: "plan", id: e.id, d: d.day } }).slice(-40); say = `Saved. It is soon, so I remind you at ${hm(n)}.`; }
    snLog(`You ${was ? "changed" : "added"} “${d.title}.”`); SN.draft = null; save(); SN.back = [["today", ""]]; snGo("my-day", daysUntil(d.day) > 13 ? "more" : "", true); snSay(say, !!was); snAskBell(); },
  tomorrow: () => { if (!SN.draft) return snPop(null); SN.draft.day = addDays(today(), 1); SN.pop = null; SN_ACT.saveplan(); },
  change: v => { const o = snFindPlan(v); if (!o || o.k === "g") return; const e = o.e, rep = e.rep === "none" ? "" : e.rep || ""; snNewPlan({ id: e.id, title: e.title, day: o.d, day0: o.d, time: o.t || "10:00", rep, rep0: rep, where: e.where || "", who: e.who || "", tel: e.tel || "", ride: snRide(e), ...(e.lead === 0 || e.lead > 0 ? { lead: e.lead } : {}) }); SN.draft.src = e.title; SN.f = {}; snGo("add-time"); },
  skipone: v => { const o = snFindPlan(v); if (o) { snap(); o.e.skip = (Array.isArray(o.e.skip) ? o.e.skip : []).concat(o.d); snLog(`“${o.title}” is off for ${snDay(o.d, false)}.`); save(); snSay("Off, just this time.", true); } SN.pop = null; snGo("my-day"); },
  dropplan: v => { const o = snFindPlan(v); if (o) { snap(); S.events = S.events.filter(e => e.id !== o.id); snLog(`You took “${o.title}” off.`); save(); snSay("It is off your list.", true); } SN.pop = null; snGo("my-day"); },
  later: v => { const r = SN.due, o = snFindPlan(v || ""); if (r && SN.pop && SN.pop.k === "due") { snAgain(10, r.title, r.body, r.ref); save(); snPop(null); snSay(`I will tell you again at ${snHmP(hhmm(new Date(Date.now() + 600000)))}.`); } else if (o) { snAgain(60, "A reminder", `${o.title}.`, { k: "plan", id: o.id, d: o.d }); save(); snSay("I will tell you again in an hour."); } },
  // ---- people
  call: v => snPop("call", { v }), dial: v => { const i = v.indexOf("|"), n = v.slice(i + 1), d = snDial(i < 0 ? v : v.slice(0, i)); SN.pop = null; snRender(true); if (!d) return snSay("That phone number is not whole. Check it first."); snLog(`You called ${n || v}.`); saveLocal(); snAfter(() => { location.href = `tel:${d}`; }); },
  text: v => { const p = snBy("people", v); if (!p || !snDial(p.tel)) return snSay("There is no phone number yet. Touch Change."); location.href = `sms:${snDial(p.tel)}`; },
  newperson: () => { SN.mainNew = false; snGo("person-edit"); }, editperson: v => { if (snBy("people", v)) snGo("person-edit", v); }, lettersfor: v => { snGo("letters"); SN.to = v; snRender(true); },
  contact: async () => { try { const [c] = await navigator.contacts.select(["name", "tel"], { multiple: false }); if (c) { SN.f.pn = snTxt((c.name || [])[0], 40); SN.f.ptel = snTxt((c.tel || [])[0], 30); snRender(true); } } catch (e) { snSay("Type the name and the number here."); } },
  ppic: () => snPick(false, async f => { try { SN.ppic = await snPut(await snShrink(f, 400)); snRender(true); } catch (e) { snSay("That isn’t a picture."); } }),
  saveperson: v => { const n = snTxt(SN.f.pn, 40), tel = snTxt(SN.f.ptel, 60); if (!n) return snSay("Type a name first."); if (snBadTel(tel)) return snSay("That phone number is not whole. Check it, or leave it empty."); let p = v ? snBy("people", v) : null, isNew = !p; if (p) snap(); if (!p) { p = { id: uid() }; sn().people.push(p); }
    p.n = n; p.rel = snTxt(SN.f.prel, 40); p.tel = tel; if (SN.ppic !== undefined && SN.ppic !== p.pic) { if (p.pic) snDrop(p.pic); p.pic = SN.ppic; } if (SN.mainNew) { sn().people.forEach(x => { delete x.main; }); p.main = true; } const first = SN.mainNew; SN.mainNew = false; SN.f = {}; SN.ppic = undefined; if (isNew) snLog(`You added ${n} to your people.`); save(); SN.back = [["today", ""], ["people", ""]]; if (first) { SN.back = [["today", ""]]; snGo("helper", "", true); } else snGo("person", p.id, true); snSay("Saved.", !isNew); },
  dropperson: v => { const p = snBy("people", v); if (p) { snap(); sn().people = sn().people.filter(x => x.id !== v); SN_OK = S.sn; save(); snSay(`${p.n} is off your list.`, true); } SN.pop = null; SN.back = [["today", ""]]; snGo("people", "", true); },
  makemain: v => { const p = snBy("people", v); if (!p) return; sn().people.forEach(x => { delete x.main; }); p.main = true; snLog(`${p.n} helps you now.`); save(); snGo("helper"); snSay(`${p.n} is your helper now.`); }, nomain: () => { const p = snMain(); if (p) { delete p.main; snLog(`You stopped sharing with ${p.n}.`); save(); } SN.pop = null; snGo("help"); snSay("Done. Nobody is your helper now."); },
  // ---- letters
  shoot: v => snPick(true, f => snReadLetter(f, v)), usepic: v => snPick(false, f => snReadLetter(f, v)), readagain: v => snReadLetter(null, v, SN.newpic),
  remletter: v => { const L = snBy("letters", v); if (!L) return; if (L.by && L.by > today()) { const d = addDays(L.by, -1) < today() ? today() : addDays(L.by, -1), t = d === today() && nowT() > "09:00" ? snShift(nowT(), 60) : "09:00"; snRemAt(d, t, "A reminder from your letter", `${L.want || L.who}. By ${snDay(L.by, false)}.`, { k: "letter", id: L.id }); save(); snSay(`Done. I will remind you ${snDay(d, false)} at ${snHmP(t)}.`); snAskBell(); } else SN_ACT.add(L.want || L.who); },
  // A letter becomes a bill: v = letter | m (every month) or o (once) | new, or the id of the bill it belongs to. Only Save or a clear answer makes or changes one.
  tobill: v => { const [id, rep, use] = v.split("|"), L = snBy("letters", id); if (!L || L.scam) return; const who = snWho1(L.who) || "A bill", same = sn().bills.filter(b => b.who.toLowerCase() === who.toLowerCase()), mon = same.find(b => b.rep), once = same.find(b => !b.rep && !b.off);
    if (!use && !mon && once) return snPop("samebill", { v: `${id}|${once.id}` }); const b = use === "new" ? null : use ? snBy("bills", use) : mon || null; if (!b && !rep) return snPop("often", { v: use === "new" ? `${id}|new` : id });
    if (b) { if (L.by && b.log.some(x => x.due === L.by || (b.rep === "monthly" && snIsD(x.due) && Math.abs(daysUntil(x.due) - daysUntil(L.by)) <= 14))) { SN.pop = null; L.bill = b.id; save(); snGo("bill", b.id); return snSay("You already marked this one paid."); } snap(); SN.pop = null; if (L.amt && b.amt !== L.amt) b.was = b.amt; b.amt = L.amt || b.amt; if (L.by) { b.dom = snDom(b, L.by); b.due = L.by; } delete b.off; b.ph = L.ph[0] || b.ph || ""; L.bill = b.id; snLog(`You changed the bill from ${who}.`); save(); snGo("bill", b.id); snSay("Your bill is changed.", true); return snAskBell(); }
    if (!L.by) { SN.pop = null; snForm("bill-edit", "", { bwho: who, bamt: L.amt ? L.amt.toFixed(2) : "", bdue: "", btel: snDial(L.tel) ? L.tel : "" }, { brep: rep === "m" ? "monthly" : "", bfrom: L.id }); return snSay("Pick the day it is due. Then touch Save it."); }
    snap(); SN.pop = null; const n = { id: uid(), who, amt: L.amt, due: L.by, rep: rep === "m" ? "monthly" : "", log: [], dom: Number(L.by.slice(8)), ph: L.ph[0] || "", from: L.id }; if (snDial(L.tel)) { n.tel = L.tel; n.telp = 1; } sn().bills.push(n); L.bill = n.id; snLog(`You added the bill from ${who}.`); save(); snGo("bill", n.id); snSay("It is in your bills. The reminder is the day before.", true); snAskBell(); },
  // The bill a scam letter made goes away with it; one that was there before only keeps its mark. A reminder she asked for stays, unless the letter was a scam.
  dropletter: v => { const L = snBy("letters", v); if (L) { snap(); const b = L.bill && snBy("bills", L.bill), bad = L.scam === "stop"; if (b && bad) { if (b.from === L.id && !b.log.length) sn().bills = sn().bills.filter(x => x !== b); else b.bad = 1; }
    sn().again = sn().again.filter(a => !(bad && a.ref && a.ref.k === "letter" && a.ref.id === v)).map(a => a.ref && a.ref.k === "letter" && a.ref.id === v ? { ...a, ref: b ? { k: "bill", id: b.id, due: b.due } : undefined } : a); sn().letters = sn().letters.filter(x => x.id !== v); L.ph.filter(p => !sn().bills.some(b => b.ph === p) && !sn().papers.some(x => x.ph === p)).forEach(snDrop); save(); snSay("Thrown away.", true); } SN.pop = null; SN.back = [["today", ""]]; snGo("letters", "", true); },
  keeppic: () => { SN.pop = null; const p = SN.newpic || (SN.pic || [])[0] || ""; snForm("paper-edit", "", { pt: "", pwhere: "" }, { pp: p, pf: "house" }); },
  // ---- scams
  check: () => snCheck(SN.f.msg), scampic: () => snPick(false, f => snCheck("", { file: f })), scamcam: () => snPick(true, f => snCheck("", { file: f })), hit: v => { const c = SN_CALLS.find(x => x[0] === v); if (c) snCheck("", { hit: v, v: c[6] || "stop", why: c[3], do: c[4], t: c[5], src: "call" }); },
  keep: v => { const k = sn().saved, i = k.indexOf(v); if (i < 0) k.push(v); else k.splice(i, 1); snSave(); snSay(i < 0 ? "Saved. It is under View saved offers." : "Taken off your saved list."); },
  alert: () => { const d = SN.draft; if (!d) return; const L = [undefined, 0, 15, 30, 60, 120, 1440], i = L.indexOf(d.lead); d.lead = L[(i + 1) % L.length]; if (d.lead === undefined) delete d.lead; snRender(true); snSay(snAlertW(snLead(d)) + "."); },
  web: v => { const u = SN_WEB[v]; if (u) window.open(u, "_blank", "noopener"); }, way: v => window.open(snWhere(v), "_blank", "noopener"),
  // ---- bills
  newbill: () => snGo("bill-edit"), editbill: v => { if (snBy("bills", v)) snGo("bill-edit", v); }, brep: () => { SN.brep = SN.brep === "monthly" ? "" : "monthly"; snRender(true); },
  savebill: v => { const who = snTxt(SN.f.bwho, 60), amt = snAmt(SN.f.bamt), tel = snTxt(SN.f.btel, 60), rep = SN.brep || ""; let due = SN.f.bdue; if (!who) return snSay("Who is the bill from?"); if (amt === null) return snSay("I can’t read that amount. Type it like this: 84.10"); if (!snIsD(due)) return snSay("Pick the day it is due."); if (snBadTel(tel)) return snSay("That phone number is not whole. Check it, or leave it empty.");
    let b = v ? snBy("bills", v) : null; const isNew = !b, L = isNew && SN.bfrom ? snBy("letters", SN.bfrom) : null; if (b) snap(); else { b = { id: uid(), log: [] }; sn().bills.push(b); } if (tel !== (b.tel || "")) delete b.telp; b.dom = snDom(b, due);
    if (b.off && (due !== b.due || rep)) { if (due === b.due) due = snNextDue(due, b.dom, rep); delete b.off; }                                       // a paid bill stays paid when only its name or number changed
    Object.assign(b, { who, amt, due, rep, tel }); if (!sn().letters.some(x => x.bill === b.id && x.scam === "stop")) delete b.bad; if (L) { b.from = L.id; b.ph = L.ph[0] || ""; if (tel && tel === L.tel) b.telp = 1; L.bill = b.id; } SN.bfrom = ""; SN.f = {}; snLog(`You ${isNew ? "added" : "changed"} the bill from ${who}.`); save(); SN.back = [["today", ""], ["bills", ""]]; snGo("bill", b.id, true); snSay("Saved.", !isNew); snAskBell(); },
  billrem: v => { const b = snBy("bills", v); if (!b) return; b.rem = b.rem === false; snSave(); snSay(b.rem ? "I will remind you the day before." : "OK, no reminder for this one."); },
  dropbill: v => { const b = snBy("bills", v); if (b) { snap(); sn().bills = sn().bills.filter(x => x.id !== v); save(); snSay("It is off your list.", true); } SN.pop = null; SN.back = [["today", ""]]; snGo("bills", "", true); },
  // ---- papers
  newpaper: v => snPick(true, async f => { try { SN.pp = await snPut(await snShrink(f, 1400)); } catch (e) { return snSay("That isn’t a picture."); } snForm("paper-edit", "", { pt: "", pwhere: "" }, { pf: SN_FOLD.some(x => x[0] === v) ? v : "house" }); }),
  nopic: v => snForm("paper-edit", "", { pt: "", pwhere: "" }, { pp: "", pf: SN_FOLD.some(x => x[0] === v) ? v : "house" }), editpaper: v => { if (snBy("papers", v)) snGo("paper-edit", v); }, fold: v => { SN.pf = v; snRender(true); },
  savepaper: v => { const t = snTxt(SN.f.pt, 60); if (!t) return snSay("What is this paper? Type a name."); let p = v ? snBy("papers", v) : null; const isNew = !p; if (p) snap(); if (!p) { p = { id: uid(), day: today() }; sn().papers.push(p); } p.t = t; p.f = SN.pf; p.where = snTxt(SN.f.pwhere, 160); p.ph = SN.pp || ""; SN.f = {}; if (isNew) snLog("You added a paper."); save(); SN.back = [["today", ""], ["papers", ""]]; snGo("paper", p.id, true); snSay("Saved. It stays on this phone.", !isNew); },
  droppaper: v => { const p = snBy("papers", v); if (p) { snap(); sn().papers = sn().papers.filter(x => x.id !== v); if (p.ph && !sn().letters.some(L => L.ph.includes(p.ph)) && !sn().bills.some(b => b.ph === p.ph)) snDrop(p.ph); save(); snSay("Thrown away.", true); } SN.pop = null; SN.back = [["today", ""]]; snGo("papers", "", true); },
  // ---- medicines and allergies (2.31)
  medadd: v => { if (!snMedsOn()) return; const k = v === "allerg" ? "allerg" : "list"; if (sn().meds[k].length >= SN_MEDS_MAX) return snSay("That is a lot of pictures. Throw one away first.");
    snPick(true, async f => { let id; try { id = await snPut(await snShrink(f, 1600)); } catch (e) { return snSay("That isn’t a picture."); } snap(); sn().meds[k].push(id); snLog(k === "list" ? "You added a picture of your medicine list." : "You added a picture about your allergies."); save(); SN.zoom = false; snGo("medpic", `${k}|${id}`); snSay("Saved. It stays on this phone."); }); },
  medtext: () => { if (snMedsOn()) snGo("med-edit"); },
  savemedtext: () => { snap(); sn().meds.atext = snTxt(SN.f.matext, 200); SN.f = {}; save(); SN.back = [["today", ""], ["more", ""]]; snGo("meds", "", true); snSay("Saved. It stays on this phone.", true); },
  dropmed: v => { const [w, id] = v.split("|"), k = w === "allerg" ? "allerg" : "list", M = sn().meds; if (M[k].includes(id)) { snap(); M[k] = M[k].filter(x => x !== id); if (!M.list.includes(id) && !M.allerg.includes(id)) snDrop(id); save(); snSay("Thrown away.", true); } SN.pop = null; SN.back = [["today", ""], ["more", ""]]; snGo("meds", "", true); },
  zoom: () => { SN.zoom = !SN.zoom; snRender(true); }, code: v => snCode(v), lockon: () => { if (sn().lock) { snPop("unlock"); } else { SN.code = ""; snPop("setlock"); } }, lockoff: () => { sn().lock = null; SN.open = false; SN.pop = null; snSave(); snSay("Your papers are not locked now."); }, locknow: () => { SN.open = false; snGo("today"); snSay("Locked."); },
  forgot: async () => { const L = sn().lock; if (!L) return; const now = await snTrueNow(); if (!now) return snSay("This needs the internet. Try again when you are online."); if (sn().lock !== L) return; if (L.forgot && now - L.forgot > SN_FORGOT) { sn().lock = null; SN.open = false; snSave(); snSay("It is open. You can set a new code in Settings."); } else { if (L.forgot) snSay("Not yet. It opens one day after you asked."); else L.forgot = now; snSave(); } },
  // ---- sharing
  show: v => { const p = snBy("people", SN.to || "") || snMain(); snPop("show", { v, to: p && snDial(p.tel) ? p.id : "" }); }, showto: v => snPop("show", { v: SN.pop.v, to: v }), sendsms: v => { const p = snBy("people", v), w = SN.pop.v; if (!p) return; const body = snBody(w); SN.pop = null; snLog(`You sent something to ${p.n}.`); save(); snRender(true); snAfter(() => { location.href = snSms(p.tel, body); }); },
  sendpic: () => { const w = SN.pop.v; snPop(null); return snSendOut(snBody(w), "From Senior Hub", snPics(w)); }, share: v => { const H = sn().share; H[v] = !H[v]; snSave(); snSay(H[v] ? "It goes in when you touch Send." : "It stays out now."); },
  sendapp: v => snPop("send", { v }), appsms: v => { const p = snBy("people", v), a = snApps().find(x => x.id === SN.pop.v); if (!p) return; const body = a ? `${a.name}: ${a.line}\n${appSend.linkFor(a, snBox())}` : `All our apps, on one page:\nhttps://smarvel1963-ops.github.io/hubs/`; SN.pop = null; snRender(true); snAfter(() => { location.href = snSms(p.tel, body); }); },
  // ---- emergency card, settings
  editcard: () => snGo("card-edit"), savecard: () => { snap(); sn().card = { n: snTxt(SN.f.cn, 60), addr: snTxt(SN.f.caddr, 160), note: snTxt(SN.f.cnote, 200) }; SN.f = {}; save(); SN.back = [["today", ""], ["help", ""]]; snGo("card", "", true); snSay("Saved.", true); },
  bigger: () => { const k = textSize(), n = k === "big" ? 3 : k === "max" ? 1 : 2; SN_ACT.size(String(n)); }, color: () => { const s = sn().set; s.color = SN_COLORS[(SN_COLORS.findIndex(c => c[0] === s.color) + 1) % 4][0]; snSave(); }, dark: () => { themeOwnToggle(sn().set); snSave(); }, talk: () => { const s = sn().set; s.talk = !s.talk; snSave(); if (s.talk) snSpeak("I will read the answers to you."); }, rate: () => { const s = sn().set; s.rate = s.rate === "slow" ? "normal" : "slow"; snSave(); snSpeak("This is how fast I talk."); },
  quiet: () => { const s = sn().set; s.quiet = !s.quiet; snSave(); snSay(s.quiet ? "Nothing from your Google Calendar rings from 9 at night to 7 in the morning. What you set yourself still does." : "Everything can ring at any hour."); }, bell: async () => { if (S.remind.on) { S.remind.on = false; snSave(); snSay("Reminders only show while the app is open now."); return; }
    if (!("Notification" in window)) return snSay(isIOS() ? "On an iPhone: touch Share, then Add to Home Screen, and open Senior Hub from there." : "This phone can’t ring from here.");
    const p = await Notification.requestPermission(); if (p !== "granted") return snSay("Your phone said no. Turn on notifications for Senior Hub in the phone’s settings."); S.remind.on = true; snSave(); snSay("Reminders are on."); checkReminders(); },
  sure: v => { snPop(null); snAfter(() => addToPhoneCalendar(`events:${v}`)); }, exact: () => { const g = document.createElement("button"); g.dataset.alarmexact = "1"; g.hidden = true; document.body.appendChild(g); g.click(); g.remove(); },
  backup: () => { openSettings(); const g = document.getElementById("syncBox"); if (g) setTimeout(() => g.scrollIntoView({ block: "start" }), 60); }, engine: () => openSettings(), erase: () => { SN.pop = null; SN.page = "welcome"; SN.form = ""; SN.did = null; SN.back = []; SN.html = ""; SN.open = false; ERASE_ARMED = Date.now(); eraseAll(); snGo("welcome"); }, copyfirst: () => { const g = document.createElement("button"); g.dataset.data = "export"; g.style.display = "none"; document.body.appendChild(g); g.click(); g.remove(); snSay("A copy is in your downloads. Pictures are not in it."); },
  update: () => UPDATE ? applyUpdate() : updCheckNow(),
  // ---- listening
  listen: () => { delete SN.f.heard; snPop("listen"); SN.stop = snHear(t => { SN.stop = null; snDo(t); }, w => { SN.stop = null; if (SN.pop && SN.pop.k === "listen") { SN.pop.quiet = w; snRender(true); } }); }, typed: () => { const t = snTxt(SN.f.heard, 4000); if (t) { snEarsOff(); snDo(t); } else snSay("Type a few words first."); }, heardadd: () => { const t = SN.pop.v; SN.pop = null; snNewPlan({ title: snTitle(t) }); snGo("add"); }, heardscam: () => { const t = SN.pop.v; SN.pop = null; snCheck(t); }, heardfind: () => { const t = SN.pop.v; snPop(null); snAfter(() => { if (typeof mbOpen !== "function") return; mbOpen(); const i = document.querySelector("#mbPanel .mb-in"); if (i) { i.value = t; i.dispatchEvent(new Event("input", { bubbles: true })); } }); },
  mic: v => { const el = document.querySelector(`[data-snf="${v}"]`); if (!el) return; if (SN.stop) { snEarsOff(); el.closest(".sn-field").classList.remove("sn-ear"); return; } const f = el.closest(".sn-field"); f.classList.add("sn-ear"); snSay("I’m listening."); SN.stop = snHear(t => { SN.stop = null; f.classList.remove("sn-ear"); el.value = el.value && v !== "name" ? `${el.value} ${t}` : v === "pn" || v === "name" ? t.replace(/[.]$/, "") : t; SN.f[v] = el.value; if (v === "what") snWhenLine(); snSay("Got it."); }, w => { SN.stop = null; f.classList.remove("sn-ear"); el.focus(); snSay(w === "cant" ? "Use the microphone on your keyboard." : w === "blocked" ? "The microphone is off for this app. You can type it." : "I didn’t hear anything. Try again, or type it."); }); },
  // ---- places, calculator
  spotadd: v => { const p = (SN.spots || []).find(x => x.id === v); if (p) { snNewPlan({ title: p.n, where: `${p.n}, ${p.t}, ${p.st}` }); snGo("add"); } }, city: () => { const c = snTxt(SN.f.city, 60); if (!c) return snSay("Type your ZIP code or town."); S.city = c; SN.f = {}; SN.geo = null; SN.spots = null; save(); loadWeather(); snSpots(); snRender(true); }, newcity: () => { SN.geo = null; SN.spots = null; SN.f = { city: S.city || "" }; S.city = ""; snRender(true); }, num: v => snNum(v),
};
function snDo(text) {                                                          // something was said (or typed) to the app
  const r = snSaid(text); SN.f = {};
  if (r.scam) { SN.pop = null; return snCheck(r.scam, { src: r.call ? "call" : "message" }); }
  if (r.tell) { const t = snTell(r); SN.pop = null; if (r.plan) snGo("plan", r.plan); else if (r.tell !== "clock") snGo("my-day"); else snRender(true); snSpeak(t); return snSay(t); }
  if (r.call) return snPop("call", { v: r.call }); if (r.text) { SN.pop = null; return snGo("person", r.text); } if (r.plan) { SN.pop = null; return snGo("plan", r.plan); } if (r.go) { SN.pop = null; return snGo(r.go); }
  if (r.add) { SN.pop = null; snNewPlan({ ...r.add }); if (r.add.day || r.add.time) { SN.f = {}; SN.draft.title = r.add.title; return snToTime(); } return snGo("add"); }
  snPop("heard", { v: r.ask });
}
// ---- a plain calculator, left to right, like the one on the kitchen counter
const SNC = { cur: "0", acc: null, op: "", fresh: true }, SN_OP = { "÷": (a, b) => a / b, "×": (a, b) => a * b, "−": (a, b) => a - b, "+": (a, b) => a + b };
function snNum(k) { const c = SNC; if (k === "Clear") Object.assign(c, { cur: "0", acc: null, op: "", fresh: true });
  else if (/^[\d.]$/.test(k)) { if (c.fresh) { c.cur = k === "." ? "0." : k; c.fresh = false; } else if (c.cur.length < 12 && !(k === "." && c.cur.includes("."))) c.cur = c.cur === "0" && k !== "." ? k : c.cur + k; }
  else { if (c.op && !c.fresh) { const r = SN_OP[c.op](c.acc, +c.cur); c.cur = isFinite(r) ? String(+r.toFixed(2)) : "Can’t do that"; } c.acc = parseFloat(c.cur) || 0; c.op = k === "=" ? "" : k; c.fresh = true; } const e = document.getElementById("snSum"); if (e) e.textContent = snSum(); }
const snSum = () => SNC.op && SNC.fresh ? `${SNC.cur} ${SNC.op}` : SNC.cur;

// ------------------------------------------------------------ 13. places near home (Trip Hub's own list) and the list of our apps
const snApps = () => window.appSend ? appSend.listFor(snBox()) : [];
async function snSpots() {
  if (!S.city || SN.spots || SN.spotting) return; SN.spotting = true; SN.spoterr = "";
  try { const g = SN.geo || (SN.geo = await geocode(S.city)); if (!g) { SN.spoterr = "town"; return; } const r = await fetch(new URL("../triphub/places/places.json", BASE_URL)); if (!r.ok) throw new Error("places"); const d = await r.json(), rad = Math.PI / 180;
    const mi = p => { const x = Math.sin((p.ll[0] - g.lat) * rad / 2) ** 2 + Math.cos(g.lat * rad) * Math.cos(p.ll[0] * rad) * Math.sin((p.ll[1] - g.lon) * rad / 2) ** 2; return 7918 * Math.asin(Math.sqrt(x)); };
    const L = (d.places || []).filter(p => p && SAFE_ID.test(String(p.id)) && Array.isArray(p.ll)).map(p => ({ ...p, mi: Math.max(1, Math.round(mi(p))) })).filter(p => p.mi <= 150).sort((a, b) => a.mi - b.mi), take = f => L.filter(f).slice(0, 8); SN.spots = take(p => !p.eat && !["cave", "water", "drive"].includes(p.k)).concat(take(p => p.eat)); }
  catch (e) { SN.spoterr = "off"; } finally { SN.spotting = false; if (/^(fun|eat|spot)$/.test(SN.page)) snRender(); }
}
// What the engine's other parts ask this Hub
const snOwn = d => snOcc(d).filter(o => o.k !== "g" || aiSeesCal());           // app.js: the person's own yes for the AI helper to see Google events
const snContext = () => ({ today: snOwn(today()).map(o => ({ time: o.t, title: o.title, done: o.done })), next_days: [1, 2, 3, 4, 5, 6].flatMap(i => snOwn(addDays(today(), i)).map(o => ({ day: o.d, time: o.t, title: o.title }))).slice(0, 30), bills: sn().bills.filter(b => !b.off).map(b => ({ who: b.who, amount: b.amt, due: b.due })).slice(0, 30) });   // never letters, papers, phone numbers or scam checks
const snCount = d => { const x = snObj(d && d.sn), M = snObj(x.meds); return ["people", "bills", "letters", "papers", "checks"].reduce((n, k) => n + (Array.isArray(x[k]) ? x[k].length : 0), 0) + (Array.isArray(M.list) ? M.list.length : 0) + (Array.isArray(M.allerg) ? M.allerg.length : 0) + (M.atext ? 1 : 0); };
// Pictures nobody points at any more (a form left half done, a person taken off the list): found when the app opens, thrown away 30 days later.
async function snTidy() {
  const D = sn(), use = new Set([...D.people.map(p => p.pic), ...D.bills.map(b => b.ph), ...D.papers.map(p => p.ph), ...D.letters.flatMap(L => L.ph || []), ...D.meds.list, ...D.meds.allerg].filter(Boolean)); if (!use.size) return;   // an empty record (just erased, or a fresh copy) decides nothing
  try { const ids = await snIdb("readonly", s => s.getAllKeys()), now = Date.now(), O = snObj(D.orph), N = {}; let old = []; ids.filter(i => !use.has(i)).forEach(i => { N[i] = Number(O[i]) || now; if (now - N[i] > 30 * 864e5) old.push(i); }); old.forEach(i => { delete N[i]; });
    if (old.length) await snIdb("readwrite", s => { old.forEach(i => s.delete(i)); }); if (JSON.stringify(N) !== JSON.stringify(O)) { D.orph = N; saveLocal(); } } catch (e) { /* private mode */ }
}
if (typeof document !== "undefined" && typeof MODE !== "undefined" && MODE === "senior") setTimeout(snTidy, 8000);
const snLeadOf = ref => { const e = S.events.find(x => `events:${x.id}` === ref); return e ? snLead(e) : SN_LEAD; };   // app.js icsFor: the phone's own calendar rings as early as this app does
