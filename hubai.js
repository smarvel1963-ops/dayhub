/* SAVE AS: hubai.js · LOCATION: C:/MarvelApps/dayhub/hubai.js
 * ✨ AI HELPERS ON THE PAID HUBS' PAGES (Scott 11/27: "should be a staple of what we do better", then "yup and just make pages use it in
 * cool helpful way"). Fetched once by ui.js (hxLoad, like tour.js) in Auto, Money, Cooking, Job, Cruise, Trip and Family Hub, so no
 * Hub's own site files change. ONE LOOK everywhere: a small "✨ ..." button next to the person's own data and an answer card labeled
 * "AI suggestion - check it before you rely on it".
 * RULES:
 *  - Each helper sends only the data it needs, as JSON, to ONE fixed relay task (relay v25, the x* tasks - the prompts live there).
 *    v2.20 built inside aiSafe() (app.js): their Google events only with their tick, and never another Hub's dates.
 *    Never: notes, account / policy / confirmation numbers, the VIN, a cabin number, current pay, private recipes, adults-only events.
 *  - It runs for that Hub's paying members (the relay checks; Day Hub Pro too) within the normal AI limits. Without the AI helper the
 *    card says where it comes from: the plan (web) - the Play app never shows a price or a Whop link.
 *  - Nothing made up is passed off as fact: answers are labeled; prices are "rough guesses"; booked times are kept as booked.
 *  - Some answers can be used in one tap (budget limits, dinners for the week, a chore rotation, the family's meal plan). Nothing in the
 *    person's data changes until they tap that button.
 * Every top-level name is hx / HX.
 */
"use strict";
const HX = {};                       // helper id -> { label, task, input(key) -> object|null, ok(a), show(a, key) -> html, use?(a, key) -> message, after?() }
const HX_ANS = {};                   // "id|key" -> { busy } | { need } | { err } | { a, done }
const hxK = (id, key) => id + "|" + key;
const hxE = v => (typeof esc === "function" ? esc(v) : String(v == null ? "" : v));
const hxT = (v, n = 80) => String(v == null ? "" : v).trim().slice(0, n);

// ------------------------------------------------------------ the shared block, card and run
function hxBlock(id, key, extra) {
  const F = HX[id]; if (!F) return "";
  const k = hxK(id, key);
  return `<div class="hx" data-hxwrap="${hxE(k)}">${extra || ""}<button type="button" class="hx-btn" data-hx="${hxE(id)}" data-hxkey="${hxE(String(key))}">✨ ${hxE(F.label)}</button>
    <div class="hx-card" data-hxcard="${hxE(k)}" aria-live="polite">${hxCardHtml(id, key)}</div></div>`;
}
function hxNeedHtml() {
  const web = !(typeof STORE_MODE !== "undefined" && STORE_MODE), plan = typeof proName === "function" ? proName() : "the plan";
  // v2.10: the $2.99 and $9.99 packs work here too, so the web card says so (the same two links as Settings). The Play app shows none of it.
  const packs = web && typeof creditsOn === "function" && creditsOn() ? PLAN.AI_PACKS.filter(p => p.url) : [];
  if (packs.length) return `<div class="hx-need"><p>✨ The AI helpers come with ${hxE(plan)}. <button type="button" class="hx-link" data-open="sheet">See what's included</button></p><p>No plan? Buy just the answers. They never expire and work in every Hub.</p>
    <div class="hx-packs">${packs.map(p => `<a class="btn sm" href="${hxE(p.url)}" target="_blank" rel="noopener">${p.n} for ${hxE(p.price)}</a>`).join("")}</div></div>`;
  if (!web) return `<p class="hx-need">✨ This uses the AI helper. Turn it on in ⚙ Settings.</p>`;
  return `<p class="hx-need">✨ The AI helpers come with ${hxE(plan)}.${web ? ` <button type="button" class="hx-link" data-open="sheet">See what's included</button>` : ""}</p>`;
}
function hxCardHtml(id, key) {
  const A = HX_ANS[hxK(id, key)], F = HX[id]; if (!A || !F) return "";
  if (A.busy) return `<p class="hx-busy">✨ Thinking…</p>`;
  if (A.need) return hxNeedHtml();
  if (A.err) return `<p class="hx-err">⚠️ ${hxE(A.err)}</p>`;
  let body = ""; try { body = F.show(A.a, key); } catch (e) { body = `<p class="hx-err">⚠️ That answer didn't come through - try again.</p>`; }
  return `<div class="hx-ans"><small class="hx-lab">✨ AI suggestion - check it before you rely on it</small>${body}${A.done ? `<p class="hx-done">✓ ${hxE(A.done)}</p>` : ""}</div>`;
}
function hxPaint(id, key) {
  const k = hxK(id, key);
  document.querySelectorAll("[data-hxcard]").forEach(el => { if (el.dataset.hxcard === k) el.innerHTML = hxCardHtml(id, key); });
}
async function hxRun(id, key) {
  const F = HX[id], k = hxK(id, key); if (!F || (HX_ANS[k] && HX_ANS[k].busy)) return;
  if (!(typeof aiOn === "function" && aiOn())) { HX_ANS[k] = { need: true }; hxPaint(id, key); return; }
  let input = null; try { input = aiSafe(() => F.input(key)); } catch (e) { input = null; }
  if (!input) { HX_ANS[k] = { err: F.empty || "There isn't enough here yet for a suggestion." }; hxPaint(id, key); return; }
  HX_ANS[k] = { busy: true }; hxPaint(id, key);
  try {
    const j = await aiCall(F.task, JSON.stringify(input));
    const a = typeof aiJSON === "function" ? aiJSON(j.text) : null;
    if (!a || (F.ok && !F.ok(a))) throw new Error("The AI helper's answer didn't come through - try again.");
    HX_ANS[k] = { a };
  } catch (e) {
    const m = String(e && e.message || e || "try again");
    HX_ANS[k] = { err: /unknown task/i.test(m) ? "This helper arrives with the next AI update - try again soon." : m };
  }
  hxPaint(id, key);
}
function hxUse(id, key) {
  const F = HX[id], A = HX_ANS[hxK(id, key)]; if (!F || !F.use || !A || !A.a) return;
  let msg = ""; try { msg = F.use(A.a, key) || ""; } catch (e) { msg = ""; }
  if (msg) { A.done = msg; if (typeof save === "function") save(); if (typeof toast === "function") toast("✓ " + msg); }
  hxPaint(id, key);
  if (msg && F.after) try { F.after(); } catch (e) { /* the page redraws next time */ }
}
// window + capture: runs before any Hub's own click handlers, and only for our buttons
if (typeof window !== "undefined") window.addEventListener("click", e => {
  const b = e.target && e.target.closest && e.target.closest("[data-hx],[data-hxuse]"); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  if (b.dataset.hx) hxRun(b.dataset.hx, b.dataset.hxkey || "");
  else { const s = b.dataset.hxuse, i = s.indexOf("|"); hxUse(s.slice(0, i), s.slice(i + 1)); }
}, true);
const hxUseBtn = (id, key, label) => `<button type="button" class="hx-use" data-hxuse="${hxE(hxK(id, key))}">${hxE(label)}</button>`;
const hxRows = rows => `<div class="hx-list">${rows.join("")}</div>`;
const hxRow = (b, small, em) => `<div class="hx-row"><b>${hxE(b)}</b>${small ? `<small>${hxE(small)}</small>` : ""}${em ? `<em>${hxE(em)}</em>` : ""}</div>`;
const hxWd = d => { try { return parseDay(d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }); } catch (e) { return d; } };

// ------------------------------------------------------------ AUTO HUB: what to plan for next (the car's own log)
HX["auto.plan"] = { label: "What to plan for next", task: "xauto_plan",
  empty: "Add the car's year, make, model and miles first.",
  input: id => {
    const c = typeof garage === "function" ? garage().cars.find(x => x.id === id) : null; if (!c || !c.make || !c.miles) return null;
    const f = autoFacts(c, today());               // its facts; the VIN, plate, policy numbers and notes are never sent
    return { car: f.car, year: f.year, make: f.make, model: f.model, engine: f.engine, milesNow: f.milesNow, milesPerDay: f.milesPerDayDriven,
      alreadyDue: f.due, neverLogged: f.neverLogged, ownIntervals: f.ownIntervals, serviceHistory: f.serviceHistory.map(x => ({ date: x.date, what: x.what, miles: x.miles })) };
  },
  ok: a => Array.isArray(a.items) && a.items.length > 0,
  show: a => hxRows(a.items.slice(0, 6).map(x => hxRow(hxT(x.what), [hxT(x.when, 40), hxT(x.cost, 20)].filter(Boolean).join(" · "), hxT(x.why, 120))))
    + (a.note ? `<p class="hx-note">${hxE(hxT(a.note, 200))}</p>` : "") + `<p class="hx-fine">Costs are rough guesses, not quotes. Your owner's manual wins.</p>` };

// ------------------------------------------------------------ MONEY HUB: this month in 3 lines, and a budget from real spending
const hxMonths = n => { const m = ym(today()); return Array.from({ length: n }, (_, k) => { const d = parseDay(m + "-01"); d.setMonth(d.getMonth() - (n - 1 - k)); return ymd(d).slice(0, 7); }); };
const hxCats = by => { const o = {}; Object.keys(by || {}).forEach(k => { if (by[k]) o[mcat(k)[2]] = Math.round(by[k]); }); return o; };
HX["money.month"] = { label: "Explain this month in 3 lines", task: "xmoney_month",
  empty: "Log some spending or income first (or import your bank's CSV).",
  input: () => {
    const ms = hxMonths(4), T = ms.map(monthTotals); if (!T.some(x => x.inc || x.out)) return null;
    const now = T[3], d = +today().slice(8), dim = new Date(+today().slice(0, 4), +today().slice(5, 7), 0).getDate(), B = (typeof mh === "function" && mh().budgets) || {};
    return { thisMonth: { month: ms[3], dayOfMonth: d, daysInMonth: dim, moneyIn: Math.round(now.inc), moneyOut: Math.round(now.out), byCategory: hxCats(now.byCat) },
      before: T.slice(0, 3).map((x, i) => ({ month: ms[i], moneyIn: Math.round(x.inc), moneyOut: Math.round(x.out), byCategory: hxCats(x.byCat) })),
      limits: Object.fromEntries(Object.keys(B).map(k => [mcat(k)[2], B[k]])) };
  },
  ok: a => Array.isArray(a.lines) && a.lines.length > 0,
  show: a => `<ol class="hx-lines">${a.lines.slice(0, 3).map(x => `<li>${hxE(hxT(x, 220))}</li>`).join("")}</ol><p class="hx-fine">From your own numbers in Money Hub. Not financial advice.</p>` };
HX["money.budget"] = { label: "Suggest limits from my spending", task: "xmoney_budget",
  empty: "Budgets need a few weeks of spending first - log or import a month or two.",
  input: () => {
    const ms = hxMonths(4).slice(0, 3), T = ms.map(monthTotals), cats = {};
    T.forEach((x, i) => Object.keys(x.byCat || {}).forEach(k => { if (x.byCat[k] > 0 && MH_CATS.some(c => c[0] === k)) (cats[k] = cats[k] || [0, 0, 0])[i] = Math.round(x.byCat[k]); }));
    if (!Object.keys(cats).length) return null;
    const B = mh().budgets || {};
    return { months: ms, categories: Object.keys(cats).map(k => ({ id: k, name: mcat(k)[2], spent: cats[k], limitNow: B[k] || undefined })) };
  },
  ok: a => Array.isArray(a.cats) && a.cats.some(x => MH_CATS.some(c => c[0] === x.cat) && Number(x.limit) > 0),
  show: (a, key) => { const L = a.cats.filter(x => MH_CATS.some(c => c[0] === x.cat) && Number(x.limit) > 0);
    return hxRows(L.map(x => hxRow(`${mcat(x.cat)[1]} ${mcat(x.cat)[2]}: ${typeof usd === "function" ? usd(Math.round(x.limit)) : "$" + Math.round(x.limit)} a month`, "", hxT(x.why, 100))))
      + (a.note ? `<p class="hx-note">${hxE(hxT(a.note, 200))}</p>` : "") + hxUseBtn("money.budget", key, L.length === 1 ? "Use this limit" : `Use these ${L.length} limits`); },
  use: a => { const M = mh(); let n = 0;
    a.cats.forEach(x => { const lim = Math.round(Number(x.limit)); if (MH_CATS.some(c => c[0] === x.cat) && lim > 0 && lim < 1e6) { M.budgets[x.cat] = lim; n++; } });
    return n ? `Set ${n} monthly limit${n === 1 ? "" : "s"}` : ""; },
  after: () => { if (typeof showMh === "function") showMh("budget"); if (typeof render === "function") render(); } };

// ------------------------------------------------------------ COOKING HUB: swap an ingredient, fill the empty dinner days
// (The Dinner Finder stays AI-free - cooking.js's rule. These sit on the recipe page and the week planner.)
const hxIng = x => Array.isArray(x) && !x[0] && !x[2] && /:\s*$/.test(String(x[1] || "")) ? ""   // 11/27: a "For sauce:" heading is not an ingredient
  : (Array.isArray(x) ? [x[0], x[1]].filter(Boolean).join(" ") : String(x || "")).trim().slice(0, 80);
HX["cook.swap"] = { label: "Swap an ingredient", task: "xcook_swap",
  input: id => {
    const r = ckRec(id), sel = document.querySelector(`[data-hxsel="cook.swap|${CSS.escape(id)}"]`);
    if (!r || r.private || !sel || !sel.value) return null;
    return { recipe: hxT(r.t), ingredients: r.ing.map(hxIng).filter(Boolean).slice(0, 40), replace: hxT(sel.value) };
  },
  ok: a => Array.isArray(a.swaps) && a.swaps.length > 0,
  show: a => hxRows(a.swaps.slice(0, 4).map(x => hxRow(hxT(x.use), hxT(x.amount, 60), hxT(x.note, 120)))) + (a.note ? `<p class="hx-note">${hxE(hxT(a.note, 200))}</p>` : "") };
function hxSwapPick(r) {                     // the ingredient picker that goes with the Swap button (never on a private recipe)
  if (!r || r.private || !r.ing || !r.ing.length) return "";
  return `<label class="hx-pick"><span>Swap which ingredient?</span><select data-hxsel="cook.swap|${hxE(r.id)}">${r.ing.map(x => hxIng(x)).filter(Boolean).map(t => `<option value="${hxE(t)}">${hxE(t)}</option>`).join("")}</select></label>`;
}
const hxEmptyDays = () => { const C = ck(), t = today(); return (typeof ckWeekDays === "function" ? ckWeekDays(typeof CK_WKOFF !== "undefined" ? CK_WKOFF : 0) : []).filter(d => d >= t && !C.week[d]); };
HX["cook.week"] = { label: "Fill my empty days", task: "xcook_week",
  empty: "Every day from today on already has a dinner.",
  input: () => {
    const days = hxEmptyDays(); if (!days.length) return null;
    const C = ck(), favs = new Set(C.favs || []);
    const recs = ckAll().filter(r => !r.private).sort((a, b) => (favs.has(b.id) - favs.has(a.id)) || (!!b.mine - !!a.mine)).slice(0, 80)
      .map(r => ({ id: r.id, name: hxT(r.t, 60), minutes: ckMin(r) || undefined, category: (r.cat || [])[0] || undefined }));
    const soon = (C.pantry || []).filter(p => p.exp && p.exp <= addDays(today(), 5)).map(p => hxT(p.name, 40)).slice(0, 15);
    return { emptyDays: days.map(d => ({ day: d, weekday: hxWd(d) })), recipes: recs, pantryExpiringSoon: soon };
  },
  ok: a => Array.isArray(a.days) && a.days.some(x => ckRec(x.id)),
  show: (a, key) => { const L = a.days.filter(x => ckRec(x.id) && !ckRec(x.id).private);
    return hxRows(L.map(x => hxRow(`${hxWd(x.day)}: ${ckRec(x.id).t}`, "", hxT(x.why, 80)))) + hxUseBtn("cook.week", key, "Add these to my week"); },
  use: a => { const C = ck(), open = new Set(hxEmptyDays()); let n = 0;
    a.days.forEach(x => { const r = ckRec(x.id); if (r && !r.private && open.has(x.day) && !C.week[x.day]) { C.week[x.day] = { r: r.id, done: false }; open.delete(x.day); n++; } });
    return n ? `Added ${n} dinner${n === 1 ? "" : "s"} to your week` : ""; },
  after: () => { if (typeof showCk === "function") showCk(); if (typeof render === "function") render(); } };

// ------------------------------------------------------------ JOB HUB: interview prep and a cover-letter opening, for a saved job
// (job.js's resume tips stay plain rules: these never change the resume.)
function hxJob(id) {
  const J = jh(), x = J.jobs[id]; if (!x) return null;
  const j = typeof jhJob === "function" ? jhJob(id) : null, det = j && typeof jhDetail === "function" ? (jhDetail(j) || {}) : {}, mine = (J.mine || []).find(m => m.id === id);
  const job = { title: hxT(x.t, 90), company: hxT(x.co, 80) || undefined, location: hxT(x.loc, 60) || undefined, keywords: j && Array.isArray(j.kw) ? j.kw.filter(k => !/^years:/.test(k)).slice(0, 20) : undefined,
    summary: det.sum ? hxT(det.sum, 600) : undefined, requirements: Array.isArray(det.req) ? det.req.slice(0, 12).map(r => hxT(r, 160)) : undefined,
    description: mine && mine.text ? hxT(mine.text, 3000) : undefined };
  const V = J.cv;                              // never the name, current pay or the person's notes
  const resume = { headline: V.head || undefined, summary: V.sum || undefined, experience: (V.exp || []).slice(0, 8).map(e => ({ title: e.t, company: e.co || undefined, dates: typeof jhDates === "function" ? jhDates(e) || undefined : undefined, lines: e.bul })), skills: (V.skills || []).slice(0, 30) };
  if (!resume.headline && !resume.summary && !resume.experience.length && !resume.skills.length) return null;
  return { job, resume };
}
HX["job.prep"] = { label: "Interview prep for this job", task: "xjob_prep",
  empty: "Add your experience in Resume Studio first - the prep only uses what's on your resume.",
  input: hxJob,
  ok: a => Array.isArray(a.qs) && a.qs.length > 0,
  show: a => `<ol class="hx-lines">${a.qs.slice(0, 6).map(x => `<li><b>${hxE(hxT(x.q, 200))}</b><small>${hxE(hxT(x.use, 220))}</small></li>`).join("")}</ol>`
    + (Array.isArray(a.ask) && a.ask.length ? `<p class="hx-note"><b>Ask them:</b> ${a.ask.slice(0, 3).map(q => hxE(hxT(q, 160))).join(" · ")}</p>` : "") };
HX["job.letter"] = { label: "Write a cover-letter opening", task: "xjob_letter",
  empty: "Add your experience in Resume Studio first - the opening only uses what's on your resume.",
  input: hxJob,
  ok: a => typeof a.text === "string" && a.text.trim().length > 10,
  show: (a, key) => `<p class="hx-quote">${hxE(hxT(a.text, 900))}</p>${hxUseBtn("job.letter", key, "Copy it")}<p class="hx-fine">Built only from your resume - read it over and make it yours.</p>`,
  use: a => { try { navigator.clipboard.writeText(hxT(a.text, 900)); return "Copied - paste it into your letter"; } catch (e) { return ""; } } };

// ------------------------------------------------------------ CRUISE + TRIP HUB: plan this day around what's booked
HX["trip.day"] = { label: "Plan this day", task: "xtrip_day",
  input: key => {
    const i = key.lastIndexOf("|"), tid = key.slice(0, i), d = key.slice(i + 1), tr = (S.trips || []).find(t => t.id === tid) || (typeof curTrip === "function" ? curTrip() : null);
    if (!tr || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
    const k = dayKind(tr, d), pt = k.pt, cruise = typeof trCruise === "function" && trCruise(tr);
    const booked = dayItems(d).filter(x => x.kind !== "sun" && x.kind !== "rain").slice(0, 15).map(x => ({ time: x.t ? hm(x.t) : undefined, what: hxT(x.title, 100) }));   // never the confirmation numbers (x.sub)
    return { kind: cruise ? (pt ? "cruise port day" : "cruise day") : "trip day", date: d, weekday: hxWd(d), where: hxT(pt ? pt.name : k.title || tr.name, 80),
      ship: cruise && tr.ship ? hxT(tr.ship, 60) : undefined, booked,
      portDay: pt ? { arrive: pt.arrive ? hm(pt.arrive) : undefined, allAboard: pt.allAboard ? hm(pt.allAboard) : undefined, headBackBy: typeof guardBy === "function" && pt.allAboard ? hm(guardBy(pt)) : undefined,
        excursion: pt.excursion && pt.excursion.toLowerCase() !== "none" ? hxT(pt.excursion, 80) : undefined, meet: pt.meet ? hm(pt.meet) : undefined } : undefined };
  },
  ok: a => Array.isArray(a.steps) && a.steps.length > 0,
  show: a => `<div class="hx-steps">${a.steps.slice(0, 8).map(x => `<div class="hx-step"><span>${hxE(hxT(x.t, 12))}</span><span><b>${hxE(hxT(x.what, 120))}</b>${x.note ? `<small>${hxE(hxT(x.note, 120))}</small>` : ""}</span></div>`).join("")}</div>`
    + (a.tip ? `<p class="hx-note">${hxE(hxT(a.tip, 200))}</p>` : "") + `<p class="hx-fine">Ideas, not bookings - check hours before you go. Your booked times stay as booked.</p>` };

// ------------------------------------------------------------ FAMILY HUB: a fair chore rotation, a week of dinners (adults only)
const hxKid = m => m.role === "child";
HX["fam.chores"] = { label: "Make a fair chore rotation", task: "xfam_chores",
  empty: "Add a few chores first.",
  input: () => {
    const M = fhMembers().filter(m => m.role !== "guest"), C = fh().chores; if (!C.length || !M.length) return null;
    return { family: M.map(m => ({ name: hxT(m.name, 30), is: hxKid(m) ? "kid" : "adult" })), chores: C.map(c => ({ title: hxT(c.title, 60), often: c.every || "daily" })) };
  },
  ok: a => Array.isArray(a.chores) && a.chores.length > 0,
  show: (a, key) => { const M = fhMembers().filter(m => m.role !== "guest"), name = s => M.find(m => m.name.toLowerCase() === String(s || "").toLowerCase());
    const L = a.chores.filter(x => name(x.who) && fh().chores.some(c => c.title.toLowerCase() === String(x.chore || "").toLowerCase()));
    return hxRows(L.map(x => hxRow(`${hxT(x.chore, 60)} → ${name(x.who).name}`, "", hxT(x.why, 60)))) + (a.note ? `<p class="hx-note">${hxE(hxT(a.note, 200))}</p>` : "")
      + (L.length ? hxUseBtn("fam.chores", key, "Use this rotation") : ""); },
  use: a => { const M = fhMembers().filter(m => m.role !== "guest"); let n = 0;
    a.chores.forEach(x => { const m = M.find(y => y.name.toLowerCase() === String(x.who || "").toLowerCase()), c = fh().chores.find(y => y.title.toLowerCase() === String(x.chore || "").toLowerCase());
      if (m && c && c.who !== m.id) { c.who = m.id; n++; } });
    return n ? `Moved ${n} chore${n === 1 ? "" : "s"}` : "Everyone already had those chores"; },
  after: () => { if (typeof showFh === "function") showFh(); if (typeof render === "function") render(); } };
HX["fam.meals"] = { label: "Plan this week's dinners", task: "xfam_meals",
  empty: "Every day this week already has a dinner.",
  input: () => {
    const M = fh().meals, days = fhlDays().filter(d => !(M[d] && M[d].d)); if (!days.length) return null;
    return { days: days.map(d => ({ day: d, weekday: hxWd(d), busyEvening: fhDay(d).some(x => x.e && (x.time || "") >= "16:00") })),   // busy or not - never what the event is
      familyRecipes: fh().recipes.map(r => hxT(r.name, 60)).slice(0, 40) };
  },
  ok: a => Array.isArray(a.days) && a.days.length > 0,
  show: (a, key) => hxRows(a.days.filter(x => fhlDays().includes(x.day) && x.dish).map(x => hxRow(`${hxWd(x.day)}: ${hxT(x.dish, 60)}`, "", hxT(x.why, 80)))) + hxUseBtn("fam.meals", key, "Add to the meal plan"),
  use: a => { const M = fh().meals, R = fh().recipes; let n = 0;
    a.days.forEach(x => { const dish = hxT(x.dish, 60); if (!dish || !fhlDays().includes(x.day) || (M[x.day] && M[x.day].d)) return;
      const r = R.find(y => y.name.toLowerCase() === dish.toLowerCase()); M[x.day] = r ? { d: dish, rid: r.id } : { d: dish }; n++; });
    return n ? `Added ${n} dinner${n === 1 ? "" : "s"} to the meal plan` : ""; },
  after: () => { if (typeof showFh === "function") showFh(); if (typeof render === "function") render(); } };
