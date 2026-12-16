/* SAVE AS: sheets.js · LOCATION: C:/MarvelApps/dayhub/sheets.js
 * THE GOOGLE SHEET (v2.07; Scott 11/25 "Link the apps to Google Sheets: bills, budgets, projects", 12/12 "Yes, start it").
 * Day, Money and Home Hub; since v2.12 (step 4) Auto, Trip, Collection and Job Hub too. One spreadsheet called "My Hubs" in the person's OWN Google Drive. Nothing passes through us.
 * Plan: C:/MarvelApps/docs/hub_improvement/GOOGLE_SHEETS_PLAN_2026-12-12.md (its step 2; step 3, Money Hub's Businesses tab, is v2.11; step 4, Auto, Trip, Collection and Job Hub, is v2.12).
 * Loaded by ui.js in those Hubs (SHEET_HUBS in app.js) while the GOOGLE_SHEET switch is on. app.js keeps the few pieces start-up needs (the token, sheetOn, the scope).
 *
 * THE RULES
 *  1. Nothing happens until the person taps Connect. Scope drive.file only: the app can open the sheet it made and no other file of theirs.
 *  2. ONE TAB = ONE HUB. Every Hub keeps its own bills, so every Hub gets its own tabs ("Money Bills", "Day Bills", "Home Bills", and a Summary
 *     each). A Hub writes only its own tabs, so no Hub can ever write a cell another Hub owns.
 *  3. A tab is known by its fixed sheetId (SH_BASE + SH_TOPIC below), never by its name: rename it, move it, colour it. A tab the person adds or
 *     duplicates gets an id from Google, so it is never ours and never touched. Never change these numbers: they are how a phone knows its tabs.
 *  4. One way, app -> sheet. Only our own columns are rewritten; leftover rows are cleared in the same request.
 *  5. Typed words go in as stringValue, never formulaValue, so "=1+1" stays words. Money and dates go in as real numbers.
 *  6. A sheet in the trash, or deleted, is said out loud and never made again without a tap. Same for a tab the person deleted.
 *  7. One phone at a time fills in a Hub's tabs, unless Backup keeps the phones the same. The file's private mark w_<hub> says which phone.
 *  8. Never sent: Health, Family, photos and the photo vaults, account balances, Day Hub's work hours and pay, a car's VIN and policy numbers, a trip's
 *     confirmation numbers and who's going, where a collected piece is kept, and Job Hub's pay, resume, letters and notes. Calendar plans aren't either.
 * This phone's link lives in localStorage APP_ID.sheet, never in S: a backup, a restore, an Undo or another phone can't switch it on.
 */
"use strict";
const SH_DRIVE = "https://www.googleapis.com/drive/v3/files", SH_API = "https://sheets.googleapis.com/v4/spreadsheets";
const SH_MIME = "application/vnd.google-apps.spreadsheet", SH_NAME = "My Hubs", SH_MARK = "hubsSheet", SH_SHARED = "hub.sheet";
const SH_BASE = { day: 4100, money: 4200, home: 4300, auto: 4400, trip: 4500, collection: 4600, job: 4700 };
const SH_TOPIC = { summary: 1, bills: 2, budget: 3, spending: 4, projects: 5, businesses: 6, cars: 7, records: 8, trips: 9, money: 10, items: 11, jobs: 12 };
const SH_HUB = { day: "Day", money: "Money", home: "Home", auto: "Auto", trip: "Trip", collection: "Collection", job: "Job" }[MODE] || "Day";
const SH_NAMES = { trips: "Trips", jobs: "Jobs" };                        // these say whose they are without the Hub's name in front
const shTitle = k => SH_NAMES[k] || `${SH_HUB} ${k[0].toUpperCase()}${k.slice(1)}`;
const SH_COLOR = { day: { red: .23, green: .51, blue: .96 }, money: { red: .13, green: .7, blue: .37 }, home: { red: .96, green: .62, blue: .04 },
  auto: { red: .86, green: .15, blue: .15 }, trip: { red: .05, green: .58, blue: .63 }, collection: { red: .79, green: .59, blue: .16 }, job: { red: .12, green: .2, blue: .42 } }[MODE] || {};
const SH_LAYOUT = 2;                     // raise it when the tabs' columns or looks change: every phone then rewrites its tabs once, and sets the looks again once (2 = v2.22: long words wrap, a count is a plain number)
const SH_ROWS = 5000;                    // the newest rows a Spending tab gets; the tab's first line says so when there are more
const SH_MONTHS = 24;                    // how many past months the Budget tab goes back
let SH_DELAY = 7000, SH_GAP = 20000;     // a few seconds after a change (backup goes at 6), and never two updates closer than this
let SH_TIMER = null, SH_BUSY = false, SH_AGAIN = false, SH_LAST = 0;
let SH_NEXT = 0, SH_FAILS = 0, SH_SLOW = false;      // after a failure: not before SH_NEXT. SH_SLOW = Google said "slow down", so a tap waits too
let SH_HELD = false;                     // v2.18 the last try stopped at Backup's question (which of two copies to keep): the box says so and has the button
let SH_CHECKED = false;                  // this open has looked at the file once (still there? still ours? the oldest one?)

// ------------------------------------------------------------ what goes in
const shDay = v => /^\d{4}-\d{2}-\d{2}$/.test(v || "") ? v : "";
const shNum = v => { if (v === "" || v == null) return null; const n = Number(v); return Number.isFinite(n) ? Math.round(n * 100) / 100 : null; };
const shCent = n => Math.round(n * 100) / 100, shSum = (l, f) => shCent(l.reduce((n, x) => n + (shNum(f(x)) || 0), 0));   // whole cents: 0.1 + 0.2 isn't 0.30000000000000004 in a cell
const shMonth = m => parseDay(m + "-01").toLocaleDateString("en-US", { month: "long", year: "numeric" });
// Google keeps a day as the number of days since Dec 30, 1899.
const shSerial = day => { const [y, m, d] = day.split("-").map(Number); return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000); };
const shPaid = b => !!(b.paid && b.paid >= today().slice(0, 7));          // paid through this month, as the bill lists say it
const shByDay = (a, b) => (Number(a.day) || 0) - (Number(b.day) || 0) || String(a.name || "").localeCompare(String(b.name || ""));

function shBills() {
  const bills = S.bills.slice().sort(shByDay), cols = [["Bill", "text"], ["Amount", "money"], ["Day due", "num"], ["Next due", "date"], ["Paid this month", "text"]];
  const row = b => [b.name, b.amount, b.day, nextDue(b), shPaid(b) ? "Yes" : "No"];
  if (MODE !== "money") return { cols, rows: bills.map(row) };
  // Money Hub: autopay and category too, and the subscriptions under the bills. "A month" is the column that adds up (a yearly one counts 1/12).
  const every = { month: "Every month", year: "Every year", week: "Every week" }, subs = mh().subs.filter(s => s && !s.off);
  return { cols: [...cols, ["Autopay", "text"], ["Category", "text"], ["Kind", "text"], ["Repeats", "text"], ["A month", "money"]],
    rows: [...bills.map(b => [...row(b), b.auto ? "Yes" : "No", mcat(b.cat || "bills")[2], "Bill", every.month, b.amount]),
      ...subs.map(s => [s.name, s.amt, shDay(s.next) ? +s.next.slice(8) : "", shDay(s.next), "", "", mcat("subs")[2], "Subscription", every[s.every] || every.month, subMonthly(s)])] };
}
// Money Hub keeps ONE limit per category (today's), so a past month shows what was spent and leaves the limit blank rather than guess it.
function shBudget() {
  const m = today().slice(0, 7), B = mh().budgets, rows = [], first = k => k + "-01";
  const now = monthTotals(m).byCat, cats = [...new Set([...Object.keys(B).filter(k => B[k] > 0), ...Object.keys(now)])].sort((a, b) => (now[b] || 0) - (now[a] || 0));
  cats.forEach(k => { const lim = B[k] > 0 ? B[k] : null, spent = now[k] || 0; rows.push([first(m), mcat(k)[2], lim, spent, lim == null ? null : lim - spent]); });
  [...new Set(mhFlow().map(t => ym(shDay(t.date))).filter(k => k && k < m))].sort().reverse().slice(0, SH_MONTHS)
    .forEach(k => { const c = monthTotals(k).byCat; Object.keys(c).sort((a, b) => c[b] - c[a]).forEach(x => rows.push([first(k), mcat(x)[2], null, c[x], null])); });
  return { cols: [["Month", "month"], ["Category", "text"], ["Limit", "money"], ["Spent", "money"], ["Left", "money"]], rows };
}
const shCut = (l, d) => { const a = l.filter(x => x && shDay(x[d])).sort((x, y) => y[d].localeCompare(x[d])); return { a: a.slice(0, SH_ROWS), more: a.length > SH_ROWS }; };   // the newest SH_ROWS
const shMore = c => c.more ? `The newest ${SH_ROWS.toLocaleString("en-US")} are here; the rest are in the app.` : "";
// Moving your own money (bank -> savings) is never money in or out in the app, so it has its own column and In and Out add up to the app's numbers.
function shSpending() {
  const cut = shCut, note = shMore;
  if (MODE !== "money") { const c = cut(S.money.spends, "day");
    return { cols: [["Date", "date"], ["What", "text"], ["Amount", "money"]], rows: c.a.map(x => [x.day, x.what || "Spending", x.amt]), note: note(c) }; }
  const M = mh(), acct = new Map(M.accounts.map(a => [a.id, a.name])), c = cut(M.tx, "date");
  return { cols: [["Date", "date"], ["What", "text"], ["Category", "text"], ["In", "money"], ["Out", "money"], ["Moved", "money"], ["Account", "text"]], note: note(c),
    rows: c.a.map(t => { const a = shNum(t.amt) || 0, own = t.cat === "transfer"; return [t.date, t.what, mcat(t.cat)[2], !own && a > 0 ? a : "", !own && a < 0 ? -a : "", own ? a : "", acct.get(t.acct) || ""]; }) };
}
// v2.11 Money Hub: every entry that says which business it was for, all the businesses in one list (sort or filter on Business). Own-money moves are left out, as in the totals on their pages.
function shBusinesses() {
  const B = new Map(bizAll().map(z => [z.id, z.name])), c = shCut(mhFlow().filter(t => t && B.has(t.biz)), "date");
  return { cols: [["Date", "date"], ["Business", "text"], ["What", "text"], ["Category", "text"], ["In", "money"], ["Out", "money"]], note: shMore(c),
    rows: c.a.map(t => { const a = shNum(t.amt) || 0; return [t.date, B.get(t.biz), t.what || mcat(t.cat)[2], mcat(t.cat)[2], a > 0 ? a : "", a < 0 ? -a : ""]; }) };
}
function shProjects() {
  if (MODE === "home") {
    const ps = typeof htProjects === "function" ? htProjects() : [];
    return { cols: [["Project", "text"], ["Room", "text"], ["Status", "text"], ["Budget", "money"], ["Spent", "money"], ["Left", "money"], ["Finished", "date"]],
      rows: ps.map(p => [p.name, (spaceById(p.room) || {}).name || "", htPStat(p)[2], p.budget, p.spent, p.budget ? p.budget - (p.spent || 0) : "", p.doneOn]) };
  }
  // Day Hub: a list is a project and its items are the steps; each to-do is a row of its own, the open ones first.
  const L = S.lists.filter(l => l.items.length).map(l => { const open = l.items.filter(i => i && !i.done), n = l.items.length, done = n - open.length;
    return [l.name, "List", !open.length ? "Done" : done ? "In progress" : "Not started", "", done, n, open.map(i => i.text || "").filter(Boolean).join(", ").slice(0, 400)]; });
  const T = S.todos.filter(t => t && t.title).map(t => ({ t, done: todoDone(t) })).sort((a, b) => a.done - b.done || (a.t.due || "9").localeCompare(b.t.due || "9"));
  return { cols: [["Project", "text"], ["Kind", "text"], ["Status", "text"], ["Due", "date"], ["Steps done", "num"], ["Steps", "num"], ["Still to do", "text"]],
    rows: [...L, ...T.map(({ t, done }) => [t.title, isRep(t) ? "Repeating to-do" : "To-do", done ? (isRep(t) ? "Done today" : "Done") : "Open", t.due, "", "", ""])] };
}
// ------------------------------------------------------------ v2.12 Auto, Trip, Collection and Job Hub (step 4 of the plan)
// Each fills in its own list(s) and a Summary. These read the Hub's own helpers (auto.js, trip.js, collection.js, job.js), so a number here is the number in the app.
const SH_SUM = [["What", "text"], [MODE === "job" ? "How many" : "Amount", "money"], ["Date", "date"], ["Note", "text"]], shSoon = d => !!shDay(d) && daysUntil(d) <= 7;
// rows = this Hub's numbers; next = what's due in the next 7 days, late ones too (leave it out where nothing is ever due)
const shSumTab = (rows, next) => ({ cols: SH_SUM, rows: !next ? rows : [...rows, [], ["Next 7 days"], ...(next.length ? next.sort((a, b) => String(a[2]).localeCompare(String(b[2]))) : [["Nothing due"]])] });
const shNewest = rows => { const a = rows.sort((x, y) => (shDay(y[0]) || "0").localeCompare(shDay(x[0]) || "0")); return { a: a.slice(0, SH_ROWS), more: a.length > SH_ROWS }; };   // rows that start with their day; the ones without a day go last
const shCount = n => [{ n }];                                               // how many, not money: a plain number in the second column (it was a word under "Note" until v2.22; Scott 12/15, his own sheet)
// A job's follow-up day, as Job Hub's own reminders count it: the day they picked, or a week after applying.
const shFollow = x => x.fuDone ? "" : x.fu || (x.st === "applied" && shDay(x.appl) ? addDays(x.appl, 7) : "");
const SH_OWN = {
  // AUTO HUB. Never the VIN, plate, policy numbers, what the car cost, or the journal. A wish-list extra isn't bought yet, so it stays out and Cost adds up to what was paid.
  auto: {
    summary() {
      const t = today(), m = t.slice(0, 7), cars = garage().cars, next = [];
      const spent = cars.reduce((n, c) => n + shSum([...c.services, ...c.fuel].filter(x => String(x.date || "").slice(0, 7) === m), x => x.cost) + shSum(c.papers.filter(x => String(x.paid || "").slice(0, 7) === m), x => x.cost), 0);
      cars.forEach(c => { const n = carName(c);
        carDue(c, t).filter(d => d.late || d.days <= 7).forEach(d => next.push([`${svc(d.key)[2]}: ${n}`, "", shSoon(d.dueDate) ? d.dueDate : "", (d.late ? "Service, late" : "Service") + (shSoon(d.dueDate) && !(d.late && d.leftMi != null && d.leftMi <= 0) ? "" : `: ${dueWords(d).split(" or ")[0]}`)]));
        c.papers.forEach(x => { if (shSoon(x.expires)) next.push([`${x.name || paper(x.kind)[2]}: ${n}`, "", x.expires, daysUntil(x.expires) < 0 ? "Paper, ran out" : "Paper runs out"]); }); });
      const what = "Service, fuel and papers. Extras aren't counted";            // ownCost's own rule, as the app says it
      return shSumTab([["Cars", ...shCount(cars.length)], [`Spent on your cars in ${shMonth(m)}`, shCent(spent), "", what], ["Spent on your cars in the last 12 months", shSum(cars, c => ownCost(c, t).total), "", what]], next);
    },
    cars() {
      const t = today();
      return { cols: [["Car", "text"], ["Year", "text"], ["Make", "text"], ["Model", "text"], ["Miles", "num"], ["Service, 12 months", "money"], ["Fuel, 12 months", "money"], ["Papers, 12 months", "money"], ["Total, 12 months", "money"],
          ["Miles per gallon", "num"], ["Next service", "text"], ["Due by", "date"], ["Miles left", "num"]],
        rows: garage().cars.map(c => { const o = ownCost(c, t), d = carDue(c, t)[0] || null, g = fuelStats(c).mpg;
          return [carName(c), c.year, c.make, c.model, c.miles, o.service, o.fuel, o.papers, o.total, g ? Math.round(g * 10) / 10 : "", d ? svc(d.key)[2] : "", d ? d.dueDate : "", d ? d.leftMi : ""]; }) };
    },
    records() {
      const R = [];
      garage().cars.forEach(c => { const n = carName(c);
        c.services.forEach(x => R.push([x.date, n, "Service", svc(x.kind)[2], x.miles, "", x.cost || "", "", x.note]));
        c.fuel.forEach(x => R.push([x.date, n, "Fill-up", "Fuel", x.miles, x.gal, x.cost || "", "", ""]));
        c.papers.forEach(x => R.push([x.paid, n, "Paper", x.name || paper(x.kind)[2], "", "", x.cost || "", x.expires, ""]));
        c.extras.filter(x => x.status === "installed").forEach(x => R.push([x.date, n, "Extra", x.name, x.miles, "", x.cost || "", "", x.note])); });
      const c = shNewest(R);
      return { cols: [["Date", "date"], ["Car", "text"], ["Type", "text"], ["What", "text"], ["Miles", "num"], ["Gallons", "num"], ["Cost", "money"], ["Good until", "date"], ["Note", "text"]], note: shMore(c), rows: c.a };
    },
  },
  // TRIP HUB. Its own trips only (a trip Day Hub shows here stays Day Hub's). Never confirmation numbers, phone numbers, who is going, who paid, the diary or the day plans.
  trip: {
    summary() {
      const m = today().slice(0, 7), T = myTrips(), next = [], ahead = T.filter(tr => shDay(tr.start) && daysUntil(shDay(tr.end) || tr.start) >= 0), open = [...ahead, ...T.filter(tr => !shDay(tr.start))];   // open: the ones with no day yet too, their final payment is due all the same
      open.forEach(tr => { const n = tr.name || "My trip", left = tripLeft(tr);
        if (shSoon(tr.start) && daysUntil(tr.start) >= 0) next.push([n, "", tr.start, "Trip starts"]);
        if (left && shSoon(tr.finalDue)) next.push([`${n}: final payment`, left, tr.finalDue, daysUntil(tr.finalDue) < 0 ? "Payment, late" : "Payment"]); });
      T.forEach(tr => tripRefunds(tr).forEach(r => { if (!r.got && shSoon(r.expect)) next.push([`${r.what || "Refund"}: ${tr.name || "My trip"}`, r.amt, r.expect, daysUntil(r.expect) < 0 ? "Refund, late" : "Refund"]); }));
      return shSumTab([["Trips coming up", ...shCount(ahead.length)], ["Left to pay on trips", shSum(open, tr => tripWallet(tr).left)],
        [`Logged spending on trips in ${shMonth(m)}`, shSum(T.flatMap(tr => tr.spends || []).filter(x => x && String(x.day || "").slice(0, 7) === m), x => x.amt)]], next);
    },
    trips() {
      const when = tr => !shDay(tr.start) ? "No date yet" : daysUntil(tr.start) > 0 ? "Coming up" : daysUntil(shDay(tr.end) || tr.start) >= 0 ? "On now" : "Done";
      return { cols: [["Trip", "text"], ["Where", "text"], ["From", "date"], ["To", "date"], ["Nights", "num"], ["Cost", "money"], ["Paid", "money"], ["Left to pay", "money"], ["Spent on the trip", "money"], ["Final payment due", "date"], ["Status", "text"]],
        rows: myTrips().slice().sort((a, b) => (shDay(b.start) || "9").localeCompare(shDay(a.start) || "9")).map(tr => { const W = tripWallet(tr);
          return [tr.name || "My trip", tr.port ? placeName(tr.port) : "", tr.start, tr.end, shDay(tr.start) && shDay(tr.end) ? tripNights(tr) : "", W.total || "", W.paid || "", W.total ? W.left : "", tripSpent(tr) || "", tr.finalDue, when(tr)]; }) };
    },
    // The app's own money list (moneyRows), in two columns that add up: what's paid (a refund that came back is minus) and what isn't yet (a refund still owed is minus).
    money() {
      const c = shNewest(myTrips().flatMap(tr => moneyRows(tr).map(r => { const done = r[5] === "paid" || r[5] === "back"; return [r[0], tr.name || "My trip", r[1], r[2] === "fare" ? "Fare" : r[2], r[3], done ? r[4] : "", done ? "" : r[4]]; })));
      return { cols: [["Date", "date"], ["Trip", "text"], ["Type", "text"], ["Kind", "text"], ["What", "text"], ["Paid", "money"], ["Not paid yet", "money"]], note: shMore(c), rows: c.a };
    },
  },
  // COLLECTION HUB. Never photos, where a piece is kept, certificate numbers, notes or who bought it.
  collection: {
    summary() {
      const L = clItems(), T = clTotals(L), y = today().slice(0, 4), sold = clSoldItems().filter(it => String(it.sold.d || "").slice(0, 4) === y);
      return shSumTab([["Pieces you own", ...shCount(L.length)], ["What you paid, with costs", T.invested], ["What they're worth (middle of your values)", T.value, "", T.unvalued ? `${T.unvalued} not valued yet` : ""],
        ["Insured for", shSum(L, it => it.ins)], [`Sold in ${y}`, shSum(sold, it => it.sold.price), "", sold.length ? `${sold.length} sold` : ""]]);
    },
    items() {
      const all = clAllItems(), more = all.length > SH_ROWS, L = (more ? all.slice().sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, SH_ROWS) : all.slice()).sort((a, b) => a.t.localeCompare(b.t));
      const from = { ai: "AI estimate (not sold-price evidence)", sold: "Sale price found", me: "Your estimate" };
      return { cols: [["Item", "text"], ["Category", "text"], ["Year", "text"], ["Maker or brand", "text"], ["Edition or issue", "text"], ["Grade or condition", "text"], ["Paid", "money"], ["Other costs", "money"], ["Bought", "date"], ["Value, low", "money"], ["Value, high", "money"],
          ["Value from", "text"], ["Valued on", "date"], ["Insured for", "money"], ["Sold on", "date"], ["Sold for", "money"], ["Fees and shipping", "money"]], note: shMore({ more }),
        rows: L.map(it => { const v = clLast(it), s = it.sold || null;
          return [it.t, clCat(it.cat)[1], it.year, it.maker, it.ed, it.grade, it.cost || "", shCent(clInvested(it) - (it.cost || 0)) || "", it.bought, v ? v.lo : "", v ? v.hi : "", v ? from[v.src] || from.me : "", v ? v.d : "", it.ins || "", s ? s.d : "", s ? s.price : "", s ? shCent((s.fees || 0) + (s.ship || 0)) : ""]; }) };
    },
  },
  // JOB HUB. Never pay of any kind (a job's posted pay, the lowest they'd take, what they earn now), the resume, letters or notes.
  job: {
    summary() {
      const J = Object.values(jh().jobs), n = st => J.filter(x => x.st === st).length, next = [];
      J.forEach(x => { const who = `${x.t}${x.co ? ", " + x.co : ""}`, iv = String(x.iv || "").slice(0, 10), fu = ["applied", "interview"].includes(x.st) ? shFollow(x) : "";
        if (x.st === "interview" && shSoon(iv) && daysUntil(iv) >= 0) next.push([who, "", iv, "Interview"]);
        if (fu && shSoon(fu)) next.push([who, "", fu, daysUntil(fu) < 0 ? "Follow up, late" : "Follow up"]); });
      return shSumTab(JH_STAGES5.map(([k, , l]) => [l, ...shCount(n(k))]), next);
    },
    jobs() {
      const word = Object.fromEntries(JH_STAGES5.map(([k, , l]) => [k, l]));
      const c = shNewest(Object.values(jh().jobs).map(x => [x.add, x.t, x.co, x.loc, word[x.st], x.appl, String(x.iv || "").slice(0, 10), shFollow(x), x.url]));
      return { cols: [["Saved on", "date"], ["Job", "text"], ["Company", "text"], ["Place", "text"], ["Stage", "text"], ["Applied on", "date"], ["Interview", "date"], ["Follow up", "date"], ["Link", "text"]], note: shMore(c), rows: c.a };
    },
  },
}[MODE];
// Day, Money and Home Hub's Summary: this month's numbers, then what's due in the next 7 days (late ones too). Never pay, balances or calendar plans.
function shSummary() {
  const m = today().slice(0, 7), mon = shMonth(m), rows = [], next = [], soon = shSoon;
  rows.push([`Bills in ${mon}`, shSum(S.bills, b => b.amount)], ["Bills still to pay", shSum(S.bills.filter(b => !shPaid(b)), b => b.amount)]);
  S.bills.forEach(b => { const d = nextDue(b); if (soon(d)) next.push([b.name, b.amount, d, daysUntil(d) < 0 ? "Bill, late" : "Bill"]); });
  if (MODE === "money") {
    const B = budgetRows(m), subs = mh().subs.filter(s => s && !s.off);
    rows.push([`Spent in ${mon}`, monthTotals(m).out]);
    if (B.length) rows.push(["Left in your budget", shSum(B, r => r.left)]);
    if (subs.length) rows.push(["Subscriptions a month", shSum(subs, subMonthly)]);
    subs.forEach(s => { if (soon(s.next) && daysUntil(s.next) >= 0) next.push([s.name, s.amt, s.next, "Subscription"]); });
  } else if (MODE === "day") {
    const open = S.todos.filter(t => t && t.title && !todoDone(t));
    rows.push([`Spent in ${mon}`, shSum(S.money.spends.filter(x => String(x.day || "").slice(0, 7) === m), x => x.amt)], ["To-dos open", ...shCount(open.length)]);
    open.forEach(t => { if (soon(t.due)) next.push([t.title, "", t.due, daysUntil(t.due) < 0 ? "To-do, late" : "To-do"]); });
  } else {
    const ps = typeof htProjects === "function" ? htProjects() : [];
    if (ps.length) rows.push(["Project budgets", shSum(ps, p => p.budget)], ["Spent on projects", shSum(ps, p => p.spent)],
      ["Left on open projects", shSum(ps.filter(p => p.status !== "done"), p => Math.max(0, (p.budget || 0) - (p.spent || 0)))]);
    homeUpcoming(200).forEach(({ sp, t }) => { if (soon(t.due)) next.push([t.title, "", t.due, `${sp.name}${daysUntil(t.due) < 0 ? ", late" : ""}`]); });   // the upkeep jobs with a date
  }
  return shSumTab(rows, next);
}
// This Hub's tabs, filled in. -> [{ key, id, title, cols: [[heading, kind]], rows, note }]
function sheetTabs() {
  const T = SH_OWN || { summary: shSummary, bills: shBills, budget: shBudget, spending: shSpending, projects: shProjects, businesses: shBusinesses };
  return { day: ["summary", "bills", "spending", "projects"], money: ["summary", "bills", "budget", "spending", ...(MODE === "money" && bizOn() ? ["businesses"] : [])], home: ["summary", "bills", "projects"],
    auto: ["summary", "cars", "records"], trip: ["summary", "trips", "money"], collection: ["summary", "items"], job: ["summary", "jobs"] }[MODE]
    .map(k => ({ key: k, id: SH_BASE[MODE] + SH_TOPIC[k], title: shTitle(k), note: "", ...T[k]() }));
}
function shHash(tabs) {                                                    // the rows only, never the time: the same rows are never sent twice
  const s = SH_LAYOUT + JSON.stringify(tabs); let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36) + s.length.toString(36);
}

// ------------------------------------------------------------ the one request that writes it
const SH_FORMAT = { money: { type: "CURRENCY", pattern: "\"$\"#,##0.00" }, date: { type: "DATE", pattern: "mmm d, yyyy" }, month: { type: "DATE", pattern: "mmm yyyy" } };
const SH_PLAIN = { type: "NUMBER", pattern: "#,##0" };
// Words long enough to run past the column wrap inside their own cell, so the next column never cuts them off. A link stays on one line.
const shWraps = ([h, kind], c) => kind === "text" && (c === 0 || ["What", "Note", "Still to do"].includes(h));
function shCell(v, kind) {
  if (v === "" || v == null) return {};                                     // empty: the cell is cleared
  if (kind === "text") return { userEnteredValue: { stringValue: String(v).slice(0, 500) } };
  const n = typeof v === "object" ? shNum(v.n) : kind === "date" || kind === "month" ? (shDay(v) ? shSerial(v) : null) : shNum(v);
  return n == null ? {} : { userEnteredValue: { numberValue: n } };
}
// have = the tabs the file has now. fresh = this run just made the file, so its one blank starter tab can go. skip = our tabs the person deleted.
// looks = the tabs were made by an older version: wrapping and plain counts are set on them once.
function shRequests(tabs, have, fresh, skip, looks) {
  const out = [], byId = new Map(have.map(p => [p.sheetId, p])), names = new Set(have.map(p => String(p.title || "").toLowerCase())), wrote = [];
  const when = new Date().toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
  tabs.forEach(t => {
    const old = byId.get(t.id), n = t.cols.length, need = t.rows.length + 2;
    if (!old && (skip.includes(t.key) || (t.key !== "summary" && !t.rows.length))) return;   // nothing to show yet: no empty tab either
    wrote.push(t.key);
    const g = (old && old.gridProperties) || {}, small = !old || (g.rowCount || 0) < need || (g.columnCount || 0) < n;
    if (!old) {
      let title = t.title; for (let i = 2; names.has(title.toLowerCase()); i++) title = `${t.title} ${i}`;       // they already have a tab called that
      names.add(title.toLowerCase());
      out.push({ addSheet: { properties: { sheetId: t.id, title, tabColorStyle: { rgbColor: SH_COLOR }, gridProperties: { rowCount: Math.max(100, need + 50), columnCount: n, frozenRowCount: 2 } } } },
        { repeatCell: { range: { sheetId: t.id, startRowIndex: 1, endRowIndex: 2, startColumnIndex: 0, endColumnIndex: n }, cell: { userEnteredFormat: { textFormat: { bold: true } } }, fields: "userEnteredFormat.textFormat.bold" } },
        { updateDimensionProperties: { range: { sheetId: t.id, dimension: "COLUMNS", startIndex: 0, endIndex: n }, properties: { pixelSize: 130 }, fields: "pixelSize" } });
      t.cols.forEach(([h, kind], c) => { if (kind === "text" && (c === 0 || h === "What" || h === "Still to do")) out.push({ updateDimensionProperties: { range: { sheetId: t.id, dimension: "COLUMNS", startIndex: c, endIndex: c + 1 }, properties: { pixelSize: 240 }, fields: "pixelSize" } }); });
    } else if (small) out.push({ updateSheetProperties: { properties: { sheetId: t.id, gridProperties: { rowCount: Math.max(g.rowCount || 0, need + 50), columnCount: Math.max(g.columnCount || 0, n) } }, fields: "gridProperties.rowCount,gridProperties.columnCount" } });
    // How dates and money look is set when the tab is made or grows, not on every update, so the person can restyle a column.
    if (small) t.cols.forEach(([, kind], c) => { if (SH_FORMAT[kind]) out.push({ repeatCell: { range: { sheetId: t.id, startRowIndex: 2, startColumnIndex: c, endColumnIndex: c + 1 }, cell: { userEnteredFormat: { numberFormat: SH_FORMAT[kind] } }, fields: "userEnteredFormat.numberFormat" } }); });
    if (!old || looks) {
      t.cols.forEach((x, c) => { if (shWraps(x, c)) out.push({ repeatCell: { range: { sheetId: t.id, startRowIndex: 2, startColumnIndex: c, endColumnIndex: c + 1 }, cell: { userEnteredFormat: { wrapStrategy: "WRAP" } }, fields: "userEnteredFormat.wrapStrategy" } }); });
    }
    // A count's line never moves (the Summary's own lines come first, always in the same order), so this too is set once, after the money look above.
    if (small || looks) t.rows.forEach((r, i) => r.forEach((v, c) => { if (v && typeof v === "object") out.push({ repeatCell: { range: { sheetId: t.id, startRowIndex: i + 2, endRowIndex: i + 3, startColumnIndex: c, endColumnIndex: c + 1 }, cell: { userEnteredFormat: { numberFormat: SH_PLAIN } }, fields: "userEnteredFormat.numberFormat" } }); }));
    const top = `Updated by ${APP_NAME} on ${when}. Change it in the app, not here.${t.note ? " " + t.note : ""}`;
    // The range has no last row, so every leftover row under the list is cleared; it stops at our last column, so a note typed beside it stays.
    out.push({ updateCells: { range: { sheetId: t.id, startRowIndex: 0, startColumnIndex: 0, endColumnIndex: n }, fields: "userEnteredValue",
      rows: [{ values: t.cols.map((_, c) => shCell(c ? "" : top, "text")) }, { values: t.cols.map(([h]) => shCell(h, "text")) }, ...t.rows.map(r => ({ values: t.cols.map(([, kind], c) => shCell(r[c], kind)) }))] } });
  });
  if (fresh && have.length === 1 && !tabs.some(t => t.id === have[0].sheetId)) out.push({ deleteSheet: { sheetId: have[0].sheetId } });
  return { requests: out, wrote };
}

// ------------------------------------------------------------ talking to Google
function shErr(kind) { const e = new Error("sheet: " + kind); e.kind = kind; return e; }
async function shFetch(url, opt = {}) {
  let r; const tok = STOKEN, stop = typeof AbortSignal !== "undefined" && AbortSignal.timeout ? { signal: AbortSignal.timeout(45000) } : {};   // a dead connection never holds up the next try
  try { r = await fetch(url, { ...opt, ...stop, headers: { Authorization: `Bearer ${tok}`, ...(opt.body ? { "Content-Type": "application/json" } : {}) } }); }
  catch (e) { throw shErr("net"); }
  if (r.ok) { try { return await r.json(); } catch (e) { return {}; } }
  let txt = ""; try { txt = JSON.stringify(await r.json()); } catch (e) { /* no body */ }
  const noscope = r.status === 403 && /SCOPE_INSUFFICIENT|insufficientPermissions|insufficient authentication/i.test(txt);
  if (r.status === 401 || noscope) { dropToken("s", tok); if (noscope) sheetSet({ noscope: true }); throw shErr("out"); }   // signed out: waits for one tap
  if (r.status === 404) throw shErr("404");
  if (/storageQuota/i.test(txt)) throw shErr("full");
  if (r.status === 429 || r.status >= 500 || (r.status === 403 && /rateLimit|RESOURCE_EXHAUSTED|quota/i.test(txt))) throw shErr("slow");
  throw shErr("err");
}
// Is there a list of ours in the sheet already? = one of the first 50 lines under the headings of one of our list tabs holds something. Asked only before a hold.
async function shFull(id, tabs, have) {
  for (const t of tabs.slice(1)) { const p = have.find(x => x.sheetId === t.id), g = (p && p.gridProperties) || {}; if (!p || (g.rowCount || 0) < 3) continue;
    const to = String.fromCharCode(64 + Math.max(1, Math.min(26, t.cols.length, g.columnCount || 1))), range = `'${String(p.title).replace(/'/g, "''")}'!A3:${to}${Math.min(52, g.rowCount)}`;
    if (((await shFetch(`${SH_API}/${encodeURIComponent(id)}/values/${encodeURIComponent(range)}?fields=values`)).values || []).length) return true; }
  return false;
}
const SH_FIELDS = "id,trashed,createdTime,appProperties";
async function shMeta(id) { try { return await shFetch(`${SH_DRIVE}/${encodeURIComponent(id)}?fields=${SH_FIELDS}`); } catch (e) { if (e.kind === "404") return null; throw e; } }
async function shFind(trashed) {                                            // the sheets our Hubs made, the oldest first
  const q = `appProperties has { key='${SH_MARK}' and value='1' } and mimeType = '${SH_MIME}' and 'me' in owners and trashed = ${trashed ? "true" : "false"}`;   // their own: never one somebody shared with them
  const j = await shFetch(`${SH_DRIVE}?q=${encodeURIComponent(q)}&spaces=drive&pageSize=100&fields=${encodeURIComponent(`files(${SH_FIELDS})`)}`);
  return (j.files || []).filter(f => f && f.id).sort((a, b) => String(a.createdTime || "").localeCompare(String(b.createdTime || "")));
}
const shShared = () => { try { const id = localStorage.getItem(SH_SHARED) || ""; return /^[\w-]{10,100}$/.test(id) ? id : ""; } catch (e) { return ""; } };   // the sheet another Hub on this phone uses: Google's search can lag a new file
const shShare = id => { try { if (id) localStorage.setItem(SH_SHARED, id); else localStorage.removeItem(SH_SHARED); } catch (e) { /* private mode */ } };
// The sheet to write. -> { file, fresh } or { gone: "trash" | "gone" }. Only a first Connect, or "Make a new one" (mode "new"), ever makes a file.
async function shFile(mode) {
  const st = sheetRead(); let known = null;
  for (const id of new Set([st.id, shShared()].filter(Boolean))) { const f = await shMeta(id); if (f && !f.trashed) { known = f; break; } known = known || f; }   // this Hub's, else the one another Hub here moved to
  const ok = !!known && !known.trashed;
  if (ok && SH_CHECKED) return { file: known };
  const live = (await shFind(false))[0] || null; SH_CHECKED = true;
  const use = ok && live && live.id !== known.id ? (String(live.createdTime || "") < String(known.createdTime || "") ? live : known) : ok ? known : live;   // two of them: the oldest
  if (use) return { file: use };
  if (mode !== "new") {
    if (known) return { gone: "trash" };
    if (st.id) return { gone: "gone" };
    if ((await shFind(true)).length) return { gone: "trash" };
  }
  const file = await shFetch(`${SH_DRIVE}?fields=${SH_FIELDS}`, { method: "POST", body: JSON.stringify({ name: SH_NAME, mimeType: SH_MIME, appProperties: { [SH_MARK]: "1" } }) });
  if (!file.id) throw shErr("err");
  sheetSet({ id: file.id, gone: "", sent: "", made: [], left: [], look: 0, zone: "", blank: true });   // blank: if the first update fails, the next one still knows the starter tab is ours to remove
  return { file, fresh: true };
}
// ---- which phone fills in this Hub's tabs: the file's private mark w_<hub> = "<phone>|<kind of phone>|<1 = the person picked it>
//      |<1 = its backup was on>. Two phones hold the same things only when backup is on at BOTH, so that is what lets one take over without a question.
const shMark = "w_" + APP_ID, shMe = () => deviceId().slice(0, 12), shBack = () => !!S.sync.on && syncOk("sync");
const shKind = () => isIOS() ? "iPhone or iPad" : /Android/i.test(navigator.userAgent) ? "Android phone" : "computer";
function shOwner(file) { const v = String(((file && file.appProperties) || {})[shMark] || "").split("|"); return v[0] ? { id: v[0], kind: v[1] || "phone", picked: v[2] === "1", back: v[3] === "1" } : null; }
const shSign = picked => `${shMe()}|${shKind()}|${picked ? 1 : 0}|${shBack() ? 1 : 0}`;
const shClaim = (id, mark) => shFetch(`${SH_DRIVE}/${encodeURIComponent(id)}?fields=id`, { method: "PATCH", body: JSON.stringify({ appProperties: { [shMark]: mark } }) });
// The same Hub open in a second window (PC): each window holds its own copy of the data, and the older one must not put its old rows in the sheet.
const shStale = () => { try { return String((JSON.parse(localStorage.getItem(STORE) || "{}") || {}).updatedAt || "") > String(S.updatedAt || ""); } catch (e) { return false; } };
const shTyping = () => { const el = document.activeElement; return !!el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName); };

// v2.22 A file an app makes starts out on Google's own clock (GMT). It gets the phone's, once: a zone anybody picked is never changed. By itself and
// allowed to fail: the clock is never a reason for the lists not to go in.
async function shZone(id, has) {
  if (!/^(Etc\/)?(GMT|UTC|UCT|Zulu|Greenwich|Universal)$/i.test(has || "") || /^(Etc\/)?(GMT|UTC)$/i.test(GTZ) || sheetRead().zone === GTZ) return;
  try { await shFetch(`${SH_API}/${encodeURIComponent(id)}:batchUpdate?fields=spreadsheetId`, { method: "POST", body: JSON.stringify({ requests: [{ updateSpreadsheetProperties: { properties: { timeZone: GTZ }, fields: "timeZone" } }] }) }); }
  catch (e) { if (e && e.kind !== "err") return; }                          // Google wouldn't take this zone: not asked again
  sheetSet({ zone: GTZ });
}

// ------------------------------------------------------------ one update
// how: "" = by itself · "connect" · "tap" = Update now · "check" = Check again · "new" = Make a new one · "here" = this phone fills it in. -> a word for what happened (shSay)
async function sheetPush(how = "") {
  if (!sheetOn()) return "off";
  if (SH_BUSY) { SH_AGAIN = true; return "busy"; }
  if (!syncOk("sync")) return "paused";                                     // Pro ended: pauses with backup, nothing is lost
  if (shStale()) return "old";
  let st = sheetRead();
  if (!how && SH_CHECKED && (st.ask || st.follow || st.gone)) return st.ask ? "ask" : st.follow ? "follow" : "gone";
  let tabs; try { tabs = sheetTabs(); } catch (e) {                         // v2.12 a saved record that can't be read: the sheet stays as it was, and the box says so
    console.warn("Google Sheet", e); sheetSet({ dirty: true, err: "data" }); drawSheetBox(); return "data"; }
  const hash = shHash(tabs);
  // hold: this phone started over while its tabs in the sheet still hold an older list. 1 = nothing here for the sheet yet, 2 = there is now. Only Update now
  // (or "This one", with something to show) lifts it, so what someone adds after a fresh start never takes the place of the old list by itself.
  const bare = () => tabs.slice(1).every(t => !t.rows.length) && (!st.sent || !backupHasData(S)), holdAt = () => bare() ? 1 : 2;
  if (!how && SH_CHECKED && st.id && st.hold) { const h = holdAt();
    if (h !== st.hold || st.dirty || st.err) { sheetSet({ hold: h, dirty: false, err: "" }); drawSheetBox(); if (h !== st.hold && !shTyping()) try { render(); } catch (e) { /* the next draw shows it */ } } return "empty"; }
  if (!how && SH_CHECKED && st.id && hash === st.sent) { if (st.dirty || st.err === "data") { sheetSet({ dirty: false, err: "" }); drawSheetBox(); } return "same"; }
  if (navigator.onLine === false) return "net";
  if (!sReady()) return "out";
  if (Date.now() < SH_NEXT && (!how || SH_SLOW)) { sheetSoon(); return "slow"; }
  if (!how && SYNC_BUSY) { sheetSoon(2000); return "wait"; }                // a newer backup may be coming in: that first
  SH_BUSY = true; SH_HELD = false; const asked = sheetAsks();
  try {
    const f = await shFile(how);
    if (!sheetOn()) return "off";                                           // turned off, or erased, while Google answered
    if (f.gone) { sheetSet({ gone: f.gone }); return "gone"; }
    const id = f.file.id;
    if (st.id !== id || st.gone) sheetSet({ id, gone: "", ...(st.id === id ? {} : { sent: "", made: [], left: [], look: 0, zone: "" }) });
    shShare(id); st = sheetRead();
    const own = shOwner(f.file), mine = !own || own.id === shMe(), sign = shSign(how === "here" || (mine && !!own && own.picked));
    const signed = !!own && ((f.file.appProperties || {})[shMark]) === sign;
    if (st.sent && (!own || own.id !== shMe())) { sheetSet({ sent: "" }); st = sheetRead(); }   // another phone filled the tabs since: what this one sent last is no longer what's in there
    if (!mine && how !== "here") {
      if (own.picked || st.follow) {                                        // already answered, here or on the other phone: no fight, no second question
        const first = !st.follow; sheetSet({ follow: true, ask: false, who: own.kind, dirty: false });
        if (first && !how) toast(`Your other ${own.kind === "computer" ? "device" : "phone"} fills in the Google Sheet now`);
        return "follow";
      }
      if (!(shBack() && own.back)) { sheetSet({ ask: true, who: own.kind }); return "ask"; }
      if (!dReady()) return "wait";                                         // backup keeps both phones the same, once it's signed in
      // v2.18 (Scott 12/13, his car payment): Backup's question (which of two copies to keep) only stops a phone that would TAKE OVER the tabs. The phone that
      // already fills them keeps going with what it holds, as Calendar does; it used to wait here without a word until the question was answered.
      if (CLOUD_PENDING && S.sync.on) { SH_HELD = true; return "cloud"; }
    }
    if (mine && st.follow) { sheetSet({ follow: false }); st = sheetRead(); }   // the other phone let go of it
    if (!how && mine && hash === st.sent) { if (!signed) await shClaim(id, sign); sheetSet({ dirty: false, ask: false, err: "" }); return "same"; }   // not signed: backup was turned on or off here since
    const book = await shFetch(`${SH_API}/${encodeURIComponent(id)}?fields=${encodeURIComponent("properties.timeZone,sheets.properties(sheetId,title,gridProperties(rowCount,columnCount))")}`);
    const have = (book.sheets || []).map(x => ({ sheetId: 0, ...x.properties })), ids = new Set(have.map(p => p.sheetId));
    // A phone with nothing in this Hub (a fresh start, storage cleared) never blanks a sheet that has something in it. Update now does, once the box has said so.
    // v2.12: nor one that was just set up or erased and has no rows to show yet (a to-do or a setting isn't a row in most Hubs).
    if ((st.hold ? how !== "tap" && (how !== "here" || bare()) : bare()) && await shFull(id, tabs, have)) {
      if (how === "here") await shClaim(id, sign);                          // the answer counts all the same: this phone fills it in from here on
      sheetSet({ hold: holdAt(), sent: "", dirty: false, ask: false, follow: false, err: "" }); return "empty"; }
    const left = how ? [] : [...new Set([...(st.left || []), ...(st.made || [])])].filter(k => tabs.some(t => t.key === k && !ids.has(t.id)));   // ours, and deleted by the person
    let fresh = !!f.fresh;                                                  // made in an earlier try that failed before it was filled in: the starter tab still goes, but only if nobody typed in it
    if (!fresh && st.blank && have.length === 1) fresh = !((await shFetch(`${SH_API}/${encodeURIComponent(id)}/values/A1:Z500?fields=values`)).values || []).length;
    const W = shRequests(tabs, have, fresh, left, st.look !== SH_LAYOUT);
    if (!signed) await shClaim(id, sign);
    if (!sheetOn()) return "off";
    if (W.requests.length) await shFetch(`${SH_API}/${encodeURIComponent(id)}:batchUpdate?fields=spreadsheetId`, { method: "POST", body: JSON.stringify({ requests: W.requests }) });
    await shZone(id, (book.properties || {}).timeZone);
    SH_FAILS = 0; SH_LAST = Date.now(); SH_NEXT = 0; SH_SLOW = false;
    sheetSet({ look: SH_LAYOUT, sent: hash, last: new Date().toISOString(), dirty: shHash(sheetTabs()) !== hash, made: W.wrote, left, blank: false, hold: false, ask: false, follow: false, err: "" });
    return "ok";
  } catch (e) {
    const kind = e && e.kind || "err";
    if (!e || !e.kind) console.warn("Google Sheet", e);
    if (kind === "out") return "out";
    const none = !st.hold && bare();                                        // nothing here yet, and no answer on what the sheet holds: the next try looks before it writes
    if (kind === "404" || none) SH_CHECKED = false;                         // 404: it went away between two calls: look again
    SH_FAILS++; SH_SLOW = kind === "slow"; SH_NEXT = Date.now() + Math.min(30000 * 2 ** (SH_FAILS - 1), 600000) + Math.round(Math.random() * 1000);   // 30 s, 1 min, 2 min ... 10 min
    sheetSet({ dirty: true, err: kind, ...(none ? { hold: 1 } : {}) }); sheetSoon();
    return kind === "404" ? "err" : kind;
  } finally {
    SH_BUSY = false; drawSheetBox();
    if (SH_AGAIN) { SH_AGAIN = false; sheetSoon(); }
    if ((sheetAsks() !== asked || !sReady()) && !shTyping()) try { render(); } catch (e) { /* the next draw shows it */ }   // the home chip
  }
}
// One update per burst of changes; never sooner than the gap or Google's "slow down" allows.
function sheetSoon(ms) {
  clearTimeout(SH_TIMER); if (!sheetOn()) return;
  const now = Date.now();
  SH_TIMER = setTimeout(() => { sheetPush(); }, Math.max(ms == null ? SH_DELAY : ms, SH_NEXT - now, SH_LAST ? SH_LAST + SH_GAP - now : 0));
}
function sheetOpened() { SH_CHECKED = false; sheetSoon(1500); }              // app.js, on every open: a new day or month changes "due" and "paid" on its own

// ------------------------------------------------------------ the taps
function sheetSignIn() {
  return loadGis().then(() => new Promise(res => {
    google.accounts.oauth2.initTokenClient({
      client_id: GCAL_CLIENT_ID, scope: SHEET_SCOPE, prompt: "", include_granted_scopes: true,
      callback: r => {
        if (r.error) { toast("Google sign-in was cancelled"); res(false); return; }
        if (!google.accounts.oauth2.hasGrantedAllScopes(r, SHEET_SCOPE)) { toast(`${APP_NAME} needs the Google Drive box ticked. Tap again and tick it`); res(false); return; }
        loadTokens(); STOKEN = r.access_token; STOKEN_EXP = Date.now() + ((r.expires_in || 3600) - 60) * 1000; saveTokens(); setAutoState({ at: 0, off: false }); sheetSet({ noscope: false }); res(true);
      },
      error_callback: () => { toast("Sign-in window closed"); res(false); },
    }).requestAccessToken();
  })).catch(() => { toast("Couldn't reach Google — check your connection"); return false; });
}
function shSay(r, first) {                                                  // only after a tap: an update by itself never talks
  const st = sheetRead(), m = { ok: first ? `Your sheet is ready in your Google Drive: ${SH_NAME} ✓` : "Your Google Sheet is updated ✓", busy: "Updating your sheet…", out: "Sign in to Google to update your sheet",
    net: "No connection. Your sheet updates when you're back online", slow: "Google asked us to wait a moment. Your sheet updates by itself",
    cloud: "First choose which backup to use, in ⚙ Backup", wait: "Your sheet updates once backup is signed in. Tap 🔄 Tap to sync", full: "Your Google Drive is full, so the sheet couldn't be updated",
    empty: st.hold === 2 ? `Your sheet still holds an older list. Look in ⚙ → Google Sheet` : `${APP_NAME} has nothing for the sheet on this phone yet, so your sheet was left as it was`, ask: "Which phone should fill in the sheet? Choose below", follow: `Your other ${st.who === "computer" ? "device" : "phone"} fills in the sheet`,
    gone: "Your sheet isn't in your Drive any more. Choose below",
    old: `${APP_NAME} is open in another window with newer changes. Use that one, or close this one and open it again`, paused: "Your Google Sheet is paused on this phone", data: `Something saved in ${APP_NAME} couldn't be read, so your sheet was left as it was`, err: "Google didn't take the update. It tries again by itself" }[r];
  if (m) toast(m);
}
async function shTap(how, first) {
  if (how === "connect" ? !can("sync") : !syncOk("sync")) { toast(STORE_MODE ? storeLock("Google Sheet") : `Google Sheet is part of ${proName()}`); return; }
  if (navigator.onLine === false) { toast("No connection. Try again when you're back online"); return; }
  if (!sReady() && !(await sheetSignIn())) return;
  if (how === "connect" && !sheetOn()) sheetSet({ on: true }, true);
  if (!sheetOn()) return;
  SH_CHECKED = false;
  drawSheetBox("Updating…");
  for (let i = 0; SH_BUSY && i < 100; i++) await new Promise(r => setTimeout(r, 200));       // one is on its way already: after it, so a choice is never lost
  const r = await sheetPush(how); drawSheetBox(); render(); shSay(r, first);
}
function sheetAct(a) {
  if (!sheetHas()) return;
  if (a === "on") shTap("connect", true);
  else if (a === "now") { const s = sheetRead(); shTap(s.hold && s.id ? "tap" : "check"); }   // a hold is lifted only by a tap made while the box said what goes
  else if (a === "check") shTap("check");
  else if (a === "new") shTap("new", true);
  else if (a === "here") shTap("here");
  else if (a === "there") { sheetSet({ ask: false, follow: true, dirty: false }); drawSheetBox(); render(); toast("OK. The other one keeps filling in the sheet"); }
  else if (a === "off") sheetOff();
}
// Turn off: this phone forgets the sheet. The sheet stays in their Drive. It doesn't tell Google to drop the sign-in: that would also cut off Calendar
// and backup in every Hub, on every phone, and a later Connect might not find the same sheet again.
function sheetOff() {
  const st = sheetRead();
  if (st.id && st.last && !st.follow && !st.ask && sReady() && navigator.onLine !== false)      // let another phone take over without a question
    shFetch(`${SH_DRIVE}/${encodeURIComponent(st.id)}?fields=id`, { method: "PATCH", body: JSON.stringify({ appProperties: { [shMark]: null } }) }).catch(() => {});
  sheetForget(); render();
  toast("Google Sheet turned off. The sheet stays in your Drive until you delete it");
}
function sheetForget() {                                                     // Turn off, and Erase everything (app.js forgetPhone)
  clearTimeout(SH_TIMER); SH_AGAIN = false; SH_LAST = 0; SH_CHECKED = false;
  try { localStorage.removeItem(SHEET_KEY); } catch (e) { /* private mode */ }
  if (!SHEET_HUBS.some(h => sheetOnIn(h))) { STOKEN = null; STOKEN_EXP = 0; saveTokens(); shShare(""); }   // another Hub here may still use both
  drawSheetBox();
}

// ------------------------------------------------------------ the box in Settings, next to Backup
const SH_WHAT = { day: "bills, spending, lists and to-dos", money: "bills, subscriptions, budget, spending and businesses", home: "bills and home projects",
  auto: "cars and their service, fuel and paper records", trip: "trips and what they cost", collection: "collection and what it's worth", job: "saved jobs, the stage each one is at and its dates" }[MODE];
function drawSheetBox(busy) {
  const g = document.getElementById("sheetBox"); if (!g) return;
  if (!sheetHas()) { g.innerHTML = ""; return; }
  const st = sheetRead(), on = sheetOn(), when = iso => new Date(iso).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  const btn = (a, l, ghost) => `<button class="btn sm${ghost ? " ghost" : ""}" data-gsheet="${a}">${l}</button>`, off = btn("off", "Turn off", true), kind = st.who === "computer" ? "device" : "phone";
  const open = /^[\w-]{10,100}$/.test(st.id || "") ? `<a class="btn sm" href="https://docs.google.com/spreadsheets/d/${st.id}/edit" target="_blank" rel="noopener">Open my sheet</a>` : "";
  const leg = t => `<div class="leg"><span>${t}</span></div>`, acts = (...b) => `<div class="foot-actions">${b.filter(Boolean).join("")}</div>`;
  const last = st.last ? `last updated ${when(st.last)}` : "not filled in yet", names = shTitle;
  g.innerHTML = `<h3>Google Sheet</h3>` + (busy ? leg(`📊 ${esc(busy)}`)
    : !on ? `<p class="fine" style="margin-top:0">See your ${SH_WHAT} in a spreadsheet in <b>your own</b> Google Drive, kept up to date while ${APP_NAME} is open.</p>
       <ol class="steps"><li>Tap <b>Connect Google Sheet</b>.</li><li>Pick your Google account, then <b>Continue</b> or <b>Allow</b>.</li><li>Open the sheet called <b>${SH_NAME}</b>.</li></ol>
       ${btn("on", "📊 Connect Google Sheet")}
       <p class="fine" style="margin-top:8px">It goes one way, from the app to the sheet, so change things in the app. Your Hubs share the one sheet, and each fills in its own tabs. Add tabs of your own for notes, totals and charts: the app never touches those. It can open the sheet it made and none of your other files. Connected before? What's on this phone takes the place of the old list in ${APP_NAME}'s tabs.</p>`
    : !syncOk("sync") ? leg(`⏸ Paused — ${STORE_MODE ? "not turned on for this phone" : `part of ${esc(lapsedName(lapsedRec()))}`}. Your sheet stays in your Drive${st.last ? ` · ${last}` : ""}`) + acts(open, off)
    : st.gone ? leg(st.gone === "trash" ? "🗑️ Your sheet is in your Google Drive trash, so it isn't being filled in." : "📊 Your sheet isn't in this Google Drive any more, so it isn't being filled in.")
       + `<p class="fine">${st.gone === "trash" ? "Want it back? Restore it in Google Drive, then tap Check again." : "It was deleted, this app was removed from your Google account, or you're signed in to a different account."}</p>` + acts(btn("new", "Make a new one"), btn("check", "Check again", true), off)
    : st.ask ? leg(`📱 Another ${esc(st.who || "phone")} filled in ${APP_NAME}'s tabs last, and backup is off, so the two can hold different things. <b>Which one should fill in the sheet?</b>`)
       + acts(btn("here", "This one"), btn("there", "The other one", true)) + `<p class="fine">This one means the tabs get what's on this ${isIOS() || /Android/i.test(navigator.userAgent) ? "phone" : "device"} now. You can change it here any time.</p>`
    : st.follow ? leg(`📱 Your other ${kind} fills in ${APP_NAME}'s tabs. What you change here stays here.`) + acts(open, btn("here", "Use this one", true), off)
       + `<p class="fine">Use this one means the tabs get what's on this ${isIOS() || /Android/i.test(navigator.userAgent) ? "phone" : "device"} instead.</p>`
    : leg(`📊 On — ${last}${st.dirty ? " · <b style='color:var(--orange)'>new changes</b>" : ""}`) + acts(open, btn("now", "Update now", !!open), off)
       + (st.hold && st.id ? `<p class="fine">${st.hold === 2 ? `<b>${APP_NAME}'s tabs still hold an older list.</b> Update now puts what's on this phone there instead.` : `${APP_NAME} has nothing for the sheet on this phone yet, so the sheet was left as it was. Update now would clear ${APP_NAME}'s tabs.`} To keep the old list, make a copy of the sheet first.</p>` : "")
       + (!sReady() && !(st.hold && st.id) ? `<p class="fine">Signed out of Google. Tap Update now to sign back in.</p>` : "")
       + (st.err === "data" ? `<p class="fine">Something saved in ${APP_NAME} couldn't be read, so your sheet was left as it was.</p>` : "")
       + (st.err && st.err !== "data" && st.dirty && SH_FAILS > 1 ? `<p class="fine">${st.err === "full" ? "Your Google Drive is full, so Google can't save the sheet." : "Google isn't taking updates right now."} It tries again by itself.</p>` : "")
       + (SH_HELD && CLOUD_PENDING ? `<p class="fine">${APP_NAME} found two different copies of your info. Choose one first, then your sheet updates by itself.</p>` + acts(`<button class="btn sm" data-cloudask="1">Choose now</button>`) : "")
       + ((st.left || []).length ? `<p class="fine">You deleted ${st.left.map(k => `<b>${esc(names(k))}</b>`).join(", ")}, so ${st.left.length === 1 ? "it stays" : "they stay"} out. Update now brings ${st.left.length === 1 ? "it" : "them"} back.</p>` : "")
       + `<p class="fine">Change things in the app, not in the sheet. Turning this off leaves the sheet in your Drive.</p>`);
}

window.__sheets = true;
window.addEventListener("online", () => sheetSoon(3000));                    // waiting for a connection: now there is one
drawSheetBox(); try { if (document.getElementById("setJump") && typeof drawSetJump === "function") drawSetJump(); } catch (e) { /* Settings isn't open */ }
if (sheetOn()) sheetSoon(1500);
