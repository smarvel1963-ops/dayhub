/* SAVE AS: grant.js · LOCATION: C:/MarvelApps/dayhub/grant.js
 * GRANT HUB (app #15) - its data, the free Grants.gov search, the rule check and what every button does. grantpages.js draws every page and
 * popup, granttiles.css is the look. Loaded only by granthub/index.html (DH_MODE = "grant"). Scott 12/21 ~9:35 PM "Yes, build it", on the look he
 * picked 12/21 ("Design 3, light green and tan"; plan, pages and the clickable design: C:/MarvelApps/docs/new_apps/grant_hub/).
 * THE RULES OF THIS APP
 *  - Real grants only: the federal list at Grants.gov, read with its free public search (api.grants.gov search2 + fetchOpportunity, no key or
 *    account; terms read 12/21/2026: their notice is shown and a sponsor's words are never changed). Nothing made up outside the tests.
 *  - No odds, percents or match scores, ever. Each rule of a grant is Confirmed, Needs your answer or Not met, and it says why.
 *  - Grant Hub never applies or sends anything to a sponsor, never asks for a bank number or a Social Security number, and shows no prices.
 *  - Everything stays on this phone (S.gh, and the files in IndexedDB "granthub.files") unless the person turns on backup.
 * Every top-level name starts with gh / GH. */
"use strict";

// ------------------------------------------------------------ 1. the record, S.gh
const ghA = v => Array.isArray(v) ? v.filter(x => x && typeof x === "object") : [];
const ghO = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
const ghT = (v, n = 200) => String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const ghIsD = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ""));
const ghNum = v => { const n = Number(String(v == null ? "" : v).replace(/[$,\s]/g, "")); return isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0; };
const GH_TYPES = { biz: ["23", "A small business", "small businesses"] };           // [Grants.gov applicant code, the words, the plural]; nonprofits, students, people: later
let GH_OK = null;
function gh() {
  if (GH_OK && S.gh === GH_OK) return GH_OK;
  const g = ghO(S.gh);
  g.set = { hi: false, dark: false, code: "", ...ghO(g.set) }; g.alerts = { new: true, change: true, before: true, task: true, ...ghO(g.alerts) };
  ["prof", "apps", "files", "notes", "act", "searches"].forEach(k => { g[k] = ghA(g[k]); });
  g.ans = ghO(g.ans); g.cache = ghO(g.cache); g.last = ghO(g.last); g.daily = ghT(g.daily, 10);
  g.prof.forEach(p => { p.id = ghT(p.id, 40) || uid(); p.type = GH_TYPES[p.type] ? p.type : "biz"; ["n", "where", "kind", "start", "people", "for"].forEach(k => { p[k] = ghT(p[k], 120); }); });
  g.apps.forEach(a => { a.tasks = ghA(a.tasks); a.budget = ghA(a.budget); a.reports = ghA(a.reports); a.files = Array.isArray(a.files) ? a.files.filter(x => typeof x === "string") : []; a.draft = { text: "", ver: 0, at: "", ...ghO(a.draft) }; a.mark = ghO(a.mark); });
  if (!g.prof.some(p => p.id === g.cur)) g.cur = g.prof.length ? g.prof[0].id : "";
  S.gh = g; GH_OK = g; return g;
}
const ghProf = () => gh().prof.find(p => p.id === gh().cur) || null;
const ghMine = () => gh().apps.filter(a => a.prof === gh().cur);
const ghMyFiles = all => gh().files.filter(f => f.prof === gh().cur && (all || !f.del));
const ghMyNotes = () => gh().notes.filter(n => n.prof === gh().cur);
const ghApp = id => gh().apps.find(a => a.id === id && a.prof === gh().cur) || null;
const ghLog = (t, go = "") => { const g = gh(); g.act = g.act.concat({ at: Date.now(), t: ghT(t, 180), go: ghT(go, 80), prof: g.cur }).slice(-80); };
const ghSay = m => { if (typeof toast === "function") toast(m); };

// ------------------------------------------------------------ 2. dates and money
const GH_MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function ghDate(v) {                                                            // Grants.gov writes dates three ways: 01/04/2027, 2027-01-04, Jan 04, 2027 12:00:00 AM EST
  const s = String(v || "").trim(); let m;
  if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) return `${m[1]}-${m[2]}-${m[3]}`;
  if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/))) return `${m[3]}-${pad(+m[1])}-${pad(+m[2])}`;
  if ((m = s.match(/^([A-Za-z]{3})[a-z]*\.? (\d{1,2}),? (\d{4})/))) { const i = GH_MON.findIndex(x => x.toLowerCase() === m[1].toLowerCase()); if (i >= 0) return `${m[3]}-${pad(i + 1)}-${pad(+m[2])}`; }
  return "";
}
const ghDay = d => ghIsD(d) ? `${GH_MON[+d.slice(5, 7) - 1]} ${+d.slice(8)}, ${d.slice(0, 4)}` : "";
const ghDue = d => !ghIsD(d) ? "No closing date given" : d < today() ? `Closed ${ghDay(d)}` : `Due ${ghDay(d)}`;
const ghWhen = at => { const d = new Date(at), t = ymd(d); return `${t === today() ? "Today" : t === addDays(today(), -1) ? "Yesterday" : ghDay(t)}, ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`; };
const ghMoney = n => "$" + Math.round(Number(n) || 0).toLocaleString("en-US");

// ------------------------------------------------------------ 3. Grants.gov (free, no key). A plain-text body is a "simple" request: no preflight, which Grants.gov refuses.
const GH_API = "https://api.grants.gov/v1/api/";
const GH_TERMS = "This product uses the Grants.gov API but is not endorsed or certified by the U.S. Department of Health and Human Services.";   // their terms: shown where the grants are
const GH_WHO = { "00": "State governments", "01": "County governments", "02": "City or township governments", "04": "Special district governments", "05": "Independent school districts", "06": "Public and state colleges", "07": "Native American tribal governments",
  "08": "Public housing authorities", "11": "Native American tribal groups", "12": "Nonprofits with 501(c)(3) status", "13": "Nonprofits without 501(c)(3) status", "20": "Private colleges", "21": "Individuals", "22": "Businesses that are not small businesses",
  "23": "Small businesses", "25": "Others (see the eligibility words)", "99": "Anyone" };
const GH_CATS = [["BC", "Business"], ["ELT", "Jobs and training"], ["EN", "Energy"], ["ST", "Science and technology"], ["AG", "Farming"], ["CD", "Community"], ["ENV", "Environment"], ["HL", "Health"]];
const GH_ID = /^\d{1,12}$/, GH_ROWS = 50, GH_FRESH = 6 * 3600e3;
const GH = { page: "", arg: "", back: [], pop: null, f: {}, form: "", hist: 0, skip: 0, html: "", busy: "", err: "", tab: "all", mon: 0, open: false, mem: {}, loading: {}, hits: {}, fid: 0, real: null, view: "" };
async function ghPost(job, body, ms = 20000) {
  const c = typeof AbortController === "function" ? new AbortController() : null, t = c && setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(GH_API + job, { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify(body), signal: c ? c.signal : undefined });
    if (!r.ok) throw new Error("Grants.gov " + r.status);
    const j = await r.json(); if (j && j.errorcode && Number(j.errorcode) !== 0) throw new Error(ghT(j.msg, 80) || "Grants.gov");
    return ghO(j && j.data);
  } finally { if (t) clearTimeout(t); }
}
const ghHit = h => ({ id: ghT(h.id, 20), num: ghT(h.number, 60), t: ghT(h.title, 200), ag: ghT(h.agency || h.agencyName, 120), close: ghDate(h.closeDate) });
// Three lists from one search: open to this kind of applicant (or anyone), "Others" (read and answer), and, when both of those are whole, the rest (not open to it)
async function ghSearch(q, cat, rows = GH_ROWS, prof = ghProf()) {
  const code = GH_TYPES[(prof && prof.type) || "biz"][0], base = { rows, oppStatuses: "posted" };
  if (q) base.keyword = ghT(q, 100); else base.sortBy = "closeDate|asc"; if (cat) base.fundingCategories = cat;
  const [A, B] = await Promise.all([ghPost("search2", { ...base, eligibilities: `${code}|99` }), ghPost("search2", { ...base, eligibilities: "25" })]);
  const L = d => ghA(d.oppHits).map(ghHit).filter(x => GH_ID.test(x.id) && x.t), a = L(A), b = L(B), seen = new Set(a.map(x => x.id)), out = a.map(x => ({ ...x, who: "ok" }));
  b.forEach(x => { if (!seen.has(x.id)) { seen.add(x.id); out.push({ ...x, who: "q" }); } });
  const whole = (Number(A.hitCount) || 0) <= a.length && (Number(B.hitCount) || 0) <= b.length;
  if ((q || cat) && whole) { const C = await ghPost("search2", { ...base, rows: 25 }); L(C).forEach(x => { if (!seen.has(x.id)) { seen.add(x.id); out.push({ ...x, who: "no" }); } }); }
  return { q: ghT(q, 100), cat: ghT(cat, 10), at: Date.now(), day: today(), prof: prof ? prof.id : "", rows, list: out.slice(0, 200), more: !whole };
}
async function ghFind(q, cat, rows) {
  q = ghT(q, 100); cat = ghT(cat, 10); if (!ghProf()) return ghGo("welcome");
  if (typeof navigator !== "undefined" && navigator.onLine === false) return ghPop("offline");
  const n = ++GH.fid; GH.busy = "find"; GH.err = ""; GH.f.q = q; if (GH.page !== "find") ghGo("find"); else ghRender(true);
  try { const r = await ghSearch(q, cat, rows || GH_ROWS); if (n !== GH.fid) return; gh().last = r; GH.tab = "all"; saveLocal(); }
  catch (e) { if (n === GH.fid) GH.err = typeof navigator !== "undefined" && navigator.onLine === false ? "off" : "down"; }
  finally { if (n === GH.fid) { GH.busy = ""; ghRender(true); } }
}
const ghText = (html, n) => { let t = String(html || "").replace(/<\/(p|div|li|h\d)>|<br\s*\/?>/gi, " "); try { t = new DOMParser().parseFromString(t, "text/html").body.textContent || ""; } catch (e) { t = t.replace(/<[^>]*>/g, " "); } return ghT(t, n); };
function ghDetail(d) {
  const s = ghO(d.synopsis), ag = ghO(d.agencyDetails), pk = ghA(d.opportunityPkgs)[0] || {}, link = String(s.fundingDescLinkUrl || "").trim(), mail = String(s.agencyContactEmail || "").trim();
  return { id: ghT(d.id || s.opportunityId, 20), num: ghT(d.opportunityNumber, 60), t: ghT(d.opportunityTitle, 200), ag: ghT(ag.agencyName || s.agencyName, 120), top: ghT(ghO(d.topAgencyDetails).agencyName, 120),
    close: ghDate(pk.closingDate) || ghDate(s.responseDateStr) || ghDate(s.responseDate), posted: ghDate(s.postingDateStr || s.postingDate),
    types: ghA(s.applicantTypes).map(x => ghT(x.id, 3)).filter(x => GH_WHO[x]), elig: ghText(s.applicantEligibilityDesc, 1500),
    floor: ghNum(s.awardFloor), ceil: ghNum(s.awardCeiling), total: ghNum(s.estimatedFunding), awards: Math.round(ghNum(s.numberOfAwards)), share: s.costSharing === true || s.costSharing === "true",
    link: /^https?:\/\/[^\s"'<>]+$/i.test(link) ? link.slice(0, 500) : "", desc: ghText(s.synopsisDesc, 3000), who: ghT(s.agencyContactName, 120), mail: /^[^@\s"'<>]+@[^@\s"'<>]+$/.test(mail) ? mail.slice(0, 120) : "", tel: ghT(s.agencyContactPhone, 40),
    cfda: ghA(d.cfdas).map(c => ghT(`${ghT(c.cfdaNumber, 12)} ${ghT(c.programTitle, 100)}`, 120)).slice(0, 3), day: today(), at: Date.now() };
}
const ghG = id => GH.mem[id] || gh().cache[id] || null;
const ghHitOf = id => ghA(gh().last.list).find(x => x.id === id) || GH.hits[id] || null;
const ghWeb = id => `https://www.grants.gov/search-results-detail/${encodeURIComponent(id)}`;
function ghLoad(id, force) {
  id = String(id || ""); if (!GH_ID.test(id)) return Promise.resolve(null); const have = ghG(id);
  if (have && !force && Date.now() - (have.at || 0) < GH_FRESH) return Promise.resolve(have);
  if (GH.loading[id]) return GH.loading[id];
  return (GH.loading[id] = (async () => {
    try { const g = ghDetail(await ghPost("fetchOpportunity", { opportunityId: Number(id) })); if (!g.t) throw new Error("empty"); g.id = id; GH.mem[id] = g; ghKeep(id, g); return g; }
    catch (e) { GH.mem[id] = have || GH.mem[id] || null; if (!have) GH.lost = id; return have; }
    finally { delete GH.loading[id]; if (GH.arg === id || GH.page === "find" || GH.page === "track") ghRender(); }
  })());
}
// A saved grant is kept on the phone, so it opens with no internet. A moved deadline goes on What happened.
function ghKeep(id, g) {
  const D = gh(); if (!D.apps.some(a => a.gid === id)) return; const old = D.cache[id];
  if (old && ghIsD(old.close) && ghIsD(g.close) && old.close !== g.close) { if (D.alerts.change) ghLog(`Deadline changed: ${g.t}. ${ghDay(old.close)} is now ${ghDay(g.close)}.`, `grant:${id}`); D.apps.filter(a => a.gid === id).forEach(a => { a.close = g.close; }); }
  D.cache[id] = g; saveLocal();
}

// ------------------------------------------------------------ 4. the rule check: Confirmed, Needs your answer, Not met. Never a score.
const ghAnsKey = id => `${gh().cur}:${id}`;
const ghAns = id => ghO(gh().ans[ghAnsKey(id)]);
function ghRules(id) {
  const g = ghG(id), hit = ghHitOf(id), app = gh().apps.find(a => a.gid === id), A = ghAns(id), p = ghProf(), T = GH_TYPES[(p && p.type) || "biz"], R = [];
  if (!g && !hit && !app) return R;
  const ask = (k, t, why, src) => { const a = A[k] || ""; R.push({ k, t, src, ask: true, a, st: a === "yes" ? "ok" : a === "no" ? "no" : "q", why: a === "yes" ? "You said yes." : a === "no" ? "You said no." : a === "unsure" ? "You weren’t sure. It is on your task list." : why }); };
  const types = g ? g.types : null, who = types && types.length ? (types.includes(T[0]) || types.includes("99") ? "ok" : types.includes("25") ? "q" : "no") : hit ? hit.who : "q";
  if (who === "ok") R.push({ k: "who", t: `Open to ${T[2]}`, st: "ok", why: types && types.length && !types.includes(T[0]) ? "Grants.gov says anyone may apply." : `Grants.gov lists ${T[2]}.`, src: "who" });
  else if (who === "no") R.push({ k: "who", t: `Open to ${T[2]}`, st: "no", why: `Grants.gov lists who may apply, and ${T[2]} are not on it.`, src: "who" });
  else ask("who", `Are ${T[2]} allowed?`, types && types.length ? "Grants.gov says “Others”. Read who may apply, then answer." : "Read who may apply on the notice, then answer.", "who");
  const close = (g && g.close) || (hit && hit.close) || (app && app.close) || "";
  if (ghIsD(close)) R.push({ k: "open", t: "Still open", st: close >= today() ? "ok" : "no", why: close >= today() ? `Applications close ${ghDay(close)}. Check the time on the notice.` : `It closed ${ghDay(close)}.`, src: "date" });
  else ask("open", "Is it still open?", "Grants.gov gives no closing date. The notice says when.", "date");
  if (g && g.share) ask("share", "Can you pay part of the cost?", "The sponsor asks you to pay part of the cost. The notice says how much.", "share");
  ask("other", "Do you meet the sponsor’s other rules?", "Read the notice: what it pays for, and any other must-haves.", "notice");
  return R;
}
const ghTally = R => { const n = s => R.filter(r => r.st === s).length; return { ok: n("ok"), q: n("q"), no: n("no"), all: R.length }; };
const ghTallyWords = c => !c.all ? "" : c.no ? `${c.no} not met` : `${c.ok} of ${c.all} confirmed${c.q ? `, ${c.q} to answer` : ""}`;
// The list on Find: what Grants.gov shows, and the person's own answers (the notice's own rules wait for the grant's page)
function ghGroup(id) { const R = ghRules(id).filter(r => !(r.k === "other" && !r.a)); return R.some(r => r.st === "no") ? "no" : R.some(r => r.st === "q") ? "q" : "ok"; }
function ghAnswer(id, k, v) {
  if (!GH_ID.test(id) || !/^(who|open|share|other)$/.test(k) || !/^(yes|no|unsure)$/.test(v)) return;
  const D = gh(), key = ghAnsKey(id), rule = ghRules(id).find(r => r.k === k), t = rule ? rule.t : ""; D.ans[key] = { ...ghO(D.ans[key]), [k]: v };
  let a = D.apps.find(x => x.gid === id && x.prof === D.cur);
  if (v === "unsure") { a = a || ghSaveGrant(id, true); if (a && !a.tasks.some(x => x.rule === k && !x.done)) a.tasks.push({ id: uid(), t: `Find out: ${t.replace(/\?$/, "")}`, rule: k, due: ghTaskDue(a), done: false }); }
  else if (a) a.tasks.forEach(x => { if (x.rule === k) x.done = true; });
  ghLog(`You answered “${v === "yes" ? "Yes" : v === "no" ? "No" : "Unsure"}”: ${t}`, `check:${id}`); save();
}
const ghTaskDue = a => { let d = addDays(today(), 7); if (ghIsD(a.close) && addDays(a.close, -3) < d) d = addDays(a.close, -3) < today() ? today() : addDays(a.close, -3); return d; };

// ------------------------------------------------------------ 5. applications: saved, the steps, tasks, budget, the writer, sent, the decision
const GH_STAGES = ["Saved", "Questions", "Budget", "Files", "Review", "Submitted", "Decision", "Reporting"];
function ghSaveGrant(id, quiet) {
  const D = gh(), g = ghG(id), h = ghHitOf(id), x = g || h; if (!ghProf() || !x) return null;
  let a = D.apps.find(y => y.gid === id && y.prof === D.cur); if (a) return a;
  a = { id: uid(), gid: id, prof: D.cur, t: x.t, ag: x.ag || "", num: x.num || "", close: x.close || "", on: today(), tasks: [], budget: [], files: [], reports: [], draft: { text: "", ver: 0, at: "" }, mark: {}, sent: "", conf: "", dec: null };
  D.apps.push(a); if (g) D.cache[id] = g; ghLog(`Saved to your Tracker: ${a.t}`, `app:${a.id}`); if (!quiet) save(); return a;
}
const ghAsked = a => a.budget.reduce((n, l) => n + (Number(l.amt) || 0), 0);
function ghTasks(a) {
  const R = ghRules(a.gid), T = [];
  T.push({ k: "elig", t: "Answer the eligibility questions", done: R.length > 0 && R.every(r => !r.ask || (r.a && r.a !== "unsure")), go: `check:${a.gid}` });
  T.push({ k: "sam", t: "Get your free UEI number at SAM.gov", sub: "A business needs one to apply on Grants.gov. It costs nothing.", done: !!a.mark.sam, tick: true, web: "https://sam.gov/content/entity-registration" });
  T.push({ k: "reg", t: "Make your free Grants.gov account", done: !!a.mark.reg, tick: true, web: "https://www.grants.gov/applicants/organization-registration" });
  T.push({ k: "budget", t: "Write the budget", done: a.budget.length > 0, go: `budget:${a.id}` });
  T.push({ k: "writer", t: "Write the project summary", done: !!a.draft.text.trim() && !GH_MISS.test(a.draft.text), go: `writer:${a.id}` });
  T.push({ k: "files", t: "Attach your papers", done: a.files.some(f => ghMyFiles().some(x => x.id === f)), go: `attach:${a.id}` });
  a.tasks.forEach(x => T.push({ k: "own:" + x.id, t: x.t, done: !!x.done, tick: true, due: x.due }));
  return T;
}
function ghStage(a) {
  const R = ghRules(a.gid), done = [true, R.length > 0 && R.every(r => !r.ask || r.a), a.budget.length > 0, a.files.length > 0, !!a.draft.text.trim(), !!a.sent, !!a.dec, a.reports.length > 0];
  if (a.dec && a.dec.k === "no") return 6; const i = done.findIndex(x => !x); return i < 0 ? 7 : i;
}
const ghBadge = a => a.dec ? (a.dec.k === "won" ? [`Awarded ${ghMoney(a.dec.amt)}`, ""] : ["Not chosen", "dim"]) : a.sent ? ["Pending", "warn"] : ghIsD(a.close) && a.close < today() ? ["Closed", "no"] : ["Draft", ""];
const GH_MISS = /\[you add this\]/i, GH_M = "[you add this]";
// The first draft is made from facts the person typed, never made up: anything not known is marked for them
function ghDraftFrom(a) {
  const p = ghProf() || {}, tot = ghAsked(a), ppl = Number(p.people);
  return `${p.n || "Our business"} is a small business in ${p.where || GH_M}${p.kind ? `: ${p.kind}` : ""}${ppl ? `, with ${ppl} ${ppl === 1 ? "person" : "people"} working there` : ""}. ${p.start ? `It started in ${p.start}. ` : ""}`
    + `We are asking for this grant for ${p.for ? p.for.replace(/^(for|to)\s+/i, "").replace(/\.$/, "") : GH_M}. The total cost is ${tot ? ghMoney(tot) : GH_M}. What it will change: ${GH_M}.`;
}
const ghMissing = t => (String(t || "").match(/\[you add this\]/gi) || []).length;

// ------------------------------------------------------------ 6. files: kept on this phone (IndexedDB), never sent anywhere
let GH_DB = null; const GH_URL = {};
const ghDb = () => GH_DB || (GH_DB = new Promise((ok, no) => { const r = indexedDB.open("granthub.files", 1); r.onupgradeneeded = () => r.result.createObjectStore("files"); r.onsuccess = () => { const db = r.result; db.onversionchange = () => { db.close(); GH_DB = null; }; ok(db); }; r.onerror = () => { GH_DB = null; no(r.error); }; }));
const ghIdb = async (mode, fn) => { const db = await ghDb(); return new Promise((ok, no) => { const t = db.transaction("files", mode), r = fn(t.objectStore("files")); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error); }); };
async function ghBlob(id) { const d = await ghIdb("readonly", s => s.get(id)); return d && d.blob ? d : null; }
function ghPick(cam) {
  const i = document.createElement("input"); i.type = "file"; i.accept = cam ? "image/*" : "image/*,application/pdf,.pdf,.doc,.docx,.xls,.xlsx,.txt"; if (cam) i.setAttribute("capture", "environment"); i.hidden = true; document.body.appendChild(i);
  i.onchange = async () => {
    const f = i.files && i.files[0]; i.remove(); if (!f) return; if (f.size > 15e6) return ghSay("That file is too big. Pick one under 15 MB.");
    const id = uid() + uid(); try { await ghIdb("readwrite", s => s.put({ blob: f, type: f.type || "", name: ghT(f.name, 120) }, id)); } catch (e) { return ghSay("This phone has no room for it. Delete something, then try again."); }
    const D = gh(), rec = { id, prof: D.cur, t: ghT(GH.f.fname, 80) || ghT(String(f.name || "").replace(/\.[a-z0-9]+$/i, ""), 80) || "A paper", type: ghT(f.type, 60), size: f.size, on: today(), exp: ghIsD(GH.f.fexp) ? GH.f.fexp : "", del: 0 };
    D.files.push(rec); const a = ghApp(GH.f.fapp); if (a && !a.files.includes(id)) a.files.push(id);
    ghLog(`You added: ${rec.t}`, `file:${id}`); save(); GH.f = {}; ghSay(a ? `Added, and attached to ${a.t}.` : "Added. It stays on this phone."); ghGo("file", id, true);
  };
  i.click();
}
async function ghOpen(id) {
  try { const d = await ghBlob(id); if (!d) return ghSay("That file is on the phone that added it."); const u = GH_URL[id] || (GH_URL[id] = URL.createObjectURL(d.blob));
    if (/^image\//.test(d.type)) { GH.view = id; ghRender(true); } else window.open(u, "_blank", "noopener"); } catch (e) { ghSay("That file can’t be opened here."); }
}
async function ghCopy(id) {
  try { const d = await ghBlob(id); if (!d) return ghSay("That file is on the phone that added it."); const a = document.createElement("a"); a.href = URL.createObjectURL(d.blob); a.download = d.name || "grant-file"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); ghSay("A copy is saved on this phone."); }
  catch (e) { ghSay("That file can’t be copied here."); }
}
function ghPaint(box) { box.querySelectorAll("img[data-ghimg]").forEach(async im => { const id = im.dataset.ghimg; try { if (!GH_URL[id]) { const d = await ghBlob(id); if (!d) throw 0; GH_URL[id] = URL.createObjectURL(d.blob); } im.src = GH_URL[id]; } catch (e) { im.hidden = true; } }); }
// Thrown-away files wait 30 days (Bring back), then they are gone, with their picture
async function ghTidy() {
  const D = gh(), old = D.files.filter(f => f.del && Date.now() - f.del > 30 * 864e5); if (!old.length) return;
  try { await ghIdb("readwrite", s => { old.forEach(f => s.delete(f.id)); }); } catch (e) { return; }
  const gone = new Set(old.map(f => f.id)); D.files = D.files.filter(f => !gone.has(f.id)); D.apps.forEach(a => { a.files = a.files.filter(x => !gone.has(x)); }); saveLocal();
}

// ------------------------------------------------------------ 7. reminders (app.js reminderList), the calendar and the phone's own calendar
function ghDates() {
  const out = [];
  ghMine().forEach(a => {
    if (!a.sent && !a.dec && ghIsD(a.close)) out.push({ id: `d${a.id}`, d: a.close, t: a.t, k: "d", sub: "Deadline", go: `app:${a.id}` });
    a.tasks.filter(x => !x.done && ghIsD(x.due)).forEach(x => out.push({ id: `t${x.id}`, d: x.due, t: x.t, k: "r", sub: "Task", go: `app:${a.id}` }));
    a.reports.filter(r => !r.done && ghIsD(r.due)).forEach(r => out.push({ id: `r${r.id}`, d: r.due, t: `${a.t}: ${r.t}`, k: "r", sub: "Report due", go: "decision" }));
  });
  return out.sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : 0);
}
function ghReminders() {
  const D = gh(), out = []; if (!D.set.hi) return out;
  const add = (key, day, t, title, body) => { if (!ghIsD(day)) return; const at = atMs(day, t); out.push({ key, start: at, at, title, body }); };
  D.apps.forEach(a => {
    if (D.alerts.before && !a.sent && !a.dec && ghIsD(a.close)) [14, 3].forEach(n => add(`gh:${a.id}:${n}`, addDays(a.close, -n), "09:00", `🗓 ${a.t}`, `Due in ${n} days, ${ghDay(a.close)}. Check the time on the notice.`));
    if (D.alerts.task) { a.tasks.filter(x => !x.done && ghIsD(x.due)).forEach(x => add(`ght:${x.id}`, x.due, "08:00", `✅ ${x.t}`, a.t));
      a.reports.filter(r => !r.done && ghIsD(r.due)).forEach(r => { add(`ghr:${r.id}:14`, addDays(r.due, -14), "09:00", "📄 A report is due in 2 weeks", `${a.t}: ${r.t}`); add(`ghr:${r.id}`, r.due, "08:00", "📄 A report is due today", `${a.t}: ${r.t}`); }); }
  });
  return out;
}
function ghIcs(list, name) {
  if (!list.length) return ghSay("No dates to put in yet.");
  const D = d => d.replace(/-/g, ""), x2 = v => String(v || "").replace(/[\\,;]/g, m => "\\" + m).replace(/\n/g, "\\n"), now = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const ev = list.map(x => ["BEGIN:VEVENT", `UID:${x.id}@granthub`, `DTSTAMP:${now}`, `DTSTART;VALUE=DATE:${D(x.d)}`, `DTEND;VALUE=DATE:${D(addDays(x.d, 1))}`, `SUMMARY:${x2(x.t)}`, `DESCRIPTION:${x2(x.sub)} (from Grant Hub)`,
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${x2(x.t)}`, "TRIGGER:-P3D", "END:VALARM", "END:VEVENT"].join("\r\n"));
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Marvel Corp//Grant Hub//EN", ...ev, "END:VCALENDAR"].join("\r\n")], { type: "text/calendar" }));
  a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); ghSay("Open the file it gives you, and touch Save. Your phone’s calendar rings 3 days before.");
}
// Once a day when the app opens: saved grants read again (a moved deadline shows), saved searches run again (new ones show)
async function ghDaily() {
  const D = gh(); if (!D.set.hi || D.daily === today() || (typeof navigator !== "undefined" && navigator.onLine === false)) return; D.daily = today(); saveLocal(); let news = 0;
  for (const a of D.apps.filter(x => !x.sent && !x.dec && (!ghIsD(x.close) || x.close >= today())).slice(0, 12)) await ghLoad(a.gid, true);
  if (D.alerts.new) for (const s of D.searches.slice(0, 5)) {
    try { const p = D.prof.find(x => x.id === s.prof); if (!p) continue; const r = await ghSearch(s.q, s.cat, GH_ROWS, p), ok = r.list.filter(x => x.who !== "no"), was = new Set(s.seen || []);
      ok.filter(x => !was.has(x.id)).slice(0, 5).forEach(x => { GH.hits[x.id] = x; D.act.push({ at: Date.now(), t: `New match: ${x.t}`, go: `grant:${x.id}`, prof: s.prof }); news++; });
      s.seen = ok.map(x => x.id).slice(0, 150); s.n = ok.length; s.at = today(); } catch (e) { /* next time */ }
  }
  D.act = D.act.slice(-80); saveLocal(); if (news) ghSay(`${news} new ${news === 1 ? "match" : "matches"}. See What happened.`); ghRender();
}

// ------------------------------------------------------------ 8. "Is this grant real?" - the tricks the FTC and Grants.gov warn about, read on this phone
const GH_TRICKS = [
  [/\b(fee|processing|release|unlock|activation|transfer|delivery|tax|charge|deposit)\b[^.!?]{0,50}\b(grant|award|funds?|money|payment)\b|\b(grant|award|funds?|money)\b[^.!?]{0,50}\b(fee|processing charge|release fee)\b|\bpay\b[^.!?]{0,30}\b(to (get|receive|release|claim))\b|\b(pay|send|wire)\b[^.!?]{0,40}\b(fee|charge)\b|\b(processing|release|activation|unlock|clearance|transfer|delivery) (fee|charge)\b/i, "A fee to get the money", "A real grant never charges a fee to apply or to release an award."],
  [/\b(you (qualify|are eligible|have been (selected|chosen|approved)|won|were (selected|chosen))|congratulations|you'?re (approved|eligible|selected)|been awarded)\b/i, "“You qualify” out of the blue", "You apply for a grant. Nobody wins one without applying."],
  [/\b(today|right now|immediately|urgent|expires?|within \d+ (hours?|days?)|act (fast|now)|limited time|last chance|before it'?s too late)\b/i, "Hurry", "Pressure to act fast is a scam trick. A real grant has a deadline on its own notice."],
  [/\b(gift ?cards?|wire|western union|moneygram|zelle|cash ?app|venmo|bitcoin|crypto|itunes|google play card|prepaid card)\b/i, "Gift cards, wires or crypto", "Nobody honest asks to be paid this way, and that money can’t be brought back."],
  [/\b(bank account|routing|account number|social security|ssn|card number|pin\b|password|login|log in)\b/i, "Asks for your bank or Social Security number", "Grant Hub never asks for these. Give them only on the sponsor’s own application site, never to someone who contacted you."],
  [/\b(free|government|federal)\s+(money|grants?)\b[^.!?]{0,60}\b(bills?|rent|debt|personal|anything)\b|\bpay (off )?(your|my) (bills|debt|rent)\b/i, "Grant money for personal bills", "The government doesn’t give grants for personal bills. Help with bills is a benefit, asked for at USA.gov."],
  [/\b(facebook|instagram|whatsapp|telegram|tiktok|messenger|text message|dm\b|inbox me)\b/i, "It came on social media or by text", "Federal agencies don’t hand out grants in messages."]];
function ghScam(text) {
  const t = String(text || ""), out = GH_TRICKS.filter(([re]) => re.test(t)).map(([, a, b]) => [a, b]);
  const gov = /\b(federal|government|grants\.gov|irs|treasury|agency)\b/i.test(t), links = (t.match(/\bhttps?:\/\/[^\s"'<>]+|\bwww\.[^\s"'<>]+/gi) || []).map(u => { try { return new URL(/^www\./i.test(u) ? "https://" + u : u).hostname.toLowerCase(); } catch (e) { return ""; } }).filter(Boolean);
  if (gov && links.some(h => !/\.gov$/.test(h))) out.push(["A link that isn’t a .gov site", "Federal grants live on .gov sites, like Grants.gov. Type that address yourself."]);
  return out;
}

// ------------------------------------------------------------ 9. the lock (a 4-number code over Tracker, Files, Notes and Privacy)
const GH_PRIVATE = /^(track|app|budget|writer|review|submit|decision|totals|files|file|upload|attach|notes|activity|privacy)$/;
const ghHash = s => { let h = 5381; for (const c of String(s)) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return "h" + h.toString(36); };
const ghLocked = () => !!gh().set.code && !GH.open;

// ------------------------------------------------------------ 10. moving around: one step of the phone's Back for every page and popup
const ghBox = () => document.getElementById("ghApp");
const ghDepth = () => (GH.page === "home" || /^welcome$/.test(GH.page) || !GH.page ? 0 : Math.max(1, GH.back.length)) + (GH.pop ? 1 : 0);
function ghHist() { const want = ghDepth(), n = GH.hist; if (want === n) return; GH.hist = want; try { if (want > n) for (let i = n + 1; i <= want; i++) history.pushState({ gh: i }, ""); else { GH.skip = 1; history.go(want - n); } } catch (e) { GH.skip = 0; /* the buttons still work */ } }
function ghGo(page, arg = "", swap) {
  if (typeof GH_P === "undefined" || !GH_P[page]) page = "home"; if (GH.pop) GH.pop = null;
  const here = [GH.page, GH.arg], i = GH.back.findIndex(b => b[0] === page && b[1] === String(arg));
  if (page === "home") GH.back = []; else if (i >= 0) GH.back.length = i; else if (!swap && GH.page && GH.page !== "lock" && (here[0] !== page || here[1] !== String(arg))) GH.back.push(here); if (GH.back.length > 20) GH.back.shift();
  if (GH.form !== `${page}:${arg || ""}`) GH.form = ""; GH.page = page; GH.arg = String(arg || ""); GH.view = ""; if (page !== "real") GH.real = null;
  ghRender(true); ghHist(); scrollTo(0, 0); const h = ghBox() && ghBox().querySelector("h1"); if (h) { h.tabIndex = -1; try { h.focus({ preventScroll: true }); } catch (e) { /* old phone */ } }
  if (/^(grant|check|rules)$/.test(page)) ghLoad(GH.arg);
}
function ghBack() { const b = GH.back.pop(); if (b) { const keep = GH.back.slice(); ghGo(b[0], b[1], true); GH.back = b[0] === "home" ? [] : keep; } else ghGo(gh().set.hi ? "home" : "welcome"); }
function ghPop(k, o = {}) { if (k === null) GH.pop = null; else GH.pop = { k, ...o }; ghRender(true); ghHist(); const h = ghBox() && ghBox().querySelector(".gh-sheet h2"); if (k && h) { h.tabIndex = -1; try { h.focus({ preventScroll: true }); } catch (e) { /* old phone */ } } }
const ghForm = (page, arg, f) => { GH.form = `${page}:${arg}`; GH.f = f; ghGo(page, arg); };
if (typeof window !== "undefined" && typeof MODE !== "undefined" && MODE === "grant") window.addEventListener("popstate", e => {
  const n = Number(e.state && e.state.gh) || 0; if (n === GH.hist) { GH.skip = 0; return; }        // our own step, or another layer's (Settings, the search box)
  const ours = GH.skip || n > GH.hist; GH.skip = 0; GH.hist = n; if (ours) return ghHist(); if (GH.pop) ghPop(null); else ghBack(); });
// A form is filled from its record each time it opens, so a half-open page that comes back never saves empty boxes over it
const GH_FORM = {
  "welcome-biz": () => { const p = ghProf() || {}; GH.f = { pn: p.n || "", pwhere: p.where || "", pkind: p.kind || "", pstart: p.start || "", ppeople: p.people || "", pfor: p.for || "" }; },
  "profile-edit": a => { const p = gh().prof.find(x => x.id === a) || {}; GH.f = { pn: p.n || "", pwhere: p.where || "", pkind: p.kind || "", pstart: p.start || "", ppeople: p.people || "", pfor: p.for || "" }; },
  upload: a => { GH.f = { fname: "", fexp: "", fapp: a || "" }; }, writer: a => { const x = ghApp(a); GH.f = { sum: x ? x.draft.text : "" }; },
  submit: a => { const x = ghApp(a); GH.f = { conf: x ? x.conf : "", sent: x && x.sent ? x.sent : today() }; }, budget: () => { GH.f = {}; }, notes: () => { GH.f = {}; }, real: () => { GH.f = { msg: "" }; }, lock: () => { GH.f = {}; } };

// ------------------------------------------------------------ 11. drawing
function ghLook() { const r = document.documentElement; if (themeOwnLook(themeIsDark(gh().set.dark))) r.dataset.ghdark = ""; else delete r.dataset.ghdark; document.body.classList.add("ghapp"); const m = document.getElementById("themeColor"); if (m) m.content = themeIsDark(gh().set.dark) ? "#121a14" : "#f6f0e1"; }
window.hubThemeHook = () => ghRender(true);   // 12/25 Light or dark (features.js): one switch with "Dark screen"
let GH_ART = null;                                                              // Scott's drawings, traced from his boards: one file, read once (the offline worker keeps it)
function ghArt() { if (GH_ART || typeof fetch !== "function") return; GH_ART = fetch(new URL("art.svg", location.href)).then(r => r.ok ? r.text() : "").then(t => { if (!/^<svg[\s>]/.test(t.trim()) || document.getElementById("ghArt")) return; const d = document.createElement("div"); d.id = "ghArt"; d.innerHTML = t; document.body.appendChild(d); }).catch(() => { GH_ART = null; }); }
function ghRender(force) {
  if (typeof GH_P === "undefined") return; let box = ghBox();
  if (!box) { box = document.createElement("div"); box.id = "ghApp"; (document.getElementById("cards") || document.body.lastElementChild).after(box); box.addEventListener("click", ghTap); box.addEventListener("input", ghType); box.addEventListener("change", ghType); box.addEventListener("keydown", ghKey); ghArt(); }
  if (!GH.page) { try { GH.hist = Number(history.state && history.state.gh) || 0; } catch (e) { GH.hist = 0; } const h = location.hash.slice(1).split(":"); const ok = gh().set.hi && GH_P[h[0]] && !/^welcome/.test(h[0]) && h[0] !== "lock"; GH.page = gh().set.hi ? (ok ? h[0] : "home") : "welcome"; GH.arg = ok ? h.slice(1).join(":") : ""; if (ok && /^(grant|check|rules)$/.test(GH.page)) setTimeout(() => ghLoad(GH.arg), 0); }
  if (!gh().set.hi && !/^welcome/.test(GH.page)) { GH.page = "welcome"; GH.arg = ""; GH.back = []; GH.pop = null; }
  else if (gh().set.hi && GH.page === "welcome") { GH.page = "home"; GH.arg = ""; GH.back = []; }      // set up already (an Undo after Erase): Home, not the welcome
  const a = document.activeElement; if (!force && a && box.contains(a) && a.matches("input, textarea, select")) return;          // never empty a half-typed box
  ghLook(); const p = GH_PRIVATE.test(GH.page) && ghLocked() ? "lock" : GH.page;
  if (GH_FORM[p] && GH.form !== `${p}:${GH.arg}`) { GH_FORM[p](GH.arg); GH.form = `${p}:${GH.arg}`; }
  let body; try { body = (GH_P[p] || GH_P.home)(GH.arg); } catch (e) { console.warn("Grant Hub page", p, e); body = GH_P.home(""); }
  const tabs = gh().set.hi && p !== "lock" ? `<nav class="gh-tabs" aria-label="Menu"${GH.pop ? " inert" : ""}><div class="gh-in">${GH_NAV.map(([g, i, t]) => `<button type="button" data-ghgo="${g}"${(GH_HOME[p] || p) === g ? ' class="on" aria-current="page"' : ""}>${ghIc(i, 26)}<span>${t}</span></button>`).join("")}</div></nav>` : "";
  const html = `<main class="gh-main"${GH.pop ? ' inert aria-hidden="true"' : ""}><section class="gh-s gh-p-${p}">${body}</section></main>${tabs}${GH.pop ? `<section class="gh-pop"><div class="gh-sheet" role="dialog" aria-modal="true" aria-label="${esc(ghPopName(GH.pop.k))}">${ghPopHtml(GH.pop)}</div></section>` : ""}`;
  ghHist(); if (html === GH.html) return; const k = a && box.contains(a) ? a.dataset.ghgo || a.dataset.ghact || a.id : "", y = scrollY; GH.html = html; box.innerHTML = html;
  box.querySelectorAll("[data-ghf]").forEach(e => { const v = GH.f[e.dataset.ghf]; if (v !== undefined && e.value !== v) e.value = v; });
  if (k) { const e = [...box.querySelectorAll("button, [id]")].find(x => x.dataset.ghgo === k || x.dataset.ghact === k || x.id === k); if (e) try { e.focus({ preventScroll: true }); } catch (x) { /* gone */ } }
  scrollTo(0, y); ghPaint(box); document.body.classList.toggle("gh-lockscroll", !!GH.pop); ghCountLine();
}
function ghType(e) {
  const t = e.target, k = t.dataset && t.dataset.ghf; if (!k) return; GH.f[k] = t.value;
  if (t.hasAttribute("data-ghhint")) ghHints(t); if (k === "sum") ghCountLine();
}
function ghKey(e) { const t = e.target; if (e.key !== "Enter" || !t.dataset || !t.dataset.ghenter || t.tagName === "TEXTAREA") return; e.preventDefault(); const f = GH_ACT[t.dataset.ghenter]; if (f) f(""); }
function ghCountLine() { const el = document.getElementById("ghCount"); if (el) el.textContent = `${(GH.f.sum || "").length.toLocaleString("en-US")} characters${ghMissing(GH.f.sum) ? ` · ${ghMissing(GH.f.sum)} marked for you` : ""}`; }
// Hints as you type: pages, applications, files, notes and the grants found last time. The last line searches Grants.gov.
const GH_IDX = [["Find grants", "find", "search grants money funding", "Page"], ["My applications", "track", "tracker apply tasks", "Page"], ["My files", "files", "papers documents upload quote", "Page"], ["Deadlines", "calendar", "calendar dates due", "Page"],
  ["Calculator", "calc", "add math sum", "Page"], ["Notes", "notes", "write down", "Page"], ["Is this grant real?", "real", "scam fee fake fraud", "Page"], ["Funding totals", "totals", "awarded pending won money", "Page"], ["Ask about a grant", "ask", "question ai helper", "Page"],
  ["Settings", "my-settings", "word size dark text", "Page"], ["Send an app to someone", "send-app", "apps share list", "Page"], ["Privacy", "privacy", "lock export erase private", "Page"], ["Help", "help", "questions answers", "Page"],
  ["My profiles", "profiles", "business profile", "Page"], ["Deadline alerts", "alerts", "reminders notify", "Page"], ["What happened", "activity", "history log", "Page"], ["Saved grants", "saved", "favorites saved searches", "Page"]];
const ghIndex = () => GH_IDX.concat(ghMine().map(a => [a.t, `app:${a.id}`, a.ag, "Application"]), ghMyFiles().map(f => [f.t, `file:${f.id}`, "file paper", "File"]), ghMyNotes().map(n => [n.t.slice(0, 70), "notes", "note", "Note"]), ghA(gh().last.list).slice(0, 80).map(x => [x.t, `grant:${x.id}`, x.ag, "Grant"]));
function ghHints(inp) {
  const s = inp.closest(".gh-search"), ul = s && s.querySelector(".gh-hints"); if (!ul) return; const raw = inp.value.trim(), q = raw.toLowerCase(); if (q.length < 2) { ul.innerHTML = ""; return; }
  const files = inp.dataset.ghf === "fq", L = (files ? ghMyFiles().map(f => [f.t, `file:${f.id}`, "", "File"]) : ghIndex()).filter(x => (x[0] + " " + x[2]).toLowerCase().includes(q)).slice(0, 6);
  ul.innerHTML = L.map(([t, go, , kind]) => { const i = t.toLowerCase().indexOf(q), h = i < 0 ? esc(t) : `${esc(t.slice(0, i))}<mark>${esc(t.slice(i, i + q.length))}</mark>${esc(t.slice(i + q.length))}`; return `<li><button type="button" data-ghgo="${esc(go)}"><span class="t">${h}</span><em>${esc(kind)}</em></button></li>`; }).join("")
    + (files ? "" : `<li><button type="button" data-ghact="find"><span class="t">Search Grants.gov for “${esc(raw.slice(0, 60))}”</span><em>Grants</em></button></li>`);
}

// ------------------------------------------------------------ 12. what every button does
const GH_CODEBOX = () => String(GH.f.code || "").replace(/\D/g, "");
async function ghShare(title, text, url) {
  try { if (navigator.share) { await navigator.share({ title, text, url }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(url ? `${text}\n${url}` : text); ghSay("Copied. Paste it in a message or an email."); } catch (e) { ghSay(url || text); }
}
const ghApps = () => window.appSend ? appSend.listFor(ghBox()) : [];
function ghPrint(title, text) {
  const f = document.createElement("iframe"); f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0"; document.body.appendChild(f); const d = f.contentDocument;
  d.open(); d.write(`<!doctype html><title>${esc(title)}</title><style>body{font:16px/1.55 Georgia,serif;margin:2cm;color:#111}h1{font-size:20px}</style><h1>${esc(title)}</h1><p>${esc(text).replace(/\n/g, "<br>")}</p>`); d.close();
  setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { ghSay("This phone can’t print from here. Use Copy instead."); } setTimeout(() => f.remove(), 60000); }, 300);
}
const GH_ACT = {
  close: () => ghPop(null), pop: v => { const [k, ...r] = v.split("|"); ghPop(k, { v: r.join("|") }); },
  // ---- start
  later: v => ghSay(v === "np" ? "Nonprofits come after we check their sources. We will tell you when." : v === "st" ? "Students come after we check their sources." : "Very few federal grants are for one person. Help with bills is a benefit, not a grant: USA.gov lists them."),
  biz: () => { const D = gh(), f = GH.f; if (!ghT(f.pwhere) || !ghT(f.pkind)) return ghSay("Type where it is and what kind of business it is. Then touch Next.");
    let p = ghProf(); if (!p) { p = { id: uid(), type: "biz" }; D.prof.push(p); D.cur = p.id; } Object.assign(p, { n: ghT(f.pn, 80), where: ghT(f.pwhere, 120), kind: ghT(f.pkind, 120), start: ghT(f.pstart, 40), people: ghT(f.ppeople, 12), for: ghT(f.pfor, 120) }); save(); ghGo("welcome-how"); },
  hi: () => { gh().set.hi = true; ghLog("You set up Grant Hub", "home"); save(); GH.back = []; ghGo("home"); ghFind("", ""); },
  // ---- finding
  find: () => ghFind(GH.f.q, ""), cat: v => ghFind("", v), again: () => { const L = gh().last; ghFind(L.q || "", L.cat || ""); },
  more: () => { const L = gh().last; ghFind(L.q || "", L.cat || "", Math.min(150, (L.rows || GH_ROWS) + 50)); }, tab: v => { GH.tab = /^(all|ok|q|no)$/.test(v) ? v : "all"; ghRender(true); },
  watch: () => { const D = gh(), L = D.last; if (!L.list) return; if (D.searches.some(s => s.prof === D.cur && s.q === (L.q || "") && s.cat === (L.cat || ""))) return ghSay("That search is already saved.");
    D.searches = D.searches.concat({ id: uid(), prof: D.cur, q: L.q || "", cat: L.cat || "", seen: L.list.filter(x => x.who !== "no").map(x => x.id).slice(0, 150), n: L.list.filter(x => x.who !== "no").length, at: today() }).slice(-5); save(); ghSay("Saved. When you open the app, new ones for it show in What happened."); ghRender(true); },
  unwatch: v => { const D = gh(); D.searches = D.searches.filter(s => s.id !== v); save(); ghRender(true); }, runsaved: v => { const s = gh().searches.find(x => x.id === v); if (s) ghFind(s.q, s.cat); },
  load: v => { GH.lost = ""; ghLoad(v, true); ghRender(true); },
  // ---- one grant
  save: v => { const a = ghSaveGrant(v); if (a) ghPop("saved", { v: a.id }); else ghSay("Open the grant first, then save it."); },
  ans: v => { const [id, k, x] = v.split("|"); ghAnswer(id, k, x); ghRender(true); },
  // ---- an application
  tick: v => { const [aid, k] = v.split("|"), a = ghApp(aid); if (!a) return; if (k === "sam" || k === "reg") a.mark[k] = !a.mark[k]; else { const t = a.tasks.find(x => "own:" + x.id === k); if (t) t.done = !t.done; } save(); ghRender(true); },
  task: v => { const a = ghApp(v), t = ghT(GH.f.task, 120); if (!a) return; if (!t) return ghSay("Type or say the task first."); a.tasks.push({ id: uid(), t, due: ghIsD(GH.f.tdue) ? GH.f.tdue : "", done: false }); GH.f.task = ""; GH.f.tdue = ""; save(); ghRender(true); },
  bline: v => { const a = ghApp(v), t = ghT(GH.f.bt, 80), n = ghNum(GH.f.ba); if (!a) return; if (!t || !n) return ghSay("Type what it is and what it costs."); a.budget.push({ id: uid(), t, amt: n }); GH.f = {}; ghLog(`Budget line: ${t}, ${ghMoney(n)}`, `budget:${a.id}`); save(); ghRender(true); },
  bdel: v => { const [aid, id] = v.split("|"), a = ghApp(aid); if (!a) return; a.budget = a.budget.filter(l => l.id !== id); save(); ghRender(true); },
  draft: v => { const a = ghApp(v); if (!a) return; if (ghT(GH.f.sum) && GH.f.sum !== ghDraftFrom(a)) return ghPop("redraft", { v }); GH_ACT.redraft(v); },
  redraft: v => { const a = ghApp(v); if (!a) return; GH.f.sum = ghDraftFrom(a); GH.pop = null; ghRender(true); ghSay(ghMissing(GH.f.sum) ? `Here is a start, from your own facts. ${ghMissing(GH.f.sum)} places are marked for you.` : "Here is a start, from your own facts."); },
  savedraft: v => { const a = ghApp(v); if (!a) return; const t = String(GH.f.sum || "").slice(0, 6000); a.draft = { text: t, ver: (a.draft.ver || 0) + 1, at: today() }; ghLog(`You saved the project summary, version ${a.draft.ver}`, `writer:${a.id}`); save(); ghSay(`Saved, version ${a.draft.ver}. It stays a draft until you send it yourself.`); ghRender(true); },
  copy: async v => { const a = ghApp(v); if (!a || !a.draft.text) return ghSay("Save a draft first."); try { await navigator.clipboard.writeText(a.draft.text); ghSay("Copied. Paste it into the sponsor’s own form."); } catch (e) { ghSay("This phone won’t copy from here. Press on the words to copy them."); } },
  print: v => { const a = ghApp(v); if (!a || !a.draft.text) return ghSay("Save a draft first."); ghPrint(`${a.t}: project summary`, a.draft.text); },
  sent: v => { const a = ghApp(v); if (!a) return; if (!ghIsD(GH.f.sent)) return ghSay("Put the day you sent it."); a.sent = GH.f.sent; a.conf = ghT(GH.f.conf, 60); ghLog(`You sent it: ${a.t}`, "decision"); save(); ghSay("Marked as sent. It counts as pending, never as won."); ghGo("decision", "", true); },
  unsent: v => { const a = ghApp(v); if (!a) return; a.sent = ""; a.dec = null; save(); ghRender(true); },
  award: v => { const a = ghApp(v), n = ghNum(GH.f.amt); if (!a) return; if (!n) return ghSay("Type the amount from the sponsor’s letter."); a.dec = { k: "won", amt: n, on: today() }; GH.f.amt = ""; ghLog(`Awarded ${ghMoney(n)}: ${a.t}`, "decision"); save(); ghPop(null); },
  nochose: v => { const a = ghApp(v); if (!a) return; a.dec = { k: "no", amt: 0, on: today() }; ghLog(`Not chosen this time: ${a.t}`, "decision"); save(); ghRender(true); },
  undodec: v => { const a = ghApp(v); if (a) { a.dec = null; save(); ghRender(true); } },
  report: v => { const a = ghApp(v), t = ghT(GH.f.rt, 100); if (!a) return; if (!t || !ghIsD(GH.f.rdue)) return ghSay("Type what the sponsor wants and the day it is due."); a.reports.push({ id: uid(), t, due: GH.f.rdue, done: false }); GH.f.rt = ""; GH.f.rdue = ""; save(); ghRender(true); },
  rdone: v => { const [aid, id] = v.split("|"), a = ghApp(aid), r = a && a.reports.find(x => x.id === id); if (r) { r.done = !r.done; save(); ghRender(true); } },
  appdel: v => { const D = gh(), a = ghApp(v); if (!a) return; D.apps = D.apps.filter(x => x !== a); if (!D.apps.some(x => x.gid === a.gid)) delete D.cache[a.gid]; ghLog(`Taken off your Tracker: ${a.t}`, "track"); save(); GH.pop = null; ghGo("track", "", true); },
  ics: v => { const a = ghApp(v); ghIcs(v === "all" ? ghDates() : ghDates().filter(x => x.go === `app:${v}` || (a && x.t.startsWith(a.t + ":"))), v === "all" ? "grant-dates.ics" : "grant-deadline.ics"); },
  // ---- files
  pick: v => ghPick(v === "cam"), fopen: v => ghOpen(v), fcopy: v => ghCopy(v), fview: () => { GH.view = ""; ghRender(true); },
  fdel: v => { const f = gh().files.find(x => x.id === v); if (!f) return; f.del = Date.now(); ghLog(`You threw away: ${f.t}`, "files"); save(); GH.pop = null; ghSay("In the trash for 30 days. You can bring it back on My files."); ghGo("files", "", true); },
  fback: v => { const f = gh().files.find(x => x.id === v); if (f) { f.del = 0; save(); ghRender(true); } },
  fattach: v => { const [fid, aid] = v.split("|"), a = ghApp(aid); if (!a) return; a.files = a.files.includes(fid) ? a.files.filter(x => x !== fid) : a.files.concat(fid); save(); ghRender(true); },
  // ---- notes, profiles, alerts, settings
  note: () => { const t = ghT(GH.f.note, 600); if (!t) return ghSay("Type or say the note first."); gh().notes.push({ id: uid(), t, at: Date.now(), prof: gh().cur }); GH.f.note = ""; save(); ghRender(true); ghSay("Saved."); },
  ndel: v => { const D = gh(); D.notes = D.notes.filter(n => n.id !== v); save(); ghRender(true); },
  prof: v => { const D = gh(); if (!D.prof.some(p => p.id === v)) return; D.cur = v; save(); const p = ghProf(); ghSay(`Switched to ${p.n || p.kind}. Its grants, files and drafts are its own.`); ghGo("home"); },
  profnew: () => { GH.newp = true; ghForm("profile-edit", "new", { pn: "", pwhere: "", pkind: "", pstart: "", ppeople: "", pfor: "" }); },
  profsave: v => { const D = gh(), f = GH.f; if (!ghT(f.pwhere) || !ghT(f.pkind)) return ghSay("Type where it is and what kind of business it is.");
    let p = D.prof.find(x => x.id === v); if (!p) { p = { id: uid(), type: "biz" }; D.prof.push(p); D.cur = p.id; }
    Object.assign(p, { n: ghT(f.pn, 80), where: ghT(f.pwhere, 120), kind: ghT(f.pkind, 120), start: ghT(f.pstart, 40), people: ghT(f.ppeople, 12), for: ghT(f.pfor, 120) }); ghLog(`You saved the profile ${p.n || p.kind}`, "profiles"); save(); GH.form = ""; ghPop("updated"); },
  profdel: v => { const D = gh(); if (D.prof.length < 2) return ghSay("This is your only profile. To start over, use Erase everything."); D.prof = D.prof.filter(p => p.id !== v); D.apps = D.apps.filter(a => a.prof !== v); D.notes = D.notes.filter(n => n.prof !== v); D.searches = D.searches.filter(s => s.prof !== v);
    D.files.filter(f => f.prof === v).forEach(f => { f.del = f.del || Date.now(); }); Object.keys(D.ans).filter(k => k.startsWith(v + ":")).forEach(k => delete D.ans[k]); D.cur = D.prof[0].id; save(); GH.pop = null; ghSay("Profile deleted. Its files wait 30 days in the trash."); ghGo("profiles", "", true); },
  alert: v => { const A = gh().alerts; if (v in A) { A[v] = !A[v]; save(); ghRender(true); } },
  dark: () => { themeOwnToggle(gh().set); save(); ghRender(true); }, size: v => { textSizeSet(v === "2" ? "big" : v === "3" ? "max" : ""); ghRender(true); },
  lock: () => { if (gh().set.code) { gh().set.code = ""; GH.open = false; save(); ghSay("The lock is off."); ghRender(true); } else { GH.f.code = ""; ghPop("code"); } },
  setcode: () => { const c = GH_CODEBOX(); if (c.length !== 4) return ghSay("Type 4 numbers."); gh().set.code = ghHash(c); GH.open = true; GH.f.code = ""; save(); ghPop(null); ghSay("Locked. Your 4 numbers open it after 2 minutes away."); },
  unlock: () => { if (ghHash(GH_CODEBOX()) !== gh().set.code) { GH.f.code = ""; ghRender(true); return ghSay("Those aren’t the numbers. Try again."); } GH.open = true; GH.f.code = ""; ghRender(true); },
  forgot: () => { gh().set.code = ""; GH.open = false; save(); GH.pop = null; ghSay("The lock is off. Nothing else changed."); ghRender(true); },
  backup: () => { openSettings(); const g = document.getElementById("syncBox"); if (g) setTimeout(() => g.scrollIntoView({ block: "start" }), 60); }, engine: () => openSettings(),
  erase: () => { GH.pop = null; ghRender(true); openSettings(); const g = document.getElementById("dataBox"); if (g) setTimeout(() => g.scrollIntoView({ block: "start" }), 60); },
  export: () => { if (typeof exportData === "function") exportData(); }, tell: v => { if (typeof tellUs === "function") tellUs(v === "idea" ? "idea" : "bug"); },
  update: () => typeof UPDATE !== "undefined" && UPDATE ? applyUpdate() : updCheckNow(),
  share: () => ghShare("Grant Hub", "Grant Hub: find federal grants and see if you fit. Free, from Marvel Corp.", HOME_URL),
  sendapp: v => { const a = ghApps().find(x => x.id === v); if (a) ghShare(a.name, `${a.name}: ${a.line}`, appSend.linkFor(a, ghBox())); },
  sendall: () => ghShare("Our apps", "Our apps, on one page:", "https://smarvel1963-ops.github.io/hubs/"),
  // ---- ask, scam check, the calendar, the calculator
  askq: v => { GH.f.ask = v; ghRender(true); }, ask: () => { const q = ghT(GH.f.ask, 300); if (!q) return ghSay("Type or say a question first."); if (typeof askDayHub === "function") askDayHub(q); },
  check: () => { const t = String(GH.f.msg || "").slice(0, 4000); if (!t.trim()) return ghSay("Paste the message, or say what it said."); GH.real = ghScam(t); ghRender(true); },
  mon: v => { GH.mon = Math.max(-12, Math.min(24, GH.mon + (Number(v) || 0))); ghRender(true); }, num: v => ghNum2(v),
};
// ---- a plain calculator, left to right, like the one on the counter
const GHC = { cur: "0", acc: null, op: "", fresh: true }, GH_OP = { "÷": (a, b) => a / b, "×": (a, b) => a * b, "−": (a, b) => a - b, "+": (a, b) => a + b };
function ghNum2(k) {
  const c = GHC; if (k === "Clear") Object.assign(c, { cur: "0", acc: null, op: "", fresh: true });
  else if (/^[\d.]$/.test(k)) { if (c.fresh) { c.cur = k === "." ? "0." : k; c.fresh = false; } else if (c.cur.length < 12 && !(k === "." && c.cur.includes("."))) c.cur = c.cur === "0" && k !== "." ? k : c.cur + k; }
  else if (GH_OP[k] || k === "=") { if (c.op && !c.fresh) { const r = GH_OP[c.op](c.acc, +c.cur); c.cur = isFinite(r) ? String(+r.toFixed(2)) : "Can’t do that"; } c.acc = parseFloat(c.cur) || 0; c.op = k === "=" ? "" : k; c.fresh = true; }
  const e = document.getElementById("ghSum"); if (e) e.textContent = ghSum();
}
const ghSum = () => GHC.op && GHC.fresh ? `${GHC.cur} ${GHC.op}` : GHC.cur;
function ghTap(e) {
  if (e.target.classList && e.target.classList.contains("gh-pop")) return ghPop(null);
  const b = e.target.closest("[data-ghgo], [data-ghact]"); if (!b) return; const d = b.dataset;
  if (d.ghact) { const i = d.ghact.indexOf(":"), k = i < 0 ? d.ghact : d.ghact.slice(0, i), v = i < 0 ? "" : d.ghact.slice(i + 1); if (GH_ACT[k]) { try { const r = GH_ACT[k](v, b); if (r && r.catch) r.catch(x => console.warn("Grant Hub", k, x)); } catch (x) { console.warn("Grant Hub", k, x); ghSay("That didn’t work. Try it once more."); } } if (!d.ghgo) return; }
  const [p, ...r] = d.ghgo.split(":"); if (p === "back") return ghBack(); ghGo(p, r.join(":"));
}
if (typeof document !== "undefined" && typeof MODE !== "undefined" && MODE === "grant") {
  document.addEventListener("keydown", e => { if (e.key !== "Escape" || e.defaultPrevented || document.body.classList.contains("bx-on") || document.querySelector(".sheet:not(.hidden), dialog[open]")) return; if (GH.pop) ghPop(null); else if (GH.page !== "home" && !/^welcome$/.test(GH.page)) ghBack(); });
  let gone = 0; document.addEventListener("visibilitychange", () => { if (document.hidden) { gone = Date.now(); return; } if (GH.open && gone && Date.now() - gone > 120000) { GH.open = false; GH.pop = null; GH.f = {}; ghRender(true); } });
  setTimeout(() => { ghTidy(); ghDaily(); }, 6000);
}

// ------------------------------------------------------------ 13. what the engine's other parts ask this Hub
// Ask (app.js aiPlanner): the person's applications and the sponsors' own words saved from Grants.gov. Never files, notes, the business name or phone numbers.
const ghContext = () => {
  const p = ghProf();
  return { business: p ? { kind: p.kind, where: p.where, people: p.people, moneyIsFor: p.for, started: p.start } : null, source: "Grant facts are copied from Grants.gov on the day shown. The full notice on Grants.gov is the final word.",
    grants: ghMine().filter(a => !a.dec || a.dec.k === "won").slice(-5).map(a => { const g = ghG(a.gid) || {}; return { title: a.t, sponsor: g.ag || a.ag, opportunityNumber: g.num || a.num, closes: g.close || a.close || null, checkedOn: g.day || null, awardFloor: g.floor || null, awardCeiling: g.ceil || null,
      costSharing: !!g.share, whoMayApply: (g.types || []).map(x => GH_WHO[x]), eligibilityWords: (g.elig || "").slice(0, 400), sponsorSays: (g.desc || "").slice(0, 700), stage: GH_STAGES[ghStage(a)], sent: a.sent || null,
      openTasks: ghTasks(a).filter(t => !t.done).map(t => t.t).slice(0, 8), rules: ghRules(a.gid).map(r => ({ rule: r.t, status: r.st === "ok" ? "confirmed" : r.st === "no" ? "not met" : "needs an answer" })) }; }) };
};
const ghCount = d => { const x = ghO(d && d.gh); return ["prof", "apps", "files", "notes"].reduce((n, k) => n + (Array.isArray(x[k]) ? x[k].length : 0), 0); };
