/* SAVE AS: marvelbar.js · LOCATION: C:/MarvelApps/dayhub/marvelbar.js
 * THE MARVEL BAR, engine 2.09 (Scott 12/12: "Yes, build it"). One box, "What would you like to do?", at the top of every Hub: the same
 * spot, the same shape, that Hub's colours. Tap it, type or talk, and tap an answer:
 *   GO    open a page or a tool of this Hub ("glovebox", "calculator", "backup")
 *   FIND  the person's own things in this Hub (a bill, a pet, a car, a recipe), with a date or an amount beside it
 *   ADD   what they said, sorted by Brain Dump's own sorter (ui.js dumpParse) - always shown first, added on a tap, with Undo
 *   HUB   another Hub app
 * At most 6 answers (4 in the big-text modes). An empty box shows a few suggestions and the last things used.
 *
 * ON THE PHONE ONLY: rules, no AI, no network, nothing sent; what is typed is never kept. "Last used" keeps only which page or thing it
 * was (localStorage APP_ID.mb: {off, used:[[key, day]]}), with Clear here and gone with Erase.
 * PRIVATE THINGS stay out, by each Hub's own rules: see the never-lists beside each table (vault papers' numbers, VIN, account and
 * confirmation numbers, sitter and emergency cards, pay, where a collectible is kept ...). Locked on its page = not found here.
 *
 * HOW IT LOADS: ui.js draws the one-line box itself (mbSlot, so the page never jumps) and fetches this file once, like voicefill.js; no
 * Hub's own site files change, and the offline worker keeps a copy.
 * TO USE IT IN ANOTHER APP: keep parts 1-5, give MB_TABLES[<mode>] that app's pages and finders (part 6 shows the shape), and copy the few mb functions
 * in ui.js (the line at the top, the notebook, the Settings row: mbRead to mbSetBox) and "the Marvel Bar" in styles.css.
 * Switch: MARVEL_BAR in features.js; each person's own switch is in Settings. Every top-level name is mb / MB.
 */
"use strict";
window.__marvelBar = 1;                                                       // 1 = the file is here; true once the last line has run

// ------------------------------------------------------------ 1. THE MATCHER
const mbNorm = s => String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f'’]/g, "").replace(/[^\p{L}\p{N}$]+/gu, " ").trim();
const MB_FILL = new Set("a an the my me i is are was to of for in on at with and please can could would you do does did show find open go get see look take bring up where wheres what whats when whens how hows much many about our your it that this there any some want need lets let".split(" "));
// something still to do is never read as something to log or book: "call the hotel Tuesday", "remind me to check my pulse at 10" (the tables marked logs)
const MB_CHORE = /^(please\s+)?((can|could) you\s+)?(remind|remember|dont forget|don['’]t forget|call|phone|ring|text|email|e-mail|message|ask|tell|confirm|cancel|print|bring|check (on|with|if)|need to|have to|gotta)\b/i;
const MB_ADDVERB = /^(please\s+)?(add|new|remind|remember|dont forget|don't forget|buy|pick up|pickup|grab|order|call|text|email|e-mail|pay|schedule|book|make an? (appointment|reservation)|need to|have to|gotta|log|save|write down|note|put)\b/i;
const mbWords = n => n ? n.split(" ") : [];
// One thing the bar can answer with: k = go / find / hub, id, ic = emoji, t = title, sub = the small line, y = other words for it, m = more words to match,
// run = open it, w = a small push up or down. The T, W, Y, M fields are worked out once per opening.
function mbPrep(c) {
  c.T = mbNorm(c.t); c.W = mbWords(c.T); c.Y = (Array.isArray(c.y) ? c.y : String(c.y || "").split(",")).map(mbNorm).filter(Boolean); c.YW = c.Y.join(" ").split(" ").filter(Boolean); c.M = mbWords(mbNorm(c.m)); return c;
}
function mbQuery(text) {
  const full = mbNorm(text), all = mbWords(full); let words = all.filter(w => !MB_FILL.has(w)); if (!words.length) words = all;
  return { full, all, words, core: words.join(" ") };
}
// Off by one letter (two in a long word), so "calender" and "recpie" still find their page
function mbNear(a, b) {
  const max = a.length >= 8 ? 2 : a.length >= 5 ? 1 : 0; if (!max || Math.abs(a.length - b.length) > max || a[0] !== b[0]) return false;
  let p2 = null, p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const r = [i]; let low = i;
    for (let j = 1; j <= b.length; j++) { const same = a[i - 1] === b[j - 1];
      r[j] = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + (same ? 0 : 1)); if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) r[j] = Math.min(r[j], p2[j - 2] + 1);   // two letters swapped = one slip
      if (r[j] < low) low = r[j]; }
    if (low > max) return false; p2 = p; p = r; }
  return p[b.length] <= max;
}
const mbHit = (w, L, full, part) => { let s = 0; for (const x of L) { if (x === w) return full; if (w.length >= 2 && x.startsWith(w)) s = Math.max(s, part); else if (x.length >= 4 && w.length > x.length && w.startsWith(x) && w.length - x.length <= 2) s = Math.max(s, part - .05); } return s; };   // "bills" also finds "bill"
function mbScore(Q, c, loose) {
  if (!Q.core || !c.T) return 0;
  if (c.T === Q.core || c.T === Q.full) return 100 + (c.w || 0);
  if (c.Y.includes(Q.core) || c.Y.includes(Q.full)) return 95 + (c.w || 0);
  let sum = 0, miss = 0;
  for (const w of Q.words) {
    let s = mbHit(w, c.W, 1, .9); if (s < .86) s = Math.max(s, mbHit(w, c.YW, .86, .76)); if (s < .7) s = Math.max(s, mbHit(w, c.M, .7, .6));
    if (!s && w.length >= 3 && c.T.includes(w)) s = .5;
    if (!s && loose && (c.W.some(x => mbNear(w, x)) || c.YW.some(x => mbNear(w, x)))) s = .55;
    if (!s) miss++; sum += s;
  }
  if (c.k === "find" ? miss : miss > (Q.words.length >= 3 ? 1 : 0)) return 0;                     // their own things: every word has to fit
  const avg = sum / Q.words.length; if (avg < .45) return 0;
  return avg * 80 + (c.T.startsWith(Q.core) ? 8 : 0) + Math.min(8, 8 * Q.words.length / Math.max(1, c.W.length)) + (c.w || 0);
}

// ------------------------------------------------------------ 2. WHAT IT CAN ANSWER WITH
const MB_TABLES = {};                                                          // part 6 fills these: one table per Hub
const MB = { hist: 0, skip: 0, then: null, then_t: 0, list: [], rows: [], q: "", at: -1, clear: "", ms: 0 };
const mbT = () => MB_TABLES[MODE] || {};
const mbTry = (f, or) => { try { const r = f(); return r === undefined ? or : r; } catch (e) { return or; } };
const mbBig = () => !!mbTry(() => (mbT().big ? mbT().big() : S.simple), false);
const mbMax = () => mbBig() ? 4 : 6;
const mbRow = (k, id, ic, t, y, run, o = {}) => ({ k, id: `${k}:${id}`, ic, t, y, run, ...o });
// This Hub's pages and tools + the ones every Hub has. A row whose when() is false (locked for this person, or nothing there) is left out.
function mbGoList() {
  const L = (mbT().go || []).concat(mbT().common === false ? [] : MB_COMMON.filter(c => !(mbT().skip || []).includes(c[0])));
  return L.filter(g => !g[5] || mbTry(g[5], false)).map(([id, ic, t, y, run, , sub]) => mbRow("go", id, ic, t, y, run, { sub: typeof sub === "function" ? mbTry(sub, "") : sub || "" }));
}
function mbCollect() {
  const L = mbGoList().concat(mbTry(() => (mbT().find ? mbT().find() : []), []) || [], mbTry(mbHubs, []));
  MB.list = L.filter(c => c && c.t).map(mbPrep); return MB.list;
}
const mbFind = (id, ic, t, sub, run, o = {}) => ({ k: "find", id: `find:${id}`, ic, t: String(t == null ? "" : t).trim().slice(0, 90), sub: sub || "", run, ...o });
// The other Hubs on the family list: by name, or by what they're for ("vet" in Day Hub offers Pet Hub). Opens its front page; reads nothing there.
const MB_HUBWORDS = { dayhub: "day, planner, schedule, to do, todo, reminders, agenda, morning brief", cruisehub: "cruise, ship, sail, port, cabin, excursion, all aboard", triphub: "trip, travel, flight, hotel, vacation, airport, itinerary, road trip",
  homehub: "house, home, rooms, repairs, filter, appliance, warranty, paint, furnace, hvac, roof", autohub: "car, auto, truck, gas, fuel, mileage, mpg, oil change, tires, mechanic, garage, registration",
  moneyhub: "money, bills, budget, debt, payday, spending, subscriptions, credit score, savings", seniorhub: "senior, seniors, big buttons, easy, simple, grandma, grandpa, parents, scam, scams, letter, mail", granthub: "grant, grants, funding, small business, sba, sam.gov, uei, deadline, application, sponsor, budget", legacyhub: "legacy, estate, will, wills, beneficiary, beneficiaries, final wishes, funeral, memorial, family tree, ancestors, life story, memoir, memories, documents, digital legacy, letters, trusted contacts, executor", toolhub: "tool, tools, wrench, drill, saw, toolbox, tool box, garage, workshop, shop, inventory, kit, project kit, lend, loan, borrow, borrowed, warranty, receipt, maintenance, calibration, crew, job site", savingshub: "savings, save money, deals, coupons, coupon, prices, unit price, compare, grocery, shopping list, price alert, bills, subscriptions, cashback, discounts", emergencyhub: "emergency, prepared, preparedness, emergency plan, disaster, storm, hurricane, tornado, flood, power outage, evacuation, meeting place, emergency contacts, supplies, emergency kit, go bag, checklist", repairhub: "repair, repairs, fix, broken, appliance, appliances, washer, dryer, dishwasher, fridge, refrigerator, furnace, lawn mower, mower, tools, parts, part number, manual, manuals, warranty, warranties, handyman, diy, troubleshoot, diagnose, service pro, plumber, electrician", hubuniverse: "universe, all my hubs, every hub, everything", healthhub: "health, medicine, meds, doctor, blood pressure, vitals, steps, sleep, pills, prescription",
  familyhub: "family, kids, chores, family calendar, family tree, allowance", pethub: "pet, dog, cat, vet, puppy, kitten, shots, rabies, groomer", jobhub: "job, resume, interview, career, cover letter, hiring, work wanted",
  collectionhub: "collection, coins, comics, cards, collectibles, stamps, antiques, vinyl, grading", cookinghub: "cooking, recipe, recipes, dinner, pantry, cookbook, meal, baking" };
const mbHubsOn = () => S.family !== false && mbGrown();
function mbHubs() {
  if (!mbHubsOn()) return [];
  return HUBS.filter(h => h.id !== APP_ID && !h.soon && h.url).map(h => mbRow("hub", h.id, h.icon, h.name, MB_HUBWORDS[h.id] || "", () => mbLeave(hubHref(h.url)), { sub: h.what.split(/ - | — |\. /)[0], w: -6 }));
}
const mbLeave = url => { const a = document.createElement("a"); a.href = url; a.dataset.famopen = "1"; a.style.display = "none"; document.body.appendChild(a); a.click(); a.remove(); };   // the same link the Hub family list opens

// ADD: Brain Dump's sorter, only the kinds this Hub can show (ui.js dumpKindHere), or the Hub's own form filled in (table.add)
const MB_ADDSAY = { todo: ["✅", "to your to-dos"], event: ["⏰", "reminder"], item: ["🛒", "to your shopping list"], note: ["💡", "to your notes"], future: ["🔮", "for future you"] };
const mbDayWord = d => !d ? "" : d === today() ? "Today" : d === addDays(today(), 1) ? "Tomorrow" : `${new Date(d + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}`;
const mbTimeWord = t => !t ? "" : typeof hm === "function" ? hm(t) : t;
// "add" and "write down" are said to the bar; put / save / log / new are too when the kind follows ("new note: ..."), otherwise they are the person's own words ("put out the trash")
const mbStrip = text => String(text).replace(/^\s*(please\s+)?(?:(?:add|write down)(\s+(a|an|the|to|my))?(\s+(to-?do|task|reminder|note|event|item)\b:?)?|(?:new|log|save|put)(\s+(a|an|the|to|my|in))?\s+(to-?do|task|reminder|note|event|item)\b:?)\s+/i, "").trim() || String(text).trim();
// Where an added piece may go. "dump" = this Hub has Brain Dump, so its own rules decide (ui.js dumpKindHere); "tools" = it has none, so reminders go to its
// Calendar and the rest to its Notes (both under Tools, in every Hub), and shopping to the Hub's own list if it has one (table.item); "" = only the Hub's own forms.
const mbWhere = () => { const D = mbT().dump; return D === false ? "" : D === "tools" ? "tools" : mbTry(() => qaTypes().some(t => t[0] === "dump"), false) ? "dump" : ""; };
const mbKind = k => mbWhere() === "dump" ? dumpKindHere(k) : k === "event" ? k : k === "item" && mbT().item ? k : "note";
function mbParse(text) {
  if (!mbWhere() || typeof dumpParse !== "function") return null;
  const L = mbTry(() => dumpParse(mbStrip(text)), []).map(x => ({ rep: "none", day: null, time: null, ...x, kind: mbKind(x.kind) })).slice(0, 12); if (!L.length) return null;
  // a reminder for today with no time said rings at 9 AM; when that has passed, at the next full hour instead
  const h = new Date().getHours(); if (h >= 9 && !/\b(0?9|nine)\b/i.test(text)) L.forEach(x => { if (x.kind === "event" && (x.day || today()) === today() && (x.time || "09:00") === "09:00") { x.day = today(); x.time = h >= 23 ? "23:55" : String(h + 1).padStart(2, "0") + ":00"; } });
  return L;
}
const mbRemWhen = x => [mbDayWord(x.day || today()), mbTimeWord(x.time || "09:00"), x.rep && x.rep !== "none" ? mbTry(() => REPEATS[x.rep], "") : ""].filter(Boolean).join(", ");
const mbAddLine = x => `${MB_ADDSAY[x.kind][0]} ${x.title}${x.kind === "event" ? ` · ${mbRemWhen(x)}` : ""}`;
function mbSaveTools(L) { let ev = 0, no = 0, it = 0;
  L.forEach(x => { if (x.kind === "event") { ev++; S.events.push({ id: uid(), day: x.day || today(), time: x.time || "09:00", title: x.title, where: "", rep: x.rep || "none" }); } else if (x.kind === "item") { it++; mbT().item(x.title); }
    else { no++; S.notes.push({ id: uid(), text: x.title, pinned: false, updated: new Date().toISOString() }); } });
  return [it ? `${it} to your grocery list` : "", ev ? `${ev} reminder${ev === 1 ? "" : "s"} to Calendar` : "", no ? `${no} to Notes` : ""].filter(Boolean).join(", ") + (ev || no ? ", under Tools" : ""); }
function mbAddRow(text) {                                                       // one answer for all of it: each piece on its own line, where it goes, tap = add all
  const L = mbParse(text); if (!L) return null;
  const one = L.length === 1 && L[0], tools = mbWhere() === "tools", fresh = () => L.map(x => ({ ...x }));
  return { k: "add", id: "add", ic: "＋", t: one ? `Add “${one.title}”` : `Add these ${L.length}`, lines: one ? null : L.map(mbAddLine),
    sub: one ? (one.kind === "event" ? `${MB_ADDSAY.event[0]} ${mbRemWhen(one)}${tools ? " · in Calendar, under Tools" : ""}` : `${MB_ADDSAY[one.kind][0]} ${one.kind === "item" && tools ? "to your grocery list" : MB_ADDSAY[one.kind][1]}${one.kind === "note" && tools ? ", under Tools" : ""}`) : "",
    edit: tools ? null : () => { openQA("dump"); DUMP = fresh(); const ta = document.querySelector("#qaForm [name=dump]"); if (ta) ta.value = text; drawDump(); },
    run: tools ? () => { snap(); const said = mbSaveTools(fresh()); save(); render(); mbTry(buzz); toast(`Added ${said} ✓`, true); }
      : () => { DUMP = fresh(); const words = DUMP.map(x => x.title).join(" "); snap(); const said = dumpAdd(); mbTry(() => futureCheck(words)); save(); render(); mbTry(buzz); toast(`Added ${said} ✓${typeof bxDumpWhere === "function" ? bxDumpWhere() : ""}`, true); } };
}
const mbNoteRow = text => ({ k: "add", id: "note", ic: "📝", t: `Keep “${String(text).trim().slice(0, 60)}” as a note`, sub: "📝 to your notes, under Tools",
  run: () => { snap(); S.notes.push({ id: uid(), text: String(text).trim().slice(0, 2000), pinned: false, updated: new Date().toISOString() }); save(); render(); toast("Note saved ✓ It's in Notes, under Tools", true); } });

// ------------------------------------------------------------ 3. THE ANSWERS
function mbAnswers(text) {
  const Q = mbQuery(text); if (!Q.full) return mbEmpty();
  if (/^[a-z]$/.test(Q.full)) {                                                // one letter so far: pages, then their own things, that start with it (never 'Add "E"')
    const at = k => MB.list.filter(c => c.k === k && c.T.startsWith(Q.full)), go = at("go"), find = at("find"), n = mbMax(), g = Math.max(Math.ceil(n / 2), n - find.length), L = go.slice(0, g).concat(find).slice(0, n);
    if (!L.length) return mbEmpty(); L.none = false; return L; }
  const t0 = performance.now(), T = mbT(), max = mbMax(); let hits = [];
  for (const c of MB.list) { const s = mbScore(Q, c, false); if (s >= 38) hits.push([s, c]); }
  if (hits.length < 2 || Math.max(...hits.map(h => h[0])) < 60) { const have = new Set(hits.map(h => h[1])); for (const c of MB.list) if (!have.has(c)) { const s = mbScore(Q, c, true) - 6; if (s >= 38) hits.push([s, c]); } }
  hits.sort((a, b) => b[0] - a[0]); const best = hits.length ? hits[0][0] : 0;
  const own = (mbTry(() => (T.add && !(T.logs && MB_CHORE.test(text.trim())) ? T.add(text, Q) : []), []) || []).filter(Boolean).map((r, i) => ({ k: "add", id: "own" + i, ic: "＋", ...r }));   // the Hub's own forms, filled in
  const w = mbTry(() => dumpWhen(text), {}), verb = MB_ADDVERB.test(String(text).trim()), when = !!(w.day || w.time || w.rep), many = mbTry(() => dumpSplit(text).length, 1) > 1;
  const sure = own.some(r => r.sure) || ((verb || many || (when && Q.words.length >= 2)) && best < 88), maybe = sure || Q.words.length >= 2 || best < 60;
  const add = own.length && own[0].only ? null : maybe ? mbAddRow(text) : null, srch = mbTry(() => (T.search ? T.search(String(text).trim(), Q) : null), null), q = /\?\s*$|^(how|why|what|which|who|should|can|could|is|are|does|do)\b/i.test(String(text).trim());
  const ask = T.ask && (q || best < 60) ? mbTry(() => (!T.askWhen || T.askWhen() ? mbAskRow(text) : null), null) : null;
  const adds = own.concat(add ? [add] : []).slice(0, sure ? 2 : 1), tail = [srch, ask].filter(Boolean), none = !hits.length;
  const keep = (adds.length ? (sure ? adds.length : 1) : 0) + tail.length, picked = [], seen = {};
  for (const [, c] of hits) { if (picked.length >= Math.max(1, max - keep)) break; const kind = c.k + (c.g || ""); if (c.k !== "go" && (seen[kind] = (seen[kind] || 0) + 1) > (c.k === "hub" ? (best >= 88 ? 1 : 2) : 4)) continue; picked.push(c); }
  let rows = sure ? adds.concat(picked, tail) : picked.concat(adds, tail);
  if (none && !add && !own.length && S.notes && mbTry(() => (T.note ? T.note() : true), true)) rows.unshift(mbNoteRow(text));
  rows = rows.slice(0, max); rows.none = none; MB.ms = performance.now() - t0; return rows;
}
const mbAskRow = text => ({ k: "ask", id: "ask", ic: "✨", t: `Ask ${APP_NAME}'s AI helper`, sub: "Opens Ask with your words in the box. Nothing is sent until you tap there.", run: () => mbT().ask(String(text).trim()) });
// An empty box: what fits this Hub and the moment, then the last things used
function mbEmpty() {
  const by = new Map(MB.list.map(c => [c.id, c])), max = mbMax(), used = (mbRead().used || []).map(u => by.get(u[0])).filter(Boolean).slice(0, max === 4 ? 2 : 4);
  const tips = [], put = r => { const c = typeof r === "string" ? by.get(r.includes(":") ? r : "go:" + r) : r && r.t ? r : null; if (c && !tips.some(x => x.id === c.id) && !used.some(x => x.id === c.id)) tips.push(c); };
  (mbTry(() => mbT().now(new Date().getHours()), []) || []).forEach(put); ["cal", "notes", "calc"].forEach(k => tips.length < 3 && put(k));
  const rows = tips.slice(0, 3).map(c => ({ ...c, tip: 1 })).concat(used.map(c => ({ ...c, last: 1 }))); rows.empty = true; return rows;
}
function mbUsed(c) { if (!/^(go|find|hub):/.test(c.id || "") || (c.k === "find" && mbT().quiet)) return; const x = mbRead(); x.used = [[c.id, today()]].concat((x.used || []).filter(u => u && u[0] !== c.id)).slice(0, 12); mbWrite(x); }

// ------------------------------------------------------------ 4. THE BOX ON SCREEN
const mbEl = () => document.getElementById("mbPanel");
const mbIsOpen = () => { const el = mbEl(); return !!el && !el.classList.contains("hidden"); };
function mbCss() {
  if (document.getElementById("mbCss")) return;
  const st = document.createElement("style"); st.id = "mbCss";
  st.textContent = `
#mbPanel { position: fixed; inset: 0; z-index: 9300; display: flex; justify-content: center; background: rgba(8, 10, 24, .5); font-family: Inter, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; color: #1d1b2e; text-align: left; }
#mbPanel.hidden { display: none; }
body.mb-open { overflow: hidden; }
body.mb-open .toast { z-index: 9350; }
.mb-sheet { width: 100%; max-width: 560px; height: 100%; display: flex; flex-direction: column; background: #f7f7fb; box-sizing: border-box; padding-top: env(safe-area-inset-top, 0px); }
.mb-head { display: flex; align-items: center; gap: 6px; padding: 8px 10px 8px 4px; background: #fff; border-bottom: 2px solid var(--mba); }
.mb-back { flex: none; width: 44px; height: 44px; border: 0; background: transparent; color: #1d1b2e; font: inherit; font-size: 22px; cursor: pointer; border-radius: 12px; }
#mbPanel .mb-in { flex: 1; min-width: 0; width: auto; height: 46px; margin: 0; padding: 0 12px; border: 1.5px solid #d9d7e4; border-radius: 23px; background: #fff; color: #1d1b2e; font: inherit; font-size: 17px; box-shadow: none; outline: none; -webkit-appearance: none; appearance: none; }
#mbPanel .mb-in::placeholder { color: #6c6981; opacity: 1; }
#mbPanel .mb-in:focus { border-color: var(--mba); }
#mbPanel .mb-in::-webkit-search-cancel-button { display: none; }
.mb-list { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 8px 10px calc(16px + var(--kb, 0px) + env(safe-area-inset-bottom, 0px)); }
.mb-lab { display: flex; align-items: center; justify-content: space-between; min-height: 32px; margin: 4px 6px 2px; font-size: 13px; font-weight: 800; color: #5d5a70; }
.mb-lab button, .mb-change { min-height: 40px; padding: 4px 10px; border: 0; background: transparent; color: #3b3850; font: inherit; font-size: 14px; font-weight: 700; text-decoration: underline; cursor: pointer; }
.mb-none { margin: 10px 6px 8px; font-size: 16px; line-height: 1.4; color: #3b3850; overflow-wrap: anywhere; }
.mb-row { position: relative; width: 100%; min-height: 54px; display: flex; align-items: center; gap: 10px; margin: 0 0 6px; padding: 7px 10px; border: 1.5px solid #e6e4ee; border-radius: 14px; background: #fff; color: #1d1b2e; font: inherit; text-align: left; cursor: pointer; box-sizing: border-box; }
.mb-row.on, .mb-row:focus-visible { border-color: var(--mba); box-shadow: 0 0 0 2px color-mix(in srgb, var(--mba) 35%, transparent); outline: none; }
.mb-ic { flex: none; width: 34px; height: 34px; display: grid; place-items: center; border-radius: 10px; background: color-mix(in srgb, var(--mba) 15%, #fff); font-size: 19px; line-height: 1; }
.mb-tx { flex: 1; min-width: 0; } .mb-tx b { display: block; font-size: 16px; font-weight: 700; line-height: 1.25; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow-wrap: anywhere; }
.mb-tx small { display: block; margin-top: 1px; font-size: 13px; line-height: 1.3; color: #5d5a70; overflow-wrap: anywhere; } .mb-tx i { display: block; font-style: normal; font-size: 14px; line-height: 1.45; color: #3b3850; overflow-wrap: anywhere; }
.mb-do { flex: none; padding: 6px 10px; border-radius: 10px; font-size: 14px; font-weight: 800; background: #efeef5; color: #3b3850; }
.mb-row.add .mb-do { background: #1d1b2e; color: #fff; }
.mb-change { display: block; margin: -4px 0 6px auto; }
.mb-foot { margin: 10px 6px 0; font-size: 13px; line-height: 1.4; color: #6c6981; }
#mbPanel.big .mb-row { min-height: 66px; } #mbPanel.big .mb-tx b { font-size: 20px; } #mbPanel.big .mb-tx small, #mbPanel.big .mb-tx i { font-size: 16px; } #mbPanel.big .mb-in { font-size: 20px; height: 52px; } #mbPanel.big .mb-ic { width: 42px; height: 42px; font-size: 24px; }
@media (min-width: 700px) { .mb-sheet { height: auto; max-height: 80vh; align-self: flex-start; margin-top: 24px; border-radius: 20px; overflow: hidden; box-shadow: 0 24px 60px rgba(0, 0, 0, .4); } }
@supports not (background: color-mix(in srgb, red 50%, blue)) { .mb-ic { background: #efeef5; } .mb-row.on, .mb-row:focus-visible { box-shadow: 0 0 0 2px #c9c6d8; } }`;
  document.head.appendChild(st);
}
function mbOpen(talk) {
  if (mbIsOpen()) return; mbCss(); if (typeof hubPanStop === "function") hubPanStop();
  let el = mbEl(); if (!el) { el = document.createElement("div"); el.id = "mbPanel"; el.className = "hidden"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Marvel Bar"); document.body.appendChild(el); mbWire(el); }
  MB.q = ""; MB.at = -1; mbCollect(); el.style.setProperty("--mba", mbAccent()); el.classList.toggle("big", mbBig());
  el.innerHTML = `<div class="mb-sheet"><form class="mb-head" data-mbform="1"><button type="button" class="mb-back" data-mbx="1" aria-label="Close">←</button>
    <input class="mb-in" type="search" name="mb" placeholder="${esc(MB_SAY)}" aria-label="${esc(MB_SAY)}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="go" maxlength="400" role="combobox" aria-expanded="true" aria-controls="mbList"></form>
    <div class="mb-list" id="mbList"></div></div>`;
  el.classList.remove("hidden"); document.body.classList.add("mb-open"); mbTry(() => { history.pushState({ mb: 1 }, ""); MB.hist = 1; });
  mbDrawList(); const i = el.querySelector(".mb-in"); i.focus({ preventScroll: true });
  if (talk) setTimeout(() => mbTalk(i), 80);                                     // the mic is voicefill.js's own, at the right end of the box
}
const MB_SAY = "What would you like to do?";
const mbAccent = () => mbTry(() => mbT().color || mbColor(), "") || "#6366f1";
function mbTalk(i) { if (!i || !i.isConnected) return; const r = i.getBoundingClientRect();
  i.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, button: 0, clientX: r.right - 14, clientY: r.top + r.height / 2 })); }
function mbClose(fromPop, then) {
  const el = mbEl(); if (!el || el.classList.contains("hidden")) { if (then) then(); return; }
  if (document.activeElement && el.contains(document.activeElement)) document.activeElement.blur();
  el.classList.add("hidden"); el.innerHTML = ""; document.body.classList.remove("mb-open"); MB.list = []; MB.rows = []; MB.q = "";   // what was typed goes with it
  MB.then = then || null;
  if (!fromPop && MB.hist) { MB.hist = 0; MB.skip = 1; MB.then_t = setTimeout(() => { MB.skip = 0; mbThen(); }, 1500); try { history.back(); } catch (e) { MB.skip = 0; mbThen(); } }   // our own Back step first, then the page: its own step lands on top
  else { MB.hist = 0; mbThen(); }
}
function mbThen() { clearTimeout(MB.then_t); const f = MB.then; MB.then = null; if (!f) return;
  try { f(); } catch (e) { toast("That isn't here any more"); }
  mbSyncBack();
}
function mbSyncBack() {                                                         // yourai.js opens pages the same way
  mbTry(() => { if (MODE === "health" && typeof hwSyncSoon === "function") hwSyncSoon(); else if (MODE === "family" && typeof fhSyncSoon === "function") fhSyncSoon(); else if (MODE === "money" && typeof mtSyncSoon === "function") mtSyncSoon();
    else if (MODE === "cruise" && typeof ctSyncSoon === "function") ctSyncSoon(); else if (MODE === "trip" && typeof ttSyncSoon === "function") ttSyncSoon(); else if (MODE === "home" && typeof htSyncSoon === "function") htSyncSoon(); else if (MODE === "auto" && typeof atSyncHistory === "function") setTimeout(atSyncHistory, 0); }); }   // each Hub's own Back steps
function mbPop() {                                                              // app.js's first Back listener asks this before any Hub's: true = it was ours
  if (MB.skip) { MB.skip = 0; setTimeout(mbThen, 0); return true; }
  if (mbIsOpen()) { MB.hist = 0; mbClose(true); return true; }
  MB.page = "";   // 12/16: a page was left. Here, because the Calendar and Notes keep their Back step to themselves
  return false;
}
const MB_DO = { go: "Open", find: "Open", hub: "Open ↗", add: "Add", ask: "Ask", search: "Search" };
function mbRowHtml(c, i) {
  return `<button type="button" class="mb-row ${c.k}${i === MB.at ? " on" : ""}" data-mbi="${i}"><span class="mb-ic" aria-hidden="true">${esc(c.ic || "•")}</span><span class="mb-tx"><b>${esc(c.t)}</b>${c.sub ? `<small>${esc(c.sub)}</small>` : ""}${(c.lines || []).map(l => `<i>${esc(l)}</i>`).join("")}</span><span class="mb-do" aria-hidden="true">${esc(c.say || MB_DO[c.k] || "Open")}</span></button>${c.edit ? `<button type="button" class="mb-change" data-mbedit="${i}">Change it first</button>` : ""}`;
}
function mbDrawList() {
  const box = document.getElementById("mbList"); if (!box) return; const R = MB.rows = mbAnswers(MB.q); let h = "";
  if (R.empty) { const a = R.filter(c => c.tip), b = R.filter(c => c.last);
    h = (a.length ? `<div class="mb-lab"><span>Try one of these</span></div>${a.map(c => mbRowHtml(c, R.indexOf(c))).join("")}` : "")
      + (b.length ? `<div class="mb-lab"><span>Last used</span><button type="button" data-mbclear="1">Clear</button></div>${b.map(c => mbRowHtml(c, R.indexOf(c))).join("")}` : "")
      + `<p class="mb-foot">Find your things, open a page${mbParseOn() ? ", or say what to add" : ""}. It all stays on this phone.</p>`; }
  else h = (R.none ? `<p class="mb-none">Nothing in ${esc(APP_NAME)} matches that.</p>` : "") + R.map(mbRowHtml).join("");
  box.innerHTML = h;
}
const mbParseOn = () => !!mbT().add || mbTry(() => !!mbParse("milk"), false);
function mbPick(i) {
  const c = MB.rows[i]; if (!c) return; mbUsed(c); mbClose(false, () => { mbOn(c.id); mbRun(c.run); });
}
function mbWire(el) {
  el.addEventListener("click", e => {
    e.stopPropagation(); const b = e.target.closest("button"); if (!b) { if (e.target === el) mbClose(); return; }
    const d = b.dataset; if (d.mbx) return mbClose(); if (d.mbi !== undefined) return mbPick(Number(d.mbi));
    if (d.mbedit !== undefined) { const c = MB.rows[Number(d.mbedit)]; return c && mbClose(false, c.edit); }
    if (d.mbclear) { const x = mbRead(); delete x.used; mbWrite(x); mbDrawList(); }
  });
  el.addEventListener("input", e => { if (!e.target.classList.contains("mb-in")) return; e.stopPropagation(); MB.q = e.target.value; MB.at = -1; mbDrawList(); });
  el.addEventListener("change", e => e.stopPropagation());
  el.addEventListener("submit", e => { e.preventDefault(); e.stopPropagation(); mbEnter(); });
  el.addEventListener("keydown", e => {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); return mbClose(); }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return; const n = MB.rows.length; if (!n) return; e.preventDefault();
    MB.at = (MB.at + (e.key === "ArrowDown" ? 1 : MB.at < 0 ? 0 : -1) + n) % n; el.querySelectorAll(".mb-row").forEach(b => { const on = Number(b.dataset.mbi) === MB.at; b.classList.toggle("on", on); if (on) b.scrollIntoView({ block: "nearest" }); });
  });
}
function mbEnter() {                                                            // Enter opens the first answer; adding always takes a tap on Add (or a second Enter)
  const i = MB.at >= 0 ? MB.at : 0, c = MB.rows[i]; if (!c || MB.rows.empty && MB.at < 0) return;
  if (c.k !== "add") return mbPick(i);
  const b = mbEl().querySelector(`[data-mbi="${i}"]`); if (b) { MB.at = i; b.classList.add("on"); b.focus(); }
}

// ------------------------------------------------------------ 5. SHARED BY THE HUBS' TABLES
// Open something the way a finger does: a real button with the Hub's own data-* attributes, pressed inside the page. Every Hub listens for those on the
// document (and keeps the phone's Back button in step there), so the bar never reaches into a Hub's own state.
function mbTap(attrs) { const b = document.createElement("button"); b.type = "button"; b.hidden = true; Object.entries(attrs || {}).forEach(([k, v]) => { b.dataset[k] = v; }); document.body.appendChild(b); try { b.click(); } finally { b.remove(); } }
const mbRun = r => typeof r === "function" ? r() : [].concat(r || []).forEach(mbTap);
const mbWhen = (d, t) => { if (!/^\d{4}-\d{2}-\d{2}/.test(d || "")) return ""; const day = d.slice(0, 10), n = daysUntil(day), w = n === 0 ? "Today" : n === 1 ? "Tomorrow" : n === -1 ? "Yesterday"
  : parseDay(day).toLocaleDateString(undefined, { ...(n > 0 && n < 7 ? { weekday: "short" } : {}), month: "short", day: "numeric", ...(day.slice(0, 4) !== today().slice(0, 4) ? { year: "numeric" } : {}) }); return w + (t ? ", " + mbTimeWord(t) : ""); };
// An account or card number inside a bank's own text (or a bill's name) never shows and never matches: 5 or more digits, also in groups ("4412 9988 7766"), and "XXXX1234"
const mbNum = s => String(s || "").replace(/([xX*#]+[\s-]*)?\d(?:[\s-]?(?:\d|[xX*#]+(?=[\s-]?\d)))*/g, (m, pre, at, all) => { const own = pre && /[A-Za-z]/.test(all[at - 1] || "") ? pre : "";   // the x of "Box 12345" is the word's
  return m.replace(/\D/g, "").length >= 5 || (pre && !own && pre.trim().replace(/-/g, "").length > 1) ? own + "•••" : m; }).replace(/\s+/g, " ").trim();
const mbHash = s => { let h = 5381; for (const c of String(s)) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); };   // "Last used" keeps ids: a thing known only by its words gets this instead of them
const mbJoin = (...a) => a.filter(Boolean).join(" · ");
// Settings, at one of its boxes. A box that isn't there for this Hub (or is empty) is left out of the answers.
const mbSet = id => () => { mbTap({ open: "sheet" }); setTimeout(() => { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 80); };
const mbGrown = () => !mbT().adult || !!mbT().adult();
const mbCalDay = d => () => { bxOpen("cal"); if (!document.body.classList.contains("bx-on")) return; const n = new Date(), y = Number(d.slice(0, 4)), m = Number(d.slice(5, 7)); BX.month = (y - n.getFullYear()) * 12 + m - 1 - n.getMonth(); BX.day = d; bxDraw(); };
const mbNoteOpen = id => () => { bxOpen("notes"); BX.edit = id; bxDraw(); };
const MB_COMMON = [
  ["settings", "⚙️", "Settings", "options, preferences, setup", { open: "sheet" }, mbGrown],
  ["textsize", "🔠", "Text size", "bigger text, bigger letters, larger words, font size, can't read it, small print", mbSet("textBox"), mbGrown], ["theme", "🌓", "Light or dark", "dark mode, light mode, night mode, too bright, too dark, white background, black background, theme", mbSet("themeBox")], ["tell", "🛠️", "Report a problem", "bug, broken, not working, contact, feedback, send an idea, suggestion", mbSet("tellBox"), mbGrown],
  ["cal", "📅", "Calendar", "month, dates, schedule, when is", { bx: "cal" }],
  ["notes", "📝", "Notes", "memo, jot, write it down, my notes", { bx: "notes" }, mbGrown],
  ["calc", "🧮", "Calculator", "math, add up, percent, tip", { bx: "calc" }],
  ["dump", "🧠", "Brain dump", "everything on my mind, sort my thoughts, quick add", { dump: "1" }, () => mbWhere() === "dump"],
  ["ask", "💡", "Ask the AI helper", "ai, question, assistant", { ask: "open" }, () => aiOn() && !!mbT().ask && (!mbT().askWhen || mbT().askWhen())],
  ["yourai", "✨", "Your AI", "ai credits, credits, how many answers left, ai usage, what can ai do", () => yaGo(), () => mbGrown() && (aiOn() || creditsOn())],
  ["remind", "⏰", "Reminders", "alerts, notifications, reminder settings", mbSet("remindBox"), mbGrown],
  ["backup", "☁️", "Backup", "back up, save my data, google drive, sync, restore, new phone", mbSet("syncBox"), mbGrown],
  ["data", "💾", "My data", "download, export, copy of my data, erase, delete everything, start over", mbSet("dataBox"), mbGrown],
  ["gcal", "🗓️", "Google Calendar", "phone calendar, samsung calendar, connect calendar, my hubs calendar", mbSet("gcalBox"), mbGrown],
  ["gsheet", "📊", "Google Sheet", "spreadsheet, excel, sheets", mbSet("sheetBox"), () => mbGrown() && typeof sheetHas === "function" && sheetHas()],
  ["fam", "🌐", "Hub family", "other apps, other hubs, more apps, send an app, link my hubs, connect my hubs" + (typeof HL_KEYS !== "undefined" && HL_KEYS[MODE] && !STORE_MODE ? ", show dates from my other hubs" : ""), mbSet("famBox"), () => mbHubsOn()],
  ["share", "✨", "Share the Magic", "tell a friend, share this app, recommend", { stm: "1" }, mbGrown],
  ["tour", "🎓", "How it works", "tour, tutorial, help, guide, learn", { tour: "1" }],
  ["upd", "🔄", "Check for updates", "update, version, new version", { updcheck: "1" }, mbGrown],
];
function mbAskPut(text) { mbTap({ ask: "open" }); const i = document.querySelector("#askSheet input[name=q]"); if (i) { i.value = text.slice(0, 400); i.dispatchEvent(new Event("input", { bubbles: true })); i.focus(); } }   // in the box, not sent

// The person's own shared things: notes everywhere, and the events, to-dos, lists and bills of a Hub that shows those cards (BASE). table.card(k) opens a card there.
const mbNotes = () => mbGrown() ? (S.notes || []).filter(n => n && n.text).map(n => mbFind("note:" + n.id, "📝", n.text.split("\n")[0], mbJoin("Note", mbWhen(String(n.updated || "").slice(0, 10))), mbNoteOpen(n.id), { g: "note", m: n.text.slice(0, 600), w: -2 })) : [];
function mbShared() {
  const t = today(), has = k => BASE.includes(k), card = mbT().card || (() => () => {}), out = mbNotes();
  (S.events || []).forEach(e => { if (!e || !e.title || !e.day) return; const d = e.rep && e.rep !== "none" ? mbTry(() => mbNextDay(e), e.day) : e.day; out.push(mbFind("ev:" + e.id, "📅", e.title, mbJoin(mbWhen(d, e.time), e.where, e.rep && e.rep !== "none" ? REPEATS[e.rep] : ""), mbT().event ? mbT().event(e.id, d) : mbCalDay(d), { g: "event", y: "event, appointment, plan", m: e.where || "", w: d >= t ? 3 : -8 })); });
  if (has("todos")) (S.todos || []).filter(x => x && x.title).forEach(x => out.push(mbFind("todo:" + x.id, x.done ? "☑️" : "✅", x.title, mbJoin("To-do", x.done ? "done" : "", x.due ? `by ${mbWhen(x.due)}` : "", x.rep && x.rep !== "none" ? REPEATS[x.rep] : ""), card("todos"), { g: "todo", w: x.done ? -8 : 2 })));
  if (has("lists")) (S.lists || []).forEach(l => { if (!l) return; const open = mbListOpen(l.id, card), items = (l.items || []).filter(i => i && i.text); out.push(mbFind("list:" + l.id, "🛒", l.name, `${items.filter(i => !i.done).length} on it`, open, { g: "list", y: "list" })); items.forEach(i => out.push(mbFind("item:" + i.id, "🛒", i.text, mbJoin(`On ${l.name}`, i.done ? "done" : ""), open, { g: "item", w: i.done ? -10 : -2 }))); });
  if (has("bills") && !mbT().ownBills) (S.bills || []).filter(b => b && b.name).forEach(b => out.push(mbFind("bill:" + b.id, "💳", mbNum(b.name), mbBillSub(b, money), card("bills"), { g: "bill", y: "bill, due, payment", w: 3 })));
  return out;
}
const mbNextDay = e => { if (e.day >= today()) return e.day; for (let i = 0; i < 370; i++) { const d = addDays(today(), i); if (occursOn(e, d)) return d; } return e.day; };
const mbListOpen = (id, card) => () => { S.listSel = id; saveLocal(); mbRun(card("lists")); };
const mbBillSub = (b, $) => { const d = mbTry(() => nextDue(b), ""), day = d && d.date ? d.date : d; return mbJoin(Number(b.amount) ? $(Number(b.amount)) : "", typeof day === "string" && day ? `due ${mbWhen(day)}` : b.day ? `due on the ${b.day}${["th", "st", "nd", "rd"][b.day % 10 < 4 && ~~(b.day / 10) !== 1 ? b.day % 10 : 0]}` : ""); };
// A card on a one-page Home (the classic looks): unfold it, go to it; one they had hidden comes back, and says so
const mbCardTitle = k => (CARDS[k] && CARDS[k].title) || "That card";
function mbUnhide(k) { if (!(S.hidden || []).includes(k)) return false; S.hidden = S.hidden.filter(x => x !== k); save(); toast(`${mbCardTitle(k)} was hidden. It's back on your screen.`); return true; }
const mbCardClassic = k => () => { mbUnhide(k); if (typeof shellClick === "function") shellClick({ bubble: k }); mbScroll(`#cards [data-card="${k}"]`); };
const mbScroll = sel => setTimeout(() => { const el = document.querySelector(sel); if (el) el.scrollIntoView({ behavior: "smooth", block: "center" }); }, 90);

// Open a form the Hub already has and fill it in. Nothing is saved until the person taps that form's own button.
function mbFill(sel, vals, tries = 0) {
  const f = document.querySelector(sel); if (!f) { if (tries < 14) setTimeout(() => mbFill(sel, vals, tries + 1), 90); return; }
  Object.entries(vals).forEach(([n, v]) => { if (v === "" || v == null) return; const L = [...f.querySelectorAll(`[name="${n}"]`)]; if (!L.length) return;
    if (L[0].type === "radio") { const r = L.find(x => x.value === String(v)); if (r) r.checked = true; } else if (L[0].type === "checkbox") L[0].checked = !!v; else { if (L[0].tagName === "SELECT" && ![...L[0].options].some(o => o.value === String(v))) return; L[0].value = v; }
    L[0].dispatchEvent(new Event("input", { bubbles: true })); L[0].dispatchEvent(new Event("change", { bubbles: true })); });
  f.scrollIntoView({ block: "nearest" });
}
const mbForm = (ic, t, open, sel, vals, sub) => ({ ic, t, sub: sub || "Opens the form, filled in. You check it and save.", sure: true, say: "Open", run: () => { mbRun(open); setTimeout(() => mbFill(sel, vals), 90); } });
const mbQa = (ic, t, type, vals, sub) => mbForm(ic, t, () => openQA(type), "#qaForm", vals, sub);
// "spent 45 at Kroger", "$12 lunch", "45 dollars for gas" -> {amt, what}
function mbSpent(text) {
  const s = String(text).trim(); let m = s.match(/^(?:i\s+)?(?:spent|paid|bought)\s+\$?\s*(\d[\d,]*(?:\.\d{1,2})?)\s*(?:dollars?|bucks)?\s*(?:(?:on|for|at)\s+(.+))?$/i) || s.match(/^\$\s*(\d[\d,]*(?:\.\d{1,2})?)\s+(?:(?:on|for|at)\s+)?(.+)$/i) || s.match(/^(\d[\d,]*(?:\.\d{1,2})?)\s*(?:dollars?|bucks)\s+(?:(?:on|for|at)\s+)?(.+)$/i);
  if (m) return { amt: m[1].replace(/,/g, ""), what: mbCap((m[2] || "").trim()) };
  m = s.match(/^(?:i\s+)?(?:spent|paid)\s+(?:(?:on|for)\s+)?(.+?)\s+\$?\s*(\d[\d,]*(?:\.\d{1,2})?)$/i); return m ? { amt: m[2].replace(/,/g, ""), what: mbCap(m[1]) } : null;
}
// "rent 900 due the 1st", "add electric bill $120 on the 15th" -> {name, amount, day}
function mbBillText(text) {
  const s = String(text).trim(); if (!/\b(bill|due|rent|mortgage|every month|monthly)\b/i.test(s)) return null; const d = s.match(/\b(?:due|on|by|every)?\s*(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)\b/i), rest = d ? s.replace(d[0], " ") : s, a = rest.match(/\$\s*(\d[\d,]*(?:\.\d{1,2})?)/) || rest.match(/\b(\d[\d,]*(?:\.\d{1,2})?)\b/); if (!d && !a) return null;
  const name = mbCap((a ? rest.replace(a[0], " ") : rest).replace(/^\s*(please\s+)?(add|new|log|put)\s+(a|an|my|the)?\s*/i, "").replace(/\b(bill|due|dollars?|bucks|every month|monthly|is|for|of|on|the|at|by)\b/gi, " ").replace(/\s+/g, " ").trim());
  return { name, amount: a ? a[1].replace(/,/g, "") : "", day: d && Number(d[1]) >= 1 && Number(d[1]) <= 31 ? String(Number(d[1])) : "" };
}
const mbCap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const mbEvery = text => { const m = String(text).match(/\bevery\s+(?:(\d{1,2}|other|two|three|four|six)\s+)?(day|week|month|year)s?\b/i); if (!m) return null; const n = { other: 2, two: 2, three: 3, four: 4, six: 6 }[(m[1] || "").toLowerCase()] || Number(m[1]) || 1; return { every: String(n), unit: m[2].toLowerCase() + "s", rest: String(text).replace(m[0], " ").replace(/\s+/g, " ").trim() }; };

// ------------------------------------------------------------ 6. THE HUBS
// One table per Hub: go = its pages [id, emoji, name, "other words", what to press (attributes, a list of them, or a function), when it's there, small line];
// find() = the person's own things (papers they filed in a vault are never in it, only the vault's page); add(text) = its own forms, filled in; now(hour) = what fits the moment; search(text) = its own search page;
// card(k) = how a shared card opens; ready / color / big / adult / hubs / dump / ask / askWhen. Nothing in a table writes or sends on its own.

// ---- DAY HUB. Never: a "Future me" note's words (sealed until its day), gift ideas, tracking numbers, booking numbers, pay.
const mbDay = k => () => dtOn() ? mbTap({ dtgo: "x", dtcard: k, dtshow: "1" }) : mbCardClassic(k)();
const mbPack = k => () => PACKS[S.pack].cards.includes(k);
MB_TABLES.day = {
  card: mbDay, ask: mbAskPut, askWhen: () => aiOn(), event: (id, d) => dtOn() ? { dtevedit: id } : mbCalDay(d),
  go: [["schedule", "📅", "Today's schedule", "schedule, today, plans, agenda, appointments", mbDay("schedule")], ["tomorrow", "🌅", "Tomorrow", "whats on tomorrow", mbDay("tomorrow"), () => new Date().getHours() >= 15], ["reset", "🌙", "Nightly reset", "close the day, wind down, bedtime", mbDay("reset"), () => new Date().getHours() >= 18],
    ["weather", "⛅", "Weather", "rain, temperature, forecast, sunny", mbDay("weather")], ["top3", "🎯", "Top 3 today", "top three, priorities, focus", mbDay("top3")], ["todos", "✅", "To-do list", "to do, todo, to dos, tasks, chores", mbDay("todos")], ["lists", "🛒", "Lists", "grocery, groceries, shopping, list", mbDay("lists")],
    ["routines", "🔁", "Routines", "habit, habits, morning steps", mbDay("routines")], ["leave", "🔑", "Don't forget", "leaving, keys, wallet, take with me", mbDay("leave")], ["errands", "🚗", "Errand run", "errands, stops, store run", mbDay("errands"), () => errandStops().length > 0], ["bills", "💳", "Bills due", "bills, due, pay", mbDay("bills")],
    ["budget", "💵", "Budget", "budget, spending, spent", mbDay("budget")], ["payday", "💰", "Payday", "paycheck, next check", mbDay("payday")], ["work", "⏱️", "Work hours", "work, shift, hours, clock in", mbDay("work")], ["count", "⏳", "Countdowns", "days until, countdown", mbDay("countdowns")], ["people", "🎂", "People and dates", "birthday, birthdays, anniversary, gift", mbDay("people")],
    ["future", "🔮", "Future me", "letter to myself, remind me when", mbDay("future")], ["packages", "📦", "Packages and returns", "package, delivery, tracking, return, returns", mbDay("packages")], ["trips", "✈️", "Trips", "trip, cruise, vacation", mbDay("trips")], ["homeup", "🏠", "Home upkeep", "filter, house, maintenance", mbDay("home")], ["autoup", "🚗", "Car upkeep", "oil change, car, tires", mbDay("auto")],
    ["brief", "☀️", "Morning brief", "brief, briefing, whats today", { brief: "open" }], ["pulse", "💓", "Life pulse", "pulse, how am i doing", { pulse: "1" }], ["arrange", "↕️", "Arrange my screen", "move cards, hide a card, order", { arrange: "1" }],
    ["loads", "🚚", "Today's loads", "load, loads, pickup, delivery", mbDay("loads"), mbPack("loads")], ["route", "🛣️", "Route weather", "route", mbDay("route"), mbPack("route")], ["jobs", "🔧", "Today's jobs", "job, jobs", mbDay("jobs"), mbPack("jobs")], ["nextup", "🗓️", "Next up", "meeting, meetings", mbDay("nextup"), mbPack("nextup")], ["games", "🏟️", "Today's games", "game, games, scores", mbDay("games"), mbPack("games")],
    ["look", "🎨", "Classic look", "old look, change the look, theme", { dtgo: "classic" }, () => dtOn()]],
  find: () => { const out = mbShared(), t = today();
    (S.countdowns || []).filter(c => c && c.title && (c.date || "") >= t).forEach(c => out.push(mbFind("cd:" + c.id, "⏳", c.title, mbJoin("Countdown", mbWhen(c.date)), mbDay("countdowns"), { g: "cd" })));
    (S.people || []).filter(p => p && p.name).forEach(p => { const n = mbTry(() => personNext(p), ""), d = n && n.date ? n.date : typeof n === "string" ? n : ""; out.push(mbFind("pp:" + p.id, p.kind === "anniversary" ? "💍" : p.kind === "other" ? "⭐" : "🎂", p.name, mbJoin(p.kind === "birthday" ? "Birthday" : p.kind === "anniversary" ? "Anniversary" : "", mbWhen(d)), { pedit: p.id }, { g: "person", y: p.kind || "", w: 2 })); });
    (S.upkeep || []).filter(x => x && x.name).forEach(x => out.push(mbFind("uk:" + x.id, x.area === "auto" ? "🚗" : "🏠", x.name, mbJoin(x.area === "auto" ? "Car upkeep" : "Home upkeep", mbWhen(mbTry(() => upkeepNext(x), ""))), { upedit: x.id }, { g: "upkeep" })));
    (S.routines || []).filter(r => r && r.name).forEach(r => out.push(mbFind("rt:" + r.id, "🔁", r.name, "Routine", () => { ROUTINE_OPEN = r.id; mbRun(mbDay("routines")); }, { g: "routine", m: (r.steps || []).map(s => s.text || "").join(" ") })));
    (S.packages || []).filter(p => p && p.name).forEach(p => out.push(mbFind("pk:" + p.id, "📦", p.name, mbJoin("Package", p.delivered ? "delivered" : mbWhen(p.eta)), mbDay("packages"), { g: "package", w: p.delivered ? -8 : 2 })));
    (S.returns || []).filter(r => r && r.what && !r.done).forEach(r => out.push(mbFind("re:" + r.id, "↩️", r.what, mbJoin("Return", r.store, `by ${mbWhen(r.by)}`), mbDay("packages"), { g: "return", m: r.store || "" })));
    (S.trips || []).filter(x => x && x.name).forEach(x => out.push(mbFind("tr:" + x.id, "✈️", x.name, mbJoin("Trip", mbWhen(x.start)), () => { S.tripSel = x.id; saveLocal(); mbRun(mbDay("trips")); }, { g: "trip", m: x.port || "" })));
    (S.goals || []).filter(g => g && g.name).forEach(g => out.push(mbFind("go:" + g.id, "🏁", g.name, "Goal", mbDay("payday"), { g: "goal" })));
    (S.alarms || []).filter(a => a && a.time).forEach(a => out.push(mbFind("al:" + a.id, "⏰", a.label || "Alarm", mbTimeWord(a.time), { aledit: a.id }, { g: "alarm", y: "alarm" })));
    ["loads", "jobs"].forEach(k => mbPack(k)() && (S[k] || []).filter(x => x && x.title && x.day >= addDays(t, -7)).forEach(x => out.push(mbFind(k + ":" + x.id, k === "loads" ? "🚚" : "🔧", x.title, mbWhen(x.day, x.time), mbDay(k), { g: k })))); return out; },
  add: text => { const s = mbSpent(text), b = !s && mbBillText(text), m = text.match(/^(?:please\s+)?(?:add\s+)?(.+?)(?:['’]s)?\s+(birthday|anniversary)\b\s*(?:is\s+)?(?:on\s+)?(.*)$/i), e = mbEvery(text), out = [];
    if (s) out.push(mbQa("💵", `Log $${s.amt}${s.what ? ` for ${s.what}` : ""}`, "spend", { amt: s.amt, what: s.what })); else if (b && b.name) out.push(mbQa("💳", `Add the bill “${b.name}”`, "bill", { title: b.name, amount: b.amount, day: b.day }));
    else if (m && m[3]) { const d = mbTry(() => dumpWhen(m[3]).day, ""); if (d) out.push(mbQa("🎂", `Add ${mbCap(mbStrip(m[1]))}'s ${m[2].toLowerCase()}`, "person", { name: mbCap(mbStrip(m[1])), kind: m[2].toLowerCase(), date: d, noyear: true }, mbWhen(d))); }
    else if (e && e.unit !== "days" && /\b(filter|battery|batteries|clean|replace|change|service|rotate|mow|trash|smoke|drain|flush)\b/i.test(e.rest)) out.push(mbQa("🏠", `Add upkeep: ${mbCap(mbStrip(e.rest))}`, "upkeep", { name: mbCap(mbStrip(e.rest)), every: e.every, unit: e.unit }, `Every ${e.every === "1" ? "" : e.every + " "}${e.every === "1" ? e.unit.slice(0, -1) : e.unit}`)); return out; },
  now: h => [h < 11 ? "brief" : h >= 20 ? "reset" : h >= 15 ? "tomorrow" : "schedule", "todos", h >= 16 ? "lists" : "dump"] };

// ---- CRUISE + TRIP HUB (one trip engine). Never: booking and confirmation numbers, cabin, room, Wi-Fi password, insurance, agents' phones, where the car is parked, the diary's words.
const mbTr = () => curTrip();
const mbPlan = (view, list, tab) => ({ shellgo: "plan", ...(view ? { planview: view } : {}), ...(list ? { triplistgo: list } : {}), ...(tab ? { triptabgo: tab } : {}) });
const mbBooked = () => { const tr = mbTr(); return tr ? tripBookings(tr) : []; };
const mbOver = tr => !!tr && !!(tr.end || tr.start) && daysUntil(tr.end || tr.start) < 0;
function mbTravelFind() {
  const out = mbShared(), cur = mbTr(), t = today();
  (S.trips || []).filter(x => x && x.name).forEach(x => out.push(mbFind("tr:" + x.id, x.type === "trip" ? "✈️" : "🚢", x.name, mbJoin(x.ship, x.port, mbWhen(x.start)), [{ tripsel: x.id }, mbPlan("trip")], { g: "trip", y: "trip, cruise", m: mbJoin(x.ship, x.line, x.port), w: 4 })));
  if (!cur) return out; const day = d => ({ tlday: d });
  (cur.ports || []).filter(p => p && p.name && p.day).forEach(p => out.push(mbFind("po:" + p.id, "🏝️", p.name, mbJoin("Port day", mbWhen(p.day), p.allAboard ? `all aboard ${mbTimeWord(p.allAboard)}` : ""), day(p.day), { g: "port", y: "port, island, excursion", m: p.excursion || "", w: 4 })));
  mbBooked().forEach(b => { const d = b.day; out.push(mbFind("bk:" + b.id, { flight: "✈️", hotel: "🏨", car: "🚗", train: "🚆", ticket: "🎟️", dinner: "🍽️" }[b.kind] || "📌", mbTry(() => bookTitle(b), "") || b.a || "Booking", mbJoin(mbWhen(d, b.t)), b.kind === "hotel" ? { hotelopen: b.id } : { bkopen: b.id }, { g: "booking", y: `${b.kind}, booking, reservation`, m: mbJoin(b.a, b.b), w: d >= t ? 4 : -4 })); });
  mbTry(() => tripDrives(cur), []).forEach(d => out.push(mbFind("dr:" + d.id, "🛣️", mbJoin(d.from, d.to).replace(" · ", " to "), mbJoin("Drive", mbWhen(d.day, d.t)), { driveopen: `${cur.id}|${d.id}` }, { g: "drive", y: "drive, road" })));
  (cur.fun || []).filter(f => f && f.title && f.day).forEach(f => out.push(mbFind("fn:" + f.id, "🎉", f.title, mbJoin(mbWhen(f.day, f.t), f.where), day(f.day), { g: "fun", m: f.where || "" })));
  Object.entries(cur.lists || {}).forEach(([k, L]) => Array.isArray(L) && L.filter(i => i && i.text).forEach(i => out.push(mbFind(`tl:${k}:${i.id || mbHash(i.text)}`, i.done ? "☑️" : "🧳", i.text, mbJoin(TRIP_LISTS[k] || "Trip list", i.done ? "done" : ""), k === "packing" ? mbPlan("packing", "packing") : mbPlan("", k), { g: "tlist", w: i.done ? -8 : 0 }))));
  (cur.perks || []).filter(p => p && p.name).forEach(p => out.push(mbFind("pe:" + p.id, "⭐", p.name, "Perk", { shellgo: "wallet", triptabgo: "perks" }, { g: "perk" }))); return out;
}
function mbTravelAdd(text) {
  const tr = mbTr(), w = mbTry(() => dumpWhen(text), {}), s = mbSpent(text), k = (text.match(/\b(flight|hotel|rental car|train|dinner|ticket|tickets|show)\b/i) || [])[1], out = []; if (!tr) return out;
  if (s) out.push(mbQa("💵", `Log $${s.amt}${s.what ? ` for ${s.what}` : ""}`, "tspend", { amt: s.amt, note: s.what }, `On ${tr.name}`));
  else if (k && (w.day || w.time)) { const kind = { "rental car": "car", ticket: "ticket", tickets: "ticket", show: "ticket" }[k.toLowerCase()] || k.toLowerCase(), at = (w.rest || "").replace(/^\s*(please\s+)?(add|book|new|log)\s+/i, "").replace(new RegExp(`\\b(${k}|reservations?|booking|a|an|the|at|on|for)\\b`, "gi"), " ").replace(/\s+/g, " ").trim();
    out.push({ ic: "📌", t: `Add ${kind === "car" ? "a rental car" : `a ${kind}`}${at ? `: ${mbCap(at)}` : ""}`, sub: mbJoin(mbWhen(w.day, w.time), "opens the form, filled in"), sure: true, say: "Open", run: () => showBookingForm(null, null, { kind, a: mbCap(at), day: w.day || "", t: w.time || "" }) }); }
  return out;
}
const mbTravelGo = ship => [["plan", "🧭", ship ? "My Cruise" : "My Trip", "itinerary, plan, timeline, day by day", mbPlan("trip")], ["today", "📅", "My Day", "today, schedule, to do, to dos, tasks", mbPlan("today")], ["packing", "🧳", "Packing", "pack, suitcase, packing list, bags", mbPlan("packing", "packing"), mbTr], ["docs", "🛂", "Travel documents", "passport, id, papers, documents", mbPlan("", "docs"), mbTr],
  ["bookings", "📌", "Bookings", "reservations, flight, hotel, confirmation", mbPlan("reservations"), mbTr], ["map", "🗺️", "Map", "where, directions", mbPlan("map"), mbTr], ["diary", "📔", "Trip Diary", "journal, memories", mbPlan("diary"), mbTr], ["wallet", "💳", ship ? "Payments and budget" : "Trip money", "money, cost, payments, owe, budget, paid", { shellgo: "wallet" }],
  ["spend", "💵", "Spending", "spent, spend, onboard spending", { shellgo: "wallet", triptabgo: "onboard" }, mbTr], ["split", "🤝", "Split the cost", "who owes, share the cost", () => mbTap({ splitopen: mbTr().id }), mbTr], ["fix", "🛠️", "Fix My Trip", "delay, delayed, late flight, cancelled", { fixopen: "pick" }, () => mbBooked().some(b => b.day && b.t)], ["vote", "👍", "Group Vote", "decide, vote", () => mbTap({ voteopen: mbTr().id }), () => mbTr() && tripWish(mbTr()).length >= 2],
  ["ready", "✅", ship ? "Ready list" : "Before you go", "am i ready, checklist, before we leave", { cd: "open" }, () => mbTr() && mbTr().start], ["forget", "🤔", "What am I forgetting?", "forgetting, forgot", { forget: "1" }, mbTr], ["help", "🛟", ship ? "Crisis Mode and help" : "Help", "emergency, lost, sick, missed, medical", { help: "home" }], ["paste", "📋", "Paste my confirmation", "booking email, confirmation email", ship ? { pasteopen: "1" } : { bkpasteopen: "1" }, () => ship || mbTr()],
  ["tripadd", "➕", ship ? "Add a cruise" : "Add a trip", "new trip, new cruise, plan a trip", { qa: "trip" }], ["tab_more", "⋯", "More", "menu, everything else", { shellgo: "ai" }], ["simple", "👓", "Simple mode", "big buttons, easy, bigger", mbSet("simpleBox")]];
const mbTravel = ship => ({
  card: k => () => { mbTap(mbPlan(k === "schedule" || k === "todos" ? "today" : "trip")); mbScroll(`#cards [data-card="${k}"]`); }, ask: mbAskPut, askWhen: () => aiOn(), big: () => !!S.simple, find: mbTravelFind, logs: true, add: mbTravelAdd,
  event: (id, d) => mbCalDay(d) });
MB_TABLES.cruise = { ...mbTravel(true),
  go: mbTravelGo(true).concat([["ports", "🏝️", "Port days", "ports, islands, excursions, shore", { shellgo: "explore" }], ["perks", "⭐", "Perks", "benefits, drink package, credits", { shellgo: "wallet", triptabgo: "perks" }, mbTr], ["tips", "💡", "Good to know", "tips, tipping, advice", mbPlan("trip", "", "tips"), mbTr], ["ship", "🛳️", "Ship Guide", "restaurants, pool, shows, spa, casino, deck", { ctgo: "ship" }, () => mbTr() && trCruise(mbTr())],
    ["onboard", "⚓", "On Board", "ship life", { ctgo: "onboard" }, () => ctOn() && mbTr()], ["countdown", "⏳", "Countdown", "days left, how long, how many days", { ctgo: "countdown" }, () => ctOn() && mbTr() && mbTr().start], ["first10", "⏱️", "First 10 minutes", "boarding, first ten minutes", { ctgo: "first10" }, () => ctOn() && mbTr() && trCruise(mbTr())], ["sail", "🚢", "Sail day", "get to the ship, terminal, parking, boarding", { help: "get" }],
    ["gohome", "🏠", "Final night and coming home", "final night, luggage, going home", { gohome: "open" }, () => mbTr() && trCruise(mbTr())], ["billcheck", "🧾", "Final bill check", "ship account, charges", { billcheck: "1" }, mbTr], ["pkg", "🍹", "Is the package worth it?", "drink package, wifi, worth it", { pkgcalc: "1" }, mbTr], ["upgrade", "⬆️", "Is the upgrade worth it?", "upgrade, cabin, bid", { upopen: "1" }, mbTr],
    ["guard", "⏰", "Return Guard", "back on the ship, all aboard, time left", { rg: "open" }, () => mbTr() && guardFor(mbTr())], ["wx", "⛅", "Cruise weather", "weather, sea, rain, hurricane", { shellgo: "explore" }, mbTr], ["pass", "🎟️", "Cruise Hub Pass", "pass, plan, upgrade my app", { ctgo: "pass" }, () => !STORE_MODE && ctOn() && ctPassOffered()],
    ["night", "🌙", "Night look", "dark, dark mode, theme", { ctgo: "look:night" }, () => !ctNight()], ["dayl", "☀️", "Day look", "light, bright, theme, new look", { ctgo: "look:tiles" }, () => ctNight() || ctPick() === "classic"], ["classic", "🎨", "Classic look", "old look, theme", { ctgo: "classic" }, () => ctPick() !== "classic"]]),
  now: () => { const tr = mbTr(); if (!tr) return ["tripadd", "paste", "help"]; const n = tr.start ? daysUntil(tr.start) : 99; return mbOver(tr) ? ["billcheck", "diary", "tripadd"] : n <= 0 ? ["today", "guard", "ship"] : n <= 14 ? ["packing", "docs", "sail"] : ["wallet", "packing", "ship"]; } };
MB_TABLES.trip = { ...mbTravel(false),
  search: (text, Q) => !ttOn() || Q.words.length > 4 || MB_ADDVERB.test(text) ? null : { ic: "🔎", t: `Search all my trips for “${Q.core.slice(0, 40)}”`, sub: "Trips, bookings, lists and notes", run: () => { TT_Q = Q.core.slice(0, 60); mbTap({ ttgo: "search" }); } },
  go: mbTravelGo(false).concat([["dontmiss", "📍", "Don't Miss It", "map of places, must see, road trip stops, want to go, been there, bucket list", { dmopen: "1" }, () => typeof dmOpen === "function"], ["nearme", "📍", "Near Me", "near me, nearby, around here, close by, restaurants near me, food near me, rest area, rest stop, motel, hotel, places to stay, waterfall, waterfalls, attractions, gas, campground, rv park, cabins, vacation rental, airbnb", { nmopen: "1" }, () => typeof nmOpen === "function"], ["beenplaces", "✅", "Places I've Been", "places i've been, been there, places we went, where we ate, where we stayed, visited, rate a place, my ratings, my reviews, stars, favorite places", { pbopen: "1" }, () => typeof pbOpen === "function"], ["things", "🎡", "Things to do", "ideas, restaurants, attractions, explore", () => mbTap(ttOn() ? { ttgo: "things" } : { shellgo: "explore" })], ["wx", "⛅", "Trip weather", "weather, rain, forecast", () => mbTap(ttOn() ? { ttgo: "things:weather" } : { shellgo: "explore" })], ["favs", "❤️", "Favorites", "saved, hearts", { ttgo: "favs" }, () => ttOn() && mbTr()], ["seen", "✅", "Done & Seen", "done, seen, visited, been, checklist, check list, places we saw, things we did", { ttgo: "seen" }, () => ttOn() && mbTr()],
    ["drive", "🛣️", "Road trip", "drive, gas, road", () => mbTap({ ttgo: `day:${ttFunDay(mbTr())}:drive` }), () => mbTr() && mbTr().start && !mbOver(mbTr())], ["free", "🎈", "Free time", "bored, what can we do", () => mbTap({ ttgo: `day:${ttFunDay(mbTr())}:free` }), () => mbTr() && mbTr().start && !mbOver(mbTr())], ["wrap", "🎬", "Trip Wrap-up", "recap, wrap up", { wrapopen: "1" }, () => mbTr() && mbTr().start && daysUntil(mbTr().start) <= 0],
    ["pass", "🎟️", "Trip Hub Pass", "pass, plan, upgrade my app", { ttgo: "passsettings" }, () => !STORE_MODE && ttPassOffered()], ["night", "🌙", "Night look", "dark, dark mode, theme", { ttgo: "look:night" }, () => !ttNight()], ["dayl", "☀️", "Day look", "light, bright, theme, new look", { ttgo: "look:tiles" }, () => ttNight() || ttPick() === "classic"], ["classic", "🎨", "Classic look", "old look, theme", { ttgo: "classic" }, () => ttPick() !== "classic"]]),
  now: () => { const tr = mbTr(); if (!tr) return ["tripadd", "things", "help"]; const n = tr.start ? daysUntil(tr.start) : 99; return mbOver(tr) ? ["wrap", "diary", "tripadd"] : n <= 0 ? ["today", "bookings", "things"] : n <= 14 ? ["packing", "bookings", "ready"] : ["bookings", "things", "packing"]; } };

// ---- HOME HUB. Never: a room's notes or an item's note (gate codes live there), the home value's address and size.
const mbHt = (go, k) => () => htOn() ? mbTap({ htgo: go }) : mbCardClassic(k)();
const mbArea = a => () => htOn() ? mbTap({ shellgo: "rooms", htarea: a }) : mbScroll(`.home-area[data-harea="${a}"]`);
MB_TABLES.home = {
  card: k => ["bills", "todos", "lists"].includes(k) ? mbHt(k, k) : mbCardClassic(k), ask: mbAskPut, askWhen: () => aiOn(),
  go: [["rooms", "🛋️", "Rooms", "kitchen, bedroom, inside, spaces", mbArea("indoor")], ["outdoors", "🌳", "Outdoors", "yard, outside, garage, patio, garden", mbArea("outdoor")], ["systems", "🔧", "Systems", "hvac, furnace, water heater, roof, plumbing", mbArea("systems")], ["spaceadd", "➕", "Add a space", "add a room, new room", { haddspace: "indoor" }],
    ["upkeep", "🧰", "Upkeep", "filter, maintenance, chores, service", () => htOn() ? mbTap({ shellgo: "upkeep" }) : mbCardClassic("home")()], ["coming", "📆", "Coming up", "due, what's next", { htgo: "coming" }, () => htOn()], ["projects", "🔨", "Projects", "remodel, renovate, renovation", { htgo: "projects" }, () => htOn()], ["projadd", "➕", "New project", "add a project, start a project", { htgo: "projadd" }, () => htOn()],
    ["paint", "🎨", "Paint colors", "paint, color, colors", { htgo: "paint" }, () => htOn()], ["hbudget", "💵", "Costs and budget", "budget, costs, spent", { htgo: "budget" }, () => htOn()], ["bills", "💳", "Bills due", "bills, mortgage, electric, water bill", mbHt("bills", "bills")], ["value", "🏡", "Home value", "worth, price, what is my house worth", () => htOn() ? mbTap({ htgo: "value" }) : mbScroll("#hpvCard"), () => hpvOn()],
    ["todos", "✅", "To-do list", "to do, todo, to dos, tasks", mbHt("todos", "todos")], ["lists", "🛒", "Lists", "shopping, hardware store, grocery, list", mbHt("lists", "lists")], ["weather", "⛅", "Weather", "rain, freeze, forecast", mbHt("weather", "weather")], ["more", "⋯", "More", "menu, everything else", { shellgo: "more" }, () => htOn()], ["pass", "🎟️", "Home Hub Pass", "pass, plan, upgrade my app", { htgo: "passsettings" }, () => !STORE_MODE && htOn() && htPassOffered()],
    ["night", "🌙", "Night look", "dark, dark mode, theme", { htgo: "look:night" }, () => htOn() && !document.body.classList.contains("htn")], ["dayl", "☀️", "Day look", "light, bright, theme", { htgo: "look:tiles" }, () => htOn() && document.body.classList.contains("htn")], ["classic", "🎨", "Classic look", "old look, theme", { htgo: "classic" }, () => htOn()]],
  find: () => { const out = mbShared(); house().spaces.forEach(sp => { const at = t => ({ hspace: sp.id, htabgo: t }); out.push(mbFind("sp:" + sp.id, sp.icon || "🛋️", sp.name, mbJoin({ indoor: "Room", outdoor: "Outdoors", systems: "System" }[sp.area] || "Space", sp.floor), at("overview"), { g: "space", y: "room", w: 4 }));
      (sp.items || []).filter(i => i && i.name).forEach(i => out.push(mbFind("hi:" + i.id, "📦", i.name, mbJoin(sp.name, i.model), at("items"), { g: "hitem", m: mbJoin(i.model, sp.name) }))); (sp.tasks || []).filter(x => x && x.title).forEach(x => out.push(mbFind("ht:" + x.id, x.done ? "☑️" : "🧰", x.title, mbJoin(sp.name, x.done ? "done" : x.due ? `due ${mbWhen(x.due)}` : ""), at("tasks"), { g: "htask", m: sp.name, w: x.done ? -8 : 2 }))); });
    (S.upkeep || []).filter(x => x && x.name && x.area !== "auto").forEach(x => out.push(mbFind("uk:" + x.id, "🧰", x.name, mbJoin("Upkeep", mbWhen(mbTry(() => upkeepNext(x), ""))), { upedit: x.id }, { g: "upkeep", w: 3 }))); if (htOn()) mbTry(() => htProjects(), []).filter(p => p && p.name).forEach(p => out.push(mbFind("pj:" + p.id, "🔨", p.name, mbJoin("Project", p.room), { htproj: p.id }, { g: "project" }))); return out; },
  add: text => { const e = mbEvery(text), b = mbBillText(text), out = [], sp = house().spaces.find(x => x.name && mbNorm(text).includes(mbNorm(x.name))), L = mbTry(() => dumpParse(mbStrip(text)), []);
    if (e && e.rest) out.push(mbQa("🧰", `Add upkeep: ${mbCap(mbStrip(e.rest))}`, "upkeep", { area: "home", name: mbCap(mbStrip(e.rest)), every: e.every, unit: e.unit }, `Every ${e.every === "1" ? "" : e.every + " "}${e.every === "1" ? e.unit.slice(0, -1) : e.unit}`));
    else if (b && b.name) out.push(mbQa("💳", `Add the bill “${b.name}”`, "bill", { title: b.name, amount: b.amount, day: b.day }));
    else if (sp && L.length === 1 && mbQuery(text).words.length > mbWords(mbNorm(sp.name)).length + 1) out.push({ ...mbForm("🧰", `Add “${L[0].title}” to ${sp.name}`, { hspace: sp.id, htabgo: "tasks" }, "form[data-htask]", { title: L[0].title, due: L[0].day || "" }), sure: MB_ADDVERB.test(text.trim()) }); return out; },
  now: h => ["upkeep", h >= 16 ? "lists" : "todos", htOn() ? "coming" : "bills"] };

// ---- AUTO HUB. Never: the VIN, the plate, policy and member numbers (papers' ref), roadside and insurance phones, what was paid for the car.
const mbCar = (id, tab) => ({ acar: id, atabgo: tab });
const mbAt = go => ({ atgo: go });
const mbAtOn = () => atOn() && autoSet();
const mbMine = () => mbTry(() => atHero(), null) || garage().cars[0] || null;
const mbMyCar = tab => () => { const c = mbMine(); if (!c) throw 0; mbTap(mbCar(c.id, tab)); };
const mbLog = k => atOn() ? { atlog: k } : mbMyCar({ fuel: "fuel", service: "service", papers: "papers", journal: "journal" }[k]);
MB_TABLES.auto = {
  card: k => () => atOn() ? mbTap(mbAt("card:" + k)) : mbCardClassic(k)(), ask: mbAskPut, askWhen: () => aiOn(),
  go: [["garage", "🚗", "Garage", "my cars, vehicles", () => { atReset(); shellGo("garage"); }, mbAtOn], ["scan", "📷", "Scan", "snap, camera, odometer photo, receipt", () => { atReset(); shellGo("scan"); }, mbAtOn], ["miles", "🔢", "Update miles", "odometer, mileage", mbAt("miles"), mbAtOn], ["fuellog", "⛽", "Log a fill-up", "gas, fuel, fill up, filled up", () => mbRun(mbLog("fuel")), () => autoSet()], ["svclog", "🛠️", "Log a service", "oil change, repair, add service", () => mbRun(mbLog("service")), () => autoSet()],
    ["fuel", "⛽", "Fill-ups and MPG", "gas, fuel, mpg, miles per gallon", mbMyCar("fuel"), () => autoSet()], ["service", "🛠️", "Service history", "maintenance, oil, brakes, repairs", mbMyCar("service"), () => autoSet()], ["papers", "📄", "Car papers", "insurance, registration, title, inspection", mbMyCar("papers"), () => autoSet()], ["extras", "🏁", "Build My Ride", "parts, mods, extras, build", mbMyCar("extras"), () => autoSet()],
    ["photos", "📸", "Car photos", "pictures", mbMyCar("photos"), () => autoSet()], ["mech", "🔧", "Mechanic", "noise, check engine, warning light, code", mbMyCar("mech"), () => autoSet()], ["recalls", "⚠️", "Recalls", "recall, safety", mbMyCar("recalls"), () => autoSet()], ["journal", "📔", "Car journal", "notes about the car", mbMyCar("journal"), () => autoSet()],
    ["glovebox", "🧤", "My Glovebox", "glove box, receipts, documents", mbAt("glovebox"), mbAtOn], ["roadside", "🆘", "Roadside help", "tow, flat tire, accident, stuck, dead battery", mbAt("roadside"), () => atOn()], ["facts", "📋", "Car facts", "tire size, oil type, specs", mbAt("facts"), mbAtOn], ["tires", "🛞", "Tires and battery", "tread, tire, battery", mbAt("tires"), mbAtOn], ["warranty", "🛡️", "Warranty", "coverage", mbAt("warranty"), mbAtOn],
    ["upcoming", "📆", "Coming up", "due, next service, what's due", mbAt("upcoming"), mbAtOn], ["expenses", "💵", "Car expenses", "spent, cost, costs", mbAt("expenses"), mbAtOn], ["costing", "🧮", "What it costs me", "cost per mile", mbAt("costing"), mbAtOn], ["fuelstats", "📈", "Fuel analytics", "gas prices, mpg chart", mbAt("fuelstats"), mbAtOn], ["roadtrip", "🛣️", "Road trip", "gas cost for a trip, trip cost", () => mbTap({ atcar: mbMine().id, atsubto: "fuel:trip" }), mbAtOn],
    ["value", "💰", "What my car is worth", "value, worth", () => mbTap({ atcar: mbMine().id, atsegto: "overview:value" }), mbAtOn], ["compare", "⚖️", "Compare cars", "compare", mbAt("compare"), () => mbAtOn() && garage().cars.length > 1], ["sell", "🏷️", "Sell my car", "listing, selling", mbAt("sell"), mbAtOn], ["archive", "🗄️", "Sold cars", "sold", mbAt("archive"), () => atOn() && atSoldCars().length > 0],
    ["records", "📦", "Records package", "print records, history report", mbAt("records"), mbAtOn], ["impex", "🔁", "Import and export", "csv, spreadsheet, import", mbAt("impex"), mbAtOn], ["caradd", "➕", "Add a car", "new car, another car", { aaddcar: "1" }], ["todos", "✅", "To-do list", "to do, todo, tasks", () => mbRun(mbT().card("todos"))], ["lists", "🛒", "Lists", "shopping, parts store, list", () => mbRun(mbT().card("lists"))],
    ["bills", "💳", "Bills due", "car payment, bills", () => mbRun(mbT().card("bills"))], ["weather", "⛅", "Weather", "rain, snow, ice", () => mbRun(mbT().card("weather"))], ["pro", "⭐", "Auto Hub Pro", "plan, upgrade my app", mbAt("pro"), () => !STORE_MODE && atOn() && atProOffered()], ["classic", "🎨", "Classic look", "old look, theme", mbAt("classic"), () => atOn()]],
  find: () => { const out = mbShared(); garage().cars.forEach(c => { const n = carName(c), sub = (...a) => mbJoin(...a, garage().cars.length > 1 ? n : "");
      out.push(mbFind("car:" + c.id, "🚗", n, mbJoin(c.year && !n.includes(c.year) ? c.year : "", Number(c.miles) ? `${Number(c.miles).toLocaleString()} miles` : ""), mbCar(c.id, "overview"), { g: "car", y: "car, truck, vehicle", m: mbJoin(c.year, c.make, c.model), w: 5 }));
      (c.services || []).forEach(x => out.push(mbFind("sv:" + x.id, "🛠️", svc(x.kind)[2], sub(mbWhen(x.date), Number(x.miles) ? `${Number(x.miles).toLocaleString()} miles` : "", Number(x.cost) ? money(Number(x.cost)) : ""), mbCar(c.id, "service"), { g: "service", y: "service, repair", m: mbJoin(n, x.note) })));
      (c.fuel || []).slice(-40).forEach(x => out.push(mbFind("fu:" + x.id, "⛽", `Fill-up ${mbWhen(x.date)}`, sub(Number(x.gal) ? `${x.gal} gal` : "", Number(x.cost) ? money(Number(x.cost)) : ""), mbCar(c.id, "fuel"), { g: "fuel", y: "gas, fuel", w: -8 })));
      (c.papers || []).forEach(x => out.push(mbFind("pa:" + x.id, paper(x.kind)[1], x.name || paper(x.kind)[2], sub(paper(x.kind)[2], x.expires ? `renews ${mbWhen(x.expires)}` : ""), mbCar(c.id, "papers"), { g: "paper", y: paper(x.kind)[2], m: n, w: 3 })));
      (c.extras || []).filter(x => x && x.name).forEach(x => out.push(mbFind("ex:" + x.id, "🏁", x.name, sub("Part", x.status), mbCar(c.id, "extras"), { g: "extra" }))); (c.notes || []).filter(x => x && x.text).forEach(x => out.push(mbFind("jn:" + x.id, "📔", x.text.split("\n")[0], sub("Journal", mbWhen(x.date)), mbCar(c.id, "journal"), { g: "journal", w: -2 }))); });
    if (atOn()) mbTry(() => atSoldCars(), []).forEach(c => out.push(mbFind("sold:" + c.id, "🗄️", c.name || mbTry(() => carName(c), "") || "Sold car", "Sold", mbAt("soldview:" + c.id), { g: "sold", w: -6 }))); return out; },
  logs: true, add: text => { if (!autoSet()) return []; const s = text.toLowerCase(), num = x => x ? x.replace(/,/g, "") : "", mi = s.match(/\b(\d{1,3}(?:,\d{3})+|\d{4,6})\s*(?:miles|mi)\b/) || s.match(/\b(?:odometer|mileage|miles)\D{0,10}(\d{1,3}(?:,\d{3})+|\d{4,6})\b/), gal = s.match(/(\d{1,2}(?:\.\d{1,3})?)\s*(?:gal|gallons?)\b/), cost = s.match(/\$\s*(\d+(?:\.\d{1,2})?)/) || s.match(/\b(\d+(?:\.\d{1,2})?)\s*(?:dollars|bucks)\b/), c = mbMine(), many = garage().cars.length > 1, on = c && many ? carName(c) : "", sel = a => atOn() ? `#cards form[${a}]` : `form[${a}]`;
    const kinds = AUTO_SERVICES.filter(x => x[0] && x[2] && mbWords(mbNorm(x[2])).filter(w => w.length > 2).every(w => mbNorm(text).includes(w)));
    if (gal || /\b(filled up|fill up|fillup|filled the tank|got gas)\b/.test(s)) return [mbForm("⛽", `Log a fill-up${gal ? `, ${gal[1]} gal` : ""}${cost ? `, $${cost[1]}` : ""}`, mbLog("fuel"), sel("data-afuel"), { gal: gal ? gal[1] : "", cost: cost ? cost[1] : "", miles: mi ? num(mi[1]) : "" }, on)];
    if (kinds.length && (mi || cost || /\b(did|got|had|changed|replaced|rotated|log|today|yesterday)\b/.test(s))) return [mbForm("🛠️", `Log a service: ${kinds[0][2]}`, mbLog("service"), sel("data-aservice"), { kind: kinds[0][0], miles: mi ? num(mi[1]) : "", cost: cost ? cost[1] : "" }, on)];
    if (mi && atOn()) return [mbForm("🔢", `Update miles to ${Number(num(mi[1])).toLocaleString()}`, mbAt("miles"), "#cards form[data-amiles]", { miles: num(mi[1]) }, on)]; return []; },
  now: () => autoSet() ? ["fuellog", atOn() ? "upcoming" : "service", "papers"] : ["caradd", "roadside", "notes"] };

// ---- MONEY HUB. Amounts follow the eye on Home (mv$); never: papers in the vault, a bank's link, long numbers in a bank's text, goal pictures.
const mbMh = (k, set) => () => { if (set) set(); mbTap({ mhtab: k }); };
const mbBiz = id => () => mbTap({ mhbiz: id });                                 // v2.11 a business's own page ("" = the list)
const mbTxClear = q => () => { MV_Q = q || ""; MV_TF = "all"; MV_TC = ""; MV_MORE = 60; };
const mbBillClear = () => { MH_PF = "all"; MV_PDAY = ""; MV_PVIEW = "list"; };
MB_TABLES.money = {
  ownBills: true, ask: mbAskPut, askWhen: () => aiOn(), card: k => () => { if (mtOn()) mbTap({ mtgo: "home" }); mbUnhide(k); mbScroll(`#cards [data-card="${k}"]`); },
  go: [["accounts", "🏦", "Accounts", "balance, balances, bank, credit card, checking", mbMh("accounts")], ["spend", "🧾", "Transactions", "spending, purchases, what i spent", mbMh("spend", mbTxClear())], ["bills", "💳", "Bills", "due, payments, pay", mbMh("bills", mbBillClear)], ["budget", "🎯", "Budget", "limits, budgets", mbMh("budget")], ["subs", "🔁", "Subscriptions", "netflix, cancel, renews, memberships", mbMh("subs")],
    ["debt", "📉", "Debt planner", "payoff, credit card debt, loan", mbMh("debt")], ["payday", "💰", "Payday and your pay", "paycheck, income, wages", mbMh("payday")], ["goals", "🏁", "Savings goals", "goal, saving", mbMh("goals")], ["forecast", "📅", "Cash forecast", "run out, next weeks, will i have enough", mbMh("forecast")], ["advisor", "🤔", "Can I afford it?", "afford, can i buy, what if", mbMh("advisor")],
    ["vault", "🗂️", "Financial vault", "receipts, documents, statements, papers", mbMh("vault")], ["reports", "📊", "Reports", "charts, month report", mbMh("reports")], ["flow", "🌊", "Cash flow", "in and out, money in", mbMh("flow")], ["insights", "💡", "Smart insights", "trends, insights", mbMh("insights")], ["retire", "🏖️", "Retirement", "401k, ira, retire", mbMh("retire")], ["updbal", "🔄", "Update my accounts", "update balances", mbMh("update")],
    ["biz", "🏢", "Businesses", "business, company, side job, side hustle, llc, self employed", mbBiz(""), () => bizOn()], ["connect", "📥", "Bring in a bank file", "import, csv, bank file", mbMh("connect")], ["typein", "➕", "Type in spending", "spent, log, add a purchase", { mvadd: "manual" }], ["income", "💵", "Add money in", "got paid, income, deposit", { mvadd: "income" }], ["billadd", "➕", "Add a bill", "new bill", { mvgo: "bill" }], ["receipt", "📷", "Scan a receipt", "photo of a receipt, snap", { mvadd: "photo", mvkind: "receipt" }], ["more", "⋯", "Everything in Money Hub", "menu, more", mbMh("more")],
    ["eye", "🙈", "Hide my amounts", "privacy, hide money, hide balance", { mveye: "1" }, () => !mvHidden()], ["eyeoff", "👀", "Show my amounts", "show money, show balance", { mveye: "1" }, () => mvHidden()], ["todos", "✅", "To-do list", "to do, todo, tasks", () => mbRun(mbT().card("todos"))], ["lists", "🛒", "Lists", "shopping, grocery, list", () => mbRun(mbT().card("lists"))], ["classic", "🎨", "Classic look", "old look, theme", { mtgo: "classic" }, () => mtOn()]],
  find: () => { const M = mh(), out = mbShared(), $ = n => mv$(n);
    (S.bills || []).filter(b => b && b.name).forEach(b => out.push(mbFind("bill:" + b.id, "💳", mbNum(b.name), mbBillSub(b, $), () => { mbBillClear(); mbTap({ mhbilledit: b.id }); }, { g: "bill", y: "bill, due, payment", w: 5 })));
    (M.accounts || []).filter(a => a && a.name).forEach(a => out.push(mbFind("ac:" + a.id, "🏦", mbNum(a.name), mbJoin("Account", Number.isFinite(Number(a.bal)) ? $(Number(a.bal)) : ""), mbMh("accounts"), { g: "account", y: "account, balance, bank", w: 4 })));
    (M.subs || []).filter(x => x && x.name && !x.off).forEach(x => out.push(mbFind("sb:" + x.id, "🔁", mbNum(x.name), mbJoin(Number(x.amt) ? $(Number(x.amt)) : "", x.next ? `renews ${mbWhen(x.next)}` : ""), mbMh("subs"), { g: "sub", y: "subscription", w: 4 })));
    (S.goals || []).filter(g => g && g.name).forEach(g => out.push(mbFind("gl:" + g.id, "🏁", g.name, mbJoin("Goal", Number(g.target) ? `${$(Number(g.saved) || 0)} of ${$(Number(g.target))}` : ""), mbMh("goals"), { g: "goal", y: "goal, saving" })));
    bizAll().forEach(z => out.push(mbFind("biz:" + z.id, bizIcon(z), z.name, "Business", mbBiz(z.id), { g: "business", y: "business, company, side job", w: 4 })));
    const by = new Map(); (M.tx || []).forEach(x => { if (!x || !x.what) return; const k = mbNorm(x.what), r = by.get(k); if (!r) by.set(k, { x, n: 1 }); else { r.n++; if ((x.date || "") > (r.x.date || "")) r.x = x; } });   // one answer per store, its newest first
    by.forEach(({ x, n }) => out.push(mbFind("tx:" + mbHash(mbNorm(x.what)), "🧾", mbNum(x.what), mbJoin(Number(x.amt) ? $(Math.abs(Number(x.amt))) : "", mbWhen(x.date), n > 1 ? `${n} times` : ""), mbMh("spend", mbTxClear(x.what)), { g: "tx", y: "spent, transaction", m: mbTry(() => mcat(x.cat)[2], "") }))); return out; },
  search: (text, Q) => Q.words.length > 4 || /\d/.test(text) || MB_ADDVERB.test(text) || !(mh().tx || []).length ? null : { ic: "🔎", t: `Search my transactions for “${Q.core.slice(0, 40)}”`, sub: "", run: mbMh("spend", mbTxClear(Q.core.slice(0, 60))) },
  add: text => { const b = mbBillText(text), s = !b && (mbSpent(text) || mbTry(() => { const p = /\d/.test(text) && /\b(spent|dollars?|bucks|\$)/i.test(text) ? parseSpoken(text) : null; return p && p.amt && p.dir !== "in" ? { amt: p.amt, what: p.what } : null; }, null)), af = text.match(/^(?:can|could)\s+(?:i|we)\s+(?:afford|buy)\s+(?:a|an|the|some)?\s*(.*)$/i), pd = text.match(/^(?:i\s+)?(?:got paid|paycheck|deposit(?:ed)?|made)\D{0,8}\$?\s*(\d[\d,]*(?:\.\d{1,2})?)/i);
    if (af) { const a = af[1].match(/\$?\s*(\d[\d,]*(?:\.\d{1,2})?)/); return [{ ic: "🤔", t: "Can I afford it?", sub: mbJoin(mbCap(af[1].replace(a ? a[0] : "", "").replace(/\b(for|dollars?|bucks)\b/gi, "").trim().replace(/\?$/, "")), a ? `$${a[1]}` : "", "worked out from your own numbers"), sure: true, only: true, say: "Open", run: () => { MV_AFF = { what: mbCap(af[1].replace(a ? a[0] : "", "").replace(/\b(for|dollars?|bucks)\b/gi, "").trim().replace(/\?$/, "")), amt: a ? a[1].replace(/,/g, "") : "", day: "" }; mbTap({ mhtab: "advisor" }); } }]; }
    if (b && b.name) return [mbForm("💳", `Add the bill “${b.name}”`, { mvgo: "bill" }, "form[data-mhbill]", { name: b.name, amount: b.amount, day: b.day }, mbJoin(b.amount ? `$${b.amount}` : "", b.day ? `due on the ${b.day}${["th", "st", "nd", "rd"][b.day % 10 < 4 && ~~(b.day / 10) !== 1 ? b.day % 10 : 0]}` : "", "opens the form, filled in"))];
    if (pd) return [mbForm("💵", `Add money in, $${pd[1]}`, { mvadd: "income" }, "form[data-mhtx]", { amt: pd[1].replace(/,/g, "") })];
    if (s) return [{ ...mbForm("🧾", `Log $${s.amt}${s.what ? ` at ${s.what}` : ""}`, { mvadd: "manual" }, "form[data-mhtx]", { dir: "out", amt: s.amt, what: s.what }), only: true }]; return []; },
  now: h => { const d = Number(today().slice(8)); return [(S.bills || []).length ? "bills" : "billadd", d >= 26 || d <= 3 ? "budget" : "spend", h >= 17 ? "typein" : "forecast"]; } };

// ---- HUB UNIVERSE. Only what its own scan already shows (UNI_CACHE items); never the planets' amounts, never another Hub's storage.
MB_TABLES.universe = {
  ready: () => true, ask: mbAskPut, askWhen: () => aiOn(), quiet: true,          // its items can be medicines: none of them go on "Last used"
  go: [],
  find: () => { const out = mbShared(); (Array.isArray(UNI_CACHE) ? UNI_CACHE : []).forEach(h => { if (h.set) out.push(mbFind("planet:" + h.id, h.icon, `What ${h.name} needs`, "", { uniplanet: h.id }, { g: "planet", y: MB_HUBWORDS[h.id + "hub"] || "", w: -3 })); (h.items || []).filter(i => i && i.text).forEach((i, n) => out.push(mbFind(`ui:${h.id}:${n}:${mbHash(i.text)}`, i.icon || h.icon, i.text, mbJoin(h.name, mbWhen(i.day)), { uniplanet: i.hub || h.id }, { g: "uni", w: 2 }))); }); return out; },
  now: () => ["cal", "dump", "notes"] };

// ---- HEALTH HUB. quiet = medicines, readings and doctors only come up when typed, never under "Last used". Never: papers in the vault, medicine instructions and notes, visit reasons, notes and questions, the emergency card, check-in symptoms.
const mbHh = d => () => hhClick(d);
const mbHhTab = k => mbHh({ hhtab: k });
MB_TABLES.health = {
  quiet: true, ask: mbAskPut, askWhen: () => aiOn(),
  go: [["meds", "💊", "Medications", "pills, medicine, meds, refill, refills, rx, prescription, dose", mbHhTab("meds")], ["bp", "🩺", "Blood pressure", "bp, pressure", mbHh({ hhvk: "bp" })], ["glucose", "🩸", "Glucose", "blood sugar, sugar, diabetes", mbHh({ hhvk: "glucose" })],
    ["weight", "⚖️", "Weight", "scale, pounds, weigh", mbHh({ hhvk: "weight" })], ["hr", "💓", "Heart rate", "pulse, bpm", mbHh({ hhvk: "hr" })], ["spo2", "🫁", "Oxygen", "spo2, o2", mbHh({ hhvk: "spo2" })], ["vitals", "📈", "Vitals", "numbers, readings, charts", mbHhTab("vitals")],
    ["appts", "📅", "Doctor visits", "appointments, appointment, doctor, checkup, dentist, visits", mbHhTab("appts")], ["visit", "🖨️", "Doctor visit summary", "print for the doctor, summary, report", mbHhTab("visit")], ["move", "🚶", "Activity", "steps, walk, workout, exercise, gym, movement", mbHhTab("move")],
    ["sleep", "😴", "Sleep", "nap, bedtime, rest, nights", mbHhTab("sleep")], ["water", "💧", "Water", "drink, glasses, hydrate", mbHhTab("water")], ["checkin", "🙂", "Wellness check in", "mood, energy, symptoms, how i feel", mbHhTab("checkin")],
    ["vault", "🗂️", "Records vault", "insurance card, lab results, documents, papers, vaccines", mbHhTab("vault")], ["card", "🆘", "Emergency card", "allergies, blood type, emergency contacts, ice", mbHhTab("card")], ["sos", "🚨", "Emergency screen", "sos, emergency, help me", mbHh({ hhsos: "1" })],
    ["score", "⭐", "Health Score", "my score", mbHhTab("score")], ["goals", "🎯", "Daily goals", "targets", mbHhTab("goals")], ["log", "➕", "Log something", "enter, record, add a reading", mbHhTab("add")],
    ["medadd", "💊", "Add a medicine", "new medicine, new prescription, new pill", mbHh({ hhmednew: "1" })], ["apadd", "📅", "Add a doctor visit", "new appointment, new visit", mbHh({ hhapnew: "1" })], ["glass", "💧", "Add one glass of water", "drank water, had water", mbHh({ hhwater: "1" }), null, "Counts it right away"]],
  find: () => { const H = hh(), t = today(), out = [];
    hhMeds().forEach(m => { const r = mbTry(() => hhRefill(m), null); out.push(mbFind("med:" + m.id, "💊", m.name, mbJoin(m.strength, (m.times || []).map(mbTimeWord).join(", "), r && r.days != null ? `${r.days} day${r.days === 1 ? "" : "s"} left` : ""), mbHhTab("meds"), { g: "med", y: "medicine, pill", w: 3 })); });
    (H.appts || []).filter(Boolean).forEach(a => out.push(mbFind("appt:" + a.id, "📅", a.doctor || a.specialty || "Doctor visit", mbJoin(a.doctor ? a.specialty : "", mbWhen(a.date, a.time)), () => { if (a.date < t) HH_PAST = true; hhClick({ hhtab: "appts", hhap: a.id }); }, { g: "appt", y: "doctor visit, appointment", w: a.date < t ? -8 : 4 })));
    HH_VITALS.forEach(v => { const r = mbTry(() => hhLatest(v[0]), null); if (r) out.push(mbFind("vital:" + v[0], v[1], `Last ${v[2].toLowerCase()}`, mbJoin(mbTry(() => hhVUnit(r), ""), mbWhen(r.date)), mbHh({ hhvk: v[0] }), { g: "vital", y: v[2] + ({ bp: ", bp", glucose: ", sugar" }[v[0]] || ""), w: -1 })); }); return out.concat(mbNotes()); },
  logs: true, add: text => { const s = text.toLowerCase(); let m; const f = (ic, t, d, sel, v) => [{ ...mbForm(ic, t, mbHh(d), sel, v), only: true }];
    if ((m = s.match(/\b(?:bp|blood pressure)\D{0,12}(\d{2,3})\s*(?:\/|over)\s*(\d{2,3})/)) || (m = s.match(/^\s*(\d{2,3})\s*(?:\/|over)\s*(\d{2,3})\s*$/))) return f("🩺", `Log blood pressure ${m[1]}/${m[2]}`, { hhvk: "bp" }, '[data-hhvital="bp"]', { sys: m[1], dia: m[2] });
    if ((m = s.match(/\b(?:glucose|blood sugar|sugar)\D{0,12}(\d{2,3})\b/))) return f("🩸", `Log glucose ${m[1]}`, { hhvk: "glucose" }, '[data-hhvital="glucose"]', { v: m[1] });
    if ((m = s.match(/\b(?:i weigh|weight|weighed|weigh)\D{0,12}(\d{2,3}(?:\.\d)?)\b/))) return f("⚖️", `Log weight ${m[1]}`, { hhvk: "weight" }, '[data-hhvital="weight"]', { v: m[1] });
    if ((m = s.match(/\b(?:heart rate|pulse)\D{0,12}(\d{2,3})\b/))) return f("💓", `Log heart rate ${m[1]}`, { hhvk: "hr" }, '[data-hhvital="hr"]', { v: m[1] });
    if ((m = s.match(/\b(\d[\d,]{2,5})\s*steps\b/) || s.match(/\bsteps\D{0,8}(\d[\d,]{2,5})\b/))) return f("🚶", `Log ${m[1]} steps`, { hhtab: "move" }, "[data-hhsteps]", { steps: m[1].replace(/,/g, "") });
    return []; },
  now: h => [h < 12 ? "meds" : h >= 20 ? "sleep" : "water", "appts", h >= 17 ? "checkin" : "bp"] };

// ---- FAMILY HUB. Worked out for the person holding the phone, every time the bar opens (fhMe / fhCan). Never: the PIN, messages' words, the sitter and
// emergency cards' details, filed documents, allowance amounts, a person's private profile lines. A child or a guest gets no Settings, notes or other Hubs.
const mbFh = k => () => fhClick({ fhnav: k });
const mbFhAdult = () => fhAdult();
const mbFhGo = (...ds) => () => ds.forEach(d => fhClick(d));
MB_TABLES.family = {
  ready: () => fhSet(), big: () => !!fh().big, adult: mbFhAdult, note: mbFhAdult, dump: false, skip: ["cal"], ask: mbAskPut, askWhen: () => aiOn() && fhAdult(),
  go: [["msg", "💬", "Messages", "chat, text, talk, message the family", mbFh("msg")], ["fcal", "📅", "Family calendar", "calendar, schedule, events, whats on, agenda", mbFh("cal")], ["family", "👨‍👩‍👧", "Our family", "members, people", mbFh("family")], ["tasks", "🧹", "Chores", "jobs, kids chores, tasks", mbFh("tasks")],
    ["lists", "🛒", "Shopping lists", "grocery, groceries, store, list", mbFh("lists")], ["meals", "🍽️", "Meals and recipes", "dinner, menu, cook, whats for dinner", mbFh("meals")], ["school", "🎒", "School and activities", "homework, pickup, carpool, practice", mbFh("school")], ["photos", "📷", "Photos and memories", "pictures, album, albums", mbFh("photos")],
    ["docs", "📄", "Documents", "papers, insurance, documents", mbFh("docs")], ["card", "🆘", "Emergency card", "sitter, babysitter, emergency, doctor", mbFh("card"), () => fhCan("seeCard")], ["trips", "✈️", "Family trips", "vacation, packing", mbFh("trips")], ["pets", "🐾", "Pets", "dog, cat, vet", mbFh("pets")],
    ["goal", "🎯", "Family goals", "saving up, goal", mbFh("goals")], ["bday", "🎂", "Birthdays", "birthday, turning, how old", mbFh("bday")], ["todo", "✅", "Family to-do list", "to do, todo, to dos", mbFh("todo")], ["money", "⭐", "Allowances", "allowance, stars, points", mbFh("money"), () => fhRole() !== "guest"],
    ["tree", "🌳", "Family tree", "relatives, grandparents, ancestors", mbFh("tree")], ["ancestry", "📜", "Ancestry", "gedcom, heritage", mbFh("ancestry")], ["sharing", "🔐", "Who sees what", "privacy, parents only", mbFh("sharing"), mbFhAdult], ["who", "🙋", "Who's using this phone", "switch person, switch profile, kid", mbFh("who")],
    ["big", "👓", "Grandparent Mode", "big text, bigger, simple", mbFh("big")], ["share", "📲", "Share with your family", "invite, other phones", mbFh("share"), mbFhAdult], ["needs", "🔔", "Needs you", "alerts, bell, notices", mbFh("needs")],
    ["evadd", "📅", "Add an event", "new event", () => fhClick({ fhevnew: today() }), () => fhCan("event")], ["chadd", "🧹", "Add a chore", "new chore", mbFhGo({ fhchnew: "1" }), () => fhCan("chore")]],
  find: () => { const F = fh(), t = today(), ad = fhAdult(), me = fhMe(), out = [], add = (...a) => out.push(mbFind(...a));
    const next = e => { if (!e.rep || e.rep === "none") return e.date; for (let i = 0; i < 370; i++) { const d = addDays(t, i); if (fhOccurs(e, d)) return d; } return ""; };
    fhMembers().forEach(m => m && m.name && add("mem:" + m.id, m.face || "🙂", m.name, "Family", mbFhGo({ fhprof: m.id }), { g: "person", w: 4 })); (F.relatives || []).forEach(m => m && m.name && add("rel:" + m.id, m.face || "🌳", m.name, "Family tree", mbFhGo({ fhprof: m.id }), { g: "person" }));
    (F.events || []).filter(e => e && e.title && fhCan("see", e)).forEach(e => { const d = next(e) || e.date; add("ev:" + e.id, "📅", e.title, mbJoin(mbWhen(d, e.time), e.where), mbFhGo({ fhnav: "cal" }, { fhwho: "all" }, { fhday: d }), { g: "event", m: e.where || "", w: d >= t ? 3 : -8 }); });
    mbTry(() => fhBdays(), []).slice(0, 40).forEach(b => b && b.m && add("bd:" + b.m.id, "🎂", `${b.m.name}'s birthday`, b.next ? mbWhen(b.next) : "", mbFh("bday"), { g: "bday", y: "birthday" }));
    (F.chores || []).filter(c => c && c.title && (ad || fhRole() !== "child" || (me && c.who === me.id))).forEach(c => add("ch:" + c.id, "🧹", c.title, mbJoin("Chore", c.who ? fhName(c.who) : "", c.every === "daily" ? "every day" : c.every === "weekly" ? "every week" : mbWhen(c.date)), mbFh("tasks"), { g: "chore" }));
    (F.lists || []).forEach(l => { const go = mbFhGo({ fhnav: "lists" }, { fhlist: l.id }), open = (l.items || []).filter(i => i && !i.done && i.text); add("li:" + l.id, l.icon || "🛒", l.name, `${open.length} on it`, go, { g: "list", y: "list" }); open.forEach(i => add("it:" + i.id, "🛒", i.text, `On ${l.name}`, go, { g: "item", w: -2 })); });
    (F.todos || []).filter(x => x && x.title && fhCan("see", x)).forEach(x => add("td:" + x.id, x.done ? "☑️" : "✅", x.title, mbJoin("To-do", x.who ? fhName(x.who) : "", x.due ? `by ${mbWhen(x.due)}` : ""), mbFh("todo"), { g: "todo", w: x.done ? -8 : 2 }));
    (F.recipes || []).forEach(r => r && r.name && add("rc:" + r.id, "🍽️", r.name, "Family recipe", mbFhGo({ fhnav: "meals" }, { fhlrec: r.id }), { g: "recipe" }));
    (F.hw || []).filter(h => h && h.title && !h.done && (ad || fhRole() === "guest" || (me && h.who === me.id))).forEach(h => add("hw:" + h.id, "🎒", h.title, mbJoin(h.subj, h.due ? `due ${mbWhen(h.due)}` : ""), mbFh("school"), { g: "hw", m: h.subj || "" }));
    (F.pets || []).forEach(p => p && p.name && add("pt:" + p.id, "🐾", p.name, "Pet", mbFh("pets"), { g: "pet" })); (F.goals || []).forEach(g => g && g.title && add("gl:" + g.id, g.icon || "🎯", g.title, "Family goal", mbFh("goals"), { g: "goal" }));
    (F.albums || []).forEach(a => a && a.name && add("al:" + a.id, "📷", a.name, "Album", mbFhGo({ fhnav: "photos" }, { fhpal: a.id }), { g: "album" })); return ad ? out.concat(mbNotes()) : out; },
  add: (text, Q) => { const L = mbTry(() => dumpParse(mbStrip(text)), []), x = L[0]; if (!x || (L.length > 1 && !L.every(y => y.kind === "item"))) return []; const said = MB_ADDVERB.test(text.trim()), list = (fh().lists || []).find(l => /grocer|shop/i.test(l.name)) || (fh().lists || [])[0];
    if (x.kind === "item" && list) return [{ ic: "🛒", t: L.length > 1 ? `Add these ${L.length} to ${list.name}` : `Add “${x.title}” to ${list.name}`, lines: L.length > 1 ? L.map(y => "🛒 " + y.title) : null, sure: said || L.length > 1, only: true, run: () => { const l = fh().lists.find(y => y.id === list.id); if (!l) throw 0; snap(); L.forEach(y => l.items.push({ id: uid(), text: y.title, done: false, ...(fhMe() ? { by: fhMe().id } : {}) })); save(); render(); toast(`Added to ${l.name} ✓`, true); } }];
    if (x.kind === "event" && fhCan("event")) return [{ ...mbForm("📅", `Add “${x.title}” to the family calendar`, () => { FH_EVTITLE = x.title; FH_EVKIND = ""; fhClick({ fhevnew: x.day }); }, '[data-fhevent="new"]', { title: x.title, date: x.day, time: x.time, rep: x.rep }, `${mbWhen(x.day, x.time)} · opens the form, filled in`), only: true }];
    if (Q.words.length >= 2 && fhCan("todo") && x.kind !== "item") return [{ ...mbForm("✅", `Add “${x.title}” to the family to-do list`, mbFhGo({ fhnav: "todo" }, { fhtodonew: "1" }), '[data-fhtodo="new"]', { title: x.title }), sure: said || !!x.day }]; return []; },
  now: h => [h < 10 ? "fcal" : h < 16 ? "lists" : "meals", "msg", fhRole() === "child" ? "tasks" : "todo"] };

// ---- PET HUB. Never: filed papers, the chip number, tag, insurance number, vet's and emergency vet's phones, feeding notes, visit notes and cost.
const mbPt = k => () => ptClick({ pttab: k, ptroot: "1" });
const mbPet = (id, k) => () => { if (!ptPet(id)) throw 0; ptClick({ ptpick: id, ptgo: k }); };
MB_TABLES.pet = {
  ready: () => ptSet(), dump: "tools", ask: mbAskPut, askWhen: () => aiOn(),
  go: [["care", "🥣", "Daily care", "feeding, feed, walk, routine, chores, litter", mbPt("care")], ["health", "🩺", "Health and records", "vet, shots, vaccines, medicine, weight, records", mbPt("health")], ["pass", "🛂", "Pet passport", "microchip, chip, id, emergency vet, insurance", mbPt("pass")], ["mem", "📸", "Memories", "photos, pictures, story, timeline", mbPt("mem")],
    ["bday", "🎂", "Birthdays and ages", "birthday, gotcha day, how old, age", mbPt("bday")], ["ideas", "🎁", "For my pet", "ideas, toys, treats, checklist", mbPt("ideas")], ["sit", "🧑‍🍼", "Sitter sheet", "pet sitter, boarding, kennel, instructions", mbPt("sit")], ["tag", "🏷️", "Lost pet tag", "qr, collar, lost, missing", mbPt("tag")], ["card", "💌", "Card Studio", "birthday card, party invitation, holiday card, christmas card", mbPt("card")],
    ["book", "📖", "Memory Book", "photo book, print, scrapbook, album", mbPt("book")], ["journal", "📓", "Health journal", "symptoms, appetite, not eating, sick", mbPt("journal")], ["walks", "👣", "Walk log", "walk timer, miles, start a walk", mbPt("walks")],
    ["costs", "💵", "Costs", "spending, expenses, how much", mbPt("costs")], ["supplies", "📦", "Supplies", "food bag, litter, running low", mbPt("supplies")], ["tricks", "🎓", "Tricks", "training, teach, sit, stay", mbPt("tricks")], ["pack", "🧳", "Travel checklist", "trip with pet, packing, flying, airline", mbPt("pack")], ["poster", "📣", "Lost-pet poster", "missing, flyer, lost dog, lost cat", mbPt("poster")],
    ["ach", "🏅", "Achievements", "badges, streak", mbPt("ach")], ["world", "🌍", "My Pet's World", "cartoon, avatar", mbPt("world")], ["team", "👥", "Care Team", "share care, family", mbPt("team"), () => typeof ptsTeamHtml === "function"], ["bridge", "🌈", "Rainbow Bridge", "memorial", mbPt("bridge"), () => ptPets().some(p => p.passed)],
    ["all", "🐾", "All my pets", "crew, pets", mbPt("all")], ["needs", "🔔", "Needs you", "alerts, bell, due", mbPt("needs")], ["petadd", "➕", "Add a pet", "new pet, new dog, new cat", () => ptClick({ ptnew: "1" })]],
  find: () => { const P = pt(), out = [], add = (...a) => out.push(mbFind(...a)), alive = x => { const p = x && ptPet(x.pet); return p && !p.passed ? p : null; };
    ptPets().filter(p => p && p.name).forEach(p => { add("pet:" + p.id, ptSp(p.species)[1] || "🐾", p.name, mbJoin(p.breed || ptSp(p.species)[2], p.passed ? "" : mbTry(() => ptAgeTxt(p), "")), mbPet(p.id, "pet"), { g: "pet", w: 5 });
      if (!p.passed) [["health", "🩺", "health and shots", "vet, shots, vaccines, medicine, weight"], ["care", "🥣", "daily care", "feeding, walk"], ["mem", "📸", "memories", "photos, pictures"]].forEach(([k, ic, l, y]) => add(`pet${k}:${p.id}`, ic, `${p.name}'s ${l}`, "", mbPet(p.id, k), { g: "petpage", y, w: -4 })); });
    (P.care || []).filter(c => c && !c.off && c.title && alive(c)).forEach(c => add("care:" + c.id, "🥣", c.title, mbJoin(alive(c).name, mbTry(() => ptEveryTxt(c), "")), mbPet(c.pet, "care"), { g: "care", m: alive(c).name }));
    mbTry(() => ptMeds(), []).filter(alive).forEach(m => { const r = mbTry(() => ptRefill(m), null); add("med:" + m.id, "💊", m.name, mbJoin(alive(m).name, r && r.days != null ? `${r.days} day${r.days === 1 ? "" : "s"} left` : ""), mbPet(m.pet, "health"), { g: "med", y: "medicine", m: alive(m).name }); });
    (P.shots || []).filter(s => s && s.name && alive(s)).forEach(s => add("shot:" + s.id, "💉", s.name, mbJoin(alive(s).name, s.due ? `due ${mbWhen(s.due)}` : s.given ? `given ${mbWhen(s.given)}` : ""), mbPet(s.pet, "health"), { g: "shot", y: "shot, vaccine", m: alive(s).name }));
    mbTry(() => ptVisitsNext(), []).filter(alive).forEach(v => add("visit:" + v.id, "🩺", v.reason || "Vet visit", mbJoin(alive(v).name, mbWhen(v.date, v.time), v.vet), mbPet(v.pet, "health"), { g: "visit", y: "vet visit, vet, appointment", m: mbJoin(alive(v).name, v.vet), w: 4 }));
    (P.mems || []).filter(m => m && m.title && ptPet(m.pet)).forEach(m => add("mem:" + m.id, "📸", m.title, mbJoin(ptPet(m.pet).name, mbWhen(m.date)), mbPet(m.pet, "mem"), { g: "mem", m: ptPet(m.pet).name }));
    return out.concat(mbNotes()); },
  logs: true, add: text => { const s = text.toLowerCase(), N = mbNorm(text).split(" "), pets = ptPets().filter(p => p && p.name && !p.passed), named = pets.find(p => N.includes(mbNorm(p.name)) || N.includes(mbNorm(p.name) + "s")), p = named || ptCur() || pets[0]; if (!p || p.passed) return []; let m;
    const form = (ic, t, kind, sel, vals, sub) => [{ ...mbForm(ic, t, () => { ptClick({ ptpick: p.id, ptgo: "health" }); ptClick({ ptform: kind }); }, sel, vals, sub), only: true }], w = mbTry(() => dumpWhen(text), {}), said = MB_ADDVERB.test(text.trim());
    if ((m = s.match(/\b(?:weighs?|weight|weighed)\D{0,14}(\d{1,3}(?:\.\d{1,2})?)\b(?![.\d]|\s*(?:kg|kilo|g\b|grams?|oz|ounces?))/)) || (named && (m = s.match(/\b(\d{1,3}(?:\.\d{1,2})?)\s*(?:lbs?|pounds?)\b/)))) return form("⚖️", `Log ${p.name}'s weight, ${m[1]} lb`, "weight", "[data-ptweight]", { lb: m[1] });
    if (/\b(shot|shots|vaccine|rabies|distemper|bordetella)\b/.test(s) && (w.day || said)) return form("💉", `Add a shot for ${p.name}`, "shot", "[data-ptshot]", { name: mbCap((s.match(/rabies|distemper|bordetella/) || [""])[0]), due: w.day || "" }, w.day ? `Due ${mbWhen(w.day)}` : "");
    if (/\b(vet|groomer|grooming|checkup)\b/.test(s) && (w.day || w.time || said)) return form("🩺", `Add a visit for ${p.name}`, "visit", "[data-ptvisit]", { date: w.day || "", time: w.time || "", reason: /groom/.test(s) ? "Grooming" : "" }, w.day ? mbWhen(w.day, w.time) : ""); return []; },
  now: h => { const v = mbTry(() => ptVisitsNext()[0], null), p = ptCur(); return [v ? "find:visit:" + v.id : "health", p && !p.passed ? "find:pet:" + p.id : "all", h < 20 ? "care" : "mem"]; } };

// ---- COOKING HUB. Private family recipes are left out completely (their rule: not even the name leaves the page); never the card photo, the story or who it's from.
const mbCk = k => () => ckClick({ cktab: k, ckroot: "1" });
const mbCkOn = () => !ckPaused();
const mbCkHid = () => new Set((ck().mine || []).filter(r => r && r.private).map(r => r.id));
MB_TABLES.cooking = {
  ready: () => ckSet(), dump: "tools", ask: mbAskPut, askWhen: () => aiOn() && mbCkOn(),
  go: [["finder", "🧭", "Magic Meal Finder", "what can i make, dinner ideas, ingredients, whats for dinner, use up", mbCk("finder"), mbCkOn], ["pantry", "🥫", "My Pantry", "fridge, what i have, expires, use by, spices", mbCk("pantry"), mbCkOn], ["week", "📅", "This Week's Table", "meal plan, dinner plan, menu, week", mbCk("week"), mbCkOn], ["groc", "🛒", "Grocery list", "groceries, shopping, store, buy", mbCk("groc"), mbCkOn],
    ["book", "📖", "My Cookbook", "family recipes, my recipes, saved", mbCk("book"), mbCkOn], ["ribbon", "🏅", "Blue Ribbon recipes", "top rated, best recipes", mbCk("ribbon"), mbCkOn], ["weekly", "🏆", "Recipe of the Week", "winner", mbCk("weekly"), () => mbCkOn() && cksOn()], ["vote", "🗳️", "Vote for next week", "voting", mbCk("vote"), () => mbCkOn() && cksOn()],
    ...[["dinner", "🍽️", "Dinners", "supper, main dish"], ["quick", "⏱️", "Quick meals", "fast, 30 minutes, easy"], ["healthy", "🥗", "Healthy recipes", "light, salad"], ["soups", "🍲", "Soups", "stew, chili"], ["breakfast", "🥞", "Breakfast recipes", "brunch, eggs, pancakes"], ["breads", "🍞", "Breads", "rolls, biscuits, baking"], ["cakes", "🎂", "Cakes", "baking, frosting"], ["pies", "🥧", "Pies", "baking, crust"], ["cookies", "🍪", "Cookies", "baking"], ["desserts", "🍨", "Desserts", "sweets, sweet"], ["vintage", "📜", "Vintage Classics", "1910, old recipes, grandma"], ["fav", "❤️", "My favorites", "favorite recipes, hearts"]].map(([c, ic, t, y]) => ["c_" + c, ic, t, y, () => ckClick({ ckcat: c }), mbCkOn]),
    ["wiki", "🌐", "Community recipes", "wikibooks", () => ckClick({ ckcat: "wiki" }), mbCkOn], ["reel", "🎞️", "Recipe Reel", "swipe, pictures", () => ckClick({ ckreel: "all" }), mbCkOn], ["write", "✍️", "Write my recipe", "new recipe, add a recipe, my own recipe", () => ckClick({ ckwrite: "1" }), mbCkOn], ["scanrec", "📷", "Scan an old recipe", "recipe card, photo of a recipe, grandmas card", () => ckClick({ ckwrite: "scan" }), mbCkOn],
    ["look_k", "🍳", "Kitchen look", "change the look, theme", () => ckClick({ cklook: "kitchen" }), () => ckLook() !== "kitchen"], ["look_v", "📜", "Grandma's Recipe Box look", "vintage look, change the look, theme", () => ckClick({ cklook: "vintage" }), () => ckLook() !== "vintage"]],
  find: () => { if (ckPaused()) return mbNotes(); const K = ck(), t = today(), hid = mbCkHid(), rec = (r, w, s) => mbFind("rec:" + r.id, r.e || "🍽️", r.t, mbJoin(s, mbTry(() => ckTime(ckMin(r)), ""), ckFav(r.id) ? "❤️" : ""), () => ckClick({ ckrec: r.id }), { g: "recipe", y: r.ot || "", w });
    const out = ckAll().filter(r => r && r.t && !hid.has(r.id)).map(r => rec(r, r.mine || ckFav(r.id) ? 5 : 1, r.mine ? "Yours" : "")).concat(mbTry(() => ckVint(), []).filter(r => r && r.t).map(r => rec(r, 0, "1910")), ((CK_WB && CK_WB.idx) || []).filter(r => r && r.t).map(r => rec(r, -3, "Community")));
    (K.pantry || []).filter(p => p && p.name).forEach(p => out.push(mbFind("pan:" + p.id, "🥫", p.name, mbJoin("In your pantry", p.qty, p.exp ? mbTry(() => ckExpTxt(p), "") : ""), () => ckClick({ ckpantry: p.id }), { g: "pantry", w: 3 }))); (K.groc || []).filter(g => g && !g.done && g.t).forEach(g => out.push(mbFind("gro:" + g.id, "🛒", g.t, "On your grocery list", mbCk("groc"), { g: "groc", w: 2 })));
    Object.keys(K.week || {}).filter(d => d >= t).forEach(d => { const w = K.week[d], r = w && w.r && mbTry(() => ckRec(w.r), null); if (r && !hid.has(r.id)) out.push(mbFind("wk:" + d, "📅", r.t, `Dinner ${mbWhen(d)}`, () => ckClick({ ckrec: r.id }), { g: "week", y: "dinner", w: 4 })); }); return out.concat(mbNotes()); },
  search: (text, Q) => ckPaused() || Q.words.length > 5 || MB_ADDVERB.test(text.trim()) ? null : { ic: "🔎", t: `Search all recipes for “${text.trim().slice(0, 40)}”`, sub: "Names and ingredients", run: () => { CK_PICK = ""; CK_Q = text.trim().slice(0, 60); showCk("list"); ckNavEnsure(); } },
  get item() { return ckPaused() ? null : title => ck().groc.push({ id: uid(), t: title, from: "", done: false }); },
  now: h => { const r = mbTry(() => ckTonight(), null); return [r && !mbCkHid().has(r.id) ? "find:wk:" + today() : "finder", h >= 17 ? "week" : "groc", "book"]; } };

// ---- JOB HUB. Never: current pay, the resume's contact lines, notes, letters' words, where the phone is. Nothing here writes a letter or asks the AI (no jhkit / jhheart).
const mbJh = k => () => jhClick({ jhtab: k, jhroot: "1" });
const mbJhOn = () => !jhPaused();
const mbJhWords = Q => (Q.core.replace(/\b(jobs?|openings?|work|near me|search|find)\b/g, " ").replace(/\s+/g, " ").trim() || Q.core).slice(0, 60);
MB_TABLES.job = {
  ready: () => jhSet(), dump: "tools", ask: mbAskPut, askWhen: () => aiOn() && mbJhOn(),
  go: [["radar", "📡", "Job Radar", "jobs, openings, search jobs, find work", mbJh("radar")], ["pipe", "🗂️", "Opportunity Pipeline", "saved jobs, applied, my jobs, pipeline", mbJh("pipe")], ["resume", "📄", "Resume Studio", "cv, resume, print resume", mbJh("resume")], ["edit", "✏️", "Edit my resume", "change resume, skills, experience", mbJh("edit")], ["exp", "💼", "Add a past job", "experience, work history", () => { jhClick({ jhtab: "edit", jhroot: "1" }); jhClick({ jhexp: "new" }); }],
    ["cvin", "📥", "Add my resume from a file", "upload resume, word file, pdf", mbJh("cvin")], ["tailor", "🧵", "Tailor my resume to a job", "match resume", mbJh("tailor")], ["letters", "✉️", "Cover letters", "letter", mbJh("letters")], ["done", "✅", "Done for you", "letter every morning, automatic letter, job search for me, do it for me", mbJh("done")], ["letnew", "✉️", "New cover letter", "write a letter", () => jhClick({ jhletnew: "" })], ["alerts", "🔔", "Smart Alerts", "reminders, interviews, follow ups, bell", mbJh("alerts")],
    ["prefs", "🎯", "What I'm looking for", "location, remote, preferences, kind of job, what I need, vacation days, benefits, health insurance, 401k, 401 k, parental leave", mbJh("prefs")], ["answers", "📋", "My Usual Answers", "application questions, references, when can you start, copy answers", mbJh("answers")], ["paste", "🔍", "Check a job I found", "paste a job, posting, add a job", mbJh("paste")]].map(g => [...g, mbJhOn]),
  find: () => { if (jhPaused()) return mbNotes(); const J = jhQ(), out = [];
    Object.values(J.jobs || {}).filter(x => x && x.id && x.t).forEach(x => out.push(mbFind("job:" + x.id, "💼", x.t, mbJoin(x.co, mbTry(() => jhStageName(x.st), ""), x.iv ? `interview ${mbTry(() => jhDayWord(x.iv.slice(0, 10)) + " " + jhTime12(x.iv.slice(11, 16)), "")}` : x.fu && !x.fuDone ? `follow up ${mbTry(() => jhDayWord(x.fu), "")}` : ""), () => jhClick({ jhtrack: x.id }), { g: "job", m: x.co || "", y: x.iv ? "interview" : "", w: x.iv ? 5 : 3 })));
    (J.letters || []).filter(l => l && l.t).forEach(l => out.push(mbFind("let:" + l.id, "✉️", l.t, "Cover letter", () => jhClick({ jhlet: l.id }), { g: "letter" }))); ((J.cv && J.cv.exp) || []).filter(e => e && e.t).forEach(e => out.push(mbFind("exp:" + e.id, "📄", e.t, mbJoin(e.co, "on your resume"), () => { jhClick({ jhtab: "edit", jhroot: "1" }); jhClick({ jhexp: e.id }); }, { g: "exp", m: e.co || "", w: -4 })));
    (J.follow || []).filter(n => typeof n === "string" && n).forEach(n => out.push(mbFind("emp:" + mbHash(n), "🏢", n, "Employer you follow", () => jhClick({ jhemp: n }), { g: "emp" }))); return out.concat(mbNotes()); },
  search: (text, Q) => jhPaused() || Q.words.length > 6 || !Q.core ? null : { ic: "🔎", t: `Search today's jobs for “${mbJhWords(Q)}”`, sub: "In Job Radar, with your filters", run: () => { jhRadarLoad(); JH_Q = mbJhWords(Q); JH_N = 30; JH_STACK = []; showJh("radar", false); jhNavEnsure(); } },   // not jhRadarKeep(): what was typed here isn't kept
  now: () => { const n = mbTry(() => jhNextSteps()[0], null); return [n && n.x ? "find:job:" + n.x.id : "radar", "pipe", "resume"]; } };

// ---- COLLECTION HUB. Never: where a piece is kept, where it was bought, its certificate number, insurance, notes, who it was sold to. A value always carries its source.
const mbCl = k => () => clClick({ cltab: k, clroot: "1" });
const mbClOn = () => !clPaused();
const mbClList = (q, tag) => () => { CL_Q = q || ""; CL_CAT = "all"; CL_TAG = tag || ""; CL_STACK = []; showCl("list", false); clNavEnsure(); };
MB_TABLES.collection = {
  ready: () => clSet(), dump: "tools", ask: mbAskPut, askWhen: () => aiOn() && mbClOn(),
  go: [["list", "🗄️", "My collections", "inventory, everything i own, my stuff, pieces", mbClList()], ["scan", "📸", "Snap and Value", "photo, scan, what is this, identify", mbCl("scan")], ["cladd", "➕", "Add a piece by hand", "new piece, new item, add item", () => clClick({ cladd: "1" })], ["values", "📈", "Investment dashboard", "total, worth, gains, profit, value history", mbCl("values")],
    ["refresh", "🔄", "Refresh values", "update prices", mbCl("refresh")], ["grade", "🔬", "Should I get it graded?", "grading, psa, cgc, pcgs", () => clClick({ clgrade: "" })], ["report", "🧾", "Insurance report", "print list, proof", mbCl("report")], ["sets", "🧩", "Sets and progress", "checklist, complete my set", mbCl("sets")], ["missing", "❓", "Missing from my collection", "need list, what i need", mbCl("missing")],
    ["keys", "🔑", "Key finds", "rare, key date", mbCl("keys")], ["rarity", "💎", "Rarity guide", "how rare", mbCl("rarity")], ["research", "🔍", "Price research", "sold prices, look up a price", mbCl("research")], ["watch", "👀", "Watchlist", "want list, wish list", mbCl("watch")], ["sellpick", "🏷️", "List on UseMart", "sell, selling", mbCl("sellpick")],
    ["deal", "🤝", "Should I buy it?", "good deal, asking price", mbCl("deal")], ["vars", "🪙", "Variation finder", "mint mark, variety", mbCl("vars")], ["sold", "💵", "Sold pieces", "what i sold", mbClList("", "__sold")], ["prefs", "⚙️", "What you collect", "kinds, categories", mbCl("prefs")]].map(g => [...g, mbClOn]),
  find: () => { if (clPaused()) return mbNotes(); const out = clItems().filter(it => it && it.t).map(it => { const v = mbTry(() => clLast(it), null); return mbFind("cl:" + it.id, clCat(it.cat)[2], it.t, mbJoin(v ? mbTry(() => `${clRange(v)} (${clSrcShort(v.src)})`, "") : "", it.grade), () => clClick({ clitem: it.id }), { g: "piece", y: clCat(it.cat)[1], m: mbJoin(it.year, it.maker, it.ed, it.grade, (it.tags || []).join(" ")), w: 3 }); });
    mbTry(() => clSoldItems(), []).filter(it => it && it.t).forEach(it => out.push(mbFind("cl:" + it.id, "💵", it.t, "Sold", () => clClick({ clitem: it.id }), { g: "sold", w: -6 }))); if (mbTry(() => clSetsOn(), false)) mbTry(() => clsTracked(), []).filter(s => s && s.name).forEach(s => out.push(mbFind("set:" + s.id, "🧩", s.name, mbJoin("Set you track", s.span), () => clClick({ clsset: s.id }), { g: "set", y: "set" }))); return out.concat(mbNotes()); },
  search: (text, Q) => clPaused() || Q.words.length > 5 || !Q.core || MB_ADDVERB.test(text.trim()) ? null : { ic: "🔎", t: `Search my collection for “${Q.core.slice(0, 40)}”`, sub: "", run: mbClList(Q.core.slice(0, 60)) },
  add: text => { const m = text.trim().match(/^(?:please\s+)?(?:add|new|got|bought|i got|i bought|log)\s+(?:an?\s+|the\s+|my\s+)?(.{3,80})$/i); if (clPaused() || !m) return []; const t = mbCap(m[1].trim()), y = (t.match(/\b(1[6-9]\d\d|20\d\d)\b/) || [""])[0];
    return [mbForm("🗄️", `Add “${t}” to your collection`, () => clClick({ cladd: "1" }), "form[data-clsave]", { t, year: y })].map(x => ({ ...x, only: true })); },
  now: () => ["list", "scan", "values"] };

MB_TABLES.senior = {                                                       // Senior Hub: "Look for it in the app" opens this bar
  ready: () => sn().set.hi, dump: "tools", ask: mbAskPut, askWhen: () => aiOn(),
  go: [["people", "📞", "My people", "call, phone, family, friends, numbers", () => snGo("people")], ["letter", "✉️", "Read my letter", "mail, read this, photo", () => snGo("letter-photo")], ["scam", "🛑", "Is this a scam?", "trick, fake, fraud, gift card, somebody called", () => snGo("scam-ask")],
    ["sbills", "🧾", "My bills", "pay, owe, due, electric, water", () => snGo("bills")], ["myday", "🔔", "My day", "calendar, plans, today, tomorrow", () => snGo("my-day")], ["papers", "🗂️", "My papers", "title, deed, insurance, taxes, car", () => snGo("papers")], ["fun", "☀️", "Things to do", "places, parks, eat, restaurant", () => snGo("fun")],
    ["savings", "⭐", "Savings", "benefits, discount, heating help, tax help", () => snGo("savings")], ["near", "🚗", "Help near me", "ride, meals, food, rent, 211", () => snGo("near")], ["card", "🆘", "Emergency card", "911, address, who to call", () => snGo("card")], ["sset", "⚙️", "Settings", "bigger words, color, dark", () => snGo("my-settings")]],
  find: () => sn().people.map(p => mbFind("snp:" + p.id, "📞", p.n, mbJoin(p.rel, snTel(p.tel)), () => snGo("person", p.id), { w: 5 })).concat(S.events.filter(e => e && e.title).map(e => mbFind("snv:" + e.id, "🔔", e.title, mbWhen(e.day, e.time), () => snGo("my-day"))),
    sn().bills.map(b => mbFind("snb:" + b.id, "🧾", b.who, b.off ? "Paid" : `due ${mbWhen(b.due)}`, () => snGo("bill", b.id))), snLocked() ? [] : sn().papers.map(p => mbFind("snd:" + p.id, "🗂️", p.t, p.where || "", () => snGo("paper", p.id))), mbNotes()),
  add: text => [{ ic: "🔔", t: `Remind me: “${snTitle(text).slice(0, 60)}”`, sub: "", sure: true, say: "Add", run: () => { snNewPlan({ title: snTitle(text) }); snGo("add"); } }],
  now: () => ["myday", "people", "sbills"] };
// ------------------------------------------------------------ 7. PICK UP WHERE YOU LEFT OFF (Scott's master list 12/16, 1.14 and 4.10)
// A page opened with a finger goes on "Last used" too. An app that was closed in the middle of a page offers that page again the next time it opens, once,
// for 10 seconds, right under the bar. Pages only (never a person's own things), kept on this phone with "Last used", gone with its Clear.
const MB_NOBACK = /^go:(settings|textsize|theme|tell|ask|dump|calc)$/;
const mbOn = id => { MB.page = /^go:/.test(id || "") && !MB_NOBACK.test(id) ? id : ""; };
function mbSaw(e) {
  if (!e.isTrusted || mbIsOpen() || !mbHere() || !mbGrown()) return; const b = e.target.closest && e.target.closest("button, a, [role=button], [tabindex]"); if (!b || b.id === "mbBack") return;
  const c = mbGoList().find(g => g.run && typeof g.run === "object" && !Array.isArray(g.run) && Object.keys(g.run).length && Object.entries(g.run).every(([k, v]) => b.dataset[k] === String(v)));
  if (c && !MB_NOBACK.test(c.id)) { mbUsed(c); mbOn(c.id); }
}
// Leaving: still inside a page = a Back step is waiting and nobody went back since it was opened
function mbLeft() { const x = mbRead(), on = MB.page && mbTry(() => !!history.state, false) && !mbIsOpen() && mbHere(); if (on) x.back = [MB.page, Date.now()]; else if (x.back) delete x.back; else return; mbWrite(x); }
function mbBackOffer() {
  const x = mbRead(), b = x.back; if (!Array.isArray(b)) return; delete x.back; mbWrite(x);
  if (!mbHere() || !mbGrown() || !(Date.now() - b[1] < 864e5) || document.querySelector("#tourSheet, dialog[open]") || mbIsOpen()) return;
  const c = mbGoList().find(g => g.id === b[0]), bar = document.getElementById("mbBar"); if (!c || !bar) return;
  const el = document.createElement("button"); el.type = "button"; el.id = "mbBack"; el.innerHTML = `<span aria-hidden="true">↩</span> Back to ${esc(c.t)}`;
  el.style.cssText = `position:fixed;left:50%;transform:translateX(-50%);top:${Math.round(bar.getBoundingClientRect().bottom + 6)}px;z-index:22;max-width:calc(100vw - 32px);min-height:46px;padding:8px 18px;border:0;border-radius:23px;background:#1d1b2e;color:#fff;font:800 ${mbBig() ? 20 : 16}px/1.2 Inter,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;box-shadow:0 8px 24px rgba(6,10,30,.4);cursor:pointer`;
  const off = () => { clearTimeout(t); el.remove(); document.removeEventListener("click", off); }, t = setTimeout(off, 10000);
  el.addEventListener("click", e => { e.stopPropagation(); off(); mbUsed(c); mbOn(c.id); mbTry(() => mbRun(c.run)); mbSyncBack(); }); document.body.appendChild(el); setTimeout(() => document.addEventListener("click", off), 0);
}
document.addEventListener("click", mbSaw, true); window.addEventListener("popstate", () => { MB.page = ""; });
document.addEventListener("visibilitychange", () => { if (document.hidden) mbLeft(); }); window.addEventListener("pagehide", mbLeft);
setTimeout(() => mbTry(mbBackOffer), 400);

window.__marvelBar = true;                                                    // all of it is here (ui.js mbGo asks)
