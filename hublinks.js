/* SAVE AS: hublinks.js · LOCATION: C:/MarvelApps/dayhub/hublinks.js
 * LINKS BETWEEN THE HUBS (v2.14, Scott 12/13 "build both of those plans too": docs/hub_improvement/APPS_WORK_TOGETHER_PLAN_2026-12-13.md).
 * One Hub shows what another Hub on the SAME phone already knows, so a thing is typed once and seen where it helps:
 *   Trip Hub -> Day Hub     trips, flights, stays and drives on the day, the trip in the morning brief's countdown and in the Trips card
 *   Job Hub -> Day Hub      interviews and follow-ups
 *   Family Hub -> Day Hub   the family calendar and birthdays
 *   Pet Hub -> Day Hub      vet visits, shots, pet birthdays
 *   Trip, Cruise, Home (projects), Collection Hub -> Money Hub (v2.15)   what was paid, in Transactions under "From your other hubs"
 *   v2.16: Auto Hub -> Trip Hub (is the car ready for the road trip) · Trip, Cruise Hub -> Pet Hub (the sitter sheet) · Collection Hub -> Money Hub
 *   (what it's worth) · Pet, Cooking, Collection Hub -> Hub Universe (three planets) · Cooking Hub -> Family Hub or Day Hub (groceries: see hlSend)
 * The rules every link keeps:
 *   - The Yes belongs to this phone: a backup or a sync never brings one along (app.js restoreFrom).
 *   - READ ONLY. Nothing is copied, stored or written: fix it in the other Hub and it's right here at the next look. The one exception is the grocery
 *     button, on a tap: the words wait beside the other Hub's record, and that Hub adds them itself.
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
  mworth: { mode: "money", key: "collectionhub.v1", name: "Collection Hub", icon: "🪙", url: COLLECTIONHUB_URL, ask: "Show what your pieces are worth on the Accounts page? It's an estimate, so it's never added to your cash or net worth.", what: "what your pieces are worth", yes: "Your collection's worth is on the Accounts page now ✓" },
  car: { mode: "trip", key: "autohub.v1", name: "Auto Hub", icon: "🚗", url: AUTOHUB_URL, ask: "Check your car before a road trip?", what: "what's due on your car before a road trip", yes: "Trip Hub checks your car before a road trip now ✓" },
  ptrip: { mode: "pet", key: "triphub.v1", name: "Trip Hub", icon: "✈️", url: TRIP_URL, ask: "Offer the sitter sheet before a trip?", what: "offer the sitter sheet before a trip", yes: "Pet Hub offers the sitter sheet before your trips now ✓" },
  pcruise: { mode: "pet", key: "cruisehub.v1", name: "Cruise Hub", icon: "🚢", url: CRUISE_URL, ask: "Offer the sitter sheet before a cruise?", what: "offer the sitter sheet before a cruise", yes: "Pet Hub offers the sitter sheet before your cruises now ✓" },
  gfam: { mode: "cooking", key: "familyhub.v1", name: "Family Hub", icon: "👨‍👩‍👧", url: FAMILYHUB_URL, ask: "Put a button on your Grocery List that adds the items to the family's shopping list?", what: "a button that adds groceries to its shopping list", yes: "The button is on your Grocery List now ✓" },
  gday: { mode: "cooking", key: "dayhub.v1", name: "Day Hub", icon: "☀️", url: BASE_URL, ask: "Put a button on your Grocery List that adds the items to your Day Hub shopping list?", what: "a button that adds groceries to its shopping list", yes: "The button is on your Grocery List now ✓" },
  upet: { mode: "universe", key: "pethub.v1", name: "Pet Hub", icon: "🐾", url: PETHUB_URL, ask: "Show it as a planet?", what: "a planet here", yes: "Pet Hub is a planet now ✓" },
  ucook: { mode: "universe", key: "cookinghub.v1", name: "Cooking Hub", icon: "🍳", url: COOKINGHUB_URL, ask: "Show it as a planet?", what: "a planet here", yes: "Cooking Hub is a planet now ✓" },
  ucoll: { mode: "universe", key: "collectionhub.v1", name: "Collection Hub", icon: "🪙", url: COLLECTIONHUB_URL, ask: "Show it as a planet?", what: "a planet here", yes: "Collection Hub is a planet now ✓" },
};
const HL_HEAD = { day: "Show dates from", money: "Show here from", trip: "Check with", pet: "Look at trips in", cooking: "Send groceries to", universe: "Planets to add" };   // the switches' heading in Settings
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
const HL_HAS = {                                                          // v2.16 (d = the other Hub's record)
  car: d => bxObjs(d.garage && d.garage.cars).length > 0, ptrip: () => hlAway("ptrip").length > 0, pcruise: () => hlAway("pcruise").length > 0, mworth: () => hlWorthNow().valued > 0,
  gfam: d => !!(d.fh && d.fh.setup) && d.family !== false, gday: d => d.family !== false && !!(bxTxt(d.name) || bxObjs(d.todos).length || bxObjs(d.lists).some(l => bxObjs(l.items).length)),
  upet: d => !!(d.pt && d.pt.setup && bxObjs(d.pt.pets).length), ucook: d => !!(d.ck && d.ck.setup), ucoll: d => !!(d.cl && d.cl.setup),
};
function hlHas(id) {
  if (HL_HAS[id]) { try { const x = hlData(id).d; return !!x && HL_HAS[id](x); } catch (e) { return false; } }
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

// ------------------------------------------------------------ v2.16: one small card each, on Home
const hlSkipKey = (id, tr) => `${id}:${String(tr.id).slice(0, 60)}:${tr.start}`;
const hlSkipped = (id, tr) => Array.isArray(S.hlSkip) && S.hlSkip.includes(hlSkipKey(id, tr));
const hlHide = k => `<button class="btn sm ghost" data-hlhide="${esc(k)}">Hide for this trip</button>`;
const hlDays = tr => { const a = prettyDate(tr.start), e = tr.end || tr.start; return e === tr.start ? a : `${a} to ${e.slice(0, 7) === tr.start.slice(0, 7) ? Number(e.slice(8)) : prettyDate(e)}`; };
function hlHomeHtml() { try { return MODE === "trip" ? hlCarHtml() : MODE === "pet" ? hlSitHtml() : ""; } catch (e) { return ""; } }   // a card that can't be made never takes Home down

// ---- AUTO HUB -> TRIP HUB: "Is the car ready?" (auto.js carDue, through hubconnect.js hcCars)
// A road trip = a drive is on it, or its name says so; with a flight or a rental car booked it's not their own car that has to be ready.
const hlRoad = tr => !!tr && tr.start && !tripBookings(tr).some(b => b.kind === "flight" || b.kind === "car") && (tripDrives(tr).length > 0 || /\b(road ?trip|drive|driving)\b/i.test(tr.name || ""));
const hlRoadNext = () => (S.trips || []).filter(tr => hlRoad(tr) && (tr.end || tr.start) >= today() && daysUntil(tr.start) <= 45).sort((a, b) => a.start.localeCompare(b.start))[0] || null;
// The miles Auto Hub shows for this car and the day they were read; a car with no miles of its own takes its newest log entry.
function hlMiles(c, t) {
  const R = c.odo.concat(c.services, c.fuel).filter(x => hcIsDay(x.date) && x.date <= t && Number(x.miles) > 0).map(x => ({ m: Number(x.miles), day: x.date })).sort((a, b) => a.day.localeCompare(b.day) || a.m - b.m), own = Number(c.miles) > 0 ? Number(c.miles) : 0;
  if (!own) return R.pop() || { m: 0, day: "" };
  return { m: own, day: (R.filter(x => x.m === own).pop() || R.filter(x => x.m < own).pop() || { day: "" }).day };
}
// What's due on one car by the time they're back: [{ t, late }]. By date it's sure; by miles it's an estimate from how much they drive, and says so.
function hlCarCheck(c, tr) {
  const t = today(), end = tr.end && tr.end >= tr.start ? tr.end : tr.start, M = hlMiles(c, t), per = Math.max(1, milesPerDay(c)), days = Math.max(1, Math.round((parseDay(end) - parseDay(tr.start)) / 864e5) + 1);
  const D = tripDrives(tr), sum = D.reduce((n, d) => n + (Number(d.miles) > 0 ? Number(d.miles) : 0), 0), home = D.length > 1 && !!hlNorm(D[0].from) && hlNorm(D[0].from) === hlNorm(D[D.length - 1].to);
  const since = M.day ? Math.max(0, -daysUntil(M.day)) : 0;                  // the miles driven since they were last read count too, and the way back when only the way there is planned
  const need = per * (since + Math.max(0, daysUntil(tr.start))) + Math.max(home ? sum : sum * 2, per * days), out = [];
  const due = carDue(M.m ? { ...c, miles: M.m } : { ...c, services: c.services.map(s => ({ ...s, miles: null })) }, t);   // no miles on the car: only the dates can be checked
  due.forEach(d => { const n = svc(d.key)[2];
    if (d.late) out.push({ t: `${n}: ${hcWords(d)}`, late: true });
    else if (hcIsDay(d.dueDate) && d.dueDate <= end) out.push({ t: `${n} is due ${aDate(d.dueDate)}, before you're back` });
    else if (d.leftMi != null && d.leftMi <= per * since) out.push({ t: `${n} was due in about ${miles(d.leftMi)} mi on ${aDate(M.day)}, so it may be due now` });
    else if (d.leftMi != null && d.leftMi <= need) out.push({ t: `${n} is due in about ${miles(d.leftMi)} mi, likely before you're back` }); });
  c.papers.filter(p => hcIsDay(p.expires) && p.expires <= end).forEach(p => { const n = bxTxt(p.name, 40) || paper(p.kind)[2], late = p.expires < t;
    out.push({ t: late ? `${n} ran out ${aDate(p.expires)}` : `${n} runs out ${p.expires === t ? "today" : aDate(p.expires)}, before you're back`, late }); });
  return { name: bxTxt(carName(c), 50) || "My car", out: out.sort((a, b) => (b.late ? 1 : 0) - (a.late ? 1 : 0)), none: !due.length, dark: !M.m && due.length > 0, odo: M.day && daysUntil(M.day) < -45 ? M.day : "" };
}
function hlCarRows(tr) {                                                    // the cars, as lines: the Home card and the drive's own sheet
  if (MODE !== "trip" || !hlOn("car") || typeof carDue !== "function" || typeof hcCars !== "function" || !hlRoad(tr) || (tr.end || tr.start) < today()) return "";
  const C = hcCars();
  return C.slice(0, 3).map(c => { let k; try { k = hlCarCheck(c, tr); } catch (e) { return ""; }
    return `<div class="hl-car"><b>🚗 ${esc(k.name)}</b>${k.out.length ? `<ul>${k.out.slice(0, 6).map(x => `<li${x.late ? ' class="late"' : ""}>${esc(x.t)}</li>`).join("")}</ul>` : k.none ? "" : `<span class="sub">✅ Nothing ${k.dark ? "with a date " : ""}logged in Auto Hub is due before you're back.</span>`}
      ${k.none ? `<span class="sub">No regular services are logged for this car yet, so Trip Hub can't say what's due.</span>` : ""}${k.dark ? `<span class="sub">This car has no miles in Auto Hub, so what's due by miles can't be checked.</span>` : ""}${k.odo ? `<span class="sub">Its miles were last updated ${esc(aDate(k.odo))}. Update them in Auto Hub to be sure.</span>` : ""}</div>`; }).join("")
    + (C.length > 3 ? `<p class="fine">And ${C.length - 3} more in Auto Hub.</p>` : "");
}
function hlCarHtml() {
  const tr = hlOn("car") ? hlRoadNext() : null; if (!tr || hlSkipped("car", tr)) return "";
  const rows = hlCarRows(tr); if (!rows) return "";
  const n = daysUntil(tr.start);
  return `<section class="card hl-card" data-hlcard="car" aria-label="Is the car ready?"><h3><span class="ci">🚗</span>Is the car ready?</h3><div class="body">
    <p>${esc(tr.name || "Your road trip")}: ${n > 0 ? `you leave ${n === 1 ? "tomorrow" : `in ${n} days`}` : "it's on now"} (${esc(hlDays(tr))}).</p>${rows}
    <div class="foot-actions"><a class="btn sm" href="${esc(hubHref(AUTOHUB_URL))}" data-famopen="1">Open Auto Hub</a>${hlHide(hlSkipKey("car", tr))}</div>
    <p class="fine">From the services and papers in your Auto Hub, and how much you usually drive.</p></div></section>`;
}

// ---- TRIP HUB / CRUISE HUB -> PET HUB: "You're away. Make the sitter sheet?"
function hlAway(id) {                                                       // the trips of one Hub: name and dates only
  const m = hlData(id); if (!m.d) return [];
  if (!m.away) m.away = bxObjs(m.d.trips).filter(t => t.id && bxIsD(t.start) && bxIsD(t.end) && t.end > t.start).map(t => ({ id: String(t.id).slice(0, 60), name: bxTxt(t.name, 60) || "My trip", start: t.start, end: t.end }));
  return m.away;
}
function hlAwayNext() {
  const L = []; ["ptrip", "pcruise"].filter(hlOn).forEach(id => hlAway(id).forEach(t => { if (!L.some(o => hlSameTrip(o, t))) L.push(t); }));
  return L.filter(t => t.start >= today() && daysUntil(t.start) <= 21 && !hlSkipped("sit", t)).sort((a, b) => a.start.localeCompare(b.start))[0] || null;
}
function hlSitHtml() {
  if (typeof ptSet !== "function" || !ptSet() || !ptLiving().length) return "";
  const t = hlAwayNext(); if (!t) return "";
  const who = ptLiving().map(p => bxTxt(p.name, 30)), names = who.length > 3 ? "your pets" : who.length > 1 ? `${who.slice(0, -1).join(", ")} and ${who[who.length - 1]}` : who[0];
  return `<section class="card hl-card" data-hlcard="sit" aria-label="Sitter sheet"><h3><span class="ci">🧾</span>You're away ${esc(hlDays(t))}</h3><div class="body">
    <p><b>${esc(t.name)}</b> is coming up. Make the sitter sheet for ${esc(names)}?</p>
    <div class="foot-actions"><button class="btn sm" data-pttab="sit">Make the sitter sheet</button>${hlHide(hlSkipKey("sit", t))}</div></div></section>`;
}

// ---- COOKING HUB -> FAMILY HUB or DAY HUB: groceries. The one link that writes, only on a tap, and never into the other Hub's own record:
// the words go to a small waiting list ("familyhub.wait.v1"), and that Hub adds them itself the next time it opens (hlPickup).
const HL_UNIT = /^(cups?|c|tablespoons?|tbsps?|tbs|teaspoons?|tsps?|ounces?|oz|pounds?|lbs?|grams?|g|kg|ml|liters?|l|quarts?|qts?|pints?|pts?|gallons?|gal|packages?|pkgs?|packs?|bags?|box|boxes|bunch|bunches|cloves?|sticks?|slices?|pinch|pinches|dash|dashes|heads?|large|medium|small|of|about|a|an|and|to|x)$/;   // not cans, jars or "fresh": a can of tomatoes is another thing to buy
const HL_PREP = /^(chopped|diced|minced|sliced|sifted|divided|softened|melted|peeled|cubed|grated|shredded|beaten|drained|rinsed|toasted|trimmed|halved|quartered|pitted|seeded|cored|washed|cooled|packed|cut|into|in|pieces?|chunks?|strips?|finely|roughly|coarsely|thinly|lightly|at|room|temperature|taste|for|serving|garnish|optional|plus|more|extra|as|needed|or|the)$/;
const HL_NUM = /^\p{N}+[a-z]{0,2}$/u;
const hlOne = w => w.length < 4 ? w : /ies$/.test(w) ? w.slice(0, -3) + "y" : /(o|ch|sh|x|ss)es$/.test(w) ? w.slice(0, -2) : /[^su]s$/.test(w) ? w.slice(0, -1) : w;
// "2 cups all-purpose flour, sifted" and "All purpose flour" are the same thing to buy. Words after a comma or in brackets go only when they are all
// about size or getting it ready: "Cheese, cheddar" and "Cheese, parmesan" are two things. When in doubt it's a different thing: one line too many beats one missing.
function hlFood(s) {
  const prep = x => !/\b(large|medium|small)\b/i.test(x) && hlNorm(x).split(" ").filter(Boolean).every(w => HL_NUM.test(w) || HL_UNIT.test(w) || HL_PREP.test(w));
  const [head, ...tail] = String(s || "").replace(/\(([^)]*)\)/g, (m, x) => prep(x) ? " " : ` ${x} `).split(","), all = hlNorm([head].concat(tail.filter(x => !prep(x))).join(" ")).split(" ").filter(Boolean);
  let i = 0; if (/^(a|an|about)$/.test(all[0] || "") || HL_NUM.test(all[0] || "")) while (i < all.length - 1 && (HL_NUM.test(all[i]) || HL_UNIT.test(all[i]))) i++;   // never down to nothing ("1 tsp cloves" is cloves), and only after a number: "Large trash bags", "Quart bags"
  return all.slice(i).map(hlOne).join(" ");
}
// The same line, or the same food where only one of the two says how much. "1 lb ground beef" and "2 lb ground beef" are both needed.
const hlSameItem = (a, b) => hlNorm(a) === hlNorm(b) || (hlFood(a) === hlFood(b) && !(/\p{N}/u.test(a) && /\p{N}/u.test(b)));
const hlCut = (t, n) => t.length <= n ? t : `${t.slice(0, n - 1).replace(/\s+\S*$/, "")}…`;

// The waiting list: { items: [{ t }] = on their way, got: [{ id, t, at }] = what the other Hub took in the last week (so a second window of it can't lose them) }.
const hlWaitKey = id => HL_LINKS[id].key.replace(/\.v1$/, ".wait.v1");
function hlWaitFile(key) { try { const w = JSON.parse(localStorage.getItem(key) || "null"); return w && typeof w === "object" && !Array.isArray(w) ? w : {}; } catch (e) { return {}; } }
const hlWaiting = key => bxObjs(hlWaitFile(key).items).map(x => typeof x.t === "string" ? bxTxt(x.t, 120) : "").filter(Boolean).slice(0, 100);
const hlGot = key => { const now = Date.now(); return bxObjs(hlWaitFile(key).got).filter(x => typeof x.id === "string" && /^[\w-]{1,60}$/.test(x.id) && typeof x.t === "string" && x.t && x.at > now - 7 * 864e5 && x.at <= now + 6e4).slice(-100); };
const hlPutWait = (key, L, got = hlGot(key)) => { try { if (L.length || got.length) localStorage.setItem(key, JSON.stringify({ v: 1, at: new Date().toISOString(), items: L.map(t => ({ t })), ...(got.length ? { got } : {}) })); else localStorage.removeItem(key); return true; } catch (e) { return false; } };
const hlGrocOn = () => MODE === "cooking" ? ["gfam", "gday"].filter(hlOn) : [];
// What the button still has to send: not sent before (cooking.js keeps "sent" on the item), each line once.
const hlNewFor = (id, open) => { const have = new Set(hlWaiting(hlWaitKey(id)).map(hlNorm)), out = []; open.forEach(g => { const t = bxTxt(g.t, 120), k = hlNorm(t); if (k && g.sent !== id && !have.has(k)) { have.add(k); out.push(t); } }); return out; };
function hlGrocHtml(open) {                                                 // under the Grocery List (cooking.js ckGrocHtml)
  const rows = hlGrocOn().map(id => { const L = HL_LINKS[id], key = hlWaitKey(id), can = hlHas(id), W = hlWaiting(key), N = can ? hlNewFor(id, open) : [], one = W.length === 1, list = id === "gfam" ? "the family's shopping list" : "your Day Hub shopping list", at = Date.parse(hlWaitFile(key).at);
    const when = can ? `on the way. ${one ? "It joins" : "They join"} ${list} the next time ${esc(L.name)} opens on this phone.${at < Date.now() - 2 * 864e5 ? ` Still waiting? Open ${esc(L.name)}, and unlock it if it's locked.` : ""}` : `waiting. ${esc(L.name)} can't take ${one ? "it" : "them"} now: check its ⚙ → Hub family.`;
    return `${N.length ? `<button class="ck-cta" data-hlsend="${id}">${L.icon} Add ${N.length === 1 ? "this item" : `${W.length ? "the " : "these "}${N.length} ${W.length ? "new " : ""}items`} to ${list}</button>` : ""}
      ${W.length ? `<p class="fine" data-hlwait="${id}">✓ ${W.length} item${one ? " is" : "s are"} ${when}</p><button class="ck-ghost" data-hlback="${id}">Take ${one ? "it" : "them"} back</button>` : !N.length && can && open.some(g => g.sent === id) ? `<p class="fine" data-hlwait="${id}">✓ ${esc(L.name)} has picked these up.</p>` : ""}`; }).join("");
  return rows.trim() ? `<div class="hl-groc">${rows}</div>` : "";
}
const hlMark = (id, L, on) => { const k = new Set(L.map(hlNorm)); ck().groc.forEach(g => { if (!k.has(hlNorm(bxTxt(g.t, 120)))) return; if (on) g.sent = id; else if (g.sent === id) delete g.sent; }); save(); };
function hlSend(id) {
  if (!hlGrocOn().includes(id) || !hlHas(id)) return;
  const key = hlWaitKey(id), W = hlWaiting(key), N = hlNewFor(id, ck().groc.filter(g => !g.done)), add = N.slice(0, Math.max(0, 100 - W.length)), ok = !add.length || hlPutWait(key, W.concat(add)); if (!N.length) return;
  if (ok) hlMark(id, add, true);
  toast(!ok ? "This phone is full, so the items couldn't be sent" : add.length < N.length ? `${W.length + add.length} items are on the way. That's the most at one time` : `${HL_LINKS[id].icon} ${add.length} item${add.length === 1 ? "" : "s"} on the way to ${HL_LINKS[id].name} ✓`);
  if (typeof showCk === "function") showCk();
}
function hlTakeBack(id) {
  if (!hlGrocOn().includes(id)) return; const key = hlWaitKey(id), W = hlWaiting(key);
  if (!hlPutWait(key, [])) { toast("That didn't work. Try again"); return; }
  if (W.length) hlMark(id, W, false); toast(W.length ? "Taken back. Nothing was added" : `${HL_LINKS[id].name} already has them`); if (typeof showCk === "function") showCk();
}
// Family Hub or Day Hub opens (ui.js hlLoad): what's waiting joins its grocery list, by its own rules. An item already on the list to buy isn't
// added twice. Saved and read back first, then the waiting list goes: a phone that can't save keeps it for the next time, and shows nothing it can't keep.
// Two windows of that Hub: this one takes the newer record from the phone before it adds, and an item another window took in while this one was open
// (ui.js HL_OPEN) and had already saved over is put back, once. A shared family never swaps records here (familysync.js
// remembers what the phones agreed on, and a swap would lose or delete things): the items wait for the window with the newest record. That's the
// other one, or this one after its next save.
let HL_T = 0;
const HL_SEEN = new Set(), hlShared = () => MODE === "family" && !!(fh().sid || (typeof FHS !== "undefined" && FHS));
const hlStored = () => { try { return localStorage.getItem(STORE) || ""; } catch (e) { return ""; } };
function hlNewer() {                                                         // the record another window of this Hub saved after this one did, or null
  try { const raw = hlStored(), d = raw ? JSON.parse(raw) : null; return d && typeof d === "object" && !Array.isArray(d) && String(d.updatedAt || "") > String(S.updatedAt || "") ? d : null; } catch (e) { return null; }
}
const hlGrocFind = L => L.find(l => /grocer/i.test(l.name || "")) || L.find(l => MODE === "family" ? l.icon === "🛒" : l.id === "grocery");
function hlAddItems(W) {                                                     // [{ id, t }] -> { ok, name, n, same }. ok = it's really saved on this phone
  const fam = MODE === "family", all = fam ? fh().lists : S.lists, me = fam ? fhMe() : null; let L = hlGrocFind(all); const made = !L;
  if (made) { L = fam ? { id: uid(), name: "Grocery", icon: "🛒", items: [] } : { id: uid(), name: "Grocery", items: [] }; all.push(L); }
  const there = L.items.filter(i => i && !i.done).map(i => bxTxt(i.text, 120)), seen = new Set(), add = [];
  W.forEach(x => { const text = hlCut(x.t, fam ? 60 : 120), k = hlNorm(text); if (!k || seen.has(k) || there.some(o => hlSameItem(o, text))) return; seen.add(k); add.push(fam ? { id: x.id, text, by: me && me.id, done: false, at: Date.now() } : { id: x.id, text, done: false }); });
  if (!add.length) { if (made) all.splice(all.indexOf(L), 1); return { ok: true, name: L.name, n: 0, same: W.length, add }; }
  L.items.push(...add); save();
  const raw = hlStored(), ok = add.every(i => raw.includes(JSON.stringify(i.id)));
  if (!ok) { L.items = L.items.filter(i => !add.includes(i)); if (made) all.splice(all.indexOf(L), 1); }
  return { ok, name: L.name, n: add.length, same: W.length - add.length, add };
}
function hlPickup() {
  if (!S || S.family === false || (MODE !== "family" && MODE !== "day")) return;
  const key = `${MODE}hub.wait.v1`, W = hlWaiting(key), late = hlGot(key).filter(g => g.at > HL_OPEN && !HL_SEEN.has(g.id)); if (!W.length && !late.length) return;
  const can = () => MODE !== "family" || (typeof fhSet === "function" && fhSet() && !fhPaused() && fhCan("listAdd")); if (!can()) return;
  const D = hlNewer(), sh = !!D && hlShared();
  if (sh) { clearTimeout(HL_T); if (!document.hidden) HL_T = setTimeout(hlPickup, 15000); return; }
  if (D) { try { S = normalize(D); } catch (e) { return; } if (!can()) return; }
  late.forEach(g => HL_SEEN.add(g.id));
  if (late.length && !D && !hlShared()) {                                    // not here: this window saved over them. In a shared family the sync brings them, and one missing was bought or taken off
    const has = new Set((MODE === "family" ? fh().lists : S.lists).flatMap(l => bxObjs(l.items)).map(i => i.id)), lost = late.filter(g => !has.has(g.id)); if (lost.length) hlAddItems(lost); }
  let R = null;
  if (W.length) {
    const at = Date.parse(hlWaitFile(key).at); R = hlAddItems(W.map((t, i) => ({ id: at ? `hl${at.toString(36)}-${i}` : uid(), t })));   // the same id in two windows that read the list at the same moment
    if (!R.ok) return;
    R.add.forEach(i => HL_SEEN.add(i.id)); const got = hlGot(key).concat(R.add.map(i => ({ id: i.id, t: i.text, at: Date.now() }))).slice(-100);
    if (!hlPutWait(key, [], got)) try { localStorage.removeItem(key); } catch (e) { /* the items are on the list already, so next time they're "already there" */ }
    toast(`🧺 From Cooking Hub: ${R.n ? `${R.n} item${R.n === 1 ? "" : "s"} added to ${R.name}` : `everything was already on ${R.name}`}${R.n && R.same ? `, ${R.same} already there` : ""}`);
  }
  const a = document.activeElement; if (a && a.matches && a.matches("input, textarea, select")) return;
  try { render(); } catch (e) { /* the next draw shows it */ }
}

// ---- COLLECTION HUB -> MONEY HUB: what the pieces are worth, on its own line. The same sum Collection Hub shows (its clTotals): the last value of
// each piece still owned, the middle of its range. Never in cash, net worth, the AI or the Google Sheet.
function hlWorth(C) {
  const items = bxObjs(Object.values(C && typeof C === "object" && C.items && typeof C.items === "object" ? C.items : {})).filter(x => bxTxt(x.t) && !x.sold), R = { n: items.length, valued: 0, sum: 0, first: "", last: "" };
  const num = v => hlAmt(String(v == null ? "" : v).replace(/[$,\s]/g, ""));
  items.forEach(x => { const v = bxObjs(x.vals).filter(y => bxIsD(y.d) && (num(y.lo) || num(y.hi))).pop(); if (!v) return;
    const lo = num(v.lo) || num(v.hi), hi = Math.max(num(v.hi), lo); R.valued++; R.sum += (lo + hi) / 2; if (!R.first || v.d < R.first) R.first = v.d; if (v.d > R.last) R.last = v.d; });
  R.sum = Math.round(R.sum * 100) / 100; return R;
}
const hlWorthNow = () => { const m = hlData("mworth"); if (!m.worth) { try { m.worth = hlWorth(m.d && m.d.cl); } catch (e) { m.worth = hlWorth(null); } } return m.worth; };
function hlWorthHtml() {                                                    // the Accounts page (moneyviz.js mvAccountsHtml)
  if (!hlOn("mworth")) return "";
  const W = hlWorthNow(); if (!W.valued) return "";
  return `<section class="mv-fam hl-worth"><div class="mv-grp"><h4>🔗 Your collection</h4></div>
    <a class="mv-tx" href="${esc(hubHref(COLLECTIONHUB_URL))}" data-famopen="1">${mvIc("🪙", "#e9b949", "sm")}<div class="grow"><b>What your pieces are worth</b><small>Collection Hub · ${W.valued === W.n ? `${W.n} piece${W.n === 1 ? "" : "s"}` : `${W.valued} of ${W.n} pieces valued`} · ${W.first === W.last ? `valued ${mDate(W.last)}` : `valued ${mDate(W.first)} to ${mDate(W.last)}`}</small></div><strong>${mv$(W.sum)}</strong></a>
    <p class="fine">An estimate, so it isn't in your cash or your net worth.</p></section>`;
}

// ---- PET, COOKING, COLLECTION HUB -> HUB UNIVERSE: three more planets (universe.js uniHubs). Each runs inside uniPeek, where S is that Hub's record.
const HL_PLANETS = [
  ["upet", ["pet", "pethub.v1", "Pet Hub", "🐾", "#f97316", () => PETHUB_URL, "Home life", hlUniPet]],
  ["ucook", ["cooking", "cookinghub.v1", "Cooking Hub", "🍳", "#ea580c", () => COOKINGHUB_URL, "Home life", hlUniCook]],
  ["ucoll", ["collection", "collectionhub.v1", "Collection Hub", "🪙", "#e9b949", () => COLLECTIONHUB_URL, "Home life", hlUniColl]],
];
function hlPlanets() { return HL_PLANETS.filter(([id]) => hlOn(id)).map(x => x[1]); }
const hlPl = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
function hlUniPet(t) {
  const P = bxPetRaw(S.pt), live = P.pets.filter(p => !p.passed); if (!S.pt || !S.pt.setup || !live.length) return { set: false };
  const items = [], near = { shot: [], visit: [], pbday: [] }, pet = id => live.find(p => p.id === id);
  P.shots.filter(s => bxIsD(s.due) && pet(s.pet) && daysUntil(s.due) <= 14).forEach(s => items.push(uniItem("pet", "💉", `${bxTxt(pet(s.pet).name, 30)}: ${bxTxt(s.name, 40) || "shot"}`, uniWhen(s.due), s.due, s.due < t, "#f97316")));
  bxPetDates(P, t, addDays(t, 60), (d, title, ic, kind, x = {}) => { if (d < t || d > addDays(t, 60) || !near[kind]) return; near[kind].push(d);
    if (kind === "visit" && daysUntil(d) <= 7) items.push(uniItem("pet", ic, bxTxt(title, 80), `${uniWhen(d)}${x.time ? " " + hm(x.time) : ""}`, d, false, "#f97316"));
    if (kind === "pbday" && daysUntil(d) <= 7) items.push(uniItem("pet", ic, bxTxt(title, 80), uniWhen(d), d, false, "#f97316")); });
  items.sort((a, b) => a.day.localeCompare(b.day));
  const late = items.filter(x => x.late).length, when = L => L.length ? prettyDate(L.sort()[0]) : "none";
  return { set: true, val: late ? `${late} overdue` : items.length ? `${items.length} soon` : "all set", badge: items.length || "", items,
    branches: [["🐾", "Pets", String(live.length)], ["💉", "Next shot", when(near.shot)], ["🩺", "Vet visit", when(near.visit)], ["🎂", "Birthday", when(near.pbday)]] };
}
function hlUniCook(t) {                                                      // no recipe is ever named here: a private family recipe stays in Cooking Hub
  const C = S.ck && typeof S.ck === "object" && !Array.isArray(S.ck) ? S.ck : null; if (!C || !C.setup) return { set: false };
  const wk = C.week && typeof C.week === "object" ? C.week : {}, on = d => wk[d] && typeof wk[d] === "object" && !!wk[d].r, n = [...Array(7)].filter((_, i) => on(addDays(t, i))).length;
  const pan = bxObjs(C.pantry), buy = bxObjs(C.groc).filter(g => bxTxt(g.t) && !g.done).length, mine = bxObjs(C.mine).filter(r => !r.draft).length;
  const items = pan.filter(p => bxIsD(p.exp) && daysUntil(p.exp) <= 3 && daysUntil(p.exp) >= -30).sort((a, b) => a.exp.localeCompare(b.exp)).slice(0, 5)
    .map(p => uniItem("cooking", "🥫", `Use up: ${bxTxt(p.name, 40) || "something in the pantry"}`, p.exp < t ? `date passed ${prettyDate(p.exp)}` : `best by ${uniWhen(p.exp)}`, p.exp, p.exp < t, "#ea580c"));
  return { set: true, val: on(t) ? (wk[t].done ? "dinner done" : "dinner set") : buy ? `${buy} to buy` : hlPl(mine, "recipe"), badge: items.length || "", items,
    branches: [["🍽️", "Tonight", on(t) ? (wk[t].done ? "done" : "planned") : "open"], ["📅", "This week", hlPl(n, "dinner")], ["🧺", "Groceries", buy ? `${buy} to buy` : "all set"], ["🥫", "Pantry", hlPl(pan.length, "item")], ["📖", "My recipes", String(mine)]] };
}
function hlUniColl() {
  const C = S.cl && typeof S.cl === "object" && !Array.isArray(S.cl) ? S.cl : null; if (!C || !C.setup) return { set: false };
  const W = hlWorth(C), watch = bxObjs(Array.isArray(C.watch) ? C.watch : Object.values(C.watch && typeof C.watch === "object" ? C.watch : {})).length;
  return { set: true, val: hlPl(W.n, "piece"), badge: "", items: [],
    branches: [["🪙", "Pieces", String(W.n)], ["📈", "Worth, est.", W.valued ? usd(Math.round(W.sum)) : "–"], ["❔", "Not valued", String(W.n - W.valued)], ["👀", "Watching", String(watch)]] };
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
  if (id === "mworth") return hlAnswered("mcoll") || !hlHas("mcoll");        // one question about Collection Hub at a time
  if (id === "car") return !!hlRoadNext();
  if (id === "ptrip" || id === "pcruise") return typeof ptSet === "function" && ptSet() && hlAway(id).some(t => t.start >= today() && daysUntil(t.start) <= 60);
  if (id === "gfam" || id === "gday") return typeof ckSet === "function" && ckSet() && ck().groc.some(g => !g.done) && (id === "gfam" || !hlHas("gfam"));   // Day Hub's list only where there's no Family Hub
  if (["money", "universe"].includes(HL_LINKS[id].mode)) return true;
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
    <p class="fine">${MODE === "cooking" ? "Nothing is added until you tap the button." : `${APP_NAME} only reads ${ids.length === 1 ? "it" : "them"}. It never changes ${ids.length === 1 ? "it" : "them"}.`} You can switch ${ids.length === 1 ? "this" : "each one"} in ⚙ → Hub family.</p></div></section>`;
}
// Settings -> Hub family: one switch for each Hub that is on this phone. In the Play apps only a link that's already on (so it can be turned off).
function hlSettingsHtml() {
  hlFresh();
  const ids = hlMine().filter(id => S.links && S.links[id] === 1 || (!STORE_MODE && hlHas(id))); if (!ids.length) return "";
  const off = S.family === false;
  return `<h3 style="margin-top:14px">🔗 ${HL_HEAD[MODE]}</h3><ul class="card-list">${ids.map(id => { const L = HL_LINKS[id];
      return `<li><span>${L.icon} ${esc(L.name)}: ${esc(L.what)}</span><input type="checkbox" data-hllink="${id}" ${S.links && S.links[id] === 1 ? "checked" : ""} ${off ? "disabled" : ""} aria-label="${esc(L.name)}: ${esc(L.what)}"></li>`; }).join("")}</ul>
    <p class="fine" style="margin-top:6px">${off ? "Turn on the switch above first. " : ""}${MODE === "cooking" ? "Nothing is added until you tap the button on your Grocery List" : `${APP_NAME} only reads these from this phone. It never changes them`}${MODE === "day" ? ", and reminders for them still come from each Hub" : ""}.${ids.includes("family") ? " Family Hub's adults-only events never show here." : ""}</p>`;
}
function hlSet(id, on) {
  const L = HL_LINKS[id]; if (!L || L.mode !== MODE) return;
  S.links = { ...(S.links || {}), [id]: on ? 1 : 0 }; hlFresh(); save(); render();
  if (document.getElementById("famBox") && !document.getElementById("sheet").classList.contains("hidden")) drawFamBox();
  toast(on ? L.yes : `${L.name} stays on its own. It's in ⚙ → Hub family if you want it later`);
}
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-hlset]"); if (!b) return; const [id, v] = b.dataset.hlset.split(":"); hlSet(id, v === "1"); });
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-hlhide],[data-hlsend],[data-hlback]"); if (!b) return; const ds = b.dataset;   // v2.16
  if (ds.hlhide) { S.hlSkip = (Array.isArray(S.hlSkip) ? S.hlSkip : []).concat(ds.hlhide).slice(-40); save(); render(); }
  if (ds.hlsend) hlSend(ds.hlsend);
  if (ds.hlback) hlTakeBack(ds.hlback); });
document.addEventListener("change", e => { const t = e.target; if (t && t.dataset && t.dataset.hllink) hlSet(t.dataset.hllink, t.checked); });
window.addEventListener("storage", e => { if ((MODE === "family" || MODE === "day") && e.key === `${MODE}hub.wait.v1` && e.newValue) hlPickup(); });   // Cooking Hub sent some, or another window took them in
hlPickup();                                                                 // v2.16 groceries waiting from Cooking Hub (Family Hub, Day Hub)
