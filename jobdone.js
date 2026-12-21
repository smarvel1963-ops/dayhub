/* SAVE AS: jobdone.js · LOCATION: C:/MarvelApps/dayhub/jobdone.js
 * JOB HUB - DONE FOR YOU: THE JOB SEARCH (12/21, job 1 of "AI does the work", docs/hub_improvement/AI_DOES_THE_WORK_PLAN_2026-12-16.md;
 * Scott 12/21 "Yes: start AI does the work with the job search"). Loaded after job.js, jobkit.js and jobalert.js.
 * WHAT IT DOES: once a day, when the morning alert is tapped or the app is opened, the phone counts the new jobs that fit and writes a cover
 * letter for the best one. One card says so: Look, or Not for me. The person reads it, changes it and sends it.
 * WHY NOT WHILE THEY SLEEP: the alert (jobalert.js) holds only skill words, on purpose never the resume, so the letter starts when the app opens.
 *
 * THE RULES
 *  1. Off until they turn it on. The switch says what it reads and the most it can use.
 *  2. One AI letter a day, JD_MAX a month, then it stops and says so. A try that may have cost a credit counts, even if no letter came of it.
 *  3. A letter nobody has opened waits: no second one is written on top of it, so an unread card never uses up credits.
 *  4. It never sends, applies, saves a job, or deletes a letter by itself. Only their tap does.
 *  5. The AI gets what every letter gets (jhAiJob): the job, and the resume without the name, contact lines or current pay. A number in the
 *     letter that is in neither one is pointed out.
 *  6. No AI on this phone: the letter is started from their own resume lines, which uses nothing.
 * Kept in S.jh.dfy (jdClean). A letter it wrote is an ordinary cover letter marked dfy. Every top-level name is jd / JD.
 */
"use strict";
const JD_MAX = 30;                                                    // the most AI letters (credits) in one month
const JD_LETTERS = 40;                                                // Cover Letters keeps this many (jh() in job.js): full = none is written, so none of theirs drops off
const JD_WAIT = { poll: 1500, tries: 14, detail: 9000, letter: 90000 };
const JD_ST = ["ready", "looked", "no", "none", "cv", "cap", "full"];
let JD_T = 0, JD_RUN = false;

function jdClean(v) {                // called by jh() every time, like the rest of the person's data
  const o = v && typeof v === "object" && !Array.isArray(v) ? v : {}, c = o.card && typeof o.card === "object" && !Array.isArray(o.card) ? o.card : null, d = x => jhIsD(x) ? x : "", ids = (a, n) => Array.isArray(a) ? a.filter(x => typeof x === "string").map(x => x.slice(0, 120)).slice(0, n) : [];
  return Object.assign(o, {          // the same object every time: a check in the middle keeps hold of it
    on: o.on === true, m: /^\d{4}-\d{2}$/.test(String(o.m || "")) ? o.m : "", c: jhInt(o.c, 0, 9999, 0), day: d(o.day), list: d(o.list), since: d(o.since),
    ids: ids(o.ids, 400),            // the jobs already counted, last few days
    card: c && JD_ST.includes(c.st) && jhIsD(c.day) ? Object.assign(c, { ids: ids(c.ids, 12), nd: d(c.nd) || c.day, h: jhInt(c.h, 0, 23, 8), n: jhInt(c.n, 0, 9999, 0), id: jhTxt(c.id, 120), t: jhTxt(c.t, 120), co: jhTxt(c.co, 80), s: jhInt(c.s, 0, 100, 0),
      l: jhTxt(c.l, 44), ai: c.ai === true, why: jhTxt(c.why, 200), odd: jhArr(c.odd, 5, 20) }) : null });
}
const jdLetter = C => (C && jh().letters.find(l => l.id === C.l)) || null;
const jdHasCv = J => !!(J.cv.exp.length || J.cv.sum || J.cv.skills.length);
const jdGone = C => !!C && (C.st === "no" || jh().hide.includes(C.id));    // said no here, or hidden on the job's own page
const jdUsed = D => D.m === today().slice(0, 7) ? D.c : 0;

// ------------------------------------------------------------ the daily check
// Every draw of Home asks (job.js jhDashHtml), and so does a tapped alert (jobalert.js jhaOpen). It waits for the job list, the federal jobs too.
function jdKeep(n = 0) {
  if (typeof MODE === "undefined" || MODE !== "job" || !jhSet() || !jh().dfy.on || !jdDue()) return;
  clearTimeout(JD_T); JD_T = setTimeout(() => {
    if (document.hidden || !jhSet() || jhPaused() || !jdDue()) return;                      // looked at again = Home is drawn again
    if (jhStale()) { jdKeep(1); return; }                                                   // left open since yesterday: today's list is on its way
    if (!JH_FEED || JH_FEEDBUSY || (n < JD_WAIT.tries && (!JH_GOV || !(JH_GOV.none || JH_GOV.on)))) { if (n < JD_WAIT.tries) jdKeep(n + 1); return; }
    jdRun();
  }, n ? JD_WAIT.poll : 400);
}
function jdDue() { const J = jh(), D = J.dfy; return D.day !== today() || (!!D.card && D.card.st === "cv" && jdHasCv(J)); }   // once a day; "add your resume first" goes on as soon as it's there
const jdLock = f => typeof navigator !== "undefined" && navigator.locks ? navigator.locks.request("jobhub-dfy", f) : Promise.resolve().then(f);
async function jdRun() {
  if (JD_RUN) return; JD_RUN = true; let go = null;
  // Job Hub open twice: the second window waits here, takes in what the first one saved, and finds today's check done.
  try { await jdLock(() => { if (typeof otherWindow === "function") otherWindow(); go = jdCheck(); }); if (go) await jdWrite(go); }
  catch (e) { console.warn("Done for you", e); } finally { JD_RUN = false; }
}
function jdCheck() {                 // -> { id, l } when a letter is to be written by the AI, else null
  const J = jh(), D = J.dfy, t = today(), list = jhListDay(), old = D.card, cvNow = !!old && old.st === "cv" && jdHasCv(J); if (!D.on || !jdDue() || (D.list === list && !cvNow)) return null;   // two builds in one day are one list; no new list yet = nothing to say yet
  if (D.m !== t.slice(0, 7)) { D.m = t.slice(0, 7); D.c = 0; }
  // New = fits (the same 75% as Smart Alerts), not saved, not hidden, and either one the alert counted this morning or posted since the last check.
  const told = new Set(typeof jhaToldToday === "function" ? jhaToldToday() : []), had = new Set(D.ids), again = new Set(cvNow ? old.ids : []), from = D.since ? addDays(D.since, -2) : addDays(t, -7), fit = [];
  for (const j of jhMatches(0, true)) { if (jhScore(j) < JM_STRONG) break; if (!J.jobs[j.id] && (told.has(j.id) || again.has(j.id) || (j.d && j.d >= from && !had.has(j.id)))) fit.push(j); }
  const said = fit.filter(j => told.has(j.id)).length, n = said && told.size < 12 ? said : fit.length;      // the same number the alert said (it hands over 12 jobs at most)
  D.day = D.since = t; D.list = list; D.ids = [...new Set([...fit.filter(j => j.d >= addDays(t, -4)).map(j => j.id), ...D.ids])].slice(0, 400);   // counted once: tomorrow they are not new
  if (old && old.st === "ready" && !jdGone(old) && jdLetter(old) && !J.jobs[old.id] && !(jhJob(old.id) || { gone: true }).gone) { Object.assign(old, { n, nd: t, h: new Date().getHours(), ids: fit.filter(j => j.id !== old.id).slice(0, 12).map(j => j.id) }); save(); jdPaint(); return null; }   // rule 3
  const best = fit.find(j => !jhLetterFor(j.id)), C = D.card = jdClean({ card: { st: "none", day: t, nd: t, h: new Date().getHours(), n, ids: fit.slice(0, 12).map(j => j.id) } }).card;
  if (best) {
    Object.assign(C, { id: best.id, t: best.t, co: best.co, s: jhScore(best), st: !jdHasCv(J) ? "cv" : D.c >= JD_MAX ? "cap" : J.letters.length >= JD_LETTERS ? "full" : "ready" });
    if (C.st === "ready") { const l = jhLetterSave(best.id, jhLetterStart(best.id), false, best.t + (best.co ? " - " + best.co : "")); l.dfy = true; C.l = l.id; }   // a starter right away: closed halfway, there is still a letter
  }
  save(); jdPaint(); return C.st === "ready" ? { id: C.id, l: C.l } : null;
}
// The AI's letter takes the starter's place, unless the person changed it or said Not for me meanwhile.
async function jdWrite(go) {
  const L = typeof aiOn === "function" && aiOn() ? aiLeft() : null; if (!L || JH_KITBUSY[go.id]) return;
  let text = "", why = "", odd = [];
  const out = "There are no AI answers left right now, so this one is started from your own resume lines.";
  if (L.n === 0) why = out;
  else {
    JH_KITBUSY[go.id] = true; jh().dfy.c++; save(); jdPaint();         // counted first: closed halfway, it still counts
    try { await jdDetail(go.id); let t = 0;
      text = await Promise.race([jhLetterAI(go.id, true), new Promise((ok, no) => { t = setTimeout(no, JD_WAIT.letter, new TypeError("too slow")); })]).finally(() => clearTimeout(t));
      odd = jdOdd(go.id, text); }
    catch (e) { why = "The AI letter didn't come through, so this one is started from your own resume lines.";
      if (!(e instanceof TypeError || e instanceof SyntaxError || (e && e.paid))) { const D = jh().dfy; D.c = Math.max(0, D.c - 1); if ((aiLeft() || {}).n === 0) why = out; } }   // our side said no: nothing was used. No answer at all: we can't know, so it stays counted
    delete JH_KITBUSY[go.id];
  }
  if (!jhSet()) return;                                                // erased meanwhile
  const J = jh(), l = J.letters.find(x => x.id === go.l), C = J.dfy.card;
  if (text && l && !l.ed && !l.ai) { l.text = text.slice(0, 6000); l.ai = true; l.at = today(); }
  if (C && C.l === go.l) { C.ai = !!(text && l && l.ai); C.why = why; C.odd = odd; }
  save(); jdPaint();
}
async function jdDetail(id) {        // what the employer asks for comes in its own small file: wait for it, so the letter can answer it
  const j = jhJob(id), end = Date.now() + JD_WAIT.detail; while (j && !j.gone && jhDetail(j) === null && Date.now() < end) await new Promise(ok => setTimeout(ok, 250));
}
function jdOdd(id, text) {           // numbers in the letter that are neither on the resume nor in the job
  const V = jh().cv, num = s => (String(s).match(/\d[\d,]*(?:\.\d+)?/g) || []).map(x => x.replace(/,/g, "")), known = new Set(num([JSON.stringify(jhAiJob(id) || {}), V.name, V.phone, V.email, V.city, V.link, today().slice(0, 4)].join(" ")));
  return [...new Set(num(text))].filter(x => !known.has(x)).slice(0, 5);
}

// ------------------------------------------------------------ the card (Home and Smart Alerts), the page, the switch
const jdOf = C => esc(C.t) + (C.co ? " at " + esc(C.co) : "");
function jdCardHtml(page) {
  const J = jh(), D = J.dfy, C = D.on ? D.card : null; if (!C) return "";
  const l = jdLetter(C), now = C.nd === today(), busy = !!JH_KITBUSY[C.id], left = C.n - 1, fits = n => `${n} new job${n === 1 ? " fits" : "s fit"} you.`;
  const btn = (gold, attrs, i, t) => `<button type="button" class="jh-btn ${gold ? "gold" : "line"}" ${attrs}>${jhIco(i)} ${t}</button>`, see = page ? `data-jhtab="radar" data-jhroot="1"` : `data-jhtab="done"`;
  const st = J.jobs[C.id] && C.id && l ? "kept" : C.id && jdGone(C) ? "no" : C.st;
  if ((!now && st !== "ready") || (["ready", "looked"].includes(st) && !l)) return "";      // yesterday's news, or they deleted the letter
  let say = "", job = "", act = "";
  if (st === "ready") {
    say = `${C.n ? fits(C.n) + " " : ""}${C.day !== C.nd ? `The letter from ${esc(jhDayWord(C.day).replace(/^Yesterday$/, "yesterday"))} is still waiting for you. No new one is written until you've looked at it.` : busy ? "The letter for the best one is being written now." : C.ai ? "A letter for the best one is ready to read." : "A letter for the best one is started from your resume."}`;
    job = `<p class="jd-job"><b>${esc(C.t)}</b><span>${esc(C.co || "Employer not listed")}${C.s ? ` · ${C.s}% match` : ""}</span></p>`;
    act = btn(true, 'data-jhdlook="1"', "eye", "Look") + btn(false, 'data-jhdno="1"', "eyeoff", "Not for me");
  } else if (st === "looked") { say = `The letter for ${jdOf(C)} is in Cover Letters.`; act = btn(false, 'data-jhdlook="1"', "mail", "Open it again"); }
  else if (st === "kept") { say = `${jdOf(C)} is saved, with its letter. Sending it is up to you.`; act = btn(false, `data-jhkit="${esc(C.id)}"`, "send", "Open its kit"); }
  else if (st === "no") { say = `That one is hidden.${left > 0 ? ` ${left} more new job${left === 1 ? " fits" : "s fit"} you.` : ""}`; if (left > 0) act = btn(false, see, "radar", "See the jobs"); }
  else if (st === "cv") { say = `${fits(C.n)} Add your resume and the letter for the best one gets written too.`; act = btn(true, 'data-jhtab="cvin"', "upload", "Add my resume") + btn(false, see, "radar", "See the jobs"); }
  else if (st === "cap") { say = `${fits(C.n)} This month's ${JD_MAX} letters are used, so no letter was written. It starts again on ${esc(prettyDate(jdNextMonth()))}.`; act = btn(false, see, "radar", "See the jobs"); }
  else if (st === "full") { say = `${fits(C.n)} You have ${JD_LETTERS} cover letters, the most Job Hub keeps, so no letter was written. Delete one you don't need and it goes on tomorrow.`; act = btn(false, 'data-jhtab="letters"', "mail", "Cover Letters"); }
  else say = C.n ? `${fits(C.n)} You already have a letter for ${C.n === 1 ? "it" : "them"}, so none was written.` : "No new jobs that fit you. No letter was written.";
  return `<section class="jh-box jd-card jd-${st}" aria-label="Done for you"><small class="jd-top">${jhIco("spark")} Done for you</small><p class="jd-say"><b>Job search, ${!now ? esc(jhDayWord(C.nd).replace(/^Yesterday$/, "yesterday")) : C.h < 12 ? "this morning" : "today"}.</b> ${say}</p>${job}${act ? `<div class="jh-actions${/<\/button><button/.test(act) ? "" : " one"}">${act}</div>` : ""}</section>`;
}
const jdNextMonth = () => { const [y, m] = today().split("-").map(Number); return ymd(new Date(y, m, 1)); };
const jdSpot = () => `<div data-jdspot="1" aria-live="polite">${jdCardHtml()}</div>`;     // drawn in place when it changes: a page being read is not redrawn under them
function jdPaint() {
  document.querySelectorAll("[data-jdspot]").forEach(el => { const h = jdCardHtml(); if (el.innerHTML !== h) el.innerHTML = h; });
  document.querySelectorAll("[data-jdn]").forEach(el => { el.textContent = jdUsed(jh().dfy); });
  if (JH_OPEN && ["done", "letters", "apply"].includes(JH_TAB) && !jhTyping()) showJh();
}
function jdSwitchHtml() {
  const D = jh().dfy, L = typeof aiOn === "function" && aiOn() ? aiLeft() : null;
  const cost = !L ? "Without the AI helper the letter is started from your own resume lines, and nothing is used."
    : `The most it can use: 1 AI credit a day, ${JD_MAX} in a month. Then it stops and says so.${L.kind === "plan" ? " Your plan's own answers for the day are used first." : ""}${D.on ? ` This month so far: <span data-jdn="1">${jdUsed(D)}</span> of ${JD_MAX}.` : ""}`;
  return `<label class="jh-mon jd-sw">${jhIco("spark", "jh-monic")}<span class="grow"><b>Done For You: Job Search</b><small>${D.on ? "On. Once a day, when you open Job Hub, the best new job gets a cover letter." : "Once a day, when you open Job Hub, the best new job gets a cover letter. You read it, change it and send it."}</small></span><input type="checkbox" class="jh-switch" data-jhdsw="1" ${D.on ? "checked" : ""} aria-label="Done for you: job search"></label>
    <p class="fine">It reads the new jobs and your resume. The AI gets that one job and your resume's work history and skills, never your name, contact lines or current pay. ${cost} It never sends anything and never applies for you.</p>`;
}
function jdPageHtml() {              // Look: the letter, then the other new jobs, then the switch
  const J = jh(), D = J.dfy, C = D.card, l = jdLetter(C), kept = !!(C && C.id && J.jobs[C.id]), show = !!(C && l && (kept || !jdGone(C))), busy = show && JH_KITBUSY[C.id];
  const job = show ? jhJob(C.id) : null, more = !D.on || !C ? [] : C.ids.filter(id => id !== C.id || C.st === "cv" || C.st === "cap" || C.st === "full").map(jhJob).filter(j => j && !j.gone && !J.jobs[j.id] && !J.hide.includes(j.id)).slice(0, 6);
  return `${jhHero("doc", "Done", "For You", "Once a day: the new jobs checked, and a letter for the best one, ready for you to read.")}
    ${show ? `<button type="button" class="jh-trackcard" data-jhjob="${esc(C.id)}">${jhLogoBadge(C.co)}<span class="grow"><b>${esc(C.t)}</b><small>${esc(C.co || "Employer not listed")}${C.s ? ` · ${C.s}% match` : ""}</small><small class="jh-loc">Tap to see the job${job && job.gone ? " (it's no longer in today's list)" : ""}</small></span>${jhIco("right")}</button>
    <section class="jh-box jd-let"><h3 class="jh-h3">Your letter for this job</h3>
      ${busy ? `<p class="hx-busy">✨ Writing it now from your resume. What's below is the start.</p>` : ""}
      <p class="jd-text">${esc(l.text)}</p>
      <p class="fine">${l.ed ? "You changed this one. Read it over before you send it." : l.ai ? "✨ Written with AI from your resume only. Read it over before you send it." : esc(C.why) || "Started from your own resume lines. Read it over and make it yours."}</p>
      ${l.ai && !l.ed && C.odd.length ? `<p class="fine jh-warn">Check ${C.odd.length === 1 ? "this number" : "these numbers"}: <b>${esc(C.odd.join(", "))}</b>. ${C.odd.length === 1 ? "It isn't" : "They aren't"} on your resume or in the job.</p>` : ""}
      ${kept ? `<button type="button" class="jh-btn gold" data-jhkit="${esc(C.id)}">${jhIco("send")} Open its kit: resume, letter, how to send</button>` : `<button type="button" class="jh-btn gold" data-jhdkeep="1">${jhIco("heart")} Keep it: save the job, open its kit${!l.ai && !l.ed && !busy && typeof aiPays === "function" ? aiPays() : ""}</button>`}
      <div class="jh-actions${kept ? " one" : ""}"><button type="button" class="jh-btn line" data-jhlet="${esc(l.id)}">${jhIco("pen")} Change it</button>${kept ? "" : `<button type="button" class="jh-btn line" data-jhdno="1">${jhIco("eyeoff")} Not for me</button>`}</div>
      <p class="fine">Nothing is sent until you send it.</p></section>` : D.on ? jdCardHtml(true) || `<p class="jh-empty">Nothing waiting. The next check is when you open Job Hub ${D.day === today() ? "tomorrow" : "with today's list in"}.</p>` : ""}
    ${more.length ? `<div class="jh-sec"><h3 class="jh-h3">${show ? "Other New Jobs That Fit" : "New Jobs That Fit"}</h3><button class="jh-all" data-jhtab="radar" data-jhroot="1">View All ›</button></div>${more.map(j => jhRowHtml(j)).join("")}` : ""}
    <div class="jd-swbox">${jdSwitchHtml()}</div>`;
}

// ------------------------------------------------------------ taps
function jdClick(ds) {               // from jhClick (job.js)
  if (!ds.jhdlook && !ds.jhdno && !ds.jhdkeep) return false;
  const J = jh(), C = J.dfy.card; if (!C) return true;
  if (ds.jhdlook) { if (C.st === "ready") { C.st = "looked"; save(); } jhReset(); showJh("done", JH_OPEN); jhNavEnsure(); jdPaintHome(); return true; }
  if (ds.jhdkeep) { const j = J.jobs[C.id] || jhJob(C.id); if (!j) { toast("Today's jobs are still loading. Try again in a moment"); return true; }
    jhSaveJob(j); C.st = "looked"; save(); buzz(); toast("♥ Saved, with its letter"); jhKitOpen(C.id); jdPaintHome(); return true; }
  snap(); if (C.id && !J.hide.includes(C.id)) J.hide.push(C.id);       // Not for me: hidden like the job page's own Hide; the letter goes with it, unless they had worked on it
  const l = jdLetter(C); J.letters = J.letters.filter(x => x !== l || x.ed); C.st = "no"; JH_SCORES = null; save(); toast(l && l.ed ? "Hidden. The letter you changed is still in Cover Letters" : "Hidden, and its letter is gone", true);
  if (JH_OPEN) showJh(); render(); return true;
}
const jdPaintHome = () => document.querySelectorAll("[data-jdspot]").forEach(el => { el.innerHTML = jdCardHtml(); });
if (typeof document !== "undefined") document.addEventListener("change", e => { const t = e.target; if (typeof MODE === "undefined" || MODE !== "job" || !t || !t.dataset || !t.dataset.jhdsw) return;
  const D = jh().dfy; D.on = t.checked; save(); toast(D.on ? (jdDue() ? "On. Checking today's jobs now" : "On") : "Off. Nothing more is written"); if (JH_OPEN) showJh(); render(); });
