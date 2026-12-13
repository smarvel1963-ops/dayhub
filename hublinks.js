/* SAVE AS: hublinks.js · LOCATION: C:/MarvelApps/dayhub/hublinks.js
 * LINKS BETWEEN THE HUBS (v2.14, Scott 12/13 "build both of those plans too": docs/hub_improvement/APPS_WORK_TOGETHER_PLAN_2026-12-13.md).
 * One Hub shows what another Hub on the SAME phone already knows, so a thing is typed once and seen where it helps:
 *   Trip Hub -> Day Hub     trips, flights, stays and drives on the day, the trip in the morning brief's countdown and in the Trips card
 *   Job Hub -> Day Hub      interviews and follow-ups
 *   Family Hub -> Day Hub   the family calendar and birthdays
 *   Pet Hub -> Day Hub      vet visits, shots, pet birthdays
 *   Trip, Cruise, Home (projects), Collection Hub -> Money Hub (v2.15)   what was paid, in Transactions under "From your other hubs"
 * The rules every link keeps:
 *   - The Yes belongs to this phone: a backup or a sync never brings one along (app.js restoreFrom).
 *   - READ ONLY. Nothing is copied, stored or written: fix it in the other Hub and it's right here at the next look.
 *   - OFF until the person says yes. Home asks once for each Hub ("Trip Hub is on this phone. Show its trips here?"); Settings -> Hub family
 *     has a switch for each. S.links = { trip: 1, job: 0 } (1 = on, 0 = not now). Hub family off (S.family === false) = all of them off.
 *   - Family Hub's adults-only events stay in Family Hub, whoever holds the phone. Health Hub is in no link.
 *   - Dates from Job, Family and Pet Hub never go to the AI helper (hlWithout, app.js aiContext), the Google Calendar, the Google Sheet or the
 *     saved Top 3, and they send no reminders from here: each Hub sends its own.
 *   - Money: a trip that is in two Hubs counts once, something already in Money Hub (same amount, within 4 days) isn't shown again, a cost with no
 *     date is never in a month, and none of it is added to Money Hub's own totals, its AI or its Google Sheet.
 *   - The Play apps don't offer links yet (STORE_MODE): there each Hub still keeps its own storage.
 *   - Other Hubs' data can be old, half-filled or tampered with: read in try/catch, every field checked, everything escaped on the page.
 * Fetched by ui.js hlLoad, only where one of those Hubs has been used on this phone. The date rules are basics.js's (bxJobDates, bxPetDates,
 * bxFamilyDates), the same ones those Hubs' own calendars use.
 */
"use strict";

// mode = the Hub that shows it, key = the record it reads, ask = the question on Home, what = the switch's words, yes = said after a Yes
const HL_LINKS = {
  trip: { mode: "day", key: "triphub.v1", name: "Trip Hub", icon: "✈️", url: TRIP_URL, ask: "Show its trips here? The AI helper sees trips, like the rest of your planner.", what: "trips, flights and stays", yes: "Trip Hub's trips show here now ✓" },
  job: { mode: "day", key: "jobhub.v1", name: "Job Hub", icon: "💼", url: JOBHUB_URL, ask: "Show its interviews and follow-ups here?", what: "interviews and follow-ups", yes: "Job Hub's interviews show here now ✓" },
  family: { mode: "day", key: "familyhub.v1", name: "Family Hub", icon: "👨‍👩‍👧", url: FAMILYHUB_URL, ask: "Show the family calendar and birthdays here? Adults-only events stay in Family Hub.", what: "the family calendar and birthdays", yes: "The family calendar shows here now ✓" },
  pet: { mode: "day", key: "pethub.v1", name: "Pet Hub", icon: "🐾", url: PETHUB_URL, ask: "Show vet visits, shots and pet birthdays here?", what: "vet visits, shots and birthdays", yes: "Pet Hub's dates show here now ✓" },
  mtrip: { mode: "money", key: "triphub.v1", name: "Trip Hub", icon: "✈️", url: TRIP_URL, ask: "Show what you've paid for trips here?", what: "what you've paid for trips", yes: "Your trip costs are in Transactions now ✓" },
  mcruise: { mode: "money", key: "cruisehub.v1", name: "Cruise Hub", icon: "🚢", url: CRUISE_URL, ask: "Show what you've paid for cruises here?", what: "what you've paid for cruises", yes: "Your cruise costs are in Transactions now ✓" },
  mhome: { mode: "money", key: "homehub.v1", name: "Home Hub", icon: "🏡", url: HOMEHUB_URL, ask: "Show what you've spent on home projects here?", what: "what you've spent on projects", yes: "Your project costs are in Transactions now ✓" },
  mcoll: { mode: "money", key: "collectionhub.v1", name: "Collection Hub", icon: "🪙", url: COLLECTIONHUB_URL, ask: "Show what you've paid for your pieces here?", what: "what you've paid for your pieces", yes: "Your collection's costs are in Transactions now ✓" },
};
const HL_HEAD = { day: "Show dates from", money: "Show here from" };       // the switches' heading in Settings
const HL_DATES = ["job", "family", "pet"];                                  // the links that put single dates on the day (Trip Hub's go through allTrips)
const hlMine = () => Object.keys(HL_LINKS).filter(id => HL_LINKS[id].mode === MODE);
const hlOn = id => !!S && MODE === HL_LINKS[id].mode && S.family !== false && !!S.links && S.links[id] === 1;

// ------------------------------------------------------------ reading the other Hub's record
// The phone's storage is read once per redraw, and a record is taken apart again only when it changed.
let HL_TICK = null, HL_QUIET = false;
const HL_MEMO = {};
const hlFresh = () => { HL_TICK = null; };
function hlRaw(key) {
  if (!HL_TICK) { HL_TICK = {}; Promise.resolve().then(hlFresh); }
  if (!(key in HL_TICK)) { let r = null; try { r = localStorage.getItem(key); } catch (e) { r = null; } HL_TICK[key] = r || ""; }
  return HL_TICK[key];
}
function hlData(id) {                                                       // { raw, d, months } - d = the record, or null
  const raw = hlRaw(HL_LINKS[id].key), m = HL_MEMO[id];
  if (m && m.raw === raw) { m.raw = raw; return m; }
  const n = HL_MEMO[id] = { raw, d: null, months: {} };
  try { const d = raw ? JSON.parse(raw) : null; if (d && typeof d === "object" && !Array.isArray(d)) n.d = d; } catch (e) { /* the other Hub's data is its own business - just don't show it */ }
  return n;
}
// Is the other Hub really in use here? (Opened once and left empty = nothing to ask about.)
function hlHas(id) {
  if (HL_LINKS[id].mode === "money") return hlPaidBy([id]).some(x => x.dated.length || x.open.length);
  const d = hlData(id).d, o = v => v && typeof v === "object" && !Array.isArray(v); if (!d) return false;
  return id === "trip" ? hlTripsRaw().length > 0 : id === "job" ? !!(o(d.jh) && o(d.jh.jobs) && Object.keys(d.jh.jobs).length)
    : id === "family" ? !!(o(d.fh) && d.fh.setup) : id === "pet" ? !!(o(d.pt) && bxObjs(d.pt.pets).length) : false;
}

// ------------------------------------------------------------ JOB, FAMILY, PET HUB: their dates, a month at a time
const HL_FAMIC = { family: "🏡", school: "🎒", sports: "⚽", lesson: "🎵", appt: "📋", party: "🎉", work: "💼", anniv: "💍", reunion: "👪", trip: "🧳", pet: "🐾", other: "✨" };   // family.js FH_KINDS
const HL_READ = {
  job: (d, from, to, add) => bxJobDates(d.jh && d.jh.jobs, (day, title, icon, kind, x) => add(day, title, icon, kind, { time: x.time, sub: x.co, plan: kind === "iv" })),
  family: (d, from, to, add) => bxFamilyDates(d.fh && d.fh.setup ? d.fh : null, from, to, (day, title, icon, kind, x = {}) =>
    add(day, title, kind === "fbday" ? icon : HL_FAMIC[icon] || HL_FAMIC.other, kind, { time: x.time, sub: x.sub, plan: kind === "fevent" && x.mine })),   // someone else's soccer practice shows, and isn't counted as your plan
  pet: (d, from, to, add) => bxPetDates(bxPetRaw(d.pt), from, to, (day, title, icon, kind, x = {}) => { if (kind !== "med") add(day, title, icon, kind, { time: x.time, sub: x.sub, plan: kind === "visit" }); }),
};
function hlMonth(id, ym) {                                                  // { "2026-12-15": [item, ...] }
  const m = hlData(id); if (!m.d) return {};
  if (m.months[ym]) return m.months[ym];
  const out = m.months[ym] = {}, L = HL_LINKS[id], from = ym + "-01", to = addDays(ymd(new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 1)), -1);
  const add = (day, title, icon, kind, x) => { title = bxTxt(title, 100);
    if (!bxIsD(day) || day < from || day > to || !title) return;
    const it = { t: bxIsT(x.time) ? x.time.padStart(5, "0") : null, title, sub: bxTxt(x.sub, 100), kind: "hub", icon, plan: !!x.plan, what: kind, hub: hlHub(id) };
    (out[day] || (out[day] = [])).push(it); };
  try { HL_READ[id](m.d, from, to, add); } catch (e) { /* one odd entry never takes the day down */ }
  return out;
}
const hlHub = id => ({ id, name: HL_LINKS[id].name, icon: HL_LINKS[id].icon, url: HL_LINKS[id].url });

// The same thing typed in two places shows once: the same words; or, at the same time, every word of one is in the other; or a birthday in My people.
// Hiding one that isn't a copy is worse than showing one twice: an all-day "Family reunion" here never hides the one at 5:00 PM with the place on it,
// "Practice" never hides "Emma soccer practice", and "Jake soccer practice" doesn't either. Two things in ONE Hub are two things (both kids' practice at 5), as they are there.
const HL_ANY = { iv: /^(interview|job)$/, visit: /^(vet|visit|checkup|appointment|appt)$/ };   // "Vet visit" is that visit, "Luna vet visit" isn't Rex's
const hlNorm = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const hlTwin = (x, it) => it.some(i => { if (i.hub && i.hub.id === x.hub.id) return false;
  const w = hlNorm(x.title); if (!w) return false;
  if (hlNorm(i.title) === w && (!x.t || i.t === x.t)) return true;
  if (/bday$/.test(x.what)) return i.kind === "person" && hlNorm(i.title).startsWith(w);   // "Sam's birthday (turns 12)"
  if (!x.t || i.t !== x.t || !["event", "g", "hub"].includes(i.kind)) return false;
  const A = bxWords(i.title), any = HL_ANY[x.what], X = bxWords(x.title), in2 = (P, t2, sub) => { const Q = bxWords(`${t2} ${sub || ""}`); return [...P].every(y => Q.has(y) || (any && any.test(y))); };
  let n = 0; A.forEach(y => { if (X.has(y) || (any && any.test(y))) n++; });
  return n >= (any ? 1 : 2) && (in2(A, x.title, x.sub) || in2(X, i.title, i.sub));
});
// app.js dayItems asks for every day it draws: adds what the linked Hubs have on that day.
function hlDayItems(day, it) {
  if (MODE !== "day" || !S || S.family === false) return;
  if (hlOn("trip")) hlTripsBoth().forEach(([tr, own]) => {                  // a trip typed in both Hubs: Day Hub's own copy shows, plus what only Trip Hub has (bookings, extra days, the final payment)
    let rows = []; try { rows = [...bookingItems(tr, day), ...funItems(tr, day), ...driveItems(tr, day)];
      const inIt = o => o.start && day >= o.start && day <= (o.end || o.start);
      if (inIt(tr) && !own.some(inIt)) rows.unshift({ t: null, title: `${tr.name} — day ${Math.round((parseDay(day) - parseDay(tr.start)) / 86400000) + 1}`, sub: "", kind: "trip", icon: "✈️" });
      if (tr.finalDue === day && tripLeft(tr) !== 0 && !own.some(o => o.finalDue)) rows.push({ t: null, title: `Final payment — ${tr.name}`, sub: tripLeft(tr) ? money(tripLeft(tr)) + " left" : "", kind: "bill", icon: "💳" });
    } catch (e) { rows = []; }
    rows.filter(x => !it.some(i => i.title === x.title && i.t === x.t)).forEach(x => it.push({ ...x, hub: hlHub("trip") })); });
  if (!HL_QUIET) HL_DATES.filter(hlOn).forEach(id => (hlMonth(id, day.slice(0, 7))[day] || []).forEach(x => { if (!hlTwin(x, it)) it.push({ ...x }); }));
}
// Runs fn as if Job, Family and Pet Hub weren't linked: for what leaves the phone (the AI helper) or is saved here (the Top 3).
function hlWithout(fn) { const was = HL_QUIET; HL_QUIET = true; try { return fn(); } finally { HL_QUIET = was; } }
const hlNames = () => HL_DATES.filter(id => hlOn(id) && hlHas(id)).map(id => HL_LINKS[id].name);

// ------------------------------------------------------------ TRIP HUB: its trips, the way Cruise Hub's already show (app.js allTrips)
let HL_TRIPS = { raw: null, list: [] };
function hlTripsRaw() {                                                     // the trips of triphub.v1, every field the day uses checked
  const m = hlData("trip"); if (HL_TRIPS.raw === m) return HL_TRIPS.list;
  const day = v => bxIsD(v) ? v : null, tm = v => bxIsT(v) ? v.padStart(5, "0") : null, num = v => { const n = Number(v); return isFinite(n) ? n : 0; };
  const list = k => t => bxObjs(t[k]), txt = (o, ks) => { ks.forEach(k => { if (o[k] != null) o[k] = bxTxt(o[k], 120); }); return o; };
  const one = t => { const start = day(t.start), end = day(t.end);
    return txt({ ...t, name: bxTxt(t.name, 80) || "My trip", start, end: start && end && end >= start ? end : start, finalDue: day(t.finalDue), total: num(t.total),
      payments: list("payments")(t).map(x => ({ ...x, amt: num(x.amt) })), costs: [], perks: [], spends: [],
      ports: list("ports")(t).filter(p => day(p.day)).map(p => txt({ ...p, arrive: tm(p.arrive), allAboard: tm(p.allAboard), meet: tm(p.meet), shipOffset: num(p.shipOffset) }, ["name", "excursion", "where"])),
      // a flight number shows, a confirmation number stays in Trip Hub
      bookings: list("bookings")(t).filter(b => day(b.day)).map(b => txt({ ...b, kind: Object.prototype.hasOwnProperty.call(BOOK_KINDS, String(b.kind)) ? String(b.kind) : "ticket", t: tm(b.t), endT: tm(b.endT), endDay: day(b.endDay), leave: b.leave && typeof b.leave === "object" ? b.leave : {}, num: b.kind === "flight" ? b.num : "" }, ["a", "b", "num"])),
      fun: list("fun")(t).filter(f => day(f.day)).map(f => txt({ ...f, t: tm(f.t), end: tm(f.end) }, ["title", "where"])),
      drives: list("drives")(t).filter(x => day(x.day)).map(x => txt({ ...x, t: tm(x.t), miles: num(x.miles), mins: num(x.mins) }, ["from", "to"])) }, ["ship", "port", "line"]); };
  let out = [];
  try { out = safeIds(bxObjs(m.d && m.d.trips).filter(t => t.id).map(one)); } catch (e) { out = []; }
  HL_TRIPS = { raw: m, list: out }; return out;
}
// The same trip typed in two Hubs: the same id, the same dates with a name in common, or the same name on overlapping days.
const hlSameTrip = (a, b) => { if (a.id && a.id === b.id) return true; if (!a.start || !b.start) return false;
  const ae = a.end || a.start, be = b.end || b.start, na = hlNorm(a.name), nb = hlNorm(b.name);
  return (a.start === b.start && ae === be && (na === nb || bxSameThing(a.name, b.name))) || (!!na && na === nb && a.start <= be && b.start <= ae); };
const hlOthers = () => myTrips().concat(famTrips());
function hlTrips(own) { return hlOn("trip") ? hlTripsRaw().filter(t => !own.some(o => hlSameTrip(o, t))).map(t => ({ ...t, fam: "Trip Hub", hl: hlHub("trip") })) : []; }
function hlTripsBoth() { const own = hlOthers(); return hlTripsRaw().map(t => [t, own.filter(o => hlSameTrip(o, t))]).filter(x => x[1].length); }
// The Trips card: a group of its own under this Hub's trips (ui.js hubTripGroups). Over a week ago = gone, like Cruise Hub's.
function hlTripGroup() {
  if (!hlOn("trip")) return [];
  return [[hlHub("trip"), hlTrips(hlOthers()).filter(t => !t.start || (t.end || t.start) >= addDays(today(), -7)).sort((a, b) => (a.start || "9999").localeCompare(b.start || "9999"))]];
}

// ------------------------------------------------------------ MONEY HUB: what was paid in the other Hubs (v2.15, moneyviz.js mvFamily)
// [{ hub, name, dated: [{ day, a, what, kind, car }], open: [{ a, kind }] = paid, but no date, when: newest day, sub }]
const hlAmt = v => { const n = Math.round((Number(v) || 0) * 100) / 100; return isFinite(n) && n > 0 && n < 1e8 ? n : 0; };
const hlUnit = (id, name, ic) => ({ hub: hlHub(id), ic, name, dated: [], open: [], when: "", sub: "" });
const hlPut = (u, day, amt, what, kind, car) => { const a = hlAmt(amt); if (!a) return; if (bxIsD(day)) u.dated.push({ day, a, what, kind, car: !!car }); else u.open.push({ a, kind }); };
// Split the cost (trip.js splitMath): what somebody else on the trip paid isn't this person's money. Known only when their own name is on that list.
function hlNotMine(t, d) {
  const x = t.split && typeof t.split === "object" ? t.split : {}, by = x.by && typeof x.by === "object" ? x.by : {}, P = Array.isArray(x.people) ? x.people.map(p => hlNorm(bxTxt(p, 60))).filter(Boolean) : [];
  const first = s => hlNorm(bxTxt(s, 60)).split(" ")[0], me = first(d.name) || first(S.name), mine = me ? P.filter(p => first(p) === me) : [];
  return key => { if (mine.length !== 1 || !Object.prototype.hasOwnProperty.call(by, key)) return false; const who = hlNorm(bxTxt(by[key], 60)); return who !== mine[0] && P.includes(who); };
}
const HL_PAID = {
  trips(id, d) {                                                            // payments and trip spending have a day; a cost ticked paid has none
    return bxObjs(d.trips).map(t => { const u = hlUnit(id, bxTxt(t.name, 60) || "My trip", id === "mcruise" ? "🚢" : "✈️");
      u.id = String(t.id || ""); u.start = bxIsD(t.start) ? t.start : null; u.end = bxIsD(t.end) && u.start && t.end >= u.start ? t.end : u.start; u.when = u.end || "9999";
      const not = hlNotMine(t, d), theirs = [], put = (k, x, day, what, car) => { if (not(`${k}:${x.id}`)) theirs.push(hlAmt(x.amt)); else hlPut(u, day, x.amt, what, k === "p" ? "pay" : `${k}:${bxTxt(x.cat, 20)}`, car); };
      bxObjs(t.payments).forEach(p => put("p", p, p.day, `Payment · ${u.name}`));
      bxObjs(t.spends).forEach(p => { const c = bxTxt(p.cat, 20); put("s", p, p.day, `${c || "Spent"} · ${u.name}`, !c || c === "Other" || /\b(gas|fuel|car|tire|tires)\b/i.test(`${c} ${bxTxt(p.note, 60)}`)); });
      bxObjs(t.costs).filter(c => c.paid).forEach(c => put("c", c, null));
      // Money that came back (trip.js refunds): a cost with no date that came back whole is gone; anything else is a line of its own, on the day it came.
      bxObjs(t.refunds).filter(r => bxIsD(r.got)).forEach(r => { const a = hlAmt(r.amt); if (!a) return; const i = theirs.indexOf(a); if (i >= 0) { theirs.splice(i, 1); return; }
        const k = u.open.findIndex(x => x.a === a); if (k >= 0) u.open.splice(k, 1); else u.dated.push({ day: r.got, a: -a, what: `Money back · ${u.name}`, kind: "back", car: false }); });
      return u; });
  },
  home(id, d) {                                                             // a project keeps one total, "spent so far"
    return bxObjs(d.house && typeof d.house === "object" ? d.house.projects : []).filter(p => bxTxt(p.name)).map(p => { const u = hlUnit(id, bxTxt(p.name, 60), "🔨"), done = p.status === "done";
      u.when = !done ? "9999" : bxIsD(p.doneOn) ? p.doneOn : bxIsD(p.added) ? p.added : ""; u.sub = done ? "project done" : "project, spent so far"; hlPut(u, null, p.spent); return u; });
  },
  coll(id, d) {                                                             // each piece: what was paid, the day it was bought, and its costs (grading, shipping). Never where it's kept or its notes
    const C = d.cl && typeof d.cl === "object" ? d.cl : {}, L = bxObjs(Object.values(C.items && typeof C.items === "object" ? C.items : {})).filter(x => bxTxt(x.t)), u = hlUnit(id, "Your collection", "🪙"); u.when = "9999";
    L.forEach(x => { const t = bxTxt(x.t, 60); hlPut(u, x.bought, x.cost, t); bxObjs(x.exp).forEach(e => hlPut(u, e.d, e.amt, `${bxTxt(e.what, 30) || "Cost"} · ${t}`)); });
    u.sub = `${u.open.length} with no date`; return [u];
  },
};
const HL_PAID_OF = { mtrip: "trips", mcruise: "trips", mhome: "home", mcoll: "coll" };
// The same trip in two Hubs: a cost both have is kept once: the same amount and the same kind, a day apart at most, or the same cost with no day in
// both, or a cost with no day that's a payment in the other one (the one with the day stays). Taxi $20 and lunch $20 are two costs. Everything only
// one of them has stays. Copies, so the memory above is never changed.
function hlOnce(a, b) {
  const A = { ...a, dated: a.dated.slice(), open: a.open.slice() }, used = new Set(), near = (x, y) => Math.abs(parseDay(x.day) - parseDay(y.day)) <= 9e7;
  const free = (L, f) => { const x = L.find(y => !used.has(y) && f(y)); if (x) used.add(x); return x; };
  const dated = b.dated.filter(x => { if (free(a.dated, y => y.a === x.a && y.kind === x.kind && y.day === x.day) || free(a.dated, y => y.a === x.a && y.kind === x.kind && near(x, y))) return false;
    const o = x.kind === "pay" && free(a.open, y => y.a === x.a); if (o) A.open = A.open.filter(y => y !== o); return true; });
  const open = b.open.filter(x => !free(a.open, y => y.a === x.a && y.kind === x.kind) && !free(a.dated, y => y.a === x.a && y.kind === "pay"));
  return [A, { ...b, dated, open }];
}
// The named links' units, the same trip in Trip Hub and Cruise Hub through hlOnce.
function hlPaidBy(ids) {
  const out = [];
  ids.forEach(id => { const m = hlData(id); if (!m.d) return;
    if (!m.paid) { try { m.paid = HL_PAID[HL_PAID_OF[id]](id, m.d); } catch (e) { m.paid = []; } }
    m.paid.forEach(u => { const k = HL_PAID_OF[id] !== "trips" ? -1 : out.findIndex(o => HL_PAID_OF[o.hub.id] === "trips" && o.hub.id !== id && hlSameTrip(o, u));
      if (k < 0) out.push(u); else { const [a, b] = hlOnce(out[k], u); out[k] = a; out.push(b); } }); });
  return out;
}
// moneyviz.js mvFamily(month): adds to out.costs (a day in that month, not after today) and out.loose (no date; out.more = how many didn't fit).
// Already in Money Hub = the same amount within 4 days (a bank posts late), the same day first; each entry there hides one line here, not two. Worked
// out over every month at once, so one entry near the 1st can't hide a line in both. A fill-up that's in Auto Hub too hides one gas line of the trip.
function hlPaid(m, out) {
  if (MODE !== "money" || !S || S.family === false) return;
  const U = hlPaidBy(Object.keys(HL_PAID_OF).filter(hlOn)); if (!U.length) return;
  const t = today(), all = U.flatMap(u => u.dated.filter(x => x.day <= t).map(x => ({ ...x, u, in: false }))).sort((a, b) => a.day.localeCompare(b.day)), by = new Map();
  bxObjs(mh().tx).forEach(x => { const n = Number(x.amt); if (!bxIsD(x.date) || !n || !isFinite(n)) return; const k = (-n).toFixed(2); if (!by.has(k)) by.set(k, []); by.get(k).push({ day: x.date, used: false }); });
  const there = (day, a, n) => { const lo = addDays(day, -n), hi = addDays(day, n), x = (by.get(a.toFixed(2)) || []).find(y => !y.used && y.day >= lo && y.day <= hi); if (x) x.used = true; return !!x; };
  const auto = out.costs.concat(out.hid || []); (out.hid || []).forEach(x => there(x.date, x.amt, 0));   // Auto Hub's and Home Hub's own lines (out.hid = already in Money Hub)
  all.forEach(x => { x.in = there(x.day, x.a, 0); }); all.forEach(x => { if (!x.in) x.in = there(x.day, x.a, 4); });
  auto.forEach(c => { const L = all.filter(x => !x.in && x.car && x.day === c.date && x.a === c.amt), x = L.find(y => !/^(Other|Spent) /.test(y.what)) || L[0]; if (x) x.in = true; });
  all.filter(x => !x.in && ym(x.day) === m).forEach(x => out.costs.push({ hub: x.u.hub.name, ic: x.u.ic, date: x.day, what: x.what, amt: x.a, cat: "" }));
  // Trips and projects that ended over a year ago drop off; 8 lines, the ones still going first, and how many more there are.
  const sum = u => Math.round(u.open.reduce((n, x) => n + x.a, 0) * 100) / 100, old = addDays(t, -365), L = U.filter(u => u.open.length && (u.when === "9999" || u.when >= old)).sort((a, b) => b.when.localeCompare(a.when));
  L.slice(0, 8).forEach(u => out.loose.push({ hub: u.hub.name, ic: u.ic, what: u.name, sub: u.sub || `${u.open.length} cost${u.open.length === 1 ? "" : "s"} marked paid`, amt: sum(u) }));
  if (L.length > 8) out.more = { n: L.length - 8, amt: Math.round(L.slice(8).reduce((n, u) => n + sum(u), 0) * 100) / 100 };
}

// ------------------------------------------------------------ what the page draws
const hlBadge = h => ` <a class="gbadge hl" href="${esc(hubHref(h.url))}" data-famopen="1" aria-label="Open ${esc(h.name)}">${h.icon} ${esc(h.name)} ›</a>`;
// Under today's schedule: the next two weeks of what the other Hubs have. A weekly thing shows once, at its next day.
function hlAheadHtml() {
  if (!HL_DATES.some(hlOn)) return "";
  const rows = [], seen = new Set();
  for (let n = 1; n <= 14 && rows.length < 6; n++) { const d = addDays(today(), n);
    dayItems(d).filter(i => i.kind === "hub").forEach(i => { const k = [i.hub.id, i.title, i.sub, i.t].join("|"); if (seen.has(k) || rows.length >= 6) return; seen.add(k); rows.push([d, n, i]); }); }
  if (!rows.length) return "";
  return `<div class="hl-ahead"><span class="sub"><b>🔗 From your other Hubs</b> · next 2 weeks</span>${rows.map(([d, n, i]) => `<a class="hl-row" href="${esc(hubHref(i.hub.url))}" data-famopen="1">
      <span class="ci" aria-hidden="true">${i.icon}</span><span class="grow"><b>${esc(i.title)}</b><span class="sub">${esc([(n === 1 ? "Tomorrow" : `${dayName(d)} ${prettyDate(d)}`) + (i.t ? ` ${hm(i.t)}` : ""), i.sub, i.hub.name].filter(Boolean).join(" · "))}</span></span><span class="chev" aria-hidden="true">›</span></a>`).join("")}</div>`;
}
// Asked once for each Hub, on Home. Only when that Hub has something to show in the next two months (or a trip still ahead).
function hlNews(id) {
  if (!hlHas(id)) return false;
  if (HL_LINKS[id].mode === "money") return true;
  if (id === "trip") return hlTripsRaw().some(t => t.start && daysUntil(t.end || t.start) >= 0);
  const t = today();
  for (let n = 0; n <= 60; n++) { const d = addDays(t, n); if ((hlMonth(id, d.slice(0, 7))[d] || []).length) return true; }
  return false;
}
const hlAnswered = id => !!S.links && (S.links[id] === 1 || S.links[id] === 0);
function hlAskHtml() {
  hlFresh();
  if (STORE_MODE || !S || S.family === false) return "";
  const ids = hlMine().filter(id => !hlAnswered(id) && hlNews(id)); if (!ids.length) return "";
  return `<section class="card hl-ask" aria-label="Your other Hubs"><h3><span class="ci">🔗</span>Your other Hubs</h3><div class="body">
    ${ids.map(id => { const L = HL_LINKS[id]; return `<div class="hl-q"><p>${L.icon} <b>${esc(L.name)} is on this phone.</b> ${esc(L.ask)}</p>
      <div class="foot-actions"><button class="btn sm" data-hlset="${id}:1" aria-label="Yes, show ${esc(L.name)} here">Yes</button><button class="btn sm ghost" data-hlset="${id}:0" aria-label="Not now, ${esc(L.name)}">Not now</button></div></div>`; }).join("")}
    <p class="fine">${APP_NAME} only reads them. It never changes them. You can switch each one in ⚙ → Hub family.</p></div></section>`;
}
// Settings -> Hub family: one switch for each Hub that is on this phone. In the Play apps only a link that's already on (so it can be turned off).
function hlSettingsHtml() {
  hlFresh();
  const ids = hlMine().filter(id => S.links && S.links[id] === 1 || (!STORE_MODE && hlHas(id))); if (!ids.length) return "";
  const off = S.family === false;
  return `<h3 style="margin-top:14px">🔗 ${HL_HEAD[MODE]}</h3><ul class="card-list">${ids.map(id => { const L = HL_LINKS[id];
      return `<li><span>${L.icon} ${esc(L.name)}: ${esc(L.what)}</span><input type="checkbox" data-hllink="${id}" ${S.links && S.links[id] === 1 ? "checked" : ""} ${off ? "disabled" : ""} aria-label="${esc(L.name)}: ${esc(L.what)}"></li>`; }).join("")}</ul>
    <p class="fine" style="margin-top:6px">${off ? "Turn on the switch above first. " : ""}${APP_NAME} only reads these from this phone. It never changes them${MODE === "day" ? ", and reminders for them still come from each Hub" : ""}.${ids.includes("family") ? " Family Hub's adults-only events never show here." : ""}</p>`;
}
function hlSet(id, on) {
  const L = HL_LINKS[id]; if (!L || L.mode !== MODE) return;
  S.links = { ...(S.links || {}), [id]: on ? 1 : 0 }; hlFresh(); save(); render();
  if (document.getElementById("famBox") && !document.getElementById("sheet").classList.contains("hidden")) drawFamBox();
  toast(on ? L.yes : `${L.name} stays on its own. It's in ⚙ → Hub family if you want it later`);
}
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-hlset]"); if (!b) return; const [id, v] = b.dataset.hlset.split(":"); hlSet(id, v === "1"); });
document.addEventListener("change", e => { const t = e.target; if (t && t.dataset && t.dataset.hllink) hlSet(t.dataset.hllink, t.checked); });
