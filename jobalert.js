/* SAVE AS: jobalert.js · LOCATION: C:/MarvelApps/dayhub/jobalert.js
 * JOB HUB - THE MORNING ALERT, THE PRIVATE WAY (12/13, step 5 of the matching plan Scott approved 12/12). Loaded after job.js.
 * HOW IT WORKS: once a morning our side sends this phone an EMPTY message that only means "today's list is ready" (jobhub/tools/
 * send_alert.py, on GitHub). jobhub/sw.js wakes up, gets the short list of new jobs, matches it ON THIS PHONE (jmAlertRun in jobmatch.js)
 * and shows one line. Nobody's job search, resume or place ever leaves the phone, and the message itself has nothing in it.
 * WHAT OUR SIDE KEEPS, only while it's on: this phone's notification address (a long web address made by Google, Apple, Mozilla or
 * Microsoft) and the hour to send, under a random number - no name, no email, nothing about jobs. It is in the same free Firebase project
 * Family Hub's sharing uses (day-hub-510322), and our own rules let nobody read it except the sender. Turned off = deleted.
 * OFF until the person turns it on. The switch shows only once the site says the alert is set up (jobs/alert.json has a key); how to set
 * that up: docs/hub_improvement/jobmatch/MORNING_ALERT.md. This phone's own state is kept apart from the app's data, so it is never in a
 * backup. Every top-level name is jha / JHA.
 */
"use strict";
const JHA_KEY = "jobhub.alert";                                       // { uid, rt, ep, h } on this phone only
const JHA_FB = { key: "AIzaSyCnLXutctuOrDHc2fKuy6c0rdOmUR62e7Y", project: "day-hub-510322" };   // the public web settings, as in familysync.js
const JHA_HOUR = 7;                                                   // the morning hour on the person's own clock
const JHA_UTC = [11, 18];                                             // the sender runs at these hours (UTC), both included (jobhub/.github/workflows/alert.yml)
let JHA_SITE = null, JHA_ASKED = null, JHA_BUSY = "", JHA_T = 0, JHA_LAST = "", JHA_WIPED = false;   // JHA_SITE: null = not asked, "" = not set up, else the site's key

function jhaState() { try { const x = JSON.parse(localStorage.getItem(JHA_KEY) || "null"); return x && typeof x === "object" && typeof x.uid === "string" && typeof x.rt === "string" ? x : null; } catch (e) { return null; } }
function jhaStore(x) { try { if (x) localStorage.setItem(JHA_KEY, JSON.stringify(x)); else localStorage.removeItem(JHA_KEY); } catch (e) { /* storage full or blocked */ } }
const jhaOn = () => !!jhaState();
const jhaCan = () => typeof navigator !== "undefined" && "serviceWorker" in navigator && typeof window !== "undefined" && "PushManager" in window && "Notification" in window && typeof indexedDB !== "undefined";
const jhaHourUtc = () => { const d = new Date(); d.setHours(JHA_HOUR, 0, 0, 0); return Math.max(JHA_UTC[0], Math.min(JHA_UTC[1], d.getUTCHours())); };
const jhaKeyBytes = k => { const s = atob(k.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((k.length + 3) % 4)); return Uint8Array.from(s, c => c.charCodeAt(0)); };

// What the alert may know while the app is closed: what they look for, the skill words of theirs that job postings use (not the resume
// itself), and which jobs they have already seen. Never the current pay, the name, the contact lines or a letter.
function jhaProfile() {
  const J = jh(), M = J.me, rt = jhResumeText(), words = new Set(JH_VOCAB || JH_SKILLS0); if (JH_FEED) JH_FEED.rows.forEach(j => j.kw.forEach(k => { if (!/^years:/.test(k)) words.add(String(k).toLowerCase()); }));
  const mine = rt.trim().length < 3 ? [] : [...words].filter(w => rt.includes(" " + w + " "));
  return { me: { titles: M.titles, where: M.where, near: M.near ? { lat: M.near.lat, lon: M.near.lon, st: M.near.st } : null, miles: M.miles, work: M.work, type: M.type, minPay: M.minPay, yrs: M.yrs, inds: M.inds, w: M.w, need: M.need },
    rt: mine.length ? "  " + mine.join("  ") + "  " : rt.trim().length < 3 ? "" : " (none) ", hide: J.hide, ids: [...Object.keys(J.jobs), ...J.seenIds], follow: J.follow };
}

// ------------------------------------------------------------ our side: this phone's address, under a random number (tests put a fake in window.JHA_FAKE)
const JHA_NET = {
  async call(url, opt) { const r = await fetch(url, { ...opt, signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error("HTTP " + r.status); return r.status === 204 ? {} : r.json().catch(() => ({})); },
  async join() { const j = await this.call("https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=" + JHA_FB.key, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ returnSecureToken: true }) });
    if (!j.localId || !j.refreshToken || !j.idToken) throw new Error("no answer"); return { uid: j.localId, rt: j.refreshToken, id: j.idToken }; },
  async token(rt) { const j = await this.call("https://securetoken.googleapis.com/v1/token?key=" + JHA_FB.key, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(rt) });
    if (!j.id_token) throw new Error("no answer"); return j.id_token; },
  doc: uid => `https://firestore.googleapis.com/v1/projects/${JHA_FB.project}/databases/(default)/documents/jobalerts/${encodeURIComponent(uid)}`,
  put(uid, id, ep, h) { return this.call(this.doc(uid), { method: "PATCH", headers: { "Content-Type": "application/json", Authorization: "Bearer " + id }, body: JSON.stringify({ fields: { ep: { stringValue: ep }, h: { integerValue: String(h) } } }) }); },
  // everything of this phone's: the entry, then the random number itself (Google may refuse that one when it is old; with the entry gone it points to nothing)
  async del(uid, id) { await this.call(this.doc(uid), { method: "DELETE", headers: { Authorization: "Bearer " + id } });
    await this.call("https://identitytoolkit.googleapis.com/v1/accounts:delete?key=" + JHA_FB.key, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: id }) }).catch(() => {}); },
  // the phone's own notification address
  async sub(key) { const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((ok, no) => setTimeout(no, 10000, new Error("not ready")))]); let s = await reg.pushManager.getSubscription();
    if (s && key && s.options && s.options.applicationServerKey && String(new Uint8Array(s.options.applicationServerKey)) !== String(jhaKeyBytes(key))) { await s.unsubscribe(); s = null; }   // the site's key was changed
    if (!s && key) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: jhaKeyBytes(key) }); return s ? s.endpoint : ""; },
  async unsub() { const reg = await navigator.serviceWorker.getRegistration(); const s = reg && await reg.pushManager.getSubscription(); if (s) await s.unsubscribe(); },
  ask: () => Notification.requestPermission()
};
const jhaNet = () => typeof window !== "undefined" && window.JHA_FAKE ? window.JHA_FAKE : JHA_NET;

function jhaSite() {                 // is the alert set up on our side yet? asked once, when Alerts is opened (or when a phone that has it on starts)
  if (JHA_ASKED || typeof fetch === "undefined") return JHA_ASKED || Promise.resolve("");
  JHA_ASKED = fetch(JOBHUB_URL + "jobs/alert.json?v=" + today()).then(r => r.ok ? r.json() : r.status === 404 ? { key: "" } : Promise.reject(new Error("HTTP " + r.status))).then(j => {
    JHA_SITE = j && /^[A-Za-z0-9_-]{87}$/.test(String(j.key || "")) ? j.key : ""; if (JHA_SITE && !jhaOn() && JH_OPEN && JH_TAB === "alerts") showJh(); return JHA_SITE; }).catch(() => { JHA_ASKED = null; return ""; });   // no signal: asked again next time
  return JHA_ASKED;
}
// On, off, renew and delete never run at the same time, also with Job Hub open twice: each one waits for its turn.
let JHA_Q = Promise.resolve();
const jhaLock = f => typeof navigator !== "undefined" && navigator.locks ? navigator.locks.request("jobhub-alert", f) : (JHA_Q = JHA_Q.then(f, f));
async function jhaTurnOn() {
  if (JHA_BUSY) return; JHA_BUSY = "on"; showJh(); const N = jhaNet();
  try {
    const p = await N.ask(); if (p !== "granted") { toast(p === "denied" ? "Notifications are off for Job Hub - allow them in your phone's settings first" : "The alert needs your yes to notifications - flip the switch to try again"); return; }
    await jhaLock(async () => { if (jhaState()) return; let made = null;     // "return": switched on in the other window meanwhile
      try { const ep = await N.sub(JHA_SITE); if (!ep) throw new Error("no address");
        made = await N.join(); jhaLeft(made);                    // first on the "to delete" list: closed halfway, it is cleaned up at the next start (once it's on, jhaSweep takes it off)
        const h = jhaHourUtc(); await N.put(made.uid, made.id, ep, h); await jmBoxSet("me", jhaProfile()); JHA_WIPED = false;
        jhaStore({ uid: made.uid, rt: made.rt, ep, h, at: Date.now() }); if (!jhaState()) throw new Error("phone storage is full");
      } catch (e) { jhaStore(null); await N.unsub().catch(() => {}); await jmBoxWipe();
        if (made) await N.del(made.uid, made.id).then(() => jhaGoneSet(jhaGone().filter(y => y.uid !== made.uid))).catch(() => {}); throw e; } });
    toast("🔔 Morning alert is on");
  } catch (e) { toast("Couldn't turn the alert on - check your connection and try again"); }
  finally { JHA_BUSY = ""; if (JH_OPEN && JH_TAB === "alerts") showJh(); jhaSweep(); }
}
async function jhaTurnOff(quiet) {
  if (JHA_BUSY) return; const x = jhaState(), N = jhaNet(); JHA_BUSY = "off"; if (x) jhaLeft(x); jhaStore(null); JHA_LAST = ""; JHA_TOLD = [];
  try { await jhaLock(async () => { if (jhaState()) return; await N.unsub().catch(() => {}); await jmBoxWipe(); });   // the phone stops first: from here nothing can arrive any more
  } finally { JHA_BUSY = ""; const left = await jhaSweep(); if (!quiet) toast(left ? "Morning alert is off. Our side deletes your phone's address as soon as you're online" : "Morning alert is off"); if (JH_OPEN && JH_TAB === "alerts") showJh(); }
}
// What our side still has to delete: the entry and its random number wait here until the phone is online, so "off" always ends in "deleted".
const JHA_GONE = "jobhub.alert.del";
const jhaGone = () => { try { const l = JSON.parse(localStorage.getItem(JHA_GONE) || "[]"); return Array.isArray(l) ? l.filter(x => x && typeof x.uid === "string" && typeof x.rt === "string").slice(-5) : []; } catch (e) { return []; } };
function jhaGoneSet(l) { try { if (l.length) localStorage.setItem(JHA_GONE, JSON.stringify(l)); else localStorage.removeItem(JHA_GONE); } catch (e) { /* storage full or blocked */ } }
function jhaLeft(x) { jhaGoneSet([...jhaGone().filter(y => y.uid !== x.uid), { uid: x.uid, rt: x.rt }]); }
function jhaSweep() {                // -> how many are still waiting
  if (!jhaGone().length) return Promise.resolve(0);
  return jhaLock(async () => { const N = jhaNet();
    for (const x of jhaGone()) { let ok = (jhaState() || {}).uid === x.uid;      // it's the one in use: not to delete after all
      if (!ok) { let id = ""; try { id = await N.token(x.rt); } catch (e) { ok = /HTTP 400/.test(String(e && e.message)); }   // 400 = that random number doesn't exist any more
        if (id) ok = await N.del(x.uid, id).then(() => true, () => false); }
      if (ok) jhaGoneSet(jhaGone().filter(y => y.uid !== x.uid)); }
    return jhaGone().length; }).catch(() => jhaGone().length);
}
// Keeps the phone's own copy of the settings fresh (every time the app draws Home), and the address and hour if the phone changed them.
function jhaKeep() {
  if (typeof MODE === "undefined" || MODE !== "job" || JHA_BUSY) return; const x = jhaState();
  if (!x) { if (!JHA_WIPED) { JHA_WIPED = true; jhaSweep(); if (typeof indexedDB !== "undefined" && indexedDB.databases) indexedDB.databases().then(l => { if (!jhaState() && !JHA_BUSY && l.some(d => d.name === JM_BOX)) jhaTurnOff(true); }).catch(() => {}); } return; }
  if (!jhSet() || jhPaused()) { jhaTurnOff(true); return; }          // Erase everything, a fresh start, or the free month over: no alert without the app behind it
  clearTimeout(JHA_T); JHA_T = setTimeout(async () => {
    if (!jhaState() || !jhSet() || JHA_BUSY) return; const P = jhaProfile(); let first = false;
    try { await jhaLock(async () => {
        if (!JH_FEED) { const old = await jmBoxGet("me"); if (old && typeof old.rt === "string") P.rt = old.rt; }      // no list yet (no signal): the skill words from last time stay
        const s = JSON.stringify(P); if (s === JHA_LAST || !jhaState()) return;
        await jmBoxSet("me", P); first = !JHA_LAST; JHA_LAST = s; });
      if (first) await jhaRenew(); } catch (e) { /* next time */ }
  }, 1500);
}
async function jhaRenew() {          // once each time the app opens. Turned off while this waits: "off" is next in line and takes back what this did
  if (typeof Notification !== "undefined" && Notification.permission === "denied") { if (jhaState()) jhaTurnOff(true); return; }
  const key = await jhaSite(), N = jhaNet();
  await jhaLock(async () => { const x = jhaState(), on = () => (jhaState() || {}).uid === (x || {}).uid; if (!x) return;
    const ep = await N.sub(key), h = jhaHourUtc(); if (!on() || !ep || (ep === x.ep && h === x.h && Date.now() - (Number(x.at) || 0) < 6 * 864e5)) return;   // a lost address is asked for again here; once a week it's put again, in case our side dropped it
    const id = await N.token(x.rt); if (!on()) return; await N.put(x.uid, id, ep, h); if (on()) jhaStore({ ...x, ep, h, at: Date.now() }); });
}
if (typeof window !== "undefined") window.addEventListener("online", () => { if (typeof MODE !== "undefined" && MODE === "job" && jhaGone().length) jhaSweep(); });

// ------------------------------------------------------------ the switch on Smart Alerts
function jhaHtml() {
  if (!JHA_ASKED) jhaSite(); const on = jhaOn(); if (!on && !JHA_SITE) return "";
  const ios = typeof navigator !== "undefined" && /iPhone|iPad|iPod/.test(navigator.userAgent || "");
  if (!on && !jhaCan()) return ios ? `<p class="fine">Morning alerts on an iPhone need iOS 16.4 or newer, with Job Hub added to your home screen and opened from there.</p>` : "";
  return `<label class="jh-mon jh-morn">${jhIco("bell", "jh-monic")}<span class="grow"><b>Morning Alert</b><small>${JHA_BUSY === "on" ? "Turning it on…" : on ? "On. One line each morning: how many new jobs fit you." : "One line on your phone each morning: how many new jobs fit you, even when Job Hub is closed."}</small></span><input type="checkbox" class="jh-switch" data-jhalert="1" ${on || JHA_BUSY === "on" ? "checked" : ""} ${JHA_BUSY ? "disabled" : ""} aria-label="Morning alert"></label>
    <p class="fine">Private: your phone does the matching. Our side only tells it the list is ready. It keeps your phone's notification address and the hour, never your name or your search, and deletes them when you turn this off. On a morning with nothing new you get one quiet line: phones don't let an app stay silent.</p>`;
}
if (typeof document !== "undefined") document.addEventListener("change", e => { const t = e.target; if (typeof MODE === "undefined" || MODE !== "job" || !t || !t.dataset || !t.dataset.jhalert) return; if (t.checked) jhaTurnOn(); else jhaTurnOff(); });
// Tapping the alert opens Smart Alerts: the worker opens Job Hub with ?alerts=1, or tells the open one.
// The jobs it counted are the ones shown first there, whatever day they were posted.
let JHA_TOLD = [], JHA_TOLDAY = "";
const jhaTold = () => JHA_TOLD, jhaToldToday = () => JHA_TOLDAY === today() ? JHA_TOLD : [];   // left open overnight: yesterday's are not this morning's
async function jhaOpen() {
  if (typeof MODE === "undefined" || MODE !== "job" || !jhSet() || jhPaused()) return;
  try { JHA_TOLD = jhaOn() ? (await jmBoxGet("last") || []).filter(x => typeof x === "string").slice(0, 12) : []; } catch (e) { JHA_TOLD = []; }
  JHA_TOLDAY = today(); JH_STACK = []; jhReset(); showJh("alerts", false); jhNavEnsure();
  jhStale(); if (typeof jdKeep === "function") jdKeep();           // 12/21 yesterday's list still open: get today's. Then Done for you starts the letter for the best one (jobdone.js)
}
if (typeof window !== "undefined" && typeof MODE !== "undefined" && MODE === "job") {
  if (/[?&]alerts=1(&|$)/.test(location.search)) { try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) { /* fine */ } window.addEventListener("load", () => setTimeout(jhaOpen, 80)); }
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener("message", e => { if (e.data && e.data.jh === "alerts") jhaOpen(); });
}
