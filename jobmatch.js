/* SAVE AS: jobmatch.js · LOCATION: C:/MarvelApps/dayhub/jobmatch.js
 * JOB HUB - THE MATCHING RULES, in one place (12/13, the matching plan Scott approved 12/12). Used by two things on the same phone:
 *   - job.js, the app (Job Radar, Career Fit, Alerts), loaded just before it;
 *   - jobhub/sw.js, the morning alert, which works while the app is closed and can't read the app's own storage.
 * So a job scores the same in the app and in the alert. Everything here is worked out ON THE PHONE; nothing is sent anywhere.
 * No page code, no app data: each function gets what it needs. The only thing kept here is the alert's own small box (IndexedDB),
 * which stays empty until the person turns the morning alert on.
 *
 * WHAT A POSTING SAYS ABOUT BENEFITS ("ben", written by jobhub/tools/benefits.py): "v15" = 15 days off, "vu" = unlimited, "vm" = time
 * off is mentioned without a number, then h = health insurance, k = 401(k), p = parental leave. Not there = the posting does not say.
 * "Not said" is never a no: it counts halfway, like every other thing we don't know, and never hides a job.
 * Every top-level name is jm / JM.
 */
"use strict";
const JM_W = { pay: 30, match: 25, remote: 20, exp: 15, ind: 10 };   // Scott's five weights (job.js keeps the same numbers for its sliders)
const JM_NEED_W = 15;                                                // what "What I Need" counts when the person picks something there
const JM_VAC = [0, 1, 10, 15, 20];                                   // 0 = doesn't matter, 1 = any, or at least this many days
const JM_STRONG = 75;                                                // "this one fits you" on Smart Alerts and in the morning alert
const JM_GOV_FILES = 6;                                              // at most this many states of federal jobs on one phone
const JM_STOP = new Set(["and", "or", "of", "the", "a", "an", "to", "for", "in", "at", "with", "on", "i", "ii", "iii", "iv", "&", "-", "/", "senior", "sr", "jr", "junior", "lead", "staff", "principal"]);

// ------------------------------------------------------------ reading a row of the feed
// up to 6 [lat, lon] points -> the list, or null when the job has none
function jmGeo(v) { const a = Array.isArray(v) ? v.filter(x => Array.isArray(x) && isFinite(x[0]) && isFinite(x[1]) && x[0] !== null).slice(0, 6).map(x => [Number(x[0]), Number(x[1])]) : []; return a.length ? a : null; }
const jmToks = s => String(s || "").toLowerCase().replace(/\bmgr\b/g, "manager").replace(/\bsr\b/g, "senior").replace(/[^a-z0-9+#]+/g, " ").split(" ").filter(w => w && !JM_STOP.has(w));
function jmCols(fields) { const F = {}; (Array.isArray(fields) ? fields : []).forEach((k, i) => { F[k] = i; }); return F; }
const jmDay = v => { const s = String(v || "").slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ""; };
const JM_TYPES = ["Full-time", "Part-time", "Contract", "Internship", "Temporary"];
function jmRow(r, F) {
  const g = k => F[k] === undefined ? undefined : r[F[k]], ty = String(g("type") || "");
  const j = { id: String(g("id") || ""), t: String(g("title") || ""), co: String(g("company") || ""), loc: String(g("loc") || ""), st: String(g("state") || ""), rem: g("remote") ? 1 : 0,
    min: Number(g("min")) || 0, max: Number(g("max")) || 0, per: String(g("period") || ""), d: String(g("posted") || ""), url: String(g("url") || ""), src: String(g("src") || ""),
    kw: Array.isArray(g("kw")) ? g("kw") : [], sh: Number(g("shard")) || 0, ind: String(g("ind") || ""), type: JM_TYPES.includes(ty) ? ty : "", g: jmGeo(g("geo")) };
  if (F.ben !== undefined) j.ben = String(g("ben") || "").slice(0, 8);   // a feed from before 12/13 has no such column: then we don't say "not said"
  if (F.close !== undefined) j.close = jmDay(g("close"));
  if (F.day !== undefined) j.day = jmDay(g("day"));
  return j;
}

// ------------------------------------------------------------ how well a job fits: title, place, pay, skills, experience, industry, needs
const jmFitTo = (toks, wt) => { const jt = new Set(toks); return !wt.length ? 0 : wt.filter(x => jt.has(x) || (x.length > 4 && [...jt].some(y => y.startsWith(x.slice(0, 5))))).length / wt.length; };
function jmTitle(toks, titles) { if (!titles.length) return 0.6; let best = 0; titles.forEach(w => { best = Math.max(best, jmFitTo(toks, jmToks(w))); }); return best; }
// Miles between two [lat, lon] points (the earth as a ball - plenty for "how far is this job").
function jmMiTo(a, b) { const r = x => x * Math.PI / 180, dLa = r(b[0] - a[0]), dLo = r(b[1] - a[1]);
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dLo / 2) ** 2; return 2 * 3958.8 * Math.asin(Math.min(1, Math.sqrt(h))); }
// Miles to the job's nearest listed place; null = not known (no place picked, or the job gives no town).
function jmDist(near, g) { if (!near || !g) return null; let best = Infinity; g.forEach(pt => { best = Math.min(best, jmMiTo([near.lat, near.lon], pt)); }); return best; }
const jmStyle = j => j.rem ? "remote" : /hybrid/i.test(j.loc || "") ? "hybrid" : "onsite";
const jmResume = V => " " + [V.head, V.sum, ...V.exp.map(e => [e.t, e.co, ...e.bul].join(" ")), ...V.skills].join(" ").toLowerCase().replace(/[^a-z0-9+#'. ]+/g, " ") + " ";
function jmEvidence(job, rt) {       // which of the job's words are on the resume (rt = the resume as one line of plain words)
  const kw = (job.kw || []).filter(k => !/^years:/.test(k)), has = [], miss = [], empty = rt.trim().length < 3;
  kw.forEach(k => { (!empty && rt.includes(" " + k.toLowerCase() + " ") ? has : miss).push(k); });
  const yrs = (job.kw || []).find(k => /^years:/.test(k));
  return { has, miss, yrs: yrs ? Number(yrs.slice(6)) : 0, empty };
}
// "v15hk" -> { v: 15, h: true, k: true, p: false }. v: days, -1 = unlimited, 0 = mentioned, null = not said. No "ben" at all -> null.
function jmBen(code) {
  if (typeof code !== "string") return null;
  const m = code.match(/^(?:v(u|m|\d{1,2}))?(h?)(k?)(p?)$/); if (!m) return null;   // a code we don't know yet = nothing claimed either way
  return { v: m[1] === undefined ? null : m[1] === "u" ? -1 : m[1] === "m" ? 0 : Number(m[1]), h: !!m[2], k: !!m[3], p: !!m[4] };
}
// A posting the person pasted in (Check a Job I Found): the same four things, read here on the phone, only from plain wording. A sentence
// about the WORK ("process PTO requests", "sell health insurance") is not an offer and is skipped.
function jmBenText(text) {
  const work = /\b(manag|process|approv|track|administ|handl|review|sell|sale|bill|claims?|clients?|customers?|patients?|knowledge of|experience (?:with|in)|requests?)/, off = "(?:vacation|pto|time off|annual leave)";
  const n1 = new RegExp(`\\b(\\d{1,2}(?:\\.\\d)?)\\s*\\+?\\s*(days?|weeks?)(?:['’]s?)?\\s+(?:of\\s+)?(?:(?:paid|accrued|annual)\\s+)*${off}\\b`), n3 = /\b(\d{1,2})\s*\+?\s*(?:paid\s+)?(?:pto|vacation|annual leave) (days?)\b/, n2 = new RegExp(`\\b${off}(?:\\s*\\([^)]{0,20}\\))?\\s*(?::|-|of|is)\\s*(?:up to\\s+)?(\\d{1,2}(?:\\.\\d)?)\\s*\\+?\\s*(days?|weeks?)\\b`);
  const no = new RegExp("(?:\\bnot|n['’]t) (?:be |currently )?(?:(?:eligible|offer(?:ed)?|provided?|receive|include|have|come with)\\b[^,:;?!]{0,30}?\\b(?:benefits|pto|time off|vacation|insurance|medical|40[13]|retirement)(?! ?(?:cap|limit|polic))|(?:offered|provided|included|available)\\b(?! for))|\\bineligible\\b|\\bbenefits (?:are )?not included\\b|" +                    // "no PTO, no 401k", "we don't offer ..."
    "\\b(?:no|without|lacks?) (?:any )?(?:paid |employee )?(?:benefits|pto|time off|vacations?|(?:health|medical|dental) (?:insurance|coverage|plan)|insurance|40[13] ?\\(?[kb]|retirement|(?:parental|maternity) leave)(?![\\w]|\\)?[\\s-]*(?:limit|cap|track|accru|blackout|minimum|maximum|polic|premium|cost|deductible|wait|vesting|required))|" +
    "\\bown (?:health|medical)|(?:\\bpto|time off|\\bvacation|insurance|40[13] ?\\(?k\\)?) ?: ?(?:none|no|n\\/a) ?(?:[,)]|$)"), total = /\bincluding\b|\bbuilt into\b|\b(?:carry|roll)(?:s|ing)?[ -]?over\b/;   // what is NOT given; a number that isn't vacation
  let v = "", h = false, k = false, p = false;
  String(text || "").toLowerCase().replace(/[‐-―]/g, "-").split(/\.(?!\d)|[;•\n\r?!]+/).forEach(x => { const s = x.replace(/\s+/g, " ").trim().slice(0, 600); if (!s || no.test(s)) return;
    const m = s.match(n1) || s.match(n3) || s.match(n2), d = m && !total.test(s) ? Math.floor(Number(m[1]) * (/^w/.test(m[2]) ? 5 : 1)) : 0, unl = /\bunlimited\s+(?:paid\s+|flexible\s+)?(?:vacation|pto|time off)\b(?!.*\bdepend)/.test(s);
    if (unl) v = "vu"; else if (d >= 5 && d <= 45 && v !== "vu") v = "v" + (/^v\d/.test(v) ? Math.min(d, Number(v.slice(1))) : d);   // more than one number: the lowest
    if (work.test(s) && !unl && !d) return;
    if (!v && /\b(?:pto|paid time off|paid vacation|vacation (?:days|time|pay)|annual leave)\b/.test(s)) v = "vm";
    if (/\bhealth(?:care)? (?:insurance|coverage|benefits|plans?)\b|\bhealth(?:care)?\s*(?:,|\/|&|and)\s*(?:and\s+)?(?:dental|vision|medical)\b|\bmedical\b[\w\s,&/-]{0,30}\b(?:insurance|coverage|benefits|dental|plans?)\b/.test(s)) h = true;
    if (/\b40[13]\s?\(?[kb]\)?(?![\w])|\bretirement (?:plan|savings)\b/.test(s)) k = true;
    if (/\b(?:parental|maternity|paternity) leave\b/.test(s)) p = true; });
  return v + (h ? "h" : "") + (k ? "k" : "") + (p ? "p" : "");
}
const jmVacTxt = b => !b || b.v == null ? "not said" : b.v === -1 ? "unlimited" : b.v === 0 ? "mentioned" : b.v + " days";
// What the person needs, cleaned up. Nothing picked = it plays no part in the score at all.
function jmNeed(n) { const num = v => typeof v === "number" || typeof v === "string" ? Number(v) : NaN, o = n && typeof n === "object" && !Array.isArray(n) ? n : {}, w = Math.floor(num(o.w));
  return { v: JM_VAC.includes(num(o.v)) ? num(o.v) : 0, h: o.h === true, k: o.k === true, p: o.p === true, w: o.w == null || o.w === "" || !isFinite(w) ? JM_NEED_W : Math.max(0, Math.min(100, w)) }; }
const jmNeeds = n => !!(n && (n.v || n.h || n.k || n.p));
// Each need: 1 = the posting says yes, under a half = it states fewer days, null = it doesn't say (halfway). All unknown -> null.
function jmNeedParts(b, n) {
  const out = [], yes = v => (b && v ? 1 : null);
  if (n.v) out.push(["v", !b || b.v == null ? null : b.v === -1 ? 1 : n.v === 1 ? 1 : b.v === 0 ? null : b.v >= n.v ? 1 : Math.max(0.1, 0.5 * b.v / n.v)]);
  if (n.h) out.push(["h", yes(b && b.h)]); if (n.k) out.push(["k", yes(b && b.k)]); if (n.p) out.push(["p", yes(b && b.p)]);
  return out;
}
function jmNeedVal(b, n) { const p = jmNeedParts(b, n); return !p.length || p.every(x => x[1] == null) ? null : p.reduce((a, x) => a + (x[1] == null ? 0.5 : x[1]), 0) / p.length; }
// M = what the person is looking for, E = jmEvidence, d = miles (or null). A factor we don't know is null.
function jmFactors(job, M, E, d) {
  const hi = job.max || job.min || 0, sty = jmStyle(job), far = M.miles;
  const styleOk = !M.work.length || M.work.includes(sty);
  const placeOk = sty === "remote" || (!M.near && !M.where) ? 1 : d != null ? (!far || d <= far ? 1 : d <= far * 2 ? 0.6 : 0.2)   // inside how far they'll go = full marks
    : M.where && job.st === M.where ? 1 : 0;                                                                                    // no town on the job: its state
  const f = {
    pay: !hi ? null : !M.minPay ? 1 : hi >= M.minPay ? 1 : Math.max(0, (hi / M.minPay - 0.6) / 0.4),   // no floor set = any posted pay is fine
    match: E.empty || !(E.has.length + E.miss.length) ? null : E.has.length / (E.has.length + E.miss.length),
    remote: styleOk ? 0.5 + 0.5 * placeOk : 0.1 + 0.4 * placeOk,   // both right = 1, one right = 0.5, neither = 0.1 (as before 11/29)
    exp: M.yrs && E.yrs ? (M.yrs >= E.yrs ? 1 : Math.max(0, M.yrs / E.yrs)) : null,
    ind: M.inds.length && job.ind ? (M.inds.includes(job.ind) ? 1 : 0.3) : null };
  if (jmNeeds(M.need)) f.need = jmNeedVal(jmBen(job.ben), M.need);
  return f;
}
// Unknown factors count as halfway (shown as "not known"), so a job is never pushed up or down by a guess. goal = how well the title fits.
function jmScore(f, goal, M) {
  let num = 0, den = 0; const add = (w, v) => { den += w; num += w * (v == null ? 0.5 : v); };
  Object.keys(JM_W).forEach(k => add(M.w[k] || 0, f[k])); if (f.need !== undefined) add(M.need.w, f.need);
  const base = den ? num / den : 0.5; return Math.max(1, Math.min(99, Math.round(100 * base * (0.3 + 0.7 * goal))));
}

// ------------------------------------------------------------ federal jobs: which state files this person needs
// idx = jobs/gov/index.json: { st: { AR: [jobs, south, west, north, east] }, us: n }. Closest first; "US" (remote) unless they want none of it.
function jmGovFiles(idx, M, cap = JM_GOV_FILES) {
  if (!idx || typeof idx !== "object") return [];
  const st = idx.st && typeof idx.st === "object" ? idx.st : {}, out = [];
  if (M.near) {
    const reach = M.miles || 250, N = [M.near.lat, M.near.lon];
    Object.keys(st).forEach(k => { const b = st[k]; if (!Array.isArray(b) || !b[0]) return;
      const box = b.length >= 5 && b.slice(1, 5).every(x => typeof x === "number" && isFinite(x));
      const mi = k === M.near.st ? 0 : box ? jmMiTo(N, [Math.max(b[1], Math.min(b[3], N[0])), Math.max(b[2], Math.min(b[4], N[1]))]) : Infinity;
      if (mi <= reach) out.push([mi, k]); });
    out.sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1));
  } else if (M.where && Array.isArray(st[M.where])) out.push([0, M.where]);
  const l = out.slice(0, cap).map(x => x[1]); if (idx.us && (!M.work.length || M.work.includes("remote"))) l.push("US"); return l.filter(k => /^[A-Z]{2}$/.test(k));
}
// The same federal job is listed in each state it's open in: one job, all its places (the first file's town stays in front).
function jmGovMerge(lists) {
  const by = new Map();
  lists.forEach(rows => rows.forEach(j => { const x = by.get(j.id); if (!x) { by.set(j.id, { ...j }); return; }
    if (j.g) { const g = x.g ? x.g.slice() : []; j.g.forEach(p => { if (g.length < 12 && !g.some(q => q[0] === p[0] && q[1] === p[1])) g.push(p); }); x.g = g; } if (j.rem) x.rem = 1; }));
  return [...by.values()];
}

// ------------------------------------------------------------ the morning alert (jobhub/sw.js) - all of it on the phone
// P = what jobalert.js keeps for it while the alert is on: { me, rt (skill words on the resume, not the resume), hide, ids (already seen), follow }
function jmAlertPick(rows, P, sent) {
  const M = P.me, rt = P.rt || "", skip = new Set([...(P.hide || []), ...(P.ids || []), ...(sent || [])]), fol = new Set(P.follow || []), fit = [], co = [];
  for (const j of rows) {
    if (!j.id || !j.t || skip.has(j.id)) continue;
    skip.add(j.id);
    const goal = jmTitle(jmToks(j.t), M.titles);
    if (!(M.type && j.type && j.type !== M.type) && !(M.titles.length && goal < 0.5)) {
      const s = jmScore(jmFactors(j, M, jmEvidence(j, rt), jmDist(M.near, j.g)), goal, M); if (s >= JM_STRONG) { fit.push({ id: j.id, s }); continue; } }
    if (fol.has(j.co)) co.push({ id: j.id });
  }
  fit.sort((a, b) => b.s - a.s); return { fit, co };
}
// The words on the lock screen. No job title and no employer: someone else may see the phone. A phone must show something every time
// (docs/hub_improvement/jobmatch/MORNING_ALERT.md), so a morning with nothing new gets one quiet line, without a sound.
function jmAlertWords(hit, n) {
  const a = hit.fit.length, b = hit.co.length, open = k => `${k} new opening${k === 1 ? "" : "s"} at companies you follow`;
  if (a) return { title: a === 1 ? "1 new job fits you" : `${a} new jobs fit you`, body: `Best one: ${hit.fit[0].s}% fit${b ? `. Plus ${open(b)}` : ""}. Tap to see.`, quiet: false };
  if (b) return { title: open(b), body: "Tap to see.", quiet: false };
  return { title: "No new matches this morning", body: n ? `${n.toLocaleString("en-US")} new job${n === 1 ? "" : "s"} checked on your phone.` : "Your search is still on.", quiet: true };
}
// A small box on this phone the alert can read while the app is closed. Made when the alert is turned on, deleted when it is turned off.
const JM_BOX = "jobhub-alert";
function jmBoxDo(mode, fn) { return new Promise((ok, no) => { let q; try { q = indexedDB.open(JM_BOX, 1); } catch (e) { no(e); return; }
  q.onupgradeneeded = () => { q.result.createObjectStore("k"); }; q.onerror = () => no(q.error); q.onblocked = () => no(new Error("busy"));
  q.onsuccess = () => { const db = q.result; db.onversionchange = () => db.close(); let r;
    try { const t = db.transaction("k", mode); r = fn(t.objectStore("k")); t.oncomplete = () => { db.close(); ok(r && r.result); }; t.onerror = t.onabort = () => { db.close(); no(t.error); }; } catch (e) { db.close(); no(e); } }; }); }
const jmBoxGet = k => jmBoxDo("readonly", s => s.get(k)), jmBoxSet = (k, v) => jmBoxDo("readwrite", s => s.put(v, k));
const jmBoxWipe = () => new Promise(ok => { try { const q = indexedDB.deleteDatabase(JM_BOX); q.onsuccess = q.onerror = q.onblocked = () => ok(); } catch (e) { ok(); } });
// What the alert does when "today's list is ready" arrives: get the short "new" list, match it here, show one line. Never throws and never
// hangs: the phone must show something, so when anything fails or takes too long the line simply says the list is ready. base = the Job Hub
// folder on the site. JM_WAIT: how long one file, the federal files together, and the whole run may take (a phone gives it about half a minute).
const JM_WAIT = { file: 9000, gov: 8000, all: 20000 };
async function jmAlertRun(base, show, now = new Date()) {
  const plain = { title: "Today's job list is ready", body: "Tap to see what fits you.", quiet: false }; let words = null, over = false;
  const iso = now.toISOString().slice(0, 10), get = async (u, stop) => { const r = await fetch(base + u + "?v=" + iso, { cache: "no-cache", signal: stop }); if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); };
  const work = async () => {
    const P = await jmBoxGet("me"); if (!P || !P.me) throw new Error("off");
    const N = await get("jobs/new.json", AbortSignal.timeout(JM_WAIT.file)), F = jmCols(N.fields); let rows = (Array.isArray(N.m) ? N.m : []).filter(Array.isArray).map(r => jmRow(r, F));
    try {                              // federal jobs: the closest states only, the ones first seen the day before today's list or later
      const stop = AbortSignal.timeout(JM_WAIT.gov), idx = await get("jobs/gov/index.json", stop), from = new Date(Date.parse(String(N.made || iso).slice(0, 10)) - 864e5).toISOString().slice(0, 10), gov = [];
      for (const k of jmGovFiles(idx, P.me, 2)) { const G = await get(`jobs/gov/${k}.json`, stop), C = jmCols(G.fields); gov.push((Array.isArray(G.m) ? G.m : []).filter(Array.isArray).map(r => jmRow(r, C)).filter(j => j.day && j.day >= from && !(j.close && j.close < iso))); }
      rows = rows.concat(jmGovMerge(gov));
    } catch (e) { /* none today, or no signal: the company jobs are enough */ }
    const sent = await jmBoxGet("sent").catch(() => null) || [], hit = jmAlertPick(rows, P, sent), ids = [...hit.fit, ...hit.co].map(x => x.id);
    if (over) return null;             // too late: the plain line is already up, and these jobs stay new for tomorrow
    if (ids.length) { await jmBoxSet("sent", [...sent, ...ids].slice(-600)).catch(() => {}); await jmBoxSet("last", ids.slice(0, 12)).catch(() => {}); }   // "last": the jobs Smart Alerts shows when the line is tapped
    return jmAlertWords(hit, rows.length);
  };
  let t = 0; try { words = await Promise.race([work(), new Promise(ok => { t = setTimeout(() => { over = true; ok(null); }, JM_WAIT.all); })]); }
  catch (e) { if (String(e && e.message) === "off") words = { title: "Job Hub", body: "The morning alert was turned off on this phone.", quiet: true, off: true }; }
  clearTimeout(t); words = words || plain;
  await show(words.title, { body: words.body, tag: "jobhub-morning", silent: words.quiet, icon: "icon-192.png", badge: "icon-192.png", data: { jh: "alerts" } });
  return words;
}
if (typeof module !== "undefined" && module.exports) module.exports = { JM_W, JM_STRONG, jmGeo, jmToks, jmCols, jmRow, jmFitTo, jmTitle, jmMiTo, jmDist, jmStyle, jmResume, jmEvidence, jmBen, jmBenText, jmVacTxt, jmNeed, jmNeeds, jmNeedParts, jmNeedVal, jmFactors, jmScore, jmGovFiles, jmGovMerge, jmAlertPick, jmAlertWords, jmAlertRun, JM_WAIT };
