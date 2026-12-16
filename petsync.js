/* SAVE AS: petsync.js · LOCATION: C:/MarvelApps/dayhub/petsync.js
 * 11/28 (Scott: "Yes, build it") - PET HUB FAMILY CARE TEAM: who fed, walked and gave medicine, across the family's phones, no doubles.
 * It rides on Family Hub's sharing (familysync.js). A phone in a shared Family Hub family has localStorage "familyhub.sync" = { fid, uid, ... }.
 * Pet Hub and Family Hub are the same site, so this reads that key and opens Firebase with Family Hub's own config and app name
 * ("familyhub"): the same anonymous sign-in, already a member of the family. It never signs in on its own. No new server, no new Firestore
 * rules (any member may read and write families/{fid}/all/{part}: docs/hub_improvement/familyhub/firestore.rules), no Analytics. The
 * Firebase code loads only while this phone's switch is on. The switch is per phone: localStorage "pethub.sync" (never in the backup).
 * Family Hub listens only to its own parts, so these two never reach it:
 *   families/{fid}/all/pethub           pet~<petId> = name, species, colour, breed, sex, markings, birthday (or estimated), Gotcha Day, the
 *                                       Rainbow Bridge day, the routine (care items) and the medicines (with the pill count's base: left + lat).
 *                                       Never photos, memories, papers, the passport, weights or vet notes: those stay on each phone.
 *   families/{fid}/all/pethub-YYYY-MM   care~<petId>|<day>|<careId>@<time> = { by, u, at, n } for each tick ("7:30" is written "7h30")
 *                                       given~<petId>|<medId>|<eventId> = { by, u, at, dose, st } for each dose (eventId = day-time-random;
 *                                       st "skipped" for a Skip). by = this phone's family member name (families/{fid}.members[uid].n).
 * Each record is written whole (mergeFields); the same thing changed on two phones: the newer one wins. What this phone last agreed on is
 * kept as short fingerprints (PTS.shadow), like familysync, with the same "a part suddenly lost most of its records" guard.
 * NO DOUBLES: a tick or a dose already done by someone on the team shows "Done by Mom · 7:10 AM" on every phone; doing it again asks first.
 * THE PILL COUNT: a medicine travels with a base count and the moment it was taken (left, lat). Every phone shows base minus the doses
 * given since, each dose event counted once by its id, so the count matches on every phone. At the start of a month the base moves up to
 * the month's start, so a count only ever needs this month's and last month's documents (the two listened to, with the pets document).
 * Offline or refused: everything still works on the phone and goes up when it's back online ("Not shared yet"); nothing ever blocks the
 * owner. Turning it off stops sending and listening; everything already on the phone stays.
 * Loaded after ui.js (it adds the Care Team box to ⚙ Settings). Tests: tests/test_pet_team.py (window.PTS_FAKE = a fake Firestore).
 * Every top-level name is pts / PTS.
 */
"use strict";
const PTS_CONFIG = { apiKey: "AIzaSyCnLXutctuOrDHc2fKuy6c0rdOmUR62e7Y", authDomain: "day-hub-510322.firebaseapp.com", projectId: "day-hub-510322",
  storageBucket: "day-hub-510322.firebasestorage.app", messagingSenderId: "750311262064", appId: "1:750311262064:web:d3119089f8c4249f77f1b5" };   // Family Hub's (familysync.js FHS_CONFIG): public IDs, no Analytics
const PTS_SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
const PTS_KEY = "pethub.sync", PTS_FKEY = "familyhub.sync", PTS_PART = "pethub";
const PTS_OKID = /^[\w-]{1,64}$/;
let PTS = ptsLoad();            // { on, fid, uid, shadow, log, stamp, sv, me, seed } - this phone's own Care Team state
let PTS_NET0 = null, PTS_REMOTE = {}, PTS_GOT = new Set(), PTS_LIVE = [], PTS_UNSUB = [], PTS_T = 0, PTS_RUN = false, PTS_AGAIN = false, PTS_RETRY = 0;
let PTS_STATE = "off", PTS_ERR = "", PTS_LAST = 0, PTS_FAM = null, PTS_ASK = null, PTS_PEND = false, PTS_DIRTY = false, PTS_SAVE0 = null;
let PTS_DROPPED = [];   // 11/28 pets taken off the Care Team on another phone during this pass (for one note)

function ptsLoad() {
  try { const x = JSON.parse(localStorage.getItem(PTS_KEY) || "null");
    if (!x || typeof x !== "object" || typeof x.fid !== "string" || typeof x.uid !== "string") return null;
    ["shadow", "log", "stamp"].forEach(k => { if (!x[k] || typeof x[k] !== "object" || Array.isArray(x[k])) x[k] = {}; }); return x;
  } catch (e) { return null; }
}
function ptsStore() { try { if (PTS) localStorage.setItem(PTS_KEY, JSON.stringify(PTS)); else localStorage.removeItem(PTS_KEY); } catch (e) { /* storage full or blocked */ } }
// The family this phone shares with in Family Hub (null = not in a shared family).
function ptsFamily() {
  try { const x = JSON.parse(localStorage.getItem(PTS_FKEY) || "null");
    return x && typeof x === "object" && typeof x.fid === "string" && PTS_OKID.test(x.fid) && typeof x.uid === "string" && x.uid ? { fid: x.fid, uid: x.uid } : null;
  } catch (e) { return null; }
}
const ptsOn = () => { if (!PTS || !PTS.on) return false; const F = ptsFamily(); return !!F && F.fid === PTS.fid && F.uid === PTS.uid; };
const ptsSaveLocal = () => { if (PTS_SAVE0) PTS_SAVE0(); else saveLocal(); };   // keeps the phone's copy without starting another round

// ------------------------------------------------------------ the one place that talks to Firebase (tests put a fake in window.PTS_FAKE)
function ptsNet() {
  if (typeof window !== "undefined" && window.PTS_FAKE) return window.PTS_FAKE;
  if (PTS_NET0) return PTS_NET0;
  const load = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = PTS_SDK + src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error("offline")); }; document.head.appendChild(s); });
  let app, db, auth, ready = null;
  const ref = p => db.doc(p), val = v => v === null ? firebase.firestore.FieldValue.delete() : v;
  PTS_NET0 = {
    async start() {
      if (!ready) ready = (async () => {
        if (!window.firebase) await load("firebase-app-compat.js");
        if (!firebase.auth) await load("firebase-auth-compat.js");
        if (!firebase.firestore) await load("firebase-firestore-compat.js");
        const emu = window.PTS_EMU && typeof window.PTS_EMU === "object" ? window.PTS_EMU : null;   // tests only: Firebase's local emulator
        app = firebase.apps.find(a => a.name === "familyhub") || firebase.initializeApp(emu ? { ...PTS_CONFIG, projectId: emu.project, apiKey: "emulator" } : PTS_CONFIG, "familyhub");
        auth = app.auth(); db = app.firestore(); try { db.settings({ ignoreUndefinedProperties: true }); } catch (e) { /* already set */ }
        if (emu) { auth.useEmulator("http://127.0.0.1:9099"); db.useEmulator("127.0.0.1", 8085); }
        await new Promise(r => { const u = auth.onAuthStateChanged(() => { u(); r(); }); });
      })();
      try { await ready; } catch (e) { ready = null; throw e; }
      if (!auth.currentUser) { const e = new Error("not signed in"); e.code = "nosignin"; throw e; }   // Family Hub's own sign-in, or nothing
      return { uid: auth.currentUser.uid };
    },
    // Only the server's answers count (offline, the SDK would answer "no such document" from its empty cache).
    listen: (p, cb, bad) => ref(p).onSnapshot({ includeMetadataChanges: true }, s => { if (s.metadata && s.metadata.fromCache) return; cb(s.exists ? s.data() : null); }, e => { if (bad) bad(e); }),
    get: async p => { const s = await ref(p).get({ source: "server" }); return s.exists ? s.data() : null; },
    patch: (p, ch) => { const r = {}, f = []; Object.keys(ch).forEach(k => { r[k] = val(ch[k]); f.push(new firebase.firestore.FieldPath("r", k)); }); return ref(p).set({ r }, { mergeFields: f }); }
  };
  return PTS_NET0;
}

// ------------------------------------------------------------ fingerprints (the same record always gives the same text, whatever the key order)
const ptsJson = v => Array.isArray(v) ? `[${v.map(ptsJson).join(",")}]` : v && typeof v === "object"
  ? `{${Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => JSON.stringify(k) + ":" + ptsJson(v[k])).join(",")}}` : JSON.stringify(v === undefined ? null : v);
const ptsHash = v => { const s = ptsJson(v); let a = 0x811c9dc5, b = 0x9747b28c ^ s.length;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 2246822519); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
const ptsFp = (k, v) => ptsHash(k.startsWith("pet~") ? { ...v, at: undefined } : v);     // a pet's "at" is only its edit time, not its content

// ------------------------------------------------------------ names of things: months, times, record keys
const ptsMon = day => `${PTS_PART}-${day.slice(0, 7)}`;
const ptsMonStart = ym => { const [y, m] = ym.split("-").map(Number); return new Date(y, m - 1, 1).getTime(); };
const ptsWin = () => [today().slice(0, 7), prevMonthKey()];                                 // this month and last month
const ptsTmE = tm => tm ? String(tm).replace(":", "h") : "";
const ptsTmD = s => s ? String(s).replace("h", ":") : "";
const ptsCareKey = (petId, day, careKey) => { const [cid, tm] = String(careKey).split("|"); return `care~${petId}|${day}|${cid}@${ptsTmE(tm || "")}`; };
// What a record's name says (anything that isn't one of ours, or carries an id or a date that isn't one, is null and never used).
function ptsParse(k) {
  const i = String(k).indexOf("~"); if (i < 1) return null;
  const kind = k.slice(0, i), rest = k.slice(i + 1), ok = x => typeof x === "string" && PTS_OKID.test(x);
  if (kind === "pet") return ok(rest) ? { kind, pet: rest, part: PTS_PART } : null;
  const a = rest.split("|"); if (a.length !== 3 || !ok(a[0])) return null;
  if (kind === "care") { const b = a[2].split("@"); if (b.length !== 2 || !ok(b[0]) || !ptIsD(a[1]) || !(b[1] === "" || /^\d{1,2}h\d{2}$/.test(b[1]))) return null;
    const tm = ptsTmD(b[1]); return { kind, pet: a[0], day: a[1], cid: b[0], tm, slot: `${b[0]}|${tm}`, part: ptsMon(a[1]) }; }
  if (kind === "given") { const m = /^(\d{4})(\d{2})(\d{2})-(\d{1,2}h\d{2}|x)-[a-z0-9]{1,16}$/.exec(a[2]); if (!m || !ok(a[1])) return null;
    const day = `${m[1]}-${m[2]}-${m[3]}`; if (!ptIsD(day)) return null;
    return { kind, pet: a[0], med: a[1], eid: a[2], day, tm: m[4] === "x" ? "" : ptsTmD(m[4]), part: ptsMon(day) }; }
  return null;
}

// ------------------------------------------------------------ this phone -> records
const ptsStr = v => typeof v === "string" ? v : "";
const ptsHasBase = m => !!m && typeof m.sb === "number" && isFinite(m.sb) && +m.sat > 0;
const ptsPer = m => Math.max(1, Math.floor(ptNum(m && m.per)) || 1);
function ptsPetRec(p, P) {
  return { name: ptsStr(p.name), species: ptsStr(p.species), color: ptsStr(p.color), breed: ptsStr(p.breed), sex: ptsStr(p.sex), look: ptsStr(p.look),
    bday: ptsStr(p.bday), est: !!p.est, gotcha: ptsStr(p.gotcha), passed: ptsStr(p.passed),
    world: typeof ptWorldClean === "function" ? ptWorldClean(p.world) : undefined,   // 12/05 My Pet's World (none = left out, so older records hash the same)
    about: p.aboutOn === true || p.size || p.play || p.favs ? { size: p.size || "", play: p.play || "", favs: p.favs || {} } : undefined,   // 12/11 Spoil My Pet (allergies stay on this phone);
    // never had any = left out (older records hash the same); had some = always sent, so clearing the last one reaches the family (reviewer 12/11)
    care: P.care.filter(c => c.pet === p.id && PTS_OKID.test(String(c.id))).map(c => ({ id: c.id, kind: ptsStr(c.kind), title: ptsStr(c.title), every: ptsStr(c.every) || "daily",
      times: (c.times || []).slice(), dow: +c.dow || 0, dom: +c.dom || 1, from: ptsStr(c.from), off: !!c.off })),
    meds: P.meds.filter(m => m.pet === p.id && PTS_OKID.test(String(m.id))).map(m => ({ id: m.id, name: ptsStr(m.name), dose: ptsStr(m.dose), times: (m.times || []).slice(), per: ptsPer(m),
      start: ptsStr(m.start), end: ptsStr(m.end), off: !!m.off, left: ptsHasBase(m) ? m.sb : "", lat: ptsHasBase(m) ? +m.sat : 0 })) };
}
// A medicine with a count gets its base the first time it is shared: today's count, from now.
function ptsPrep() {
  let ch = false;
  pt().meds.forEach(m => { const has = m.left !== "" && m.left != null;
    if (has && !ptsHasBase(m)) { m.sb = Math.max(0, Math.floor(ptNum(m.left))); m.sat = Date.now(); ch = true; }
    else if (!has && (m.sb !== undefined || m.sat !== undefined)) { delete m.sb; delete m.sat; ch = true; } });
  return ch;
}
function ptsExport() {
  const P = pt(), out = {}, win = new Set(ptsWin().map(ptsMonPart)), seen = new Set();
  P.pets.forEach(p => { if (!PTS_OKID.test(String(p.id)) || p.teamOff) return;   // 11/28 a pet taken off the Care Team isn't sent
    const k = "pet~" + p.id, rec = ptsPetRec(p, P), h = ptsFp(k, rec);
    let st = PTS.stamp[k]; if (!Array.isArray(st) || st[0] !== h) st = PTS.stamp[k] = [h, Date.now()];   // changed here: stamped now (newer wins)
    rec.at = +st[1] || 0; out[k] = [PTS_PART, rec]; seen.add(k); });
  Object.keys(PTS.stamp).forEach(k => { if (!seen.has(k)) delete PTS.stamp[k]; });
  Object.entries(PTS.log).forEach(([k, v]) => { const x = ptsParse(k); if (x && x.kind !== "pet" && win.has(x.part) && v && typeof v === "object") out[k] = [x.part, v]; });
  return out;
}
const ptsMonPart = ym => `${PTS_PART}-${ym}`;
// Older months leave this phone's list (never deleted on the server): the count has moved past them.
function ptsPrune() {
  const win = new Set(ptsWin().map(ptsMonPart)), drop = k => { const x = ptsParse(k); return !x || (x.kind !== "pet" && !win.has(x.part)); };
  Object.keys(PTS.log).forEach(k => { if (drop(k) || !PTS.log[k] || typeof PTS.log[k] !== "object") delete PTS.log[k]; });
  Object.keys(PTS.shadow).forEach(k => { const s = PTS.shadow[k]; if (drop(k) || !Array.isArray(s) || typeof s[0] !== "string" || typeof s[1] !== "string") delete PTS.shadow[k]; });
}

// ------------------------------------------------------------ records -> this phone
function ptsRemoteFlat() {
  const out = {}, pre = `families/${PTS.fid}/all/`;
  Object.entries(PTS_REMOTE).forEach(([path, d]) => { if (!d || !d.r || typeof d.r !== "object") return; const part = path.slice(pre.length);
    Object.entries(d.r).forEach(([k, v]) => { const x = ptsParse(k); if (x && x.part === part && v && typeof v === "object" && !Array.isArray(v)) out[k] = [part, v]; }); });
  return out;
}
// A pet from another phone (or changed there): its shared details, routine and medicines. What never travels stays as it is here.
function ptsTakePet(id, v) {
  const P = pt(), s = (x, n) => typeof x === "string" ? x.trim().slice(0, n) : "", ok = x => typeof x === "string" && PTS_OKID.test(x);
  const int = (x, lo, hi, d) => { const n = Math.floor(Number(x)); return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
  let p = ptPet(id); if (!p) { p = { id, photo: "", added: today() }; P.pets.push(p); }
  p.name = s(v.name, 30) || p.name || "Pet"; p.species = PT_SPECIES.some(x => x[0] === v.species) ? v.species : "other";
  if (/^#[0-9a-f]{6}$/i.test(String(v.color || ""))) p.color = v.color;
  p.breed = s(v.breed, 40); p.sex = ["m", "f"].includes(v.sex) ? v.sex : ""; p.look = s(v.look, 40);
  p.bday = ptIsD(v.bday) ? v.bday : ""; p.est = !!v.est; p.gotcha = ptIsD(v.gotcha) ? v.gotcha : ""; p.passed = ptIsD(v.passed) ? v.passed : "";
  if (v.world && typeof ptWorldClean === "function") { const w = ptWorldClean(v.world); if (w) p.world = w; }   // 12/05 - a phone without worlds yet sends none: ours stays
  if (v.about && typeof v.about === "object" && typeof ptAboutClean === "function") { p.size = v.about.size; p.play = v.about.play; p.favs = v.about.favs; ptAboutClean(p); p.aboutOn = true; }   // 12/11 - none sent: ours stays
  const care = (Array.isArray(v.care) ? v.care : []).filter(c => c && typeof c === "object" && ok(c.id)).slice(0, 80);
  P.care = P.care.filter(c => c.pet !== id).concat(care.map(c => { const o = { id: c.id, pet: id, kind: PT_CARE.some(k => k[0] === c.kind) ? c.kind : "other", title: s(c.title, 50) || "Care",
    every: PT_EVERY.some(e => e[0] === c.every) ? c.every : "daily", times: (Array.isArray(c.times) ? c.times : []).filter(ptIsT).slice(0, 8),
    dow: int(c.dow, 0, 6, 0), dom: int(c.dom, 1, 31, 1), from: ptIsD(c.from) ? c.from : "" }; if (c.off) o.off = true; return o; }));
  const old = new Map(P.meds.filter(m => m.pet === id).map(m => [m.id, m]));
  const meds = (Array.isArray(v.meds) ? v.meds : []).filter(m => m && typeof m === "object" && ok(m.id)).slice(0, 40);
  P.meds = P.meds.filter(m => m.pet !== id).concat(meds.map(m => {
    const o = old.get(m.id), base = m.left === "" || m.left == null || !isFinite(Number(m.left)) ? "" : int(m.left, 0, 99999, 0);
    const x = { ...(o || {}), id: m.id, pet: id, name: s(m.name, 50) || "Medicine", dose: s(m.dose, 60), times: (Array.isArray(m.times) ? m.times : []).filter(ptIsT).slice(0, 8),
      per: int(m.per, 1, 99, 1), start: ptIsD(m.start) ? m.start : "", end: ptIsD(m.end) ? m.end : "" };
    if (m.off) x.off = true; else delete x.off;
    if (base === "") { x.left = ""; delete x.sb; delete x.sat; }
    else { x.sb = base; x.sat = Math.max(1, Number(m.lat) || 1); if (!o || o.left === "" || o.left == null) x.left = base; }   // the count itself: ptsCounts
    return x; }));
}
// Removed on another phone ("Remove this pet"): 11/28 review - it only leaves the CARE TEAM here. The pet stays on this phone with its
// photos, memories, papers and health records: those never left this phone, so deleting them because of a tap on another phone would lose
// them for good. A note says so; "Share again" in the Care Team card puts it back on the team; "Remove this pet" here removes it here.
function ptsDropPet(id) {
  const p = ptPet(id); if (!p || p.teamOff) return;
  p.teamOff = Date.now(); PTS_DROPPED.push(String(p.name || "A pet"));
}
// The doses logged for one medicine time on one day, oldest first.
function ptsEvents(med, day, tm, log) {
  const out = []; Object.entries(log || PTS.log).forEach(([k, v]) => { if (!k.startsWith("given~") || !v) return; const x = ptsParse(k);
    if (x && x.med === med && x.day === day && x.tm === tm) out.push({ k, v, x }); });
  return out.sort((a, b) => (+a.v.at || 0) - (+b.v.at || 0));
}
// One dose time's state on this phone, from the team's log: given if anyone gave it, skipped if all anyone did was skip.
function ptsSlot(med, day, tm) {
  const P = pt(), ev = ptsEvents(med, day, tm), k = `${med}|${tm}`, st = ev.some(e => e.v.st !== "skipped") ? "taken" : ev.length ? "skipped" : "";
  if (st) (P.doses[day] = P.doses[day] || {})[k] = st; else if (P.doses[day]) delete P.doses[day][k];
}
function ptsTake(merged, got, gone) {
  const P = pt(), slots = new Set();
  setTimeout(() => { if (!PTS_DROPPED.length) return; const n = PTS_DROPPED.join(", "); PTS_DROPPED = [];
    if (typeof toast === "function") toast(`${n} came off the Care Team on another phone - still here on this phone, with every photo`); }, 0);
  gone.forEach(k => { const x = ptsParse(k); if (!x) return;
    if (x.kind === "pet") ptsDropPet(x.pet);
    else if (x.kind === "care") { if (P.done[x.day]) delete P.done[x.day][x.slot]; }
    else slots.add(`${x.day}|${x.med}|${x.tm}`); });
  got.forEach(k => { const x = ptsParse(k), v = merged[k] && merged[k][1]; if (!x || !v) return;
    if (x.kind === "pet") { ptsTakePet(x.pet, v); PTS.stamp[k] = [ptsFp(k, v), +v.at || 0]; }     // carries the other phone's edit time from now on
    else if (x.kind === "care") (P.done[x.day] = P.done[x.day] || {})[x.slot] = 1;
    else slots.add(`${x.day}|${x.med}|${x.tm}`); });
  slots.forEach(s => { const [day, med, tm] = s.split("|"); ptsSlot(med, day, tm); });
  if (P.pets.length && !P.setup) P.setup = true;                                    // a new phone's first pets came from the family
  pt();                                                                              // re-check what arrived, once
}

// ------------------------------------------------------------ the pill count: base - the doses given since, each counted once
function ptsLeft(m, log) {
  if (!ptsHasBase(m) || +m.sat < ptsMonStart(prevMonthKey())) return null;          // older than the two months this phone keeps: left as it is
  const pre = `given~${m.pet}|${m.id}|`; let n = 0;
  Object.entries(log || PTS.log).forEach(([k, v]) => { if (k.startsWith(pre) && v && v.st !== "skipped" && +v.at > +m.sat) n++; });
  return Math.max(0, m.sb - n * ptsPer(m));
}
function ptsCounts() { let ch = false; pt().meds.forEach(m => { const n = ptsLeft(m); if (n != null && n !== m.left) { m.left = n; ch = true; } }); return ch; }
// A new month: each base moves up to the month's start (every phone works out the same number), so last month can be let go next month.
function ptsRebase(meds, log, now) {
  const t = now || Date.now(), d = new Date(t), start = new Date(d.getFullYear(), d.getMonth(), 1).getTime(), from = new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime();
  let ch = false;
  (meds || pt().meds).forEach(m => {
    if (!ptsHasBase(m) || +m.sat >= start - 1) return;
    if (+m.sat < from) { m.sb = Math.max(0, Math.floor(ptNum(m.left))); m.sat = t; ch = true; return; }   // nobody opened Pet Hub for a month: this phone's count, from now
    const pre = `given~${m.pet}|${m.id}|`; let n = 0;
    Object.entries(log || PTS.log).forEach(([k, v]) => { if (k.startsWith(pre) && v && v.st !== "skipped" && +v.at > +m.sat && +v.at <= start - 1) n++; });
    m.sb = Math.max(0, m.sb - n * ptsPer(m)); m.sat = start - 1; ch = true; });
  return ch;
}

// ------------------------------------------------------------ the merge: this phone's copy, the server's, and what both last agreed on
function ptsSoon(ms) { if (!ptsOn()) return; clearTimeout(PTS_T); PTS_T = setTimeout(ptsSync, ms == null ? 500 : ms); }
async function ptsSync() {
  if (!ptsOn()) return;
  if (PTS_RUN) { PTS_AGAIN = true; return; }
  if (!PTS_FAM || !PTS_LIVE.length || PTS_LIVE.some(p => !PTS_GOT.has(p))) return;   // wait for every document's first answer from the server
  if (ptsWant().join() !== PTS_LIVE.join()) { ptsParts(true); return; }             // a new month: listen to it first
  PTS_RUN = true; const run = PTS;
  try {
    const P = pt(), pre = `families/${PTS.fid}/all/`;
    // A copy of the pets that didn't come from sharing (a backup restored, Undo, Erase): never read as "everything since was deleted".
    if (P.tsid !== PTS.fid || (+P.tsv || 0) < (+PTS.sv || 0)) PTS.shadow = {};
    let changed = ptsPrep();
    ptsPrune();
    const local = ptsExport(), remote = ptsRemoteFlat(), sh = PTS.shadow, sh2 = {}, merged = {}, writes = {}, got = [], gone = [];
    // A part that suddenly lost most of what it had (or every pet) deletes nothing here; this phone puts it back.
    const had = {}, has = {};
    Object.keys(sh).forEach(k => { const pa = sh[k][0]; had[pa] = (had[pa] || 0) + 1; if (remote[k]) has[pa] = (has[pa] || 0) + 1; });
    const suspect = new Set(Object.keys(had).filter(pa => (had[pa] >= 8 && (has[pa] || 0) < had[pa] * .5) || (pa === PTS_PART && had[pa] >= 2 && !has[pa])));
    const w8 = (pa, k, v) => { (writes[pa] = writes[pa] || {})[k] = v; };
    new Set([...Object.keys(local), ...Object.keys(remote), ...Object.keys(sh)]).forEach(k => {
      const l = local[k], r = remote[k], s = Array.isArray(sh[k]) ? sh[k] : null, pa = (l || r || s)[0];
      const lh = l ? ptsFp(k, l[1]) : "", rh = r ? ptsFp(k, r[1]) : "", sH = s ? s[1] : "";
      let w;
      if (r && rh !== sH) w = l && lh !== sH && lh !== rh && (+l[1].at || 0) > (+r[1].at || 0) ? l : r;    // changed on another phone: the newer one wins
      else if (!r && s) w = (l && lh !== sH) || (l && suspect.has(pa)) ? l : null;                        // deleted on another phone (unless changed here since)
      else w = l || null;                                                                                   // new here, or only changed here
      if (w) {
        merged[k] = w; sh2[k] = [pa, w === l ? lh : rh];
        if (!r || (w === l && lh !== rh)) w8(pa, k, w[1]);
        if (w !== l && (!l || lh !== rh)) got.push(k);
      } else { if (r) w8(pa, k, null); if (l) gone.push(k); }
    });
    // The log first (a tap while the writes below are on their way lands in this new log), then what changed on this phone.
    PTS.log = {};
    Object.keys(merged).forEach(k => { if (!k.startsWith("pet~")) PTS.log[k] = merged[k][1]; });
    if (got.length || gone.length) { ptsTake(merged, got, gone); changed = true; }
    if (ptsCounts()) changed = true;
    if (changed || Object.keys(writes).length) { PTS.sv = (+PTS.sv || 0) + 1; P.tsv = PTS.sv; P.tsid = PTS.fid; ptsSaveLocal(); }
    ptsStore();
    if (got.length || gone.length) ptsPaint();
    const net = ptsNet(), failed = new Set();
    for (const part of Object.keys(writes)) {
      try { await net.patch(pre + part, writes[part]); }
      catch (e) { failed.add(part); if (/permission|denied/i.test(String(e && (e.code || e.message)))) throw e; PTS_ERR = String(e && (e.message || e)); }
    }
    if (!ptsOn() || PTS !== run) return;                                              // turned off meanwhile: nothing more to keep
    Object.keys(sh2).forEach(k => { if (failed.has(sh2[k][0])) delete sh2[k]; });    // what didn't go is tried again next time
    Object.keys(sh).forEach(k => { if (Array.isArray(sh[k]) && failed.has(sh[k][0])) sh2[k] = sh[k]; });
    PTS.shadow = sh2; ptsStore();
    if (!failed.size && ptsRebase()) { ptsCounts(); ptsSaveLocal(); ptsStore(); ptsSoon(50); }
    PTS_STATE = failed.size ? "offline" : "ok"; PTS_LAST = Date.now();
    if (failed.size) ptsSoon(30000); else { PTS_ERR = ""; PTS_PEND = false; }
  } catch (e) {
    if (PTS !== run || !ptsOn()) return;
    PTS_STATE = /permission|denied/i.test(String(e && (e.code || e.message))) ? "denied" : "offline"; PTS_ERR = String(e && (e.message || e)); ptsSoon(30000);
  } finally { PTS_RUN = false; if (PTS_AGAIN) { PTS_AGAIN = false; ptsSoon(50); } ptsPaintCard(); }
}
// Redraw after news from another phone - never under someone's fingers: while a box is being typed in, it waits; a half-filled
// Pet Hub form keeps its page (only Home behind it redraws).
function ptsPaint() {
  if (typeof document === "undefined") return;
  const a = document.activeElement, typing = a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.closest && a.closest("#ptSheet, #cards");
  if (typing) { a.addEventListener("blur", () => setTimeout(ptsPaint, 0), { once: true }); return; }
  if (!PT_OPEN) PTS_DIRTY = false;
  render(); if (PT_OPEN && !PTS_DIRTY) showPt();
  ptsPaintCard();
}

// ------------------------------------------------------------ listening: the family (names, still a member?), the pets, this + last month
function ptsWant() { const pre = `families/${PTS.fid}/all/`; return [pre + PTS_PART, ...ptsWin().map(m => pre + ptsMonPart(m))]; }
function ptsStop() { PTS_UNSUB.forEach(u => { try { u(); } catch (e) { /* gone */ } }); PTS_UNSUB = []; PTS_LIVE = []; PTS_GOT = new Set(); PTS_REMOTE = {}; clearTimeout(PTS_T); }
function ptsParts(force) {
  const want = ptsWant(); if (!force && want.join() === PTS_LIVE.join()) return;
  const net = ptsNet();
  PTS_UNSUB.splice(1).forEach(u => { try { u(); } catch (e) { /* gone */ } }); PTS_LIVE = want; PTS_GOT = new Set(); PTS_REMOTE = {};
  // A failed answer is never taken as "no pets": the merge waits for that document again (nothing is deleted meanwhile).
  want.forEach(p => PTS_UNSUB.push(net.listen(p, x => { if (!ptsOn() || !PTS_LIVE.includes(p)) return; PTS_REMOTE[p] = x; PTS_GOT.add(p); ptsSoon(120); },
    e => { if (!ptsOn() || !PTS_LIVE.includes(p)) return; PTS_GOT.delete(p); if (PTS_STATE !== "offline") { PTS_STATE = "offline"; PTS_ERR = String(e && (e.code || e.message)); ptsPaintCard(); } ptsRetry(); })));
}
let PTS_LGEN = 0;                                                                     // the newest ptsListen wins (a double tap, two "online" events)
async function ptsListen() {
  if (!ptsOn()) return;
  const gen = ++PTS_LGEN;
  ptsStop(); PTS_STATE = "starting"; ptsPaintCard();
  let me; try { me = await ptsNet().start(); }
  catch (e) { if (!ptsOn() || gen !== PTS_LGEN) return; PTS_STATE = e && e.code === "nosignin" ? "nosignin" : "offline"; PTS_ERR = String(e && (e.message || e)); if (PTS_STATE === "offline") ptsRetry(); ptsPaintCard(); return; }
  if (!ptsOn() || gen !== PTS_LGEN) return;
  if (me.uid !== PTS.uid) { PTS_STATE = "nosignin"; ptsPaintCard(); return; }       // a different sign-in than Family Hub's: not this family's phone
  const net = ptsNet(), famPath = `families/${PTS.fid}`;
  PTS_UNSUB.push(net.listen(famPath, d => {
    if (!ptsOn()) return;
    if (!d || !d.members || !d.members[PTS.uid]) { ptsGone(); return; }
    PTS_FAM = d; const mine = d.members[PTS.uid];
    if (mine && typeof mine.n === "string" && mine.n && PTS.me !== mine.n.slice(0, 30)) { PTS.me = mine.n.slice(0, 30); ptsStore(); }
    if (PTS.seed) ptsSeed();
    ptsParts(); ptsSoon(120); ptsPaintCard();
  }, e => { if (!ptsOn()) return; const denied = /permission|denied/i.test(String(e && (e.code || e.message)));
    if (denied && PTS_FAM) { ptsGone(); return; }                                    // was in the family, now turned away: Care Team stops here
    if (PTS_STATE !== (denied ? "denied" : "offline")) { PTS_STATE = denied ? "denied" : "offline"; PTS_ERR = String(e && (e.code || e.message)); ptsPaintCard(); }
    if (!denied) ptsRetry(); }));
}
function ptsRetry() { if (PTS_RETRY) return; PTS_RETRY = setTimeout(() => { PTS_RETRY = 0; if (ptsOn() && PTS_STATE !== "ok") ptsListen(); }, 30000); }
function ptsGone() {
  ptsStop(); if (PTS) { PTS.on = false; ptsStore(); } PTS_FAM = null; PTS_STATE = "removed"; ptsAskHide();
  toast("This phone isn't in the family's sharing any more. Your pets stay here."); render(); if (PT_OPEN) showPt(); ptsPaintCard();
}
// Family Hub changed on this phone (joined, left) - in another tab, or before this one opened.
function ptsCheck() {
  if (PTS && PTS.on && !ptsOn()) { ptsStop(); PTS_STATE = "off"; PTS_FAM = null; ptsAskHide(); }
  else if (ptsOn() && !PTS_UNSUB.length) ptsListen();
  ptsPaintCard();
}

// ------------------------------------------------------------ turning it on and off (per phone)
function ptsEnable() {
  const F = ptsFamily(); if (!F) { ptsPaintCard(); return; }
  if (!PTS || PTS.fid !== F.fid || PTS.uid !== F.uid) PTS = { on: true, fid: F.fid, uid: F.uid, shadow: {}, log: {}, stamp: {}, sv: 0 };
  PTS.on = true; PTS.seed = 1; PTS_PEND = true; PTS_STATE = "starting"; PTS_ERR = ""; ptsStore();
  ptsListen(); render(); if (PT_OPEN) showPt(); ptsPaintCard();
  toast("👥 Care Team is on: your family's phones see who fed, walked and gave medicine");
}
function ptsDisable() {
  if (!PTS) return;
  PTS.on = false; ptsStore(); ptsStop(); PTS_STATE = "off"; PTS_FAM = null; ptsAskHide();
  render(); if (PT_OPEN) showPt(); ptsPaintCard(); toast("Care Team is off on this phone. Everything here stays.");
}
// Turned on mid-day: what this phone already ticked or gave today goes to the team too (once the family's names are in).
function ptsSeed() {
  const P = pt(), t = today(), me = ptsMe(), now = Date.now(); PTS.seed = 0;
  Object.keys(P.done[t] || {}).forEach(key => { const c = P.care.find(x => x.id === key.split("|")[0]); if (!c || !PTS_OKID.test(String(c.pet))) return;
    const rk = ptsCareKey(c.pet, t, key); if (ptsParse(rk) && !PTS.log[rk]) PTS.log[rk] = { by: me, u: PTS.uid, at: now }; });
  Object.entries(P.doses[t] || {}).forEach(([k, st]) => { const [mid, tm] = k.split("|"), m = P.meds.find(x => x.id === mid);
    if (!m || !st || !ptIsT(tm) || ptsEvents(mid, t, tm).length) return; ptsLog(m, t, tm, st, now); });
  ptsStore();
}

// ------------------------------------------------------------ taps (pet.js hands its ✓ and Given here while Care Team is on)
function ptsMe() { const m = PTS && PTS_FAM && PTS_FAM.members && PTS_FAM.members[PTS.uid]; return String((m && m.n) || (PTS && PTS.me) || S.name || "Someone").slice(0, 30); }
const ptsMine = v => !!v && !!PTS && (v.u === PTS.uid || (!!v.by && v.by === ptsMe()));
const ptsWhen = at => hm(hhmm(new Date(+at || 0)));
const ptsAgo = ms => { const s = Math.round((Date.now() - ms) / 1000); return s < 60 ? "just now" : s < 3600 ? `${Math.round(s / 60)} min ago` : ptsWhen(ms); };
function ptsLog(m, day, tm, st, at) {
  const eid = `${day.replace(/-/g, "")}-${ptsTmE(tm) || "x"}-${uid()}`, rk = `given~${m.pet}|${m.id}|${eid}`;
  if (!ptsParse(rk)) return "";
  PTS.log[rk] = { by: ptsMe(), u: PTS.uid, at: at || Date.now(), dose: ptsStr(m.dose).slice(0, 60), ...(st === "skipped" ? { st: "skipped" } : {}) };
  return rk;
}
function ptsAfter(redraw) {
  ptTrim(); PTS_PEND = true; ptsStore(); save();
  if (redraw !== false) { if (PT_OPEN) showPt(); render(); }
}
// A care tick. true = handled here (pet.js leaves it alone).
function ptsDone(key, day) {
  if (!ptsOn()) return false;
  const P = pt(), c = P.care.find(x => x.id === String(key).split("|")[0]); if (!c || !PTS_OKID.test(String(c.pet))) return false;
  const rk = ptsCareKey(c.pet, day, key); if (!ptsParse(rk)) return false;
  const cur = PTS.log[rk];
  if (cur && !ptsMine(cur)) { ptsAskShow({ kind: "care", rk, key, day, text: `Already done by ${cur.by || "someone"} at ${ptsWhen(cur.at)} - do it again?`, undo: "Untick it" }); return true; }
  P.done[day] = P.done[day] || {};
  if (cur || P.done[day][key]) { delete PTS.log[rk]; delete P.done[day][key]; }
  else { PTS.log[rk] = { by: ptsMe(), u: PTS.uid, at: Date.now() }; P.done[day][key] = 1; }
  ptsAfter(); if (P.done[day][key] && ptCareDue(day).every(x => x.done)) toast("🐾 Everyone's taken care of today!");
  return true;
}
// Given / Skip / Undo on a dose (k = "medId|time", today). true = handled here.
function ptsDose(k, st) {
  if (!ptsOn()) return false;
  const P = pt(), [mid, tm] = String(k).split("|"), m = P.meds.find(x => x.id === mid), day = today();
  if (!m || !PTS_OKID.test(String(m.pet)) || !ptIsT(tm)) return false;
  const ev = ptsEvents(m.id, day, tm), given = ev.filter(e => e.v.st !== "skipped"), last = given[given.length - 1];
  if (st === "taken" || st === "skipped") {
    if (last) {                                                                      // already given today at this time: never a silent double
      const who = `${last.v.by || "someone"} at ${ptsWhen(last.v.at)}`;
      if (st === "skipped") { toast(`Already given by ${who}`); if (PT_OPEN) showPt(); render(); return true; }
      ptsAskShow({ kind: "dose", k, text: `Already given by ${who} - give it again?` }); return true;
    }
    ptsGive(m, day, tm, st); return true;
  }
  const x = ev[ev.length - 1];                                                        // Undo: the latest dose at this time comes off
  if (x) delete PTS.log[x.k];
  else if ((P.doses[day] || {})[k] === "taken" && ptsHasBase(m)) m.sb += ptsPer(m);   // given before Care Team was on (already in the base)
  else if ((P.doses[day] || {})[k] === "taken" && m.left !== "" && m.left != null) m.left = ptNum(m.left) + ptsPer(m);
  ptsSlot(m.id, day, tm); const n = ptsLeft(m); if (n != null) m.left = n;
  ptsAfter(); return true;
}
function ptsGive(m, day, tm, st) {
  ptsLog(m, day, tm, st); ptsSlot(m.id, day, tm);
  const n = ptsLeft(m);
  if (n != null) m.left = n;
  else if (st === "taken" && m.left !== "" && m.left != null) m.left = Math.max(0, ptNum(m.left) - ptsPer(m));   // no base yet (new, or offline): this phone counts it
  ptsAfter();
}

// ------------------------------------------------------------ "Already done by Mom at 7:10 AM - do it again?" (one question at a time)
function ptsAskShow(q) {
  PTS_ASK = q; if (typeof document === "undefined") return;
  let el = document.getElementById("ptsAsk");
  if (!el) { el = document.createElement("div"); el.id = "ptsAsk"; el.className = "pts-ask"; el.setAttribute("role", "alertdialog"); el.setAttribute("aria-live", "assertive"); document.body.appendChild(el); }
  el.setAttribute("aria-label", q.text);
  el.innerHTML = `<p>👥 ${esc(q.text)}</p><div class="pts-askbtns"><button type="button" class="pt-mini ok" data-ptsagain="1">Yes, again</button><button type="button" class="pt-mini" data-ptsno="1">No</button>${q.undo ? `<button type="button" class="pt-mini" data-ptsundo="1">${esc(q.undo)}</button>` : ""}</div>`;
  try { el.querySelector("[data-ptsno]").focus({ preventScroll: true }); } catch (e) { /* fine */ }
}
function ptsAskHide() { PTS_ASK = null; if (typeof document === "undefined") return; const el = document.getElementById("ptsAsk"); if (el) el.remove(); }
function ptsClick(ds) {
  if (ds.ptsswitch) { if (ptsOn()) ptsDisable(); else ptsEnable(); return true; }
  if (ds.ptsno) { ptsAskHide(); return true; }
  if (ds.ptsagain || ds.ptsundo) {
    const q = PTS_ASK; ptsAskHide(); if (!q || !ptsOn()) return true;
    const P = pt();
    if (q.kind === "care") { const cur = PTS.log[q.rk]; P.done[q.day] = P.done[q.day] || {};
      if (ds.ptsundo) { delete PTS.log[q.rk]; delete P.done[q.day][q.key]; toast("Unticked on every phone"); }
      else { PTS.log[q.rk] = { by: ptsMe(), u: PTS.uid, at: Date.now(), n: Math.min(99, (+(cur && cur.n) || 1) + 1) }; P.done[q.day][q.key] = 1; }
      ptsAfter(); return true; }
    if (q.kind === "dose") { const [mid, tm] = q.k.split("|"), m = P.meds.find(x => x.id === mid); if (m && ptIsT(tm)) ptsGive(m, today(), tm, "taken"); return true; }
    return true;
  }
  return false;
}

// ------------------------------------------------------------ what the pages show
function ptsStatus() {
  return { ok: `✅ Shared · synced ${ptsAgo(PTS_LAST)}`, starting: PTS_PEND ? "⏳ Not shared yet - connecting…" : "⏳ Connecting…",
    offline: "📴 Not shared yet - it sends when you're back online", nosignin: "Not shared yet - open Family Hub once on this phone, then come back",
    denied: "Not shared yet - Family Hub's sharing said no to this phone (Family Hub → Share)", removed: "This phone isn't in the family's sharing any more" }[PTS_STATE] || "⏳ Connecting…";
}
function ptsTeamList() {
  const mem = PTS_FAM && PTS_FAM.members && typeof PTS_FAM.members === "object" ? Object.entries(PTS_FAM.members).filter(([, p]) => p && typeof p === "object") : [];
  if (!mem.length) return "";
  return `<div class="pts-team" aria-label="On the team"><small>On the team</small>${mem.map(([u, p]) => `<span>${esc(String(p.n || "A phone").slice(0, 30))}${u === PTS.uid ? " <i>(this phone)</i>" : p.role === "guest" ? " <i>(guest)</i>" : ""}</span>`).join("")}</div>`;
}
function ptsCardHtml() {
  const F = ptsFamily(), on = ptsOn();
  const head = `<h3>👥 Care Team</h3><p class="fine">Who fed, walked and gave medicine - on every phone in your family, so nobody doubles up.</p>`;
  if (!F) return head + `<p class="pts-setup">Set up sharing in Family Hub first (Family Hub → Share with my family), then turn this on.</p>`;
  const st = on ? ptsStatus() : PTS_STATE === "removed" ? "This phone isn't in the family's sharing any more" : "Off on this phone";
  return head + `<button type="button" class="tour-setbtn pts-switch" data-ptsswitch="1" role="switch" aria-checked="${on}"><span aria-hidden="true">🐾</span><span><b>Share pet care with my family</b><small>${esc(st)}</small></span><span class="tip-sw${on ? " on" : ""}" aria-hidden="true">${on ? "On" : "Off"}</span></button>
    ${on ? ptsTeamList() + ptsOffList() : ""}<p class="fine">Shared: each pet's name, birthday, routine and medicines, and who did what. Photos, memories, papers and the passport stay on this phone.</p>`;
}
// 11/28: pets taken off the Care Team (on another phone) - still on this phone; one tap puts each back on the team
function ptsOffList() {
  const off = pt().pets.filter(p => p && p.teamOff && !p.passed);
  return off.length ? `<div class="pts-off"><small>Not on the Care Team (only on this phone):</small>${off.map(p => `<button type="button" class="pt-mini" data-ptsshare="${esc(p.id)}">${esc(p.name || "Pet")} - share again</button>`).join("")}</div>` : "";
}
const ptsTeamHtml = () => `<div class="pt-box pts-box" id="ptsTeam">${ptsCardHtml()}</div>`;   // Pet Hub → More → Care Team
// ⚙ Settings: the same card, above Reminders.
function ptsSetBox() {
  if (typeof MODE === "undefined" || MODE !== "pet" || typeof document === "undefined") return;
  let el = document.getElementById("ptsBox");
  if (!el) { const at = document.getElementById("remindBox") || document.getElementById("cardList"); if (!at) return; el = document.createElement("div"); el.id = "ptsBox"; el.className = "pts-box"; at.before(el); }
  el.innerHTML = ptsCardHtml();
}
function ptsNoteTxt() {
  const others = PTS_FAM && PTS_FAM.members ? Object.entries(PTS_FAM.members).filter(([u, p]) => u !== PTS.uid && p && p.n).map(([, p]) => String(p.n).slice(0, 30)) : [];
  const who = [...new Set(others)], names = who.length > 2 ? `${who.slice(0, 2).join(", ")} +${who.length - 2}` : who.join(" and ");
  if (PTS_STATE === "ok") return `👥 Shared with ${names ? esc(names) : "your family"} · synced ${ptsAgo(PTS_LAST)}`;
  return `👥 ${esc(ptsStatus().replace(/^\S+\s/, ""))}`;
}
const ptsHomeNote = () => ptsOn() ? `<p class="pts-note" id="ptsNote">${ptsNoteTxt()}</p>` : "";   // Home → Household Tasks, quietly
// The first-run screen (no pets yet): a phone in a sharing family can bring the family's pets in instead.
function ptsSetupHtml() {
  if (!ptsFamily()) return "";
  if (ptsOn()) return `<div class="pts-setupbox" id="ptsSetup"><b>👥 Bringing in your family's pets…</b><small>${esc(ptsStatus())}</small><button type="button" class="pt-mini" data-ptsswitch="1">Stop</button></div>`;
  return `<div class="pts-setupbox" id="ptsSetup"><b>👥 Your family already uses Pet Hub?</b><small>Bring in the pets, routines and medicines from your family's phones.</small>
    <button type="button" class="pt-cta" data-ptsswitch="1">Share pet care with my family</button></div>`;
}
function ptsPaintCard() {
  if (typeof document === "undefined") return;
  const b = document.getElementById("ptsBox"); if (b) b.innerHTML = ptsCardHtml();
  const t = document.getElementById("ptsTeam"); if (t) t.innerHTML = ptsCardHtml();
  const n = document.getElementById("ptsNote"); if (n) n.innerHTML = ptsNoteTxt();
  const s = document.getElementById("ptsSetup"); if (s && ptsOn()) { const sm = s.querySelector("small"); if (sm) sm.textContent = ptsStatus(); }
}
// "Done by Mom · 7:10 AM" under a ticked care item / a given dose (pet.js's rows).
function ptsWhoCare(x, day) {
  if (!ptsOn() || !x || !x.done || !x.c) return "";
  const v = PTS.log[ptsCareKey(x.c.pet, day, x.key)];
  return v && v.by ? `<span class="pts-by">Done by ${esc(String(v.by).slice(0, 30))} · ${ptsWhen(v.at)}${+v.n > 1 ? ` (${Math.floor(+v.n)} times)` : ""}</span>` : "";
}
function ptsWhoDose(d) {
  if (!ptsOn() || !d || !d.st || !d.m) return "";
  const ev = ptsEvents(d.m.id, today(), d.time), given = ev.filter(e => e.v.st !== "skipped"), list = given.length ? given : ev, last = list[list.length - 1];
  return last && last.v.by ? `<span class="pts-by">${given.length ? "Given" : "Skipped"} by ${esc(String(last.v.by).slice(0, 30))} · ${ptsWhen(last.v.at)}${given.length > 1 ? ` (${given.length} doses)` : ""}</span>` : "";
}

// ------------------------------------------------------------ hooks: every save sends; Erase forgets this phone's Care Team; ⚙ shows the card
if (typeof MODE !== "undefined" && MODE === "pet") {
  if (typeof save === "function") {
    PTS_SAVE0 = save;
    save = function () { const r = PTS_SAVE0.apply(this, arguments); if (ptsOn()) { PTS_PEND = true; ptsSoon(); } return r; };   // eslint-disable-line no-global-assign
  }
  if (typeof eraseAll === "function") { const E0 = eraseAll;
    eraseAll = function () { const armed = typeof ERASE_ARMED !== "undefined" && Date.now() - ERASE_ARMED <= ERASE_WAIT;   // eslint-disable-line no-global-assign
      if (armed && PTS) { ptsStop(); PTS = null; ptsStore(); PTS_STATE = "off"; PTS_FAM = null; ptsAskHide(); }   // the family keeps its pets; this phone forgets
      return E0.apply(this, arguments); }; }
  if (typeof drawSettings === "function") { const D0 = drawSettings;
    drawSettings = function () { const r = D0.apply(this, arguments); try { ptsSetBox(); } catch (e) { /* never in the way */ } return r; }; }   // eslint-disable-line no-global-assign
  if (typeof window !== "undefined") {
    window.addEventListener("online", () => { if (ptsOn() && PTS_STATE !== "ok") ptsListen(); });
    window.addEventListener("storage", e => { if (e.key === PTS_FKEY || e.key === null) ptsCheck(); });
  }
  if (typeof document !== "undefined") {
    document.addEventListener("click", e => {   // 11/28 "share again" for a pet taken off the Care Team on another phone
      const b = e.target && e.target.closest ? e.target.closest("[data-ptsshare]") : null; if (!b) return;
      const p = ptPet(b.dataset.ptsshare); if (!p) return;
      delete p.teamOff; if (PTS && PTS.stamp) delete PTS.stamp["pet~" + p.id];   // stamped fresh on the next send, so it wins
      save(); ptsPaintCard(); if (typeof toast === "function") toast(`${p.name || "Your pet"} is back on the Care Team`);
    });
    document.addEventListener("input", e => { if (e.target && e.target.closest && e.target.closest("#ptSheet form")) PTS_DIRTY = true; });
    document.addEventListener("submit", () => { PTS_DIRTY = false; }, true);
  }
  if (ptsOn()) setTimeout(ptsListen, 0);
  if (ptsFamily() && typeof render === "function") render();                          // Home / the first-run screen were drawn before this file loaded
}
