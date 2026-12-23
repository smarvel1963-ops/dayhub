/* SAVE AS: yourai.js · LOCATION: C:/MarvelApps/dayhub/yourai.js
 * ✨ YOUR AI (v2.10; Scott 11/25 "every app gets a way to use AI, a cool way to track usage, and an AI page", 12/12 "Yes, build it").
 * One page, the same in every Hub: what is left, this month by Hub and by kind, the last 50 uses, what the AI can do in THIS Hub, and (web only)
 * the two credit packs that are already on sale. Plan: C:/MarvelApps/docs/AI_CREDITS_PLAN_2026-12-12.md sections 5 and 7.
 * Fetched the first time it is opened (ui.js yaGo). The counting itself is in ui.js (aiNote), because answers come before this file does.
 *
 * THE RULES
 *  1. Only a job's name, the time and the credits are kept, on this phone and in the person's own backup. Never the question, never the answer.
 *  2. The relay is asked what's left only when this page opens, at most every 10 minutes, and only for an email (relay task "aiuse").
 *  3. The Play app (STORE_MODE) shows what's left and nothing about buying: no price, no link, no plan's name.
 *  4. The owner's part shows only on a phone that uses the owner's own passphrase, and never in the Play app. It shows numbers, never anyone's words.
 * Every top-level name is ya / YA.
 */
"use strict";
const YA = { hist: 0, skip: 0, all: false, busy: "", msg: "", own: null, ownMsg: "", typed: null, then: null, then_t: 0 };
const YA_ASK_EVERY = 10 * 60000;
// job on the relay -> [kind, what the list says]
const YA_KINDS = { ask: ["💡", "Questions"], photo: ["📷", "Photos"], plan: ["🗓️", "Plans and sorting"], write: ["✍️", "Letters and resumes"], value: ["🔎", "Values and research"] };
const YA_JOBS = { ask: ["ask", "Answered a question"], mech: ["ask", "AI Mechanic"], xmoney_month: ["ask", "Explained a month"], xjob_prep: ["ask", "Interview prep"],
  scan: ["photo", "Read a photo"], mscan: ["photo", "Read a photo"], cscan: ["photo", "Looked at a piece"],
  dump: ["plan", "Sorted a brain dump"], top3: ["plan", "Picked a top 3"], xauto_plan: ["plan", "Planned for a car"], xmoney_budget: ["plan", "Suggested budget limits"], xcook_swap: ["plan", "Swapped an ingredient"],
  xcook_week: ["plan", "Planned dinners"], xtrip_day: ["plan", "Planned a day"], xfam_chores: ["plan", "Shared out chores"], xfam_meals: ["plan", "Planned the family's dinners"], xproject: ["plan", "Planned a project"],
  xjob_letter: ["write", "Wrote a letter opening"], xjob_cover: ["write", "Wrote a cover letter"], xjob_resume: ["write", "Worked on a resume"],
  crefresh: ["value", "Refreshed values"], cresearch: ["value", "Researched a piece"], cantique: ["value", "Researched an antique"], ccomic: ["value", "Researched a comic"] };
const yaJob = t => YA_JOBS[t] || ["ask", "AI answer"];
// THINGS AI CAN DO HERE: [icon, title, what it does, how to get there (a Marvel Bar page id, or the Hub's own button)]
const YA_ASK = what => ["💡", "Ask anything", what, "ask"], YA_DUMP = ["🧠", "Sort a brain dump", "Say everything on your mind. It sorts it into plans, to-dos, shopping and notes.", "dump"];
const YA_DO = {
  day: [YA_DUMP, ["🎯", "Pick your top 3", "The three things that matter most today.", "top3"], YA_ASK("“When's my next oil change?” It answers from your own planner.")],
  cruise: [YA_ASK("“When do we need to be back on the ship?” It answers from your own cruise."), YA_DUMP],
  trip: [["🗺️", "Plan a day of your trip", "A morning to night idea around what you already booked.", "today"], YA_ASK("“What time is our hotel check-in?” It answers from your own trip."), YA_DUMP],
  home: [["🏷️", "Explain your home's value", "Why the estimate says what it says, in plain words.", "value"], YA_ASK("“What's due around the house this month?”"), YA_DUMP],
  auto: [["🔧", "Ask the AI Mechanic", "Say what the car is doing, or snap the dashboard light.", "mech"], ["📷", "Scan a receipt or the odometer", "It reads the photo, you check it.", "scan"], YA_ASK("“When did I last change the oil?”")],
  money: [["📊", "Explain this month", "Your month in three plain lines.", "insights"], ["🎯", "Suggest budget limits", "From what you really spend.", "budget"], ["🧾", "Read a receipt", "It reads the photo, you check every number.", "receipt"], YA_ASK("“Can I afford a $2,000 vacation in December?”")],
  health: [["💊", "Read a medicine label", "It reads the label, you check every word.", "meds"], YA_ASK("“How has my blood pressure looked this month?” Never medical advice.")],
  family: [["🧹", "Share out the chores", "A fair week for everyone.", "tasks"], ["🍲", "Plan the week's dinners", "Then put them on the family's menu in one tap.", "meals"], YA_ASK("“What's everyone doing tomorrow?”")],
  pet: [YA_ASK("“Which shots are due soon?” Never veterinary advice.")],
  cooking: [["🗓️", "Fill your empty days", "Dinners for the week, from your own recipes.", "week"], ["🔁", "Swap an ingredient", "Open any recipe and pick what you're out of.", "book"], YA_ASK("“What can I make with chicken and rice?”")],
  job: [["✅", "Done for you", "Once a day, a letter for the best new job. Off until you turn it on.", "done"], ["✉️", "Write a cover letter", "From your own resume and the job you picked.", "letters"], ["📄", "Tidy your resume", "Bring in a file and it sorts it into place.", "cvin"], ["🎤", "Get ready for an interview", "Likely questions for a job you saved.", "pipe"], YA_ASK("“How do I follow up after an interview?”")],
  collection: [["📸", "Snap and value a piece", "What it looks like, and a rough value to check.", "scan"], ["🔄", "Refresh your values", "A fresh look at up to 10 pieces for each credit.", "refresh"], ["🔎", "Research a piece", "Looks up real sales. Uses 5 or 6 credits.", "list"], YA_ASK("“What's my most valuable piece?”")],
  legacy: [YA_ASK("“What should I add next?” It answers from your checklist. Not legal or financial advice; your money, papers and files stay on this phone.")],
  tool: [YA_ASK("Open a tool or a kit and tap “Ask the helper”. Only that one tool or kit goes; the rest stays on this phone.")],
  savings: [YA_ASK("“Is this a good price per unit?” It answers about the one thing you chose to ask about, never store prices it made up.")],
  repair: [YA_ASK("“What should I check first?” It helps with the one repair you choose to send. General help, not a guarantee; for safety items it says to call a licensed pro.")],
  senior: [["✉️", "Read a letter", "Who sent it, what it says and what they want.", "letter"], ["🛑", "Check a message", "A second look when the list of tricks isn't sure.", "scam"], YA_ASK("“What do I have on Friday?”")],
  grant: [YA_ASK("“What papers do I need for this grant?” It answers from the grants you saved, in the sponsor's own words. Never your chances.")],
  emergency: [YA_ASK("“What is still open on my checklist?” It answers from your own checklist, supplies and plans. Never emergency advice: in an emergency, call 911.")],
  universe: [YA_ASK("It answers from your to-dos, lists, bills and dates."), YA_DUMP],
};

// ------------------------------------------------------------ the numbers
const yaBig = () => !!(S.simple || document.body.classList.contains("fh-big"));
const yaPl = (n, w) => `${Number(n).toLocaleString()} ${w}${Number(n) === 1 ? "" : "s"}`;
function yaRing() {                                                            // -> { big, of, small, pct } | null
  const L = aiLeft(), m = readMeter(); if (!L) return null;
  if (L.kind === "own") return { big: "✓", small: "On with your passphrase", pct: 100 };
  if (L.kind === "cl" && L.n === null) return { big: L.cap || "✓", small: L.cap ? "credits every month" : "included every month", pct: 100 };
  if (L.kind === "cl") return { big: L.n, of: L.cap, small: L.cap ? `of ${L.cap.toLocaleString()} credits left this month` : "credits left this month", pct: L.cap ? L.n / L.cap * 100 : L.n ? 100 : 0 };
  if (L.kind === "plan" && L.n === null) return { big: L.cap || "✓", small: L.cap ? "answers every day" : "included every day", pct: 100 };
  if (L.kind === "plan") return { big: L.n, of: L.cap, small: L.cap ? `of ${L.cap} answers left today` : "answers left today", pct: L.cap ? L.n / L.cap * 100 : L.n ? 100 : 0 };
  if (L.n === null) return null;
  const tot = m.by === aiBuyer() && m.ct >= L.n ? m.ct : 0; return { big: L.n, of: tot, small: tot ? `of ${tot.toLocaleString()} credits left` : "credits left", pct: tot ? L.n / tot * 100 : L.n ? 100 : 0 };
}
// Every Hub on this phone keeps its own count in its own records. The other Hubs' are read only while "Hub family" is on, and only these counts.
function yaMonth() {
  const k = today().slice(0, 7), hubs = [], kinds = {}; let n = 0, cr = 0;
  const add = (id, name, icon, U) => { let h = 0; const M = U && U.m && typeof U.m === "object" ? U.m[k] : null;
    Object.entries(M && typeof M === "object" ? M : {}).forEach(([t, v]) => { const c = Array.isArray(v) ? Math.max(0, Math.floor(Number(v[0])) || 0) : 0; if (!c) return; h += c; cr += Math.max(0, Number(v[1]) || 0); const g = yaJob(t)[0]; kinds[g] = (kinds[g] || 0) + c; });
    if (h) { hubs.push([name, icon, h]); n += h; } };
  const me = HUBS.find(h => h.id === APP_ID) || { name: APP_NAME, icon: "✨" }; add(APP_ID, me.name, me.icon, S.aiu);
  if (S.family !== false && !aiKid()) HUBS.filter(h => h.id !== APP_ID).forEach(h => { let d = null; try { d = JSON.parse(localStorage.getItem(h.id + ".v1") || "null"); } catch (e) { d = null; } if (d && d.aiu) add(h.id, h.name, h.icon, d.aiu); });
  return { n, cr, hubs: hubs.sort((a, b) => b[2] - a[2]), kinds: Object.entries(kinds).sort((a, b) => b[1] - a[1]) };
}
const yaWhen = ms => { const d = new Date(ms); if (isNaN(d)) return ""; const day = ymd(d), t = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return `${day === today() ? "Today" : day === addDays(today(), -1) ? "Yesterday" : d.toLocaleDateString([], { month: "short", day: "numeric" })}, ${t}`; };

// ------------------------------------------------------------ the page
const yaEl = () => document.getElementById("yaPage");
const yaIsOpen = () => { const el = yaEl(); return !!el && !el.classList.contains("hidden"); };
const yaBars = rows => { const top = Math.max(...rows.map(r => r[2]), 1); return `<div class="ya-bars">${rows.map(r => `<div class="ya-bar"><span class="ya-bl"><i aria-hidden="true">${esc(r[1])}</i>${esc(r[0])}</span><span class="ya-bt"><i style="width:${Math.max(4, Math.round(r[2] / top * 100))}%"></i></span><b>${Number(r[2]).toLocaleString()}</b></div>`).join("")}</div>`; };
function yaHtml() {
  const R = yaRing(), on = aiOn(), L = aiLeft(), M = yaMonth(), log = (S.aiu && Array.isArray(S.aiu.log) ? S.aiu.log : []).filter(Array.isArray), show = YA.all ? log : log.slice(0, 8), packs = !STORE_MODE && creditsOn() && !aiPass() && !aiKid() && !(L && L.kind === "cl") ? PLAN.AI_PACKS.filter(p => p.url) : [];
  const deg = R ? Math.max(0, Math.min(100, Math.round(R.pct))) : 0, C = 2 * Math.PI * 52, cr = L && L.kind === "plan" && L.more > 0 ? L.more : 0;
  const head = on
    ? `<section class="ya-top">${R ? `<div class="ya-ring" role="img" aria-label="${esc(`${R.big} ${R.small}`)}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle class="v" cx="60" cy="60" r="52" stroke-dasharray="${(C * deg / 100).toFixed(1)} ${C.toFixed(1)}"/></svg><div><b>${esc(typeof R.big === "number" ? R.big.toLocaleString() : R.big)}</b></div></div><p class="ya-big">${esc(R.small)}</p>`
        : `<p class="ya-big">The AI helper is on</p>`}
      ${cr ? `<p class="ya-sub">Then your ${esc(yaPl(cr, "credit"))}. They never expire.</p>` : L && L.kind === "credits" ? `<p class="ya-sub">1 credit is 1 answer. They never expire and work in every Hub.</p>` : L && L.kind === "cl" ? `<p class="ya-sub">They refill on the 1st. A photo is 1 credit, research is 5 or 6.</p>` : L && L.kind === "plan" && L.n === 0 ? `<p class="ya-sub">More tomorrow. Everything else keeps working.</p>` : ""}
      ${YA.busy ? `<p class="ya-sub" role="status">${esc(YA.busy)}</p>` : YA.msg ? `<p class="ya-sub" role="status">${esc(YA.msg)}</p>` : ""}</section>`
    : `<section class="ya-top"><p class="ya-big">The AI helper is off on this phone</p><p class="ya-sub">${STORE_MODE ? "Turn it on in Settings. Everything else works without it." : `${esc(APP_NAME)} works without it. With it, the app can also read photos, plan and answer.`}</p><button type="button" class="ya-btn" data-yaset="1">Open AI helper settings</button></section>`;
  const list = YA_DO[MODE] || YA_DO.day;
  const can = `<section><h3>What AI can do for you here</h3>${list.filter(x => yaCan(x[3])).map((x, i) => `<div class="ya-do"><span class="ya-ic" aria-hidden="true">${x[0]}</span><span class="ya-tx"><b>${esc(x[1])}</b><small>${esc(x[2])}</small></span><button type="button" class="ya-try" data-yatry="${esc(x[3])}" aria-label="${esc("Try it: " + x[1])}">Try it</button></div>`).join("")}</section>`;
  const month = M.n ? `<section><h3>This month</h3><p class="ya-sub l">${esc(yaPl(M.n, "answer"))}${M.cr ? `, ${esc(yaPl(M.cr, "credit"))} used` : ""}</p>${yaBars(M.kinds.map(([k, n]) => [YA_KINDS[k][1], YA_KINDS[k][0], n]))}${M.hubs.length > 1 ? `<h4>By Hub</h4>${yaBars(M.hubs)}` : ""}</section>` : "";
  const last = log.length ? `<section><h3>Last used in ${esc(APP_NAME)}</h3>${show.map(x => `<div class="ya-log"><span>${esc(yaJob(x[1])[1])}</span><small>${esc(yaWhen(Number(x[0])))}</small><em>${Number(x[2]) > 0 ? esc(yaPl(Number(x[2]), "credit")) : "included"}</em></div>`).join("")}
      ${log.length > show.length ? `<button type="button" class="ya-link" data-yaall="1">Show all ${log.length}</button>` : ""}<p class="ya-fine">Only what it did and when. Your questions and its answers aren't kept in this list.</p></section>` : "";
  const buy = packs.length ? `<section><h3>Add credits</h3><p class="ya-sub l">1 credit is 1 answer, in any Hub. They never expire.</p><div class="ya-packs">${packs.map(p => `<a class="ya-btn" href="${esc(p.url)}" target="_blank" rel="noopener"><b>${p.n} answers</b><span>${esc(p.price)}</span></a>`).join("")}</div><button type="button" class="ya-link" data-yaset="1">Already bought some? Enter your email</button></section>` : "";
  return head + can + month + last + buy + `<p class="ya-fine">If the AI can't be reached, no credit is used. AI can be wrong, so check anything that matters.</p>` + yaOwnHtml();
}
const yaGoRow = id => typeof mbGoList === "function" ? mbGoList().find(c => c.id === "go:" + id) : null;      // the Marvel Bar already knows how to open every page
const yaCan = id => id === "ask" || id === "dump" ? (id === "ask" || typeof mbWhere !== "function" || mbWhere() === "dump") : !!yaGoRow(id);
function yaTry(id) { const g = yaGoRow(id); yaClose(false, () => { const sh = document.getElementById("sheet"); if (sh && !sh.classList.contains("hidden") && typeof closeSettings === "function") closeSettings();   // opened from Settings: the tool would come up behind it
  if (g) mbRun(g.run); else if (id === "ask") document.querySelector("[data-ask]") ? yaPress({ ask: "open" }) : showAsk(); else if (id === "dump") yaPress({ dump: "1" }); }); }
function yaPress(d) { const b = document.createElement("button"); b.type = "button"; b.hidden = true; Object.assign(b.dataset, d); document.body.appendChild(b); try { b.click(); } finally { b.remove(); } }
function yaSettings() { yaClose(false, () => { yaPress({ open: "sheet" }); setTimeout(() => { const el = document.getElementById("aiBox"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 80); }); }

// ------------------------------------------------------------ the owner's part (his passphrase only, never in the Play app)
const yaOwner = () => !STORE_MODE && !!aiPass();
const yaUsd = n => { const v = Number(n) || 0; return v < 0 ? "-" + yaUsd(-v) : v && v < 1 ? `${(v * 100).toFixed(v < .1 ? 1 : 0)}¢` : "$" + v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
const YA_STATE = { empty: "The Claude account is EMPTY. Customers get no AI answers until it is topped up.", limit: "The Claude account hit its spending limit. Customers get no AI answers until it is raised.", key: "The relay's key to Claude is not working. Customers get no AI answers.", model: "The model name on the relay is wrong. Customers get no AI answers." };
function yaOwnHtml() {
  if (!yaOwner()) return ""; const O = YA.own, b = O && O.budget, msg = YA.ownMsg ? `<p class="ya-sub l" role="status">${esc(YA.ownMsg)}</p>` : "";
  if (!O) return `<section class="ya-own"><h3>Owner: every Hub together</h3>${msg || `<p class="ya-sub l">Loading…</p>`}</section>`;
  const now = aiDay(), td = (O.days || []).find(d => d.d === now) || null, mo = (O.months || []).find(x => x.m === aiDay().slice(0, 7)) || null, jobs = {};
  (O.days || []).filter(d => mo && String(d.d).slice(0, 7) === mo.m).forEach(d => Object.entries(d.tasks || {}).forEach(([t, v]) => { const j = jobs[t] = jobs[t] || [0, 0]; j[0] += Number(v.n) || 0; j[1] += Number(v.usd) || 0; }));
  const J = Object.entries(jobs).sort((x, y) => y[1][1] - x[1][1]), c = O.credits || {}, bad = O.account && O.account.state && O.account.state !== "ok";
  const cell = (n, l) => `<div><b>${esc(n)}</b><small>${esc(l)}</small></div>`;
  return `<section class="ya-own"><h3>Owner: every Hub together</h3>${bad ? `<p class="ya-red" role="alert">${esc(YA_STATE[O.account.state] || "The Claude account has a problem.")}${O.account.since ? ` Since ${esc(O.account.since)}.` : ""}</p>` : ""}${msg}
    <div class="ya-nums">${cell(td ? td.n : 0, "answers today")}${cell(yaUsd(td && td.usd), "cost today")}${cell(mo ? mo.n : 0, "answers this month")}${cell(yaUsd(mo && mo.usd), "cost this month")}</div>
    ${td && td.fails ? `<p class="ya-sub l">${esc(yaPl(td.fails, "try"))} gave no answer.</p>`.replace("trys", "tries") : ""}
    ${J.length ? `<h4>This month by job</h4>${J.map(([t, v]) => `<div class="ya-log"><span>${esc(yaJob(t)[1])}</span><small>${esc(v[0].toLocaleString())}</small><em>${esc(yaUsd(v[1]))}</em></div>`).join("")}` : ""}
    <h4>Credits</h4>${c.error ? `<p class="ya-sub l">${esc(c.error)}</p>` : `<div class="ya-nums">${cell((c.sold || 0).toLocaleString(), "answers sold")}${cell((c.used || 0).toLocaleString(), "used")}${cell((c.owed || 0).toLocaleString(), "still owed")}${cell(yaUsd(c.taken), "taken in")}</div>${(c.packs || []).length ? `<p class="ya-sub l">${esc((c.packs || []).map(p => `${p.sold} of the ${p.questions} pack`).join(", "))}${c.free ? `, ${esc(String(c.free))} of them free with a code` : ""}.</p>` : ""}`}
    <h4>Claude account</h4><p class="ya-sub l">${b ? `About ${esc(yaUsd(b.left))} left of the ${esc(yaUsd(b.start))} you typed ${esc(b.set || "")}. You get an email under ${esc(yaUsd(b.warn))}.` : "Type what's in the account now. The relay counts down from it and emails you before it runs out."}</p>
    <form class="ya-form" data-yabudget="1"><label>In the account now ($)<input name="start" type="number" inputmode="decimal" min="0" max="100000" step="0.01" required value="${esc(YA.typed ? YA.typed[0] : "")}"></label><label>Email me under ($)<input name="warn" type="number" inputmode="decimal" min="0.5" max="1000" step="0.5" value="${esc(String(YA.typed ? YA.typed[1] : b && b.warn || 5))}"></label><button class="ya-btn">Save</button></form>
    <p class="ya-fine">The relay counts answers and their cost by job and day. It never keeps who asked or any words. ${O.model ? `Model: ${esc(O.model)}.` : ""}</p></section>`;
}
async function yaPost(body) { const r = await fetch(AI_URL, { method: "POST", body: JSON.stringify({ app: APP_ID, ...body }) }), j = await r.json(); if (j.error) throw new Error(j.error); return j; }
async function yaOwnLoad() {
  if (!yaOwner()) return; YA.ownMsg = "";
  try { YA.own = await yaPost({ task: "aistats", pass: aiPass() }); } catch (e) { YA.ownMsg = `Couldn't load the owner's numbers (${e.message || "try again"}).`; }
  yaDraw();
}
async function yaBudget(f) {
  const start = Number(f.start.value), warn = Number(f.warn.value) || 5; if (!(start >= 0) || f.start.value === "") return;
  YA.typed = [f.start.value, f.warn.value]; YA.ownMsg = "Saving…"; yaDraw();            // what was typed stays until it is saved
  try { const j = await yaPost({ task: "aibudget", pass: aiPass(), start, warn }); YA.typed = null; if (YA.own) YA.own.budget = j.budget; YA.ownMsg = start ? "Saved. The relay counts down from here." : "Saved. The countdown is off."; } catch (e) { YA.ownMsg = `That didn't save (${e.message || "try again"}).`; }
  yaDraw();
}

// ------------------------------------------------------------ what's left, asked when the page opens
async function yaFetch() {
  const by = aiBuyer(), m = readMeter(), L = aiLeft(); if (aiPass() || !by) return;                       // the owner's phone has nothing to count down
  const k = L && L.kind === "cl" && L.n === null ? "atc" : "at"; if (m.by === by && Date.now() - (m[k] || 0) < YA_ASK_EVERY && Date.now() >= (m[k] || 0)) return;   // Collection's own number comes only to Collection Hub
  YA.busy = "Checking what's left…"; YA.msg = ""; yaDraw();
  try { const j = await yaPost({ task: "aiuse", buyer: by, device: deviceId() }); aiUseSet(by, j);
    if (j.status === "needs code") YA.msg = "Confirm your email on this phone first, in Settings under AI helper."; }
  catch (e) { if (!(e instanceof TypeError)) { const x = readMeter(), y = x.by === by ? x : { by }; y[k] = Date.now(); writeMeter(y); }   // the relay did answer: not again for 10 minutes either
    YA.msg = /unknown task|nothing to send/i.test(e.message || "") ? "" : "Couldn't check what's left just now. This is the last number this phone saw."; }
  YA.busy = ""; yaDraw(); aiPaint();
}

// ------------------------------------------------------------ open, close, Back
function yaCss() {
  if (document.getElementById("yaCss")) return; const st = document.createElement("style"); st.id = "yaCss";
  st.textContent = `
#yaPage { position: fixed; inset: 0; z-index: 9310; display: flex; justify-content: center; background: rgba(8, 10, 24, .5); font-family: Inter, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; color: #1d1b2e; text-align: left; }
#yaPage.hidden { display: none; } body.ya-open { overflow: hidden; } body.ya-open .toast { z-index: 9350; }
.ya-sheet { width: 100%; max-width: 620px; height: 100%; display: flex; flex-direction: column; background: #f4f4f9; box-sizing: border-box; padding-top: env(safe-area-inset-top, 0px); }
.ya-head { display: flex; align-items: center; gap: 4px; padding: 6px 10px 6px 4px; background: #fff; border-bottom: 2px solid var(--yaa); } .ya-head h2 { margin: 0; font-size: 19px; font-weight: 800; color: #1d1b2e; }
.ya-head button { width: 44px; height: 44px; border: 0; background: transparent; color: #1d1b2e; font: inherit; font-size: 22px; cursor: pointer; border-radius: 12px; }
.ya-body { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 10px 12px calc(20px + var(--kb, 0px) + env(safe-area-inset-bottom, 0px)); }
#yaPage section { margin: 0 0 10px; padding: 12px 14px; border-radius: 16px; background: #fff; border: 1px solid #e6e4ee; } #yaPage h3 { margin: 0 0 6px; font-size: 16px; font-weight: 800; color: #1d1b2e; } #yaPage h4 { margin: 12px 0 4px; font-size: 14px; font-weight: 800; color: #3b3850; }
.ya-top { text-align: center; } .ya-ring { position: relative; width: 148px; height: 148px; margin: 2px auto 4px; } .ya-ring svg { width: 100%; height: 100%; transform: rotate(-90deg); } .ya-ring circle { fill: none; stroke: #e9e7f1; stroke-width: 11; } .ya-ring circle.v { stroke: var(--yaa); stroke-linecap: round; }
.ya-ring div { position: absolute; inset: 0; display: grid; place-items: center; } .ya-ring b { font-size: 40px; font-weight: 800; letter-spacing: -.02em; }
.ya-big { margin: 2px 0; font-size: 17px; font-weight: 700; } .ya-sub { margin: 4px 0 0; font-size: 14px; line-height: 1.4; color: #55526a; } .ya-sub.l { margin: 0 0 6px; } .ya-fine { margin: 8px 4px; font-size: 13px; line-height: 1.4; color: #6c6981; }
.ya-do { display: flex; align-items: center; gap: 10px; min-height: 54px; padding: 5px 0; border-top: 1px solid #efedf5; } .ya-do:first-of-type { border-top: 0; } .ya-ic { flex: none; width: 36px; height: 36px; display: grid; place-items: center; border-radius: 10px; background: color-mix(in srgb, var(--yaa) 15%, #fff); font-size: 19px; }
.ya-tx { flex: 1; min-width: 0; } .ya-tx b { display: block; font-size: 16px; font-weight: 700; line-height: 1.25; } .ya-tx small { display: block; font-size: 13px; line-height: 1.35; color: #55526a; }
.ya-try { flex: none; min-height: 42px; padding: 0 14px; border: 0; border-radius: 21px; background: #1d1b2e; color: #fff; font: inherit; font-size: 14px; font-weight: 800; cursor: pointer; }
.ya-bar { display: flex; align-items: center; gap: 8px; min-height: 28px; font-size: 14px; } .ya-bl { flex: 0 0 46%; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .ya-bl i { font-style: normal; margin-right: 6px; } .ya-bt { flex: 1; height: 10px; border-radius: 5px; background: #efedf5; overflow: hidden; } .ya-bt i { display: block; height: 100%; border-radius: 5px; background: var(--yaa); } .ya-bar b { flex: none; min-width: 26px; text-align: right; font-size: 14px; }
.ya-log { display: flex; align-items: baseline; gap: 8px; padding: 7px 0; border-top: 1px solid #efedf5; font-size: 15px; } .ya-log span { flex: 1; min-width: 0; } .ya-log small { color: #6c6981; font-size: 13px; } .ya-log em { flex: none; min-width: 62px; text-align: right; font-style: normal; font-size: 13px; font-weight: 700; color: #3b3850; }
.ya-link { min-height: 44px; padding: 0 4px; border: 0; background: transparent; color: #3b3850; font: inherit; font-size: 15px; font-weight: 700; text-decoration: underline; cursor: pointer; }
.ya-btn { display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 46px; padding: 0 18px; margin-top: 8px; border: 0; border-radius: 14px; background: #1d1b2e; color: #fff !important; font: inherit; font-size: 16px; font-weight: 800; text-decoration: none; cursor: pointer; } .ya-packs { display: flex; gap: 8px; } .ya-packs .ya-btn { flex: 1; margin: 0; padding: 0 8px; } .ya-btn span { font-weight: 600; opacity: .85; }
.ya-nums { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; } .ya-nums div { padding: 8px 4px; border-radius: 12px; background: #f4f4f9; text-align: center; } .ya-nums b { display: block; font-size: 17px; } .ya-nums small { display: block; font-size: 12px; line-height: 1.25; color: #55526a; }
.ya-red { margin: 0 0 8px; padding: 10px 12px; border-radius: 12px; background: #b91c1c; color: #fff; font-size: 15px; font-weight: 700; line-height: 1.35; }
.ya-form { display: flex; flex-wrap: wrap; gap: 8px; align-items: flex-end; } .ya-form label { flex: 1 1 130px; font-size: 13px; font-weight: 700; color: #3b3850; } .ya-form input { display: block; width: 100%; box-sizing: border-box; height: 44px; margin-top: 3px; padding: 0 10px; border: 1.5px solid #d9d7e4; border-radius: 12px; background: #fff; color: #1d1b2e; font: inherit; font-size: 16px; }
#yaPage.big .ya-tx b, #yaPage.big .ya-log { font-size: 19px; } #yaPage.big .ya-tx small, #yaPage.big .ya-sub, #yaPage.big .ya-fine, #yaPage.big .ya-bar { font-size: 17px; } #yaPage.big .ya-big { font-size: 21px; } #yaPage.big .ya-try { min-height: 50px; font-size: 18px; }
#yaPage button:focus-visible, #yaPage a:focus-visible { outline: 3px solid var(--yaa); outline-offset: 2px; }
@media (min-width: 700px) { .ya-sheet { height: auto; max-height: 92vh; align-self: center; border-radius: 20px; overflow: hidden; box-shadow: 0 24px 60px rgba(0, 0, 0, .4); } }
@media print { #yaPage { display: none !important; } }
@supports not (background: color-mix(in srgb, red 50%, blue)) { .ya-ic { background: #efeef5; } }`;
  document.head.appendChild(st);
}
function yaDraw() { const b = yaIsOpen() && yaEl().querySelector(".ya-body"); if (!b) return; const f = document.activeElement, typing = f && b.contains(f) && f.tagName === "INPUT" && f.value ? [f.name, f.value] : null;
  b.innerHTML = yaHtml(); if (typing) { const i = b.querySelector(`[name="${typing[0]}"]`); if (i) { i.value = typing[1]; i.focus(); } } }
function yaOpen() {
  if (yaIsOpen()) return; yaCss(); if (typeof hubPanStop === "function") hubPanStop();
  let el = yaEl(); if (!el) { el = document.createElement("div"); el.id = "yaPage"; el.className = "hidden"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Your AI"); document.body.appendChild(el); yaWire(el); }
  el.style.setProperty("--yaa", mbColor()); el.classList.toggle("big", yaBig()); YA.all = false; YA.msg = YA.busy = YA.ownMsg = ""; YA.own = YA.typed = null; mbLoad();   // the Marvel Bar's file knows how to open every page, also with the bar itself switched off
  el.innerHTML = `<div class="ya-sheet"><div class="ya-head"><button type="button" data-yax="1" aria-label="Close">←</button><h2>✨ Your AI</h2></div><div class="ya-body"></div></div>`;
  el.classList.remove("hidden"); document.body.classList.add("ya-open"); try { history.pushState({ ya: 1 }, ""); YA.hist = 1; } catch (e) { YA.hist = 0; }
  yaDraw(); el.querySelector("[data-yax]").focus({ preventScroll: true }); yaFetch(); yaOwnLoad();
}
function yaClose(fromPop, then) {
  const el = yaEl(); if (!el || el.classList.contains("hidden")) { if (then) then(); return; }
  if (document.activeElement && el.contains(document.activeElement)) document.activeElement.blur();
  el.classList.add("hidden"); el.innerHTML = ""; document.body.classList.remove("ya-open"); YA.own = null; YA.then = then || null;
  if (!fromPop && YA.hist) { YA.hist = 0; YA.skip = 1; YA.then_t = setTimeout(() => { YA.skip = 0; yaThen(); }, 1500); try { history.back(); } catch (e) { YA.skip = 0; yaThen(); } }
  else { YA.hist = 0; yaThen(); }
}
function yaThen() { clearTimeout(YA.then_t); const f = YA.then; YA.then = null; if (!f) return; try { f(); } catch (e) { toast("That isn't here any more"); } if (typeof mbSyncBack === "function") mbSyncBack(); }   // and each Hub's own Back step, as after the Marvel Bar
function yaPop() {                                                              // app.js's first Back listener: true = it was ours
  if (YA.skip) { YA.skip = 0; setTimeout(yaThen, 0); return true; }
  if (yaIsOpen()) { YA.hist = 0; if (typeof MB !== "undefined") MB.page = ""; yaClose(true); return true; }
  return false;
}
function yaWire(el) {
  el.addEventListener("click", e => {
    e.stopPropagation(); const b = e.target.closest("button, a"); if (!b) { if (e.target === el) yaClose(); return; }
    const d = b.dataset; if (d.yax) return yaClose(); if (d.yatry) return yaTry(d.yatry); if (d.yaset) return yaSettings(); if (d.yaall) { YA.all = true; yaDraw(); }
  });
  ["input", "change"].forEach(n => el.addEventListener(n, e => e.stopPropagation()));
  el.addEventListener("submit", e => { e.preventDefault(); e.stopPropagation(); if (e.target.dataset.yabudget) yaBudget(e.target); });
  el.addEventListener("keydown", e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); yaClose(); } });
}

window.__yourAi = true;                                                        // all of it is here (ui.js yaGo asks)
