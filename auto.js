/* SAVE AS: auto.js · LOCATION: C:/MarvelApps/dayhub/auto.js
 * AUTO HUB (app #5 of the Hub family, Scott 2026-10-14: logo + "Auto Hub — Complete app concept", saved verbatim in
 * C:/MarvelDesktop/docs/AUTO_HUB_PLAN_FROM_OUTSIDE_CHAT_2026-10-14.md). Runs at /autohub/ with window.DH_MODE = "auto".
 * Release 1 (plan sections 1, 2, Fuel Hub, Safety Hub):
 *   - My Garage: each car its own page; VIN fills year / make / model / trim / engine from NHTSA vPIC (free, no key)
 *   - Smart Maintenance: due by miles OR months, whichever comes first, from the last time it was logged
 *   - Fuel: fill-ups -> MPG, cost per mile, fuel spend
 *   - Recalls: NHTSA recalls by year / make / model (free, no key); the owner ticks off ones already fixed
 * Release 2 (same night, Scott "work on this app for 1 hour or till completed"): Papers (insurance / registration /
 * warranty / inspection with expiry reminders), Extras Garage (installed + wishlist, plan's Extras Hub), cost to own,
 * a rough value estimate from what the owner paid, a shareable build sheet (VIN left out unless ticked), and a VIN
 * barcode scan where the phone's browser can read barcodes (BarcodeDetector; Android Chrome).
 * Release 3 (v1.40, Scott 10/15 "finish auto hub"): Photos (gallery, cover, before/after, receipts - kept on this phone in
 * IndexedDB, not in the backup), Smart Scan (a photo of an odometer / receipt / gas pump / VIN / insurance card is read by
 * the AI relay's "scan" job, then a REVIEW screen - never saved from the AI alone), AI Mechanic (relay "mech": causes,
 * urgency, rough cost, never a diagnosis) with Find a shop (a maps search near the owner's city), Road Trip Center
 * (gas cost + a before-you-go checklist that checks the car's own log + Log the trip), Share & sell (a picture card,
 * listing text with an asking price - the owner posts it; no posting into Marketplace / Craigslist, they have no API).
 * Pro (Scott 10/14: $2.99/month) is the AUTO_PASS switch (features.js, OFF): while off everything is free. When on,
 * free = 1 car (Scott 11/18 "only allow 1 for free"; 2 from 11/09, 1 from 10/14). Everything lives in S.garage on this phone. Intervals are typical ones, labelled as such - never a
 * promise about a particular car.
 * 11/28 (Scott: "just work your way through them"), all ON: a Seller Packet (the build sheet's page plus the full service history with
 * shop and cost, the papers' kinds and dates, upgrades, fixed recalls and a few photos; VIN only when ticked), Tire sets per car (tread
 * in 32nds, miles on each set, rotations = the Tire rotation service, a replace-by warning at 4/32 or 6 years), and a 12-month
 * maintenance cost forecast from the car's own intervals, driving and past costs. Both looks: the new look's three screens are hooked
 * into autotiles.js from the bottom of this file (it loads after this one).
 */
"use strict";
const VPIC = "https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/";
const RECALLS = "https://api.nhtsa.gov/recalls/recallsByVehicle";
// key, icon, name, every N miles (0 = by time only), every N months (0 = by miles only)
const AUTO_SERVICES = [
  ["oil", "🛢️", "Oil change", 5000, 6], ["rotate", "🔄", "Tire rotation", 6000, 6], ["brakes", "🛑", "Brake check", 12000, 12],
  ["air", "🌬️", "Engine air filter", 15000, 12], ["cabin", "🍃", "Cabin air filter", 15000, 12], ["battery", "🔋", "Battery test", 0, 12],
  ["wipers", "🧽", "Wiper blades", 0, 12], ["inspect", "📋", "Inspection", 0, 12], ["coolant", "❄️", "Coolant", 50000, 60],
  ["trans", "⚙️", "Transmission fluid", 60000, 60], ["plugs", "⚡", "Spark plugs", 100000, 0], ["tires", "🛞", "New tires", 50000, 72],
  ["other", "🔧", "Other repair", 0, 0]];
// 11/28 (Scott: "just work your way through them") - Tires added after Service (its rotations are a service)
const AUTO_TABS = [["overview", "🚗", "Overview"], ["service", "🧰", "Service"], ["tiresets", "🛞", "Tires"], ["fuel", "⛽", "Fuel"], ["papers", "📄", "Papers"], ["extras", "🔧", "Extras"], ["photos", "📷", "Photos"], ["mech", "🩺", "Mechanic"], ["recalls", "⚠️", "Recalls"], ["journal", "📖", "Journal"]];
// key, icon, name, months a renewal usually runs (the Renewed button adds this)
const AUTO_PAPERS = [["insurance", "🛡️", "Insurance", 6], ["registration", "🪪", "Registration", 12], ["inspection", "📋", "Inspection sticker", 12],
  ["warranty", "🧾", "Warranty", 12], ["loan", "🏦", "Loan / lease", 1], ["roadside", "🚨", "Roadside plan", 12], ["other", "📁", "Other", 12]];
// 12/11 Build My Ride (Scott's board): his 7 upgrade groups. performance / interior / exterior / other are the old keys, so every Extra saved before still reads.
const AUTO_EXTRA_CATS = [["wheels", "🛞", "Wheels & Tires"], ["suspension", "🔧", "Suspension & Handling"], ["exhaust", "💨", "Exhaust & Sound"], ["lighting", "💡", "Lighting & Electrical"],
  ["interior", "💺", "Interior & Comfort"], ["performance", "🏁", "Performance & Power"], ["exterior", "✨", "Exterior & Style"], ["other", "🔩", "Other"]];
const paper = k => AUTO_PAPERS.find(x => x[0] === k) || AUTO_PAPERS[AUTO_PAPERS.length - 1];
const xcat = k => AUTO_EXTRA_CATS.find(x => x[0] === k) || AUTO_EXTRA_CATS[AUTO_EXTRA_CATS.length - 1];
// A date with its year when it is not this year ("Jan 1, 2025").
const aDate = d => d ? prettyDate(d) + (String(d).slice(0, 4) !== today().slice(0, 4) ? ", " + esc(String(d).slice(0, 4)) : "") : "";
const aIsDay = d => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d);   // 11/28 a real day, before anything draws it
const aMoney = n => money(n || 0).replace(/\.00$/, "");                       // 11/28 "$76", "$12.50"
let AUTO_OPEN = null, AUTO_TAB = "overview", AUTO_BUSY = false, AUTO_MSG = "", AUTO_TRIP = null;
let AUTO_TRIPOPEN = false, AUTO_VIEW = null, AUTO_SCAN = null, AUTO_ASKING = false, AUTO_MECHPIC = "";   // v1.40
let AUTO_TIREFORM = null, AUTO_COSTFOR = null, AUTO_FCOPEN = false;   // 11/28 the classic look's open tire form, "add a cost" row, forecast box

const svc = k => AUTO_SERVICES.find(s => s[0] === k) || AUTO_SERVICES[AUTO_SERVICES.length - 1];
function garage() {
  if (!S.garage || typeof S.garage !== "object") S.garage = { cars: [] };
  if (!Array.isArray(S.garage.cars)) S.garage.cars = [];
  S.garage.cars.forEach(c => { ["services", "fuel", "odo", "papers", "extras", "notes", "photos", "mech", "tires"].forEach(k => { c[k] = Array.isArray(c[k]) ? c[k] : []; });   // 11/28 + tires
    c.recallDone = c.recallDone && typeof c.recallDone === "object" ? c.recallDone : {};
    c.tripCheck = c.tripCheck && typeof c.tripCheck === "object" ? c.tripCheck : {}; });
  return S.garage;
}
const autoSet = () => !!(S.garage && S.garage.cars && S.garage.cars.length);
const carById = id => garage().cars.find(c => c.id === id);
const carName = c => c.nick || [c.year, c.make, c.model].filter(Boolean).join(" ") || "My car";
const titleCase = s => String(s || "").toLowerCase().replace(/\b[a-z]/g, m => m.toUpperCase());
const autoPro = () => typeof isPro === "function" && isPro();
const AUTO_FREE_CARS = 1;   // Scott 11/18: "auto should only allow 1 for free pay for more" (was 2 from 11/09, 1 before). Pro keeps every car.
// Only ADDING is held: a free phone that already has more cars keeps every one of them, with everything in it.
const AUTO_FREE_WORDS = AUTO_FREE_CARS === 1 ? "1 car" : `${AUTO_FREE_CARS} cars`;
const autoCanAdd = () => !switchOn("AUTO_PASS") || autoPro() || garage().cars.length < AUTO_FREE_CARS;
const miles = n => Math.round(Number(n) || 0).toLocaleString("en-US");
const carPic = c => /^data:image\/[a-z]+;base64,[A-Za-z0-9+/=]+$/.test(c.thumb || "") ? String(c.thumb) : "";   // 11/04: like a goal's picture, only a real picture goes in the page
const toMiles = v => { const t = String(v == null ? "" : v).replace(/[^\d.]/g, ""); if (!t) return null; const n = Number(t); return n >= 0 && n < 2000000 ? Math.round(n) : null; };   // blank = not set, never 0

// ------------------------------------------------------------ the math (pure, the tests call these)
// Miles a day this car is driven, from its own odometer readings; 33/day (about 12,000 a year) until 2+ weeks of data.
// 11/28 (Scott: "just work your way through them") - until then, the owner's own "miles a month" when they gave one (the forecast asks once).
function milesLogRate(c) {
  const o = c.odo.slice().sort((a, b) => a.date.localeCompare(b.date));
  if (o.length < 2) return null;
  const days = (parseDay(o[o.length - 1].date) - parseDay(o[0].date)) / 86400000, d = o[o.length - 1].miles - o[0].miles;
  return days >= 14 && d > 0 ? d / days : null;
}
const monthMiles = c => { const n = Number(c.milesMonth); return n > 0 && n <= 20000 ? n : 0; };   // 11/28 what the owner typed, if anything
function milesPerDay(c) { const r = milesLogRate(c); return r != null ? r : monthMiles(c) ? monthMiles(c) / 30.44 : 33; }
const milesFrom = c => milesLogRate(c) != null ? "log" : monthMiles(c) ? "you" : "typical";   // 11/28 where milesPerDay's number came from
// Next due for one service on one car: from the last logged one, at +miles or +months, whichever comes first.
const intervalOf = (c, key) => (c.every && Array.isArray(c.every[key]) ? c.every[key] : svc(key).slice(3, 5));   // v1.38 the owner's own, else typical
function serviceDue(c, key, onDay) {
  const [everyMi, everyMo] = intervalOf(c, key);
  const last = c.services.filter(s => s.kind === key).sort((a, b) => (b.date + String(b.miles).padStart(8, "0")).localeCompare(a.date + String(a.miles).padStart(8, "0")))[0];
  if (!last || (!everyMi && !everyMo)) return { key, last: last || null, logged: !!last };
  const dueMiles = everyMi && last.miles != null ? last.miles + everyMi : null;
  const dueDate = everyMo ? addMonthsDay(last.date, everyMo) : null;
  const leftMi = dueMiles != null ? dueMiles - (c.miles || 0) : null;
  const daysByMi = leftMi != null ? Math.round(leftMi / milesPerDay(c)) : null;
  const daysByDate = dueDate ? Math.round((parseDay(dueDate) - parseDay(onDay)) / 86400000) : null;
  const days = [daysByMi, daysByDate].filter(x => x != null).reduce((a, b) => Math.min(a, b), Infinity);
  return { key, last, logged: true, dueMiles, dueDate, leftMi, days, late: days < 0 || (leftMi != null && leftMi <= 0), soon: days <= 30 || (leftMi != null && leftMi <= 500) };
}
function carDue(c, onDay) {
  return AUTO_SERVICES.filter(s => intervalOf(c, s[0])[0] || intervalOf(c, s[0])[1]).map(s => serviceDue(c, s[0], onDay)).filter(d => d.logged && isFinite(d.days)).sort((a, b) => a.days - b.days);
}
// Fuel: every fill-up is treated as a full tank. MPG = miles since the last fill / gallons put in now.
function fuelStats(c) {
  const f = c.fuel.slice().sort((a, b) => a.miles - b.miles), rows = [];
  let dist = 0, gal = 0, cost = 0;
  for (let i = 1; i < f.length; i++) { const d = f[i].miles - f[i - 1].miles; if (d > 0 && f[i].gal > 0) { rows.push({ ...f[i], mpg: d / f[i].gal }); dist += d; gal += f[i].gal; cost += f[i].cost || 0; } }
  const month = c.fuel.filter(x => x.date >= addDays(today(), -30)).reduce((n, x) => n + (x.cost || 0), 0);
  return { rows, mpg: gal ? dist / gal : null, perMile: dist ? cost / dist : null, month, fills: c.fuel.length };
}
// Cost to own over the last 12 months: service + fuel + papers (insurance, registration...) that were paid in that window.
function ownCost(c, onDay) {
  const from = addDays(onDay, -365), inYr = d => d && d > from && d <= onDay;
  const service = c.services.filter(s => inYr(s.date)).reduce((n, s) => n + (s.cost || 0), 0);
  const fuel = c.fuel.filter(x => inYr(x.date)).reduce((n, x) => n + (x.cost || 0), 0);
  const papers = c.papers.filter(x => inYr(x.paid)).reduce((n, x) => n + (x.cost || 0), 0);
  const o = c.odo.filter(x => x.date > from).sort((a, b) => a.date.localeCompare(b.date)), driven = o.length > 1 ? o[o.length - 1].miles - o[0].miles : 0;
  const total = service + fuel + papers;
  return { service, fuel, papers, total, month: total / 12, perMile: driven > 0 ? total / driven : null, driven };
}
// Rough value: what the owner paid, less typical depreciation (15% a year for the first 5 years of the car's life,
// 10% after), moved 3% for every 12,000 miles above or below an average 12,000 a year (capped +/-15%). Range +/-12%.
// It is labelled an estimate from the owner's own price - never a market quote.
function carValue(c, onDay) {
  if (!(c.paid > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(c.boughtOn || "")) return null;
  const yr = Number(c.year) || Number(c.boughtOn.slice(0, 4)), ageAt = d => Math.max(0, (parseDay(d) - new Date(yr - 1, 9, 1)) / (365.25 * 86400000));
  const keep = a => a <= 5 ? Math.pow(0.85, a) : Math.pow(0.85, 5) * Math.pow(0.90, a - 5);
  const a0 = ageAt(c.boughtOn), a1 = ageAt(onDay), base = c.paid * keep(a1) / keep(a0);
  const expected = 12000 * a1, off = c.miles != null && a1 > 0.25 ? (c.miles - expected) / 12000 : 0;
  const adj = Math.min(1.15, Math.max(0.85, 1 - 0.03 * off)), est = Math.round(base * adj / 100) * 100;
  return { est, low: Math.round(est * 0.88 / 100) * 100, high: Math.round(est * 1.12 / 100) * 100, age: a1, adj };
}
function buildSheet(c, withVin) {
  const L = [`🚗 ${carName(c)}`, [c.trim, c.engine, c.body].filter(Boolean).join(" · ")];
  if (c.miles != null) L.push(`Miles: ${miles(c.miles)}`);
  if (withVin && c.vin) L.push(`VIN: ${c.vin}`);
  const done = c.services.slice().sort((a, b) => b.date.localeCompare(a.date));
  if (done.length) { L.push("", "Service history:"); done.slice(0, 12).forEach(s => L.push(`- ${svc(s.kind)[2]}: ${aDate(s.date)}${s.miles != null ? ` at ${miles(s.miles)} mi` : ""}`)); }
  const inst = c.extras.filter(x => x.status === "installed");
  if (inst.length) { L.push("", "Extras & upgrades:"); inst.forEach(x => L.push(`- ${x.name}${x.date ? ` (${aDate(x.date)})` : ""}`)); }
  if (c.recalls && c.recalls.list.length) L.push("", `Safety recalls: ${c.recalls.list.length} for this model, ${c.recalls.list.filter(r => c.recallDone[r.id]).length} marked fixed.`);
  const f = fuelStats(c); if (f.mpg) L.push(`Average MPG (owner's log): ${f.mpg.toFixed(1)}`);
  L.push("", "Kept with Auto Hub by Marvel Corp");
  return L.filter((x, i, a) => !(x === "" && a[i - 1] === "")).join("\n").trim();
}
// One timeline of everything logged on a car, newest first (v1.38 Vehicle Journal).
function carJournal(c) {
  const J = [];
  if (c.added) J.push({ date: c.added, icon: "🚗", text: `Added to Auto Hub`, sub: c.miles != null && c.odo[0] ? `${miles(c.odo[0].miles)} mi` : "" });
  c.services.forEach(s => J.push({ date: s.date, icon: svc(s.kind)[1], text: svc(s.kind)[2], sub: [s.miles != null ? `${miles(s.miles)} mi` : "", s.cost ? money(s.cost) : "", s.note].filter(Boolean).join(" · ") }));
  c.fuel.forEach(x => J.push({ date: x.date, icon: "⛽", text: `Fill-up, ${x.gal} gal`, sub: [`${miles(x.miles)} mi`, x.cost ? money(x.cost) : ""].filter(Boolean).join(" · ") }));
  c.papers.forEach(x => { if (x.paid) J.push({ date: x.paid, icon: paper(x.kind)[1], text: `${x.name || paper(x.kind)[2]} paid`, sub: [x.cost ? money(x.cost) : "", x.expires ? `good to ${aDate(x.expires)}` : ""].filter(Boolean).join(" · ") }); });
  c.extras.filter(x => x.status === "installed" && x.date).forEach(x => J.push({ date: x.date, icon: xcat(x.cat)[1], text: `${x.name} installed`, sub: [x.miles != null ? `${miles(x.miles)} mi` : "", x.cost ? money(x.cost) : ""].filter(Boolean).join(" · ") }));
  (c.notes || []).forEach(n => J.push({ date: n.date, icon: "📝", text: n.text, sub: "", note: n.id }));
  return J.filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x.date || "")).sort((a, b) => b.date.localeCompare(a.date));
}
// The build sheet as a printable page - the phone's Print / Share -> Save as PDF makes the file (v1.38).
// 11/28 (Scott: "just work your way through them") - Seller Packet: with `pk` this same page becomes "<Year Make Model> - service history",
// adding the cover photo, the FULL service history (date, miles, what was done, shop or note, cost, a total), the papers' kinds and dates
// (never a policy number, a plate or the company), the recalls fixed and a few photos. pk = { cover, pics: [{ src, tag, cap, date }] }.
// Without pk the build sheet comes out exactly as before.
const PACKET_CSS = ".n{text-align:right;padding-right:14px}.tot td{font-weight:700;border-bottom:0}.cover{display:block;width:100%;max-height:320px;object-fit:cover;border-radius:8px;margin:0 0 8px}"
  + ".ph{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}.ph figure{margin:0;break-inside:avoid}.ph img{width:100%;border:1px solid #ddd;border-radius:6px}.ph figcaption{font-size:12px;color:#555}@media print{h2{break-after:avoid}}";
function buildSheetHtml(c, withVin, pk) {
  const e = esc, f = fuelStats(c), inst = c.extras.filter(x => x.status === "installed"), done = c.services.slice().sort((a, b) => b.date.localeCompare(a.date));
  const pic = v => /^data:image\/[a-z]+;base64,[A-Za-z0-9+/=]+$/.test(v || "") ? v : "", name = pk ? [c.year, c.make, c.model].filter(Boolean).join(" ") || carName(c) : carName(c);
  const svcRows = pk ? done.map(s => `<tr><td>${e(aDate(s.date))}</td><td class="n">${s.miles != null ? miles(s.miles) : ""}</td><td>${e(svc(s.kind)[2])}</td><td>${e(s.note || "")}</td><td class="n">${Number(s.cost) > 0 ? e(money(s.cost)) : ""}</td></tr>`).join("")
    : done.map(s => `<tr><td>${e(aDate(s.date))}</td><td>${e(svc(s.kind)[2])}</td><td>${s.miles != null ? miles(s.miles) : ""}</td><td>${e(s.note || "")}</td></tr>`).join("");
  const exRows = inst.map(x => `<tr><td>${e(xcat(x.cat)[2])}</td><td>${e(x.name)}</td><td>${x.date ? e(aDate(x.date)) : ""}</td><td>${e(x.note || "")}</td></tr>`).join("");
  const spec = [["Year / make / model", [c.year, c.make, c.model].filter(Boolean).join(" ")], ["Trim", c.trim], ["Engine", c.engine], ["Body", c.body],
    ["Miles", c.miles != null ? miles(c.miles) : ""], ["VIN", withVin ? c.vin : ""], ["Average MPG (owner's log)", f.mpg ? f.mpg.toFixed(1) : ""]].filter(r => r[1]);
  const spent = done.reduce((n, s) => n + (Number(s.cost) > 0 ? Number(s.cost) : 0), 0), fixed = pk && c.recalls ? c.recalls.list.filter(r => c.recallDone[r.id]) : [];
  const papRows = pk ? c.papers.slice().sort((a, b) => String(a.expires || "9999").localeCompare(String(b.expires || "9999"))).map(x => `<tr><td>${e(paper(x.kind)[2])}</td><td>${aIsDay(x.paid) ? e(aDate(x.paid)) : ""}</td><td>${aIsDay(x.expires) ? e(aDate(x.expires)) : ""}</td></tr>`).join("") : "";
  const pics = pk ? (Array.isArray(pk.pics) ? pk.pics : []).filter(p => p && pic(p.src)) : [];
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${e(name)} - ${pk ? "service history" : "build sheet"}</title>
<style>body{font:14px/1.45 -apple-system,Segoe UI,Roboto,sans-serif;color:#111;margin:28px;max-width:760px}h1{font-size:24px;margin:0}h2{font-size:15px;margin:22px 0 6px;border-bottom:2px solid #0b1f4d;padding-bottom:3px;color:#0b1f4d}
.sub{color:#555;margin:2px 0 14px}table{border-collapse:collapse;width:100%}td,th{text-align:left;padding:5px 6px;border-bottom:1px solid #ddd;vertical-align:top}th{font-size:12px;color:#555}
.spec td:first-child{color:#555;width:38%}.foot{margin-top:26px;color:#777;font-size:12px}@media print{body{margin:12mm}}${pk ? PACKET_CSS : ""}</style></head><body>
<h1>🚗 ${e(name)}</h1><p class="sub">${e([c.trim, c.engine].filter(Boolean).join(" · "))}</p>${pk && pic(pk.cover) ? `<img class="cover" src="${pic(pk.cover)}" alt="">` : ""}
<h2>Vehicle</h2><table class="spec">${spec.map(r => `<tr><td>${e(r[0])}</td><td>${e(r[1])}</td></tr>`).join("")}</table>
${svcRows ? pk ? `<h2>Service history</h2><table><tr><th>Date</th><th class="n">Miles</th><th>What was done</th><th>Shop or note</th><th class="n">Cost</th></tr>${svcRows}<tr class="tot"><td colspan="4">Total logged</td><td class="n">${e(money(spent))}</td></tr></table>`
    : `<h2>Service history</h2><table><tr><th>Date</th><th>Service</th><th>Miles</th><th>Note</th></tr>${svcRows}</table>` : ""}${papRows ? `<h2>Papers</h2><table><tr><th>Paper</th><th>Last paid</th><th>Good to</th></tr>${papRows}</table>` : ""}
${exRows ? `<h2>Extras &amp; upgrades</h2><table><tr><th>Kind</th><th>Part</th><th>Installed</th><th>Note</th></tr>${exRows}</table>` : ""}
${c.recalls && c.recalls.list.length ? `<h2>Safety recalls</h2><p>${c.recalls.list.length} recall${c.recalls.list.length === 1 ? "" : "s"} for this year, make and model (NHTSA, checked ${e(aDate(c.recalls.at))}); ${c.recalls.list.filter(r => c.recallDone[r.id]).length} marked fixed by the owner.</p>` : ""}${fixed.length ? `<table><tr><th>Recall fixed</th><th>NHTSA number</th></tr>${fixed.map(r => `<tr><td>${e(r.part)}</td><td>${e(r.id)}</td></tr>`).join("")}</table>` : ""}
${pics.length ? `<h2>Photos</h2><div class="ph">${pics.map(p => `<figure><img src="${pic(p.src)}" alt=""><figcaption>${e([ptag(p.tag)[2], p.cap, aIsDay(p.date) ? aDate(p.date) : ""].filter(Boolean).join(" · "))}</figcaption></figure>`).join("")}</div>` : ""}<p class="foot">Kept with Auto Hub by Marvel Corp · ${e(aDate(today()))} · owner-entered records</p></body></html>`;
}
// v1.39 Ask Auto Hub: the garage as FACTS for the AI (app.js aiContext puts this first). No VIN, no policy numbers.
function autoContext() {
  if (!autoSet()) return [];
  const t = today();
  return garage().cars.map(c => autoFacts(c, t));
}
// One car's facts for the AI (Ask Auto Hub, AI Mechanic). No VIN, no policy numbers.
function autoFacts(c, t) {
  const f = fuelStats(c), o = ownCost(c, t), v = carValue(c, t);
  return { car: carName(c), year: c.year, make: c.make, model: c.model, trim: c.trim || undefined, engine: c.engine || undefined,
      milesNow: c.miles, milesPerDayDriven: Math.round(milesPerDay(c)),
      due: carDue(c, t).map(d => ({ service: svc(d.key)[2], dueAtMiles: d.dueMiles, dueBy: d.dueDate, overdue: !!d.late, lastDone: d.last.date })),
      neverLogged: AUTO_SERVICES.filter(x => (intervalOf(c, x[0])[0] || intervalOf(c, x[0])[1]) && !c.services.some(y => y.kind === x[0])).map(x => x[2]),
      ownIntervals: c.every || undefined,
      serviceHistory: c.services.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 15).map(x => ({ date: x.date, what: svc(x.kind)[2], miles: x.miles, cost: x.cost || undefined, note: x.note || undefined })),
      fuel: { avgMpg: f.mpg ? +f.mpg.toFixed(1) : null, costPerMile: f.perMile ? +f.perMile.toFixed(3) : null, last30Days: +f.month.toFixed(2), fillUps: f.fills },
      papers: c.papers.map(x => ({ what: paper(x.kind)[2], name: x.name || undefined, expires: x.expires || null })),
      extras: c.extras.map(x => ({ name: x.name, status: x.status, cost: x.cost || undefined, installed: x.date || undefined })),
      openRecalls: openRecalls(c).map(r => ({ part: r.part, parkIt: !!r.park })), recallsChecked: c.recalls ? c.recalls.at : null,
      costToOwnLast12Months: o.total ? +o.total.toFixed(2) : 0, roughValue: v ? { estimate: v.est, low: v.low, high: v.high, from: "what the owner paid" } : null,
      journal: (c.notes || []).slice(-5).map(n => ({ date: n.date, note: n.text })) };
}
// v1.39 Road Trip Center, step 1: fuel cost for a trip from this car's own MPG (or a typed one until the log has it).
function tripCost(milesOneWay, price, mpg, round) {
  if (!(milesOneWay > 0) || !(price > 0) || !(mpg > 0)) return null;
  const miles = milesOneWay * (round ? 2 : 1), gallons = miles / mpg;
  return { miles, gallons, cost: gallons * price };
}
function addMonthsDay(day, n) {
  const d = parseDay(day), x = new Date(d.getFullYear(), d.getMonth() + Number(n), 1), last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
  x.setDate(Math.min(d.getDate(), last)); return ymd(x);
}
function setMiles(c, m, day) {
  if (m == null) return;
  c.miles = m; c.odo = c.odo.filter(o => o.date !== day); c.odo.push({ date: day, miles: m }); c.odo.sort((a, b) => a.date.localeCompare(b.date));
}

// ------------------------------------------------------------ 11/28 (Scott: "just work your way through them") - 12-month maintenance forecast
// What comes due in the next 12 months by the car's own intervals and its own driving (milesPerDay: the odometer log, else the owner's
// "miles a month", else typical), priced at the owner's OWN past cost for each service: the average of the ones logged with a cost.
// Nothing logged with a cost = no price ("add a cost"), never a made-up one. Labelled an estimate from your own records wherever it shows.
function avgCost(c, key) {
  const L = c.services.filter(s => s && s.kind === key && Number(s.cost) > 0);
  return L.length ? Math.round(L.reduce((n, s) => n + Number(s.cost), 0) / L.length * 100) / 100 : null;
}
function maintForecast(c, onDay) {
  const perDay = Math.max(1, milesPerDay(c)), end = addMonthsDay(onDay, 12), items = [], never = [];
  AUTO_SERVICES.forEach(([key]) => {
    const [mi, mo] = intervalOf(c, key); if (!mi && !mo) return;
    const d = serviceDue(c, key, onDay); if (!d.logged) { never.push(key); return; }
    if (!isFinite(d.days)) return;                                   // logged with no miles and only a miles interval: no day to give
    const cost = avgCost(c, key);
    for (let day = addDays(onDay, Math.max(0, d.days)), n = 0; day < end && n < 24; n++) {   // then again every interval, whichever comes first
      items.push({ key, day, cost, late: n === 0 && !!d.late });
      day = [mi ? addDays(day, Math.max(14, Math.round(mi / perDay))) : "", mo ? addMonthsDay(day, mo) : ""].filter(Boolean).sort()[0];
    }
  });
  items.sort((a, b) => a.day.localeCompare(b.day) || svc(a.key)[2].localeCompare(svc(b.key)[2]));
  const priced = items.filter(x => x.cost != null);
  return { items, never, from: milesFrom(c), perMonth: Math.round(perDay * 30.44), total: Math.round(priced.reduce((n, x) => n + x.cost, 0) * 100) / 100, unpriced: items.length - priced.length };
}
const autoMonthName = m => parseDay(m + "-01").toLocaleDateString("en-US", { month: "long", year: "numeric" });
const fcDriving = F => F.from === "log" ? `about ${miles(F.perMonth)} miles a month (from your log)` : F.from === "you" ? `${miles(F.perMonth)} miles a month (what you told us)` : "a typical 1,000 miles a month";

// ------------------------------------------------------------ 11/28 (Scott: "just work your way through them") - tire sets, per car
// c.tires: [{ id, name, brand, size, date, miles (when it first went on), stints: [{ d0, m0, d1, m1 }] (on the car from d0 to d1; d1 "" = on
// now), reads: [{ id, date, depth (32nds of an inch) }] }]; c.tireOn = the set on the car now. A rotation is a Tire rotation service in
// c.services - one record, counted in both places: one logged here goes in the service log with tire: <set>, and one logged under Service
// belongs to the set that was on the car that day.
const TIRE_LOW = 4, TIRE_YEARS = 6;
const treadTxt = n => String(Math.round(Number(n) * 10) / 10);
function tireSets(c) {                 // the car's sets, cleaned for drawing (a hand-edited backup can hold anything)
  if (!Array.isArray(c.tires)) c.tires = [];
  c.tires = c.tires.filter(t => t && typeof t === "object" && t.id);
  c.tires.forEach(t => { t.stints = Array.isArray(t.stints) ? t.stints.filter(s => s && typeof s === "object") : []; t.reads = Array.isArray(t.reads) ? t.reads.filter(r => r && typeof r === "object") : []; });
  return c.tires;
}
// The set that was on the car on a day: the stint that covers it (a swap day belongs to the set put on).
function tireOnDay(c, day) {
  let best = null;
  tireSets(c).forEach(t => t.stints.forEach(s => { if (aIsDay(s.d0) && s.d0 <= day && (!aIsDay(s.d1) || day < s.d1) && (!best || s.d0 >= best.d0)) best = { id: t.id, d0: s.d0 }; }));
  return best ? best.id : "";
}
function tireStats(c, t, onDay) {
  const on = c.tireOn === t.id, num = v => v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v);
  const driven = t.stints.reduce((n, s) => { const a = num(s.m0), b = aIsDay(s.d1) ? num(s.m1) : on ? num(c.miles) : null; return a != null && b != null ? n + Math.max(0, b - a) : n; }, 0);
  const reads = t.reads.filter(r => aIsDay(r.date) && num(r.depth) != null).sort((a, b) => a.date.localeCompare(b.date)), last = reads[reads.length - 1] || null, depth = last ? Number(last.depth) : null;
  const by = aIsDay(t.date) ? addMonthsDay(t.date, TIRE_YEARS * 12) : "";            // the 6-year mark, from the day they went on
  const ids = new Set(tireSets(c).map(x => x.id)), worn = depth != null && depth <= TIRE_LOW, old = !!by && by <= onDay;
  const rots = c.services.filter(s => s && s.kind === "rotate" && aIsDay(s.date) && (s.tire && ids.has(s.tire) ? s.tire === t.id : tireOnDay(c, s.date) === t.id)).sort((a, b) => b.date.localeCompare(a.date));
  return { on, driven, reads, last, depth, by, worn, old, warn: worn || old, rots };
}
const tireWarn = s => s.worn && s.old ? `Down to ${treadTxt(s.depth)}/32 and 6 years on: time for new tires` : s.worn ? `Down to ${treadTxt(s.depth)}/32: time for new tires`
  : "6 years since they went on: time to replace them, even with tread left";
// Put set x on the car on `day` at `mi` miles; the set that was on comes off then.
function tireSwap(c, x, day, mi) {
  const m = mi != null && Number.isFinite(Number(mi)) ? Number(mi) : null;
  tireSets(c).forEach(t => t.stints.forEach(s => { if (!aIsDay(s.d1)) { s.d1 = day; s.m1 = m; } }));
  x.stints.push({ d0: day, m0: m, d1: "", m1: null }); c.tireOn = x.id;
}
const tireSub = c => { const x = tireSets(c).find(t => t.id === c.tireOn); if (!x) return tireSets(c).length ? "None marked on the car" : "Add your tires";
  const s = tireStats(c, x, today()); return [x.name, s.depth != null ? `${treadTxt(s.depth)}/32` : "", s.warn ? "replace" : ""].filter(Boolean).join(" · "); };

// ------------------------------------------------------------ outside data (NHTSA, free, no key)
async function decodeVin(vin) {
  const r = await fetch(VPIC + encodeURIComponent(vin) + "?format=json"); const j = await r.json(), x = (j.Results || [])[0] || {};
  if (!x.Make || !x.ModelYear) return null;
  const eng = [x.DisplacementL ? `${Number(x.DisplacementL).toFixed(1)}L` : "", x.EngineCylinders ? `${x.EngineCylinders}-cyl` : "", x.FuelTypePrimary || ""].filter(Boolean).join(" · ");
  return { year: x.ModelYear, make: titleCase(x.Make), model: x.Model || "", trim: x.Trim || "", body: x.BodyClass || "", engine: eng };
}
async function loadRecalls(c) {
  if (!c.make || !c.model || !c.year) { AUTO_MSG = "Add the year, make and model to check recalls."; return; }
  AUTO_BUSY = true; AUTO_MSG = ""; if (AUTO_OPEN === c.id) showCar(c.id);
  try {
    const r = await fetch(`${RECALLS}?make=${encodeURIComponent(c.make)}&model=${encodeURIComponent(c.model)}&modelYear=${encodeURIComponent(c.year)}`);
    const j = await r.json();
    c.recalls = { at: today(), list: (j.results || []).map(x => ({ id: x.NHTSACampaignNumber, part: titleCase(x.Component), summary: String(x.Summary || "").slice(0, 600),
      remedy: String(x.Remedy || "").slice(0, 400), park: x.parkIt === true || x.parkIt === "True" })) };
    save();
  } catch (e) { AUTO_MSG = "Couldn't reach the recall check. Try again in a minute."; }
  AUTO_BUSY = false; if (AUTO_OPEN === c.id) showCar(c.id); render();
}
const openRecalls = c => c.recalls ? c.recalls.list.filter(r => !c.recallDone[r.id]) : [];

// ------------------------------------------------------------ first run: add your first car
function carFormFields(c) {
  c = c || {};
  const scan = typeof window !== "undefined" && "BarcodeDetector" in window
    ? `<label class="btn sm ghost" style="align-self:flex-start">📷 Scan VIN barcode<input type="file" accept="image/*" capture="environment" data-avinscan="1" hidden></label>` : "";
  return `${scan}<input name="vin" placeholder="VIN (17 characters, optional - fills in the rest)" maxlength="17" autocapitalize="characters" spellcheck="false" value="${esc(c.vin || "")}" aria-label="VIN">
    <div class="hpv-row"><input name="year" inputmode="numeric" maxlength="4" placeholder="Year" value="${esc(c.year || "")}" aria-label="Year">
      <input name="make" placeholder="Make" value="${esc(c.make || "")}" aria-label="Make"><input name="model" placeholder="Model" value="${esc(c.model || "")}" aria-label="Model"></div>
    <input name="nick" placeholder="Nickname (optional), e.g. Dad's truck" value="${esc(c.nick || "")}" aria-label="Nickname">
    <input name="miles" inputmode="numeric" placeholder="Miles on it now" value="${c.miles != null ? esc(c.miles) : ""}" aria-label="Current miles">`;
}
function autoSetupHtml() {
  return `<section class="card welcome"><h2>Welcome to Auto Hub 🚗</h2>
    <p>Your cars, looked after. Add your first one: type the VIN and we'll fill in the year, make and model for you, or type them yourself.</p>
    <form class="qa-form" data-autosetup="1">
      <input name="name" placeholder="Your first name" autocomplete="given-name">
      <input name="city" placeholder="City or ZIP for weather (e.g. 80202)" required>
      ${carFormFields()}
      <button class="btn">Add my car</button></form><p class="fine" id="autoMsg">${AUTO_MSG ? "⚠️ " + esc(AUTO_MSG) : ""}</p></section>`;
}

// ------------------------------------------------------------ the dashboard
// v1.44 HUB OS hero (Scott 10/15: visual-first): one car in the middle - its own cover photo - with its sections orbiting it as
// bubbles, each with a live number; rings for the car's health; the next smart action with why. The garage list stays below.
let AUTO_HERO = null;
function autoHeroHtml() {
  const cars = garage().cars, c = carById(AUTO_HERO) || cars[0]; if (!c) return "";
  const t = today(), due = carDue(c, t), late = due.filter(d => d.late), f = fuelStats(c), rc = openRecalls(c), ps = papersSoon(c, t);
  const tracked = AUTO_SERVICES.filter(x => intervalOf(c, x[0])[0] || intervalOf(c, x[0])[1]).length, logged = due.length;
  const center = `<button class="hos-core hos-core-btn" data-acar="${c.id}" aria-label="Open ${esc(carName(c))}">${carPic(c) ? `<img src="${esc(carPic(c))}" alt="" class="hos-photo">` : `<span>🚗</span>`}</button>`;
  const go = k => `data-acar="${c.id}" data-atabgo="${k}"`;
  const items = [
    { attr: go("service"), icon: "🧰", label: "Service", val: late.length ? `${late.length} due` : due[0] ? dueWords(due[0]).split(" or ")[0] : "log one", tone: "#27d7ff", badge: late.length ? "due" : "" },
    { attr: go("fuel"), icon: "⛽", label: "Fuel", val: f.mpg ? `${f.mpg.toFixed(1)} mpg` : "add", tone: "#4ade80" },
    { attr: go("papers"), icon: "📄", label: "Papers", val: ps.length ? "renew" : c.papers.length ? "OK" : "add", tone: "#facc15", badge: ps.some(x => daysUntil(x.expires) < 0) ? "!" : "" },
    { attr: go("extras"), icon: "🔧", label: "Extras", val: String(c.extras.filter(x => x.status === "installed").length), tone: "#fb923c" },
    { attr: go("photos"), icon: "📷", label: "Photos", val: String(c.photos.length), tone: "#e879f9" },
    { attr: go("mech"), icon: "🩺", label: "Mechanic", val: "ask", tone: "#f472b6" },
    { attr: go("recalls"), icon: "⚠️", label: "Recalls", val: c.recalls ? (rc.length ? `${rc.length} open` : "none") : "check", tone: "#f87171", badge: rc.some(r => r.park) ? "park" : "" },
    { attr: go("journal"), icon: "📖", label: "Journal", val: String(carJournal(c).length), tone: "#a78bfa" }];
  const n = late[0] ? { i: svc(late[0].key)[1], t: `${svc(late[0].key)[2]} is due`, w: `Last done ${aDate(late[0].last.date)} - ${dueWords(late[0])}.`, k: "service" }
    : rc.find(r => r.park) ? { i: "🚨", t: "Park-it safety recall", w: `${rc.find(r => r.park).part} - the dealer fixes it free.`, k: "recalls" }
    : ps[0] ? { i: paper(ps[0].kind)[1], t: `${ps[0].name || paper(ps[0].kind)[2]} ${daysUntil(ps[0].expires) < 0 ? "has expired" : "expires soon"}`, w: `Good to ${aDate(ps[0].expires)}.`, k: "papers" }
    : !c.recalls ? { i: "⚠️", t: "Check for recalls", w: "Free from NHTSA - takes a second.", k: "recalls" }
    : !logged ? { i: "🛢️", t: "Log your last oil change", w: "Then Auto Hub tells you when the next one is due.", k: "service" }
    : due[0] ? { i: svc(due[0].key)[1], t: `Next: ${svc(due[0].key)[2]}`, w: `${dueWords(due[0])}.`, k: "service" } : { i: "✅", t: "All caught up", w: "Nothing due.", k: "overview" };
  return `<section class="card hos hos-auto"><div class="hos-head"><span>AUTO HUB</span><small>${c.miles != null ? miles(c.miles) + " mi" : "miles not set"}</small></div>
    ${cars.length > 1 ? `<div class="hos-chips">${cars.map(x => `<button class="${x.id === c.id ? "on" : ""}" data-aherocar="${x.id}">${esc(carName(x))}</button>`).join("")}</div>` : ""}
    ${hosOrbit(center, items)}
    <div class="hos-cash"><small>${esc([c.year, c.make].filter(Boolean).join(" "))}</small><b class="hos-name">${esc(c.nick || c.model || carName(c))}</b><span>${esc([c.trim, c.engine].filter(Boolean).join(" · ")) || "Tap the car for everything"}</span></div>
    <button class="hos-next" ${go(n.k)}><span class="hos-next-ic" aria-hidden="true">${n.i}</span><span class="grow"><small>Your next smart action</small><b>${esc(n.t)}</b><em>Why: ${esc(n.w)}</em></span><span class="hos-go" aria-hidden="true">›</span></button>
    <div class="hos-rings">${hosRing(tracked ? (logged - late.length) / tracked * 100 : 0, logged ? `${logged - late.length}/${tracked}` : "–", "services on track", late.length ? "#ff978f" : "#70e9b6")}
      ${hosRing(f.mpg ? Math.min(100, f.mpg / 40 * 100) : 0, f.mpg ? f.mpg.toFixed(1) : "–", "avg MPG", "#27d7ff")}
      ${hosRing(c.recalls ? (rc.length ? 25 : 100) : 0, c.recalls ? (rc.length ? `${rc.length} open` : "clear") : "–", "recalls", rc.length ? "#ff978f" : "#facc15")}</div>
    ${scanBtn(c.id)}</section>`;
}
function autoDashHtml() {
  const cars = garage().cars, t = today();
  const due = cars.flatMap(c => carDue(c, t).slice(0, 3).map(d => ({ c, d }))).sort((a, b) => a.d.days - b.d.days).slice(0, 4);
  const papersDue = cars.flatMap(c => papersSoon(c, t).map(x => ({ c, x })));
  const recalls = cars.reduce((n, c) => n + openRecalls(c).length, 0);
  const dueHtml = due.length ? due.map(({ c, d }) => { const s = svc(d.key);
    return `<button class="row home-up" data-acar="${c.id}" data-atabgo="service"><span class="ci">${s[1]}</span><div class="grow"><b>${esc(s[2])}</b><span class="sub">${esc(carName(c))}</span></div>
      <span class="pill ${d.late ? "late" : d.soon ? "soon" : ""}">${dueWords(d)}</span></button>`; }).join("")
    : `<p class="fine" style="margin:0">Log your last oil change and we'll tell you when the next one is due.</p>`;
  const papersHtml = papersDue.map(({ c, x }) => { const k = paper(x.kind), n = daysUntil(x.expires);
    return `<button class="row home-up" data-acar="${c.id}" data-atabgo="papers"><span class="ci">${k[1]}</span><div class="grow"><b>${esc(x.name || k[2])}</b><span class="sub">${esc(carName(c))}</span></div>
      <span class="pill ${n < 0 ? "late" : "soon"}">${n < 0 ? "expired" : n === 0 ? "expires today" : `expires ${aDate(x.expires)}`}</span></button>`; }).join("");
  return autoHeroHtml() + `<section class="card home-dash"><h3><span class="ci">🚗</span>My Garage<span class="meta">${cars.length} car${cars.length === 1 ? "" : "s"}</span></h3>
    <div class="body"><div class="home-grid">${cars.map(c => { const late = carDue(c, t).filter(d => d.late).length, rc = openRecalls(c).length;
      return `<button class="home-space" data-acar="${c.id}">${carPic(c) ? `<img class="auto-thumb" src="${esc(carPic(c))}" alt="">` : `<span class="hs-ic">🚗</span>`}<b>${esc(carName(c))}</b><small>${c.miles != null ? miles(c.miles) + " mi" : "miles not set"}</small>
        ${late ? `<small>⏰ ${late} due</small>` : ""}${rc ? `<small>⚠️ ${rc} recall${rc === 1 ? "" : "s"}</small>` : ""}${papersSoon(c, t).length ? `<small>📄 renew soon</small>` : ""}</button>`; }).join("")}
      <button class="home-space add" data-aaddcar="1"><span class="hs-ic">＋</span><b>Add</b><small>a car</small></button></div>
    ${recalls ? `<p class="fine" style="margin-top:8px">⚠️ ${recalls} open safety recall${recalls === 1 ? "" : "s"} across your cars. Recall repairs are free at the dealer.</p>` : ""}
    <p class="sub" style="margin:12px 0 6px"><b>⏰ Coming up</b></p>${papersHtml}${dueHtml}</div></section>`;
}
// Papers that expire within 30 days (or already have), soonest first.
const papersSoon = (c, onDay) => c.papers.filter(x => x.expires && x.expires <= addDays(onDay, 30)).sort((a, b) => a.expires.localeCompare(b.expires));
function dueWords(d) {
  if (d.late) return d.leftMi != null && d.leftMi <= 0 ? `${miles(-d.leftMi)} mi over` : "due now";
  const bits = []; if (d.leftMi != null) bits.push(`${miles(d.leftMi)} mi`); if (d.dueDate) bits.push(aDate(d.dueDate));
  return bits.join(" or ");
}

// ------------------------------------------------------------ one car = its own page
function autoSheet() {
  let el = document.getElementById("autoSheet");
  if (!el) { el = document.createElement("div"); el.id = "autoSheet"; el.className = "sheet"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); document.body.appendChild(el); }
  return el;
}
function hideAutoSheet() { const el = document.getElementById("autoSheet"); if (el) el.classList.add("hidden"); AUTO_OPEN = null; AUTO_MSG = ""; AUTO_SCAN = null; AUTO_VIEW = null; }
function showCar(id, tab) {
  const c = carById(id); if (!c) return;
  AUTO_OPEN = id; if (tab) AUTO_TAB = tab;
  const el = autoSheet(); el.setAttribute("aria-label", carName(c));
  el.innerHTML = `<div class="sheet-body"><div class="grab"></div>
    <div class="sheet-head"><h2>🚗 ${esc(carName(c))}</h2><button class="icon-btn" data-aclose="1" aria-label="Close">✕</button></div>
    <p class="sub" style="margin-top:-6px">${esc([c.trim, c.engine].filter(Boolean).join(" · ") || [c.year, c.make, c.model].filter(Boolean).join(" "))}</p>
    <div class="home-pane">${carPane(c)}</div><p class="fine" id="autoMsg">${AUTO_MSG ? "⚠️ " + esc(AUTO_MSG) : ""}</p>
    <nav class="auto-tabs" aria-label="${esc(carName(c))}">${AUTO_TABS.map(([k, i, l]) => `<button class="${AUTO_TAB === k ? "on" : ""}" data-atab="${k}" aria-current="${AUTO_TAB === k ? "page" : "false"}"><span>${i}</span>${l}</button>`).join("")}</nav></div>`;   // v1.41 Scott: tabs at the bottom like the other hubs
  el.classList.remove("hidden"); fillPhotos();
  const on = el.querySelector(".auto-tabs .on"); if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest", inline: "nearest" });
}
function carPane(c) {
  const t = today();
  if (AUTO_TAB === "photos") return photosPane(c);
  if (AUTO_TAB === "mech") return mechPane(c);
  if (AUTO_TAB === "tiresets") return tiresPane(c);   // 11/28
  if (AUTO_TAB === "service") {
    const due = AUTO_SERVICES.filter(s => intervalOf(c, s[0])[0] || intervalOf(c, s[0])[1]).map(s => serviceDue(c, s[0], t));
    const logged = due.filter(d => d.logged).sort((a, b) => (isFinite(a.days) ? a.days : 1e9) - (isFinite(b.days) ? b.days : 1e9)), never = due.filter(d => !d.logged);
    const hist = c.services.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
    return `${logged.map(d => { const s = svc(d.key); return `<div class="row"><span class="ci">${s[1]}</span><div class="grow"><b>${esc(s[2])}</b>
        <span class="sub">Last ${aDate(d.last.date)}${d.last.miles != null ? ` at ${miles(d.last.miles)} mi` : ""}</span></div><span class="pill ${d.late ? "late" : d.soon ? "soon" : ""}">${dueWords(d)}</span></div>`; }).join("")}
      ${never.length ? `<p class="fine">Not logged yet: ${never.map(d => svc(d.key)[2]).join(", ")}. Log the last one and we'll work out the next.</p>` : ""}
      ${typeof hxBlock === "function" ? hxBlock("auto.plan", c.id) : ""}
      <form class="qa-form" data-aservice="${c.id}"><label class="field">What was done <select name="kind">${AUTO_SERVICES.map(([k, i, l]) => `<option value="${k}">${i} ${l}</option>`).join("")}</select></label>
        <div class="hpv-row"><input type="date" name="date" value="${t}" aria-label="Date"><input name="miles" inputmode="numeric" placeholder="Miles" value="${c.miles != null ? esc(c.miles) : ""}" aria-label="Miles">
        <input name="cost" inputmode="decimal" placeholder="Cost $" aria-label="Cost"></div>
        <input name="note" placeholder="Note or shop (optional)"><button class="btn sm">Log it</button></form>
      <p class="fine">Typical intervals: miles or months, whichever comes first. Your owner's manual wins - set your own below.</p>
      <details class="auto-every"><summary class="fine"><b>⚙ Your own intervals</b>${c.every && Object.keys(c.every).length ? ` · ${Object.keys(c.every).length} set` : ""}</summary>
        ${c.every ? Object.entries(c.every).map(([k, v]) => `<div class="row"><span class="ci">${svc(k)[1]}</span><div class="grow">${esc(svc(k)[2])}<span class="sub">every ${v[0] ? `${miles(v[0])} mi` : ""}${v[0] && v[1] ? " or " : ""}${v[1] ? `${esc(v[1])} months` : ""}${!v[0] && !v[1] ? "- not tracked" : ""}</span></div>
          <button class="btn sm ghost" data-aeveryreset="${esc(k)}">Typical</button></div>`).join("") : ""}
        <form class="qa-form" data-aevery="${c.id}"><select name="kind" aria-label="Service">${AUTO_SERVICES.filter(s => s[0] !== "other").map(([k, i, l, mi, mo]) => `<option value="${k}">${i} ${l} (typical ${mi ? miles(mi) + " mi" : ""}${mi && mo ? " / " : ""}${mo ? mo + " mo" : ""})</option>`).join("")}</select>
          <div class="two"><input name="mi" inputmode="numeric" placeholder="Every … miles" aria-label="Every how many miles"><input name="mo" inputmode="numeric" placeholder="or … months" aria-label="Or every how many months"></div>
          <button class="btn sm ghost">Save interval</button></form></details>
      ${hist.length ? `<p class="sub" style="margin-top:10px"><b>History</b></p>${hist.map(s => `<div class="row"><span class="ci">${svc(s.kind)[1]}</span><div class="grow">${esc(svc(s.kind)[2])}
        <span class="sub">${aDate(s.date)}${s.miles != null ? ` · ${miles(s.miles)} mi` : ""}${s.cost ? ` · ${money(s.cost)}` : ""}${s.note ? ` · ${esc(s.note)}` : ""}</span></div>
        <button class="icon-btn" data-adel="service:${s.id}" aria-label="Remove">✕</button></div>`).join("")}` : ""}`;
  }
  if (AUTO_TAB === "fuel") {
    const f = fuelStats(c), hist = c.fuel.slice().sort((a, b) => b.miles - a.miles).slice(0, 10), mpgOf = id => (f.rows.find(r => r.id === id) || {}).mpg;
    const tr = AUTO_TRIP && AUTO_TRIP.car === c.id ? AUTO_TRIP : null;
    const tripBox = `<details class="auto-every" ${tr || AUTO_TRIPOPEN ? "open" : ""}><summary class="fine"><b>🛣️ Road trip: gas cost + before you go</b></summary>
      <form class="qa-form" data-atrip="${c.id}"><div class="hpv-row"><input name="miles" inputmode="numeric" placeholder="Miles one way" value="${tr ? esc(tr.oneWay) : ""}" aria-label="Trip miles one way" required>
        <input name="price" inputmode="decimal" placeholder="$ a gallon" value="${esc(garage().gas || "")}" aria-label="Gas price a gallon" required>
        ${f.mpg ? `<span class="fine" style="align-self:center">${f.mpg.toFixed(1)} MPG</span>` : `<input name="mpg" inputmode="decimal" placeholder="MPG" value="${tr && tr.mpg ? esc(tr.mpg) : ""}" aria-label="Miles per gallon" required>`}</div>
        <label class="fine" style="display:flex;gap:8px;align-items:center;margin:4px 0"><input type="checkbox" name="round" style="width:auto;flex:none;margin:0" ${!tr || tr.round ? "checked" : ""}><span>Round trip</span></label>
        <button class="btn sm">Work it out</button></form>
      ${tr && tr.res ? `<div class="row"><div class="grow"><b>${money(tr.res.cost)}</b><span class="sub">${miles(tr.res.miles)} miles · ${tr.res.gallons.toFixed(1)} gallons at ${money(tr.price)} · ${tr.mpg.toFixed(1)} MPG${f.mpg ? " (your log)" : ""}</span></div>
        <button class="btn sm ghost" data-atriplog="${c.id}">Log the trip</button></div>` : ""}${tripCheckHtml(c)}</details>`;
    return `${tripBox}<div class="home-stats"><div class="home-stat"><b>${f.mpg ? f.mpg.toFixed(1) : "–"}</b><span>avg MPG</span></div>
        <div class="home-stat"><b>${f.perMile ? "$" + f.perMile.toFixed(2) : "–"}</b><span>fuel per mile</span></div><div class="home-stat"><b>${money(f.month).replace(/\.00$/, "")}</b><span>last 30 days</span></div></div>
      ${f.fills < 2 ? `<p class="fine">MPG shows from your 2nd fill-up. Fill the tank all the way each time.</p>` : ""}
      <form class="qa-form" data-afuel="${c.id}"><div class="hpv-row"><input name="miles" inputmode="numeric" placeholder="Odometer" aria-label="Odometer" required>
        <input name="gal" inputmode="decimal" placeholder="Gallons" aria-label="Gallons" required><input name="cost" inputmode="decimal" placeholder="Total $" aria-label="Total cost"></div>
        <input type="date" name="date" value="${t}" aria-label="Date"><button class="btn sm">Add fill-up</button></form>
      ${hist.map(x => `<div class="row"><span class="ci">⛽</span><div class="grow">${aDate(x.date)} · ${miles(x.miles)} mi
        <span class="sub">${esc(x.gal)} gal${x.cost ? ` · ${money(x.cost)}` : ""}${mpgOf(x.id) ? ` · ${mpgOf(x.id).toFixed(1)} MPG` : ""}</span></div><button class="icon-btn" data-adel="fuel:${x.id}" aria-label="Remove">✕</button></div>`).join("")}`;
  }
  if (AUTO_TAB === "papers") {
    const list = c.papers.slice().sort((a, b) => (a.expires || "9999").localeCompare(b.expires || "9999"));
    return `${list.length ? list.map(x => { const k = paper(x.kind), n = x.expires ? daysUntil(x.expires) : null;
        return `<div class="row"><span class="ci">${k[1]}</span><div class="grow"><b>${esc(x.name || k[2])}</b>
          <span class="sub">${esc(k[2])}${x.expires ? ` · ${n < 0 ? "expired" : "expires"} ${aDate(x.expires)}` : ""}${x.cost ? ` · ${money(x.cost)}` : ""}${x.ref ? ` · #${esc(x.ref)}` : ""}${x.note ? ` · ${esc(x.note)}` : ""}</span></div>
          ${x.expires ? `<button class="btn sm ghost" data-arenew="${x.id}">Renewed</button>` : ""}<button class="icon-btn" data-adel="paper:${x.id}" aria-label="Remove">✕</button></div>`; }).join("")
      : `<p class="fine" style="margin-top:0">Keep the dates that matter: insurance, registration, inspection, warranties. We remind you 30 days before one runs out.</p>`}
      <form class="qa-form" data-apaper="${c.id}"><label class="field">What <select name="kind">${AUTO_PAPERS.map(([k, i, l]) => `<option value="${k}">${i} ${l}</option>`).join("")}</select></label>
        <input name="name" placeholder="Company or name (optional), e.g. State Farm">
        <div class="hpv-row"><label class="field">Expires <input type="date" name="expires"></label><input name="cost" inputmode="decimal" placeholder="Cost $" aria-label="Cost">
          <input name="ref" placeholder="Policy # (optional)" aria-label="Policy or reference number"></div>
        <input name="note" placeholder="Note (optional)"><button class="btn sm">Add</button></form>
      <p class="fine">Only the details you type are kept, on this phone. Renewed moves the date on by a usual term and counts the cost again.</p>`;
  }
  if (AUTO_TAB === "extras") {
    const inst = c.extras.filter(x => x.status === "installed"), wish = c.extras.filter(x => x.status !== "installed");
    const sum = l => l.reduce((n, x) => n + (x.cost || 0), 0);
    const row = x => `<div class="row"><span class="ci">${xcat(x.cat)[1]}</span><div class="grow"><b>${esc(x.name)}</b>
        <span class="sub">${esc(xcat(x.cat)[2])}${x.cost ? ` · ${money(x.cost)}` : ""}${x.date ? ` · ${aDate(x.date)}` : ""}${x.note ? ` · ${esc(x.note)}` : ""}</span></div>
        ${x.status === "installed" ? "" : `<button class="btn sm ghost" data-ainstall="${x.id}">Installed</button>`}<button class="icon-btn" data-adel="extra:${x.id}" aria-label="Remove">✕</button></div>`;
    return `<div class="home-stats"><div class="home-stat"><b>${inst.length}</b><span>installed</span></div><div class="home-stat"><b>${money(sum(inst)).replace(/\.00$/, "")}</b><span>invested</span></div>
        <div class="home-stat"><b>${money(sum(wish)).replace(/\.00$/, "")}</b><span>wishlist</span></div></div>
      ${inst.length ? `<p class="sub" style="margin:10px 0 4px"><b>Installed</b></p>${inst.map(row).join("")}` : ""}
      ${wish.length ? `<p class="sub" style="margin:10px 0 4px"><b>Wishlist</b></p>${wish.map(row).join("")}` : ""}
      ${!c.extras.length ? `<p class="fine">Wheels, tint, exhaust, dash cam, seat covers - everything you add or want to add, with what it cost.</p>` : ""}
      <form class="qa-form" data-aextra="${c.id}"><input name="name" placeholder="Extra or upgrade, e.g. Window tint" required>
        <div class="hpv-row"><select name="cat" aria-label="Kind">${AUTO_EXTRA_CATS.map(([k, i, l]) => `<option value="${k}">${i} ${l}</option>`).join("")}</select>
          <input name="cost" inputmode="decimal" placeholder="Cost $" aria-label="Cost"><select name="status" aria-label="Installed or wishlist"><option value="installed">Installed</option><option value="wish">Wishlist</option></select></div>
        <input name="note" placeholder="Brand, shop, notes (optional)"><button class="btn sm">Add</button></form>`;
  }
  if (AUTO_TAB === "journal") {
    const items = carJournal(c);
    let month = "";
    return `<form class="qa-form" data-anote="${c.id}"><input name="text" placeholder="Add to the journal, e.g. Took it to the Hot Springs car show" required>
        <div class="two"><input type="date" name="date" value="${t}" aria-label="Date"><button class="btn sm">Add note</button></div></form>
      ${items.length ? items.map(x => { const m = x.date.slice(0, 7), head = m !== month ? `<p class="sub" style="margin:12px 0 4px"><b>${parseDay(x.date).toLocaleDateString("en-US", { month: "long", year: "numeric" })}</b></p>` : ""; month = m;
        return head + `<div class="row"><span class="ci">${x.icon}</span><div class="grow">${esc(x.text)}<span class="sub">${aDate(x.date)}${x.sub ? ` · ${esc(x.sub)}` : ""}</span></div>${x.note ? `<button class="icon-btn" data-adel="note:${x.note}" aria-label="Remove">✕</button>` : ""}</div>`; }).join("")
        : `<p class="fine">Everything you log shows here as one timeline - services, fill-ups, papers, extras, and your own notes.</p>`}`;
  }
  if (AUTO_TAB === "recalls") {
    if (AUTO_BUSY) return `<p class="fine">Checking the government recall list…</p>`;
    if (!c.recalls) return `<p class="fine" style="margin-top:0">Check for safety recalls on every ${esc([c.year, c.make, c.model].filter(Boolean).join(" ") || "car like yours")} (NHTSA, free).</p>
      <button class="btn" data-arecall="${c.id}">Check recalls</button>`;
    const list = c.recalls.list;
    return `<p class="fine" style="margin-top:0">${list.length} recall${list.length === 1 ? "" : "s"} for this year, make and model · checked ${aDate(c.recalls.at)}. Not every one applies to every car; your VIN at nhtsa.gov/recalls or the dealer confirms yours. Recall repairs are free.</p>
      ${list.map(r => `<div class="row"><button class="check" data-arfix="${esc(r.id)}" aria-label="Mark fixed">${c.recallDone[r.id] ? "✓" : "○"}</button><div class="grow"><b>${r.park ? "🚨 PARK IT - " : ""}${esc(r.part)}</b>
        <span class="sub">${esc(r.summary.slice(0, 220))}${r.summary.length > 220 ? "…" : ""}</span><span class="sub">Fix: ${esc(r.remedy.slice(0, 160))}${r.remedy.length > 160 ? "…" : ""} · #${esc(r.id)}</span></div></div>`).join("")}
      <div class="foot-actions"><button class="btn sm ghost" data-arecall="${c.id}">Check again</button><a class="btn sm ghost" href="https://www.nhtsa.gov/recalls" target="_blank" rel="noopener">Check my VIN at NHTSA</a></div>`;
  }
  const f = fuelStats(c), spent = c.services.reduce((n, s) => n + (s.cost || 0), 0);
  return `<div class="home-stats"><div class="home-stat"><b>${c.miles != null ? miles(c.miles) : "–"}</b><span>miles</span></div>
      <div class="home-stat"><b>${f.mpg ? f.mpg.toFixed(1) : "–"}</b><span>avg MPG</span></div><div class="home-stat"><b>${money(spent).replace(/\.00$/, "")}</b><span>service spend</span></div></div>
    <form class="qa-form" data-amiles="${c.id}" style="margin-top:10px"><div class="two"><input name="miles" inputmode="numeric" placeholder="Miles on it now" aria-label="Miles now"><button class="btn sm">Update miles</button></div></form>
    ${scanBtn(c.id)}
    ${(o => o.total ? `<p class="sub" style="margin:12px 0 4px"><b>💰 Cost to own, last 12 months</b></p>
      <div class="row"><div class="grow"><b>${money(o.total).replace(/\.00$/, "")}</b><span class="sub">about ${money(o.month).replace(/\.00$/, "")} a month${o.perMile ? ` · ${money(o.perMile)} a mile` : ""}</span>
      <span class="sub">Service ${money(o.service).replace(/\.00$/, "")} · Fuel ${money(o.fuel).replace(/\.00$/, "")} · Papers ${money(o.papers).replace(/\.00$/, "")}</span></div></div>` : "")(ownCost(c, today()))}
    ${forecastHtml(c)}
    <p class="sub" style="margin:12px 0 4px"><b>💲 What it's worth</b></p>
    ${(v => v ? `<div class="row"><div class="grow"><b>${money(v.est).replace(/\.00$/, "")}</b><span class="sub">likely ${money(v.low).replace(/\.00$/, "")} – ${money(v.high).replace(/\.00$/, "")}</span></div></div>
      <p class="fine">A rough estimate from what you paid, usual yearly drop and your miles - not a dealer quote. Condition, options and your area move the real price.</p>` : "")(carValue(c, today()))}
    <form class="qa-form" data-avalue="${c.id}"><div class="hpv-row"><label class="field">Paid $ <input name="paid" inputmode="decimal" placeholder="e.g. 30000" value="${esc(c.paid || "")}"></label>
      <label class="field">Bought <input type="date" name="boughtOn" value="${esc(c.boughtOn || "")}"></label><button class="btn sm ghost">${c.paid ? "Update" : "Estimate"}</button></div></form>
    <p class="sub" style="margin:12px 0 4px"><b>📣 Share &amp; sell</b></p>
    <p class="fine" style="margin-top:0">This car in one go - a picture card, the build sheet${CAN_PRINT ? ", a PDF" : ""}, or a ready-made listing when you sell. You post it; nothing goes online by itself.</p>
    <form class="qa-form" data-aprice="${c.id}"><div class="two"><input name="price" inputmode="decimal" placeholder="Asking price $ (only if selling)" value="${esc(c.price || "")}" aria-label="Asking price"><button class="btn sm ghost">${c.price ? "Update" : "Save price"}</button></div></form>
    <label class="fine" style="display:flex;gap:8px;align-items:center;justify-content:flex-start;margin:4px 0 8px"><input type="checkbox" id="aVinShare" style="width:auto;flex:none;margin:0"><span>Include the VIN</span></label>
    <div class="foot-actions"><button class="btn sm" data-acard="${c.id}">Picture card</button><button class="btn sm ghost" data-asheet="${c.id}">Share build sheet</button>${CAN_PRINT ? `<button class="btn sm ghost" data-apdf="${c.id}">Save as PDF</button>` : ""}${c.price ? `<button class="btn sm ghost" data-alist="${c.id}">For-sale listing</button>` : ""}</div>
    <p class="sub" style="margin:12px 0 4px"><b>📑 Seller packet</b></p>
    <p class="fine" style="margin-top:0">One page to hand a buyer: the build sheet, every service with its shop and cost, your papers' dates, upgrades, recalls fixed${CAN_PRINT ? " and a few photos. Your phone's Print or Share saves it as a PDF." : ". Share it as a message."}</p>
    <label class="fine" style="display:flex;gap:8px;align-items:center;justify-content:flex-start;margin:4px 0 8px"><input type="checkbox" id="aVinPacket" style="width:auto;flex:none;margin:0"><span>Show the VIN</span></label>
    <div class="foot-actions"><button class="btn sm" data-apacket="${c.id}">${CAN_PRINT ? "Seller packet" : "Share seller packet"}</button></div>
    <p class="sub" style="margin:12px 0 4px"><b>Details</b></p>
    <form class="qa-form" data-aedit="${c.id}">${carFormFields(c)}<button class="btn sm ghost">Save details</button></form>
    ${c.body || c.engine ? `<p class="fine">${esc([c.body, c.engine].filter(Boolean).join(" · "))}</p>` : ""}
    <button class="btn sm ghost" data-armcar="${c.id}" style="margin-top:10px">Remove this car</button>`;
}

// ------------------------------------------------------------ 11/28 (Scott: "just work your way through them") - tire sets, forecast, packet, drawn
// The forms are shared by both looks (nl = the new look's classes); their handlers (autoClick / autoSubmit below) are the same for both.
const fcls = nl => nl ? { form: "at-card at-form", two: "at-two", field: "at-field", btn: "at-big", note: "at-note" } : { form: "qa-form", two: "two", field: "field", btn: "btn sm", note: "fine" };
const fHead = (nl, title) => nl ? `<div class="at-cardhead"><b>${esc(title)}</b><button type="button" class="at-linky" data-atform="">Cancel</button></div>` : "";
const fTick = (nl, attrs, label) => nl ? `<label class="at-tick"><input type="checkbox" ${attrs}><span>${esc(label)}</span></label>`
  : `<label class="fine" style="display:flex;gap:8px;align-items:center;justify-content:flex-start;margin:4px 0 8px"><input type="checkbox" ${attrs} style="width:auto;flex:none;margin:0"><span>${esc(label)}</span></label>`;
function tireAddForm(c, nl) {
  const k = fcls(nl), size = c.facts && typeof c.facts === "object" && typeof c.facts.tire === "string" ? c.facts.tire : "", none = !tireSets(c).some(x => x.id === c.tireOn);
  return `<form class="${k.form}" data-atire="${esc(c.id)}">${fHead(nl, "Add a Tire Set")}<input name="name" list="aTireNames" maxlength="40" placeholder="Name, e.g. All-season or Winter" aria-label="Name of the set">
    <datalist id="aTireNames">${["All-season", "Winter", "Summer", "All-terrain"].map(x => `<option value="${x}">`).join("")}</datalist>
    <div class="${k.two}"><input name="brand" maxlength="40" placeholder="Brand (optional)" aria-label="Brand"><input name="size" maxlength="30" placeholder="Size, e.g. 225/65R17" aria-label="Tire size" value="${esc(size)}"></div>
    <div class="${k.two}"><label class="${k.field}">Went on <input type="date" name="date" value="${today()}"></label><label class="${k.field}">Miles then <input name="miles" inputmode="numeric" value="${c.miles != null ? esc(c.miles) : ""}"></label></div>
    ${fTick(nl, `name="on"${none ? " checked" : ""}`, "On the car now")}<button class="${k.btn}">Add set</button></form>`;
}
// A tread reading or a rotation for one set; a tread form also lists that set's readings, so a wrong one can go.
function tireForm(c, x, kind, nl) {
  const k = fcls(nl), t = today();
  if (kind === "rot") return `<form class="${k.form}" data-arot="${esc(c.id)}:${esc(x.id)}">${fHead(nl, "Log a Rotation")}<div class="${k.two}"><label class="${k.field}">Date <input type="date" name="date" value="${t}"></label><label class="${k.field}">Miles <input name="miles" inputmode="numeric" value="${c.miles != null ? esc(c.miles) : ""}"></label></div>
    <div class="${k.two}"><input name="cost" inputmode="decimal" placeholder="Cost $ (optional)" aria-label="Cost"><input name="note" maxlength="120" placeholder="Shop (optional)" aria-label="Shop"></div>
    <p class="${k.note}" style="margin:2px 0">It goes in your service log as a Tire rotation, so the next one is worked out from it.</p><button class="${k.btn}">Log rotation</button></form>`;
  const s = tireStats(c, x, t);
  return `<form class="${k.form}" data-atread="${esc(c.id)}:${esc(x.id)}">${fHead(nl, "Tread Reading")}<div class="${k.two}"><label class="${k.field}">Tread, in 32nds <input name="depth" inputmode="decimal" placeholder="e.g. 6" autocomplete="off"></label><label class="${k.field}">Date <input type="date" name="date" value="${t}"></label></div>
    <p class="${k.note}" style="margin:2px 0">New tires are about 10/32. At ${TIRE_LOW}/32 it's time to shop; 2/32 is the legal limit in most states.</p><button class="${k.btn}">Save reading</button></form>
    ${s.reads.slice().reverse().map(r => nl ? `<div class="at-hist"><span class="grow"><b>${treadTxt(r.depth)}/32</b><small>${aDate(r.date)}</small></span><button class="at-xb" data-adel="tread:${esc(x.id)}/${esc(r.id)}" aria-label="Remove this reading">${AI.x}</button></div>`
      : `<div class="row"><span class="ci">📏</span><div class="grow">${treadTxt(r.depth)}/32<span class="sub">${aDate(r.date)}</span></div><button class="icon-btn" data-adel="tread:${esc(x.id)}/${esc(r.id)}" aria-label="Remove this reading">✕</button></div>`).join("")}`;
}
// Classic look: the car's Tires tab.
function tiresPane(c) {
  const t = today(), rot = serviceDue(c, "rotate", t), sets = tireSets(c).slice().sort((a, b) => (b.id === c.tireOn) - (a.id === c.tireOn));
  const row = x => { const s = tireStats(c, x, t), open = AUTO_TIREFORM && AUTO_TIREFORM.endsWith(":" + x.id) ? AUTO_TIREFORM.split(":")[0] : "";
    return `<div class="row"><span class="ci">🛞</span><div class="grow"><b>${esc(x.name)}</b><span class="sub">${esc([s.on ? "On the car" : "Off the car", x.brand, x.size].filter(Boolean).join(" · "))}</span>
        <span class="sub">${aIsDay(x.date) ? `Went on ${aDate(x.date)}${x.miles != null ? ` at ${miles(x.miles)} mi` : ""} · ` : ""}${miles(s.driven)} mi so far</span>
        <span class="sub">${s.depth != null ? `Tread ${treadTxt(s.depth)}/32 (${aDate(s.last.date)})` : "No tread reading yet"} · replace at ${TIRE_LOW}/32${s.by ? ` or by ${aDate(s.by)}` : ""}</span>
        <span class="sub">${s.rots.length ? `Rotated ${s.rots.length} time${s.rots.length === 1 ? "" : "s"}, last ${aDate(s.rots[0].date)}` : "No rotation logged"}${s.on && rot.logged && isFinite(rot.days) ? ` · next ${dueWords(rot)}` : ""}</span>
        ${s.warn ? `<span class="sub">⚠️ ${esc(tireWarn(s))}</span>` : ""}</div>${s.warn ? `<span class="pill late">Replace</span>` : ""}<button class="icon-btn" data-adel="tire:${esc(x.id)}" aria-label="Remove ${esc(x.name)}">✕</button></div>
      <div class="foot-actions" style="margin:2px 0 10px"><button class="btn sm ghost" data-atireform="read:${esc(x.id)}">Tread reading</button>${s.on ? `<button class="btn sm ghost" data-atireform="rot:${esc(x.id)}">Rotated</button>` : `<button class="btn sm ghost" data-atireon="${esc(x.id)}">Put on the car</button>`}</div>
      ${open ? tireForm(c, x, open, false) : ""}`; };
  return `${sets.length ? sets.map(row).join("") : `<p class="fine" style="margin-top:0">Keep each set of tires: when they went on, the miles on them, tread readings and rotations. A warning shows at ${TIRE_LOW}/32 or 6 years.</p>`}
    <p class="sub" style="margin:12px 0 4px"><b>＋ Add a set</b></p>${tireAddForm(c, false)}
    <p class="fine">Rotations are your Tire rotation service: log one here or under Service, it counts in both places.</p>`;
}
// The forecast's "miles a month": asked once when the log is too thin, then shown with a way to change it.
function monthAsk(c, F, nl) {
  const k = fcls(nl);
  if (F.from === "you") return `<p class="${k.note}" style="margin:4px 0">Using the ${miles(F.perMonth)} miles a month you told us, until your log has a few weeks of miles. <button class="${nl ? "at-chipb" : "btn sm ghost"}" data-amonthclear="${esc(c.id)}">Change</button></p>`;
  if (F.from !== "typical") return "";
  return `<form class="${k.form}" data-amonth="${esc(c.id)}"><p class="${k.note}" style="margin:0 0 6px">Not enough miles logged yet to tell how much you drive. About how many miles a month?</p>
    <div class="${k.two}"><input name="mm" inputmode="numeric" placeholder="e.g. 1,000" aria-label="Miles you drive a month"><button class="${nl ? "at-ghost" : "btn sm ghost"}">Save</button></div></form>`;
}
// "add a cost": what the owner paid last time goes on that last service, so the forecast's price is always their own.
function costForm(c, key, nl) {
  const k = fcls(nl), last = serviceDue(c, key, today()).last;
  return `<form class="${nl ? "at-form at-costform" : "qa-form"}" data-asvccost="${esc(c.id)}:${esc(key)}"><p class="${k.note}" style="margin:0 0 6px">What did you pay for your last ${esc(svc(key)[2].toLowerCase())}${last && aIsDay(last.date) ? ` (${aDate(last.date)})` : ""}? It goes on that service in your history.</p>
    <div class="${k.two}"><input name="cost" inputmode="decimal" placeholder="Cost $" aria-label="What you paid"><button class="${nl ? "at-ghost" : "btn sm"}">Save</button></div></form>`;
}
// Classic look: on the car's Overview, right under Cost to own.
function forecastHtml(c) {
  const F = maintForecast(c, today()); let mon = "";
  const rows = F.items.map(x => { const m = x.day.slice(0, 7), head = m !== mon ? `<p class="sub" style="margin:10px 0 4px"><b>${esc(autoMonthName(m))}</b></p>` : "", k = `${x.key}@${x.day}`, s = svc(x.key); mon = m;
    return head + `<div class="row"><span class="ci">${s[1]}</span><div class="grow">${esc(s[2])}<span class="sub">${x.late ? "Due now" : `About ${aDate(x.day)}`}</span></div>
      ${x.cost != null ? `<span class="pill">≈ ${aMoney(x.cost)}</span>` : `<button class="btn sm ghost" data-acostfor="${esc(k)}">add a cost</button>`}</div>${AUTO_COSTFOR === k ? costForm(c, x.key, false) : ""}`; }).join("");
  return `<details class="auto-every" data-afc="1" ${AUTO_FCOPEN ? "open" : ""}><summary class="fine"><b>🗓️ Maintenance, next 12 months</b>${F.items.length ? ` · ≈ ${aMoney(F.total)}${F.unpriced ? ` + ${F.unpriced} to price` : ""}` : ""}</summary>
    <p class="fine" style="margin:6px 0">An estimate from your own records: your intervals, ${esc(fcDriving(F))}, and what you paid before.</p>
    ${monthAsk(c, F, false)}${rows || `<p class="fine">Log a service and the next 12 months fill in by themselves.</p>`}
    ${F.items.length ? `<div class="row"><div class="grow"><b>≈ ${aMoney(F.total)} in the next 12 months</b>${F.unpriced ? `<span class="sub">${F.unpriced} without a cost yet - add what you paid last time</span>` : ""}</div></div>` : ""}
    ${F.never.length ? `<p class="fine">Not on here until you log it once: ${esc(F.never.map(k => svc(k)[2]).join(", "))}.</p>` : ""}</details>`;
}
// Seller Packet photos: the cover, then up to 6 receipt / before / after photos, newest first, from this phone's photo store.
async function packetPics(c) {
  const get = id => photoGet(id).catch(() => "");
  const cover = c.cover ? await get(c.cover) : "";
  const pick = c.photos.filter(p => p && ["receipt", "before", "after"].includes(p.tag) && p.id !== c.cover).slice(-6).reverse();
  const pics = await Promise.all(pick.map(async p => ({ src: await get(p.id), tag: p.tag, cap: String(p.cap || "").slice(0, 80), date: p.date })));
  return { cover, pics: pics.filter(p => p.src) };
}
// The window opens on the tap (so the phone allows it), then fills once the photos are read. Print / Share -> Save as PDF, like the build sheet.
// Where the phone can't print (the Play apps), the same packet goes out as words through Share: packetText.
function packetText(c, withVin) {
  const name = [c.year, c.make, c.model].filter(Boolean).join(" ") || carName(c), L = [`🚗 ${name} - service history`, [c.trim, c.engine, c.body].filter(Boolean).join(" · ")], f = fuelStats(c);
  if (c.miles != null) L.push(`Miles: ${miles(c.miles)}`);
  if (withVin && c.vin) L.push(`VIN: ${c.vin}`);
  if (f.mpg) L.push(`Average MPG (owner's log): ${f.mpg.toFixed(1)}`);
  const done = c.services.slice().sort((a, b) => b.date.localeCompare(a.date)), spent = done.reduce((n, s) => n + (Number(s.cost) > 0 ? Number(s.cost) : 0), 0);
  if (done.length) { L.push("", "Service history:"); done.forEach(s => L.push(`- ${aDate(s.date)}: ${svc(s.kind)[2]}${[s.miles != null ? `${miles(s.miles)} mi` : "", s.note || "", Number(s.cost) > 0 ? money(s.cost) : ""].filter(Boolean).map(x => ` · ${x}`).join("")}`)); if (spent) L.push(`Total logged: ${money(spent)}`); }
  if (c.papers.length) { L.push("", "Papers:"); c.papers.slice().sort((a, b) => String(a.expires || "9999").localeCompare(String(b.expires || "9999"))).forEach(x => L.push(`- ${paper(x.kind)[2]}${aIsDay(x.paid) ? ` · paid ${aDate(x.paid)}` : ""}${aIsDay(x.expires) ? ` · good to ${aDate(x.expires)}` : ""}`)); }
  const inst = c.extras.filter(x => x.status === "installed");
  if (inst.length) { L.push("", "Extras & upgrades:"); inst.forEach(x => L.push(`- ${x.name}${aIsDay(x.date) ? ` (${aDate(x.date)})` : ""}`)); }
  if (c.recalls && c.recalls.list.length) L.push("", `Safety recalls: ${c.recalls.list.length} for this model (NHTSA, checked ${aDate(c.recalls.at)}), ${c.recalls.list.filter(r => c.recallDone[r.id]).length} marked fixed by the owner.`);
  L.push("", `Owner-entered records, kept with Auto Hub by Marvel Corp · ${aDate(today())}`);
  return L.filter((x, i, a) => !(x === "" && a[i - 1] === "")).join("\n").trim();
}
async function openPacket(c, withVin) {
  if (!CAN_PRINT) { shareText(`${[c.year, c.make, c.model].filter(Boolean).join(" ") || carName(c)} - service history`, packetText(c, withVin), "📋 Seller packet copied"); return; }
  const w = window.open("", "_blank"); if (!w) { toast("Allow pop-ups for this page to save the PDF"); return; }
  try { w.document.write("<p style='font:16px sans-serif;padding:24px'>Getting your seller packet ready…</p>"); } catch (e) { /* it still fills below */ }
  let pk = { cover: "", pics: [] };
  try { pk = await packetPics(c); } catch (e) { /* the packet still works without pictures */ }
  w.document.open(); w.document.write(buildSheetHtml(c, withVin, pk)); w.document.close(); w.focus(); setTimeout(() => { try { w.print(); } catch (e) { /* the page can still be saved */ } }, 500);
}

// ------------------------------------------------------------ v1.40 photos (IndexedDB on this phone; S keeps only the list)
const PHOTO_TAGS = [["car", "🚗", "The car"], ["before", "⏪", "Before"], ["after", "⏩", "After"], ["receipt", "🧾", "Receipt"], ["paper", "📄", "Paper"], ["damage", "💥", "Damage"], ["other", "📷", "Other"]];
const ptag = k => PHOTO_TAGS.find(x => x[0] === k) || PHOTO_TAGS[PHOTO_TAGS.length - 1];
const PHOTO_CACHE = {};
function photoDb() {
  return new Promise((ok, no) => { const r = indexedDB.open("autohub.photos", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("p", { keyPath: "id" }); r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); }; r.onerror = () => no(r.error); });   // v1.58: let Erase delete it
}
async function photoTx(mode, fn) {
  const db = await photoDb();
  return new Promise((ok, no) => { const tx = db.transaction("p", mode), req = fn(tx.objectStore("p")); tx.oncomplete = () => ok(req && req.result); tx.onerror = () => no(tx.error); });
}
const photoPut = (id, data) => { PHOTO_CACHE[id] = data; return photoTx("readwrite", st => st.put({ id, data })); };
const photoDel = id => { delete PHOTO_CACHE[id]; return photoTx("readwrite", st => st.delete(id)); };
async function photoGet(id) { if (PHOTO_CACHE[id]) return PHOTO_CACHE[id]; const r = await photoTx("readonly", st => st.get(id)); return r ? (PHOTO_CACHE[id] = r.data) : ""; }
// A phone photo made small enough to keep (JPEG, longest side `max` px). -> data: URL
async function shrinkPhoto(file, max) {
  const bmp = await createImageBitmap(file), k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const cv = document.createElement("canvas"); cv.width = Math.max(1, Math.round(bmp.width * k)); cv.height = Math.max(1, Math.round(bmp.height * k));
  cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height); return cv.toDataURL("image/jpeg", 0.82);
}
// Fills every <img data-aphoto> in the open sheet from the phone's photo store.
function fillPhotos() {
  document.querySelectorAll("#autoSheet img[data-aphoto]").forEach(img => photoGet(img.dataset.aphoto).then(d => { if (d) img.src = d; else img.alt = "photo missing"; }).catch(() => {}));
}
async function addPhoto(c, file, tag, cap) {
  const id = uid(), data = await shrinkPhoto(file, 1280), t = PHOTO_TAGS.some(x => x[0] === tag) ? tag : "car";
  await photoPut(id, data);
  c.photos.push({ id, tag: t, date: today(), cap: String(cap || "").trim().slice(0, 80) });
  if (!c.cover && t === "car") await setCover(c, id);
  save(); return id;
}
async function setCover(c, id) { const d = await photoGet(id); if (!d) return; c.cover = id; c.thumb = await shrinkPhoto(await (await fetch(d)).blob(), 320); }
function photosPane(c) {
  const list = c.photos.slice().reverse();
  if (AUTO_VIEW) { const p = c.photos.find(x => x.id === AUTO_VIEW);
    if (p) return `<div class="auto-view"><img data-aphoto="${p.id}" alt="${esc(p.cap || ptag(p.tag)[2])}"></div>
      <p class="sub">${ptag(p.tag)[1]} ${esc(ptag(p.tag)[2])} · ${aDate(p.date)}${p.cap ? ` · ${esc(p.cap)}` : ""}${c.cover === p.id ? " · ⭐ cover" : ""}</p>
      <div class="foot-actions"><button class="btn sm ghost" data-aview="">Back</button>${c.cover === p.id ? "" : `<button class="btn sm ghost" data-acover="${p.id}">Make it the cover</button>`}<button class="btn sm ghost" data-adel="photo:${p.id}">Remove</button></div>`;
    AUTO_VIEW = null; }
  return `<form class="qa-form" data-aphotoform="${c.id}"><div class="two"><select name="tag" aria-label="What the photo is">${PHOTO_TAGS.map(([k, i, l]) => `<option value="${k}">${i} ${l}</option>`).join("")}</select>
      <input name="cap" placeholder="Caption (optional)" aria-label="Caption"></div>
      <label class="btn sm" style="align-self:flex-start">📷 Add a photo<input type="file" accept="image/*" data-aphotoadd="${c.id}" hidden></label></form>
    ${list.length ? `<div class="auto-photos">${list.map(p => `<button class="auto-ph" data-aview="${p.id}" aria-label="${esc(ptag(p.tag)[2])} photo"><img data-aphoto="${p.id}" alt=""><span>${ptag(p.tag)[1]}${c.cover === p.id ? " ⭐" : ""}</span></button>`).join("")}</div>`
      : `<p class="fine">The car, before &amp; after an upgrade, receipts, damage after a bump - all in one place. The first photo of the car becomes its cover.</p>`}
    <p class="fine">Photos stay on this phone (they're not in the backup).</p>`;
}

// ------------------------------------------------------------ v1.40 Smart Scan (AI reads the photo -> owner checks -> saved)
const SCAN_KINDS = [["receipt", "🧾", "Service receipt"], ["fuel", "⛽", "Fill-up"], ["odometer", "📍", "Odometer"], ["paper", "📄", "Insurance / registration"], ["vin", "🔎", "VIN"], ["other", "📷", "Just keep the photo"]];
const scanBtn = carId => `<label class="btn sm ghost" style="align-self:flex-start;margin-top:8px">📷 Smart Scan<input type="file" accept="image/*" data-ascan="${carId}" hidden></label>
  <span class="fine" style="display:block">Snap an odometer, receipt, gas pump or insurance card - we read it, you check it.</span>`;
const aiMissing = what => STORE_MODE ? `${what} uses the AI helper. Turn it on in ⚙ → AI helper.` : `${what} uses the AI helper. It comes with ${proName()} - or add Hub AI Credits in ⚙.`;   // v1.57 Play app: no Pro wording
// The AI's reading, cleaned: only known kinds, real dates, sane numbers. -> fields for the review screen
function scanFields(j, carId) {
  j = j && typeof j === "object" ? j : {};
  const num = v => { const n = Number(String(v == null ? "" : v).replace(/[$,\s]/g, "")); return n > 0 ? n : ""; };   // "-5" or "abc" = blank
  const day = v => /^\d{4}-\d{2}-\d{2}$/.test(v || "") ? v : "";
  const cars = garage().cars, named = j.car ? cars.find(c => carName(c).toLowerCase() === String(j.car).toLowerCase()) : null;
  return { kind: SCAN_KINDS.some(k => k[0] === j.kind) ? j.kind : "other", car: carId || (named || cars[0] || {}).id || "", date: day(j.date) || today(),
    miles: toMiles(j.miles) || "", cost: num(j.amount), gal: num(j.gallons), service: AUTO_SERVICES.some(x => x[0] === j.service) ? j.service : "other",
    paperKind: AUTO_PAPERS.some(x => x[0] === j.paperKind) ? j.paperKind : "insurance", company: String(j.company || j.shop || "").slice(0, 60), expires: day(j.expires),
    vin: vinFromCodes([j.vin || ""]), note: String(j.note || "").slice(0, 120) };
}
async function runScan(file, carId) {
  if (!aiOn()) { toast(aiMissing("Smart Scan")); return; }
  toast("📷 Reading the photo…");
  try {
    const img = await shrinkPhoto(file, 1024), cars = garage().cars.map(c => carName(c) + (c.miles != null ? ` (${miles(c.miles)} mi)` : ""));
    const j = await aiCall("scan", "My cars: " + cars.join("; "), undefined, { image: img.split(",")[1] });
    AUTO_SCAN = { img, f: scanFields(aiJSON(j.text), carId) };
  } catch (e) { toast("Couldn't read that photo: " + e.message); return; }
  showScan();
}
function showScan() {
  const el = autoSheet(), f = AUTO_SCAN.f; AUTO_OPEN = null; el.setAttribute("aria-label", "Check the scan");
  const want = { receipt: "date miles cost service company", fuel: "date miles cost gal", odometer: "date miles", paper: "date cost paperKind company expires", vin: "vin", other: "" }[f.kind].split(" ");
  const show = (k, html) => want.includes(k) ? html : "";
  el.innerHTML = `<div class="sheet-body"><div class="grab"></div>
    <div class="sheet-head"><h2>📷 Check what we read</h2><button class="icon-btn" data-aclose="1" aria-label="Close">✕</button></div>
    <p class="fine" style="margin-top:-4px">Fix anything that's wrong, then save. Nothing is saved until you tap Save.</p>
    <img class="auto-scanimg" src="${AUTO_SCAN.img}" alt="Your photo">
    <form class="qa-form" data-ascansave="1">
      <div class="two"><select name="kind" data-ascankind="1" aria-label="What it is">${SCAN_KINDS.map(([k, i, l]) => `<option value="${k}" ${f.kind === k ? "selected" : ""}>${i} ${l}</option>`).join("")}</select>
        <select name="car" aria-label="Which car">${garage().cars.map(c => `<option value="${c.id}" ${f.car === c.id ? "selected" : ""}>${esc(carName(c))}</option>`).join("")}</select></div>
      ${show("service", `<label class="field">What was done <select name="service">${AUTO_SERVICES.map(([k, i, l]) => `<option value="${k}" ${f.service === k ? "selected" : ""}>${i} ${l}</option>`).join("")}</select></label>`)}
      ${show("paperKind", `<label class="field">Which paper <select name="paperKind">${AUTO_PAPERS.map(([k, i, l]) => `<option value="${k}" ${f.paperKind === k ? "selected" : ""}>${i} ${l}</option>`).join("")}</select></label>`)}
      <div class="hpv-row">${show("date", `<label class="field">Date <input type="date" name="date" value="${esc(f.date)}"></label>`)}${show("miles", `<label class="field">Miles <input name="miles" inputmode="numeric" value="${esc(f.miles)}"></label>`)}
        ${show("cost", `<label class="field">Total $ <input name="cost" inputmode="decimal" value="${esc(f.cost)}"></label>`)}${show("gal", `<label class="field">Gallons <input name="gal" inputmode="decimal" value="${esc(f.gal)}"></label>`)}
        ${show("expires", `<label class="field">Expires <input type="date" name="expires" value="${esc(f.expires)}"></label>`)}</div>
      ${show("company", `<input name="company" placeholder="Shop or company" value="${esc(f.company)}" aria-label="Shop or company">`)}
      ${show("vin", `<input name="vin" maxlength="17" autocapitalize="characters" placeholder="VIN" value="${esc(f.vin)}" aria-label="VIN">`)}
      <input name="note" placeholder="Note (optional)" value="${esc(f.note)}" aria-label="Note">
      <label class="fine" style="display:flex;gap:8px;align-items:center;margin:4px 0"><input type="checkbox" name="keep" style="width:auto;flex:none;margin:0" checked><span>Keep the photo with the car</span></label>
      <button class="btn">Save</button></form><p class="fine" id="autoMsg">${AUTO_MSG ? "⚠️ " + esc(AUTO_MSG) : ""}</p></div>`;
  el.classList.remove("hidden");
}
async function saveScan(data) {
  const c = carById(data.car), f = AUTO_SCAN; if (!c || !f) return;
  const num = v => { const n = Number(String(v || "").replace(/[^\d.]/g, "")); return n > 0 ? Math.round(n * 100) / 100 : 0; };
  const d = /^\d{4}-\d{2}-\d{2}$/.test(data.date || "") ? data.date : today(), m = toMiles(data.miles), kind = data.kind, note = String(data.note || "").trim().slice(0, 120);
  let tab = "photos", said = "📷 Photo kept";
  if (kind === "receipt") { const k = AUTO_SERVICES.some(s => s[0] === data.service) ? data.service : "other";
    c.services.push({ id: uid(), kind: k, date: d, miles: m, cost: num(data.cost), note: [String(data.company || "").trim(), note].filter(Boolean).join(" · ").slice(0, 120) });
    if (m != null && m > (c.miles || 0)) setMiles(c, m, d); tab = "service"; said = `${svc(k)[1]} ${svc(k)[2]} logged`; }
  else if (kind === "fuel") { const gal = num(data.gal);
    if (m == null || !gal) { AUTO_MSG = "A fill-up needs the odometer and the gallons."; autoMsgShow(); return; }
    c.fuel.push({ id: uid(), date: d, miles: m, gal, cost: num(data.cost) }); if (m > (c.miles || 0)) setMiles(c, m, d); tab = "fuel"; said = "⛽ Fill-up added"; }
  else if (kind === "odometer") { if (m == null) { AUTO_MSG = "Type the miles."; autoMsgShow(); return; } setMiles(c, m, d); tab = "overview"; said = `📍 ${miles(m)} miles`; }
  else if (kind === "paper") { const k = AUTO_PAPERS.some(x => x[0] === data.paperKind) ? data.paperKind : "other", cost = num(data.cost);
    c.papers.push({ id: uid(), kind: k, name: String(data.company || "").trim().slice(0, 60), expires: /^\d{4}-\d{2}-\d{2}$/.test(data.expires || "") ? data.expires : "", cost, paid: cost ? d : "", ref: "", note });
    tab = "papers"; said = `${paper(k)[1]} ${paper(k)[2]} saved`; }
  else if (kind === "vin") { const v = vinFromCodes([data.vin || ""]); if (!v) { AUTO_MSG = "A VIN is 17 letters and numbers."; autoMsgShow(); return; }
    c.vin = v; tab = "overview"; said = "🔎 VIN saved";
    decodeVin(v).then(x => { if (x) { ["trim", "engine", "body"].forEach(k => { if (!c[k]) c[k] = x[k]; }); save(); if (AUTO_OPEN === c.id) showCar(c.id); } }).catch(() => {}); }
  if (data.keep) { const tag = { receipt: "receipt", fuel: "receipt", paper: "paper" }[kind] || "other";
    try { const id = uid(); await photoPut(id, f.img); c.photos.push({ id, tag, date: d, cap: note || SCAN_KINDS.find(k => k[0] === kind)[2] }); } catch (e) { said += " (photo couldn't be kept)"; } }
  AUTO_SCAN = null; AUTO_MSG = ""; save(); render(); showCar(c.id, tab); toast(said);
}

// ------------------------------------------------------------ v1.40 AI Mechanic + Find a shop
const shopLink = what => `https://www.google.com/maps/search/${encodeURIComponent((what || "auto repair") + " near " + (S.city || "me"))}`;
const URGENT = { stop: ["🚨", "Stop driving it - get it checked first", "late"], soon: ["⚠️", "Get it checked soon", "soon"], watch: ["👀", "Keep an eye on it", ""] };
function mechAnswer(j) {
  j = j && typeof j === "object" ? j : {};
  const lv = v => ["high", "medium", "low"].includes(v) ? v : "medium", s = (v, n) => String(v || "").slice(0, n);
  return { urgency: URGENT[j.urgency] ? j.urgency : "soon", summary: s(j.summary, 240), check: s(j.check, 240), shop: s(j.shop, 240),
    causes: (Array.isArray(j.causes) ? j.causes : []).slice(0, 4).map(x => ({ cause: s(x.cause, 80), why: s(x.why, 140), likely: lv(x.likely), diy: ["easy", "medium", "shop"].includes(x.diy) ? x.diy : "shop", cost: s(x.cost, 30) })).filter(x => x.cause) };
}
function mechPane(c) {
  const last = c.mech[0];
  const ans = last ? (a => { const u = URGENT[a.urgency];
    return `<div class="hpv-ai"><p style="margin:0 0 6px"><span class="pill ${u[2]}">${u[0]} ${u[1]}</span></p><b>${esc(last.q)}${last.code ? ` · ${esc(last.code)}` : ""}</b>
      ${a.summary ? `<p style="margin:6px 0">${esc(a.summary)}</p>` : ""}
      ${a.causes.map(x => `<div class="row"><div class="grow"><b>${esc(x.cause)}</b><span class="sub">${esc(x.why)}</span>
        <span class="sub">${{ high: "Most likely", medium: "Possible", low: "Less likely" }[x.likely]} · ${{ easy: "easy to do yourself", medium: "doable with tools", shop: "a shop job" }[x.diy]}${x.cost ? ` · about ${esc(x.cost)}` : ""}</span></div></div>`).join("")}
      ${a.check ? `<p style="margin:6px 0"><b>Check now:</b> ${esc(a.check)}</p>` : ""}${a.shop ? `<p style="margin:6px 0"><b>See a mechanic:</b> ${esc(a.shop)}</p>` : ""}
      <p class="fine" style="margin:6px 0 0">${aDate(last.date)} · a guess from your description, not a diagnosis.</p></div>
      <div class="foot-actions"><a class="btn sm" href="${shopLink("auto repair")}" target="_blank" rel="noopener">🔧 Find a shop near me</a><button class="btn sm ghost" data-amechsave="${last.id}">Save to journal</button></div>`; })(last.a) : "";
  return `${aiOn() ? "" : `<p class="fine" style="margin-top:0">⚠️ ${esc(aiMissing("The AI Mechanic"))}</p>`}
    <form class="qa-form" data-amech="${c.id}"><textarea name="what" rows="3" placeholder="What's it doing? e.g. squeals when I brake, worse in the morning" aria-label="What the car is doing"></textarea>
      <div class="two"><input name="code" maxlength="8" autocapitalize="characters" placeholder="Trouble code (optional), e.g. P0420" aria-label="Trouble code">
        <label class="btn sm ghost">📷 ${AUTO_MECHPIC ? "Photo added ✓" : "Dash light photo"}<input type="file" accept="image/*" data-amechpic="1" hidden></label></div>
      <button class="btn sm" ${AUTO_ASKING || !aiOn() ? "disabled" : ""}>${AUTO_ASKING ? "Thinking…" : "Ask the AI Mechanic"}</button></form>
    <p class="fine">It knows this car's miles and service history. Brakes, steering, smoke, overheating or a flashing check-engine light: pull over safely and get help.</p>
    ${ans}
    ${c.mech.length > 1 ? `<p class="sub" style="margin:12px 0 4px"><b>Earlier questions</b></p>${c.mech.slice(1).map(m => `<div class="row"><span class="ci">${URGENT[m.a.urgency][0]}</span><div class="grow">${esc(m.q)}<span class="sub">${aDate(m.date)}${m.a.causes[0] ? ` · ${esc(m.a.causes[0].cause)}` : ""}</span></div></div>`).join("")}` : ""}
    ${last ? "" : `<div class="foot-actions"><a class="btn sm ghost" href="${shopLink("auto repair")}" target="_blank" rel="noopener">🔧 Find a shop near me</a></div>`}`;
}
async function askMech(c, data) {
  const q = String(data.what || "").trim().slice(0, 500), code = String(data.code || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
  if (!q && !code && !AUTO_MECHPIC) { AUTO_MSG = "Say what it's doing, or type the trouble code."; autoMsgShow(); return; }
  if (!aiOn()) { AUTO_MSG = aiMissing("The AI Mechanic"); autoMsgShow(); return; }
  AUTO_ASKING = true; AUTO_MSG = ""; showCar(c.id, "mech");
  try {
    const j = await aiCall("mech", JSON.stringify({ car: autoFacts(c, today()), whatItsDoing: q || undefined, troubleCode: code || undefined, photo: AUTO_MECHPIC ? "dashboard photo attached" : undefined }),
      undefined, AUTO_MECHPIC ? { image: AUTO_MECHPIC } : {});
    const a = mechAnswer(aiJSON(j.text));
    if (!a.causes.length && !a.summary) throw new Error("no answer came back");
    c.mech.unshift({ id: uid(), date: today(), q: q || (code ? "Trouble code" : "Dashboard light"), code, a }); c.mech = c.mech.slice(0, 6);
    AUTO_MECHPIC = ""; save();
  } catch (e) { AUTO_MSG = "The AI Mechanic couldn't answer: " + e.message; }
  AUTO_ASKING = false; if (AUTO_OPEN === c.id) showCar(c.id, "mech");
}

// ------------------------------------------------------------ v1.40 Road Trip Center: before you go
const TRIP_CHECKS = [["tires", "🛞", "Tires & pressure (and the spare)"], ["wipers", "🧽", "Wipers & washer fluid"], ["lights", "💡", "Lights & turn signals"],
  ["kit", "🧰", "Emergency kit: jumper cables, flashlight, water"], ["charge", "🔌", "Phone charger & a paper map"]];
// What the car's own log already says (oil, recalls, papers) + the owner's ticks. -> [{key, icon, text, ok, auto}]
function tripChecks(c, onDay) {
  const oil = serviceDue(c, "oil", onDay), ir = c.papers.filter(x => ["insurance", "registration"].includes(x.kind)), out = ir.filter(x => x.expires && x.expires < onDay), rc = openRecalls(c);
  return [
    { key: "oil", icon: "🛢️", auto: true, ok: oil.logged && !oil.late, text: !oil.logged ? "Oil change - not logged yet" : oil.late ? `Oil change is due (${dueWords(oil)})` : "Oil change not due" },
    { key: "recalls", icon: "⚠️", auto: true, ok: !!c.recalls && !rc.length, text: !c.recalls ? "Recalls - not checked yet" : rc.length ? `${rc.length} open recall${rc.length === 1 ? "" : "s"}` : "No open recalls" },
    { key: "papers", icon: "🪪", auto: true, ok: ir.length > 0 && !out.length, text: out.length ? `${out.map(x => paper(x.kind)[2]).join(" & ")} expired` : ir.length ? "Insurance & registration current" : "Insurance & registration - add the dates" },
    ...TRIP_CHECKS.map(([key, icon, text]) => ({ key, icon, text, ok: !!c.tripCheck[key], auto: false }))];
}
function tripCheckHtml(c) {
  const L = tripChecks(c, today()), done = L.filter(x => x.ok).length;
  return `<p class="sub" style="margin:12px 0 4px"><b>✅ Before you go</b> · ${done} of ${L.length}</p>
    ${L.map(x => `<div class="row">${x.auto ? `<span class="check" aria-hidden="true">${x.ok ? "✓" : "!"}</span>` : `<button class="check" data-atripchk="${x.key}" aria-label="Done">${x.ok ? "✓" : "○"}</button>`}<div class="grow">${x.icon} ${esc(x.text)}${x.auto ? `<span class="sub">from your log</span>` : ""}</div></div>`).join("")}
    <div class="foot-actions"><button class="btn sm ghost" data-atripreset="${c.id}">Start fresh</button></div>`;
}

// ------------------------------------------------------------ v1.40 Share & sell: picture card + listing text
function listingText(c, withVin) {
  return [`FOR SALE: ${carName(c)}${c.price ? ` - ${money(c.price).replace(/\.00$/, "")}` : ""}`, "", buildSheet(c, withVin).replace(/\n*Kept with Auto Hub by Marvel Corp$/, ""), "",
    c.services.length ? "Full service records kept - ask to see them." : "", "Message me if interested.", "", "Kept with Auto Hub by Marvel Corp"].filter((x, i, a) => !(x === "" && a[i - 1] === "")).join("\n").trim();
}
async function shareCard(c) {
  const W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d");
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#0b1f4d"); bg.addColorStop(1, "#16306e"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  let y = 0;
  const img = c.cover ? await photoGet(c.cover).catch(() => "") : "";
  if (img) { const im = new Image(); await new Promise(ok => { im.onload = ok; im.onerror = ok; im.src = img; });
    if (im.width) { const bw = W - 120, bh = 640, k = Math.max(bw / im.width, bh / im.height), sw = bw / k, sh = bh / k;
      g.save(); g.beginPath(); if (g.roundRect) g.roundRect(60, 60, bw, bh, 28); else g.rect(60, 60, bw, bh); g.clip();
      g.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, 60, 60, bw, bh); g.restore(); y = 760; } }
  if (!y) { g.font = "220px sans-serif"; g.textAlign = "center"; g.fillStyle = "#fff"; g.fillText("🚗", W / 2, 360); g.textAlign = "left"; y = 480; }
  const fit = (t, px, max) => { let s = px; do { g.font = `800 ${s}px Inter, sans-serif`; s -= 4; } while (g.measureText(t).width > max && s > 30); };
  g.fillStyle = "#fff"; fit(carName(c), 76, W - 120); g.fillText(carName(c), 60, y + 70);
  g.font = "500 38px Inter, sans-serif"; g.fillStyle = "rgba(255,255,255,.8)"; g.fillText([c.trim, c.engine].filter(Boolean).join(" · ").slice(0, 48), 60, y + 128);
  const f = fuelStats(c), stats = [[c.miles != null ? miles(c.miles) : "–", "miles"], [String(c.services.length), "services logged"], [String(c.extras.filter(x => x.status === "installed").length), "upgrades"], [f.mpg ? f.mpg.toFixed(1) : "–", "avg MPG"]];
  stats.forEach(([v, l], i) => { const x = 60 + i * 245; g.fillStyle = "rgba(255,255,255,.08)"; g.fillRect(x, y + 170, 225, 150);
    g.fillStyle = "#fff"; g.font = "800 50px Inter, sans-serif"; g.fillText(v, x + 20, y + 245); g.font = "500 28px Inter, sans-serif"; g.fillStyle = "rgba(255,255,255,.75)"; g.fillText(l, x + 20, y + 292); });
  if (c.price) { g.fillStyle = "#ffd166"; g.fillRect(60, y + 350, 560, 96); g.fillStyle = "#0b1f4d"; g.font = "800 54px Inter, sans-serif"; g.fillText(`FOR SALE ${money(c.price).replace(/\.00$/, "")}`, 84, y + 418); }
  g.fillStyle = "rgba(255,255,255,.6)"; g.font = "500 30px Inter, sans-serif"; g.fillText("Kept with Auto Hub · Marvel Corp", 60, H - 60);
  const blob = await new Promise(ok => cv.toBlob(ok, "image/png")), name = carName(c).replace(/[^A-Za-z0-9]+/g, "_") + ".png", file = new File([blob], name, { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: carName(c) }).catch(() => {}); return "shared"; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  toast("🖼️ Picture card saved"); return "saved";
}
const shareText = (title, text, done) => navigator.share ? navigator.share({ title, text }).catch(() => {})
  : navigator.clipboard ? navigator.clipboard.writeText(text).then(() => toast(done), () => toast("Couldn't copy - try again")) : null;

// ------------------------------------------------------------ add / edit a car
function showAddCar() {
  const el = autoSheet(); AUTO_OPEN = null; el.setAttribute("aria-label", "Add a car");
  el.innerHTML = `<div class="sheet-body"><div class="grab"></div>
    <div class="sheet-head"><h2>＋ Add a car</h2><button class="icon-btn" data-aclose="1" aria-label="Close">✕</button></div>
    ${autoCanAdd() ? `<form class="qa-form" data-anewcar="1">${carFormFields()}<button class="btn">Add car</button></form>`
      : STORE_MODE ? `<p>${esc(storeLock(`More than ${AUTO_FREE_WORDS}`))}</p>`   // v1.57 Play app: no Pro wording
      : `<p>Auto Hub free keeps <b>${AUTO_FREE_WORDS}</b>. ${esc(PLAN.AUTO_NAME)} (${esc(PLAN.AUTO_MONTHLY)}, 30 days free) keeps every car you own.</p>
         ${PLAN.AUTO_CHECKOUT_URL ? `<a class="btn" href="${esc(PLAN.AUTO_CHECKOUT_URL)}" target="_blank" rel="noopener">Start 30 days free</a>` : `<p class="fine">Coming soon.</p>`}`}
    <p class="fine" id="autoMsg">${AUTO_MSG ? "⚠️ " + esc(AUTO_MSG) : ""}</p></div>`;
  el.classList.remove("hidden");
}
// Shows AUTO_MSG under the open form without redrawing it (what was typed stays).
function autoMsgShow() { const el = document.getElementById("autoMsg"); if (el) el.textContent = AUTO_MSG ? "⚠️ " + AUTO_MSG : ""; }
// Reads the car form; a 17-character VIN fills what the owner left blank. -> car fields or null (AUTO_MSG says why)
async function carFromForm(data) {
  const vin = String(data.vin || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  const out = { vin, year: String(data.year || "").trim(), make: titleCase(String(data.make || "").trim()), model: String(data.model || "").trim(),
    nick: String(data.nick || "").trim().slice(0, 40), miles: toMiles(data.miles) };
  if (vin && vin.length !== 17) { AUTO_MSG = "A VIN is 17 letters and numbers. Check it, or leave it blank and type the year, make and model."; return null; }
  if (vin) { try { const d = await decodeVin(vin); if (d) { ["year", "make", "model"].forEach(k => { if (!out[k]) out[k] = d[k]; }); out.trim = d.trim; out.engine = d.engine; out.body = d.body; }
      else if (!out.make) { AUTO_MSG = "That VIN didn't match a car. Check it, or type the year, make and model."; return null; } }
    catch (e) { if (!out.make) { AUTO_MSG = "Couldn't reach the VIN lookup. Type the year, make and model instead."; return null; } } }
  if (!/^(19|20)\d\d$/.test(out.year) || !out.make || !out.model) { AUTO_MSG = "Add the year, make and model (or a VIN)."; return null; }
  out.make = out.make.slice(0, 30); out.model = out.model.slice(0, 40); AUTO_MSG = ""; return out;
}
function newCar(f) {
  const c = { id: uid(), vin: f.vin, year: f.year, make: f.make, model: f.model, trim: f.trim || "", engine: f.engine || "", body: f.body || "", nick: f.nick,
    miles: null, services: [], fuel: [], odo: [], papers: [], extras: [], notes: [], recallDone: {}, added: today() };
  setMiles(c, f.miles, today()); return c;
}

// ------------------------------------------------------------ events (ui.js calls these first)
function autoClick(ds) {
  if (MODE !== "auto") return false;
  if (ds.acar) { AUTO_MSG = ""; showCar(ds.acar, ds.atabgo || "overview"); return true; }
  if (ds.aclose) { hideAutoSheet(); render(); return true; }
  if (ds.aherocar) { AUTO_HERO = ds.aherocar; render(); return true; }   // v1.44 which car is the hero
  if (ds.atab) { AUTO_TAB = ds.atab; AUTO_MSG = ""; AUTO_VIEW = null; AUTO_TIREFORM = null; AUTO_COSTFOR = null; if (AUTO_OPEN) showCar(AUTO_OPEN); return true; }
  if (ds.aview !== undefined && AUTO_OPEN) { AUTO_VIEW = ds.aview || null; showCar(AUTO_OPEN, "photos"); return true; }   // v1.40
  if (ds.acover && AUTO_OPEN) { const c = carById(AUTO_OPEN); if (!c) return true;
    setCover(c, ds.acover).then(() => { save(); render(); showCar(c.id, "photos"); toast("⭐ New cover photo"); }); return true; }
  if (ds.atripchk && AUTO_OPEN) { const c = carById(AUTO_OPEN); if (!c) return true; c.tripCheck[ds.atripchk] = !c.tripCheck[ds.atripchk];
    if (!c.tripCheck[ds.atripchk]) delete c.tripCheck[ds.atripchk]; AUTO_TRIPOPEN = true; save(); showCar(c.id, "fuel"); return true; }
  if (ds.atripreset) { const c = carById(ds.atripreset); if (!c) return true; c.tripCheck = {}; AUTO_TRIPOPEN = true; save(); showCar(c.id, "fuel"); return true; }
  if (ds.atriplog) { const c = carById(ds.atriplog), tr = AUTO_TRIP; if (!c || !tr || tr.car !== c.id || !tr.res) return true;
    c.notes.push({ id: uid(), date: today(), text: `🛣️ Road trip: ${miles(tr.res.miles)} miles, about ${money(tr.res.cost)} in gas` });
    save(); showCar(c.id, "fuel"); toast("📖 Trip added to the journal"); return true; }
  if (ds.amechsave && AUTO_OPEN) { const c = carById(AUTO_OPEN), m = c && c.mech.find(x => x.id === ds.amechsave); if (!m) return true;
    c.notes.push({ id: uid(), date: m.date, text: `🩺 ${m.q}${m.code ? ` (${m.code})` : ""}${m.a.causes[0] ? ` - likely ${m.a.causes[0].cause}` : ""}`.slice(0, 200) });
    save(); showCar(c.id, "mech"); toast("📖 Saved to the journal"); return true; }
  if (ds.acard) { const c = carById(ds.acard); if (c) shareCard(c).catch(() => toast("Couldn't make the picture - try again")); return true; }
  if (ds.alist) { const c = carById(ds.alist); if (!c) return true; const box = document.getElementById("aVinShare");
    shareText(carName(c), listingText(c, !!(box && box.checked)), "📋 Listing copied - paste it into Marketplace, Craigslist or a car club"); return true; }
  if (ds.aaddcar) { AUTO_MSG = ""; showAddCar(); return true; }
  if (ds.arecall) { const c = carById(ds.arecall); if (c) loadRecalls(c); return true; }
  if (ds.arfix && AUTO_OPEN) { const c = carById(AUTO_OPEN); if (!c) return true; c.recallDone[ds.arfix] = !c.recallDone[ds.arfix]; if (!c.recallDone[ds.arfix]) delete c.recallDone[ds.arfix];
    save(); showCar(c.id); render(); return true; }
  if (ds.adel && AUTO_OPEN) { const c = carById(AUTO_OPEN); if (!c) return true; const [kind, id] = ds.adel.split(":");
    if (kind === "service") c.services = c.services.filter(x => x.id !== id); else if (kind === "fuel") c.fuel = c.fuel.filter(x => x.id !== id);
    else if (kind === "paper") c.papers = c.papers.filter(x => x.id !== id); else if (kind === "extra") c.extras = c.extras.filter(x => x.id !== id); else if (kind === "note") c.notes = c.notes.filter(x => x.id !== id);
    else if (kind === "tire") { c.tires = tireSets(c).filter(x => x.id !== id); if (c.tireOn === id) c.tireOn = ""; }   // 11/28 its rotations stay in the service log
    else if (kind === "tread") { const [sid, rid] = id.split("/"), x = tireSets(c).find(y => y.id === sid); if (x) x.reads = x.reads.filter(r => r.id !== rid); }   // 11/28
    else if (kind === "photo") { c.photos = c.photos.filter(x => x.id !== id); photoDel(id).catch(() => {}); AUTO_VIEW = null; if (c.cover === id) { c.cover = ""; c.thumb = ""; } }
    save(); showCar(c.id); render(); return true; }
  if (ds.arenew && AUTO_OPEN) { const c = carById(AUTO_OPEN), x = c && c.papers.find(y => y.id === ds.arenew); if (!x) return true;
    const from = x.expires && x.expires > today() ? x.expires : today(); x.expires = addMonthsDay(from, paper(x.kind)[3]); x.paid = today();
    save(); showCar(c.id, "papers"); render(); toast(`${paper(x.kind)[1]} renewed to ${aDate(x.expires)}`); return true; }
  if (ds.ainstall && AUTO_OPEN) { const c = carById(AUTO_OPEN), x = c && c.extras.find(y => y.id === ds.ainstall); if (!x) return true;
    x.status = "installed"; x.date = today(); x.miles = c.miles; save(); showCar(c.id, "extras"); render(); toast(`🔧 ${x.name} installed`); return true; }
  if (ds.asheet) { const c = carById(ds.asheet); if (!c) return true; const box = document.getElementById("aVinShare");
    shareText(carName(c), buildSheet(c, !!(box && box.checked)), "📋 Build sheet copied"); return true; }
  if (ds.apdf) { const c = carById(ds.apdf); if (!c) return true; const box = document.getElementById("aVinShare");
    const w = window.open("", "_blank");
    if (!w) { toast("Allow pop-ups for this page to save the PDF"); return true; }
    w.document.write(buildSheetHtml(c, !!(box && box.checked))); w.document.close(); w.focus(); setTimeout(() => { try { w.print(); } catch (e) { /* the page can still be saved */ } }, 400);
    return true; }
  // 11/28 (Scott: "just work your way through them") - Seller Packet, tire sets, the forecast (both looks)
  if (ds.apacket) { const c = carById(ds.apacket); if (!c) return true; const box = document.getElementById("aVinPacket"); openPacket(c, !!(box && box.checked)); return true; }
  if (ds.atireform && AUTO_OPEN) { AUTO_TIREFORM = AUTO_TIREFORM === ds.atireform ? null : ds.atireform; AUTO_MSG = ""; showCar(AUTO_OPEN, "tiresets"); return true; }
  if (ds.atireon && AUTO_OPEN) { const c = carById(AUTO_OPEN), x = c && tireSets(c).find(y => y.id === ds.atireon); if (!x) return true;
    tireSwap(c, x, today(), c.miles); AUTO_TIREFORM = null; save(); showCar(c.id, "tiresets"); render(); toast(`🛞 ${x.name} on the car`); return true; }
  if (ds.acostfor && AUTO_OPEN) { AUTO_COSTFOR = AUTO_COSTFOR === ds.acostfor ? null : ds.acostfor; AUTO_FCOPEN = true; AUTO_MSG = ""; showCar(AUTO_OPEN, AUTO_TAB); return true; }
  if (ds.amonthclear) { const c = carById(ds.amonthclear); if (!c) return true; delete c.milesMonth; AUTO_FCOPEN = true; save(); showCar(c.id, AUTO_TAB); render(); return true; }
  if (ds.aeveryreset && AUTO_OPEN) { const c = carById(AUTO_OPEN); if (!c || !c.every) return true; delete c.every[ds.aeveryreset];
    save(); showCar(c.id, "service"); render(); toast("Back to the typical interval"); return true; }
  if (ds.armcar) { const c = carById(ds.armcar); if (!c) return true;
    if (AUTO_RM !== c.id && (c.services.length || c.fuel.length)) { AUTO_RM = c.id; setTimeout(() => { if (AUTO_RM === c.id) AUTO_RM = null; }, 5000);
      toast(`${carName(c)} has ${c.services.length} services and ${c.fuel.length} fill-ups. Tap Remove again to delete it.`); return true; }
    AUTO_RM = null; c.photos.forEach(p => photoDel(p.id).catch(() => {})); garage().cars = garage().cars.filter(x => x.id !== c.id); hideAutoSheet(); save(); render(); toast(`${carName(c)} removed`); return true; }
  return false;
}
let AUTO_RM = null;
function autoSubmit(f, data) {
  if (MODE !== "auto") return false;
  const num = v => { const n = Number(String(v || "").replace(/[^\d.]/g, "")); return n > 0 ? Math.round(n * 100) / 100 : 0; };
  const day = v => /^\d{4}-\d{2}-\d{2}$/.test(v || "") ? v : today();
  if (f.dataset.autosetup) {
    (async () => { const car = await carFromForm(data); if (!car) { autoMsgShow(); return; }
      S.name = (data.name || "").trim(); S.city = (data.city || "").trim(); S.pack = "general";
      garage().cars.push(newCar(car)); save(); WXDATA = null; render(); loadWeather(); toast(`🚗 ${carName(car)} is in your garage`); })();
    return true;
  }
  if (f.dataset.anewcar) {
    (async () => { if (!autoCanAdd()) return; const car = await carFromForm(data); if (!car) { autoMsgShow(); return; }
      const c = newCar(car); garage().cars.push(c); save(); render(); showCar(c.id, "overview"); toast(`🚗 ${carName(c)} added`); })();
    return true;
  }
  if (f.dataset.aedit) { const c = carById(f.dataset.aedit); if (!c) return true;
    (async () => { const car = await carFromForm({ ...data, miles: c.miles }); if (!car) { autoMsgShow(); return; }
      const changed = car.make !== c.make || car.model !== c.model || car.year !== c.year;
      Object.assign(c, { vin: car.vin, year: car.year, make: car.make, model: car.model, nick: car.nick }, car.trim ? { trim: car.trim, engine: car.engine, body: car.body } : {});
      if (changed) c.recalls = null;
      if (typeof atColorFromForm === "function") atColorFromForm(c, data);   // 12/11 the new look's Color box (autotiles2.js), only on a save that went through
      save(); showCar(c.id); render(); toast("Saved ✓"); })();
    return true; }
  if (f.dataset.amiles) { const c = carById(f.dataset.amiles), m = toMiles(data.miles); if (!c || m == null) return true;
    setMiles(c, m, today()); save(); showCar(c.id); render(); toast(`📍 ${miles(m)} miles`); return true; }
  if (f.dataset.aservice) { const c = carById(f.dataset.aservice); if (!c) return true;
    const kind = AUTO_SERVICES.some(s => s[0] === data.kind) ? data.kind : "other", m = toMiles(data.miles), d = day(data.date);
    c.services.push({ id: uid(), kind, date: d, miles: m, cost: num(data.cost), note: String(data.note || "").trim().slice(0, 120) });
    if (m != null && m > (c.miles || 0)) setMiles(c, m, d);
    save(); showCar(c.id, "service"); render(); toast(`${svc(kind)[1]} ${svc(kind)[2]} logged`); return true; }
  if (f.dataset.apaper) { const c = carById(f.dataset.apaper); if (!c) return true;
    const kind = AUTO_PAPERS.some(x => x[0] === data.kind) ? data.kind : "other", exp = /^\d{4}-\d{2}-\d{2}$/.test(data.expires || "") ? data.expires : "";
    c.papers.push({ id: uid(), kind, name: String(data.name || "").trim().slice(0, 60), expires: exp, cost: num(data.cost), paid: num(data.cost) ? today() : "",
      ref: String(data.ref || "").trim().slice(0, 40), note: String(data.note || "").trim().slice(0, 120) });
    save(); showCar(c.id, "papers"); render(); toast(`${paper(kind)[1]} ${paper(kind)[2]} saved`); return true; }
  if (f.dataset.aextra) { const c = carById(f.dataset.aextra), name = String(data.name || "").trim(); if (!c || !name) return true;
    const status = data.status === "wish" ? "wish" : "installed";
    c.extras.push({ id: uid(), name: name.slice(0, 80), cat: AUTO_EXTRA_CATS.some(x => x[0] === data.cat) ? data.cat : "other", cost: num(data.cost), status,
      date: status === "installed" ? today() : "", miles: status === "installed" ? c.miles : null, note: String(data.note || "").trim().slice(0, 120) });
    save(); showCar(c.id, "extras"); render(); toast(`🔧 ${name} ${status === "wish" ? (typeof atOn === "function" && atOn() ? "saved" : "on the wishlist") : "added"}`); return true; }   // 12/11 the new look calls it Saved
  if (f.dataset.avalue) { const c = carById(f.dataset.avalue); if (!c) return true; const paid = num(data.paid);
    if (!paid || !/^\d{4}-\d{2}-\d{2}$/.test(data.boughtOn || "")) { AUTO_MSG = "Add what you paid and the day you bought it."; autoMsgShow(); return true; }
    c.paid = paid; c.boughtOn = data.boughtOn; AUTO_MSG = ""; save(); showCar(c.id); render(); toast("💲 Value worked out"); return true; }
  if (f.dataset.aevery) { const c = carById(f.dataset.aevery); if (!c) return true;
    const kind = AUTO_SERVICES.some(s => s[0] === data.kind && s[0] !== "other") ? data.kind : null, mi = toMiles(data.mi) || 0, mo = Math.min(240, Math.round(num(data.mo)));
    if (!kind || (!mi && !mo)) { AUTO_MSG = "Type miles, months or both."; autoMsgShow(); return true; }
    c.every = c.every && typeof c.every === "object" ? c.every : {}; c.every[kind] = [mi, mo]; AUTO_MSG = "";
    save(); showCar(c.id, "service"); render(); toast(`${svc(kind)[1]} ${svc(kind)[2]}: every ${mi ? miles(mi) + " mi" : ""}${mi && mo ? " or " : ""}${mo ? mo + " months" : ""}`); return true; }
  if (f.dataset.anote) { const c = carById(f.dataset.anote), text = String(data.text || "").trim(); if (!c || !text) return true;
    c.notes.push({ id: uid(), date: day(data.date), text: text.slice(0, 200) }); save(); showCar(c.id, "journal"); render(); toast("📖 Added to the journal"); return true; }
  if (f.dataset.aprice) { const c = carById(f.dataset.aprice); if (!c) return true; c.price = num(data.price) || 0;   // v1.40
    save(); showCar(c.id); toast(c.price ? `💲 Asking ${money(c.price).replace(/\.00$/, "")}` : "Price cleared"); return true; }
  // 11/28 (Scott: "just work your way through them") - tire sets, and the forecast's "miles a month" and "add a cost" (both looks)
  if (f.dataset.atire) { const c = carById(f.dataset.atire), name = String(data.name || "").trim().slice(0, 40); if (!c) return true;
    if (!name) { AUTO_MSG = "Give the set a name, e.g. All-season or Winter."; autoMsgShow(); return true; }
    const d = day(data.date), m = toMiles(data.miles), x = { id: uid(), name, brand: String(data.brand || "").trim().slice(0, 40), size: String(data.size || "").trim().slice(0, 30), date: d, miles: m, stints: [], reads: [] };
    tireSets(c); if (data.on) tireSwap(c, x, d, m != null ? m : c.miles); c.tires.push(x);
    if (m != null && m > (c.miles || 0)) setMiles(c, m, d);
    AUTO_MSG = ""; save(); showCar(c.id, "tiresets"); render(); toast(`🛞 ${name} added${data.on ? ", on the car" : ""}`); return true; }
  if (f.dataset.atread) { const [cid, sid] = f.dataset.atread.split(":"), c = carById(cid), x = c && tireSets(c).find(y => y.id === sid); if (!x) return true;
    const raw = String(data.depth || "").trim().replace(/\s*\/\s*32\s*$/, ""), n = Number(raw);
    if (!/^\d+(\.\d+)?$/.test(raw) || n > 20) { AUTO_MSG = "Type the tread in 32nds of an inch, e.g. 6."; autoMsgShow(); return true; }
    x.reads.push({ id: uid(), date: day(data.date), depth: Math.round(n * 10) / 10 }); AUTO_TIREFORM = null; AUTO_MSG = "";
    save(); showCar(c.id, "tiresets"); render(); toast(n <= TIRE_LOW ? `⚠️ ${treadTxt(n)}/32 - time for new tires` : `🛞 ${treadTxt(n)}/32 saved`); return true; }
  if (f.dataset.arot) { const [cid, sid] = f.dataset.arot.split(":"), c = carById(cid), x = c && tireSets(c).find(y => y.id === sid); if (!x) return true;
    const m = toMiles(data.miles), d = day(data.date);
    c.services.push({ id: uid(), kind: "rotate", date: d, miles: m, cost: num(data.cost), note: String(data.note || "").trim().slice(0, 120), tire: x.id });   // one record: the service AND the set's rotation
    if (m != null && m > (c.miles || 0)) setMiles(c, m, d);
    AUTO_TIREFORM = null; AUTO_MSG = ""; save(); showCar(c.id, "tiresets"); render(); toast("🔄 Rotation logged - it counts as your Tire rotation service too"); return true; }
  if (f.dataset.amonth) { const c = carById(f.dataset.amonth), n = toMiles(data.mm); if (!c) return true;
    if (!(n > 0 && n <= 20000)) { AUTO_MSG = "Type about how many miles you drive a month, e.g. 1000."; autoMsgShow(); return true; }
    c.milesMonth = n; AUTO_FCOPEN = true; AUTO_MSG = ""; save(); showCar(c.id, AUTO_TAB); render(); toast(`🗓️ ${miles(n)} miles a month, saved`); return true; }
  if (f.dataset.asvccost) { const [cid, key] = f.dataset.asvccost.split(":"), c = carById(cid), last = c && serviceDue(c, key, today()).last, cost = num(data.cost); if (!last) return true;
    if (!cost) { AUTO_MSG = "Type what you paid, e.g. 80."; autoMsgShow(); return true; }
    last.cost = cost; AUTO_COSTFOR = null; AUTO_FCOPEN = true; AUTO_MSG = ""; save(); showCar(c.id, AUTO_TAB); render(); toast(`${svc(key)[1]} ${svc(key)[2]}: ${money(cost)} added`); return true; }
  if (f.dataset.amech) { const c = carById(f.dataset.amech); if (c && !AUTO_ASKING) askMech(c, data); return true; }
  if (f.dataset.ascansave) { saveScan(data); return true; }
  if (f.dataset.aphotoform) return true;
  if (f.dataset.atrip) { const c = carById(f.dataset.atrip); if (!c) return true; AUTO_TRIPOPEN = true;
    const st = fuelStats(c), mpg = st.mpg || num(data.mpg), oneWay = toMiles(data.miles) || 0, price = num(data.price), round = !!data.round;
    const res = tripCost(oneWay, price, mpg, round);
    if (!res) { AUTO_MSG = "Add the miles, the gas price" + (st.mpg ? "." : " and the MPG."); autoMsgShow(); return true; }
    garage().gas = price; AUTO_TRIP = { car: c.id, oneWay, price, mpg, round, res }; AUTO_MSG = "";
    save(); showCar(c.id, "fuel"); return true; }
  if (f.dataset.afuel) { const c = carById(f.dataset.afuel), m = toMiles(data.miles), gal = num(data.gal); if (!c) return true;
    if (m == null || !gal) { AUTO_MSG = "Add the odometer and the gallons."; autoMsgShow(); return true; }
    const d = day(data.date); c.fuel.push({ id: uid(), date: d, miles: m, gal, cost: num(data.cost) });
    if (m > (c.miles || 0)) setMiles(c, m, d);
    AUTO_MSG = ""; save(); showCar(c.id, "fuel"); render(); toast("⛽ Fill-up added"); return true; }
  return false;
}

// VIN barcode on the door-jamb sticker / windshield (Code 39 or Data Matrix). Only offered where the browser has
// BarcodeDetector (Android Chrome); the photo is read on the phone and never sent anywhere.
document.addEventListener("change", async e => {
  const t = e.target; if (MODE !== "auto" || !t || !t.dataset || !t.dataset.avinscan || !t.files || !t.files[0]) return;
  const form = t.closest("form"), box = form && form.querySelector("[name=vin]");
  try {
    const bmp = await createImageBitmap(t.files[0]);
    const found = await new BarcodeDetector({ formats: ["code_39", "code_128", "data_matrix", "qr_code", "pdf417"] }).detect(bmp);
    const vin = vinFromCodes(found.map(x => x.rawValue));
    if (vin && box) { box.value = vin; AUTO_MSG = ""; toast(`📷 VIN ${vin} - tap Add to look it up`); } else { AUTO_MSG = "Couldn't find a VIN barcode in that photo. Get closer, or type it."; }
  } catch (err) { AUTO_MSG = "Couldn't read that photo. Type the VIN instead."; }
  t.value = ""; autoMsgShow();
});
// v1.40 photo inputs: add a photo, Smart Scan, the AI Mechanic's dash-light photo; the scan review's kind picker.
document.addEventListener("change", async e => {
  const t = e.target; if (MODE !== "auto" || !t || !t.dataset) return;
  if (t.dataset.ascankind && AUTO_SCAN) { Object.assign(AUTO_SCAN.f, Object.fromEntries(new FormData(t.form))); AUTO_SCAN.f.kind = t.value; showScan(); return; }
  const file = t.files && t.files[0]; if (!file || t.id === "importFile") return;   // the backup file is ui.js's; emptying its box here made Load a backup file do nothing (11/04)
  try {
    if (t.dataset.aphotoadd) { const c = carById(t.dataset.aphotoadd), form = t.closest("form"); if (!c) return;
      await addPhoto(c, file, form && form.tag.value, form && form.cap.value); render(); showCar(c.id, "photos"); toast("📷 Photo added"); }
    else if (t.dataset.ascan !== undefined) await runScan(file, t.dataset.ascan);
    else if (t.dataset.amechpic) { AUTO_MECHPIC = (await shrinkPhoto(file, 1024)).split(",")[1]; const l = t.closest("label"); if (l && l.firstChild) l.firstChild.textContent = "📷 Photo added ✓ "; }
  } catch (err) { toast("Couldn't use that photo - try another"); }
  t.value = "";
});
// A VIN barcode often carries a leading "I" (import) or extra characters; keep the 17 VIN characters (no I, O, Q).
function vinFromCodes(codes) {
  for (const raw of codes) { const m = String(raw || "").toUpperCase().replace(/[^A-Z0-9]/g, "").match(/[A-HJ-NPR-Z0-9]{17}/); if (m) return m[0]; }
  return "";
}

// v1.37 Life pulse (app.js pulseItems calls this in Auto Hub): what needs the owner now. Each line taps through to the car.
function autoPulse(add) {
  if (MODE !== "auto" || !autoSet()) return;
  const t = today();
  garage().cars.forEach(c => {
    carDue(c, t).filter(d => d.late).forEach(d => add(6, svc(d.key)[1], `${svc(d.key)[2]} is due on the ${carName(c)} (${dueWords(d)})`, null));
    c.papers.filter(x => x.expires && daysUntil(x.expires) <= 7).forEach(x => { const n = daysUntil(x.expires);
      add(n < 0 ? 12 : 8, paper(x.kind)[1], `${x.name || paper(x.kind)[2]} for the ${carName(c)} ${n < 0 ? "has expired" : n === 0 ? "expires today" : `expires ${aDate(x.expires)}`}`, null); });
    openRecalls(c).filter(r => r.park).forEach(r => add(15, "🚨", `Safety recall on the ${carName(c)}: ${r.part} - park it until the dealer fixes it`, null));
  });
}

// ------------------------------------------------------------ 11/28 (Scott: "just work your way through them") - the three screens in the new look
// autotiles.js / autotiles2.js load after this file and draw their own car screens (the look every customer has had since 11/10). These are
// Tire Sets, Maintenance Forecast and Seller Packet in that look - AUTO_TAB tiresets / forecast / packet - drawn with its own pieces (atHead,
// atRow, atPill...), and autoNewLook() below adds a way in from the car's screens. The classic look draws them in carPane instead.
const fcSub = c => { const F = maintForecast(c, today()); return F.items.length ? `≈ ${aMoney(F.total)} in the next 12 months${F.unpriced ? `, ${F.unpriced} to price` : ""}` : "Log a service to see the year ahead"; };
function autoAtTires(c) {
  const t = today(), on = AT.form || "", rot = serviceDue(c, "rotate", t), sets = tireSets(c).slice().sort((a, b) => (b.id === c.tireOn) - (a.id === c.tireOn));
  const kv = (l, v) => `<div class="at-kv"><span>${esc(l)}</span><b>${esc(v)}</b></div>`;
  const card = x => { const s = tireStats(c, x, t), open = on.endsWith(":" + x.id) ? on.split(":")[0] : "", pct = s.depth != null ? Math.max(0, Math.min(100, Math.round(s.depth * 10))) : null;
    return `<article class="at-card at-tireset"><div class="at-cardhead">${AI.tire}<b>${esc(x.name)}</b>${s.warn ? atPill("Replace", "late") : s.on ? atPill("On the Car", "ok") : atPill("Off the Car")}</div>
      ${x.brand || x.size ? `<small class="at-warline">${esc([x.brand, x.size].filter(Boolean).join(" · "))}</small>` : ""}
      ${kv("Went On", aIsDay(x.date) ? `${aDate(x.date)}${x.miles != null ? ` · ${miles(x.miles)} mi` : ""}` : "Not set")}${kv("Miles So Far", miles(s.driven))}
      ${kv("Tread", s.depth != null ? `${treadTxt(s.depth)}/32 · ${aDate(s.last.date)}` : "No reading yet")}${pct != null ? `<span class="at-bar" role="img" aria-label="Tread ${esc(treadTxt(s.depth))} of about 10 32nds"><i style="width:${pct}%"></i></span>` : ""}
      ${kv("Replace By", s.by ? `${aDate(s.by)} or ${TIRE_LOW}/32` : `${TIRE_LOW}/32`)}${kv("Rotations", s.rots.length ? `${s.rots.length} · last ${aDate(s.rots[0].date)}` : "None logged")}
      ${s.on && rot.logged && isFinite(rot.days) ? kv("Next Rotation", dueWords(rot)) : ""}${s.warn ? `<p class="at-note warn">⚠️ ${esc(tireWarn(s))}</p>` : ""}
      <div class="at-actions"><button class="at-chipb" data-atform="read:${esc(x.id)}">Tread Reading</button>${s.on ? `<button class="at-chipb" data-atform="rot:${esc(x.id)}">Rotated</button>` : `<button class="at-chipb" data-atireon="${esc(x.id)}">Put On the Car</button>`}<button class="at-xb" data-adel="tire:${esc(x.id)}" aria-label="Remove ${esc(x.name)}">${AI.x}</button></div>
      ${open ? tireForm(c, x, open, true) : ""}</article>`; };
  return atHead("Tire Sets", "tire") + atCarPick(c) + (sets.length ? sets.map(card).join("") : `<p class="at-note">Keep each set of tires: when they went on, the miles on them, tread readings and rotations. A warning shows at ${TIRE_LOW}/32 or 6 years.</p>`)
    + (on === "tires" ? tireAddForm(c, true) : atBig("Add a Tire Set", 'data-atform="tires"', "plus")) + atMsg()
    + `<p class="at-note">Rotations are your Tire rotation service: log one here or under Service, it counts in both places.</p>`;
}
function autoAtForecast(c) {
  const F = maintForecast(c, today()), on = AT.form || "", groups = [];
  F.items.forEach(x => { const m = x.day.slice(0, 7); if (!groups.length || groups[groups.length - 1].m !== m) groups.push({ m, L: [] }); groups[groups.length - 1].L.push(x); });
  const row = x => { const k = `${x.key}@${x.day}`;
    return `<div class="at-hist"><span class="at-ric">${AI[AT_SVC_IC[x.key]] || AI.wrench}</span><span class="grow"><b>${esc(svc(x.key)[2])}</b><small>${x.late ? "Due now" : `About ${aDate(x.day)}`}</small></span>${x.cost != null ? `<b class="at-amt">≈ ${aMoney(x.cost)}</b>` : `<button class="at-chipb" data-atform="cost:${esc(k)}">Add a Cost</button>`}</div>${on === `cost:${k}` ? costForm(c, x.key, true) : ""}`; };
  return atHead("Maintenance Forecast", "cal") + atCarPick(c) + `<section class="at-card glow"><small class="at-k">Next 12 Months</small><b class="at-total">${F.items.length ? `≈ ${aMoney(F.total)}` : "–"}</b>
      <p class="at-note">An estimate from your own records: your intervals, ${esc(fcDriving(F))}, and what you paid before.${F.unpriced ? ` ${F.unpriced} without a cost yet.` : ""}</p></section>
    ${monthAsk(c, F, true)}${groups.map(g => `<p class="at-seclabel">${esc(autoMonthName(g.m))}</p><section class="at-card">${g.L.map(row).join("")}</section>`).join("") || `<p class="at-note">Log a service and the next 12 months fill in by themselves.</p>`}
    ${F.never.length ? `<p class="at-note">Not on here until you log it once: ${esc(F.never.map(k => svc(k)[2]).join(", "))}.</p>` : ""}${atMsg()}`;
}
function autoAtPacket(c) {
  const photos = (c.cover ? 1 : 0) + Math.min(6, c.photos.filter(p => p && ["receipt", "before", "after"].includes(p.tag) && p.id !== c.cover).length);
  return atHead("Seller Packet", "doc") + atCarPick(c) + `<section class="at-card glow"><small class="at-k">One Page for a Buyer</small><b class="at-range">${esc([c.year, c.make, c.model].filter(Boolean).join(" ") || carName(c))}</b>
      <p class="at-note">The build sheet, every service with its shop and cost, your papers' dates, upgrades, recalls fixed${CAN_PRINT ? " and a few photos" : ""}.</p></section>
    <div class="at-stats plain"><div><b>${c.services.length}</b><small>Services</small></div><div><b>${c.papers.length}</b><small>Papers</small></div>${CAN_PRINT ? `<div><b>${photos}</b><small>Photos</small></div>` : ""}</div>
    <label class="at-tick"><input type="checkbox" id="aVinPacket"><span>Show the VIN</span></label>${atBig(CAN_PRINT ? "Make the Seller Packet" : "Share the Seller Packet", `data-apacket="${esc(c.id)}"`, CAN_PRINT ? "download" : "send")}
    <p class="at-note">${CAN_PRINT ? "Your phone's Print or Share saves it as a PDF." : "It goes out as a message you can send or save."} Policy and plate numbers never go on it, and the VIN only when you tick it.</p>${atMsg()}`;
}
// Hooks the three screens in, once everything has loaded. It only adds: each screen it wraps draws exactly as before, then a few rows after.
function autoNewLook() {
  if (autoNewLook.done || typeof atCarScreen !== "function" || typeof atOverview !== "function") return;   // the classic look only, or Hub Universe
  autoNewLook.done = true;
  const screen = atCarScreen, over = atOverview, tires = typeof atTires === "function" ? atTires : null, mine = { tiresets: autoAtTires, forecast: autoAtForecast, packet: autoAtPacket };
  const list = rows => `<div class="auto-more">${rows}</div>`;   // plain rows, spaced like the screen's own rows above them
  atCarScreen = function (c) { return mine[AUTO_TAB] ? mine[AUTO_TAB](c) : screen(c); };
  // 11/28 review: the new look ALREADY has a Records Package (the buyer PDF) and a Maintenance Calendar (12 months, priced at the last cost) in
  // autotiles2.js - so only Tire Sets (new) gets a way in here. The Seller Packet and the forecast stay the classic look's (it has neither).
  atOverview = function (c) {
    const seg = (AT.seg && AT.seg.overview) || "overview";
    return over(c) + (seg === "overview" ? `<p class="at-seclabel">More for This Car</p>${list(atRow("tire", "Tire Sets", tireSub(c), atCarGo(c, "tiresets")))}` : "");
  };
  if (tires) atTires = function (c) { return tires(c) + list(atRow("tire", "Tire Sets", tireSub(c), atCarGo(c, "tiresets"))); };   // More -> Tires & Battery
}
if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", autoNewLook);
