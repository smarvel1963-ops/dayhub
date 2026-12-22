/* SAVE AS: savings.js · LOCATION: C:/MarvelApps/dayhub/savings.js
 * SAVINGS HUB - a Hub family app (Scott's design package 12/21/2026, C:/MarvelApps/docs/new_apps/from_scott_2026-12-21/savings_hub/).
 * Its own page is C:/MarvelApps/savingshub (DH_MODE = "savings"); this file is its data, its math and what every tap does. Its pages: savingspages.js.
 * Its look: savingstiles.css. Every top-level name starts with sv / SV.
 *
 * THE RULES IT KEEPS (the design's own words, and Scott's brief):
 *   - "Recorded savings" counts ONLY what the person records: the price they would have paid minus the price they paid. An offer, a coupon, a price
 *     target that was met, a goal and a reward still pending are kept apart and never added to it. The app never claims money it can't show.
 *   - No store prices, coupons, cashback or deals from anywhere: every price in it is one the person typed (or photographed). It never reads a store.
 *   - Bills and subscriptions are the person's own entries. It never connects to a bank. "How to cancel" is their own note; it never cancels anything.
 *   - Money is kept in whole cents (no rounding drift). Dates are the phone's own day.
 *   - Everything stays on this phone (S.sv in the shared Hub storage, photos in IndexedDB "savingshub.photos"); Erase empties both.
 *   - The AI helper (💡 Ask) sees only the one thing the person chose to ask about (svContext), never the rest.
 */
"use strict";

// ------------------------------------------------------------ 1. small helpers
const svA = v => Array.isArray(v) ? v.filter(x => x && typeof x === "object" && !Array.isArray(x)) : [];
const svO = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
const svT = (v, n = 200) => String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const svTA = (v, n = 1500) => String(v == null ? "" : v).replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, n);   // notes keep their lines
const svIsD = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) && !isNaN(parseDay(String(v)).getTime());
const svCt = v => { const n = Math.round(Number(v)); return isFinite(n) && n >= 0 && n < 1e11 ? n : 0; };            // a stored amount, in cents
// What a person typed, in cents: "" = nothing typed (null), not a number = NaN. "$1,234.5" -> 123450.
function svC(v) { const s = String(v == null ? "" : v).replace(/[$,\s]/g, ""); if (!s) return null; if (!/^\d*\.?\d*$/.test(s) || s === ".") return NaN; const n = Math.round(Number(s) * 100); return isFinite(n) && n < 1e11 ? n : NaN; }
const svM = c => { const n = Math.round(Number(c) || 0), a = Math.abs(n); return `${n < 0 ? "−" : ""}$${Math.floor(a / 100).toLocaleString("en-US")}.${String(a % 100).padStart(2, "0")}`; };
const svIn = c => c == null || c === "" || !isFinite(Number(c)) ? "" : (Math.round(Number(c)) / 100).toFixed(2);   // cents -> what a box shows
const svNum = v => { const n = Number(String(v == null ? "" : v).replace(/[,\s]/g, "")); return isFinite(n) && n > 0 && n < 1e7 ? Math.round(n * 1000) / 1000 : 0; };
const SV_MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const svDay = d => svIsD(d) ? `${SV_MON[+d.slice(5, 7) - 1]} ${+d.slice(8)}, ${d.slice(0, 4)}` : "";
const svShort = d => svIsD(d) ? `${SV_MON[+d.slice(5, 7) - 1]} ${+d.slice(8)}${d.slice(0, 4) === today().slice(0, 4) ? "" : `, ${d.slice(0, 4)}`}` : "";
const svAgo = d => { if (!svIsD(d)) return ""; const n = Math.round((parseDay(today()) - parseDay(d)) / 864e5); return n <= 0 ? "today" : n === 1 ? "yesterday" : n < 60 ? `${n} days ago` : svShort(d); };
const svSay = m => { if (typeof toast === "function") toast(m); };
const svUndoSnap = () => { if (typeof snap === "function") snap(); }, svRemoved = () => { if (typeof toast === "function") toast("Removed", true); };   // Undo for 5 seconds (the engine's own Undo)
const svQ = s => String(s || "").toLowerCase().replace(/\s+/g, " ").trim();

// ------------------------------------------------------------ 2. the lists people choose from (no store, brand or website names)
const SV_CATS = ["Groceries", "Household", "Personal care", "Baby and kids", "Pets", "Clothing", "Home and garden", "Electronics", "Health", "Dining out", "Travel", "Gas", "Other"];
const SV_BILLCATS = ["Electric", "Gas and heating", "Water and trash", "Phone", "Internet and TV", "Insurance", "Rent or mortgage", "Loan or card", "Other"];
const SV_HOW = [["sale", "Sale price"], ["coupon", "Coupon"], ["compare", "Compared stores"], ["bill", "Lower bill"], ["sub", "Ended a subscription"], ["cash", "Cashback or reward"], ["disc", "Discount"], ["other", "Other"]];
const SV_EVERY = { week: ["Every week", 52, "a week"], month: ["Every month", 12, "a month"], quarter: ["Every 3 months", 4, "every 3 months"], year: ["Every year", 1, "a year"] };
const SV_ST = { active: ["Active", "ok"], review: ["Review", "warn"], ended: ["Ended", "dim"] };
// Sizes: [kind, how many of the base unit, words]. Weight compares per ounce, liquid per fluid ounce, counts per item - only like with like.
const SV_UNITS = { oz: ["w", 1, "oz"], lb: ["w", 16, "lb"], g: ["w", 0.0352739619, "g"], kg: ["w", 35.2739619, "kg"],
  floz: ["v", 1, "fl oz"], ml: ["v", 0.0338140227, "ml"], l: ["v", 33.8140227, "liter"], qt: ["v", 32, "quart"], gal: ["v", 128, "gallon"],
  ct: ["c", 1, "count"], roll: ["c", 1, "roll"], load: ["c", 1, "load"], sheet: ["c", 1, "sheet"] };
const SV_BASEW = { w: "oz", v: "fl oz", c: "each" };
// Kinds of discount to ask about - kinds, never a business. "Not a verified directory": the store's own rule decides.
const SV_DISC = [["senior", "Senior discount", "Many places take a little off for people over 55, 60 or 65. Ask before you pay; some only on certain days."],
  ["military", "Military and veterans", "Stores, restaurants and parks often have one. Bring a military or veteran ID."],
  ["student", "Student discount", "Ask with a student ID card or school email. Software, phones and travel often have one."],
  ["teacher", "Teacher discount", "School supply, book and some clothing stores ask for a school ID."],
  ["responder", "First responders and health workers", "Police, fire, EMS, nurses and doctors: ask, with your work ID."],
  ["employer", "Work perks", "Your job may have discounts on phones, gyms, tickets or insurance. Ask your boss or check the staff pages."],
  ["club", "Membership and warehouse clubs", "Worth it only if you buy enough there. Compare the yearly fee with what you would really save."],
  ["loyalty", "Store loyalty programs", "Free to join at many stores. Prices for members can be lower; check the shelf tag."]];
const SV_TIPS = [["Compare per unit, not per package: a bigger box is not always cheaper.", "grocery"], ["Record a saving only when you really paid less. Offers you didn't use don't count.", "record"],
  ["Mark a subscription Review and Savings Hub keeps it on your Alerts page until you decide.", "subs"], ["Set a price target on Price Alerts. When you see a price at or under it, you'll know.", "watch"],
  ["Keep your own note on how to cancel each subscription, so it's there when you need it.", "subs"], ["Coupons ending soon show on Alerts, and on your phone's calendar if you connect it.", "coupons"]];

// ------------------------------------------------------------ 3. this Hub's data (S.sv), cleaned every time it is read from a new S
const SV_LISTS = ["offers", "lists", "coupons", "watch", "bills", "subs", "goals", "disc", "cash", "ledger"];
let SV_OK = null;
function sv() {
  if (SV_OK && S.sv === SV_OK) return SV_OK;
  const d = svO(S.sv);
  d.set = { hi: false, tips: true, tip: 0, tipDay: "", remBills: true, remSubs: true, remCoupons: true, ...svO(d.set) };
  SV_LISTS.forEach(k => { d[k] = svA(d[k]); d[k].forEach(x => { x.id = svT(x.id, 40) || uid(); }); });
  d.lists.forEach(l => { l.items = svA(l.items); l.items.forEach(i => { i.id = svT(i.id, 40) || uid(); i.qty = Math.max(1, Math.min(999, Math.round(Number(i.qty) || 1))); }); });
  d.watch.forEach(w => { w.hist = svA(w.hist).filter(h => svIsD(h.d)); });
  d.goals.forEach(g => { g.adds = svA(g.adds).filter(a => svIsD(a.d)); g.adds.forEach(a => { a.id = svT(a.id, 40) || uid(); }); });
  S.sv = d; SV_OK = d; return d;
}
const svGet = (k, id) => sv()[k].find(x => x.id === id) || null;

// ------------------------------------------------------------ 4. the numbers (all from the person's own entries)
const svSaved = x => Math.max(0, svCt(x.ref) - svCt(x.paid));                         // one recorded saving
const svSumSaved = L => L.reduce((n, x) => n + svSaved(x), 0);
const svLedIn = p => sv().ledger.filter(x => String(x.d || "").startsWith(p));
const svYearSaved = () => svSumSaved(svLedIn(today().slice(0, 4)));
const svMonthSaved = () => svSumSaved(svLedIn(today().slice(0, 7)));
function svMonths(n = 6) {
  const t = parseDay(today()), out = [];
  for (let i = n - 1; i >= 0; i--) { const m = new Date(t.getFullYear(), t.getMonth() - i, 1), k = `${m.getFullYear()}-${pad(m.getMonth() + 1)}`; out.push({ k, label: SV_MON[m.getMonth()], v: svSumSaved(svLedIn(k)) }); }
  return out;
}
// Repeating dates: the k-th time after the first one (a month from the 31st lands on the last day of a short month, and comes back to the 31st)
function svOcc(first, every, k) {
  const x = parseDay(first);
  if (every === "week") { x.setDate(x.getDate() + 7 * k); return ymd(x); }
  const day = Number(first.slice(8)), m = x.getMonth() + k * (every === "year" ? 12 : every === "quarter" ? 3 : 1), y = x.getFullYear();
  return ymd(new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate())));
}
// The next time on or after today (a date only once when it doesn't repeat)
function svNextOf(first, every) {
  if (!svIsD(first)) return ""; const t = today(); if (!SV_EVERY[every]) return first >= t ? first : "";
  for (let k = 0; k < 2000; k++) { const d = svOcc(first, every, k); if (d >= t) return d; } return "";
}
const svPerMonth = s => Math.round(svCt(s.amt) * (SV_EVERY[s.every] || SV_EVERY.month)[1] / 12);
const svSubsMonthly = () => sv().subs.filter(s => s.st !== "ended").reduce((n, s) => n + svPerMonth(s), 0);
const svBillsMonthly = () => sv().bills.reduce((n, b) => n + (SV_EVERY[b.every] ? svPerMonth(b) : 0), 0);
const svBillChange = b => b.prev == null || b.prev === "" ? null : svCt(b.amt) - svCt(b.prev);
// Price alerts: the newest price the person saw
const svHist = w => svA(w.hist).map((h, i) => [h, i]).sort((a, b) => a[0].d < b[0].d ? -1 : a[0].d > b[0].d ? 1 : a[1] - b[1]).map(x => x[0]);
const svLast = w => { const h = svHist(w); return h.length ? h[h.length - 1] : null; };
const svHit = w => { const l = svLast(w); return !!l && svCt(w.target) > 0 && svCt(l.p) <= svCt(w.target); };
// Coupons
const svCouponSt = c => c.used ? "used" : svIsD(c.exp) && c.exp < today() ? "expired" : "saved";
const svCouponVal = c => c.kind === "pct" && svNum(c.pct) ? `${svNum(c.pct)}% off` : c.kind === "amt" && svCt(c.off) ? `${svM(c.off)} off` : svT(c.deal, 60) || "A deal";
// Goals
const svGoalHave = g => svA(g.adds).reduce((n, a) => n + svCt(a.amt), 0);
const svGoalPct = g => svCt(g.target) ? Math.min(100, Math.floor(svGoalHave(g) * 100 / svCt(g.target))) : 0;
// Offers: unit price, percent off, how old the price is
function svUnitPrice(o) { const u = SV_UNITS[o.unit], n = svNum(o.size); if (!u || !n || !svCt(o.price)) return null; return { kind: u[0], per: svCt(o.price) / (n * u[1]) }; }
const svPerWords = up => !up ? "" : `${up.per < 100 ? "$" + (up.per / 100).toFixed(3) : svM(up.per)} ${up.kind === "c" ? "each" : "per " + SV_BASEW[up.kind]}`;
const svOff = o => svCt(o.was) > svCt(o.price) && svCt(o.price) > 0 ? Math.round((1 - svCt(o.price) / svCt(o.was)) * 100) : 0;
const SV_PLURAL = { roll: "rolls", load: "loads", sheet: "sheets", liter: "liters", quart: "quarts", gallon: "gallons" };
const svSizeWords = o => { const n = svNum(o.size), u = SV_UNITS[o.unit]; return n && u ? `${n} ${n !== 1 && SV_PLURAL[u[2]] || u[2]}` : ""; };
const svOld = o => svIsD(o.seen) && o.seen < addDays(today(), -14);
// Shopping lists
const svListEst = l => l.items.reduce((n, i) => n + svCt(i.est) * (i.qty || 1), 0);
const svListPot = l => l.items.reduce((n, i) => { const o = i.offer ? svGet("offers", i.offer) : null; return n + (o && svCt(o.was) > svCt(o.price) ? (svCt(o.was) - svCt(o.price)) * (i.qty || 1) : 0); }, 0);
// Cashback
const svCashSum = st => sv().cash.filter(c => c.st === st).reduce((n, c) => n + svCt(c.amt), 0);

// What needs a look, from the person's own entries only (the Alerts page and the bell)
function svAlerts() {
  const D = sv(), t = today(), wk = addDays(t, 7), out = [];
  D.watch.filter(svHit).forEach(w => out.push({ i: "bell", t: w.t, sub: `${svM(svLast(w).p)} seen ${svShort(svLast(w).d)} · your target ${svM(w.target)}`, go: `alert:${w.id}`, b: ["Target met", "ok"] }));
  D.subs.filter(s => s.st === "review").forEach(s => out.push({ i: "repeat", t: s.t, sub: `You marked it to review · ${svM(s.amt)} ${(SV_EVERY[s.every] || SV_EVERY.month)[2]}`, go: `sub:${s.id}`, b: ["Review", "warn"] }));
  D.subs.filter(s => s.st === "active").forEach(s => { const n = svNextOf(s.next, s.every); if (n && n <= wk) out.push({ i: "repeat", t: s.t, sub: `Renews ${n === t ? "today" : svShort(n)} · ${svM(s.amt)}`, go: `sub:${s.id}`, b: ["Renews soon", "blue"] }); });
  D.bills.forEach(b => { const n = svNextOf(b.due, b.every); if (n && n <= wk) out.push({ i: "receipt", t: b.t, sub: `Due ${n === t ? "today" : svShort(n)}${svCt(b.amt) ? ` · ${svM(b.amt)}` : ""}`, go: "bills", b: ["Due soon", "warn"] }); });
  D.coupons.filter(c => svCouponSt(c) === "saved" && svIsD(c.exp) && c.exp <= wk).forEach(c => out.push({ i: "scissors", t: c.t, sub: `${svCouponVal(c)} · ends ${c.exp === t ? "today" : svShort(c.exp)}`, go: `edit:coupon|${c.id}`, b: ["Ends soon", "warn"] }));
  D.cash.filter(c => c.st === "pending" && svIsD(c.exp) && c.exp < t).forEach(c => out.push({ i: "coins", t: c.t, sub: `${svM(c.amt)} was expected by ${svShort(c.exp)} and is still pending`, go: "cashback", b: ["Check on it", "alert"] }));
  return out;
}

// ------------------------------------------------------------ 5. reminders and the calendar (the engine asks for these)
// Phone reminders (app.js reminderList): a bill 2 days before and on the day, a renewal 3 days before, a coupon 2 days before it ends.
function svReminders() {
  const D = sv(), out = []; if (!D.set.hi) return out;
  const add = (key, day, tm, title, body) => { if (!svIsD(day)) return; const at = atMs(day, tm); out.push({ key, start: at, at, title, body }); };
  if (D.set.remBills) D.bills.forEach(b => { const n = svNextOf(b.due, b.every); if (!n) return;
    add(`svb:${b.id}:${n}`, addDays(n, -2), "09:00", `🧾 ${b.t}`, `Due ${svDay(n)}${svCt(b.amt) ? `, ${svM(b.amt)}` : ""}.`); add(`svb0:${b.id}:${n}`, n, "08:00", `🧾 ${b.t} is due today`, svCt(b.amt) ? svM(b.amt) : ""); });
  if (D.set.remSubs) D.subs.filter(s => s.st !== "ended").forEach(s => { const n = svNextOf(s.next, s.every); if (n) add(`svs:${s.id}:${n}`, addDays(n, -3), "09:00", `🔁 ${s.t} renews in 3 days`, `${svM(s.amt)} on ${svDay(n)}.${s.how ? " Your note on how to cancel is in Savings Hub." : ""}`); });
  if (D.set.remCoupons) D.coupons.filter(c => svCouponSt(c) === "saved" && svIsD(c.exp)).forEach(c => add(`svc:${c.id}:${c.exp}`, addDays(c.exp, -2), "09:00", "✂️ A coupon ends soon", `${c.t}: ${svCouponVal(c)}, ends ${svDay(c.exp)}.`));
  return out;
}
// The calendar in Tools (basics.js BX_OWN.savings) and Google Calendar (basics.js bxGcalList): every bill, renewal, coupon end, goal date and reward expected.
function svDates(from, to) {
  const D = sv(), out = [], f = svIsD(from) ? from : addDays(today(), -31), e = svIsD(to) ? to : addDays(today(), 120);
  const each = (first, every, fn) => { if (!svIsD(first)) return; if (!SV_EVERY[every]) { if (first >= f && first <= e) fn(first); return; } for (let k = 0; k < 2000; k++) { const d = svOcc(first, every, k); if (d > e) break; if (d >= f) fn(d); } };
  D.bills.forEach(b => each(b.due, b.every, d => out.push({ id: `b${b.id}${d}`, d, t: `${b.t}${svCt(b.amt) ? ", " + svM(b.amt) : ""}`, i: "🧾", k: "bill", sub: "Bill due" })));
  D.subs.filter(s => s.st !== "ended").forEach(s => each(s.next, s.every, d => out.push({ id: `s${s.id}${d}`, d, t: `${s.t} renews, ${svM(s.amt)}`, i: "🔁", k: "renew", sub: "Subscription" })));
  D.coupons.filter(c => svCouponSt(c) === "saved").forEach(c => each(c.exp, "", d => out.push({ id: `c${c.id}`, d, t: `${c.t} coupon ends`, i: "✂️", k: "coupon", sub: svCouponVal(c) })));
  D.goals.filter(g => svGoalPct(g) < 100).forEach(g => each(g.by, "", d => out.push({ id: `g${g.id}`, d, t: `Goal: ${g.t}`, i: "🎯", k: "goal", sub: `${svM(svGoalHave(g))} of ${svM(g.target)}` })));
  D.cash.filter(c => c.st === "pending").forEach(c => each(c.exp, "", d => out.push({ id: `r${c.id}`, d, t: `${c.t}, ${svM(c.amt)} expected`, i: "💵", k: "reward", sub: "Reward" })));
  return out.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
}
// Google Calendar: only the next time of each (the calendar keeps one event per thing)
function svGcal() {
  const D = sv(), out = [], nx = (x, first, every) => svNextOf(first, every);
  D.bills.forEach(b => { const d = nx(b, b.due, b.every); if (d) out.push({ id: `b${b.id}`, d, t: `🧾 ${b.t}${svCt(b.amt) ? " " + svM(b.amt) : ""}` }); });
  D.subs.filter(s => s.st !== "ended").forEach(s => { const d = nx(s, s.next, s.every); if (d) out.push({ id: `s${s.id}`, d, t: `🔁 ${s.t} renews ${svM(s.amt)}` }); });
  D.coupons.filter(c => svCouponSt(c) === "saved" && svIsD(c.exp)).forEach(c => out.push({ id: `c${c.id}`, d: c.exp, t: `✂️ ${c.t} coupon ends` }));
  return out;
}

// ------------------------------------------------------------ 6. photos (a price tag, a coupon, a receipt): on this phone only, never in the backup
let SV_DB = null; const SV_URL = {};
const svDb = () => SV_DB || (SV_DB = new Promise((ok, no) => { const r = indexedDB.open("savingshub.photos", 1); r.onupgradeneeded = () => r.result.createObjectStore("photos"); r.onsuccess = () => { const db = r.result; db.onversionchange = () => { db.close(); SV_DB = null; }; ok(db); }; r.onerror = () => { SV_DB = null; no(r.error); }; }));
const svIdb = async (mode, fn) => { const db = await svDb(); return new Promise((ok, no) => { const t = db.transaction("photos", mode), r = fn(t.objectStore("photos")); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error); }); };
async function svShrink(f) {                                                     // a phone photo is 3-8 MB; 1600 px is plenty to read a price
  try { if (typeof createImageBitmap !== "function" || !/^image\/(jpeg|png|webp)/.test(f.type)) return f; const b = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(b.width, b.height)); if (k === 1 && f.size < 1.5e6) return f;
    const c = document.createElement("canvas"); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext("2d").drawImage(b, 0, 0, c.width, c.height);
    const out = await new Promise(r => c.toBlob(r, "image/jpeg", .82)); return out && out.size < f.size ? out : f; } catch (e) { return f; }
}
function svPickPhoto(kind, id) {
  const i = document.createElement("input"); i.type = "file"; i.accept = "image/*"; i.hidden = true; document.body.appendChild(i);
  i.onchange = async () => {
    const f = i.files && i.files[0]; i.remove(); if (!f) return; if (!/^image\//.test(f.type || "image/")) return svSay("Pick a photo.");
    const rec = id ? svGet(SV_KIND[kind].list, id) : null; if (id && !rec) return; const blob = await svShrink(f); if (blob.size > 15e6) return svSay("That photo is too big. Pick one under 15 MB.");
    const pid = "p" + uid() + uid(); try { await svIdb("readwrite", s => s.put({ blob, type: blob.type || f.type || "image/jpeg" }, pid)); } catch (e) { return svSay("This phone has no room for it. Delete something, then try again."); }
    if (rec) { rec.photo = pid; save(); } else SV.f.photo = pid; svSay("Photo added. It stays on this phone."); svRender(true);
  };
  i.click();
}
async function svBlob(id) { const d = await svIdb("readonly", s => s.get(id)); return d && d.blob ? d : null; }
function svPaint(box) { box.querySelectorAll("img[data-svimg]").forEach(async im => { const id = im.dataset.svimg; try { if (!SV_URL[id]) { const d = await svBlob(id); if (!d) throw 0; SV_URL[id] = URL.createObjectURL(d.blob); } im.src = SV_URL[id]; im.hidden = false; } catch (e) { im.hidden = true; const w = im.closest(".sv-photo"); if (w) w.classList.add("gone"); } }); }
// Photos no entry points to any more (deleted, or replaced) are removed a few seconds after the app opens - never while Undo could bring one back.
async function svTidy() {
  try { const used = new Set(); ["offers", "coupons", "ledger"].forEach(k => sv()[k].forEach(x => { if (x.photo) used.add(x.photo); })); if (SV.f.photo) used.add(SV.f.photo);   // and one picked on a form not saved yet
    const keys = await svIdb("readonly", s => s.getAllKeys()); const gone = (keys || []).filter(k => !used.has(k)); if (gone.length) await svIdb("readwrite", s => { gone.forEach(k => s.delete(k)); return null; }); } catch (e) { /* no store yet */ }
}

// ------------------------------------------------------------ 7. each kind of entry: its boxes, and what is checked before it is saved
// [key, label, kind, options]. Kinds: text, area, money, num, date, select, url. req = must be filled. when = shown only if.
const SV_KIND = {
  offer: { list: "offers", t: ["Add an offer", "Edit offer"], back: "deals", go: "offer", photo: "A photo of the price tag or flyer", fields: [
    ["t", "What is it?", "text", { req: 1, ph: "For example, Paper towels", dl: "names", max: 90 }], ["store", "Where you saw it", "text", { ph: "The store, flyer or website", dl: "stores", max: 60 }],
    ["cat", "Kind", "select", { opts: SV_CATS }], ["price", "Price", "money", { req: 1 }], ["was", "Regular price, if you know it", "money", { help: "From the shelf tag or the store's own page. Leave it empty if you're not sure." }],
    ["size", "Size", "num", { ph: "For example, 12" }], ["unit", "Size unit", "select", { opts: [["", "No size"], ...Object.entries(SV_UNITS).map(([k, u]) => [k, u[2]])] }],
    ["seen", "Day you saw this price", "date", { def: "today", max: "today" }], ["url", "Link, if it's online", "url", { max: 300 }], ["note", "Note", "area", { max: 500 }]] },
  list: { list: "lists", t: ["Create list", "Edit list"], back: "lists", go: "list", fields: [
    ["t", "List name", "text", { req: 1, ph: "For example, Weekly groceries", max: 60 }], ["store", "Store, if it's for one", "text", { dl: "stores", max: 60 }], ["day", "Shopping day", "date", {}]] },
  coupon: { list: "coupons", t: ["Save a coupon", "Edit coupon"], back: "coupons", go: "coupons", photo: "A photo of the coupon", fields: [
    ["t", "What it's for", "text", { req: 1, ph: "For example, Laundry soap", dl: "names", max: 90 }], ["store", "Where it works", "text", { dl: "stores", max: 60 }],
    ["kind", "Kind of coupon", "select", { opts: [["amt", "Money off"], ["pct", "Percent off"], ["other", "Another deal"]], re: 1 }],
    ["off", "How much off", "money", { when: f => (f.kind || "amt") === "amt" }], ["pct", "Percent off", "num", { when: f => f.kind === "pct", ph: "For example, 20" }],
    ["deal", "The deal", "text", { when: f => f.kind === "other", ph: "For example, Buy one, get one free", max: 80 }],
    ["min", "Only when you spend at least", "money", {}], ["exp", "Ends", "date", {}], ["code", "Code, if there is one", "text", { max: 40 }], ["note", "Note", "area", { max: 500 }]] },
  watch: { list: "watch", t: ["Create price alert", "Edit price alert"], back: "watch", go: "alert", fields: [
    ["t", "What you want", "text", { req: 1, ph: "For example, Air fryer", dl: "names", max: 90 }], ["store", "Where, if one place", "text", { dl: "stores", max: 60 }],
    ["target", "Your target price", "money", { req: 1, help: "When you see a price at or under this, Savings Hub tells you." }],
    ["now", "Price you see now, if you know it", "money", { only: "new" }], ["url", "Link, if it's online", "url", { max: 300 }], ["note", "Note", "area", { max: 500 }]] },
  bill: { list: "bills", t: ["Add a bill", "Edit bill"], back: "bills", go: "bills", fields: [
    ["t", "Bill", "text", { req: 1, ph: "For example, Electric", max: 60 }], ["cat", "Kind", "select", { opts: SV_BILLCATS }],
    ["amt", "This time", "money", { req: 1 }], ["prev", "Last time", "money", { help: "So you can see if it went up or down." }],
    ["due", "Next due date", "date", {}], ["every", "Comes", "select", { opts: [["month", "Every month"], ["quarter", "Every 3 months"], ["year", "Every year"], ["", "Just once"]] }], ["note", "Note", "area", { max: 500 }]] },
  sub: { list: "subs", t: ["Add subscription", "Edit subscription"], back: "subs", go: "sub", fields: [
    ["t", "Subscription", "text", { req: 1, ph: "For example, Streaming plan", max: 60 }], ["amt", "Price", "money", { req: 1 }],
    ["every", "Billed", "select", { opts: [["month", "Every month"], ["year", "Every year"], ["quarter", "Every 3 months"], ["week", "Every week"]] }],
    ["next", "Next payment", "date", {}], ["st", "Status", "select", { opts: [["active", "Active"], ["review", "Review"], ["ended", "Ended"]] }],
    ["how", "How to cancel (your own note)", "area", { max: 800, ph: "For example, Account, then Plan, then Cancel. Call before the 20th." }], ["url", "Where you manage it (a link)", "url", { max: 300 }], ["note", "Note", "area", { max: 500 }]] },
  goal: { list: "goals", t: ["Create savings goal", "Edit goal"], back: "goals", go: "goal", fields: [
    ["t", "Goal", "text", { req: 1, ph: "For example, New tires", max: 60 }], ["target", "Amount you need", "money", { req: 1 }], ["by", "Reach it by", "date", {}],
    ["start", "Already set aside", "money", { only: "new", help: "Money you have put away for it so far." }], ["note", "Note", "area", { max: 500 }]] },
  disc: { list: "disc", t: ["Add a discount", "Edit discount"], back: "discounts", go: "discounts", fields: [
    ["t", "Discount", "text", { req: 1, ph: "For example, 10% off on Tuesdays", max: 80 }], ["kind", "Kind", "select", { opts: [["", "Other"], ...SV_DISC.map(x => [x[0], x[1]])] }],
    ["where", "Where you can use it", "text", { max: 80 }], ["need", "What to show", "text", { ph: "For example, an ID card", max: 80 }], ["note", "Note", "area", { max: 500 }]] },
  cash: { list: "cash", t: ["Track a reward", "Edit reward"], back: "cashback", go: "cashback", fields: [
    ["t", "Where it comes from", "text", { req: 1, ph: "For example, Store rewards card", max: 80 }], ["amt", "Amount", "money", { req: 1 }],
    ["d", "Day you earned it", "date", { def: "today", max: "today" }], ["exp", "Expected by", "date", {}], ["st", "Status", "select", { opts: [["pending", "Pending"], ["confirmed", "Confirmed (you got it)"]] }], ["note", "Note", "area", { max: 500 }]] },
  ledger: { list: "ledger", t: ["Record savings", "Edit saving"], back: "ledger", go: "ledger", photo: "A photo of the receipt", fields: [
    ["t", "What you bought", "text", { req: 1, ph: "For example, Paper towels", dl: "names", max: 90 }], ["store", "Where", "text", { dl: "stores", max: 60 }], ["cat", "Kind", "select", { opts: SV_CATS }],
    ["ref", "Price you would have paid", "money", { req: 1, help: "The regular price, or the other store's price." }], ["paid", "Price you paid", "money", { req: 1 }],
    ["d", "Day you bought it", "date", { def: "today", max: "today", req: 1 }], ["how", "How you saved", "select", { opts: SV_HOW }], ["note", "Note", "area", { max: 500 }]] },
};
const svIsNew = arg => !String(arg || "").split("|")[1];
// The boxes of a form are filled from the record (or from what an earlier tap prepared) each time the form opens
function svFill(kind, id) {
  const K = SV_KIND[kind], r = id ? svGet(K.list, id) : null, f = {};
  K.fields.forEach(([k, , type, o]) => { const v = r ? r[k] : SV.pre && SV.pre[k] !== undefined ? SV.pre[k] : o.def === "today" ? today() : undefined;
    f[k] = type === "money" ? (typeof v === "string" && SV.pre && !r ? v : svIn(v)) : type === "select" ? String(v != null ? v : (o.opts[0] && (Array.isArray(o.opts[0]) ? o.opts[0][0] : o.opts[0])) || "") : v == null ? "" : String(v); });
  if (r && kind === "bill" && r.every === undefined) f.every = "month";
  SV.pre = null; SV.err = {}; return f;
}
// Check and save one form; returns the saved record, or null (and shows what to fix)
function svSaveForm(kind, id, quiet) {
  const K = SV_KIND[kind], D = sv(), f = SV.f, err = {}, rec = {}, old = id ? svGet(K.list, id) : null;
  if (id && !old) { svSay("That was deleted."); svGo(K.back); return null; }
  K.fields.forEach(([k, label, type, o]) => {
    if (o.when && !o.when(f)) return; if (o.only === "new" && old) return;
    const raw = f[k] == null ? "" : String(f[k]);
    if (type === "money") { const c = svC(raw); if (c === null) { if (o.req) err[k] = `Fill in “${label}”.`; rec[k] = null; } else if (isNaN(c)) err[k] = "Type a number, like 3.49"; else rec[k] = c; }
    else if (type === "num") { const n = raw.trim() ? svNum(raw) : 0; if (raw.trim() && !n) err[k] = "Type a number, like 12"; rec[k] = n || ""; }
    else if (type === "date") { if (raw && !svIsD(raw)) err[k] = "Pick a day."; else if (raw && o.max === "today" && raw > today()) err[k] = "That day hasn't come yet."; else if (!raw && o.req) err[k] = "Pick a day."; rec[k] = raw && svIsD(raw) ? raw : ""; }
    else if (type === "area") rec[k] = svTA(raw, o.max || 800);
    else if (type === "url") { const u = svT(raw, o.max || 300); if (u && !/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(/^https?:/i.test(u) ? u : "https://" + u)) err[k] = "That doesn't look like a link."; rec[k] = u && !/^https?:/i.test(u) ? "https://" + u : u; }
    else rec[k] = svT(raw, o.max || 120);
    if (o.req && type !== "money" && type !== "date" && !rec[k] && !err[k]) err[k] = `Fill in “${label}”.`;
  });
  if (kind === "ledger" && !err.ref && !err.paid && rec.ref != null && rec.paid != null && rec.paid >= rec.ref) err.paid = "What you paid must be less than what you would have paid. Otherwise there is no saving to record.";
  if (kind === "coupon" && (f.kind || "amt") === "pct" && rec.pct && rec.pct > 100) err.pct = "Type a percent up to 100.";
  if (kind === "offer" && rec.was != null && rec.price != null && rec.was && rec.was < rec.price) err.was = "The regular price is lower than the price. Check both, or leave this one empty.";
  if (kind === "offer" && rec.size && !f.unit) err.unit = "Pick the size unit, or empty the size.";
  if (Object.keys(err).length) { SV.err = err; svRender(true); const k = Object.keys(err)[0], e = document.getElementById("sv_" + k); if (e) { try { e.focus(); } catch (x) { /* gone */ } } svSay(err[k]); return null; }
  // the same saving twice (same day, item and prices) is asked about, not counted twice
  if (kind === "ledger" && !SV.dupOk) { const twin = D.ledger.find(x => x.id !== id && x.d === rec.d && svQ(x.t) === svQ(rec.t) && svCt(x.ref) === rec.ref && svCt(x.paid) === rec.paid); if (twin) { SV.err = {}; svPop("dup", { v: id || "" }); return null; } }
  SV.dupOk = false; SV.err = {};
  const r = old || { id: uid(), at: Date.now() }, was = old ? { ...old } : null;
  K.fields.forEach(([k, , , o]) => { if (o.only === "new") return; if (o.when && !o.when(f)) { delete r[k]; return; } r[k] = rec[k] === null ? "" : rec[k]; });
  if (kind === "coupon") { r.kind = f.kind || "amt"; }
  if (K.photo && !old && f.photo) r.photo = f.photo;                            // a photo picked before the first save
  if (kind === "watch" && !old) { r.hist = rec.now != null && rec.now > 0 ? [{ d: today(), p: rec.now }] : []; }
  if (kind === "goal" && !old) { r.adds = rec.start ? [{ id: uid(), d: today(), amt: rec.start, note: "Already set aside" }] : []; }
  if (kind === "list" && !old) r.items = [];
  if (kind === "sub") { if (r.st === "ended" && (!was || was.st !== "ended")) r.ended = today(); if (r.st !== "ended") delete r.ended; }
  if (kind === "cash" && r.st === "pending") delete r.got; if (kind === "cash" && r.st === "confirmed" && !r.got) r.got = today();
  if (kind === "ledger" && SV.src && !old) { r.src = SV.src; SV.src = ""; }
  if (!old) D[K.list].push(r);
  save();
  // after the save: the few moments that offer a next step (the person decides, nothing is counted by itself)
  if (kind === "bill" && was && svCt(was.amt) > svCt(r.amt) && svCt(r.amt) > 0) { svGo("bills", "", true); svPop("billdown", { v: r.id, old: was.amt }); return r; }
  if (kind === "sub" && r.st === "ended" && (!was || was.st !== "ended")) { svGo(`sub`, r.id, true); svPop("subend", { v: r.id }); return r; }
  if (kind === "cash" && r.st === "confirmed" && !r.led && (!was || was.st !== "confirmed")) { svGo("cashback", "", true); svPop("cashled", { v: r.id }); return r; }
  if (kind === "ledger") { svGo("ledger", "", true); if (!quiet) svSay(`Recorded: ${svM(svSaved(r))} saved.`); return r; }
  if (!quiet) svSay(old ? "Saved." : `${K.t[0].replace(/^(Add|Save|Create|Track) (an? )?/i, "").replace(/^./, c => c.toUpperCase())} saved.`);
  svGo(K.go, ["offer", "list", "alert", "sub", "goal"].includes(K.go) ? r.id : "", true);
  return r;
}
function svDelete(kind, id) {
  const K = SV_KIND[kind], D = sv(), r = svGet(K.list, id); if (!r) return svPop(null);
  if (typeof snap === "function") snap();
  D[K.list] = D[K.list].filter(x => x.id !== id);
  if (kind === "offer") D.lists.forEach(l => l.items.forEach(i => { if (i.offer === id) delete i.offer; }));
  if (kind === "cash" && r.led) { /* the recorded saving stays: it was really received */ }
  save(); SV.pop = null; svGo(K.back, "", true); if (typeof toast === "function") toast("Deleted", true);
}
// A form opened from somewhere else, with some boxes already filled (the person checks them and saves)
function svPrefill(kind, pre, src) { SV.pre = pre; SV.src = src || ""; SV.form = ""; svGo("edit", `${kind}|`); }
const svRecordFrom = o => svPrefill("ledger", { t: o.t, store: o.store || "", cat: SV_CATS.includes(o.cat) ? o.cat : "Groceries", ref: o.was ? svIn(o.was) : "", paid: o.price ? svIn(o.price) : "", how: svCt(o.was) > svCt(o.price) ? "sale" : "compare", d: today() }, `offer:${o.id}`);

// ------------------------------------------------------------ 8. moving between pages (with the phone's own Back button)
const SV = { page: "", arg: "", back: [], pop: null, f: {}, form: "", hist: 0, skip: 0, html: "", cat: "All", gq: "", err: {}, pre: null, src: "", dupOk: false, ask: null, view: "", q: "" };
const svBox = () => document.getElementById("svApp");
const SV_ROOT = new Set(["home", "deals", "grocery", "lists", "coupons", "watch", "bills", "subs", "goals", "discounts", "cashback", "ledger", "reports", "settings", "more"]);
const svDepth = () => (SV.page === "home" || SV.page === "welcome" || !SV.page ? 0 : Math.max(1, SV.back.length)) + (SV.pop ? 1 : 0);
function svHistory() { const want = svDepth(), n = SV.hist; if (want === n) return; SV.hist = want; try { if (want > n) for (let i = n + 1; i <= want; i++) history.pushState({ sv: i }, ""); else { SV.skip = 1; history.go(want - n); } } catch (e) { SV.skip = 0; /* the buttons still work */ } }
function svGo(page, arg = "", swap, root) {
  if (typeof SV_P === "undefined" || !SV_P[page]) page = "home"; if (SV.pop) SV.pop = null;
  const here = [SV.page, SV.arg];                                   // Back always goes to the page the person came from (like a browser)
  if (page === "home") SV.back = []; else if (root) SV.back = [["home", ""]]; else if (!swap && SV.page && SV.page !== "welcome" && (here[0] !== page || here[1] !== String(arg))) SV.back.push(here);
  if (SV.back.length > 20) SV.back.shift();
  if (SV.form !== `${page}:${arg || ""}`) { SV.form = ""; SV.err = {}; } SV.page = page; SV.arg = String(arg || ""); SV.view = "";
  svRender(true); svHistory(); scrollTo(0, 0); const h = svBox() && svBox().querySelector("h1"); if (h) { h.tabIndex = -1; try { h.focus({ preventScroll: true }); } catch (e) { /* old phone */ } }
}
function svBack() { const b = SV.back.pop(); if (b) { const keep = SV.back.slice(); svGo(b[0], b[1], true); SV.back = b[0] === "home" ? [] : keep; } else svGo(sv().set.hi ? "home" : "welcome"); }
function svPop(k, o = {}) { if (k === null) SV.pop = null; else SV.pop = { k, ...o }; svRender(true); svHistory(); const h = svBox() && svBox().querySelector(".sv-sheet h2"); if (k && h) { h.tabIndex = -1; try { h.focus({ preventScroll: true }); } catch (e) { /* old phone */ } } }
if (typeof window !== "undefined" && typeof MODE !== "undefined" && MODE === "savings") window.addEventListener("popstate", e => {
  const n = Number(e.state && e.state.sv) || 0; if (n === SV.hist) { SV.skip = 0; return; }       // our own step, or another layer's (Settings, Ask)
  const ours = SV.skip || n > SV.hist; SV.skip = 0; SV.hist = n; if (ours) return svHistory(); if (SV.pop) svPop(null); else svBack(); });

// ------------------------------------------------------------ 9. drawing
function svRender(force) {
  if (typeof SV_P === "undefined") return; let box = svBox();
  if (!box) { box = document.createElement("div"); box.id = "svApp"; (document.getElementById("cards") || document.body.lastElementChild).after(box); box.addEventListener("click", svTap); box.addEventListener("input", svType); box.addEventListener("change", svType); box.addEventListener("keydown", svKey); document.body.classList.add("svapp"); }
  if (!SV.page) { try { SV.hist = Number(history.state && history.state.sv) || 0; } catch (e) { SV.hist = 0; } const h = location.hash.slice(1).split(":"); const ok = sv().set.hi && SV_P[h[0]] && !/^(welcome|edit)$/.test(h[0]); SV.page = sv().set.hi ? (ok ? h[0] : "home") : "welcome"; SV.arg = ok ? h.slice(1).join(":") : ""; }
  if (!sv().set.hi && SV.page !== "welcome") { SV.page = "welcome"; SV.arg = ""; SV.back = []; SV.pop = null; }
  else if (sv().set.hi && SV.page === "welcome") { SV.page = "home"; SV.arg = ""; SV.back = []; }      // set up already (an Undo after Erase): Home
  const a = document.activeElement; if (!force && a && box.contains(a) && a.matches("input, textarea, select")) return;          // never empty a half-typed box
  const p = SV.page;
  if (p === "edit" && SV.form !== `edit:${SV.arg}`) { const [k, id] = SV.arg.split("|"); if (SV_KIND[k]) SV.f = svFill(k, id || ""); SV.form = `edit:${SV.arg}`; }
  let body; try { body = (SV_P[p] || SV_P.home)(SV.arg); } catch (e) { console.warn("Savings Hub page", p, e); body = SV_P.home(""); }
  const html = svFrame(p, body);
  svHistory(); if (html === SV.html) return; const k = a && box.contains(a) ? a.dataset.svgo || a.dataset.svact || a.id : "", y = scrollY; SV.html = html; box.innerHTML = html;
  box.querySelectorAll("[data-svf]").forEach(e => { const v = SV.f[e.dataset.svf]; if (v !== undefined && e.value !== v) e.value = v; });
  if (k) { const e = [...box.querySelectorAll("button, [id]")].find(x => x.dataset.svgo === k || x.dataset.svact === k || x.id === k); if (e) try { e.focus({ preventScroll: true }); } catch (x) { /* gone */ } }
  scrollTo(0, y); svPaint(box); document.body.classList.toggle("sv-lockscroll", !!SV.pop);
}
function svType(e) {
  const t = e.target, k = t.dataset && t.dataset.svf; if (!k) return; SV.f[k] = t.value;
  if (SV.err[k]) { delete SV.err[k]; const m = document.getElementById(`sv_${k}_err`); if (m) m.remove(); t.removeAttribute("aria-invalid"); }
  if (t.hasAttribute("data-svhint")) svHints(t);
  if (e.type === "change" && t.dataset.svre) svRender(true);
  if (t.dataset.svlive) svLive(t.dataset.svlive);
}
function svKey(e) { const t = e.target; if (e.key !== "Enter" || !t.dataset || !t.dataset.sventer || t.tagName === "TEXTAREA") return; e.preventDefault(); const [k, v] = t.dataset.sventer.split(":"); const f = SV_ACT[k]; if (f) f(v || ""); }
// The "You saved" line on Record savings, worked out as the person types
function svLive(what) {
  if (what !== "saving") return; const el = document.getElementById("svLiveSave"); if (!el) return; const r = svC(SV.f.ref), p = svC(SV.f.paid);
  el.textContent = r > 0 && p != null && !isNaN(p) && p < r ? `You saved ${svM(r - p)}` : r > 0 && p != null && !isNaN(p) ? "No saving: what you paid isn't less" : "Type both prices to see the saving";
}
// Hints as you type in the search box: pages first, then the person's own entries
const SV_IDX = [["Overview", "home", "home start summary"], ["Deal Finder", "deals", "offers prices sale"], ["Grocery Compare", "grocery", "unit price compare per ounce"], ["Shopping Lists", "lists", "shopping list groceries"],
  ["Coupons", "coupons", "coupon code"], ["Price Alerts", "watch", "target price drop"], ["Bill Watch", "bills", "bills utilities"], ["Subscriptions", "subs", "cancel renew streaming"], ["Savings Goals", "goals", "goal save up"],
  ["Discounts", "discounts", "senior military student"], ["Cashback", "cashback", "rewards points"], ["Savings Ledger", "ledger", "recorded savings history"], ["Record savings", "record", "add a saving"], ["Reports", "reports", "chart export print"],
  ["Alerts", "alerts", "bell reminders due"], ["Settings", "settings", "word size reminders backup"], ["Send an app to someone", "send-app", "apps share list"], ["Help", "help", "questions"], ["Privacy", "privacy", "erase export private"], ["What's new", "new", "update version"],
  ["Ask about a saving", "ask", "ai helper question"], ["Calendar", "tools:cal", "dates month"], ["Calculator", "tools:calc", "math add"], ["Notes", "tools:notes", "write down"]];
function svIndex() {
  const D = sv(), r = (k, t, go, kind, more = "") => [t, go, more, kind];
  return SV_IDX.map(x => [x[0], x[1], x[2], "Page"]).concat(D.offers.map(o => r("o", o.t, `offer:${o.id}`, "Offer", o.store)), D.lists.map(l => r("l", l.t, `list:${l.id}`, "List", l.items.map(i => i.t).join(" "))),
    D.coupons.map(c => r("c", c.t, `edit:coupon|${c.id}`, "Coupon", c.store)), D.watch.map(w => r("w", w.t, `alert:${w.id}`, "Price alert", w.store)), D.bills.map(b => r("b", b.t, `edit:bill|${b.id}`, "Bill", b.cat)),
    D.subs.map(s => r("s", s.t, `sub:${s.id}`, "Subscription")), D.goals.map(g => r("g", g.t, `goal:${g.id}`, "Goal")), D.disc.map(x => r("d", x.t, `edit:disc|${x.id}`, "Discount", x.where)),
    D.cash.map(c => r("r", c.t, `edit:cash|${c.id}`, "Reward")), D.ledger.map(x => r("x", x.t, `edit:ledger|${x.id}`, "Saving", `${x.store || ""} ${x.d || ""}`)));
}
function svHints(inp) {
  const s = inp.closest(".sv-search"), ul = s && s.querySelector(".sv-hints"); if (!ul) return; const raw = inp.value.trim(), q = raw.toLowerCase(); if (q.length < 2) { ul.innerHTML = ""; return; }
  const L = svIndex().filter(x => (x[0] + " " + x[2]).toLowerCase().includes(q)).slice(0, 6);
  ul.innerHTML = L.map(([t, go, , kind]) => { const i = t.toLowerCase().indexOf(q), h = i < 0 ? esc(t) : `${esc(t.slice(0, i))}<mark>${esc(t.slice(i, i + q.length))}</mark>${esc(t.slice(i + q.length))}`; return `<li><button type="button" data-svgo="${esc(go)}"><span class="t">${h}</span><em>${esc(kind)}</em></button></li>`; }).join("")
    + `<li><button type="button" data-svact="search"><span class="t">See everything with “${esc(raw.slice(0, 60))}”</span><em>Search</em></button></li>`;
}

// ------------------------------------------------------------ 10. what every button does
async function svShare(title, text, url) {
  try { if (navigator.share) { await navigator.share({ title, text, url }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(url ? `${text}\n${url}` : text); svSay("Copied. Paste it in a message or an email."); } catch (e) { svSay(url || text); }
}
const svApps = () => window.appSend ? appSend.listFor(svBox()) : [];
function svPrint(title, html) {
  const f = document.createElement("iframe"); f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0"; document.body.appendChild(f); const d = f.contentDocument;
  d.open(); d.write(`<!doctype html><title>${esc(title)}</title><style>body{font:15px/1.5 Inter,Arial,sans-serif;margin:1.6cm;color:#111}h1{font-size:20px}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #ccc;padding:6px;text-align:left}td.n,th.n{text-align:right}</style><h1>${esc(title)}</h1>${html}`); d.close();
  setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { svSay("This phone can't print from here. Use Save a spreadsheet instead."); } setTimeout(() => f.remove(), 60000); }, 300);
}
// A spreadsheet of the recorded savings. A cell that starts like a formula gets a ' so a spreadsheet never runs it.
function svCsv() {
  const cell = v => { let s = String(v == null ? "" : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const rows = [["Date", "Item", "Store", "Kind", "Would have paid", "Paid", "Saved", "How", "Receipt photo", "Note"]].concat(sv().ledger.slice().sort((a, b) => a.d < b.d ? -1 : 1).map(x => [x.d, x.t, x.store, x.cat, svIn(x.ref), svIn(x.paid), svIn(svSaved(x)), (SV_HOW.find(h => h[0] === x.how) || ["", ""])[1], x.photo ? "Yes, on the phone" : "", x.note]));
  const blob = new Blob(["\ufeff" + rows.map(r => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }), a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = `savings-hub-${today()}.csv`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); svSay("Your spreadsheet is saved on this phone.");
}
function svToList(oid) {
  const o = svGet("offers", oid), D = sv(); if (!o) return; let l = D.lists.find(x => x.id === SV.f.dl_list);
  if (!l) { if (D.lists.length) return svSay("Pick a list."); l = { id: uid(), t: "Shopping list", store: "", day: "", items: [], at: Date.now() }; D.lists.push(l); }
  const qty = Math.max(1, Math.min(999, Math.round(Number(SV.f.dl_qty) || 1))), same = l.items.find(i => i.offer === oid && !i.done);
  if (same) same.qty = Math.min(999, same.qty + qty); else l.items.push({ id: uid(), t: o.t, qty, est: svCt(o.price), offer: oid, done: false });
  save(); svSay(`Added to ${l.t}.`); SV.f.dl_qty = "1"; svRender(true);
}
const SV_ACT = {
  close: () => svPop(null), pop: v => { const [k, ...r] = v.split("|"); svPop(k, { v: r.join("|") }); },
  start: () => { sv().set.hi = true; save(); svGo("home"); }, skip: () => { sv().set.hi = true; save(); svGo("home"); svSay("You can see the tips again in Help."); },
  nav: v => svGo(v, "", false, v !== "home"), more: () => svGo("more", "", false, true),
  // ---- forms
  save: v => { const [k, id] = v.split("|"); svSaveForm(k, id || ""); }, sure: v => svPop("sure", { v }), del: v => { const [k, id] = v.split("|"); svDelete(k, id); },
  newx: v => { SV.pre = null; SV.src = ""; SV.form = ""; svGo("edit", `${v}|`); }, record: () => svPrefill("ledger", { d: today() }),
  dupok: () => { SV.dupOk = true; SV.pop = null; const [k, id] = (SV.arg || "").split("|"); svSaveForm(k || "ledger", id || ""); },
  photo: v => { const [k, id] = v.split("|"); svPickPhoto(k, id); }, nophoto: v => { const [k, id] = v.split("|"); if (!id) { SV.f.photo = ""; svRender(true); return; } const r = svGet(SV_KIND[k].list, id); if (r) { delete r.photo; save(); svSay("Photo taken off."); svRender(true); } },
  view: v => { SV.view = v; svPop("photo", { v }); },
  // ---- offers, compare, lists
  cat: v => { SV.cat = v || "All"; svRender(true); }, gq: v => { SV.gq = v; svRender(true); },
  bought: v => { const o = svGet("offers", v); if (o) svRecordFrom(o); }, tolist: v => svToList(v),
  alertfrom: v => { const o = svGet("offers", v); if (o) svPrefill("watch", { t: o.t, store: o.store || "", target: o.price ? svIn(Math.round(svCt(o.price) * 0.9)) : "", now: o.price ? svIn(o.price) : "", url: o.url || "" }); },
  additem: v => { const l = svGet("lists", v); if (!l) return; const t = svT(SV.f.li_t, 90); if (!t) { svSay("Type what to get."); const e = document.getElementById("sv_li_t"); if (e) e.focus(); return; }
    const c = svC(SV.f.li_est); if (isNaN(c)) return svSay("Type the price as a number, like 3.49");
    const o = sv().offers.find(x => svQ(x.t) === svQ(t)); l.items.push({ id: uid(), t, qty: Math.max(1, Math.min(999, Math.round(Number(SV.f.li_qty) || 1))), est: c != null ? c : o ? svCt(o.price) : 0, offer: c == null && o ? o.id : undefined, done: false });
    save(); SV.f.li_t = ""; SV.f.li_qty = "1"; SV.f.li_est = ""; svRender(true); const e = document.getElementById("sv_li_t"); if (e) e.focus(); },
  tick: v => { const [lid, iid] = v.split("|"), l = svGet("lists", lid), i = l && l.items.find(x => x.id === iid); if (!i) return; i.done = !i.done; save(); svRender(true); },
  itemdel: v => { const [lid, iid] = v.split("|"), l = svGet("lists", lid); if (!l) return; svUndoSnap(); l.items = l.items.filter(x => x.id !== iid); save(); svRender(true); svRemoved(); },
  clearticked: v => { const l = svGet("lists", v); if (!l) return; svUndoSnap(); l.items = l.items.filter(x => !x.done); save(); svRender(true); svRemoved(); },
  itemrecord: v => { const [lid, iid] = v.split("|"), l = svGet("lists", lid), i = l && l.items.find(x => x.id === iid), o = i && i.offer ? svGet("offers", i.offer) : null;
    if (o) svRecordFrom(o); else if (i) svPrefill("ledger", { t: i.t, store: l.store || "", paid: i.est ? svIn(i.est) : "", d: today() }); },
  // ---- coupons
  used: v => { const c = svGet("coupons", v); if (!c) return; c.used = today(); save(); svRender(true); svPop("usedask", { v }); },
  unused: v => { const c = svGet("coupons", v); if (!c) return; delete c.used; save(); svRender(true); },
  couponrecord: v => { const c = svGet("coupons", v); SV.pop = null; if (c) svPrefill("ledger", { t: c.t, store: c.store || "", how: "coupon", d: today() }, `coupon:${c.id}`); },
  // ---- price alerts
  seen: v => { const w = svGet("watch", v); if (!w) return; const p = svC(SV.f.wp_p), d = SV.f.wp_d || today();
    if (p == null || isNaN(p) || !p) { svSay("Type the price you saw, like 3.49"); const e = document.getElementById("sv_wp_p"); if (e) e.focus(); return; }
    if (!svIsD(d) || d > today()) return svSay("Pick the day you saw it (today or before).");
    w.hist.push({ d, p }); save(); SV.f.wp_p = ""; SV.f.wp_d = today(); svRender(true); svSay(svHit(w) ? "At or under your target!" : "Price saved."); },
  seendel: v => { const [wid, n] = v.split("|"), w = svGet("watch", wid); if (!w) return; const h = svHist(w)[Number(n)]; if (h) { svUndoSnap(); w.hist = w.hist.filter(x => x !== h); save(); svRender(true); svRemoved(); } },
  // ---- bills and subscriptions
  reviewed: v => { const b = svGet("bills", v); if (!b) return; b.rev = today(); save(); svRender(true); }, reopen: v => { const b = svGet("bills", v); if (!b) return; delete b.rev; save(); svRender(true); },
  billrecord: v => { const b = svGet("bills", v), old = SV.pop && SV.pop.old; SV.pop = null; if (b) svPrefill("ledger", { t: `${b.t} bill`, cat: "Other", ref: svIn(old), paid: svIn(b.amt), how: "bill", d: today() }, `bill:${b.id}`); },
  substate: v => { const [id, st] = v.split("|"), s = svGet("subs", id); if (!s || !SV_ST[st]) return; const was = s.st; s.st = st; if (st === "ended" && was !== "ended") s.ended = today(); if (st !== "ended") delete s.ended; save(); svRender(true); if (st === "ended" && was !== "ended") svPop("subend", { v: id }); },
  subrecord: v => { const s = svGet("subs", v); SV.pop = null; if (s) svPrefill("ledger", { t: `${s.t} (ended)`, cat: "Other", ref: svIn(s.amt), paid: "0.00", how: "sub", d: today() }, `sub:${s.id}`); },
  // ---- goals
  addgoal: v => { const g = svGet("goals", v); if (!g) return; const c = svC(SV.f.ga_amt), d = SV.f.ga_d || today();
    if (c == null || isNaN(c) || !c) { svSay("Type how much you put toward it, like 25"); const e = document.getElementById("sv_ga_amt"); if (e) e.focus(); return; }
    if (!svIsD(d) || d > today()) return svSay("Pick the day (today or before).");
    g.adds.push({ id: uid(), d, amt: c, note: svT(SV.f.ga_note, 120) }); save(); SV.f.ga_amt = ""; SV.f.ga_note = ""; SV.f.ga_d = today(); svRender(true); svSay(svGoalPct(g) >= 100 ? "Goal reached. Well done!" : "Added to your goal."); },
  adddel: v => { const [gid, aid] = v.split("|"), g = svGet("goals", gid); if (!g) return; svUndoSnap(); g.adds = g.adds.filter(a => a.id !== aid); save(); svRender(true); svRemoved(); },
  // ---- discounts and rewards
  keepdisc: v => { const k = SV_DISC.find(x => x[0] === v); if (!k) return; if (sv().disc.some(x => x.kind === v && x.from === "kind")) return svSay("It's already on your list.");
    sv().disc.push({ id: uid(), t: k[1], kind: v, where: "", need: "", note: "", from: "kind", at: Date.now() }); save(); svRender(true); svSay("Saved to your discounts."); },
  dropdisc: v => { const D = sv(); svUndoSnap(); D.disc = D.disc.filter(x => !(x.kind === v && x.from === "kind")); save(); svRender(true); svRemoved(); },
  confirm: v => { const c = svGet("cash", v); if (!c) return; c.st = "confirmed"; c.got = today(); save(); svRender(true); if (!c.led) svPop("cashled", { v }); },
  pending: v => { const c = svGet("cash", v); if (!c) return; c.st = "pending"; delete c.got; save(); svRender(true); },
  cashled: v => { const c = svGet("cash", v), D = sv(); SV.pop = null; if (!c || c.led) return svRender(true);
    const r = { id: uid(), at: Date.now(), t: c.t, store: "", cat: "Other", ref: svCt(c.amt), paid: 0, d: c.got || today(), how: "cash", note: "From Cashback", src: `cash:${c.id}` };
    D.ledger.push(r); c.led = r.id; save(); svRender(true); svSay(`Recorded: ${svM(c.amt)}.`); },
  // ---- tips, search, Ask, settings
  tipnext: () => { const s = sv().set; s.tip = (Number(s.tip) || 0) + 1; save(); svRender(true); }, tipoff: () => { sv().set.tips = false; save(); svRender(true); svSay("Tips are off. Turn them on in Settings."); },
  tips: () => { sv().set.tips = !sv().set.tips; save(); svRender(true); },
  search: () => { const q = svT(SV.f.q, 80); SV.q = q; svGo("search", q); }, bell: () => svGo("alerts"),
  ask: v => { const [k, id] = String(v || "").split("|"); SV.ask = SV_KIND[k] && id && svGet(SV_KIND[k].list, id) ? { k, id } : null; SV.f.ask = ""; svGo("ask"); },
  askq: v => { SV.f.ask = v; svRender(true); const e = document.getElementById("sv_ask"); if (e) e.focus(); },
  asknow: () => { const q = svT(SV.f.ask, 300); if (!q) return svSay("Type or say a question first."); if (typeof askDayHub === "function") askDayHub(q); },
  askclear: () => { SV.ask = null; svRender(true); },
  rem: v => { const s = sv().set; if (["remBills", "remSubs", "remCoupons"].includes(v)) { s[v] = !s[v]; save(); if (typeof alarmSync === "function") try { alarmSync(true); } catch (e) { /* the phone part */ } svRender(true); } },
  size: v => { textSizeSet(v === "2" ? "big" : v === "3" ? "max" : ""); svRender(true); },
  engine: () => openSettings(), backup: () => { openSettings(); const g = document.getElementById("syncBox"); if (g) setTimeout(() => g.scrollIntoView({ block: "start" }), 60); },
  remind: () => { openSettings(); const g = document.getElementById("remindBox") || document.getElementById("alarmBox"); if (g) setTimeout(() => g.scrollIntoView({ block: "start" }), 60); },
  erase: () => { SV.pop = null; svRender(true); openSettings(); const g = document.getElementById("dataBox"); if (g) setTimeout(() => g.scrollIntoView({ block: "start" }), 60); },
  export: () => { if (typeof exportData === "function") exportData(); }, csv: () => svCsv(), print: () => { const P = typeof svReportHtml === "function" ? svReportHtml() : ""; svPrint("Savings Hub: what I saved", P); },
  tell: v => { if (typeof tellUs === "function") tellUs(v === "idea" ? "idea" : "bug"); },
  update: () => typeof UPDATE !== "undefined" && UPDATE ? applyUpdate() : updCheckNow(),
  share: () => svShare("Savings Hub", "Savings Hub: compare prices, keep coupons and lists, and see what you really saved. Free, from Marvel Corp.", HOME_URL),
  sendapp: v => { const a = svApps().find(x => x.id === v); if (a) svShare(a.name, `${a.name}: ${a.line}`, appSend.linkFor(a, svBox())); },
  sendall: () => svShare("Our apps", "Our apps, on one page:", "https://smarvel1963-ops.github.io/hubs/"),
  tools: v => { if (typeof bxOpen === "function") bxOpen(v || "cal"); },
};
function svTap(e) {
  if (e.target.classList && e.target.classList.contains("sv-pop")) return svPop(null);
  const b = e.target.closest("[data-svgo], [data-svact]"); if (!b || !svBox().contains(b)) return; const d = b.dataset;
  if (d.svact) { const i = d.svact.indexOf(":"), k = i < 0 ? d.svact : d.svact.slice(0, i), v = i < 0 ? "" : d.svact.slice(i + 1); if (SV_ACT[k]) { try { const r = SV_ACT[k](v, b); if (r && r.catch) r.catch(x => console.warn("Savings Hub", k, x)); } catch (x) { console.warn("Savings Hub", k, x); svSay("That didn't work. Try it once more."); } } if (!d.svgo) return; }
  const [p, ...r] = d.svgo.split(":"); if (p === "back") return svBack(); if (p === "tools") return SV_ACT.tools(r[0]); if (p === "record") return SV_ACT.record();
  svGo(p, r.join(":"), false, d.svroot === "1");
}
if (typeof document !== "undefined" && typeof MODE !== "undefined" && MODE === "savings") {
  document.addEventListener("keydown", e => { if (e.key !== "Escape" || e.defaultPrevented || document.body.classList.contains("bx-on") || document.querySelector(".sheet:not(.hidden), dialog[open]")) return; if (SV.pop) svPop(null); else if (SV.page !== "home" && SV.page !== "welcome") svBack(); });
  setTimeout(() => svTidy(), 8000);
}

// ------------------------------------------------------------ 11. what the engine's other parts ask this Hub
// Ask (app.js aiPlanner): ONLY the one thing the person chose to ask about. Nothing else they typed, no photos, no name.
function svContext() {
  const A = SV.ask; if (!A) return null; const K = SV_KIND[A.k], r = K && svGet(K.list, A.id); if (!r) return null;
  const m = c => c === "" || c == null ? undefined : svM(c), base = { note: r.note || undefined, enteredBy: "the person, by hand (not from a store)" };
  if (A.k === "offer") { const up = svUnitPrice(r); return { kind: "an offer they saw", item: r.t, store: r.store || undefined, price: m(r.price), regularPrice: m(r.was), size: svSizeWords(r) || undefined, unitPrice: up ? svPerWords(up) : undefined, seenOn: r.seen || undefined, ...base }; }
  if (A.k === "coupon") return { kind: "a coupon", forWhat: r.t, store: r.store || undefined, deal: svCouponVal(r), minimumSpend: m(r.min), ends: r.exp || undefined, status: svCouponSt(r), ...base };
  if (A.k === "watch") return { kind: "a price alert", item: r.t, store: r.store || undefined, targetPrice: m(r.target), pricesSeen: svHist(r).slice(-8).map(h => `${h.d}: ${svM(h.p)}`), ...base };
  if (A.k === "bill") return { kind: "a bill", bill: r.t, type: r.cat, thisTime: m(r.amt), lastTime: m(r.prev), nextDue: svNextOf(r.due, r.every) || undefined, comes: (SV_EVERY[r.every] || ["Just once"])[0], ...base };
  if (A.k === "sub") return { kind: "a subscription", name: r.t, price: m(r.amt), billed: (SV_EVERY[r.every] || SV_EVERY.month)[0], perMonth: svM(svPerMonth(r)), nextPayment: svNextOf(r.next, r.every) || undefined, status: (SV_ST[r.st] || SV_ST.active)[0], theirCancelNote: r.how || undefined, ...base };
  if (A.k === "goal") return { kind: "a savings goal", goal: r.t, target: m(r.target), setAsideSoFar: svM(svGoalHave(r)), reachBy: r.by || undefined, ...base };
  if (A.k === "ledger") return { kind: "a saving they recorded", item: r.t, store: r.store || undefined, wouldHavePaid: m(r.ref), paid: m(r.paid), saved: svM(svSaved(r)), on: r.d, ...base };
  if (A.k === "cash") return { kind: "a reward they are tracking", from: r.t, amount: m(r.amt), status: r.st, expectedBy: r.exp || undefined, ...base };
  if (A.k === "disc") return { kind: "a discount they want to remember", discount: r.t, where: r.where || undefined, whatToShow: r.need || undefined, ...base };
  if (A.k === "list") return { kind: "a shopping list", list: r.t, items: r.items.slice(0, 40).map(i => `${i.qty > 1 ? i.qty + " × " : ""}${i.t}${svCt(i.est) ? " ~" + svM(i.est) : ""}${i.done ? " (got it)" : ""}`) };
  return null;
}
const svCount = d => { const x = svO(d && d.sv); return SV_LISTS.reduce((n, k) => n + (Array.isArray(x[k]) ? x[k].length : 0), 0); };
