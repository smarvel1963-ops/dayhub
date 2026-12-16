/* SAVE AS: pet.js · LOCATION: C:/MarvelApps/dayhub/pet.js
 * PET HUB (app #10; Scott 2026-11-13: "what app we build next" -> "Pet Hub" -> "Yes, build it"). Runs at /pethub/ with
 * window.DH_MODE = "pet". Plan: C:/MarvelApps/docs/hub_improvement/pethub/PET_HUB_PLAN_2026-11-13.md.
 * LOOK = Scott's board 1 (docs/hub_improvement/pethub/boards/board1_four_screens_2026-11-13.png): warm cream, cartoon-bright pet cards,
 * coral buttons, navy titles (pettiles.css). Screens: Our Happy Crew (All My Pets), each pet's own page, Birthdays & Ages, Memory Moments,
 * Add Your Pet, Daily Care, Health & Records, Pet Passport, Rainbow Bridge. Board rule: each animal has its own profile and records, the
 * owner sees everyone together, and picking a pet turns the whole app to that pet's colour.
 * Every animal gets its own life story (Scott's paste 11/13): age in years / months / days, birthday + Gotcha Day countdowns, milestones,
 * weight with photos, First Day Home, birthdays, adventures, Then & Now, On This Day, the timeline, a birthday slideshow, Rainbow Bridge.
 * RULES: data stays on this phone (S.pt); photos in this phone's own IndexedDB (pethub.photos - never in S, never in the backup, emptied
 * by Erase). Never veterinary advice: a medicine is only what the owner typed from the vet; no dose is ever worked out here.
 * "On This Day", "Then & Now", the timeline and the slideshow run on dates on the phone - no AI, no cost.
 * 11/28 (Scott: "just work your way through them"), ON: a QR lost-pet tag (passport; the details ride in the link's #hash to
 * pethub/found.html - nothing uploaded), a sitter sheet (print / save as PDF / share as text), and the Card Studio (birthday + Gotcha
 * Day cards in 4 looks, drawn on a canvas, saved or shared as a picture). The QR uses share.js's qrcodejs loader (cdnjs).
 * 11/28 (Scott: "Yes, build it"), ON: the Family Care Team (petsync.js) - who fed, walked and gave medicine across the family's phones,
 * no doubles, riding on Family Hub's sharing. Each phone turns it on or off for itself (⚙ Settings, More → Care Team). While it's on,
 * a ✓ or a Given goes through ptsDone / ptsDose; the rows show "Done by Mom · 7:10 AM". Off (or no petsync.js): everything as before.
 * 12/05 (Scott: "Yes, build it"), ON: My Pet's World - each pet's page opens on its own world (9 places) with a cartoon of the pet that
 * moves, and a personality (8) that sets its face, how it moves and what it says. Drawn in code on the phone; kept on the pet as p.world;
 * the Care Team carries it. More → My Pet's World (or ✏️ My World on the pet's page) to change it or share it as a picture.
 * 12/16 (Scott: "run projects thru the nite"), ON: the Memory Book, the lost-pet poster, the health journal, the walk log, costs, supplies, tricks and
 * the shot record - petbook.js, fetched when Pet Hub opens (ptbLoad) - and two more cards in the Card Studio: party invitation and holiday card.
 * Loaded after ships.js, before ui.js (pet mode). Every top-level name is pt / PT.
 */
"use strict";
const PT_SPECIES = [["dog", "🐶", "Dog"], ["cat", "🐱", "Cat"], ["bird", "🦜", "Bird"], ["rabbit", "🐰", "Rabbit"], ["horse", "🐴", "Horse"], ["reptile", "🦎", "Reptile"], ["fish", "🐠", "Fish"], ["other", "🐾", "Other"]];
const PT_TONES = ["#ffb27d", "#6fd3c1", "#86bdf5", "#c3a8f5", "#ffd166", "#ff9cc2", "#93dd85", "#f59f9f"];
const PT_CARE = [["feed", "🍖", "Feeding"], ["walk", "🦮", "Walk"], ["water", "💧", "Fresh water"], ["play", "🎾", "Playtime"], ["groom", "🛁", "Grooming"],
  ["litter", "🧹", "Litter / cage"], ["habitat", "🏠", "Habitat"], ["meds", "💊", "Medicine"], ["other", "✨", "Other"]];
const PT_EVERY = [["daily", "Every day"], ["weekly", "Every week"], ["monthly", "Every month"]];
const PT_MEMK = [["home", "🏡", "First Day Home"], ["bday", "🎂", "Birthday"], ["adv", "🏖️", "Adventure"], ["funny", "😂", "Funny moment"], ["trick", "🎓", "New trick"],
  ["first", "⭐", "A first"], ["photo", "📸", "Photo"], ["other", "💛", "Special moment"]];
const PT_PAPERS = [["vacc", "💉", "Vaccine record"], ["adopt", "📜", "Adoption papers"], ["ins", "🛡️", "Insurance card"], ["vet", "🩺", "Vet record"], ["other", "📄", "Other paper"]];
// General life stages by species (years). General information only - every animal is different; the vet knows best.
const PT_STAGES = { dog: [[1, "Puppy"], [7, "Adult"], [99, "Senior"]], cat: [[1, "Kitten"], [11, "Adult"], [99, "Senior"]], rabbit: [[1, "Young"], [6, "Adult"], [99, "Senior"]],
  horse: [[4, "Young"], [15, "Adult"], [99, "Senior"]], bird: [[1, "Young"], [99, "Adult"]], reptile: [[1, "Young"], [99, "Adult"]], fish: [[1, "Young"], [99, "Adult"]], other: [[1, "Young"], [99, "Adult"]] };
const PT_STAGE_TIP = { Puppy: "Puppy shots, house training and lots of naps.", Kitten: "Kitten shots, play and safe chewing.", Young: "Growing fast - keep up with checkups.",
  Adult: "A yearly checkup keeps things on track.", Senior: "Seniors often see the vet more often - ask yours what's right." };
// Ready-made routine for a new pet (the owner keeps, changes or deletes any of it).
const PT_START = { dog: [["feed", "Breakfast", "07:30"], ["walk", "Morning walk", "08:00"], ["feed", "Dinner", "17:30"], ["walk", "Evening walk", "18:30"]],
  cat: [["feed", "Breakfast", "07:30"], ["feed", "Dinner", "17:30"], ["litter", "Scoop the litter", "20:00"]], bird: [["feed", "Fresh food & water", "08:00"]],
  rabbit: [["feed", "Hay, greens & water", "08:00"]], horse: [["feed", "Morning feed", "07:00"], ["feed", "Evening feed", "17:00"]],
  reptile: [["habitat", "Check heat & water", "08:00"]], fish: [["feed", "Feed", "08:00"]], other: [["feed", "Food & water", "08:00"]] };
const PT_MILES = [[0, 6, "6 months old"], [1, 0, "1st birthday"], [2, 0, "2nd birthday"], [3, 0, "3rd birthday"], [5, 0, "5 years old"], [10, 0, "10 years old"], [15, 0, "15 years old"], [20, 0, "20 years old"]];
const PT_NAV = [["home", "🐾", "My Pets"], ["bday", "🎂", "Birthdays"], ["mem", "🖼️", "Memories"], ["more", "•••", "More"]];
const PT_TABS = { pet: "🐾 My pet", bday: "🎂 Birthdays & Ages", mem: "🖼️ Memory Moments", more: "••• More", ideas: "✨ For your pet", add: "＋ Add Your Pet", care: "🦮 Daily Care", health: "🩺 Health & Records",
  pass: "🛂 Pet Passport", bridge: "🌈 Rainbow Bridge", needs: "🔔 Needs you", all: "🐾 Our Happy Crew",
  tag: "🏷️ Lost-pet tag", sit: "🧾 Sitter sheet", card: "🎨 Card Studio",   // 11/28 (Scott: "just work your way through them") - 3 new pages
  team: "👥 Care Team",
  ach: "🏅 Achievements", badge: "🏅 Badge", world: "🌍 My Pet's World",
  book: "📖 Memory Book", poster: "📣 Lost-pet poster", journal: "📓 Health journal", walks: "👣 Walk log", costs: "💵 Costs", supplies: "📦 Supplies", tricks: "🎓 Tricks", pack: "🧳 Travel checklist" };   // 12/16 petbook.js                   // 12/05 (Scott's top 6: "Achievements & Adventures (shareable badges)")                                                     // 11/28 (Scott: "Yes, build it") - the Family Care Team (petsync.js)
const PT_ADV = "General information, not veterinary advice - ask your vet.";
// 12/11 SPOIL MY PET (Scott's 11/25 board, the no-cost part, "Yes, build them"): size, play style and allergies on the profile, a "For <pet>" page of
// ideas and checklists (written here, from the pet's own profile - no products, no prices, no shop), favorites with hearts, and a Night look to pick.
const PT_SIZES = [["s", "Small"], ["m", "Medium"], ["l", "Large"]];
const PT_SIZE_LB = { dog: [25, 60], cat: [8, 13], rabbit: [4, 8] };   // lb: under the first = Small, over the second = Large (a suggestion only)
const PT_PLAYS = [["active", "⚡", "Active"], ["calm", "🛋️", "Calm"], ["chewer", "🦴", "Chewer"], ["social", "🤝", "Social"]];
const PT_FAVK = [["toy", "🧸", "Favorite toy"], ["treat", "🍪", "Favorite treat"], ["walk", "🦮", "Favorite walk"], ["game", "🎲", "Favorite game"], ["spot", "🛋️", "Favorite spot"]];
const ptFavKeys = p => ["toy", "treat", ["dog", "horse"].includes(p && p.species) ? "walk" : "game", "spot"];
const PT_IGRP = [["all", "🐾", ""], ["play", "🎾", "Play"], ["food", "🍪", "Treats & Food"], ["gear", "🏷️", "Gear"], ["health", "🩺", "Health"], ["stage", "⭐", "Life Stage"]];
const PT_LOOK_KEY = "pethub.look";
const ptNight = () => { try { return localStorage.getItem(PT_LOOK_KEY) === "night"; } catch (e) { return false; } };
(function ptLookLink() {             // ?look=night | ?look=day picks this phone's look, then leaves the address as it was
  if (typeof location === "undefined" || typeof MODE === "undefined" || MODE !== "pet") return;
  try { const u = new URL(location.href), v = u.searchParams.get("look"); if (v !== "night" && v !== "day") return;
    if (v === "night") localStorage.setItem(PT_LOOK_KEY, "night"); else localStorage.removeItem(PT_LOOK_KEY);
    u.searchParams.delete("look"); history.replaceState(history.state, "", u.pathname + (u.search || "") + u.hash); } catch (e) { /* private mode: the link just doesn't stick */ }
})();
function ptAboutClean(p) {           // the new optional fields: only known choices and plain short text survive (a backup or another phone is outside data)
  if (p.size != null && !PT_SIZES.some(x => x[0] === p.size)) delete p.size;
  if (p.play != null && !PT_PLAYS.some(x => x[0] === p.play)) delete p.play;
  if (p.allergy != null) { if (typeof p.allergy === "string" && p.allergy.trim()) p.allergy = p.allergy.trim().slice(0, 80); else delete p.allergy; }
  if (p.noAllergy != null && (p.noAllergy !== true || p.allergy)) delete p.noAllergy;
  const keep = (v, ok) => { if (!v || typeof v !== "object" || Array.isArray(v)) return null; const o = {}; Object.keys(v).forEach(k => { const x = ok(k, v[k]); if (x) o[k] = x; }); return Object.keys(o).length ? o : null; };
  if (p.favs != null) { const f = keep(p.favs, (k, v) => PT_FAVK.some(x => x[0] === k) && typeof v === "string" && v.trim() ? v.trim().slice(0, 40) : ""); if (f) p.favs = f; else delete p.favs; }
  if (p.ideas != null) { const f = keep(p.ideas, (k, v) => /^[a-z0-9-]{1,40}$/.test(k) && typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : ""); if (f) p.ideas = f; else delete p.ideas; }
  if (p.size || p.play || p.favs) p.aboutOn = true; else if (p.aboutOn !== true) delete p.aboutOn;   // once a pet has had them, the Care Team keeps sending them (empty = cleared)
}

const PT_ASKS = ["When is each pet's next birthday?", "Which shots are due soon?", "What did the vet say last time?", "How has Biscuit's weight changed?"];
// 12/05 MY PET'S WORLD (Scott's top 6 #1) - the choices; the drawing is further down ("MY PET'S WORLD"). Up here so pt() can check p.world while loading.
const PT_SCENES = [["yard", "🌳", "Backyard"], ["home", "🛋️", "Cozy Home"], ["beach", "🏖️", "Beach"], ["forest", "🌲", "Forest"], ["meadow", "🌼", "Meadow"],
  ["sky", "☁️", "Treetops"], ["sea", "🌊", "Under the Sea"], ["desert", "🌵", "Desert"], ["night", "🌙", "Starry Night"]];
const PT_MOODS = [
  ["playful", "🎾", "Playful", ["Let's play! 🎾", "Toy time? I'm ready!", "Did somebody say play?"]],
  ["cuddly", "🥰", "Cuddly", ["Snuggles, please! 💛", "You're my favourite human.", "Lap time?"]],
  ["brave", "🦸", "Brave", ["I'm guarding the house! 🛡️", "Nothing gets past me.", "Brave and bold, that's me."]],
  ["curious", "🔍", "Curious", ["What's that noise? 👀", "Ooh, what's in the bag?", "I need to check that out."]],
  ["sleepy", "😴", "Sleepy", ["Nap time is the best time. 😴", "Five more minutes...", "Just resting my eyes."]],
  ["silly", "🤪", "Silly", ["Zoomies incoming! 🌀", "I did a silly thing. No regrets.", "Wheee!"]],
  ["smart", "🧠", "Smart", ["I know where the treats are. 🧠", "I learned something new today.", "Too clever for my own good."]],
  ["sassy", "💅", "Sassy", ["Treats were 3 minutes late. Noted. 💅", "I'll come when I feel like it.", "Excuse me, I'm fabulous."]]];
const PT_FURS = [["#e0a458", "Golden"], ["#8b5a2b", "Brown"], ["#3b3b45", "Black"], ["#f5f1ea", "White"], ["#9aa0a8", "Grey"], ["#f08a3c", "Orange"],
  ["#f3dcb0", "Cream"], ["#c0533a", "Red"], ["#6fbf73", "Green"], ["#4aa3df", "Blue"], ["#f7c948", "Yellow"], ["#b48ad8", "Purple"]];
const PT_MARKS = [["none", "Plain"], ["spots", "Spots"], ["patch", "Eye patch"], ["stripes", "Stripes"]];
const PT_ACCS = [["none", "✖️", "Nothing"], ["bandana", "🧣", "Bandana"], ["collar", "🏷️", "Collar & tag"], ["bow", "🎀", "Bow"], ["crown", "👑", "Crown"],
  ["party", "🥳", "Party hat"], ["glasses", "👓", "Glasses"], ["flower", "🌸", "Flower"]];
const PT_WDEF = { dog: ["yard", "playful", "#e0a458"], cat: ["home", "sassy", "#9aa0a8"], bird: ["sky", "silly", "#4aa3df"], rabbit: ["meadow", "cuddly", "#f5f1ea"],
  horse: ["meadow", "brave", "#8b5a2b"], reptile: ["desert", "sleepy", "#6fbf73"], fish: ["sea", "curious", "#f08a3c"], other: ["meadow", "cuddly", "#f3dcb0"] };
function ptWorldClean(w) {          // only known choices survive (a backup file or another phone is outside data)
  if (!w || typeof w !== "object" || Array.isArray(w)) return undefined;
  const o = {}, has = (L, v) => L.some(x => x[0] === v);
  if (has(PT_SCENES, w.scene)) o.scene = w.scene;
  if (has(PT_MOODS, w.mood)) o.mood = w.mood;
  if (/^#[0-9a-f]{6}$/i.test(String(w.fur || ""))) o.fur = String(w.fur).toLowerCase();
  if (has(PT_MARKS, w.mark)) o.mark = w.mark;
  if (has(PT_ACCS, w.acc)) o.acc = w.acc;
  return Object.keys(o).length ? o : undefined;
}
let PT_OPEN = false, PT_TAB = "pet", PT_MSG = "", PT_EDIT = null, PT_MONTH = 0, PT_PENDING = "", PT_MEMPIC = "", PT_MEMADD = false, PT_FORM = "", PT_STACK = [], PT_ARM = "", PT_BUSY = false, PT_MEMKIND = "";
const PT_IMG = {};          // photo id -> data URL already read this visit (no flicker on redraw)
let PT_IG = "all";          // 12/11 For <pet>: the idea group showing
if (typeof document !== "undefined" && typeof MODE !== "undefined" && MODE === "pet") document.body.classList.add("ptapp");   // hides the Day Hub ＋ and the hero

// ------------------------------------------------------------ the data (S.pt) and small helpers
function pt() {
  if (!S.pt || typeof S.pt !== "object" || Array.isArray(S.pt)) S.pt = {};
  const P = S.pt, o = v => v && typeof v === "object" && !Array.isArray(v);
  ["pets", "care", "meds", "shots", "visits", "weights", "mems", "papers"].forEach(k => { P[k] = Array.isArray(P[k]) ? P[k].filter(o) : []; });
  ["done", "doses", "badges", "tally"].forEach(k => { P[k] = o(P[k]) ? P[k] : {}; }); if (!o(P.tally.by)) P.tally.by = {};   // 12/05 badges
  // A backup file or Drive copy is outside data: colours, times and numbers are checked before they reach the page.
  const isT = v => typeof v === "string" && /^\d{1,2}:\d{2}$/.test(v), int = (v, lo, hi, d) => { const n = Math.floor(Number(v)); return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
  P.pets.forEach((p, i) => { if (!p.id) p.id = uid(); if (!p.name) p.name = "Pet"; if (!PT_SPECIES.some(s => s[0] === p.species)) p.species = "other";
    if (!/^#[0-9a-f]{6}$/i.test(String(p.color || ""))) p.color = PT_TONES[i % PT_TONES.length];
    if (p.lost != null && !o(p.lost)) delete p.lost; ptAboutClean(p);   // 12/11 Spoil My Pet
    if (p.world != null) { const w = ptWorldClean(p.world); if (!w) delete p.world; else if (JSON.stringify(w) !== JSON.stringify(p.world)) p.world = w; } });   // 12/05 My Pet's World: known choices only   // 11/28 (Scott: "just work your way through them") - lost-pet tag choices: an object or nothing
  P.care.forEach(c => { if (!Array.isArray(c.times)) c.times = c.time ? [c.time] : []; c.times = c.times.filter(isT); c.dow = int(c.dow, 0, 6, 0); c.dom = int(c.dom, 1, 31, 1); });
  P.meds.forEach(m => { if (!Array.isArray(m.times)) m.times = []; m.times = m.times.filter(isT); if (m.left !== "" && m.left != null) m.left = int(m.left, 0, 99999, 0); });
  P.weights = P.weights.filter(w => Number(w.lb) > 0 && Number(w.lb) < 5000); P.weights.forEach(w => { w.lb = Math.round(Number(w.lb) * 10) / 10; });
  if (P.cur && !P.pets.some(p => p.id === P.cur)) P.cur = "";
  if (typeof ptbClean === "function") ptbClean(P);               // 12/16 petbook.js: journal, walks, costs, supplies
  return P;
}
// 12/16 petbook.js (Memory Book, poster, journal, walks, costs, supplies, tricks): fetched once as Pet Hub opens, and again in a minute if it couldn't be.
let PTB_LOAD = 0;
function ptbLoad() {
  if (typeof ptbClick === "function" || typeof document === "undefined" || typeof BASE_URL === "undefined" || typeof MODE === "undefined" || MODE !== "pet" || Date.now() - PTB_LOAD < 60000) return;
  PTB_LOAD = Date.now(); const s = document.createElement("script"); s.src = new URL("petbook.js?v=" + (typeof VERSION !== "undefined" ? VERSION : ""), BASE_URL).href;
  s.onload = () => { try { if (PT_OPEN) { const f = document.querySelector("#ptSheet form"); if (!f || !f.contains(document.activeElement)) showPt(); } else if (ptSet()) render(); } catch (e) { /* the next draw shows them */ } };
  s.onerror = () => { s.remove(); }; document.head.appendChild(s);
}
if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", ptbLoad);
const ptbHas = () => typeof PTB_PAGES !== "undefined";
const ptSet = () => !!(S.pt && S.pt.setup && Array.isArray(S.pt.pets) && S.pt.pets.length);
const ptPets = () => pt().pets;
const ptLiving = () => ptPets().filter(p => !p.passed);
const ptPet = id => ptPets().find(p => p.id === id) || null;
const ptCur = () => { const P = pt(); return ptPet(P.cur) || ptLiving()[0] || ptPets()[0] || null; };
const ptSp = k => PT_SPECIES.find(s => s[0] === k) || PT_SPECIES[PT_SPECIES.length - 1];
const ptCk = k => PT_CARE.find(c => c[0] === k) || PT_CARE[PT_CARE.length - 1];
const ptMk = k => PT_MEMK.find(c => c[0] === k) || PT_MEMK[PT_MEMK.length - 1];
const ptIsD = v => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const ptIsT = v => typeof v === "string" && /^\d{1,2}:\d{2}$/.test(v);
const ptTxt = (v, n = 80) => String(v == null ? "" : v).trim().slice(0, n);
const ptNum = v => { const n = Number(String(v == null ? "" : v).replace(/[^\d.\-]/g, "")); return isFinite(n) ? n : 0; };
const ptDate = d => ptIsD(d) ? prettyDate(d) + (d.slice(0, 4) !== today().slice(0, 4) ? ", " + d.slice(0, 4) : "") : "";
const ptMonthYr = d => ptIsD(d) ? parseDay(d).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : "";
const ptOf = (list, id) => list.filter(x => x.pet === id);
const ptTone = p => (p && p.color) || PT_TONES[0];

// Months later, keeping the day but never past a month's end (Jan 31 + 1 month = Feb 28/29).
const ptAddMonths = (a, n) => { const y = a.getFullYear(), m = a.getMonth() + n; return new Date(y, m, Math.min(a.getDate(), new Date(y, m + 1, 0).getDate())); };
const ptIso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
// Age between two days as whole years, months and days: the most whole months that fit, then the days left (never negative,
// so a pet born on the 31st is "1 month, 1 day" on March 1st, not "1 month, -2 days").
function ptAge(from, to) {
  if (!ptIsD(from)) return null;
  const a = parseDay(from), b = parseDay(to || today()); if (b < a) return { y: 0, m: 0, d: 0, neg: true };
  let M = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
  if (ptAddMonths(a, M) > b) M -= 1;
  return { y: Math.floor(M / 12), m: M % 12, d: Math.round((b - ptAddMonths(a, M)) / 86400000) };
}
const ptPl = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
function ptAgeTxt(p, style = "short", at) {
  const A = p && ptAge(p.bday, at || (p.passed || today())); if (!A) return "";
  const ab = p.est ? "about " : "";
  if (style === "long") return ab + [A.y ? ptPl(A.y, "year") : "", A.m ? ptPl(A.m, "month") : "", !p.est && (A.d || (!A.y && !A.m)) ? ptPl(A.d, "day") : ""].filter(Boolean).join(", ");
  if (!A.y && !A.m) return ab + ptPl(A.d, "day");
  return ab + (A.y ? `${A.y} yr${A.y === 1 ? "" : "s"}` : "") + (A.y && A.m ? " " : "") + (A.m || !A.y ? `${A.m} mo${A.m === 1 ? "" : "s"}` : "");
}
// The next time a month-day comes round (Feb 29 -> Feb 28 in other years).
function ptNextMD(iso, from) {
  if (!ptIsD(iso)) return null;
  const t = from || today(), [, mm, dd] = iso.split("-").map(Number), y0 = Number(t.slice(0, 4));
  const on = y => { const last = new Date(y, mm, 0).getDate(); return `${y}-${String(mm).padStart(2, "0")}-${String(Math.min(dd, last)).padStart(2, "0")}`; };
  let d = on(y0); if (d < t) d = on(y0 + 1);
  return d;
}
// An estimated age has no real birthday, so it gets no countdown, party or reminder (its age still shows as "about ...").
// A birthday or Gotcha Day typed as today is day 0: the first one to celebrate is a year from now.
function ptNextBday(p) {
  if (!p || !ptIsD(p.bday) || p.passed || p.est) return null;
  let d = ptNextMD(p.bday); if (Number(d.slice(0, 4)) <= Number(p.bday.slice(0, 4))) d = ptNextMD(p.bday, addDays(today(), 1));
  return { date: d, days: daysUntil(d), turns: Number(d.slice(0, 4)) - Number(p.bday.slice(0, 4)) };
}
function ptNextGotcha(p) {
  if (!p || !ptIsD(p.gotcha) || p.passed || p.gotcha > today()) return null;
  let d = ptNextMD(p.gotcha); if (Number(d.slice(0, 4)) <= Number(p.gotcha.slice(0, 4))) d = ptNextMD(p.gotcha, addDays(today(), 1));
  return { date: d, days: daysUntil(d), years: Number(d.slice(0, 4)) - Number(p.gotcha.slice(0, 4)) };
}
function ptStage(p) {
  const A = p && ptAge(p.bday); if (!A) return "";
  const yrs = A.y + A.m / 12; return ((PT_STAGES[p.species] || PT_STAGES.other).find(([to]) => yrs < to) || ["", ""])[1];
}
// 12/11 Spoil My Pet: the last weight, a size suggested from it, and the words the header uses
function ptLastW(p) { const w = ptOf(pt().weights, p.id).filter(x => ptIsD(x.date)).sort((a, b) => a.date.localeCompare(b.date)); return w[w.length - 1] || null; }
function ptSizeGuess(p) { const L = PT_SIZE_LB[p && p.species], w = p && ptLastW(p); if (!L || !w) return ""; return w.lb < L[0] ? "s" : w.lb > L[1] ? "l" : "m"; }
const ptSizeTxt = k => (PT_SIZES.find(x => x[0] === k) || ["", ""])[1];
const ptPlayOf = p => PT_PLAYS.find(x => x[0] === (p && p.play)) || null;
// The next milestone (and today's, if it is today).
function ptMilestone(p) {
  if (!p || !ptIsD(p.bday) || p.passed || p.est) return null;
  for (const [y, m, label] of PT_MILES) {
    const iso = ptIso(ptAddMonths(parseDay(p.bday), y * 12 + m));
    if (iso >= today() && iso > p.bday) return { label, date: iso, days: daysUntil(iso) };
  }
  return null;
}
const ptMileTxt = (p, ms) => /birthday/.test(ms.label) ? `It's ${p.name}'s ${ms.label}!` : `${p.name} is ${ms.label} today!`;

// ------------------------------------------------------------ daily care + medicine doses
function ptCareOn(c, day) {
  if (c.off || !ptPet(c.pet) || ptPet(c.pet).passed) return false;
  return ptSchedOn(c, day);
}
function ptSchedOn(c, day) {        // the schedule alone (12/05: the badge streak walks back day by day without re-reading every pet)
  if (ptIsD(c.from) && day < c.from) return false;
  const d = parseDay(day);
  return c.every === "weekly" ? d.getDay() === Number(c.dow || 0) : c.every === "monthly" ? d.getDate() === Math.min(Number(c.dom || 1), new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()) : true;
}
function ptCareDue(day, petId) {
  const P = pt(), out = [];
  P.care.filter(c => (!petId || c.pet === petId) && ptCareOn(c, day)).forEach(c => (c.times.length ? c.times : [""]).forEach(tm => {
    const key = `${c.id}|${tm}`; out.push({ c, time: tm, key, done: !!(P.done[day] && P.done[day][key]), pet: ptPet(c.pet) }); }));
  return out.sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
}
function ptDoses(day, petId) {
  const P = pt(), out = [];
  P.meds.filter(m => !m.off && (!petId || m.pet === petId) && ptPet(m.pet) && !ptPet(m.pet).passed && (!ptIsD(m.start) || day >= m.start) && (!ptIsD(m.end) || day <= m.end))
    .forEach(m => m.times.forEach(tm => { const k = `${m.id}|${tm}`, st = (P.doses[day] || {})[k] || ""; out.push({ m, time: tm, k, st, pet: ptPet(m.pet) }); }));
  return out.sort((a, b) => a.time.localeCompare(b.time));
}
function ptRefill(m) {
  const left = m.left === "" || m.left == null ? null : ptNum(m.left), per = Math.max(1, ptNum(m.per) || 1) * Math.max(1, m.times.length);
  return left == null || !m.times.length ? { days: null } : { days: Math.floor(left / per), soon: Math.floor(left / per) <= 5 };
}
const ptShotsDue = petId => pt().shots.filter(s => (!petId || s.pet === petId) && ptIsD(s.due) && ptPet(s.pet) && !ptPet(s.pet).passed).sort((a, b) => a.due.localeCompare(b.due));
const ptVisitsNext = petId => pt().visits.filter(v => (!petId || v.pet === petId) && ptPet(v.pet) && !ptPet(v.pet).passed && ptIsD(v.date) && v.date >= today()).sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
function ptNeeds() {
  const t = today(), N = [], now = typeof nowT === "function" ? nowT() : "23:59";
  ptCareDue(t).filter(x => !x.done && x.time && x.time <= now).forEach(x => N.push({ icon: ptCk(x.c.kind)[1], text: `${x.pet.name}: ${x.c.title}`, sub: `Was due ${hm(x.time)}`, tab: "care", pet: x.pet.id, late: true }));
  ptDoses(t).filter(d => !d.st && d.time <= now).forEach(d => N.push({ icon: "💊", text: `${d.pet.name}: ${d.m.name}`, sub: `Dose at ${hm(d.time)}`, tab: "health", pet: d.pet.id, late: true }));
  ptShotsDue().filter(s => daysUntil(s.due) <= 14).forEach(s => N.push({ icon: "💉", text: `${ptPet(s.pet).name}: ${s.name}`, sub: daysUntil(s.due) < 0 ? `Overdue since ${ptDate(s.due)}` : `Due ${ptRel(s.due)}`, tab: "health", pet: s.pet, late: daysUntil(s.due) < 0 }));
  ptVisitsNext().filter(v => daysUntil(v.date) <= 2).forEach(v => N.push({ icon: "🩺", text: `${ptPet(v.pet).name}: vet visit`, sub: `${ptRel(v.date)}${v.time ? " at " + hm(v.time) : ""}${v.vet ? " · " + v.vet : ""}`, tab: "health", pet: v.pet }));
  ptMeds().forEach(m => { const r = ptRefill(m); if (r.soon) N.push({ icon: "🧴", text: `Refill ${m.name}`, sub: `${ptPet(m.pet).name} · about ${ptPl(r.days, "day")} left`, tab: "health", pet: m.pet }); });
  ptLiving().forEach(p => { const b = ptNextBday(p); if (b && b.days <= 7) N.push({ icon: "🎂", text: b.days ? `${p.name} turns ${b.turns} in ${ptPl(b.days, "day")}` : `${p.name} turns ${b.turns} today! 🎉`, sub: ptDate(b.date), tab: "bday", pet: p.id }); });
  if (ptbHas()) N.push(...ptbNeeds());                           // 12/16 a supply running low, a walk still being timed
  return N;
}
const ptMeds = () => pt().meds.filter(m => !m.off && ptPet(m.pet) && !ptPet(m.pet).passed);
const ptRel = d => { const n = daysUntil(d); return n === 0 ? "today" : n === 1 ? "tomorrow" : n === -1 ? "yesterday" : n > 1 && n < 7 ? `in ${n} days` : n < 0 && n > -7 ? `${-n} days ago` : ptDate(d); };

// ------------------------------------------------------------ photos (this phone's own IndexedDB: pethub.photos)
let PT_DB = null;
const ptDb = () => PT_DB || (PT_DB = new Promise((ok, no) => { const r = indexedDB.open("pethub.photos", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("pics"); r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); PT_DB = null; }; ok(r.result); }; r.onerror = () => { PT_DB = null; no(r.error); }; }));
const ptIdb = async (mode, fn) => { const db = await ptDb(); return new Promise((ok, no) => { const t = db.transaction("pics", mode), s = t.objectStore("pics"), r = fn(s);
  t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error || new Error("not saved")); }); };   // abort = a full phone (review 11/15)
async function ptShrink(file, max) {
  const url = URL.createObjectURL(file);
  try { const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("not a photo")); i.src = url; });
    const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", .84);
  } finally { URL.revokeObjectURL(url); }
}
async function ptPhotoPut(data) { const id = uid() + uid(); await ptIdb("readwrite", s => s.put(data, id)); PT_IMG[id] = data; return id; }
const ptPhotoDel = id => { if (!id) return; delete PT_IMG[id]; try { ptIdb("readwrite", s => s.delete(id)).catch(() => {}); } catch (e) { /* private mode */ } };
async function ptPaint(root) {
  if (typeof document === "undefined") return;
  for (const im of (root || document).querySelectorAll("img[data-ptimg]")) {
    const id = im.dataset.ptimg; if (!id || im.dataset.ptdone === id) continue;
    try { const d = PT_IMG[id] || (PT_IMG[id] = await ptIdb("readonly", s => s.get(id))); if (d) { im.src = d; im.dataset.ptdone = id; im.closest(".pt-pic") && im.closest(".pt-pic").classList.add("has"); } } catch (e) { /* private mode: the emoji stays */ }
  }
}
const ptPaintSoon = () => setTimeout(() => ptPaint(), 0);
// A pet's face: its photo when there is one, its species emoji on its own colour underneath (shows while loading or with no photo).
const ptFace = (p, cls = "") => `<span class="pt-pic ${cls}" style="--tone:${ptTone(p)}"><i aria-hidden="true">${ptSp(p && p.species)[1]}</i>${p && p.photo ? `<img data-ptimg="${esc(p.photo)}" alt="">` : ""}${p && p.passed ? `<em class="pt-rb" aria-hidden="true">🌈</em>` : ""}</span>`;
const ptMemPic = m => m && m.photo ? `<span class="pt-pic pt-mempic"><i aria-hidden="true">${ptMk(m.kind)[1]}</i><img data-ptimg="${esc(m.photo)}" alt=""></span>` : `<span class="pt-pic pt-mempic"><i aria-hidden="true">${ptMk(m && m.kind)[1]}</i></span>`;

// ------------------------------------------------------------ the sheet (one page per tab) + the bottom bar + the phone's back button
function ptSheet() {
  let el = document.getElementById("ptSheet");
  if (!el) { el = document.createElement("div"); el.id = "ptSheet"; el.className = "sheet hidden"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); document.body.appendChild(el); }
  return el;
}
function ptReset() { PT_MSG = ""; PT_EDIT = null; PT_PENDING = ""; PT_MEMPIC = ""; PT_MEMADD = false; PT_FORM = ""; PT_ARM = ""; PT_MEMKIND = ""; }
// fromPop = the phone's back button already took our history step away; any other close takes it away itself, so the
// next back press is never a dead one.
function hidePt(fromPop) {
  const el = document.getElementById("ptSheet"); if (el) el.classList.add("hidden"); PT_OPEN = false; PT_STACK = []; ptReset(); ptTheme(); ptNavEnsure();
  if (!fromPop && PT_HPUSH) { PT_HPUSH = 0; PT_HSKIP++; try { history.back(); } catch (e) { PT_HSKIP = 0; } }
}
function showPt(tab, push) {
  const el = ptSheet(), old = el.querySelector(".sheet-body"), same = PT_OPEN && (!tab || tab === PT_TAB), keep = same && old ? old.scrollTop : 0;
  if (tab && tab !== PT_TAB && push !== false && PT_OPEN) PT_STACK.push(PT_TAB);
  if (tab) PT_TAB = tab; if (!PT_OPEN) ptHist(); PT_OPEN = true;
  const p = ptCur(), plain = PT_TAB === "pet" && p ? p.name : PT_TAB === "ideas" && p ? "For " + p.name : PT_TAB === "add" && PT_EDIT ? "Edit profile" : String(PT_TABS[PT_TAB] || "🐾 Pet Hub").replace(/^\S+\s/, "");
  el.setAttribute("aria-label", plain);                       // plain text (an "&" in a name stays an "&")
  const big = esc(plain);                                     // the board's big title has no leading emoji
  el.innerHTML = `<div class="sheet-body pt-sheet">${ptDeco()}
    <div class="sheet-head pt-head">${PT_STACK.length ? `<button class="pt-round pt-back" data-ptback="1" aria-label="Back">←</button>` : `<button class="pt-round pt-back" data-ptclose="1" aria-label="Back to all my pets">←</button>`}<span class="pt-brand"><span>🐾</span> Pet Hub</span><button class="pt-round" data-ptclose="1" aria-label="Close">✕</button></div>
    <h2 class="pt-title pt-dash pt-pagetitle">${big}</h2>
    <div class="pt-pane">${ptPane()}</div><p class="fine pt-msg" id="ptMsg">${PT_MSG ? "⚠️ " + esc(PT_MSG) : ""}</p>
    <nav class="pt-tabs" aria-label="Pet Hub">${ptNavHtml(PT_TAB)}</nav></div>`;
  el.classList.remove("hidden"); ptTheme();
  if (keep) { const b = el.querySelector(".sheet-body"); b.style.animation = "none"; b.scrollTop = keep; }
  ptPaint(el);
}
const ptMsgShow = () => { const el = document.getElementById("ptMsg"); if (el) el.textContent = PT_MSG ? "⚠️ " + PT_MSG : ""; };
const ptNavFor = tab => ["bday", "mem", "more"].includes(tab) ? tab : ["home", "pet", "all", "needs"].includes(tab) ? "home" : "more";
function ptNavHtml(on) {
  return PT_NAV.map(([k, i, l]) => `<button class="${ptNavFor(on) === k ? "on" : ""}" ${k === "home" ? 'data-ptclose="1"' : `data-pttab="${k}" data-ptroot="1"`}
    aria-current="${ptNavFor(on) === k ? "page" : "false"}"><span aria-hidden="true">${i}</span>${l}</button>`).join("");
}
function ptNavEnsure() {
  if (typeof document === "undefined") return;
  document.body.classList.toggle("pt", ptSet()); document.body.classList.toggle("ptn", ptNight());   // 12/11 the Night look, when this phone picked it
  let n = document.getElementById("ptNav");
  if (!ptSet()) { if (n) n.remove(); return; }
  if (!n) { n = document.createElement("nav"); n.id = "ptNav"; n.className = "pt-nav"; n.setAttribute("aria-label", "Pet Hub"); document.body.appendChild(n); }
  n.innerHTML = ptNavHtml(PT_OPEN ? PT_TAB : "home");
}
// The whole app wears the chosen pet's colour (board: "the entire app visually personalizes itself around that animal").
function ptTheme() { if (typeof document === "undefined") return; const p = PT_OPEN ? ptCur() : null; document.body.style.setProperty("--pt-tone", p ? ptTone(p) : "#ff6b57"); }
function ptPane() {
  const P = { pet: ptPetHtml, bday: ptBdayHtml, mem: ptMemHtml, more: ptMoreHtml, add: ptAddHtml, care: ptCareHtml, health: ptHealthHtml, pass: ptPassHtml, bridge: ptBridgeHtml, needs: ptNeedsHtml, all: ptAllHtml,
    tag: ptTagHtml, sit: ptSitHtml, card: ptCardHtml, team: () => typeof ptsTeamHtml === "function" ? ptsTeamHtml() : "", ach: ptAchHtml, badge: ptBadgeHtml, world: ptWorldHtml, ideas: ptIdeasHtml, ...(ptbHas() ? PTB_PAGES : {}) };   // 12/11 ideas = "For <pet>"   // 11/28 (Scott: "Yes, build it") - Care Team
  if (!ptPets().length && PT_TAB !== "add") return ptAddHtml();
  ptBadgeSweep();                                             // 12/05 - a badge earned by the tap that drew this page
  if (!P[PT_TAB] && PT_TABS[PT_TAB]) { ptbLoad(); return `<p class="pt-hint">Loading…</p>`; }   // 12/16 petbook.js on its way (it redraws when it lands)
  return (P[PT_TAB] || ptPetHtml)();
}
function ptBack() { if (PT_STACK.length) { ptReset(); showPt(PT_STACK.pop(), false); } else hidePt(); }
// One history step while a Pet Hub page is open (PT_HPUSH) and one while the slideshow plays (PT_SHOWPUSH). The back button
// closes the slideshow first, then walks back through the pages, then closes them. PT_HSKIP = steps we took away ourselves.
let PT_HSKIP = 0, PT_HPUSH = 0, PT_SHOWPUSH = 0;
function ptHist() { try { history.pushState({ pt: 1 }, ""); PT_HPUSH = 1; } catch (e) { /* the ✕ still works */ } }
if (typeof window !== "undefined") window.addEventListener("popstate", () => {
  if (typeof MODE === "undefined" || MODE !== "pet") return;
  if (PT_HSKIP) { PT_HSKIP--; return; }
  if (PT_SHOWPUSH) { PT_SHOWPUSH = 0; ptShowClose(true); return; }
  if (!PT_OPEN) return;
  PT_HPUSH = 0;
  if (PT_STACK.length) { ptBack(); ptHist(); } else hidePt(true);
});

// ------------------------------------------------------------ the pet picker row (switch the pet the app is about)
const ptPicker = (tab) => ptPets().length > 1 ? `<div class="pt-picker" role="tablist" aria-label="Choose a pet">${ptPets().map(p => `<button class="${ptCur() && ptCur().id === p.id ? "on" : ""}" data-ptpick="${p.id}" data-ptgo="${tab}" role="tab" aria-selected="${ptCur() && ptCur().id === p.id}">${ptFace(p, "sm")}<b>${esc(p.name)}</b></button>`).join("")}</div>` : "";
const ptDeco = () => `<span class="pt-deco l" aria-hidden="true">🌼<b>🌿</b></span><span class="pt-deco r" aria-hidden="true"><b>🌿</b>🌸</span>`;

// ------------------------------------------------------------ first run = add your first pet
function ptSetupHtml() {
  ptNavEnsure(); if (PT_OPEN) hidePt();
  if (typeof document !== "undefined") document.body.classList.add("ptapp");
  return `<section class="card pt-home pt-hello" aria-label="Welcome to Pet Hub">${ptDeco()}
    <div class="pt-brand"><span>🐾</span> Pet Hub</div>
    <h1 class="pt-title">Every pet's <b>life story</b></h1>
    <p class="pt-sub">Care, birthdays, the vet and every memory - one page for each of your animals.</p>
    <div class="pt-promise">${["🎂 Birthdays & ages", "🦮 Daily care", "🩺 Vet & shots", "🖼️ Memories", "🛂 Pet passport", "🔔 Reminders"].map(w => `<span>${w}</span>`).join("")}</div>
    ${typeof ptsSetupHtml === "function" ? ptsSetupHtml() : ""}${/* 11/28 (Scott: "Yes, build it") - a phone in a sharing family can bring the family's pets in */ ""}
    ${ptPetForm(null, "setup")}
    <p class="fine">Everything stays on this phone. ${PT_ADV}</p></section>`;
}

// ------------------------------------------------------------ HOME: Our Happy Crew (All My Pets)
function ptDashHtml() {
  ptNavEnsure(); if (typeof document !== "undefined") document.body.classList.add("ptapp");
  ptBadgeSweep();                                             // 12/05 - ticking care on Home can earn one
  const t = today(), pets = ptPets(), living = ptLiving(), gone = pets.filter(p => p.passed), tasks = ptCareDue(t), open = tasks.filter(x => !x.done);
  const bdays = living.map(p => ({ p, b: ptNextBday(p) })).filter(x => x.b && x.b.days <= 30).sort((a, b) => a.b.days - b.b.days);
  const gotchas = living.map(p => ({ p, g: ptNextGotcha(p) })).filter(x => x.g && x.g.days <= 30 && x.g.years > 0);
  const otd = ptOnThisDay(), N = ptNeeds(), doses = ptDoses(t).filter(d => !d.st);
  ptPaintSoon();
  return `<section class="card pt-home" aria-label="Pet Hub - all my pets">${ptDeco()}
    <div class="pt-top"><button class="pt-round" data-pttab="all" aria-label="All my pets">👥</button><span class="pt-brand"><span>🐾</span> Pet Hub</span>
      <button class="pt-round pt-bell" data-pttab="needs" aria-label="Needs you${N.length ? ": " + N.length : ""}">🔔${N.length ? `<em>${N.length}</em>` : ""}</button></div>
    <h1 class="pt-title pt-dash">Our Happy Crew</h1><p class="pt-kicker">All My Pets</p>
    <div class="pt-grid">${living.map(p => ptPetCard(p)).join("")}</div>
    <button class="pt-cta" data-ptnew="1"><span aria-hidden="true">＋</span> Add a Pet</button>
    ${otd.length ? `<div class="pt-box pt-otd"><h3>📅 On This Day</h3>${otd.slice(0, 2).map(m => `<button class="pt-row" data-ptpick="${m.pet}" data-ptgo="mem">${ptMemPic(m)}<span class="grow"><b>${esc(m.title)}</b><small>${esc(ptPet(m.pet).name)} · ${ptPl(Number(t.slice(0, 4)) - Number(m.date.slice(0, 4)), "year")} ago today</small></span><em>›</em></button>`).join("")}</div>` : ""}
    <div class="pt-box pt-tasks"><div class="pt-boxhead"><h3>📋 Household Tasks</h3><span>${open.length ? `${tasks.length - open.length}/${tasks.length} done` : tasks.length ? "All done 🐾" : ""}</span></div>
      ${tasks.length ? tasks.slice(0, 8).map(x => ptTaskRow(x, t, true)).join("") + (tasks.length > 8 ? `<button class="pt-more" data-pttab="care">+${tasks.length - 8} more</button>` : "")
        : `<p class="pt-hint">No care set up for today. <button class="pt-link" data-pttab="care">Add feeding, walks…</button></p>`}
      ${doses.length ? doses.slice(0, 4).map(d => `<div class="pt-row pt-dose">${ptFace(d.pet, "xs")}<span class="grow"><b>💊 ${esc(d.m.name)}</b><small>${esc(d.pet.name)} · ${hm(d.time)}${d.m.dose ? " · " + esc(d.m.dose) : ""}</small></span>
          <button class="pt-mini ok" data-ptdose="${d.k}" data-ptst="taken">Given</button></div>`).join("") : ""}
      ${typeof ptsHomeNote === "function" ? ptsHomeNote() : ""}</div>${/* 11/28 (Scott: "Yes, build it") - Care Team: shared with whom, quietly */ ""}
    <div class="pt-box pt-alerts"><div class="pt-boxhead"><h3>🎉 Birthday Alerts <small>(Next 30 Days)</small></h3></div>
      ${bdays.length || gotchas.length ? bdays.map(({ p, b }) => `<button class="pt-row" data-ptpick="${p.id}" data-ptgo="bday">${ptFace(p, "xs")}<span class="grow"><b>${esc(p.name)} ${b.days ? `turns ${b.turns} in ${ptPl(b.days, "day")}!` : `turns ${b.turns} today! 🎂`}</b></span><span class="pt-chip">${prettyDate(b.date)}</span></button>`).join("")
          + gotchas.map(({ p, g }) => `<button class="pt-row" data-ptpick="${p.id}" data-ptgo="mem">${ptFace(p, "xs")}<span class="grow"><b>${esc(p.name)}'s Gotcha Day ${g.days ? `in ${ptPl(g.days, "day")}` : "is today! 🏡"}</b><small>${ptPl(g.years, "year")} with your family</small></span><span class="pt-chip">${prettyDate(g.date)}</span></button>`).join("")
        : `<p class="pt-hint">No birthdays in the next 30 days.</p>`}</div>
    ${gone.length ? `<div class="pt-box pt-gone"><h3>🌈 In loving memory</h3><div class="pt-gonerow">${gone.map(p => `<button data-ptpick="${p.id}" data-ptgo="bridge">${ptFace(p, "sm")}<b>${esc(p.name)}</b></button>`).join("")}</div></div>` : ""}
    <p class="fine pt-adv">${PT_ADV} Everything here stays on this phone.</p>
  </section>`;
}
function ptPetCard(p) {
  const b = ptNextBday(p), sp = ptSp(p.species);
  return `<button class="pt-card" data-ptpick="${p.id}" data-ptgo="pet" style="--tone:${ptTone(p)}" aria-label="${esc(p.name)}, ${esc(p.breed || sp[2])}">
    ${p.photo || p.passed ? ptFace(p, "big") : `<span class="pt-pic big pw-card">${ptWorldSvg(p, 180)}</span>`}<span class="pt-cardfoot"><span class="grow"><b>${esc(p.name)} <i aria-hidden="true">🐾</i></b><small>${esc(p.breed || sp[2])}${b && b.days <= 7 ? ` · 🎂 ${b.days ? "in " + ptPl(b.days, "day") : "today"}` : ""}</small></span><em aria-hidden="true">›</em></span></button>`;
}
function ptTaskRow(x, day, showPet) {
  return `<div class="pt-row pt-task${x.done ? " done" : ""}"><button class="pt-check${x.done ? " on" : ""}" data-ptdone="${x.key}" data-ptday="${day}" aria-pressed="${x.done}" aria-label="${x.done ? "Done" : "Mark done"}: ${esc(x.c.title)}">${x.done ? "✓" : ""}</button>
    <span class="grow"><b>${ptCk(x.c.kind)[1]} ${esc(x.c.title)}</b><small>${showPet ? esc(x.pet.name) + (x.time ? " · " : "") : ""}${x.time ? hm(x.time) : ""}</small>${typeof ptsWhoCare === "function" ? ptsWhoCare(x, day) : ""}</span>${showPet ? ptFace(x.pet, "xs") : ""}</div>`;   // 11/28 (Scott: "Yes, build it") - "Done by Mom · 7:10 AM"
}
function ptOnThisDay() {
  const t = today(), md = t.slice(5);
  return pt().mems.filter(m => ptIsD(m.date) && m.date.slice(5) === md && m.date.slice(0, 4) < t.slice(0, 4) && ptPet(m.pet));
}
function ptAllHtml() {
  return `<div class="pt-grid">${ptPets().map(p => ptPetCard(p)).join("")}</div><button class="pt-cta" data-ptnew="1">＋ Add a Pet</button>
    <div class="pt-box"><h3>🎂 Ages at a glance</h3><div class="pt-ages">${ptPets().map(p => `<button data-ptpick="${p.id}" data-ptgo="pet" style="--tone:${ptTone(p)}">${ptFace(p, "sm")}<b>${esc(p.name)}</b><small>${esc(ptAgeTxt(p) || "age?")}</small></button>`).join("")}</div></div>`;
}

// ------------------------------------------------------------ ONE PET'S PAGE (the storybook)
function ptPetHtml() {
  const p = ptCur(); if (!p) return ptAddHtml();
  if (p.passed) return ptBridgeHtml();
  const t = today(), b = ptNextBday(p), g = ptNextGotcha(p), ms = ptMilestone(p), st = ptStage(p), tasks = ptCareDue(t, p.id), doses = ptDoses(t, p.id);
  const shot = ptShotsDue(p.id)[0], visit = ptVisitsNext(p.id)[0], w = ptOf(pt().weights, p.id).sort((a, c) => a.date.localeCompare(c.date)), lastW = w[w.length - 1];
  const mems = ptOf(pt().mems, p.id), sp = ptSp(p.species);
  return `${ptPicker("pet")}
    <section class="pt-story" style="--tone:${ptTone(p)}">${ptWorldCover(p)}
      <h3>${esc(p.name)}</h3><p>${sp[1]} ${esc(p.breed || sp[2])}${p.sex ? ` · ${p.sex === "f" ? "Girl" : "Boy"}` : ""}${st ? ` · ${st}` : ""}</p>
      ${ptProfStrip(p)}${ptChangePet(p, "pet")}
      <div class="pt-agebig">${p.bday ? `<b>${esc(ptAgeTxt(p, "long"))}</b><small>old${p.est ? " (estimated)" : ""}</small>` : `<button class="pt-link" data-ptedit="${p.id}">Add a birthday or an estimated age</button>`}</div>
      <div class="pt-counts">${b ? `<span><b>${b.days ? b.days : "🎂"}</b><small>${b.days ? `days to birthday #${b.turns}` : `${b.turns} today!`}</small></span>` : ""}
        ${g ? `<span><b>${g.days ? g.days : "🏡"}</b><small>${g.days ? `days to Gotcha Day` : "Gotcha Day!"}</small></span>` : ""}
        ${p.gotcha ? `<span><b>${esc(ptAgeTxt({ bday: p.gotcha }) || "new")}</b><small>with your family</small></span>` : ""}</div>
      ${ms ? `<p class="pt-mile">⭐ ${ms.days ? `Next milestone: <b>${esc(ms.label)}</b> ${ptRel(ms.date)}` : `<b>${esc(ptMileTxt(p, ms))}</b>`}</p>` : ""}
      <button class="pt-cta pt-memories" data-pttab="mem">🖼️ Our Memories <small>${mems.length ? ptPl(mems.length, "moment") : "start the story"}</small></button>
    </section>
    <button class="pt-forbtn" data-pttab="ideas"><span class="pt-foric" aria-hidden="true">✨</span><span class="grow"><b>For ${esc(p.name)}</b><small>Ideas &amp; checklists for ${esc(ptForWho(p))}</small></span><em aria-hidden="true">›</em></button>
    ${ptBadgeStrip(p)}
    <div class="pt-box"><div class="pt-boxhead"><h3>🦮 Today's care</h3><button class="pt-link" data-pttab="care">Edit</button></div>
      ${tasks.length ? tasks.map(x => ptTaskRow(x, t, false)).join("") : `<p class="pt-hint">Nothing set for today. <button class="pt-link" data-pttab="care">Add feeding, walks, grooming…</button></p>`}
      ${doses.map(d => ptDoseRow(d)).join("")}</div>
    <div class="pt-quick">
      <button data-pttab="health" style="--q:#ff8a7a">🩺<b>Health & Records</b><small>${shot ? `${esc(shot.name)} ${daysUntil(shot.due) < 0 ? "overdue" : "due " + ptRel(shot.due)}` : visit ? `Vet ${ptRel(visit.date)}` : "Shots, vet, meds"}</small></button>
      <button data-pttab="pass" style="--q:#7cb7f2">🛂<b>Pet Passport</b><small>${p.chip ? "Microchip saved" : "ID & emergency"}</small></button>
      <button data-pttab="bday" style="--q:#ffc24d">🎂<b>Birthdays</b><small>${b ? ptDate(b.date) : "Add a birthday"}</small></button>
      <button data-pttab="health" data-ptform="weight" style="--q:#6fd3c1">⚖️<b>Weight</b><small>${lastW ? `${lastW.lb} lb · ${ptDate(lastW.date)}` : "Start a growth chart"}</small></button></div>
    <div class="pt-quick2">${/* 11/28 (Scott: "just work your way through them") - sitter sheet, lost-pet tag, card studio */ ""}
      <button data-pttab="sit">🧾 Sitter sheet</button><button data-pttab="tag">🏷️ Lost-pet tag</button><button data-pttab="card">🎨 Make a card</button>${ptbHas() ? `<button data-pttab="book">📖 Memory Book</button><button data-pttab="walks">👣 Walk log</button><button data-pttab="journal">📓 Journal</button>` : ""}</div>
    ${ptFavsBox(p)}
    ${st && PT_STAGE_TIP[st] ? `<p class="pt-tip">💡 <b>${esc(st)}:</b> ${esc(PT_STAGE_TIP[st])} <small>${PT_ADV}</small></p>` : ""}
    <button class="pt-ghost" data-ptedit="${p.id}">✏️ Edit ${esc(p.name)}'s profile</button>`;
}
function ptDoseRow(d) {
  return `<div class="pt-row pt-dose${d.st ? " done" : ""}"><span class="pt-dosetime">${hm(d.time)}</span><span class="grow"><b>💊 ${esc(d.m.name)}</b><small>${d.m.dose ? esc(d.m.dose) : "as the vet said"}${d.st ? ` · ${d.st === "taken" ? "given ✓" : "skipped"}` : ""}</small>${typeof ptsWhoDose === "function" ? ptsWhoDose(d) : ""}</span>
    ${d.st ? `<button class="pt-mini" data-ptdose="${d.k}" data-ptst="">Undo</button>` : `<button class="pt-mini ok" data-ptdose="${d.k}" data-ptst="taken">Given</button><button class="pt-mini" data-ptdose="${d.k}" data-ptst="skipped">Skip</button>`}</div>`;
}

// ------------------------------------------------------------ BIRTHDAYS & AGES
function ptBdayHtml() {
  const living = ptLiving(), up = living.map(p => ({ p, b: ptNextBday(p) })).filter(x => x.b).sort((a, b) => a.b.days - b.b.days), first = up[0];
  const base = new Date(Number(today().slice(0, 4)), Number(today().slice(5, 7)) - 1 + PT_MONTH, 1), Y = base.getFullYear(), M = base.getMonth();
  const marks = {};
  living.forEach(p => { [[p.bday, "🎂"], [p.gotcha, "🏡"]].forEach(([d, ic]) => { if (!ptIsD(d)) return; const mm = Number(d.slice(5, 7)) - 1; if (mm !== M) return;
    const day = Math.min(Number(d.slice(8, 10)), new Date(Y, M + 1, 0).getDate()); (marks[day] = marks[day] || []).push({ p, ic }); }); });
  const lead = new Date(Y, M, 1).getDay(), days = new Date(Y, M + 1, 0).getDate(), isNow = Y === Number(today().slice(0, 4)) && M === Number(today().slice(5, 7)) - 1;
  const cells = [...Array(lead).fill(""), ...Array.from({ length: days }, (_, i) => i + 1)];
  ptPaintSoon();
  return `${first ? `<section class="pt-party" style="--tone:${ptTone(first.p)}">${ptFace(first.p, "party")}<span class="pt-hat" aria-hidden="true">🥳</span>
      <div class="pt-bubble"><b>${esc(first.p.name)} turns ${first.b.turns}</b><span>${first.b.days ? `in ${ptPl(first.b.days, "day")}!` : "today! 🎉"}</span>
        <button class="pt-mini ok pt-partycard" data-ptpick="${first.p.id}" data-ptgo="card" data-ptcardkind="bday">🎨 Make the card</button></div><span class="pt-cake" aria-hidden="true">🎂</span></section>`
    : `<p class="pt-hint">Add a birthday (or an estimated age) to a pet's profile and the countdown starts here.</p>`}
    ${living.length ? `<button class="pt-slidebtn" data-pttab="card"><span class="pt-slidepic pt-studioic" aria-hidden="true">🎨</span><span class="grow"><b>Card Studio</b><small>Birthday & Gotcha Day cards to save and share</small></span><span class="pt-play" aria-hidden="true">›</span></button>` : ""}
    <div class="pt-box pt-cal"><div class="pt-calhead"><button data-ptmonth="-1" aria-label="Previous month">←</button><b>${base.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</b><button data-ptmonth="1" aria-label="Next month">→</button></div>
      <div class="pt-calgrid">${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => `<span class="dow">${d}</span>`).join("")}${cells.map(d => d === "" ? `<span></span>`
        : `<span class="${marks[d] ? "mark" : ""}${isNow && d === Number(today().slice(8, 10)) ? " now" : ""}" ${marks[d] ? `title="${esc(marks[d].map(x => x.p.name + (x.ic === "🎂" ? " birthday" : " Gotcha Day")).join(", "))}"` : ""}>${marks[d] ? `<em>${marks[d][0].ic === "🎂" ? "🐾" : "🏡"}</em>` : d}</span>`).join("")}</div></div>
    <div class="pt-box"><h3>🎁 Upcoming Pet Birthdays</h3>${up.length ? up.map(({ p, b }) => `<button class="pt-row" data-ptpick="${p.id}" data-ptgo="pet">${ptFace(p, "xs")}<span class="grow"><b>${esc(p.name)}</b><small>${b.days ? `Turns ${b.turns} in ${ptPl(b.days, "day")}!` : `Turns ${b.turns} today!`}</small></span><span class="pt-chip">${prettyDate(b.date)}</span><em>›</em></button>`).join("")
      : `<p class="pt-hint">No birthdays saved yet.</p>`}</div>
    ${first ? `<button class="pt-slidebtn" data-ptshow="${first.p.id}"><span class="pt-slidepic">${ptFace(first.p, "sm")}</span><span class="grow"><b>Create Birthday Slideshow</b><small>${esc(first.p.name)}'s best moments, year by year</small></span><span class="pt-play" aria-hidden="true">▶</span></button>` : ""}
    <div class="pt-box"><h3>🎂 Pet Ages at a Glance</h3><div class="pt-ages">${ptPets().map(p => `<button data-ptpick="${p.id}" data-ptgo="${p.passed ? "bridge" : "pet"}" style="--tone:${ptTone(p)}">${ptFace(p, "sm")}<b>${esc(p.name)}</b><small>${esc(ptAgeTxt(p) || "age?")}</small></button>`).join("")}</div></div>`;
}

// ------------------------------------------------------------ MEMORY MOMENTS (the life journey)
function ptJourney(p) {
  const mems = ptOf(pt().mems, p.id).filter(m => ptIsD(m.date)), out = mems.map(m => ({ ...m, real: true }));
  if (ptIsD(p.gotcha) && !mems.some(m => m.kind === "home")) out.push({ id: "", pet: p.id, kind: "home", title: "First Day Home", date: p.gotcha, photo: "", real: false });
  if (ptIsD(p.bday) && !p.est) { const b1 = addDays(p.bday, 0).replace(/^\d{4}/, String(Number(p.bday.slice(0, 4)) + 1));
    if (b1 <= today() && !mems.some(m => m.kind === "bday" && m.date.slice(0, 4) === b1.slice(0, 4))) out.push({ id: "", pet: p.id, kind: "bday", title: "First Birthday", date: b1, photo: "", real: false }); }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
function ptMemHtml() {
  const p = ptCur(); if (!p) return ptAddHtml();
  const J = ptJourney(p), pics = ptOf(pt().mems, p.id).filter(m => m.photo).sort((a, b) => a.date.localeCompare(b.date));
  const thenP = pics[0], nowP = pics.length > 1 ? pics[pics.length - 1] : null, otd = ptOnThisDay().filter(m => m.pet === p.id);
  ptPaintSoon();
  return `${ptPicker("mem")}
    <div class="pt-journeyhead">${ptFace(p, "sm")}<b>${esc(p.name)}'s Life Journey</b></div>
    ${otd.length ? `<div class="pt-box pt-otd"><h3>📅 On This Day</h3>${otd.map(m => `<div class="pt-row">${ptMemPic(m)}<span class="grow"><b>${esc(m.title)}</b><small>${ptPl(Number(today().slice(0, 4)) - Number(m.date.slice(0, 4)), "year")} ago</small></span></div>`).join("")}</div>` : ""}
    ${PT_MEMADD ? ptMemForm(p) : `<button class="pt-cta" data-ptmemnew="1">📸 Add Memory</button>`}
    <ol class="pt-timeline">${J.map(m => `<li>${ptMemPic(m)}<span class="grow"><b>${esc(m.title || ptMk(m.kind)[2])}</b><small>${ptDate(m.date)}${p.bday && !p.est && m.date >= p.bday ? ` · age ${esc(ptAgeTxt(p, "short", m.date))}` : ""}</small>${m.note ? `<span class="pt-note">${esc(m.note)}</span>` : ""}</span>
        <span class="pt-heart" aria-hidden="true">${m.kind === "bday" ? "🎂" : m.kind === "home" ? "🏡" : "♡"}</span>${m.real ? `<button class="pt-x" data-ptdel="mems:${m.id}" aria-label="Delete ${esc(m.title)}">✕</button>` : ""}</li>`).join("")
      || `<li class="pt-empty">Start ${esc(p.name)}'s story: the first photo, the day they came home, a favourite walk.</li>`}</ol>
    ${pics.length ? `<div class="pt-box"><h3>📖 Scrapbook</h3><div class="pt-scrap">${pics.slice(-9).reverse().map((m, i) => `<figure style="--r:${[-4, 3, -2, 5, -3, 2, -5, 4, -1][i % 9]}deg">${ptMemPic(m)}<figcaption>${esc(m.title)}</figcaption></figure>`).join("")}</div></div>` : ""}
    ${thenP && nowP ? `<div class="pt-box"><h3>🖼️ Then & Now</h3><div class="pt-thennow"><figure>${ptMemPic(thenP)}<figcaption><b>Then</b><small>${p.bday && !p.est ? esc(ptAgeTxt(p, "short", thenP.date)) : ptMonthYr(thenP.date)}</small></figcaption></figure>
        <span class="pt-arrow" aria-hidden="true">➜</span><figure>${ptMemPic(nowP)}<figcaption><b>Now</b><small>${p.bday && !p.est ? esc(ptAgeTxt(p, "short", nowP.date)) : ptMonthYr(nowP.date)}</small></figcaption></figure></div></div>` : ""}
    ${pics.length >= 2 ? `<button class="pt-slidebtn" data-ptshow="${p.id}"><span class="pt-slidepic">${ptFace(p, "sm")}</span><span class="grow"><b>Play ${esc(p.name)}'s slideshow</b><small>${ptPl(pics.length, "photo")}, oldest first</small></span><span class="pt-play" aria-hidden="true">▶</span></button>` : ""}
    ${ptbHas() && J.length ? ptbBookBtn(p) : ""}`;
}
function ptMemForm(p) {
  return `<form class="pt-form pt-box" data-ptmem="${p.id}"><h3>📸 New memory for ${esc(p.name)}</h3>
    <div class="pt-memkinds">${(pick => PT_MEMK.map(([k, i, l]) => `<label><input type="radio" name="kind" value="${k}" ${k === pick ? "checked" : ""}><span>${i}<small>${l}</small></span></label>`).join(""))(
      PT_MEMK.some(m => m[0] === PT_MEMKIND) ? PT_MEMKIND : ptOf(pt().mems, p.id).some(m => m.kind === "home") ? "photo" : "home")}</div>
    <label class="field">Title<input name="title" maxlength="60" placeholder="e.g. Beach Adventure"></label>
    <label class="field">Date<input name="date" type="date" value="${today()}" max="${today()}" required></label>
    <label class="field">The story (optional)<textarea name="note" rows="2" maxlength="400" placeholder="What happened, who was there, the funny part"></textarea></label>
    <div class="pt-photoin">${PT_MEMPIC ? `<span class="pt-pic pt-mempic has"><img src="${PT_MEMPIC}" alt="Chosen photo"></span>` : ""}<label class="pt-ghost">📷 ${PT_MEMPIC ? "Change photo" : "Add a photo"}<input type="file" accept="image/*" data-ptmempic="1" hidden></label></div>
    <div class="pt-formbtns"><button class="pt-cta">Save memory</button><button type="button" class="pt-ghost" data-ptmemnew="0">Cancel</button></div></form>`;
}

// ------------------------------------------------------------ ADD / EDIT A PET (board screen 4)
function ptAddHtml() { return ptPetForm(PT_EDIT ? ptPet(PT_EDIT) : null, "pet"); }
function ptPetForm(p, how) {
  const v = p || {}, sp = v.species || "dog", photo = PT_PENDING || "";
  const hasPhoto = !!(PT_PENDING || v.photo);
  ptPaintSoon();
  return `<form class="pt-form pt-addform${v.est ? " pt-est" : ""}" data-ptpetform="${how}" ${p ? `data-ptid="${p.id}"` : ""}>
    ${how === "setup" ? `<label class="field">Your first name (optional)<input name="owner" maxlength="30" autocomplete="given-name" placeholder="e.g. Scott" value="${esc(S.name || "")}"></label>` : `<p class="pt-sub">${p ? `Update ${esc(p.name)}'s profile.` : "Create a profile for your new family member!"}</p>`}
    <h3><span class="pt-step">1</span> Choose a Species</h3>
    <div class="pt-species">${PT_SPECIES.map(([k, i, l]) => `<label><input type="radio" name="species" value="${k}" ${sp === k ? "checked" : ""}><span>${i}<b>${l}</b></span></label>`).join("")}</div>
    <h3><span class="pt-step">2</span> Pet Details</h3>
    <label class="field">Name *<input name="name" maxlength="30" required placeholder="e.g. Biscuit" value="${esc(v.name || "")}"></label>
    <label class="field">Breed or kind (optional)<input name="breed" maxlength="40" placeholder="e.g. Golden Retriever" value="${esc(v.breed || "")}"></label>
    <div class="pt-agechoice"><label><input type="radio" name="agehow" value="date" ${!v.est ? "checked" : ""}> I know the birthday</label><label><input type="radio" name="agehow" value="est" ${v.est ? "checked" : ""}> Rescue: about how old</label></div>
    <div class="pt-agein"><label class="field pt-bdayf">Birthday<input name="bday" type="date" max="${today()}" value="${!v.est && ptIsD(v.bday) ? v.bday : ""}"></label>
      <div class="pt-estf"><label class="field">Years<input name="ey" type="number" min="0" max="60" inputmode="numeric" value="${v.est && v.bday ? (ptAge(v.bday) || {}).y || 0 : ""}"></label><label class="field">Months<input name="em" type="number" min="0" max="11" inputmode="numeric" value="${v.est && v.bday ? (ptAge(v.bday) || {}).m || 0 : ""}"></label></div></div>
    <label class="field">Gotcha Day <small>(the day they joined your family)</small><input name="gotcha" type="date" max="${today()}" value="${ptIsD(v.gotcha) ? v.gotcha : ""}"></label>
    <div class="pt-two"><label class="field">Boy or girl<select name="sex"><option value="">-</option><option value="m" ${v.sex === "m" ? "selected" : ""}>Boy</option><option value="f" ${v.sex === "f" ? "selected" : ""}>Girl</option></select></label>
      <label class="field">Colour / markings<input name="look" maxlength="40" placeholder="e.g. Golden" value="${esc(v.look || "")}"></label></div>
    <div class="pt-tones" role="radiogroup" aria-label="Pet Hub colour for this pet">${PT_TONES.map((c, i) => `<label style="--tone:${c}"><input type="radio" name="color" value="${c}" ${(v.color || PT_TONES[ptPets().length % PT_TONES.length]) === c ? "checked" : ""} aria-label="Colour ${i + 1}"><span></span></label>`).join("")}</div>
    <h3><span class="pt-step">3</span> Profile Photo</h3>
    <div class="pt-photoin">${hasPhoto ? `<span class="pt-pic pt-hero has">${photo ? `<img src="${photo}" alt="Chosen photo">` : `<img data-ptimg="${esc(v.photo)}" alt="">`}</span>` : `<span class="pt-pic pt-hero"><i aria-hidden="true">${ptSp(sp)[1]}</i></span>`}
      <label class="pt-dash">📷 ${hasPhoto ? "Change the photo" : "Add a profile photo (or take a new one)"}<input type="file" accept="image/*" data-ptphoto="1" hidden></label></div>
    ${ptAboutForm(v)}
    ${!p ? `<label class="pt-check2"><input type="checkbox" name="starter" checked> Start with a simple daily routine for this <span class="pt-startname">${esc(ptSp(sp)[2].toLowerCase())}</span> (change it any time)</label>` : ""}
    <button class="pt-cta">${p ? "Save" : "Continue"} <span aria-hidden="true">→</span></button>
  </form>
  ${p ? `<div class="pt-danger">${p.passed ? `<button type="button" class="pt-ghost" data-ptunbridge="${p.id}">Undo Rainbow Bridge</button>` : `<button type="button" class="pt-ghost" data-ptbridgeask="${p.id}">🌈 In loving memory…</button>`}
      <button type="button" class="pt-ghost warn" data-ptremove="${p.id}">${PT_ARM === "rm:" + p.id ? "Tap again to remove " + esc(p.name) + " and everything saved for them" : "Remove this pet"}</button></div>` : ""}`;
}

// ------------------------------------------------------------ 12/11 SPOIL MY PET: the profile strip, Change Pet, favorites, the form's section 4
function ptForWho(p) {               // "an active, large dog" from what is known
  const pl = ptPlayOf(p), sz = ptSizeTxt(p.size || ptSizeGuess(p)), w = [pl ? pl[2].toLowerCase() : "", sz.toLowerCase(), p.species === "other" ? "pet" : ptSp(p.species)[2].toLowerCase()].filter(Boolean).join(", ").replace(/, (\S+)$/, " $1");
  return (/^[aeiou]/.test(w) ? "an " : "a ") + w;
}
function ptProfStrip(p) {
  const age = ptAgeTxt(p), w = ptLastW(p), sz = p.size || ptSizeGuess(p), pl = ptPlayOf(p);
  const sizeTxt = sz ? `${p.size ? "" : "≈ "}${ptSizeTxt(sz)}${w ? ` (${w.lb} lb)` : ""}` : w ? `${w.lb} lb` : "";
  const al = p.allergy ? `<span class="pt-al warn" title="Allergies">⚠️ <b>Allergies: ${esc(p.allergy)}</b></span>` : p.noAllergy ? `<span class="pt-al ok">💚 <b>No Known Allergies</b></span>`
    : `<button class="pt-al unk" data-ptedit="${p.id}">🩹 <b>Allergies?</b> Add</button>`;
  return `<div class="pt-prof" aria-label="${esc(p.name)}'s profile">${age ? `<span>📅 <b>${esc(age)}</b></span>` : ""}${sizeTxt ? `<span title="${p.size ? "Size" : "Suggested from the last weight"}">📏 <b>${esc(sizeTxt)}</b></span>` : ""}${pl ? `<span>${pl[1]} <b>${pl[2]}</b></span>` : ""}${al}</div>`;
}
function ptChangePet(p, go) {
  const opts = ptPets().map(x => `<option value="${esc(x.id)}" ${x.id === p.id ? "selected" : ""}>${esc(x.name)}${x.passed ? " 🌈" : ""}</option>`).join("");
  return `<label class="pt-chg"><span aria-hidden="true">Change Pet <i>▾</i></span><select data-ptchange="${go}" aria-label="Change pet (now ${esc(p.name)})">${opts}<option value="+">＋ Add a pet</option></select></label>`;
}
function ptFavsBox(p) {
  const F = p.favs || {};
  return `<div class="pt-box pt-favs"><div class="pt-boxhead"><h3>❤️ ${esc(p.name)}'s Favorites</h3></div>${ptFavKeys(p).map(k => { const [, ic, l] = PT_FAVK.find(x => x[0] === k), v = F[k] || "";
    if (PT_FORM === "fav:" + k) return `<form class="pt-row pt-favform" data-ptfavform="${k}" data-ptid="${esc(p.id)}"><span class="pt-careic" aria-hidden="true">${ic}</span><input name="v" maxlength="40" value="${esc(v)}" placeholder="${esc(l)}" aria-label="${esc(l)}" autofocus><button class="pt-mini ok">Save</button><button type="button" class="pt-mini" data-ptfav="">Cancel</button></form>`;
    return `<button class="pt-row pt-fav${v ? " on" : ""}" data-ptfav="${k}" aria-label="${esc(l)}: ${v ? esc(v) : "not set, add"}"><span class="pt-careic" aria-hidden="true">${ic}</span><span class="grow"><small>${esc(l)}</small><b>${v ? esc(v) : "Add"}</b></span><span class="pt-heart" aria-hidden="true">${v ? "♥" : "♡"}</span></button>`; }).join("")}</div>`;
}
function ptAboutForm(v) {
  const g = v.id ? ptSizeGuess(v) : "", w = v.id ? ptLastW(v) : null;
  return `<details class="pt-about"${v.size || v.play || v.allergy || v.noAllergy ? " open" : ""}><summary><span class="pt-step">4</span> Size, play style &amp; allergies <small>(optional)</small></summary><input type="hidden" name="about" value="1">
    <label class="field">Size<select name="size"><option value="">Not set</option>${PT_SIZES.map(([k, l]) => `<option value="${k}" ${v.size === k ? "selected" : ""}>${l}</option>`).join("")}</select></label>
    ${g ? `<p class="pt-hint">The last weight (${w.lb} lb) suggests <b>${ptSizeTxt(g)}</b>.</p>` : ""}
    <p class="pt-flabel">Play style</p><div class="pt-plays">${[["", "🤷", "Not sure"], ...PT_PLAYS].map(([k, i, l]) => `<label><input type="radio" name="play" value="${k}" ${(v.play || "") === k ? "checked" : ""}><span>${i}<b>${l}</b></span></label>`).join("")}</div>
    <label class="field">Allergies<input name="allergy" maxlength="80" placeholder="e.g. Chicken, grass" value="${esc(v.allergy || "")}"></label>
    <label class="pt-check2"><input type="checkbox" name="noallergy" ${v.noAllergy ? "checked" : ""}> No known allergies</label>
    <p class="fine pt-adv">Kept on this phone (and in your backup if it's on). ${PT_ADV}</p></details>`;
}

// ------------------------------------------------------------ 12/11 "FOR <PET>": ideas and checklists from the pet's species, age, size and play style.
// Written here, general information only: no products, brands, prices or links out. Checklist ticks stay on the pet (p.ideas); a few tick themselves from its records.
function ptIdeas(p) {
  const sp = p.species, st = ptStage(p), sz = p.size || ptSizeGuess(p), pl = p.play || "", t = today(), L = [];
  const SP = ptSp(sp)[2], ST = st || "", SZ = ptSizeTxt(sz), PL = (ptPlayOf(p) || ["", "", ""])[2];
  const add = (g, k, ic, title, d, tags, more) => L.push({ g, k, ic, t: title, d, tags: (tags || []).filter(Boolean), ...(more || {}) });
  const dogcat = sp === "dog" || sp === "cat";
  // PLAY
  const P = {
    dog: { active: ["🎾", "Two good outings a day", "Active dogs usually do best with a long walk or run plus a game of fetch. A sniff walk tires the brain as well as the legs."],
      calm: ["🛋️", "Gentle games", "Short, slow walks and easy games like find-the-treat suit a calm dog."],
      chewer: ["🦴", "Safe chew time", "Give chews bigger than the mouth and take them away once they get small enough to swallow. Keep shoes and cables out of reach."],
      social: ["🐕", "Play dates", "A friendly dog it already knows, on neutral ground. Keep first meetings short and end on a good note."] },
    cat: { active: ["🪶", "Wand-toy hunts", "Two short hunts a day. Let it catch the toy at the end so the hunt finishes."],
      calm: ["🪟", "A window perch", "A sunny spot by a window to watch birds keeps an indoor cat busy."],
      chewer: ["🧶", "A chew-safe home", "Keep string, ribbon, hair ties and cords out of reach."],
      social: ["🤝", "Play together every day", "Ten minutes of play just before a meal."] },
    bird: { active: ["🔁", "New toys each week", "Swap a few toys every week so the cage stays interesting."], chewer: ["🪵", "Safe things to shred", "Plain paper and untreated wood, no glue or paint."],
      social: ["🎶", "Talk and sing together", "Birds that like company enjoy a chat and a song every day."], calm: ["🌿", "A quiet corner", "One side of the cage away from busy doors and drafts."] },
    rabbit: { chewer: ["🥕", "Chew sticks and cardboard", "Give plenty to chew and cover cords."], social: ["🐇", "Company", "Rabbits usually like company of their own kind. Ask your vet about bonding."],
      active: ["🏃", "Room to zoom", "Daily floor time in a rabbit-safe room."], calm: ["🛏️", "A hide box", "Somewhere to retreat to when it wants quiet."] },
    horse: { active: ["🐎", "Mix up the work", "Trails, poles and hills keep an active horse interested."], calm: ["🪮", "Grooming time", "A slow grooming session doubles as bonding."],
      social: ["👬", "Turnout with friends", "Time out with other horses every day if you can."], chewer: ["🌾", "Hay to keep busy", "Slow feeders and hay through the day help a horse that chews wood."] },
  };
  const pk = (P[sp] || {})[pl]; if (pk) add("play", `play-${sp}-${pl}`, pk[0], pk[1], pk[2], [PL, SP]);
  const base = {
    dog: [["🧩", "Puzzle meals", "Let one meal a day take longer: scatter food in the grass or use a puzzle bowl or snuffle mat."], ["🎓", "Five-minute training", "Two or three short sessions a day: sit, wait, come. Stop while it's still fun."]],
    cat: [["📦", "Boxes and high spots", "A cardboard box to hide in and a shelf to climb."], ["🔍", "Treat hide-and-seek", "Hide a few treats around the room for it to find."]],
    bird: [["🎁", "Foraging fun", "Wrap a treat in plain paper for it to unwrap."], ["🕊️", "Out-of-cage time", "Time out every day in a safe room: windows shut, fans off."]],
    rabbit: [["⛏️", "A dig box", "A box of shredded paper to dig in."]],
    horse: [["🚧", "Groundwork games", "Lead over poles, back up, stand still: short and calm."]],
    reptile: [["🌿", "Change the layout", "Move a branch or a hide every few weeks so there is something new to explore."]],
    fish: [["🪸", "Rearrange slowly", "Move one decoration at a time so the fish are not stressed."]],
    other: [["💞", "Time together", "A few minutes of calm handling or play every day."]],
  };
  (base[sp] || base.other).forEach(([ic, a, d], i) => add("play", `play-${sp}-${i}`, ic, a, d, [SP]));
  if (sp === "dog" && sz === "s") add("play", "play-dog-small", "🐾", "Small legs, soft landings", "Lift it down from sofas and beds: the jumps add up for small dogs.", [SZ]);
  if (sp === "dog" && sz === "l") add("play", "play-dog-large", "🏊", "Easy on big joints", "Swimming and long walks are easy on big joints. Ask your vet when a growing big dog can start running hard.", [SZ]);
  // TREATS & FOOD
  if (p.allergy) add("food", "food-allergy", "⚠️", `Check labels for: ${p.allergy}`, "Treats and chews count too. Ask your vet before changing food.", ["Allergies"], { chk: true });
  else if (p.noAllergy) add("food", "food-noallergy", "💚", "No known allergies", "Add new foods one at a time and watch for a few days for itching or an upset tummy.", ["Allergies"]);
  else add("food", "food-addallergy", "📝", "Add allergies to the profile", "So the family and sitters can see them at a glance.", ["Allergies"], { go: `data-ptedit="${esc(p.id)}"`, goTxt: "Add" });
  if (["dog", "cat", "rabbit", "bird", "horse"].includes(sp)) add("food", "food-treats", "🍪", "Treats in moderation", "A common guide: treats are no more than about a tenth of the day's food.", [SP]);
  if (sp === "fish") add("food", "food-fish", "🐟", "Small meals", "Feed only what it finishes in a couple of minutes.", [SP]);
  else add("food", "food-water", "💧", "Fresh water every day", "Clean bowl or bottle, topped up daily.", [SP], { chk: true });
  if (sp === "dog") add("food", "food-dog-keepaway", "🚫", "Keep away from dogs", "Chocolate, grapes and raisins, onions and garlic, and the sweetener xylitol.", [SP]);
  if (sp === "cat") add("food", "food-cat-keepaway", "🚫", "Keep away from cats", "Lilies (every part of the plant), onions and garlic, and chocolate.", [SP]);
  if (sp === "dog" && sz === "l") add("food", "food-dog-slow", "🐢", "Slow down a fast eater", "A puzzle bowl or a meal spread out on a mat slows gulping.", [SZ]);
  if (sp === "rabbit") add("food", "food-rabbit-hay", "🌾", "Hay first", "Most of a rabbit's diet is hay, with fresh greens every day.", [SP]);
  if (sp === "bird") add("food", "food-bird-veg", "🥦", "Fresh vegetables", "Alongside its usual food. Ask your vet which ones are safe for its kind.", [SP]);
  if (sp === "cat") add("food", "food-cat-small", "🍽️", "Little and often", "Several small meals suit many cats.", [SP]);
  // GEAR (a checklist; the lost-pet tag ticks itself)
  const tagged = !!(p.lost && typeof ptLost === "function" && ptPhDigits(ptLost(p).ph)) || !!p.tag;
  if (["dog", "cat", "rabbit", "horse"].includes(sp)) add("gear", "gear-tag", "🏷️", "A lost-pet tag", "With your phone number, on the collar or the carrier.", ["Safety"], { auto: tagged, go: 'data-pttab="tag"', goTxt: "Make one" });
  const G = {
    dog: [["🦮", "A collar or harness that fits", "Two fingers should slide under it."], ["🛏️", sz === "l" ? "A big bed to stretch out on" : "A bed it can stretch out on", "Big enough to lie flat out."], ["🧻", "Bags by the leash", "So no walk starts without them."]],
    cat: [["🧳", "A carrier it's used to", "Leave it out with a blanket so vet trips are easier."], ["🪵", "A tall scratching post", "Taller than the cat stretched out."], ["🚽", "Enough litter boxes", "A common guide: one per cat, plus one."]],
    bird: [["🪹", "Perches of different widths", "Easier on the feet than one size."], ["🌙", "A cover for night", "Helps it sleep through."]],
    rabbit: [["🏠", "A hide box", "Somewhere to retreat to."], ["🧺", "A litter tray with hay", "Many rabbits learn to use one."]],
    horse: [["🪰", "Fly protection for the season", "A mask or sheet when the flies are out."], ["🧰", "A hoof pick in the grooming kit", "Check the feet every day."]],
    reptile: [["🌡️", "A thermometer at each end", "So the warm and cool sides are right."], ["💡", "Lights on a schedule", "Ask your vet or keeper when the UV light needs changing."]],
    fish: [["🧪", "A water test kit", "Check the water regularly."], ["🌡️", "A thermometer", "And a heater if the fish are tropical."]],
  };
  (G[sp] || []).forEach(([ic, a, d], i) => add("gear", `gear-${sp}-${i}`, ic, a, d, [i === 1 && sp === "dog" ? SZ : SP], { chk: true }));
  if (sp === "dog" && sz === "s") add("gear", "gear-dog-sweater", "🧥", "A sweater for cold walks", "Small dogs feel the cold first.", [SZ], { chk: true });
  // HEALTH (most tick themselves from the records)
  const visits = pt().visits.filter(v => v.pet === p.id && ptIsD(v.date) && v.date <= t && v.date >= addDays(t, -365)), lw = ptLastW(p), shots = pt().shots.filter(x => x.pet === p.id);
  const overdue = shots.some(x => ptIsD(x.due) && x.due < t);
  if (sp !== "fish") add("health", "health-vet", "🩺", st === "Senior" ? "Vet checks (seniors: ask about twice a year)" : "A vet check in the last 12 months", visits.length ? `Last visit ${ptDate(visits.map(v => v.date).sort().pop())}.` : "No visit saved in the last 12 months.", [ST], { auto: visits.length > 0, go: 'data-pttab="health"', goTxt: "Health" });
  if (["dog", "cat", "rabbit", "horse"].includes(sp)) add("health", "health-weight", "⚖️", "Weight checked this month", lw ? `Last weight ${lw.lb} lb on ${ptDate(lw.date)}.` : "No weight saved yet.", [SZ], { auto: !!(lw && lw.date >= addDays(t, -31)), go: 'data-pttab="health" data-ptform="weight"', goTxt: "Add weight" });
  if (["dog", "cat", "rabbit", "horse"].includes(sp)) add("health", "health-chip", "🔖", "Microchip number saved", p.chip ? "Saved in the Pet Passport." : "Keep it in the Pet Passport for a lost-pet call.", ["Safety"], { auto: !!p.chip, go: 'data-pttab="pass"', goTxt: "Passport" });
  if (shots.length) add("health", "health-shots", "💉", "Shots up to date", overdue ? "One or more shots are past due." : "Nothing past due.", [SP], { auto: !overdue, go: 'data-pttab="health"', goTxt: "Shots" });
  if (dogcat) add("health", "health-teeth", "🪥", "Teeth checked this week", "Look for red gums or a bad smell; ask your vet about brushing.", [SP], { chk: true });
  if (["dog", "cat", "rabbit", "bird"].includes(sp)) add("health", "health-nails", "✂️", "Nails trimmed", "Ask your vet or groomer to show you how.", [SP], { chk: true });
  if (sp === "horse") add("health", "health-farrier", "🐴", "Farrier visit booked", "Feet trimmed or shod on a regular schedule.", [SP], { chk: true });
  if (dogcat) add("health", "health-fleas", "🐜", "A flea and tick plan", "Ask your vet what suits where you live.", [SP], { chk: true });
  // LIFE STAGE
  if (st && PT_STAGE_TIP[st]) add("stage", `stage-${st.toLowerCase()}-tip`, "⭐", st, PT_STAGE_TIP[st], [ST]);
  if (/Puppy|Kitten|Young|Baby|Juvenile|Foal|Hatchling/.test(st)) { add("stage", "stage-young-world", "🌍", "Meet the world gently", "New sounds, people and surfaces, a little at a time.", [ST], { chk: true });
    add("stage", "stage-young-routine", "⏰", "Same routine every day", "Meals, potty breaks and naps at the same times.", [ST], { chk: true }); }
  if (st === "Adult") add("stage", "stage-adult", "📆", "Keep the routine", "Regular meal times and daily play help keep weight steady.", [ST]);
  if (st === "Senior") { add("stage", "stage-senior-comfort", "🛏️", "Comfort first", "A soft bed, rugs on slippery floors, and shorter, more frequent walks.", [ST], { chk: true });
    add("stage", "stage-senior-watch", "👀", "Watch for changes", "Eating, drinking, sleeping or moving differently: tell your vet.", [ST]); }
  if (!st) add("stage", "stage-none", "🎂", "Add a birthday or an estimated age", "Then this page adds ideas for its life stage.", [], { go: `data-ptedit="${esc(p.id)}"`, goTxt: "Add" });
  return L;
}
function ptIdeasHtml() {
  const p = ptCur(); if (!p || p.passed) return `${ptPicker("ideas")}<p class="pt-hint">${p ? `${esc(p.name)}'s story is kept on the Rainbow Bridge page. 🌈 ` : ""}Ideas are for the pets with you now.</p>`;
  const all = ptIdeas(p), g = PT_IGRP.some(x => x[0] === PT_IG) ? PT_IG : "all", L = all.filter(x => g === "all" || x.g === g), I = p.ideas || {}, sz = p.size || ptSizeGuess(p), pl = ptPlayOf(p);
  const box = all.filter(x => x.chk || x.auto != null), done = box.filter(x => x.auto != null ? x.auto : I[x.k]).length;
  ptPaintSoon();
  const card = x => { const on = x.auto != null ? x.auto : !!I[x.k];
    const tick = x.auto != null ? `<span class="pt-iauto${on ? " on" : ""}">${on ? "✓ Done" : "Not yet"}<small>from your records</small></span>`
      : x.chk ? `<button class="pt-check${on ? " on" : ""}" data-ptidea="${x.k}" aria-pressed="${on}" aria-label="${on ? "Done" : "Mark done"}: ${esc(x.t)}">${on ? "✓" : ""}</button>` : "";
    return `<div class="pt-idea${on ? " done" : ""}" data-g="${x.g}"><span class="pt-ideaic" aria-hidden="true">${x.ic}</span><span class="grow"><b>${esc(x.t)}</b><small>${esc(x.d)}</small>
      ${x.tags.length ? `<span class="pt-itags">${x.tags.map(t => `<i>${esc(t)}</i>`).join("")}</span>` : ""}${x.go ? `<button class="pt-link" ${x.go}>${esc(x.goTxt || "Open")} ›</button>` : ""}</span>${tick}</div>`; };
  return `<section class="pt-forhead" style="--tone:${ptTone(p)}">${ptFace(p, "big")}<div class="grow"><h3>For ${esc(p.name)} <i aria-hidden="true">🐾</i></h3><p>Ideas &amp; checklists for ${esc(ptForWho(p))}.</p>${ptChangePet(p, "ideas")}</div></section>
    <div class="pt-filter"><span>Picked from:</span>
      <button data-ptedit="${p.id}">${p.allergy ? "⚠️ Allergies" : p.noAllergy ? "💚 Allergies (None)" : "🩹 Allergies ?"}</button>
      <button data-ptedit="${p.id}">${pl ? `${pl[1]} ${pl[2]}` : "🎾 Play style ?"}</button>
      <button data-ptedit="${p.id}">📏 ${sz ? `${p.size ? "" : "≈ "}${ptSizeTxt(sz)}` : "Size ?"}</button></div>
    <div class="pt-ichips" role="group" aria-label="Show ideas for">${PT_IGRP.map(([k, i, l]) => { const n = k === "all" ? all.length : all.filter(x => x.g === k).length; if (!n) return "";
      return `<button class="${g === k ? "on" : ""}" data-ptig="${k}" aria-pressed="${g === k}"><span aria-hidden="true">${i}</span>${esc(l || "For " + p.name)}</button>`; }).join("")}</div>
    ${box.length ? `<p class="pt-iprog"><b>${done} of ${box.length}</b> checklist items done</p>` : ""}
    <div class="pt-ideas">${L.map(card).join("")}</div>
    <p class="fine pt-adv">Ideas from ${esc(p.name)}'s profile: species, age, size and play style. ${PT_ADV}</p>`;
}

// ------------------------------------------------------------ DAILY CARE
function ptCareHtml() {
  const p = ptCur(); if (!p) return ptAddHtml();
  const t = today(), tasks = ptCareDue(t, p.id), list = ptOf(pt().care, p.id).filter(c => !c.off);
  return `${ptPicker("care")}
    <div class="pt-box"><div class="pt-boxhead"><h3>✅ Today</h3><span>${tasks.filter(x => x.done).length}/${tasks.length}</span></div>
      ${tasks.length ? tasks.map(x => ptTaskRow(x, t, false)).join("") : `<p class="pt-hint">Nothing due today for ${esc(p.name)}.</p>`}</div>
    <div class="pt-box"><h3>🔁 ${esc(p.name)}'s routine</h3>${list.length ? list.map(c => `<div class="pt-row"><span class="pt-careic">${ptCk(c.kind)[1]}</span><span class="grow"><b>${esc(c.title)}</b><small>${ptEveryTxt(c)}${c.times.length ? " · " + c.times.map(hm).join(", ") : ""}</small></span><button class="pt-x" data-ptdel="care:${c.id}" aria-label="Delete ${esc(c.title)}">✕</button></div>`).join("")
      : `<p class="pt-hint">No routine yet.</p>`}</div>
    <form class="pt-form pt-box" data-ptcare="${p.id}"><h3>＋ Add to the routine</h3>
      <div class="pt-two"><label class="field">Kind<select name="kind">${PT_CARE.map(([k, i, l]) => `<option value="${k}">${i} ${l}</option>`).join("")}</select></label>
        <label class="field">What<input name="title" maxlength="50" placeholder="e.g. Breakfast - 1 cup"></label></div>
      <div class="pt-two"><label class="field">How often<select name="every">${PT_EVERY.map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select></label>
        <label class="field">Time (optional)<input name="time" type="time"></label></div>
      <div class="pt-two"><label class="field">Day of the week<select name="dow">${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((d, i) => `<option value="${i}" ${parseDay(t).getDay() === i ? "selected" : ""}>${d}</option>`).join("")}</select></label>
        <label class="field">Day of the month<input name="dom" type="number" min="1" max="31" value="${Number(t.slice(8, 10))}" inputmode="numeric"></label></div>
      <p class="fine">Weekly uses the day of the week, monthly the day of the month (flea and heartworm doses, nail trims…).</p>
      <button class="pt-cta">Add</button></form>${ptbHas() ? ptbCareWays(p) : ""}`;
}
const ptEveryTxt = c => c.every === "weekly" ? `Every ${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][Number(c.dow || 0)]}` : c.every === "monthly" ? `Monthly on the ${Number(c.dom || 1)}${["th", "st", "nd", "rd"][(Number(c.dom) % 100 > 10 && Number(c.dom) % 100 < 14) ? 0 : Math.min(Number(c.dom) % 10, 4) % 4] || "th"}` : "Every day";

// ------------------------------------------------------------ HEALTH & RECORDS (shots, vet visits, medicines, weight)
function ptHealthHtml() {
  const p = ptCur(); if (!p) return ptAddHtml();
  const P = pt(), t = today(), shots = ptOf(P.shots, p.id).sort((a, b) => (a.due || "9").localeCompare(b.due || "9")), visits = ptOf(P.visits, p.id).sort((a, b) => b.date.localeCompare(a.date));
  const meds = ptOf(P.meds, p.id).filter(m => !m.off), w = ptOf(P.weights, p.id).sort((a, b) => a.date.localeCompare(b.date)), F = PT_FORM;
  const up = visits.filter(v => v.date >= t).reverse(), past = visits.filter(v => v.date < t);
  return `${ptPicker("health")}
    <div class="pt-box"><div class="pt-boxhead"><h3>💉 Shots & vaccines</h3><button class="pt-link" data-ptform="shot">＋ Add</button></div>
      ${F === "shot" ? `<form class="pt-form" data-ptshot="${p.id}"><label class="field">Which shot<input name="name" maxlength="50" required placeholder="e.g. Rabies, DHPP, FVRCP"></label>
        <div class="pt-two"><label class="field">Given on<input name="given" type="date" max="${t}"></label><label class="field">Next due<input name="due" type="date"></label></div>
        <div class="pt-formbtns"><button class="pt-cta">Save</button><button type="button" class="pt-ghost" data-ptform="">Cancel</button></div></form>` : ""}
      ${shots.length ? shots.map(s => `<div class="pt-row"><span class="pt-careic">💉</span><span class="grow"><b>${esc(s.name)}</b><small>${s.given ? "Given " + ptDate(s.given) : ""}${s.given && s.due ? " · " : ""}${s.due ? (daysUntil(s.due) < 0 ? `<span class="pt-late">Overdue since ${ptDate(s.due)}</span>` : "Due " + ptRel(s.due)) : ""}</small></span>${typeof bxShareBtn === "function" ? bxShareBtn(`pshot|${s.id}`, s.name, "pt-x") : ""}<button class="pt-x" data-ptdel="shots:${s.id}" aria-label="Delete ${esc(s.name)}">✕</button></div>`).join("") : `<p class="pt-hint">No shots saved. Add the next one due and Pet Hub reminds you a week ahead.</p>`}</div>
    <div class="pt-box"><div class="pt-boxhead"><h3>🩺 Vet visits</h3><button class="pt-link" data-ptform="visit">＋ Add</button></div>
      ${F === "visit" ? `<form class="pt-form" data-ptvisit="${p.id}"><div class="pt-two"><label class="field">Date<input name="date" type="date" value="${t}" required></label><label class="field">Time (optional)<input name="time" type="time"></label></div>
        <div class="pt-two"><label class="field">Vet / clinic<input name="vet" maxlength="50" value="${esc(p.vet || "")}"></label><label class="field">Why<input name="reason" maxlength="60" placeholder="e.g. Yearly checkup"></label></div>
        <label class="field">What the vet said (notes)<textarea name="notes" rows="2" maxlength="500"></textarea></label><label class="field">Cost (optional)<input name="cost" inputmode="decimal" placeholder="$"></label>
        <div class="pt-formbtns"><button class="pt-cta">Save</button><button type="button" class="pt-ghost" data-ptform="">Cancel</button></div></form>` : ""}
      ${up.map(v => ptVisitRow(v, true)).join("")}${past.slice(0, 6).map(v => ptVisitRow(v, false)).join("")}${!visits.length ? `<p class="pt-hint">No visits yet. Add the next appointment and keep the vet's notes in one place.</p>` : ""}</div>
    <div class="pt-box"><div class="pt-boxhead"><h3>💊 Medicines</h3><button class="pt-link" data-ptform="med">＋ Add</button></div>
      ${F === "med" ? `<form class="pt-form" data-ptmed="${p.id}"><label class="field">Medicine<input name="name" maxlength="50" required placeholder="e.g. Heartworm chew"></label>
        <label class="field">How much, exactly as the vet said<input name="dose" maxlength="60" placeholder="e.g. 1 chew"></label>
        <div class="pt-two"><label class="field">Time<input name="t1" type="time"></label><label class="field">2nd time (optional)<input name="t2" type="time"></label></div>
        <div class="pt-two"><label class="field">Doses left (optional)<input name="left" type="number" min="0" inputmode="numeric"></label><label class="field">Last day (optional)<input name="end" type="date"></label></div>
        <p class="fine">Monthly doses (flea, heartworm)? Add them under Daily Care as "monthly" instead.</p>
        <div class="pt-formbtns"><button class="pt-cta">Save</button><button type="button" class="pt-ghost" data-ptform="">Cancel</button></div></form>` : ""}
      ${ptDoses(t, p.id).map(d => ptDoseRow(d)).join("")}
      ${meds.length ? meds.map(m => { const r = ptRefill(m); return `<div class="pt-row"><span class="pt-careic">💊</span><span class="grow"><b>${esc(m.name)}</b><small>${m.dose ? esc(m.dose) : ""}${m.times.length ? " · " + m.times.map(hm).join(", ") : ""}${r.days != null ? ` · <span class="${r.soon ? "pt-late" : ""}">about ${ptPl(r.days, "day")} left</span>` : ""}${m.end ? " · until " + ptDate(m.end) : ""}</small></span>${typeof bxShareBtn === "function" ? bxShareBtn(`pmed|${m.id}`, m.name, "pt-x") : ""}<button class="pt-x" data-ptdel="meds:${m.id}" aria-label="Delete ${esc(m.name)}">✕</button></div>`; }).join("") : F === "med" ? "" : `<p class="pt-hint">No medicines.</p>`}</div>
    <div class="pt-box"><div class="pt-boxhead"><h3>⚖️ Weight & growth</h3><button class="pt-link" data-ptform="weight">＋ Add</button></div>
      ${F === "weight" ? `<form class="pt-form" data-ptweight="${p.id}"><div class="pt-two"><label class="field">Weight (lb)<input name="lb" inputmode="decimal" required placeholder="e.g. 62.5"></label><label class="field">Date<input name="date" type="date" value="${t}" max="${t}"></label></div>
        <div class="pt-formbtns"><button class="pt-cta">Save</button><button type="button" class="pt-ghost" data-ptform="">Cancel</button></div></form>` : ""}
      ${w.length ? ptWeightChart(w) + w.slice(-5).reverse().map(x => `<div class="pt-row"><span class="grow"><b>${x.lb} lb</b><small>${ptDate(x.date)}${p.bday && !p.est ? " · age " + esc(ptAgeTxt(p, "short", x.date)) : ""}</small></span><button class="pt-x" data-ptdel="weights:${x.id}" aria-label="Delete">✕</button></div>`).join("") : `<p class="pt-hint">Weigh-ins draw a growth chart here.</p>`}</div>
    ${ptbHas() ? ptbHealthWays(p) : ""}
    <p class="fine pt-adv">${PT_ADV}</p>`;
}
const ptVisitRow = (v, soon) => `<div class="pt-row${soon ? " pt-soon" : ""}"><span class="pt-careic">${soon ? "📅" : "🩺"}</span><span class="grow"><b>${soon ? ptRel(v.date) : ptDate(v.date)}${v.time ? " · " + hm(v.time) : ""}${v.reason ? " · " + esc(v.reason) : ""}</b><small>${esc(v.vet || "")}${v.cost ? ` · ${esc(v.cost)}` : ""}</small>${v.notes ? `<span class="pt-note">${esc(v.notes)}</span>` : ""}</span>${typeof bxShareBtn === "function" ? bxShareBtn(`pvisit|${v.id}`, "vet visit", "pt-x") : ""}<button class="pt-x" data-ptdel="visits:${v.id}" aria-label="Delete visit">✕</button></div>`;
function ptWeightChart(w) {
  const pts = w.slice(-12), lo = Math.min(...pts.map(x => x.lb)), hi = Math.max(...pts.map(x => x.lb)), span = hi - lo || 1, W = 300, H = 110;
  const xy = pts.map((x, i) => [pts.length === 1 ? W / 2 : 14 + i * (W - 28) / (pts.length - 1), H - 16 - (x.lb - lo) / span * (H - 36)]);
  return `<svg class="pt-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Weight from ${pts[0].lb} to ${pts[pts.length - 1].lb} pounds">
    <polyline points="${xy.map(p => p.join(",")).join(" ")}" fill="none" stroke="var(--pt-tone,#ff6b57)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
    ${xy.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#fff" stroke="var(--pt-tone,#ff6b57)" stroke-width="3"/>${i === 0 || i === xy.length - 1 ? `<text x="${x}" y="${y - 9}" text-anchor="middle">${pts[i].lb}</text>` : ""}`).join("")}</svg>`;
}

// ------------------------------------------------------------ PET PASSPORT (ID, microchip, emergency, papers)
function ptPassHtml() {
  const p = ptCur(); if (!p) return ptAddHtml();
  const papers = ptOf(pt().papers, p.id), sp = ptSp(p.species);
  ptPaintSoon();
  return `${ptPicker("pass")}
    <section class="pt-passport" style="--tone:${ptTone(p)}"><div class="pt-passtop"><b>🛂 PET PASSPORT</b><small>Pet Hub</small></div>
      <div class="pt-passbody">${ptFace(p, "pass")}<dl><dt>Name</dt><dd>${esc(p.name)}</dd><dt>Species</dt><dd>${sp[1]} ${esc(p.breed || sp[2])}</dd>
        ${p.look ? `<dt>Colour</dt><dd>${esc(p.look)}</dd>` : ""}${p.sex ? `<dt>Sex</dt><dd>${p.sex === "f" ? "Girl" : "Boy"}</dd>` : ""}
        ${p.bday ? `<dt>Born</dt><dd>${p.est ? "about " + ptMonthYr(p.bday) : ptDate(p.bday)}</dd>` : ""}<dt>Microchip</dt><dd>${esc(p.chip || "-")}${p.chipCo ? ` <small>(${esc(p.chipCo)})</small>` : ""}</dd>
        ${p.tag ? `<dt>Tag / license</dt><dd>${esc(p.tag)}</dd>` : ""}</dl></div></section>
    <div class="pt-passbtns">${/* 11/28 (Scott: "just work your way through them") - lost-pet tag + sitter sheet */ ""}
      <button class="pt-row" data-pttab="tag"><span class="pt-careic">🏷️</span><span class="grow"><b>Lost-pet tag</b><small>${p.lost ? "A QR code a finder can scan" : "Make a QR tag for the collar"}</small></span><em>›</em></button>
      <button class="pt-row" data-pttab="sit"><span class="pt-careic">🧾</span><span class="grow"><b>Sitter sheet</b><small>Care, food, meds and who to call - ${CAN_PRINT ? "print or share" : "ready to share"}</small></span><em>›</em></button>${ptbHas() ? ptbWay("poster", "📣", "Lost-pet poster", `Ready to post${CAN_PRINT ? " or print" : ""} if one goes missing`) : ""}</div>
    <div class="pt-box"><h3>🆘 If something happens</h3>
      ${p.vet || p.vetPh ? `<a class="pt-row pt-call" href="tel:${esc(String(p.vetPh || "").replace(/[^\d+]/g, ""))}"><span class="pt-careic">🩺</span><span class="grow"><b>${esc(p.vet || "Regular vet")}</b><small>${esc(p.vetPh || "")}</small></span><em>📞</em></a>` : ""}
      ${p.evet || p.evetPh ? `<a class="pt-row pt-call" href="tel:${esc(String(p.evetPh || "").replace(/[^\d+]/g, ""))}"><span class="pt-careic">🚑</span><span class="grow"><b>${esc(p.evet || "Emergency vet")}</b><small>${esc(p.evetPh || "")}</small></span><em>📞</em></a>` : ""}
      <a class="pt-row pt-call" href="tel:+18884264435"><span class="pt-careic">☠️</span><span class="grow"><b>ASPCA Animal Poison Control</b><small>(888) 426-4435 · 24/7, a fee may apply</small></span><em>📞</em></a>
      ${p.ins || p.insNo ? `<div class="pt-row"><span class="pt-careic">🛡️</span><span class="grow"><b>${esc(p.ins || "Pet insurance")}</b><small>${esc(p.insNo || "")}</small></span></div>` : ""}
      ${p.feed ? `<div class="pt-row"><span class="pt-careic">📝</span><span class="grow"><b>For the sitter</b><span class="pt-note">${esc(p.feed)}</span></span></div>` : ""}</div>
    <div class="pt-box"><h3>📄 Papers</h3><div class="pt-papers">${papers.map(d => `<figure><span class="pt-pic pt-mempic"><i aria-hidden="true">${(PT_PAPERS.find(x => x[0] === d.type) || PT_PAPERS[4])[1]}</i><img data-ptimg="${esc(d.photo)}" alt=""></span><figcaption>${esc(d.title)}</figcaption><button class="pt-x" data-ptdel="papers:${d.id}" aria-label="Delete ${esc(d.title)}">✕</button></figure>`).join("")}</div>
      <form class="pt-inline" onsubmit="return false"><select data-ptpapertype="1" aria-label="Kind of paper">${PT_PAPERS.map(([k, i, l]) => `<option value="${k}">${i} ${l}</option>`).join("")}</select>
        <label class="pt-ghost">📷 Add a photo<input type="file" accept="image/*" data-ptpaper="${p.id}" hidden></label></form>
      <p class="fine">Kept on this phone only - never in the backup.</p></div>
    <form class="pt-form pt-box" data-ptpass="${p.id}"><h3>✏️ Passport details</h3>
      <div class="pt-two"><label class="field">Microchip number<input name="chip" maxlength="30" value="${esc(p.chip || "")}" inputmode="numeric"></label><label class="field">Microchip company<input name="chipCo" maxlength="40" value="${esc(p.chipCo || "")}"></label></div>
      <label class="field">Tag / license number<input name="tag" maxlength="30" value="${esc(p.tag || "")}"></label>
      <div class="pt-two"><label class="field">Regular vet<input name="vet" maxlength="50" value="${esc(p.vet || "")}"></label><label class="field">Vet phone<input name="vetPh" type="tel" maxlength="25" value="${esc(p.vetPh || "")}"></label></div>
      <div class="pt-two"><label class="field">Emergency vet (24 h)<input name="evet" maxlength="50" value="${esc(p.evet || "")}"></label><label class="field">Its phone<input name="evetPh" type="tel" maxlength="25" value="${esc(p.evetPh || "")}"></label></div>
      <div class="pt-two"><label class="field">Pet insurance<input name="ins" maxlength="40" value="${esc(p.ins || "")}"></label><label class="field">Policy number<input name="insNo" maxlength="30" value="${esc(p.insNo || "")}"></label></div>
      <label class="field">Notes for a sitter or a trip (food, quirks, travel)<textarea name="feed" rows="3" maxlength="500">${esc(p.feed || "")}</textarea></label>
      <button class="pt-cta">Save passport</button></form>`;
}

// ------------------------------------------------------------ RAINBOW BRIDGE (an optional, gentle memorial)
function ptBridgeHtml() {
  const p = ptCur(); if (!p) return ptAddHtml();
  if (!p.passed) return `<p class="pt-sub">${esc(p.name)} is with you. 💛</p>${ptPetHtml()}`;
  const mems = ptJourney(p);
  ptPaintSoon();
  return `${ptPicker("bridge")}<section class="pt-bridge">${ptFace(p, "hero")}<h3>${esc(p.name)}</h3>
      <p>${p.bday ? `${p.est ? "about " + ptMonthYr(p.bday) : ptDate(p.bday)} – ` : ""}${ptDate(p.passed)}</p>
      <p class="pt-forever">Forever in our hearts</p>${p.bday ? `<p class="pt-sub">${esc(ptAgeTxt(p, "long", p.passed))} of love${p.gotcha ? `, ${esc(ptAgeTxt({ bday: p.gotcha }, "long", p.passed) || "")} with your family` : ""}.</p>` : ""}</section>
    <ol class="pt-timeline">${mems.map(m => `<li>${ptMemPic(m)}<span class="grow"><b>${esc(m.title || ptMk(m.kind)[2])}</b><small>${ptDate(m.date)}</small>${m.note ? `<span class="pt-note">${esc(m.note)}</span>` : ""}</span></li>`).join("")}</ol>
    <button class="pt-cta" data-pttab="mem">📸 Add a memory</button>
    ${ptOf(pt().mems, p.id).filter(m => m.photo).length >= 2 ? `<button class="pt-slidebtn" data-ptshow="${p.id}"><span class="pt-slidepic">${ptFace(p, "sm")}</span><span class="grow"><b>Play ${esc(p.name)}'s slideshow</b><small>Every photo, oldest first</small></span><span class="pt-play" aria-hidden="true">▶</span></button>` : ""}${ptbHas() && mems.length ? ptbBookBtn(p) : ""}`;
}

// ------------------------------------------------------------ NEEDS YOU + MORE
function ptNeedsHtml() {
  const N = ptNeeds();
  return N.length ? N.map(x => `<button class="pt-row pt-need${x.late ? " late" : ""}" data-ptpick="${x.pet}" data-ptgo="${x.tab}"><span class="pt-careic">${x.icon}</span><span class="grow"><b>${esc(x.text)}</b><small>${esc(x.sub)}</small></span><em>›</em></button>`).join("")
    : `<p class="pt-hint">✨ All caught up${S.name ? ", " + esc(S.name) : ""}. Everyone's taken care of.</p>`;
}
function ptMoreHtml() {
  const gone = ptPets().filter(p => p.passed).length;
  return tileNav([["✨", "Share Pet Hub", 'data-stm="1"'], ["＋", "Add a pet", 'data-ptnew="1"'], ["🦮", "Daily care", 'data-pttab="care"'], ["🩺", "Health & records", 'data-pttab="health"'], ["🛂", "Pet passport", 'data-pttab="pass"'],
    ["🖼️", "Memories", 'data-pttab="mem"'], ["🎂", "Birthdays", 'data-pttab="bday"'], ["🐾", "All my pets", 'data-pttab="all"'], ...(gone ? [["🌈", "Rainbow Bridge", 'data-pttab="bridge"']] : []),
    ["🧾", "Sitter sheet", 'data-pttab="sit"'], ["🎨", "Card Studio", 'data-pttab="card"'], ["🏅", "Achievements", 'data-pttab="ach"'], ["🌍", "My Pet's World", 'data-pttab="world"'], ...(ptbHas() ? ptbTiles() : []),   // 12/16 petbook.js   // 11/28 (Scott: "just work your way through them")
    ...(typeof ptsTeamHtml === "function" ? [["👥", "Care Team", 'data-pttab="team"']] : []),   // 11/28 (Scott: "Yes, build it") - petsync.js
    ptNight() ? ["☀️", "Day look", 'data-ptlookset="day"'] : ["🌙", "Night look", 'data-ptlookset="night"'],   // 12/11 Spoil My Pet: dark + orange, a pick (the cream look stays the default)
    ["📅", "Calendar", 'data-bx="cal"'], ["📝", "Notes", 'data-bx="notes"'], ["🧮", "Calculator", 'data-bx="calc"'],   // v1.73 basics.js
    ["💡", "Ask Pet Hub", 'data-ask="open" data-ptclose="1"'], ["⚙️", "Settings & backup", 'data-open="sheet" data-ptclose="1"']].map(([i, l, a]) => ({ icon: i, label: l, attrs: a })), 3, "pt-tiles")
    + `<p class="fine pt-adv">Pet Hub - a Marvel Corp app, part of the Hub family. ${PT_ADV} Everything you type stays on this phone unless you turn on backup; photos stay on this phone only.</p>`;
}

// ------------------------------------------------------------ the birthday slideshow (photos on the phone, oldest first)
let PT_SHOW = null;
async function ptShow(petId) {
  const p = ptPet(petId); if (!p) return;
  const pics = ptOf(pt().mems, p.id).filter(m => m.photo && ptIsD(m.date)).sort((a, b) => a.date.localeCompare(b.date));
  const slides = [...(p.photo ? [{ photo: p.photo, title: p.name, date: "" }] : []), ...pics];
  if (!slides.length) { PT_MSG = `Add a few photos to ${p.name}'s memories first.`; ptMsgShow(); return; }
  let el = document.getElementById("ptShow");
  if (!el) { el = document.createElement("div"); el.id = "ptShow"; el.className = "pt-show"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Slideshow"); document.body.appendChild(el); }
  const b = ptNextBday(p), end = p.passed ? `Forever in our hearts, ${esc(p.name)} 🌈` : b ? `Happy ${b.days ? "early " : ""}birthday, ${esc(p.name)}! 🎂 ${b.turns}` : `${esc(p.name)} 💛`;
  el.innerHTML = `<button class="pt-showx" data-ptshowclose="1" aria-label="Close slideshow">✕</button><div class="pt-slides">${slides.map((s, i) => `<figure class="${i === 0 ? "on" : ""}"><img data-ptimg="${esc(s.photo)}" alt=""><figcaption><b>${esc(s.title || "")}</b>${s.date ? `<small>${ptMonthYr(s.date)}${p.bday && !p.est && s.date >= p.bday ? " · age " + esc(ptAgeTxt(p, "short", s.date)) : ""}</small>` : ""}</figcaption></figure>`).join("")}
    <figure class="pt-showend"><div><b>${end}</b><small>${esc(ptAgeTxt(p, "long") || "")}</small></div></figure></div><div class="pt-dots">${slides.map((_, i) => `<i class="${i === 0 ? "on" : ""}"></i>`).join("")}<i></i></div>`;
  el.classList.remove("hidden");
  if (!PT_SHOWPUSH) { try { history.pushState({ ptshow: 1 }, ""); PT_SHOWPUSH = 1; } catch (e) { /* ✕ still closes it */ } }
  await ptPaint(el);
  clearInterval(PT_SHOW); let i = 0; const F = el.querySelectorAll(".pt-slides figure"), D = el.querySelectorAll(".pt-dots i");
  PT_SHOW = setInterval(() => { if (i >= F.length - 1) { clearInterval(PT_SHOW); return; } F[i].classList.remove("on"); D[i].classList.remove("on"); i++; F[i].classList.add("on"); D[i].classList.add("on"); }, 3200);
}
function ptShowClose(fromPop) {
  clearInterval(PT_SHOW); const el = document.getElementById("ptShow"); if (el) el.classList.add("hidden");
  if (!fromPop && PT_SHOWPUSH) { PT_SHOWPUSH = 0; PT_HSKIP++; try { history.back(); } catch (e) { PT_HSKIP = 0; } }
}

// ------------------------------------------------------------ printing (one shared helper for the tag sheet and the sitter sheet)
// 11/28 (Scott: "just work your way through them") - the page to print goes in #ptPrint at the end of <body>; while it prints, everything
// else is hidden (pettiles.css @media print), so the phone's own Print / Save as PDF prints only that. Cleared after the print.
async function ptPrint(html) {
  let el = document.getElementById("ptPrint");
  if (!el) { el = document.createElement("div"); el.id = "ptPrint"; el.setAttribute("aria-hidden", "true"); document.body.appendChild(el); }
  el.innerHTML = html; document.body.classList.add("pt-printing");
  await Promise.all([...el.querySelectorAll("img")].map(i => i.decode ? i.decode().catch(() => {}) : 0));
  const done = () => { document.body.classList.remove("pt-printing"); window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done);
  try { window.print(); } catch (e) { done(); toast("Printing isn't available here - use your browser's Print"); }
}

// ------------------------------------------------------------ 11/28 (Scott: "just work your way through them") - LOST-PET TAG
// In the passport. The owner picks what a finder sees: the pet's name (always), their first name, one phone number, a short note.
// The QR code holds a link to pethub/found.html with all of it in the link's #hash (base64url JSON). A #hash never leaves the finder's
// phone, so there is no server, no database and nothing uploaded. The code is drawn on the phone with share.js's own qrcodejs loader
// (stmQrLib, cdnjs) - share.js loads the first time a tag opens, the same way ✨ loads it. Offline: the tag says so; nothing else breaks.
const PT_FOUND = (typeof PETHUB_URL !== "undefined" && /^https:\/\//.test(PETHUB_URL) ? PETHUB_URL : "https://smarvel1963-ops.github.io/pethub/") + "found.html";
let PT_QRLIB = null, PT_TAGT = 0;
const PT_QRS = {};                 // link -> QR picture already drawn this visit
const ptLost = p => { const L = p && p.lost && typeof p.lost === "object" ? p.lost : null, s = (v, n) => typeof v === "string" ? ptTxt(v, n) : "";
  return L ? { who: s(L.who, 20), ph: s(L.ph, 25), note: s(L.note, 60) } : { who: s(typeof S !== "undefined" && S ? S.name : "", 20), ph: "", note: "" }; };   // not set up yet: your first name, nothing else
const ptPhDigits = v => String(v || "").replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "").slice(0, 16);
function ptB64u(s) { let bin = ""; new TextEncoder().encode(s).forEach(b => { bin += String.fromCharCode(b); }); return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
// [1 (format), pet's name, species, owner's first name, phone digits, note] - empty boxes at the end are left off, so the code stays small.
function ptTagLink(p) {
  const L = ptLost(p), a = [1, ptTxt(p && p.name, 30), (p && p.species) || "other", L.who, ptPhDigits(L.ph), L.note];
  while (a.length > 3 && !a[a.length - 1]) a.pop();
  return PT_FOUND + "#" + ptB64u(JSON.stringify(a));
}
function ptQrLib() {
  if (typeof stmQrLib === "function") return stmQrLib();
  if (typeof QRCode !== "undefined") return Promise.resolve(true);
  return PT_QRLIB || (PT_QRLIB = new Promise(res => {
    const s = document.createElement("script"); s.src = new URL("share.js?v=" + (typeof VERSION !== "undefined" ? VERSION : ""), typeof BASE_URL !== "undefined" ? BASE_URL : location.href).href;
    s.onload = () => res(typeof stmQrLib === "function" ? stmQrLib() : false); s.onerror = () => { s.remove(); PT_QRLIB = null; res(false); }; document.head.appendChild(s); }));
}
async function ptQrData(link, size) {
  if (PT_QRS[link + "|" + size]) return PT_QRS[link + "|" + size];
  if (!(await ptQrLib()) || typeof QRCode === "undefined") return "";
  const d = document.createElement("div"); d.style.cssText = "position:fixed;left:-9999px;top:0"; document.body.appendChild(d);
  try {
    for (const lvl of ["M", "L"]) {   // M survives a scratched tag; a long note may only fit at L
      try { d.innerHTML = ""; new QRCode(d, { text: link, width: size, height: size, colorDark: "#141a38", colorLight: "#ffffff", correctLevel: QRCode.CorrectLevel[lvl] });
        const c = d.querySelector("canvas"); if (c) return (PT_QRS[link + "|" + size] = c.toDataURL("image/png")); } catch (e) { /* too long for this level */ }
    }
    return "";
  } finally { d.remove(); }
}
// What the finder's page will say (the same words as found.html), so the owner sees it before printing.
function ptTagPrevHtml(p) {
  const L = ptLost(p);
  return `<div class="pt-finder" style="--tone:${ptTone(p)}"><span class="pt-finderface">${ptSp(p.species)[1]}</span><b>Hi, I'm ${esc(p.name)}!</b><span>Please help me get home</span>
    ${L.who ? `<small>My human is <b>${esc(L.who)}</b></small>` : ""}
    ${ptPhDigits(L.ph) ? `<span class="pt-finderbtns"><i>📞 Call</i><i>💬 Text</i></span>` : `<small class="pt-late">No phone number - a finder can't reach you yet.</small>`}
    ${L.note ? `<em>"${esc(L.note)}"</em>` : ""}</div>`;
}
function ptTagHtml() {
  const p = ptCur(); if (!p) return ptAddHtml();
  const L = ptLost(p), link = ptTagLink(p);
  setTimeout(ptTagPaint, 0);
  return `${ptPicker("tag")}
    <form class="pt-form pt-box" data-pttag="${p.id}"><h3>🏷️ What a finder sees</h3>
      <p class="pt-hint">Leave a box empty to keep it off ${esc(p.name)}'s tag.</p>
      <div class="pt-row pt-tagname"><span class="pt-careic">${ptSp(p.species)[1]}</span><span class="grow"><b>${esc(p.name)}</b><small>The name is always on the tag</small></span><span class="pt-chip">Always</span></div>
      <label class="field">Your first name<input name="who" maxlength="20" autocomplete="given-name" placeholder="e.g. Sam" value="${esc(L.who)}"></label>
      <label class="field">One phone number to call or text<input name="ph" type="tel" maxlength="25" inputmode="tel" autocomplete="tel" placeholder="e.g. (555) 010-0199" value="${esc(L.ph)}"></label>
      <label class="field">A short note <small>(up to 60 letters)</small><input name="note" maxlength="60" placeholder="e.g. Friendly, needs meds" value="${esc(L.note)}"></label>
      <button class="pt-cta">Save the tag</button></form>
    <section class="pt-box pt-tagshow"><div class="pt-qr" id="ptTagQr" data-link="${esc(link)}"><span class="pt-hint">Drawing the code…</span></div>
      <p class="pt-tagnote">Anyone who scans it sees what you chose above.</p>
      <div class="pt-formbtns">${CAN_PRINT ? `<button class="pt-cta" data-pttagprint="${p.id}">🖨️ Print tag</button>` : `<button class="pt-cta" data-pttagsave="${p.id}">📤 Save or share the tag</button>`}
        <a class="pt-ghost" id="ptTagOpen" href="${esc(link)}" target="_blank" rel="noopener">👀 See the finder's page</a></div></section>
    <div class="pt-box"><h3>👀 A finder sees</h3><div id="ptTagPrev">${ptTagPrevHtml(p)}</div>
      <p class="fine">Nothing is uploaded: everything a finder sees is inside the code itself, so a new phone number means printing a new tag.</p></div>`;
}
async function ptTagPaint() {
  const box = document.getElementById("ptTagQr"); if (!box) return;
  const link = box.dataset.link, url = await ptQrData(link, 512);
  if (!box.isConnected || box.dataset.link !== link) return;
  box.innerHTML = url ? `<img src="${url}" alt="QR code: scan to see this pet's lost-pet page">` : `<span class="pt-hint">Couldn't draw the code here - check your connection and open this page again.</span>`;
}
// Typing updates the tag as you go (saved on the phone), so the code and the print always match the boxes.
function ptTagKeep(f) {
  const p = ptPet(f.dataset.pttag); if (!p) return null;
  const v = n => ((f.querySelector(`[name=${n}]`) || {}).value || "");
  p.lost = { who: ptTxt(v("who"), 20), ph: ptTxt(v("ph"), 25), note: ptTxt(v("note"), 60) }; save(); return p;
}
function ptTagLive(f) {
  const p = ptTagKeep(f); if (!p) return;
  const link = ptTagLink(p), box = document.getElementById("ptTagQr"), a = document.getElementById("ptTagOpen"), pv = document.getElementById("ptTagPrev");
  if (a) a.href = link; if (pv) pv.innerHTML = ptTagPrevHtml(p);
  if (box && box.dataset.link !== link) { box.dataset.link = link; ptTagPaint(); }
}
// The print: 4 wallet cards (credit-card size) and 8 small squares for a collar tag holder, cut along the dotted lines.
async function ptTagPrint(p) {
  const f = document.querySelector("#ptSheet form[data-pttag]"); if (f) ptTagKeep(f);
  const link = ptTagLink(p), url = await ptQrData(link, 512);
  if (!url) { toast("Couldn't draw the code - check your connection and try again"); return; }
  const L = ptLost(p), sp = ptSp(p.species);
  const wallet = `<div class="ptp-wallet"><img src="${url}" alt=""><div><small>IF I'M LOST, PLEASE SCAN ME</small><b>Hi, I'm ${esc(p.name)}!</b><span>${sp[1]} Please help me get home</span>
    ${ptPhDigits(L.ph) ? `<em>Call or text ${esc(L.ph)}</em>` : ""}<i>Made with Pet Hub</i></div></div>`;
  const collar = `<div class="ptp-collar"><img src="${url}" alt=""><b>Scan me · ${esc(p.name)}</b></div>`;
  await ptPrint(`<div class="ptp-tags"><p class="ptp-cut">✂ Cut along the dotted lines. The cards fit a wallet or a luggage tag; the small squares fit a collar tag holder.</p>
    <div class="ptp-grid">${wallet.repeat(4)}</div><div class="ptp-grid ptp-small">${collar.repeat(8)}</div></div>`);
}

// Where the phone can't print (the Play apps): the same wallet card as a picture, to save, send or print somewhere else.
async function ptTagSave(p) {
  const f = document.querySelector("#ptSheet form[data-pttag]"); if (f) ptTagKeep(f);
  const url = await ptQrData(ptTagLink(p), 512); if (!url) { toast("Couldn't draw the code - check your connection and try again"); return; }
  const L = ptLost(p), c = document.createElement("canvas"), x = c.getContext("2d"), q = new Image(); c.width = 1080; c.height = 640;
  q.src = url; try { await q.decode(); } catch (e) { toast("Couldn't make the picture on this phone"); return; }
  const fit = (text, w, px, at, weight, color) => { do { x.font = `${weight} ${px}px Nunito, sans-serif`; } while (x.measureText(text).width > w && --px > 18); x.fillStyle = color; x.fillText(text, 560, at); };
  x.fillStyle = "#fff"; x.fillRect(0, 0, 1080, 640); x.strokeStyle = "#141a38"; x.lineWidth = 8; x.strokeRect(12, 12, 1056, 616); x.drawImage(q, 48, 90, 460, 460); x.textBaseline = "alphabetic";
  fit("IF I'M LOST, PLEASE SCAN ME", 460, 30, 150, 800, "#5a6178"); fit(`Hi, I'm ${p.name}!`, 460, 64, 250, 900, "#141a38"); fit("Please help me get home", 460, 36, 320, 700, "#141a38");
  if (ptPhDigits(L.ph)) { fit("Call or text", 460, 32, 410, 700, "#5a6178"); fit(L.ph, 460, 52, 470, 900, "#141a38"); }
  fit("Made with Pet Hub", 460, 26, 560, 700, "#5a6178");
  const blob = await new Promise(r => c.toBlob(r, "image/png")); if (!blob) { toast("Couldn't make the picture on this phone"); return; }
  const name = `${p.name}-tag.png`.replace(/[^\w.-]+/g, "-"), file = typeof File !== "undefined" ? new File([blob], name, { type: "image/png" }) : null;
  if (file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: `${p.name}'s tag` }); toast("🏷️ Tag shared"); return; } catch (e) { if (e && e.name === "AbortError") return; } }
  const a = document.createElement("a"), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  toast("🏷️ Tag saved to your phone");
}

// ------------------------------------------------------------ 11/28 (Scott: "just work your way through them") - SITTER SHEET
// Built from what's already saved: the daily care with times, the sitter notes (food), medicines as typed from the vet, the vets and
// their phones, ASPCA poison control, and what to do if a pet gets lost. Tick which pets go on it; leave the vets or insurance off.
// Two ways out: Print (or Save as PDF) and Share as text. Made on the phone; nothing goes online unless the owner shares it.
const PT_SIT = { off: {}, vet: true, ins: true };
const ptTimes = c => c.times && c.times.length ? c.times.map(hm).join(", ") : "Any time";
function ptSitData() {
  const P = pt(), t = today(), pets = ptLiving().filter(p => !PT_SIT.off[p.id]), calls = [], seen = {};
  const call = (who, ph, what, pet) => { const k = (who + "|" + ph).toLowerCase();
    if (seen[k]) { if (pet && !seen[k].pets.includes(pet)) seen[k].pets.push(pet); return; } calls.push(seen[k] = { who, ph, what, pets: pet ? [pet] : [] }); };
  const mine = pets.find(p => p.lost && ptPhDigits(ptLost(p).ph));   // the number on a lost-pet tag is the owner's own
  if (mine) call(ptLost(mine).who || S.name || "Owner", ptLost(mine).ph, "Owner");
  if (PT_SIT.vet) pets.forEach(p => { if (p.vet || p.vetPh) call(p.vet || "Regular vet", p.vetPh || "", "Vet", p.name);
    if (p.evet || p.evetPh) call(p.evet || "Emergency vet", p.evetPh || "", "Emergency vet (24 h)", p.name); });
  call("ASPCA Animal Poison Control", "(888) 426-4435", "24/7, a fee may apply");
  return { calls, pets: pets.map(p => ({ p, sp: ptSp(p.species),
    about: [p.breed || ptSp(p.species)[2], ptAgeTxt(p), p.sex ? (p.sex === "f" ? "girl" : "boy") : "", p.look].filter(Boolean).join(" · "),
    care: ptOf(P.care, p.id).filter(c => !c.off).sort((a, b) => (a.times[0] || "99").localeCompare(b.times[0] || "99")),
    meds: ptOf(P.meds, p.id).filter(m => !m.off && (!ptIsD(m.end) || m.end >= t)), feed: ptTxt(p.feed, 500),
    lost: p.chip || p.tag ? [p.chip ? `Microchip ${p.chip}${p.chipCo ? " (" + p.chipCo + ")" : ""}` : "", p.tag ? `Tag / license ${p.tag}` : ""].filter(Boolean).join(" · ") : "",
    ins: PT_SIT.ins && (p.ins || p.insNo) ? `${p.ins || "Pet insurance"}${p.insNo ? " · policy " + p.insNo : ""}` : "" })) };
}
const ptNames = a => a.length > 2 ? a.slice(0, -1).join(", ") + " & " + a[a.length - 1] : a.join(" & ");
function ptSitSheetHtml() {
  const D = ptSitData(); if (!D.pets.length) return `<p class="pt-hint">Tick at least one pet.</p>`;
  return `<article class="pt-sit"><header class="pt-sithead"><small>🐾 SITTER SHEET</small><h2>${esc(ptNames(D.pets.map(x => x.p.name)))}</h2>
      <small>${S.name ? "From " + esc(S.name) + " · " : ""}made ${esc(ptDate(today()))}</small></header>
    <section class="pt-sitsec"><h3>📞 Who to call</h3>${D.calls.map(c => `<div class="pt-sitline"><span class="grow"><b>${esc(c.who)}</b><small>${esc(c.what)}${c.pets.length && D.pets.length > 1 ? " · " + esc(c.pets.join(", ")) : ""}</small></span>
      ${c.ph ? `<a href="tel:${esc(ptPhDigits(c.ph))}">${esc(c.ph)}</a>` : ""}</div>`).join("")}</section>
    ${D.pets.map(x => `<section class="pt-sitsec pt-sitpet" style="--tone:${ptTone(x.p)}"><div class="pt-sitpethead">${ptFace(x.p, "sm")}<span class="grow"><h3>${esc(x.p.name)}</h3><small>${x.sp[1]} ${esc(x.about)}</small></span></div>
      <h4>🦮 Daily care</h4>${x.care.length ? `<ul>${x.care.map(c => `<li><b>${esc(ptTimes(c))}</b> ${esc(c.title)} <small>${esc(ptEveryTxt(c))}</small></li>`).join("")}</ul>` : `<p>No routine saved.</p>`}
      ${x.feed ? `<h4>🍖 Food & notes</h4><p class="pt-note">${esc(x.feed)}</p>` : ""}
      <h4>💊 Medicines</h4>${x.meds.length ? `<ul>${x.meds.map(m => `<li><b>${esc(m.name)}</b>${m.dose ? " · " + esc(m.dose) : ""}${m.times.length ? " · " + esc(m.times.map(hm).join(", ")) : ""}${m.end ? " · until " + esc(ptDate(m.end)) : ""}</li>`).join("")}</ul><p class="pt-sitsmall">Exactly as written from the vet.</p>` : `<p>None right now.</p>`}
      ${x.lost ? `<h4>🔎 If ${esc(x.p.name)} gets lost</h4><p>${esc(x.lost)}</p>` : ""}${x.ins ? `<h4>🛡️ Pet insurance</h4><p>${esc(x.ins)}</p>` : ""}</section>`).join("")}
    <p class="pt-sitfoot">${PT_ADV} Made with Pet Hub.</p></article>`;
}
function ptSitText() {
  const D = ptSitData(); if (!D.pets.length) return "";
  const L = [`🐾 SITTER SHEET - ${ptNames(D.pets.map(x => x.p.name))}`, `${S.name ? "From " + S.name + " · " : ""}made ${ptDate(today())}`, "", "WHO TO CALL"];
  D.calls.forEach(c => L.push(`• ${c.who}${c.what ? " (" + c.what + (c.pets.length && D.pets.length > 1 ? ", " + c.pets.join(", ") : "") + ")" : ""}${c.ph ? ": " + c.ph : ""}`));
  D.pets.forEach(x => {
    L.push("", `${x.p.name.toUpperCase()} - ${x.about}`, "Daily care:");
    if (x.care.length) x.care.forEach(c => L.push(`• ${ptTimes(c)} ${c.title} (${ptEveryTxt(c).toLowerCase()})`)); else L.push("• No routine saved");
    if (x.feed) L.push("Food & notes: " + x.feed);
    L.push("Medicines (exactly as written from the vet):"); if (x.meds.length) x.meds.forEach(m => L.push(`• ${m.name}${m.dose ? " - " + m.dose : ""}${m.times.length ? " - " + m.times.map(hm).join(", ") : ""}${m.end ? " - until " + ptDate(m.end) : ""}`)); else L.push("• None right now");
    if (x.lost) L.push(`If ${x.p.name} gets lost: ${x.lost}`); if (x.ins) L.push("Pet insurance: " + x.ins);
  });
  L.push("", PT_ADV, "Made with Pet Hub");
  return L.join("\n");
}
function ptSitHtml() {
  const living = ptLiving(); if (!living.length) return `<p class="pt-hint">The sitter sheet is for the pets with you now.</p>`;
  ptPaintSoon();
  return `<div class="pt-box"><h3>🧾 For the sitter</h3><p class="pt-hint">Made from what you've saved: care times, food notes, medicines, the vets and who to call.</p>
      ${living.length > 1 ? `<div class="pt-sitpicks" role="group" aria-label="Pets on the sheet">${living.map(p => `<label class="pt-sitpick" style="--tone:${ptTone(p)}"><input type="checkbox" data-ptsitpet="${p.id}" ${PT_SIT.off[p.id] ? "" : "checked"}>${ptFace(p, "xs")}<b>${esc(p.name)}</b></label>`).join("")}</div>` : ""}
      <label class="pt-check2 pt-sitopt"><input type="checkbox" data-ptsitopt="vet" ${PT_SIT.vet ? "checked" : ""}> Put the vets on it (regular + emergency)</label>
      <label class="pt-check2 pt-sitopt"><input type="checkbox" data-ptsitopt="ins" ${PT_SIT.ins ? "checked" : ""}> Put the pet insurance on it</label>
      <div class="pt-formbtns">${CAN_PRINT ? `<button class="pt-cta" data-ptsitprint="1">🖨️ Print or save as PDF</button>` : ""}<button class="${CAN_PRINT ? "pt-ghost" : "pt-cta"}" data-ptsitshare="1">📤 Share as text</button></div></div>
    <div id="ptSitPrev" class="pt-sitprev">${ptSitSheetHtml()}</div>
    <p class="fine pt-adv">Made on this phone from what you saved - nothing goes online unless you share it. Edit the details in each pet's passport, care and health pages.</p>`;
}
async function ptSitShare() {
  const text = ptSitText(); if (!text) { toast("Tick at least one pet"); return; }
  if (navigator.share) { try { await navigator.share({ title: "Sitter sheet", text }); toast("📤 Shared"); return; } catch (e) { if (e && e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(text); toast("📋 Sitter sheet copied - paste it in a text or an email"); } catch (e) { toast("Couldn't share on this phone"); }
}
async function ptSitPrint() {
  const pv = document.getElementById("ptSitPrev"); if (!ptSitData().pets.length) { toast("Tick at least one pet"); return; }
  if (pv) await ptPaint(pv);
  await ptPrint(`<div class="ptp-sit">${pv ? pv.innerHTML : ptSitSheetHtml()}</div>`);
}

// ------------------------------------------------------------ 11/28 (Scott: "just work your way through them") - CARD STUDIO
// The birthday party card on Birthdays & Ages, grown into a studio: Birthday and Gotcha Day cards, 4 looks (Party = that same party
// card - pink and cream, the party hat, the speech bubble, the cake; Simple; Paw prints; Family day), the pet's photo when there is one,
// and the owner's own line. Drawn on a canvas on the phone (no image files from the internet); saved or shared as a picture.
const PT_LOOKS = [["party", "🎉", "Party"], ["simple", "🤍", "Simple"], ["paws", "🐾", "Paw prints"], ["family", "🏡", "Family day"], ["snow", "❄️", "Snow day"]];
// 12/16 (idea 2 "shareable pet party invitations", idea 21 "holiday cards"): two more cards. The Snow day look is for the holiday card, Party for the rest.
const PT_CKINDS = [["bday", "🎂", "Birthday"], ["gotcha", "🏡", "Gotcha Day"], ["invite", "🎈", "Party invitation"], ["hol", "🎄", "Holiday card"]];
const PT_HOLS = ["Happy Holidays", "Merry Christmas", "Happy Hanukkah", "Happy New Year", "Happy Thanksgiving", "Happy Halloween", "Happy Easter", "Happy Valentine's Day"];
const ptHol = () => PT_HOLS.includes(PT_CARD.hol) ? PT_CARD.hol : (md => md >= "12-27" || md < "01-15" ? "Happy New Year" : "Happy Holidays")(today().slice(5));
const ptLooksFor = kind => PT_LOOKS.filter(l => kind === "hol" ? l[0] !== "party" : l[0] !== "snow");
const PT_CARD = { kind: "", look: "", line: null, hol: "", d: "", t: "", w: "" };      // line null = the ready-made line for that card
let PT_CARDT = 0, PT_CARDN = 0;
const ptOrd = n => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
const ptCardPet = () => { const c = ptCur(); return c && !c.passed ? c : ptLiving()[0] || null; };
function ptCardKind(p) {
  if (PT_CKINDS.some(k => k[0] === PT_CARD.kind)) return PT_CARD.kind;
  const b = ptNextBday(p), g = ptNextGotcha(p);
  return g && (!b || g.days < b.days) ? "gotcha" : "bday";
}
const ptCardLook = kind => ptLooksFor(kind).some(l => l[0] === PT_CARD.look) ? PT_CARD.look : kind === "gotcha" ? "family" : kind === "hol" ? "snow" : "party";
const ptCardLine = kind => PT_CARD.line != null ? ptTxt(PT_CARD.line, 70) : kind === "invite" ? "Treats, games and cake for everyone!" : kind === "hol" ? "Warm wishes from our family to yours." : kind === "gotcha" ? "The best day ever was the day you came home." : "Wishing you treats, toys and belly rubs!";
function ptCardWords(p, kind) {
  if (kind === "gotcha") { const g = ptNextGotcha(p);
    return { top: "Happy Gotcha Day,", name: p.name + "!", chip: g ? `${ptPl(g.years, "year")} with our family${g.days ? " · " + prettyDate(g.date) : " today"}` : "Part of our family" }; }
  if (kind === "invite") { const d = ptIsD(PT_CARD.d) ? PT_CARD.d : (ptNextBday(p) || {}).date || "", T = ptIsT(PT_CARD.t) ? hm(PT_CARD.t) : "";   // the party's day: typed, else the next birthday
    return { top: "You're invited to", name: p.name + "'s Party!", chip: [d ? parseDay(d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }) : "", T].filter(Boolean).join(" · ") || "Save the day" }; }
  if (kind === "hol") return { top: ptHol() + " from", name: p.name + "!", chip: ptHol() === "Happy New Year" && today().slice(5) > "06-30" ? String(Number(today().slice(0, 4)) + 1) : today().slice(0, 4) };
  const b = ptNextBday(p);
  return { top: b ? `Happy ${ptOrd(b.turns)} Birthday,` : "Happy Birthday,", name: p.name + "!", chip: b ? (b.days ? `Turning ${b.turns} · ${prettyDate(b.date)}` : `${b.turns} today!`) : "Another year of love" };
}
function ptCardHtml() {
  const p = ptCardPet(); if (!p) return `<p class="pt-hint">Cards are for the pets with you now.</p>`;
  if (ptCur() !== p) pt().cur = p.id;
  const kind = ptCardKind(p), look = ptCardLook(kind), W = ptCardWords(p, kind);
  setTimeout(ptCardPaint, 0);
  return `${ptPicker("card")}
    <div class="pt-seg four" role="group" aria-label="Which card">${PT_CKINDS.map(([k, i, l]) => `<button class="${kind === k ? "on" : ""}" data-ptcardkind="${k}" aria-pressed="${kind === k}">${i} ${l}</button>`).join("")}</div>
    <div class="pt-cardwrap"><img id="ptCardImg" alt="${esc(W.top + " " + W.name)}"><span class="pt-hint" id="ptCardWait">Drawing the card…</span></div>
    <h3 class="pt-studioh">Pick a look</h3>
    <div class="pt-looks" role="group" aria-label="Card look">${ptLooksFor(kind).map(([k, i, l]) => `<button class="${look === k ? "on" : ""}" data-ptlook="${k}" aria-pressed="${look === k}"><span aria-hidden="true">${i}</span>${l}</button>`).join("")}</div>
    <div class="pt-form">${kind === "hol" ? `<label class="field">Which holiday<select data-ptcardset="hol">${PT_HOLS.map(h => `<option ${ptHol() === h ? "selected" : ""}>${esc(h)}</option>`).join("")}</select></label>` : ""}
      ${kind === "invite" ? `<div class="pt-two"><label class="field">Party day<input type="date" data-ptcardset="d" value="${esc(ptIsD(PT_CARD.d) ? PT_CARD.d : (ptNextBday(p) || {}).date || "")}"></label><label class="field">Time<input type="time" data-ptcardset="t" value="${esc(PT_CARD.t)}"></label></div>
        <label class="field">Where<input data-ptcardset="w" maxlength="40" placeholder="e.g. Our backyard, 12 Oak St" value="${esc(PT_CARD.w)}"></label>` : ""}<label class="field">Your line on the card<input data-ptcardline="1" maxlength="70" placeholder="e.g. Best boy in the whole world" value="${esc(ptCardLine(kind))}"></label></div>
    ${p.photo ? "" : `<p class="pt-hint">No profile photo yet, so ${esc(p.name)}'s ${ptSp(p.species)[1]} goes on the card. <button class="pt-link" data-ptedit="${p.id}">Add a photo</button></p>`}
    ${kind === "gotcha" && !ptIsD(p.gotcha) ? `<p class="pt-hint">Add ${esc(p.name)}'s Gotcha Day to the profile and the card counts the years. <button class="pt-link" data-ptedit="${p.id}">Add it</button></p>` : ""}
    <button class="pt-cta" data-ptcardsave="1">📤 Save or share the card</button>
    <p class="fine pt-adv">Drawn on this phone - nothing is uploaded unless you share it.</p>`;
}
const ptCardOpts = () => { const p = ptCardPet(); if (!p) return null; const kind = ptCardKind(p); return { p, kind, look: ptCardLook(kind), line: kind === "invite" && ptTxt(PT_CARD.w, 40) ? `${ptTxt(PT_CARD.w, 40)} · ${ptCardLine(kind)}` : ptCardLine(kind) }; };
async function ptCardPhoto(p) {
  const ids = [p.photo, ...ptOf(pt().mems, p.id).filter(m => m.photo).sort((a, b) => b.date.localeCompare(a.date)).map(m => m.photo)].filter(Boolean);
  for (const id of ids) {
    try { const d = PT_IMG[id] || (PT_IMG[id] = await ptIdb("readonly", s => s.get(id)));
      if (d) { const im = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = d; }); if (im) return im; } } catch (e) { /* private mode: the emoji face */ }
  }
  return null;
}
const ptRR = (x, X, Y, W, H, R) => { const r = Math.min(R, W / 2, H / 2); x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); };
function ptLines(x, text, maxW, max) {
  const out = []; let line = "";
  String(text || "").split(/\s+/).filter(Boolean).forEach(w => { const t = line ? line + " " + w : w; if (x.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; });
  if (line) out.push(line);
  if (out.length > max) { out.length = max; out[max - 1] = out[max - 1].replace(/\s*\S*$/, "") + "…"; }
  return out;
}
function ptPaw(x, cx, cy, s, rot) {
  x.save(); x.translate(cx, cy); x.rotate(rot); x.beginPath(); x.ellipse(0, s * .35, s * .42, s * .34, 0, 0, Math.PI * 2); x.fill();
  [[-.46, -.16, -.35], [-.17, -.46, -.1], [.17, -.46, .1], [.46, -.16, .35]].forEach(([dx, dy, r]) => { x.beginPath(); x.ellipse(dx * s, dy * s, s * .15, s * .2, r, 0, Math.PI * 2); x.fill(); });
  x.restore();
}
function ptHeart(x, cx, cy, s) {
  x.beginPath(); x.moveTo(cx, cy + s * .35); x.bezierCurveTo(cx - s, cy - s * .35, cx - s * .45, cy - s, cx, cy - s * .45);
  x.bezierCurveTo(cx + s * .45, cy - s, cx + s, cy - s * .35, cx, cy + s * .35); x.fill();
}
async function ptCardDraw(o) {
  const { p, kind, look, line } = o, W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d"), tone = ptTone(p), navy = "#1f2b5e", coral = "#e2483c", T = ptCardWords(p, kind), rnd = i => (Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1;
  try { if (document.fonts && document.fonts.load) await Promise.race([Promise.all([document.fonts.load('700 80px "Fredoka"'), document.fonts.load('800 40px "Nunito"')]), new Promise(r => setTimeout(r, 700))]); } catch (e) { /* the phone's own font */ }
  const F = (w, s, f = "Fredoka") => `${w} ${s}px "${f}", "Nunito", "Segoe UI", Arial, sans-serif`, EMO = s => `${s}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
  const img = await ptCardPhoto(p), cx = 540, cy = 430, r = 250;
  let ink = navy, nameInk = coral, chipBg = "#ffe4d6", chipInk = coral, panel = null;   // ink = the top line; the name, the chip and your line have their own
  // the background, by look
  if (look === "party") {         // the Birthdays page's party card: pink to cream, confetti, the hat and the cake
    const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#ffe0e6"); g.addColorStop(1, "#fff1d8"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const cols = ["#ff5d4f", "#ffd166", "#6fd3c1", "#86bdf5", "#c3a8f5", tone];
    for (let i = 0; i < 80; i++) { const px = Math.abs(rnd(i)) * W, py = Math.abs(rnd(i + 99)) * H, s = 10 + Math.abs(rnd(i + 7)) * 14;
      x.save(); x.globalAlpha = .75; x.fillStyle = cols[i % cols.length]; x.translate(px, py); x.rotate(rnd(i + 3) * 3);
      if (i % 3) x.fillRect(-s / 2, -s / 4, s, s / 2); else { x.beginPath(); x.arc(0, 0, s / 2.4, 0, Math.PI * 2); x.fill(); } x.restore(); }
    panel = { fill: "#ffffff", shadow: "rgba(255,93,79,.25)", pointer: true }; ink = coral;
  } else if (look === "simple") {
    x.fillStyle = "#fff6ea"; x.fillRect(0, 0, W, H);
    x.strokeStyle = tone; x.lineWidth = 12; ptRR(x, 40, 40, W - 80, H - 80, 54); x.stroke();
    x.globalAlpha = .45; x.lineWidth = 3; ptRR(x, 66, 66, W - 132, H - 132, 40); x.stroke(); x.globalAlpha = 1;
    nameInk = navy; chipBg = tone + "40"; chipInk = navy;
  } else if (look === "paws") {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, tone); g.addColorStop(1, "#ffffff"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = "rgba(255,255,255,.42)";
    for (let i = 0; i < 18; i++) ptPaw(x, 60 + Math.abs(rnd(i + 30)) * (W - 120), 50 + Math.abs(rnd(i + 60)) * (H - 100), 60 + Math.abs(rnd(i + 90)) * 40, rnd(i + 5) * 2);
    panel = { fill: "rgba(255,255,255,.94)", shadow: "rgba(31,43,94,.18)" };
  } else if (look === "snow") {   // 12/16 the holiday card: an evening sky, snowflakes, a hill of snow
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#1b3a6b"); g.addColorStop(1, "#7fb2dd"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = "#ffffff"; for (let i = 0; i < 110; i++) { x.globalAlpha = .35 + Math.abs(rnd(i + 11)) * .6; x.beginPath(); x.arc(Math.abs(rnd(i)) * W, Math.abs(rnd(i + 99)) * H, 3 + Math.abs(rnd(i + 7)) * 9, 0, Math.PI * 2); x.fill(); } x.globalAlpha = 1;
    x.fillStyle = "#f4f9ff"; x.beginPath(); x.moveTo(0, 1180); x.bezierCurveTo(300, 1080, 620, 1240, W, 1120); x.lineTo(W, H); x.lineTo(0, H); x.closePath(); x.fill();
    panel = { fill: "#ffffff", shadow: "rgba(20,40,80,.35)" }; ink = "#1b6b4a"; nameInk = "#c8102e"; chipBg = "#dff3e8"; chipInk = "#1b6b4a";
  } else {                        // family day: a sky, a sun, a house around the photo, hearts
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#cdeaff"); g.addColorStop(.55, "#fff6ea"); g.addColorStop(1, "#ffe9d2"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = "rgba(255,209,102,.85)"; x.beginPath(); x.arc(930, 130, 80, 0, Math.PI * 2); x.fill();
    x.fillStyle = "rgba(255,255,255,.9)"; ptRR(x, cx - 330, cy - 60, 660, 390, 30); x.fill();
    x.fillStyle = "#ff7d5c"; x.beginPath(); x.moveTo(cx - 400, cy - 40); x.lineTo(cx, cy - 330); x.lineTo(cx + 400, cy - 40); x.closePath(); x.fill();
    x.fillStyle = "#ff9cc2"; [[150, 320, 34], [930, 420, 28], [120, 700, 24], [960, 740, 36], [210, 140, 22]].forEach(([hx, hy, s]) => ptHeart(x, hx, hy, s));
    nameInk = coral;
  }
  // the photo (or the species face on the pet's own colour), in a white ring
  x.save(); x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.clip();
  if (img) { const k = Math.max(2 * r / img.width, 2 * r / img.height), w = img.width * k, h = img.height * k; x.drawImage(img, cx - w / 2, cy - h / 2, w, h); }
  else { const g = x.createRadialGradient(cx - r * .3, cy - r * .4, 10, cx, cy, r); g.addColorStop(0, "#ffffff"); g.addColorStop(1, tone); x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    x.font = EMO(240); x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(ptSp(p.species)[1], cx, cy + 12); }
  x.restore();
  x.lineWidth = 18; x.strokeStyle = "#ffffff"; x.beginPath(); x.arc(cx, cy, r + 8, 0, Math.PI * 2); x.stroke();
  x.textBaseline = "middle"; x.textAlign = "center";
  if (look === "party") { x.save(); x.translate(cx - r * .78, cy - r * .78); x.rotate(-.21); x.font = EMO(150); x.fillText("🥳", 0, 0); x.restore(); }
  // the words: on a white bubble (party) or panel (paw prints), straight on the card otherwise
  x.font = F("italic 700", 42, "Nunito"); const L = ptLines(x, line, 780, 3);
  let s = 120; x.font = F(700, s); while (x.measureText(T.name).width > 860 && s > 54) { s -= 4; x.font = F(700, s); }
  const top = 740, b1 = top + 88, b2 = b1 + s + 4, chipY = b2 + 34, b3 = chipY + 136, bottom = (L.length ? b3 + (L.length - 1) * 54 : chipY + 72) + 44;
  if (panel) { x.save(); x.shadowColor = panel.shadow; x.shadowBlur = 40; x.shadowOffsetY = 10; x.fillStyle = panel.fill; ptRR(x, 70, top, W - 140, bottom - top, 60); x.fill();
    if (panel.pointer) { x.beginPath(); x.moveTo(cx - 40, top + 2); x.lineTo(cx, top - 44); x.lineTo(cx + 40, top + 2); x.closePath(); x.fill(); } x.restore(); }
  x.textBaseline = "alphabetic"; x.fillStyle = ink; x.font = F(600, 62); x.fillText(T.top, cx, b1, W - 180);
  x.font = F(700, s); x.fillStyle = nameInk; x.fillText(T.name, cx, b2);
  x.font = F(800, 40, "Nunito"); const cw = Math.min(x.measureText(T.chip).width + 70, W - 200);
  x.fillStyle = chipBg; ptRR(x, cx - cw / 2, chipY, cw, 72, 36); x.fill(); x.fillStyle = chipInk; x.fillText(T.chip, cx, chipY + 50, W - 240);
  x.fillStyle = navy; x.font = F("italic 700", 42, "Nunito"); L.forEach((l, i) => x.fillText(l, cx, b3 + i * 54));
  if (look === "party") { x.font = EMO(130); x.textBaseline = "middle"; x.fillText(kind === "gotcha" ? "🏡" : "🎂", W - 100, H - 100); }
  if (look === "snow") { x.font = EMO(120); x.textBaseline = "middle"; x.fillText("🌲", 100, 650); x.fillText("🌲", W - 100, 650); }
  x.textBaseline = "alphabetic"; x.globalAlpha = .7; x.fillStyle = navy; x.font = F(800, 30, "Nunito"); x.fillText("Made with Pet Hub 🐾", cx, look === "simple" ? H - 96 : H - 34); x.globalAlpha = 1;
  return c;
}
async function ptCardPaint() {
  const im = document.getElementById("ptCardImg"), o = ptCardOpts(); if (!im || !o) return;
  const n = ++PT_CARDN, c = await ptCardDraw(o); if (n !== PT_CARDN || !im.isConnected) return;
  im.src = c.toDataURL("image/jpeg", .9); const w = document.getElementById("ptCardWait"); if (w) w.remove();
}
async function ptCardSave() {
  const o = ptCardOpts(); if (!o) return;
  const c = await ptCardDraw(o), blob = await new Promise(r => c.toBlob(r, "image/png")); if (!blob) { toast("Couldn't make the picture on this phone"); return; }
  const what = { gotcha: "Gotcha Day", invite: "party invitation", hol: "holiday" }[o.kind] || "birthday", name = `${o.p.name}-${what.toLowerCase().replace(/ /g, "-")}-card.png`.replace(/[^\w.-]+/g, "-"), file = typeof File !== "undefined" ? new File([blob], name, { type: "image/png" }) : null;
  if (file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: `${o.p.name}'s ${what} card` }); toast("🎉 Card shared!"); return; }
    catch (e) { if (e && e.name === "AbortError") return; }
  }
  const a = document.createElement("a"), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  toast("🎨 Card saved to your phone");
}

// ------------------------------------------------------------ ACHIEVEMENTS & ADVENTURES (12/05 - Scott's 11/28 top 6: "Achievements & Adventures (shareable badges)")
// Every badge comes from what this phone already keeps for the pet: care ticked off, medicine given, memories, weigh-ins, vet visits,
// shots, papers, the microchip, birthdays and Gotcha Day. Nothing is made up and nothing goes online.
// Care history is kept 45 days (ptTrim), so the days it clears are counted into S.pt.tally first (ptFold) and lifetime counts keep
// growing; a badge, once earned, keeps its date in S.pt.badges even after the days behind it are cleared (a 30-day streak stays won).
// [id, icon, name, what it takes, group, need, what it counts]
const PT_BADGES = [
  ["home", "🏡", "Welcome Home", "Gotcha Day saved", "mile", 1, "home"], ["year1", "💞", "1 Year Together", "1 year since Gotcha Day", "mile", 1, "together"],
  ["year5", "💖", "5 Years Together", "5 years since Gotcha Day", "mile", 5, "together"], ["bday1", "🎂", "First Birthday", "Turned 1", "mile", 1, "age"],
  ["bday5", "🎈", "Five Years Young", "Turned 5", "mile", 5, "age"], ["bday10", "👑", "Ten Years Young", "Turned 10", "mile", 10, "age"],
  ["mem1", "📸", "First Memory", "1 memory saved", "mem", 1, "mem"], ["mem10", "📚", "Storyteller", "10 memories saved", "mem", 10, "mem"],
  ["mem25", "🌟", "Scrapbook Star", "25 memories saved", "mem", 25, "mem"], ["adv1", "🏖️", "First Adventure", "1 adventure saved", "mem", 1, "adv"],
  ["adv5", "🧭", "Explorer", "5 adventures saved", "mem", 5, "adv"], ["adv15", "🗺️", "Globetrotter", "15 adventures saved", "mem", 15, "adv"],
  ["trick1", "🎓", "Smarty Paws", "1 new trick saved", "mem", 1, "trick"], ["trick5", "🏆", "Trick Master", "5 new tricks saved", "mem", 5, "trick"],
  ["care50", "🧡", "Well Loved", "50 care tasks ticked off", "care", 50, "care"], ["care250", "💛", "Spoiled Rotten", "250 care tasks ticked off", "care", 250, "care"],
  ["care1000", "💎", "Care Legend", "1,000 care tasks ticked off", "care", 1000, "care"], ["walk10", "🦮", "Out and About", "10 walks", "care", 10, "walk"],
  ["walk100", "🐾", "Century Walker", "100 walks", "care", 100, "walk"], ["walk500", "🥇", "Walk Legend", "500 walks", "care", 500, "walk"],
  ["streak7", "🔥", "7-Day Streak", "Every care task done 7 days running", "care", 7, "streak"], ["streak30", "🏅", "30-Day Streak", "Every care task done 30 days running", "care", 30, "streak"],
  ["vet1", "🩺", "Checkup Champ", "1 vet visit saved", "health", 1, "vet"], ["shot1", "💉", "Shot Tracker", "1 shot record saved", "health", 1, "shots"],
  ["weigh5", "⚖️", "Weigh-In Pro", "5 weigh-ins saved", "health", 5, "weigh"], ["dose30", "💊", "Brave Patient", "30 medicine doses given", "health", 30, "dose"],
  ["chip", "🛂", "Chipped & Safe", "Microchip number in the passport", "health", 1, "chip"], ["papers", "📜", "Papers in Order", "1 paper kept in the passport", "health", 1, "papers"]
].map(([id, ic, name, how, grp, need, key]) => ({ id, ic, name, how, grp, need, key }));
const PT_BGRP = [["mile", "🎉", "Milestones"], ["mem", "🏖️", "Adventures & memories"], ["care", "🦮", "Care"], ["health", "🩺", "Health & safety"]];
let PT_BADGE = "", PT_BADGET = 0, PT_BADGEN = 0;
const ptObj = v => v && typeof v === "object" && !Array.isArray(v);
const ptDays = P => [...new Set([...Object.keys(P.done), ...Object.keys(P.doses)])].filter(ptIsD);
function ptTicks(P, days) {        // per pet: care tasks ticked (c), walks (w), medicine doses given (d) on those days
  const care = {}, meds = {}, out = {}, at = id => out[id] || (out[id] = { c: 0, w: 0, d: 0 });
  P.care.forEach(c => { care[c.id] = c; }); P.meds.forEach(m => { meds[m.id] = m; });
  days.forEach(d => {
    Object.keys(P.done[d] || {}).forEach(k => { const c = care[k.split("|")[0]]; if (c && P.done[d][k]) { const o = at(c.pet); o.c++; if (c.kind === "walk") o.w++; } });
    Object.entries(P.doses[d] || {}).forEach(([k, st]) => { const m = meds[k.split("|")[0]]; if (m && st === "taken") at(m.pet).d++; });
  });
  return out;
}
function ptFold(P, cut) {          // before ptTrim clears old days: count them once into the lifetime tally (a day that comes back later is not counted twice)
  const T = P.tally, thru = ptIsD(T.thru) ? T.thru : "", days = ptDays(P).filter(d => d < cut && d > thru).sort();
  if (!days.length) return;
  Object.entries(ptTicks(P, days)).forEach(([id, v]) => { const o = T.by[id] = ptObj(T.by[id]) ? T.by[id] : {};
    ["c", "w", "d"].forEach(k => { o[k] = Math.max(0, Math.floor(Number(o[k]) || 0)) + v[k]; }); });
  T.thru = days[days.length - 1];
}
function ptCounts(P, id) {         // lifetime: the tally of cleared days + the days still kept
  const T = P.tally, thru = ptIsD(T.thru) ? T.thru : "", live = ptTicks(P, ptDays(P).filter(d => d > thru))[id] || { c: 0, w: 0, d: 0 }, old = ptObj(T.by[id]) ? T.by[id] : {};
  const n = k => Math.max(0, Math.floor(Number(old[k]) || 0)) + live[k];
  return { c: n("c"), w: n("w"), d: n("d") };
}
function ptStreak(P, p) {          // care days in a row with every task for this pet ticked; today counts once it's all done, a day with nothing due is skipped
  const items = P.care.filter(c => c.pet === p.id && !c.off), t = today(); let n = 0;
  if (!items.length) return 0;
  for (let i = 0; i < 46; i++) {
    const d = addDays(t, -i), due = items.filter(c => ptSchedOn(c, d)); if (!due.length) continue;
    const done = P.done[d] || {};
    if (due.every(c => (c.times.length ? c.times : [""]).every(tm => done[`${c.id}|${tm}`]))) n++; else if (i) break;
  }
  return n;
}
function ptBadgeFacts(p) {
  const P = pt(), t = today(), mine = k => ptOf(P[k], p.id), dated = a => a.filter(x => ptIsD(x.date) && x.date <= t).map(x => x.date).sort();
  const yrs = iso => { if (!ptIsD(iso) || iso > t) return null; const a = ptAge(iso, t); return a ? a.y : null; };
  const ann = (iso, n) => ptIso(ptAddMonths(parseDay(iso), 12 * n)), C = ptCounts(P, p.id), mems = mine("mems");
  return { p, ann, home: ptIsD(p.gotcha) && p.gotcha <= t, together: yrs(p.gotcha), age: yrs(p.bday), mem: dated(mems), adv: dated(mems.filter(m => m.kind === "adv")),
    trick: dated(mems.filter(m => m.kind === "trick")), vet: dated(mine("visits")), weigh: dated(mine("weights")), shots: mine("shots").length, papers: mine("papers").length,
    chip: !!ptTxt(p.chip), care: C.c, walk: C.w, dose: C.d, walks: C.w > 0 || P.care.some(c => c.pet === p.id && c.kind === "walk"), streak: ptStreak(P, p) };
}
function ptBadgeHave(B, F) {       // how far along: n, and the day it was reached when the records say so
  const v = F[B.key];
  if (B.key === "home") return { n: F.home ? 1 : 0, at: F.home ? F.p.gotcha : "" };
  if (B.key === "together" || B.key === "age") { const iso = B.key === "age" ? F.p.bday : F.p.gotcha;
    return { n: v || 0, at: v >= B.need && !(B.key === "age" && F.p.est) ? F.ann(iso, B.need) : "" }; }   // an estimated age: no birthday to date it, so the day it's noticed
  if (Array.isArray(v)) return { n: v.length, at: v.length >= B.need ? v[B.need - 1] : "" };
  return { n: typeof v === "boolean" ? (v ? 1 : 0) : Number(v) || 0, at: "" };
}
function ptBadges(p) {             // every badge for one pet: won (with its day) or how far along
  const P = pt(), F = ptBadgeFacts(p), got = ptObj(P.badges[p.id]) ? P.badges[p.id] : {};
  return PT_BADGES.filter(B => B.key !== "walk" || F.walks || ptIsD(got[B.id])).map(B => {
    const h = ptBadgeHave(B, F), was = ptIsD(got[B.id]) ? got[B.id] : "", on = !!was || (!p.passed && h.n >= B.need);   // after the Rainbow Bridge: only what was won
    return { B, on, at: was || (on ? h.at || today() : ""), have: Math.min(h.n, B.need), need: B.need };
  });
}
function ptBadgeSweep() {          // stamps badges as they are earned; the very first look stamps quietly, later ones get a toast
  if (!ptSet()) return;
  const P = pt(), first = !P.tally.seen, fresh = []; let changed = first;
  ptLiving().forEach(p => { const got = ptObj(P.badges[p.id]) ? P.badges[p.id] : (P.badges[p.id] = {});
    ptBadges(p).forEach(x => { if (x.on && !ptIsD(got[x.B.id])) { got[x.B.id] = x.at; changed = true; if (!first) fresh.push([p, x.B]); } }); });
  P.tally.seen = 1;
  if (changed) { if (typeof saveLocal === "function") saveLocal(); else save(); }   // badges stay on this phone: no Care Team push, no "newer copy" stamp for backup
  if (fresh.length && typeof toast === "function") {
    const msg = fresh.length === 1 ? `🏅 ${fresh[0][0].name} earned a badge: ${fresh[0][1].name}!` : `🏅 ${fresh.length} new badges! See Achievements`;
    const show = n => { const el = document.getElementById("toast");    // after a "Saved" toast, not on top of it
      if (n < 4 && el && el.classList.contains("show")) { PT_BADGET = setTimeout(() => show(n + 1), 1200); return; } toast(msg); };
    clearTimeout(PT_BADGET); PT_BADGET = setTimeout(() => show(0), 400);
  }
}
const ptBadgeTile = x => x.on
  ? `<button class="pt-badge on" data-pttab="badge" data-ptbadge="${x.B.id}" aria-label="${esc(x.B.name)} - earned${x.at ? " " + ptDate(x.at) : ""}. Share it"><span class="pt-medal" aria-hidden="true">${x.B.ic}</span><b>${esc(x.B.name)}</b><small>${x.at ? ptDate(x.at) : "Earned"}</small></button>`
  : `<div class="pt-badge off" aria-label="${esc(x.B.name)} - not yet: ${esc(x.B.how)}, ${x.have} of ${x.need}"><span class="pt-medal" aria-hidden="true">${x.B.ic}</span><b>${esc(x.B.name)}</b><small>${esc(x.B.how)}</small>${x.need > 1 ? `<span class="pt-bar" aria-hidden="true"><i style="width:${Math.round(100 * x.have / x.need)}%"></i></span>` : ""}</div>`;
function ptBadgeStrip(p) {         // the line on a pet's page
  const L = ptBadges(p), won = L.filter(x => x.on).sort((a, b) => String(b.at).localeCompare(String(a.at))), next = L.filter(x => !x.on && x.need > 1).sort((a, b) => b.have / b.need - a.have / a.need)[0];
  return `<button class="pt-badgestrip" data-pttab="ach"><span class="pt-medals" aria-hidden="true">${won.slice(0, 4).map(x => `<i>${x.B.ic}</i>`).join("") || "<i>🏅</i>"}</span>
    <span class="grow"><b>${won.length ? `${ptPl(won.length, "badge")} earned` : "Achievements"}</b><small>${next ? `Next: ${esc(next.B.name)} · ${next.have} of ${next.need}` : won.length === L.length ? "Every badge - amazing!" : "Badges from care, memories and adventures"}</small></span><em aria-hidden="true">›</em></button>`;
}
function ptAchHtml() {
  const p = ptCur(); if (!p) return ptAddHtml();
  const L = ptBadges(p).filter(x => x.on || !p.passed), won = L.filter(x => x.on), next = p.passed ? [] : L.filter(x => !x.on && x.need > 1 && x.have).sort((a, b) => b.have / b.need - a.have / a.need).slice(0, 3);
  const advs = ptOf(pt().mems, p.id).filter(m => m.kind === "adv" && ptIsD(m.date)).sort((a, b) => b.date.localeCompare(a.date));
  ptPaintSoon();
  return `${ptPicker("ach")}
    <section class="pt-achhead" style="--tone:${ptTone(p)}">${ptFace(p, "sm")}<span class="grow"><b>${p.passed ? `Badges ${esc(p.name)} earned: ${won.length}` : `${esc(p.name)} has ${won.length} of ${L.length} badges`}</b>
      ${p.passed ? "" : `<span class="pt-bar" aria-hidden="true"><i style="width:${L.length ? Math.round(100 * won.length / L.length) : 0}%"></i></span>`}</span></section>
    ${next.length ? `<div class="pt-box pt-next"><h3>🎯 Almost there</h3>${next.map(x => `<div class="pt-row"><span class="pt-careic">${x.B.ic}</span><span class="grow"><b>${esc(x.B.name)}</b><small>${esc(x.B.how)} · ${x.have} of ${x.need}</small><span class="pt-bar" aria-hidden="true"><i style="width:${Math.round(100 * x.have / x.need)}%"></i></span></span></div>`).join("")}</div>` : ""}
    ${PT_BGRP.map(([g, i, l]) => { const xs = L.filter(x => x.B.grp === g); return xs.length ? `<div class="pt-box"><h3>${i} ${l}</h3><div class="pt-badges">${xs.map(ptBadgeTile).join("")}</div></div>` : ""; }).join("")}
    <div class="pt-box pt-advlog"><div class="pt-boxhead"><h3>🏖️ Adventure log</h3><span>${advs.length ? ptPl(advs.length, "adventure") : ""}</span></div>
      ${advs.length ? advs.slice(0, 8).map(m => `<div class="pt-row">${ptMemPic(m)}<span class="grow"><b>${esc(m.title || "Adventure")}</b><small>${ptDate(m.date)}</small>${m.note ? `<span class="pt-note">${esc(m.note)}</span>` : ""}</span></div>`).join("")
        + (advs.length > 8 ? `<button class="pt-more" data-pttab="mem">+${advs.length - 8} more in Memories</button>` : "")
        : `<p class="pt-hint">Beach days, hikes, road trips - save them as Adventure memories and they show up here.</p>`}
      ${p.passed ? "" : `<button class="pt-cta" data-pttab="mem" data-ptmemnew="1" data-ptmemkind="adv">🏖️ Add an adventure</button>`}</div>
    <p class="fine pt-adv">Badges come from what you keep in Pet Hub: care ticked off, medicine given, memories, weigh-ins, vet visits and birthdays. Tap a badge you've earned to share it.</p>`;
}
const ptBadgeOpts = () => { const p = ptCur(), x = p && ptBadges(p).find(y => y.B.id === PT_BADGE && y.on); return x ? { p, x } : null; };
function ptBadgeHtml() {
  const o = ptBadgeOpts(); if (!o) { PT_TAB = "ach"; return ptAchHtml(); }
  setTimeout(ptBadgePaint, 0);
  return `<div class="pt-cardwrap"><img id="ptBadgeImg" alt="${esc(o.p.name)} earned ${esc(o.x.B.name)}"><span class="pt-hint" id="ptBadgeWait">Drawing the badge…</span></div>
    <p class="pt-badgewhy"><b>${o.x.B.ic} ${esc(o.x.B.name)}</b><small>${esc(o.x.B.how)}${o.x.at ? ` · earned ${ptDate(o.x.at)}` : ""}</small></p>
    <button class="pt-cta" data-ptbadgesave="1">📤 Save or share the badge</button>
    <p class="fine pt-adv">Drawn on this phone - nothing is uploaded unless you share it.</p>`;
}
async function ptBadgeDraw(o) {
  const { p, x: X } = o, B = X.B, W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d"), tone = ptTone(p), navy = "#1f2b5e", coral = "#e2483c", gold = "#f4b630", rnd = i => (Math.sin(i * 12.9898 + 7.3) * 43758.5453) % 1;
  try { if (document.fonts && document.fonts.load) await Promise.race([Promise.all([document.fonts.load('700 80px "Fredoka"'), document.fonts.load('800 40px "Nunito"')]), new Promise(r => setTimeout(r, 700))]); } catch (e) { /* the phone's own font */ }
  const F = (w, s, f = "Fredoka") => `${w} ${s}px "${f}", "Nunito", "Segoe UI", Arial, sans-serif`, EMO = s => `${s}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
  const img = await ptCardPhoto(p), cx = 540, cy = 340, r = 210, my = 600, mr = 138, ty = 965;
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, tone); g.addColorStop(.62, "#fff6ea"); g.addColorStop(1, "#ffe9d2"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.save(); x.globalAlpha = .16; x.fillStyle = "#ffffff";           // sun rays behind the medal
  for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9; x.beginPath(); x.moveTo(cx, my); x.arc(cx, my, 900, a, a + Math.PI / 22); x.closePath(); x.fill(); } x.restore();
  const cols = ["#ff5d4f", "#ffd166", "#6fd3c1", "#86bdf5", "#c3a8f5", gold];
  for (let i = 0; i < 46; i++) { const px = Math.abs(rnd(i)) * W, py = Math.abs(rnd(i + 99)) * H * .55, s = 9 + Math.abs(rnd(i + 7)) * 12;
    x.save(); x.globalAlpha = .7; x.fillStyle = cols[i % cols.length]; x.translate(px, py); x.rotate(rnd(i + 3) * 3); x.fillRect(-s / 2, -s / 4, s, s / 2); x.restore(); }
  x.save(); x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.clip();   // the photo (or the species face on the pet's own colour)
  if (img) { const k = Math.max(2 * r / img.width, 2 * r / img.height), w = img.width * k, h = img.height * k; x.drawImage(img, cx - w / 2, cy - h / 2, w, h); }
  else { const rg = x.createRadialGradient(cx - r * .3, cy - r * .4, 10, cx, cy, r); rg.addColorStop(0, "#ffffff"); rg.addColorStop(1, tone); x.fillStyle = rg; x.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    x.font = EMO(200); x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(ptSp(p.species)[1], cx, cy + 10); }
  x.restore(); x.lineWidth = 16; x.strokeStyle = "#ffffff"; x.beginPath(); x.arc(cx, cy, r + 8, 0, Math.PI * 2); x.stroke();
  [[-1, coral], [1, "#ff8a5c"]].forEach(([s, col]) => { x.fillStyle = col; x.beginPath(); x.moveTo(cx + s * 30, my + 60); x.lineTo(cx + s * 120, my + 250); x.lineTo(cx + s * 70, my + 225);
    x.lineTo(cx + s * 52, my + 290); x.lineTo(cx - s * 30, my + 90); x.closePath(); x.fill(); });   // the ribbon tails
  x.save(); x.shadowColor = "rgba(31,43,94,.3)"; x.shadowBlur = 30; x.shadowOffsetY = 10;
  const mg = x.createRadialGradient(cx - 40, my - 50, 10, cx, my, mr); mg.addColorStop(0, "#fff3c4"); mg.addColorStop(.6, gold); mg.addColorStop(1, "#d98b12");
  x.fillStyle = mg; x.beginPath(); x.arc(cx, my, mr, 0, Math.PI * 2); x.fill(); x.restore();
  x.lineWidth = 10; x.strokeStyle = "#fff8de"; x.beginPath(); x.arc(cx, my, mr - 18, 0, Math.PI * 2); x.stroke();
  x.font = EMO(130); x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = navy; x.fillText(B.ic, cx, my + 8);
  x.textBaseline = "alphabetic"; x.fillStyle = navy; x.font = F(600, 60); x.fillText(`${p.name} earned`, cx, ty, W - 160);
  let s = 112; x.font = F(700, s); while (x.measureText(B.name).width > 900 && s > 56) { s -= 4; x.font = F(700, s); }
  x.fillStyle = coral; x.fillText(B.name, cx, ty + s + 8);
  x.font = F(800, 40, "Nunito"); const chip = B.how, cw = Math.min(x.measureText(chip).width + 70, W - 160), chipY = ty + s + 44;
  x.fillStyle = "rgba(255,255,255,.9)"; ptRR(x, cx - cw / 2, chipY, cw, 72, 36); x.fill(); x.fillStyle = navy; x.fillText(chip, cx, chipY + 50, W - 200);
  if (X.at) { x.font = F("italic 700", 38, "Nunito"); x.fillStyle = navy; x.globalAlpha = .8; x.fillText(`Earned ${ptDate(X.at)}`, cx, chipY + 118); x.globalAlpha = 1; }
  x.globalAlpha = .7; x.fillStyle = navy; x.font = F(800, 30, "Nunito"); x.fillText("Made with Pet Hub 🐾", cx, H - 34); x.globalAlpha = 1;
  return c;
}
async function ptBadgePaint() {
  const im = document.getElementById("ptBadgeImg"), o = ptBadgeOpts(); if (!im || !o) return;
  const n = ++PT_BADGEN, c = await ptBadgeDraw(o); if (n !== PT_BADGEN || !im.isConnected) return;
  im.src = c.toDataURL("image/jpeg", .9); const w = document.getElementById("ptBadgeWait"); if (w) w.remove();
}
async function ptBadgeSave() {
  const o = ptBadgeOpts(); if (!o) return;
  const c = await ptBadgeDraw(o), blob = await new Promise(r => c.toBlob(r, "image/png")); if (!blob) { toast("Couldn't make the picture on this phone"); return; }
  const name = `${o.p.name}-${o.x.B.name}-badge.png`.replace(/[^\w.-]+/g, "-").replace(/-+/g, "-"), file = typeof File !== "undefined" ? new File([blob], name, { type: "image/png" }) : null;
  if (file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: `${o.p.name} earned ${o.x.B.name}` }); toast("🏅 Badge shared!"); return; }
    catch (e) { if (e && e.name === "AbortError") return; }
  }
  const a = document.createElement("a"), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  toast("🏅 Badge saved to your phone");
}

// ------------------------------------------------------------ MY PET'S WORLD (12/05 - Scott's top 6 #1, "Yes, build it": "Every animal gets its own
// personalized home screen, background, theme, photo, and animated pet avatar. Give dogs, cats, birds, reptiles, and other pets different themes and personalities.")
// All drawn in code on the phone (no picture files, nothing online): a world behind each pet's page with the photo on top, a cartoon of the pet that
// moves, and a personality that sets its face, how it moves and what it says. What it says comes from the pet's own day first (a birthday, a care task
// still open, all care done), then its personality. Kept on the pet as p.world; the Care Team carries it to the family's phones (petsync.js).
let PT_WN = 0;
const PT_FURWORDS = [[/black|ebony/i, "#3b3b45"], [/white|snow/i, "#f5f1ea"], [/chocolate|brown|liver|bay|chestnut/i, "#8b5a2b"], [/gold|blond|tan|fawn|yellow lab/i, "#e0a458"],
  [/gr[ae]y|silver|blue|smoke/i, "#9aa0a8"], [/orange|ginger/i, "#f08a3c"], [/cream|buff|beige/i, "#f3dcb0"], [/red|rust/i, "#c0533a"], [/green/i, "#6fbf73"], [/yellow/i, "#f7c948"]];
const ptFurGuess = p => { const t = p && typeof p.look === "string" ? p.look : ""; const m = t && PT_FURWORDS.find(([rx]) => rx.test(t)); return m ? m[1] : ""; };
function ptWorld(p) {               // the pet's world with the blanks filled: its own choices, then the colour words on its profile, then its species
  const d = PT_WDEF[p && p.species] || PT_WDEF.other, w = ptWorldClean(p && p.world) || {};
  return { scene: w.scene || d[0], mood: w.mood || d[1], fur: w.fur || ptFurGuess(p) || d[2], mark: w.mark || "none", acc: w.acc || "none" };
}
const ptMix = (hex, to, k) => { const a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16), c = s => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
  return "#" + [16, 8, 0].map(s => c(s).toString(16).padStart(2, "0")).join(""); };
// Where things go on each animal (120 x 120): eyes, mouth (none = beak / its own), hat spot, neck, bow spot, spots, eye patch, stripes, feet line.
const PT_AV = {
  dog: { eyes: [[50, 44], [70, 44]], mouth: [60, 60.5], top: [60, 21, 1], neck: [60, 72, 32], side: [81, 27], sb: [[47, 90, 4.5], [73, 97, 3.6]], sh: [[69, 33, 4]], patch: [50, 43, 8.5],
    stb: "M46 84 Q50 91 46 99 M74 84 Q70 91 74 99", sth: "M54 22 Q56 27 54 31 M60 21 V30 M66 22 Q64 27 66 31" },
  cat: { eyes: [[51, 45], [69, 45]], mouth: [60, 58.5], top: [60, 22, .9], neck: [60, 69, 30], side: [79, 28], sb: [[48, 92, 4], [72, 99, 3.4]], sh: [[69, 34, 3.6]], patch: [51, 44, 8],
    stb: "M46 88 Q50 95 46 102 M74 88 Q70 95 74 102", sth: "M54 24 Q56 29 54 33 M60 23 V32 M66 24 Q64 29 66 33" },
  rabbit: { eyes: [[52, 50], [68, 50]], mouth: [60, 64.5], top: [60, 33, .85], neck: [60, 74, 28], side: [73, 35], sb: [[48, 94, 4], [71, 100, 3.4]], sh: [[67, 41, 3.6]], patch: [52, 49, 7.5],
    stb: "M47 90 Q51 96 47 103 M73 90 Q69 96 73 103", sth: "M56 35 V41 M60 34 V41 M64 35 V41" },
  bird: { eyes: [[49, 53], [71, 53]], mouth: null, top: [60, 36, .9], neck: [60, 77, 30], side: [80, 43], sb: [[44, 86, 3.5], [77, 92, 3]], sh: [[71, 43, 3.2]], patch: [49, 52, 8],
    stb: "M48 96 Q60 100 72 96 M50 103 Q60 106 70 103", sth: "M52 43 Q60 40 68 43" },
  fish: { eyes: [[38, 61]], round: true, mouth: null, top: [60, 45, .8], neck: null, side: [50, 49], sb: [[62, 58, 3.8], [73, 70, 3.2], [54, 72, 3]], sh: [], patch: [38, 61, 9],
    stb: "M58 46 Q54 66 58 86 M71 49 Q67 66 71 83", sth: "" },
  horse: { eyes: [[47, 44], [73, 44]], mouth: [60, 82], top: [60, 18, .9], neck: [60, 96, 38], side: [71, 23], sb: [[48, 108, 4], [72, 112, 3.5]], sh: [[51, 33, 3.4], [69, 57, 3]], patch: null,
    stb: "M46 102 Q50 108 47 116 M74 102 Q70 108 73 116", sth: "" },
  reptile: { eyes: [[89, 75]], round: true, mouth: null, top: [84, 67, .75], neck: null, side: [77, 70], sb: [[40, 90, 3.4], [52, 88, 3.8], [64, 90, 3.2]], sh: [[80, 75, 2.4]], patch: [89, 75, 7],
    stb: "M40 84 Q42 94 40 104 M52 82 Q54 94 52 106 M64 84 Q66 94 64 104", sth: "" },
  other: { eyes: [[50, 65], [70, 65]], mouth: [60, 78], top: [60, 49, .95], neck: [60, 91, 30], side: [81, 52], sb: [[44, 94, 4], [76, 99, 3.4]], sh: [[71, 56, 3.6]], patch: [50, 64, 8],
    stb: "M44 88 Q48 94 44 101 M76 88 Q72 94 76 101", sth: "M54 50 Q56 55 54 59 M60 49 V58 M66 50 Q64 55 66 59" }
};
const ptAccOk = (sp, acc) => !((acc === "bandana" || acc === "collar") && !(PT_AV[sp] || PT_AV.other).neck);
function ptAvatarSvg(p, W) {        // the cartoon, drawn from shapes; the moving parts carry pw-* classes (pettiles.css moves them; a shared picture stays still)
  W = W || ptWorld(p);
  const sp = PT_AV[p && p.species] ? p.species : "other", A = PT_AV[sp], F = W.fur, D = ptMix(F, "#1d1d2b", .3), L = ptMix(F, "#ffffff", .55), O = ptMix(F, "#1d1d2b", .5);
  const ink = "#2b2d42", pink = "#ff9db5", st = `stroke="${O}" stroke-width="1.6"`, mood = W.mood;
  const tail = (d, o, w = 8) => `<g class="pw-tail" style="transform-origin:${o}"><path d="${d}" stroke="${O}" stroke-width="${w + 3}" stroke-linecap="round" fill="none"/><path d="${d}" stroke="${F}" stroke-width="${w}" stroke-linecap="round" fill="none"/></g>`;
  const dots = list => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${D}"/>`).join("");
  const stripe = d => d ? `<path d="${d}" stroke="${D}" stroke-width="3.2" stroke-linecap="round" fill="none"/>` : "";
  const pb = W.mark === "spots" ? dots(A.sb) : W.mark === "stripes" ? stripe(A.stb) : "";
  const ph = W.mark === "spots" ? dots(A.sh) : W.mark === "stripes" ? stripe(A.sth)
    : W.mark === "patch" ? (sp === "horse" ? `<path d="M57 25 Q60 23 63 25 L62.5 64 Q60 66 57.5 64 Z" fill="#fff" opacity=".92"/>` : `<circle cx="${A.patch[0]}" cy="${A.patch[1]}" r="${A.patch[2]}" fill="${D}"/>`) : "";
  // the face: eyes by mood (round eyes for fish and lizards), brows, cheeks, mouth
  const open = (x, y) => A.round ? `<g class="pw-eye"><circle cx="${x}" cy="${y}" r="5.8" fill="#fff" stroke="${O}" stroke-width="1"/><circle cx="${x + 1}" cy="${y}" r="3.1" fill="${ink}"/><circle cx="${x + 2}" cy="${y - 1.4}" r="1.1" fill="#fff"/></g>`
    : `<g class="pw-eye"><ellipse cx="${x}" cy="${y}" rx="3.6" ry="4.4" fill="${ink}"/><circle cx="${x + 1.3}" cy="${y - 1.6}" r="1.3" fill="#fff"/></g>`;
  const happy = (x, y) => `<path d="M${x - 4.2} ${y + .8} Q${x} ${y - 4} ${x + 4.2} ${y + .8}" stroke="${ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  const shut = (x, y) => `<path d="M${x - 4} ${y} Q${x} ${y + 3.2} ${x + 4} ${y}" stroke="${ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  const lid = (x, y) => `${open(x, y)}<path d="M${x - 5.5} ${y - 5.5} H${x + 5.5} V${y - .3} H${x - 5.5} Z" fill="${F}"/><path d="M${x - 5} ${y - .3} H${x + 5}" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>`;
  const eyes = A.eyes.map(([x, y], i) => mood === "cuddly" ? happy(x, y) : mood === "sleepy" ? shut(x, y) : mood === "sassy" ? lid(x, y)
    : mood === "silly" && i === 0 && A.eyes.length > 1 ? happy(x, y) : open(x, y)).join("");
  const brow = (x, y, a, b) => `<path d="M${x - 4.5} ${y - 8 + a} L${x + 4.5} ${y - 8 + b}" stroke="${ink}" stroke-width="1.9" stroke-linecap="round"/>`;
  const brows = mood === "brave" ? A.eyes.map(([x, y], i) => i ? brow(x, y, 2.4, -1) : brow(x, y, -1, 2.4)).join("")
    : mood === "curious" ? A.eyes.map(([x, y], i) => i === A.eyes.length - 1 ? brow(x, y, -1.8, -2.8) : "").join("")
    : mood === "smart" ? A.eyes.map(([x, y]) => `<path d="M${x - 4} ${y - 7} Q${x} ${y - 10} ${x + 4} ${y - 7}" stroke="${ink}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`).join("") : "";
  const cheeks = mood === "cuddly" || mood === "playful" ? A.eyes.filter(() => A.eyes.length > 1).map(([x, y], i) => `<circle cx="${x + (i ? 4 : -4)}" cy="${y + 9}" r="3.8" fill="${pink}" opacity=".55"/>`).join("") : "";
  const m = A.mouth, mouth = !m ? "" : (([x, y]) => mood === "playful" ? `<path d="M${x - 6} ${y} Q${x} ${y + 9} ${x + 6} ${y} Z" fill="#8a2d3b"/><ellipse cx="${x}" cy="${y + 5}" rx="3.2" ry="2.4" fill="${pink}"/>`
    : mood === "silly" ? `<path d="M${x - 5} ${y} Q${x} ${y + 5} ${x + 5} ${y}" stroke="${ink}" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M${x + .6} ${y + 2.6} q0 7 4 7 q4 0 3.4 -7 Z" fill="${pink}" stroke="#e46b8a" stroke-width=".8"/>`
    : mood === "sleepy" ? `<ellipse cx="${x}" cy="${y + 2}" rx="2" ry="1.6" fill="#8a2d3b"/>`
    : mood === "curious" ? `<ellipse cx="${x}" cy="${y + 2}" rx="2.3" ry="2.8" fill="#8a2d3b"/>`
    : mood === "sassy" ? `<path d="M${x - 5} ${y + 2} Q${x + 1} ${y + 4.5} ${x + 6} ${y - 1}" stroke="${ink}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`
    : `<path d="M${x - (mood === "brave" ? 6.5 : 5)} ${y} Q${x} ${y + 6} ${x + (mood === "brave" ? 6.5 : 5)} ${y}" stroke="${ink}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`)(m);
  const zzz = mood === "sleepy" ? `<g class="pw-zzz" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M${A.top[0] + 18} ${A.top[1] - 2} h6 l-6 7 h6"/><path d="M${A.top[0] + 28} ${A.top[1] - 12} h4 l-4 5 h4"/></g>` : "";
  // what it wears
  const [tx, ty, ts] = A.top, n = A.neck, [bx, by] = A.side, acc = ptAccOk(sp, W.acc) ? W.acc : "none";
  const hat = acc === "crown" ? `<g transform="translate(${tx} ${ty}) scale(${ts})"><path d="M-12 0 L-12 -11 L-6 -5 L0 -14 L6 -5 L12 -11 L12 0 Z" fill="#ffd166" stroke="#d9a400" stroke-width="1.3" stroke-linejoin="round"/><circle cx="0" cy="-4" r="2.1" fill="#ff5d8f"/></g>`
    : acc === "party" ? `<g transform="translate(${tx} ${ty}) rotate(-12) scale(${ts})"><path d="M-10 0 L10 0 L0 -26 Z" fill="#7b5cff" stroke="#5a3fd6" stroke-width="1"/><path d="M-6.5 -8 L6.5 -8 M-3.4 -16 L3.4 -16" stroke="#ffd166" stroke-width="2.4"/><circle cx="0" cy="-27" r="3.5" fill="#ff5d8f"/></g>`
    : acc === "bow" ? `<g transform="translate(${bx} ${by})"><path d="M0 0 L-9 -6 L-9 6 Z M0 0 L9 -6 L9 6 Z" fill="#ff5d8f" stroke="#d63c6f" stroke-width="1" stroke-linejoin="round"/><circle r="2.8" fill="#ff8fb1" stroke="#d63c6f" stroke-width="1"/></g>`
    : acc === "flower" ? `<g transform="translate(${bx} ${by})">${[0, 72, 144, 216, 288].map(a => `<circle cx="${(4.2 * Math.cos(a * Math.PI / 180)).toFixed(1)}" cy="${(4.2 * Math.sin(a * Math.PI / 180)).toFixed(1)}" r="3.6" fill="#ff8fab"/>`).join("")}<circle r="2.6" fill="#ffd166"/></g>`
    : acc === "glasses" ? (A.eyes.length > 1 ? `<g fill="rgba(255,255,255,.28)" stroke="${ink}" stroke-width="1.8"><circle cx="${A.eyes[0][0]}" cy="${A.eyes[0][1]}" r="7"/><circle cx="${A.eyes[1][0]}" cy="${A.eyes[1][1]}" r="7"/><path d="M${A.eyes[0][0] + 7} ${A.eyes[0][1]} Q${(A.eyes[0][0] + A.eyes[1][0]) / 2} ${A.eyes[0][1] - 3} ${A.eyes[1][0] - 7} ${A.eyes[1][1]}" fill="none"/></g>`
      : `<g fill="rgba(255,255,255,.28)" stroke="${ink}" stroke-width="1.8"><circle cx="${A.eyes[0][0]}" cy="${A.eyes[0][1]}" r="8"/><path d="M${A.eyes[0][0] + 5} ${A.eyes[0][1] + 6} q4 10 -2 16" fill="none" stroke="#d9a400" stroke-width="1.2"/></g>`) : "";
  const neck = !n ? "" : acc === "bandana" ? `<path d="M${n[0] - n[2] / 2} ${n[1]} Q${n[0]} ${n[1] + 4} ${n[0] + n[2] / 2} ${n[1]} L${n[0]} ${n[1] + 15} Z" fill="#e63946" stroke="#b5202e" stroke-width="1" stroke-linejoin="round"/><circle cx="${n[0] - 3}" cy="${n[1] + 5}" r="1.2" fill="#fff"/><circle cx="${n[0] + 3}" cy="${n[1] + 7}" r="1.2" fill="#fff"/>`
    : acc === "collar" ? `<rect x="${n[0] - n[2] / 2}" y="${n[1] - 2.5}" width="${n[2]}" height="5.5" rx="2.7" fill="#3a86ff" stroke="#2563c9" stroke-width=".8"/><circle cx="${n[0]}" cy="${n[1] + 6.5}" r="4" fill="#ffd166" stroke="#d9a400" stroke-width="1"/>` : "";
  const face = ph + eyes + brows + cheeks + mouth;
  let back = "", body = "", head = "";
  if (sp === "dog") {
    back = tail("M76 98 Q92 92 95 74", "0% 100%");
    body = `<ellipse cx="60" cy="95" rx="25" ry="19" fill="${F}" ${st}/><ellipse cx="60" cy="99" rx="13" ry="12" fill="${L}"/>${pb}<ellipse cx="49" cy="112" rx="8" ry="5" fill="${L}" ${st}/><ellipse cx="71" cy="112" rx="8" ry="5" fill="${L}" ${st}/>`;
    head = `<ellipse cx="34" cy="50" rx="9.5" ry="18" transform="rotate(22 34 50)" fill="${D}" ${st}/><ellipse cx="86" cy="50" rx="9.5" ry="18" transform="rotate(-22 86 50)" fill="${D}" ${st}/>
      <circle cx="60" cy="47" r="27" fill="${F}" ${st}/><ellipse cx="60" cy="60" rx="15" ry="11" fill="${L}"/>${face}<ellipse cx="60" cy="54.5" rx="5.2" ry="3.8" fill="${ink}"/>`;
  } else if (sp === "cat") {
    back = tail("M78 104 C100 104 104 82 94 70", "0% 100%", 7);
    body = `<ellipse cx="60" cy="96" rx="22" ry="18" fill="${F}" ${st}/><ellipse cx="60" cy="100" rx="12" ry="11" fill="${L}"/>${pb}<ellipse cx="51" cy="112" rx="7" ry="4.5" fill="${L}" ${st}/><ellipse cx="69" cy="112" rx="7" ry="4.5" fill="${L}" ${st}/>`;
    head = `<path d="M38 40 L42 14 L58 28 Z" fill="${F}" ${st} stroke-linejoin="round"/><path d="M42.5 33 L44.5 20 L53 28 Z" fill="${pink}"/><path d="M82 40 L78 14 L62 28 Z" fill="${F}" ${st} stroke-linejoin="round"/><path d="M77.5 33 L75.5 20 L67 28 Z" fill="${pink}"/>
      <circle cx="60" cy="46" r="25" fill="${F}" ${st}/><ellipse cx="55.5" cy="57" rx="6" ry="4.6" fill="${L}"/><ellipse cx="64.5" cy="57" rx="6" ry="4.6" fill="${L}"/>${face}<path d="M57 52 L63 52 L60 55.5 Z" fill="${pink}"/>
      <path d="M47 56 L33 53 M47 59 L33 61 M73 56 L87 53 M73 59 L87 61" stroke="${ink}" stroke-opacity=".45" stroke-width="1.2" stroke-linecap="round"/>`;
  } else if (sp === "rabbit") {
    back = `<g class="pw-ears"><ellipse cx="50" cy="24" rx="7.5" ry="20" transform="rotate(-8 50 44)" fill="${F}" ${st}/><ellipse cx="50" cy="26" rx="3.6" ry="14" transform="rotate(-8 50 44)" fill="${pink}"/>
      <ellipse cx="70" cy="24" rx="7.5" ry="20" transform="rotate(8 70 44)" fill="${F}" ${st}/><ellipse cx="70" cy="26" rx="3.6" ry="14" transform="rotate(8 70 44)" fill="${pink}"/></g>`;
    body = `<ellipse cx="60" cy="97" rx="22" ry="17" fill="${F}" ${st}/><ellipse cx="60" cy="101" rx="12" ry="10" fill="${L}"/>${pb}<circle cx="81" cy="104" r="6.5" fill="#fff" ${st}/><ellipse cx="51" cy="112" rx="7" ry="4.5" fill="${L}" ${st}/><ellipse cx="69" cy="112" rx="7" ry="4.5" fill="${L}" ${st}/>`;
    head = `<circle cx="60" cy="53" r="22" fill="${F}" ${st}/><ellipse cx="56" cy="62" rx="5.5" ry="4.2" fill="${L}"/><ellipse cx="64" cy="62" rx="5.5" ry="4.2" fill="${L}"/>${face}<ellipse cx="60" cy="58.5" rx="3" ry="2.2" fill="${pink}"/>
      <rect x="57.4" y="66.2" width="2.4" height="3.4" rx=".6" fill="#fff" stroke="${O}" stroke-width=".6"/><rect x="60.2" y="66.2" width="2.4" height="3.4" rx=".6" fill="#fff" stroke="${O}" stroke-width=".6"/>`;
  } else if (sp === "bird") {
    back = `<path d="M53 103 v8 m0 0 l-3 3 m3 -3 l3 3 M67 103 v8 m0 0 l-3 3 m3 -3 l3 3" stroke="#f4a62a" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      <path d="M56 40 Q52 24 58 27 Q60 18 63 27 Q69 24 64 40 Z" fill="${D}" ${st} stroke-linejoin="round"/>
      <g class="pw-wing" style="transform-origin:80% 10%"><ellipse cx="32" cy="74" rx="9" ry="19" transform="rotate(14 32 74)" fill="${D}" ${st}/></g><g class="pw-wing r" style="transform-origin:20% 10%"><ellipse cx="88" cy="74" rx="9" ry="19" transform="rotate(-14 88 74)" fill="${D}" ${st}/></g>`;
    body = "";
    head = `<ellipse cx="60" cy="70" rx="29" ry="33" fill="${F}" ${st}/><ellipse cx="60" cy="83" rx="18" ry="18" fill="${L}"/>${pb}${face}<path d="M54 61 L66 61 L60 70 Z" fill="#ffb02e" stroke="#d9861a" stroke-width="1" stroke-linejoin="round"/>`;
  } else if (sp === "fish") {
    back = `<g class="pw-bub" fill="rgba(255,255,255,.35)" stroke="#fff" stroke-width="1.2"><circle cx="20" cy="44" r="4"/><circle cx="13" cy="30" r="2.6"/><circle cx="19" cy="19" r="1.8"/></g>`;
    head = `<g class="pw-fin" style="transform-origin:0% 50%"><path d="M84 66 L108 48 Q102 66 108 84 Z" fill="${D}" ${st} stroke-linejoin="round"/></g><path d="M44 48 Q58 30 76 46 Z" fill="${D}" ${st}/><path d="M52 86 Q60 96 68 86 Z" fill="${D}" ${st}/>
      <ellipse cx="58" cy="66" rx="31" ry="22" fill="${F}" ${st}/><ellipse cx="56" cy="75" rx="20" ry="8" fill="${L}" opacity=".8"/>${pb}<path d="M48 52 Q43 66 48 80" stroke="${D}" stroke-width="2" fill="none" stroke-linecap="round"/>${face}
      <path d="M27 70 Q30 73.5 33.5 71" stroke="${ink}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  } else if (sp === "horse") {
    back = `<path d="M42 78 Q40 104 36 120 L84 120 Q80 104 78 78 Z" fill="${F}" ${st}/>${pb}<path d="M74 28 Q92 52 85 100 L78 100 Q80 62 66 34 Z" fill="${D}" ${st} stroke-linejoin="round"/>`;
    head = `<path d="M45 26 L47 6 L56 21 Z" fill="${F}" ${st} stroke-linejoin="round"/><path d="M75 26 L73 6 L64 21 Z" fill="${F}" ${st} stroke-linejoin="round"/><path d="M48 21 L49 11 L53 19 Z M72 21 L71 11 L67 19 Z" fill="${pink}"/>
      <ellipse cx="60" cy="50" rx="21" ry="29" fill="${F}" ${st}/>${ph}<ellipse cx="60" cy="72" rx="16" ry="12" fill="${L}"/><path d="M52 22 Q57 34 60 29 Q63 35 68 22 Q60 15 52 22 Z" fill="${D}"/>
      ${eyes}${brows}${cheeks}${mouth}<ellipse cx="54.5" cy="73" rx="2" ry="3" fill="${ink}"/><ellipse cx="65.5" cy="73" rx="2" ry="3" fill="${ink}"/>`;
  } else if (sp === "reptile") {
    back = tail("M34 100 Q10 100 12 84 Q13 76 20 76", "100% 100%", 9);
    body = `<ellipse cx="38" cy="105" rx="6" ry="4" fill="${D}" ${st}/><ellipse cx="66" cy="106" rx="6" ry="4" fill="${D}" ${st}/><ellipse cx="52" cy="94" rx="26" ry="13" fill="${F}" ${st}/><ellipse cx="54" cy="100" rx="18" ry="5" fill="${L}"/>${pb}
      <path d="M34 82 l3 -5 l3 5 M44 81 l3 -5 l3 5 M54 81 l3 -5 l3 5 M64 82 l3 -5 l3 5" fill="${D}" stroke="${D}" stroke-width="1" stroke-linejoin="round"/>`;
    head = `<ellipse cx="84" cy="80" rx="19" ry="13" transform="rotate(-10 84 80)" fill="${F}" ${st}/>${face}<path d="M86 87 Q95 90 102 84" stroke="${ink}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      <g class="pw-tongue" style="transform-origin:0% 50%"><path d="M102 84 L110 84 M110 84 l3 -2.5 M110 84 l3 2.5" stroke="#ff5d7a" stroke-width="1.8" stroke-linecap="round" fill="none"/></g>`;
  } else {
    head = `<circle cx="39" cy="50" r="9" fill="${D}" ${st}/><circle cx="39" cy="50" r="4.8" fill="${pink}"/><circle cx="81" cy="50" r="9" fill="${D}" ${st}/><circle cx="81" cy="50" r="4.8" fill="${pink}"/>
      <ellipse cx="48" cy="109" rx="8" ry="4.5" fill="${L}" ${st}/><ellipse cx="72" cy="109" rx="8" ry="4.5" fill="${L}" ${st}/><ellipse cx="60" cy="80" rx="32" ry="30" fill="${F}" ${st}/><ellipse cx="60" cy="90" rx="20" ry="17" fill="${L}"/>${pb}
      ${face}<ellipse cx="60" cy="73" rx="3" ry="2.2" fill="${pink}"/><ellipse cx="52" cy="92" rx="5" ry="4" fill="${L}" ${st}/><ellipse cx="68" cy="92" rx="5" ry="4" fill="${L}" ${st}/>`;
  }
  return `<g class="pw-av pw-m-${mood} pw-s-${sp}"><g class="pw-bob">${back}${body}${neck}<g class="pw-head">${head}${hat}</g>${zzz}</g></g>`;
}
// The worlds (360 x 180, ground from ~146). Gradients carry a number so many pictures on one page never share an id.
function ptSceneSvg(scene) {
  const n = ++PT_WN, g = (a, b) => `<defs><linearGradient id="pwg${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="360" height="180" fill="url(#pwg${n})"/>`;
  const cloud = (x, y, s) => `<g fill="#fff" opacity=".92" transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="22" ry="9"/><ellipse cx="14" cy="-6" rx="14" ry="10"/><ellipse cx="-10" cy="-4" rx="11" ry="8"/></g>`;
  const sun = (x, y, r, c = "#ffd95e") => `<circle cx="${x}" cy="${y}" r="${r + 10}" fill="${c}" opacity=".28"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const flowers = (y, list) => list.map(([x, c], i) => `<g transform="translate(${x} ${y + (i % 3) * 5})"><path d="M0 0 v8" stroke="#4a9b45" stroke-width="1.6"/><circle r="3.2" fill="${c}"/><circle r="1.3" fill="#fff6c2"/></g>`).join("");
  if (scene === "home") return `${g("#ffeedd", "#ffd9bd")}<rect x="0" y="146" width="360" height="34" fill="#c98f5e"/><path d="M0 158 H360 M0 170 H360 M70 146 V158 M190 158 V170 M290 146 V158 M120 170 V180" stroke="#b07a4c" stroke-width="1.5"/>
    <rect x="36" y="28" width="96" height="78" rx="6" fill="#fff"/><rect x="42" y="34" width="84" height="66" rx="3" fill="#bfe6ff"/>${cloud(70, 60, .6)}<path d="M84 34 V100 M42 67 H126" stroke="#fff" stroke-width="4"/>
    <path d="M30 24 Q40 70 28 112 L22 112 L22 24 Z M138 24 Q128 70 140 112 L146 112 L146 24 Z" fill="#ff9c8a"/><rect x="18" y="20" width="132" height="6" rx="3" fill="#b07a4c"/>
    <rect x="232" y="34" width="62" height="46" rx="4" fill="#fff" stroke="#e0a458" stroke-width="4"/><path d="M263 66 c-10 -7 -14 -12 -9 -18 c4 -4 8 -2 9 2 c1 -4 5 -6 9 -2 c5 6 1 11 -9 18 Z" fill="#ff7d8a"/>
    <ellipse cx="190" cy="166" rx="128" ry="11" fill="#ff8a7a" opacity=".55"/><path d="M314 146 L322 120 L338 120 L346 146 Z" fill="#d9774b"/><path d="M330 120 Q318 96 306 92 Q326 96 330 112 Q334 90 350 84 Q338 100 332 120 Z" fill="#4caf50"/>`;
  if (scene === "beach") return `${g("#86d0ff", "#fff0d0")}${sun(302, 34, 20)}${cloud(80, 34, .9)}<rect x="0" y="108" width="360" height="40" fill="#3db5e6"/>
    <path d="M0 114 Q15 110 30 114 T60 114 T90 114 T120 114 T150 114 T180 114 T210 114 T240 114 T270 114 T300 114 T330 114 T360 114 M10 128 Q25 124 40 128 T70 128 M200 132 Q215 128 230 132 T260 132" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/>
    <path d="M0 146 Q90 138 180 146 T360 144 V180 H0 Z" fill="#f6d79a"/><path d="M300 92 L300 150" stroke="#8a5a3c" stroke-width="3"/><path d="M262 94 Q300 56 338 94 Z" fill="#ff5d4f"/><path d="M290 94 Q296 62 300 61 Q304 62 310 94 Z" fill="#fff"/>
    <path d="M64 162 l3 -7 l3 7 l7 1 l-5 5 l2 7 l-7 -4 l-7 4 l2 -7 l-5 -5 Z" fill="#ff9c6b"/><ellipse cx="236" cy="166" rx="7" ry="4" fill="#ffd0b8"/>`;
  if (scene === "forest") return `${g("#c8ecd2", "#f0fbf2")}${sun(300, 32, 16, "#fff2a8")}<ellipse cx="90" cy="150" rx="150" ry="40" fill="#9ad6a6"/><ellipse cx="300" cy="152" rx="130" ry="34" fill="#8fd19e"/>
    ${[[24, 150, 1.1, "#2f8f5b"], [62, 150, .8, "#3fa86b"], [272, 150, .9, "#3fa86b"], [322, 150, 1.25, "#2f8f5b"]].map(([x, y, s, c]) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-4" y="-14" width="8" height="14" fill="#8a5a3c"/><path d="M-26 -12 L0 -50 L26 -12 Z M-21 -32 L0 -68 L21 -32 Z M-15 -52 L0 -82 L15 -52 Z" fill="${c}"/></g>`).join("")}
    <rect x="0" y="146" width="360" height="34" fill="#6dbb6a"/><path d="M0 146 Q60 140 120 146 T240 146 T360 146" fill="none" stroke="#86cf6a" stroke-width="4"/>
    <g transform="translate(232 156)"><rect x="-3" y="-2" width="6" height="10" rx="2" fill="#fff4e0"/><path d="M-11 0 Q0 -16 11 0 Z" fill="#e63946"/><circle cx="-4" cy="-4" r="1.6" fill="#fff"/><circle cx="4" cy="-6" r="1.3" fill="#fff"/></g>`;
  if (scene === "meadow") return `${g("#aee0ff", "#f4fbff")}${sun(306, 36, 18)}${cloud(90, 40, .85)}${cloud(220, 26, .6)}<path d="M0 128 Q90 100 180 126 T360 118 V180 H0 Z" fill="#a8e494"/>
    <path d="M0 150 Q120 130 240 150 T360 146 V180 H0 Z" fill="#7fd26f"/>${flowers(150, [[20, "#ff8fab"], [44, "#ffd166"], [196, "#fff"], [230, "#ff8fab"], [262, "#ffd166"], [298, "#b48ad8"], [330, "#ff8fab"], [350, "#fff"]])}
    <g transform="translate(298 96)"><g class="pw-fly"><path d="M0 -5 Q-3 -11 -6 -12 M0 -5 Q3 -11 6 -12" stroke="#5a3a2c" stroke-width="1" fill="none" stroke-linecap="round"/><ellipse cx="-6.5" cy="-3" rx="7" ry="5" transform="rotate(-28 -6.5 -3)" fill="#ff8fab"/><ellipse cx="6.5" cy="-3" rx="7" ry="5" transform="rotate(28 6.5 -3)" fill="#ff8fab"/><ellipse cx="-5" cy="5" rx="4.6" ry="3.6" fill="#ffc2d4"/><ellipse cx="5" cy="5" rx="4.6" ry="3.6" fill="#ffc2d4"/><circle cx="-7" cy="-4" r="1.6" fill="#fff" opacity=".8"/><circle cx="7" cy="-4" r="1.6" fill="#fff" opacity=".8"/><ellipse cx="0" cy="1" rx="1.4" ry="6.5" fill="#5a3a2c"/></g></g>`;
  if (scene === "sky") return `${g("#9bd8ff", "#e6f7ff")}${sun(316, 30, 16)}${cloud(70, 40, 1.1)}${cloud(200, 70, .8)}${cloud(300, 104, .9)}
    <path d="M0 150 Q120 140 250 152 L262 158 Q120 154 0 164 Z" fill="#8a5a3c"/><path d="M200 146 Q214 128 230 136 M120 146 Q110 128 96 132" stroke="#8a5a3c" stroke-width="3" fill="none"/>
    ${[[96, 130], [230, 134], [150, 142], [40, 146], [260, 150]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="11" ry="6" transform="rotate(-20 ${x} ${y})" fill="#5cb85c"/>`).join("")}<circle cx="340" cy="176" r="34" fill="#5cb85c"/><circle cx="310" cy="184" r="26" fill="#4aa64d"/>`;
  if (scene === "sea") return `${g("#4cc2ee", "#0b5d8f")}<path d="M60 0 L90 0 L40 180 L20 180 Z M200 0 L222 0 L190 180 L172 180 Z" fill="#fff" opacity=".08"/>
    <path d="M0 162 Q90 152 180 162 T360 158 V180 H0 Z" fill="#f2d39b"/>${[[30, 1], [300, 1.2], [334, .8]].map(([x, s]) => `<g transform="translate(${x} 166) scale(${s})"><g class="pw-weed" style="transform-origin:50% 100%"><path d="M0 0 Q-10 -20 0 -40 Q10 -60 0 -80" stroke="#2fbf71" stroke-width="6" fill="none" stroke-linecap="round"/></g></g>`).join("")}
    <path d="M250 164 Q248 140 252 130 M250 150 Q240 142 238 132 M251 146 Q262 138 264 128" stroke="#ff7b7b" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="200" cy="168" rx="8" ry="4" fill="#d8b77e"/>
    <g fill="rgba(255,255,255,.3)" stroke="#fff" stroke-width="1"><circle cx="280" cy="60" r="4"/><circle cx="288" cy="40" r="2.6"/><circle cx="70" cy="90" r="3"/></g>`;
  if (scene === "desert") return `${g("#ffd49a", "#fff2d8")}${sun(292, 44, 26, "#ffb347")}<path d="M0 132 Q100 112 200 134 T360 128 V180 H0 Z" fill="#f3c37a"/><path d="M0 154 Q140 136 260 154 T360 150 V180 H0 Z" fill="#e8b062"/>
    <g transform="translate(306 150)" fill="#4caf50"><rect x="-7" y="-62" width="14" height="62" rx="7"/><rect x="-24" y="-44" width="11" height="26" rx="5.5"/><rect x="-24" y="-24" width="20" height="10" rx="5"/><rect x="13" y="-50" width="11" height="22" rx="5.5"/><rect x="4" y="-32" width="20" height="10" rx="5"/></g>
    <ellipse cx="60" cy="152" rx="20" ry="9" fill="#c9a27a"/><ellipse cx="54" cy="148" rx="8" ry="4" fill="#dbb994"/>`;
  if (scene === "night") return `${g("#1b2a5c", "#41539a")}<circle cx="300" cy="40" r="28" fill="#fff3c4" opacity=".15"/><circle cx="300" cy="40" r="18" fill="#fff3c4"/><circle cx="294" cy="36" r="3.5" fill="#f1e0a2"/><circle cx="305" cy="46" r="2.5" fill="#f1e0a2"/>
    <g class="pw-twinkle" fill="#fff">${[[40, 30, 1.6], [90, 54, 1.2], [140, 22, 1.8], [190, 48, 1.1], [230, 18, 1.4], [256, 70, 1], [340, 86, 1.3], [20, 80, 1.1], [120, 90, 1]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g>
    <path d="M0 132 Q100 110 200 134 T360 126 V180 H0 Z" fill="#2f5d50"/><path d="M0 152 Q140 136 260 154 T360 150 V180 H0 Z" fill="#264d43"/><g class="pw-twinkle b" fill="#ffe066"><circle cx="70" cy="128" r="2"/><circle cx="250" cy="120" r="1.8"/><circle cx="320" cy="140" r="2"/></g>`;
  // the backyard (default for dogs)
  return `${g("#8fd3ff", "#e8f7ff")}${sun(312, 36, 18)}${cloud(80, 34, .9)}${cloud(196, 22, .6)}<g fill="#fff6e8" stroke="#e8d3b5" stroke-width="1.2">${Array.from({ length: 17 }, (_, i) => `<path d="M${i * 22 + 2} 150 V112 L${i * 22 + 9} 104 L${i * 22 + 16} 112 V150 Z"/>`).join("")}<rect x="0" y="118" width="360" height="6"/><rect x="0" y="136" width="360" height="6"/></g>
    <rect x="276" y="96" width="12" height="54" fill="#9c6b3f"/><circle cx="282" cy="84" r="28" fill="#5cb85c"/><circle cx="262" cy="96" r="18" fill="#4aa64d"/><circle cx="304" cy="98" r="18" fill="#4aa64d"/>
    <rect x="0" y="146" width="360" height="34" fill="#86cf6a"/><path d="M0 146 Q60 141 120 146 T240 146 T360 146" fill="none" stroke="#9ad97c" stroke-width="4"/>${flowers(152, [[24, "#ff8fab"], [48, "#ffd166"], [200, "#fff"], [236, "#ff8fab"], [330, "#ffd166"]])}`;
}
// The whole picture: the world + the pet standing in it. at = where the pet stands (x of its middle); the cover leaves the middle for the photo.
function ptWorldSvg(p, at, still) {  // still = a picture to share: fixed size, nothing moves
  const W = ptWorld(p), sz = 132, x = Math.round(at - sz / 2), feet = W.scene === "sky" ? 156 : 172, y = Math.round(feet - sz * 112 / 120);
  return `<svg class="pw-svg${still ? "" : " pw-live"}" xmlns="http://www.w3.org/2000/svg"${still ? ' width="1920" height="1200"' : ""} viewBox="0 0 360 180" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${esc(p.name)} in the ${esc((PT_SCENES.find(s => s[0] === W.scene) || PT_SCENES[0])[2])}">
    ${ptSceneSvg(W.scene)}<svg x="${x}" y="${y}" width="${sz}" height="${sz}" viewBox="0 0 120 120" overflow="visible">${ptAvatarSvg(p, W)}</svg></svg>`;
}
const ptHHMM = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
const ptPad = t => (t || "").padStart(5, "0");
function ptWorldSay(p) {            // what the pet says today: its own day first, then its personality (one line a day, the same all day)
  const W = ptWorld(p), t = today(), b = ptNextBday(p), g = ptNextGotcha(p);
  if (b && b.days === 0) return "It's my birthday! 🎂";
  if (g && g.days === 0 && g.years > 0) return "Happy Gotcha Day to me! 🏡";
  if (b && b.days <= 7) return `My birthday is in ${ptPl(b.days, "day")}! 🎂`;
  const tasks = ptCareDue(t, p.id), open = tasks.filter(x => !x.done), now = ptHHMM(), [h, mi] = now.split(":").map(Number), soon = `${String(Math.min(23, h + 1)).padStart(2, "0")}:${String(mi).padStart(2, "0")}`;
  const x = open.find(o => !o.time || ptPad(o.time) <= soon);
  if (x) { const T = x.c.title, k = x.c.kind;
    return k === "feed" ? `${T}? I'm ready! 🍖` : k === "walk" ? `${T}? I'll get my leash! 🦮` : k === "play" ? `${T}? Let's go! 🎾` : k === "water" ? "Fresh water, please! 💧"
      : k === "groom" ? `${T}? Do I have to? 🛁` : k === "litter" ? "My space needs a clean-up! 🧹" : k === "habitat" ? "Time to tidy my home? 🏠" : k === "meds" ? `${T} - with a treat? 💊` : `Don't forget: ${T} ✨`; }
  if (tasks.length && !open.length) return "All my care is done today. Thank you! 💛";
  const L = (PT_MOODS.find(m => m[0] === W.mood) || PT_MOODS[0])[3], day = Math.floor(parseDay(t).getTime() / 864e5);
  return L[((day % L.length) + L.length) % L.length];
}
function ptWorldCover(p) {          // the top of a pet's page: its world, the pet in it, what it says, and the photo on top
  return `<div class="pw-cover"><div class="pw-stage">${ptWorldSvg(p, 56)}<p class="pw-say">${esc(ptWorldSay(p))}</p>
    <button class="pw-edit" data-pttab="world" aria-label="Make ${esc(p.name)}'s world">✏️ My World</button></div>${ptFace(p, "hero")}</div>`;
}
function ptWorldHtml() {            // the page where you make it: world, personality, colour, markings, what it wears; share it as a picture
  const p = ptCur(); if (!p || p.passed) return `${ptPicker("world")}<p class="pt-hint">${p ? `${esc(p.name)}'s story is kept on the Rainbow Bridge page. 🌈 ` : ""}Worlds are for the pets with you now.</p>`;
  const W = ptWorld(p), sp = PT_AV[p.species] ? p.species : "other", chip = (k, v, on, inner, label) => `<button class="${on ? "on" : ""}" data-ptw="${k}|${v}" aria-pressed="${on}"${label ? ` aria-label="${esc(label)}"` : ""}>${inner}</button>`;
  return `${ptPicker("world")}
    <div class="pw-stage pw-big">${ptWorldSvg(p, 180)}<p class="pw-say">${esc(ptWorldSay(p))}</p></div>
    <p class="pw-who"><b>${esc(p.name)}</b> · ${(PT_MOODS.find(m => m[0] === W.mood) || PT_MOODS[0]).slice(1, 3).join(" ")} · ${(PT_SCENES.find(s => s[0] === W.scene) || PT_SCENES[0]).slice(1, 3).join(" ")}</p>
    <h3 class="pt-studioh">World</h3><div class="pw-chips">${PT_SCENES.map(([k, i, l]) => chip("scene", k, W.scene === k, `<span aria-hidden="true">${i}</span>${l}`)).join("")}</div>
    <h3 class="pt-studioh">Personality</h3><div class="pw-chips">${PT_MOODS.map(([k, i, l]) => chip("mood", k, W.mood === k, `<span aria-hidden="true">${i}</span>${l}`)).join("")}</div>
    <h3 class="pt-studioh">${["fish", "bird", "reptile"].includes(sp) ? "Colour" : "Fur colour"}</h3><div class="pw-furs">${PT_FURS.map(([c, l]) => chip("fur", c, W.fur === c, `<i style="background:${c}"></i>`, l)).join("")}</div>
    <h3 class="pt-studioh">Markings</h3><div class="pw-chips">${PT_MARKS.map(([k, l]) => chip("mark", k, W.mark === k, sp === "horse" && k === "patch" ? "White blaze" : l)).join("")}</div>
    <h3 class="pt-studioh">What ${esc(p.name)} wears</h3><div class="pw-chips">${PT_ACCS.filter(([k]) => ptAccOk(sp, k)).map(([k, i, l]) => chip("acc", k, W.acc === k, `<span aria-hidden="true">${i}</span>${l}`)).join("")}</div>
    <button class="pt-cta" data-ptworldsave="1">📤 Share ${esc(p.name)}'s world</button>
    <p class="fine pt-adv">Drawn on this phone - nothing is uploaded unless you share it.${typeof ptsOn === "function" && ptsOn() ? " The Care Team's phones see the same world." : ""}</p>`;
}
async function ptWorldDraw(p) {     // a 1080 x 1350 picture: the world on top, the name, the personality and what the pet says
  const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d"), tone = ptTone(p), navy = "#1f2b5e", coral = "#e2483c", Wd = ptWorld(p), mood = PT_MOODS.find(m => m[0] === Wd.mood) || PT_MOODS[0];
  try { if (document.fonts && document.fonts.load) await Promise.race([Promise.all([document.fonts.load('700 80px "Fredoka"'), document.fonts.load('800 40px "Nunito"')]), new Promise(r => setTimeout(r, 700))]); } catch (e) { /* the phone's own font */ }
  const F = (w, s, f = "Fredoka") => `${w} ${s}px "${f}", "Nunito", "Segoe UI", Arial, sans-serif`;
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, ptMix(tone, "#ffffff", .35)); g.addColorStop(1, "#fff6ea"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const svg = ptWorldSvg(p, 180, true), url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  const im = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url; });
  x.save(); x.shadowColor = "rgba(31,43,94,.22)"; x.shadowBlur = 34; x.shadowOffsetY = 12; x.fillStyle = "#fff"; ptRR(x, 60, 70, 960, 600, 48); x.fill(); x.restore();
  x.save(); ptRR(x, 60, 70, 960, 600, 48); x.clip(); if (im) x.drawImage(im, 60, 70, 960, 600); x.restore(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  x.textAlign = "center"; x.textBaseline = "alphabetic"; x.fillStyle = navy; x.font = F(600, 56); x.fillText("Welcome to", 540, 790);
  let s = 104; const name = `${p.name}'s World`; x.font = F(700, s); while (x.measureText(name).width > 940 && s > 52) { s -= 4; x.font = F(700, s); }
  x.fillStyle = coral; x.fillText(name, 540, 790 + s + 6);
  const chip = `${mood[2]} · ${(PT_SCENES.find(z => z[0] === Wd.scene) || PT_SCENES[0])[2]}`; x.font = F(800, 40, "Nunito"); const cw = Math.min(x.measureText(chip).width + 70, 960), cy = 790 + s + 40;
  x.fillStyle = "rgba(255,255,255,.92)"; ptRR(x, 540 - cw / 2, cy, cw, 72, 36); x.fill(); x.fillStyle = navy; x.fillText(chip, 540, cy + 50, 900);
  x.font = F("italic 700", 46, "Nunito"); const L = ptLines(x, `"${ptWorldSay(p)}"`, 880, 2);
  x.fillStyle = navy; L.forEach((l, i) => x.fillText(l, 540, cy + 160 + i * 58));
  x.globalAlpha = .7; x.font = F(800, 30, "Nunito"); x.fillText("Made with Pet Hub 🐾", 540, H - 40); x.globalAlpha = 1;
  return c;
}
async function ptWorldSave() {
  const p = ptCur(); if (!p || p.passed) return;
  const c = await ptWorldDraw(p), blob = await new Promise(r => c.toBlob(r, "image/png")); if (!blob) { toast("Couldn't make the picture on this phone"); return; }
  const name = `${p.name}-world.png`.replace(/[^\w.-]+/g, "-").replace(/-+/g, "-"), file = typeof File !== "undefined" ? new File([blob], name, { type: "image/png" }) : null;
  if (file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: `${p.name}'s World` }); toast("🌍 Shared!"); return; }
    catch (e) { if (e && e.name === "AbortError") return; }
  }
  const a = document.createElement("a"), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  toast("🌍 Saved to your phone");
}

// ------------------------------------------------------------ taps
function ptClick(ds) {
  if (typeof MODE === "undefined" || MODE !== "pet") return false;
  if (typeof ptsClick === "function" && ptsClick(ds)) return true;    // 11/28 (Scott: "Yes, build it") - Care Team switch + "do it again?"
  if (ptbHas() && ptbClick(ds)) return true;                           // 12/16 petbook.js
  if (ds.ptshowclose) { ptShowClose(); return true; }
  if (ds.ptshow) { ptShow(ds.ptshow); return true; }
  // 11/28 (Scott: "just work your way through them") - lost-pet tag, sitter sheet, card studio
  if (ds.pttagsave) { const p = ptPet(ds.pttagsave); if (p) ptTagSave(p); return true; }
  if (ds.pttagprint) { const p = ptPet(ds.pttagprint); if (p) ptTagPrint(p); return true; }
  if (ds.ptsitprint) { ptSitPrint(); return true; }
  if (ds.ptsitshare) { ptSitShare(); return true; }
  if (ds.ptcardsave) { ptCardSave(); return true; }
  if (ds.ptbadgesave) { ptBadgeSave(); return true; }                 // 12/05 - Achievements & Adventures
  if (ds.ptworldsave) { ptWorldSave(); return true; }                 // 12/05 - My Pet's World: a choice is saved on the pet (the Care Team carries it)
  if (ds.ptw) { const p = ptCur(), [k, v] = String(ds.ptw).split("|");
    if (p && !p.passed) { const w = ptWorldClean({ ...(ptWorldClean(p.world) || {}), [k]: v }); if (w) { p.world = w; save(); } showPt(); render(); }
    return true; }
  if (ds.ptbadge) PT_BADGE = ds.ptbadge;                              // opening a badge to share: the tap goes on below
  if (ds.ptlookset) { try { if (ds.ptlookset === "night") localStorage.setItem(PT_LOOK_KEY, "night"); else localStorage.removeItem(PT_LOOK_KEY); } catch (e) { /* private mode */ }   // 12/11 Night look
    ptNavEnsure(); showPt(); toast(ptNight() ? "🌙 Night look on" : "☀️ Day look on"); return true; }
  if (ds.ptfav !== undefined) { PT_FORM = ds.ptfav ? "fav:" + ds.ptfav : ""; showPt(); return true; }                         // 12/11 a favorite's box opens / closes
  if (ds.ptig) { PT_IG = PT_IGRP.some(g => g[0] === ds.ptig) ? ds.ptig : "all"; showPt(); return true; }                      // 12/11 For <pet>: which ideas
  if (ds.ptidea) { const p = ptCur(); if (p && !p.passed && /^[a-z0-9-]{1,40}$/.test(ds.ptidea)) { const I = { ...(p.ideas || {}) }; if (I[ds.ptidea]) delete I[ds.ptidea]; else I[ds.ptidea] = today(); p.ideas = I; ptAboutClean(p); save(); } showPt(); return true; }
  if (ds.ptlook) { PT_CARD.look = ds.ptlook; showPt(); return true; }
  if (ds.ptcardkind && !ds.ptgo && !ds.pttab) { PT_CARD.kind = ds.ptcardkind; showPt(); return true; }
  if (ds.ptcardkind) { PT_CARD.kind = ds.ptcardkind; PT_CARD.look = ""; }      // opening the studio on that card: the tap goes on below
  if (ds.ptclose && !ds.ask && !ds.open) { hidePt(); render(); return true; }
  if (ds.ptclose) { hidePt(); return false; }           // Ask / ⚙ from More: close ours, let the engine open its own
  if (ds.ptback) { ptBack(); return true; }
  if (ds.ptpick) { pt().cur = ds.ptpick; save(); ptReset(); const go = ds.ptgo || "pet";
    if (PT_OPEN) showPt(go); else { PT_STACK = []; showPt(go); } ptNavEnsure(); return true; }
  if (ds.ptnew) { ptReset(); PT_EDIT = null; showPt("add"); return true; }
  if (ds.ptedit) { ptReset(); PT_EDIT = ds.ptedit; pt().cur = ds.ptedit; showPt("add"); return true; }
  if (ds.pttab) { if (ds.ptroot) PT_STACK = []; const f = ds.ptform || ""; ptReset(); PT_FORM = f;
    if (ds.ptmemnew === "1") { PT_MEMADD = true; PT_MEMKIND = ds.ptmemkind || ""; }   // 12/05 - "Add an adventure" opens the memory form on Adventure
    showPt(ds.pttab, !ds.ptroot); ptNavEnsure(); return true; }
  if (ds.ptform !== undefined) { PT_FORM = ds.ptform; showPt(); return true; }
  if (ds.ptmonth) { PT_MONTH += Number(ds.ptmonth) || 0; showPt(); return true; }
  if (ds.ptmemnew !== undefined) { PT_MEMADD = ds.ptmemnew === "1"; PT_MEMPIC = ""; PT_MEMKIND = ds.ptmemkind || ""; showPt(); return true; }
  if (ds.ptdone) { const P = pt(), day = ds.ptday || today(), k = ds.ptdone;
    if (typeof ptsDone === "function" && ptsDone(k, day)) return true;   // 11/28 (Scott: "Yes, build it") - Care Team on: shared, no doubles
    P.done[day] = P.done[day] || {};
    if (P.done[day][k]) delete P.done[day][k]; else P.done[day][k] = 1;
    ptTrim(); save(); if (PT_OPEN) showPt(); render(); if (P.done[day][k] && ptCareDue(day).every(x => x.done)) toast("🐾 Everyone's taken care of today!"); return true; }
  if (ds.ptdose && typeof ptsDose === "function" && ptsDose(ds.ptdose, ds.ptst || "")) return true;   // 11/28 (Scott: "Yes, build it") - Care Team on
  if (ds.ptdose) { const P = pt(), day = today(); P.doses[day] = P.doses[day] || {};
    const prev = P.doses[day][ds.ptdose] || "", m = P.meds.find(x => x.id === ds.ptdose.split("|")[0]), per = m ? Math.max(1, ptNum(m.per) || 1) : 1;
    if (ds.ptst) P.doses[day][ds.ptdose] = ds.ptst; else delete P.doses[day][ds.ptdose];
    if (m && m.left !== "" && m.left != null) {           // Given takes one off the count; Undo of a Given puts it back
      if (ds.ptst === "taken" && prev !== "taken") m.left = Math.max(0, ptNum(m.left) - per);
      else if (prev === "taken" && ds.ptst !== "taken") m.left = ptNum(m.left) + per; }
    ptTrim(); save(); if (PT_OPEN) showPt(); render(); return true; }
  if (ds.ptdel) { const [k, id] = ds.ptdel.split(":"), P = pt(); if (!Array.isArray(P[k])) return true;
    const x = P[k].find(y => y.id === id); if (!x) return true;
    if (x.photo) ptPhotoDel(x.photo);
    P[k] = P[k].filter(y => y.id !== id); save(); showPt(); render(); toast("Deleted"); return true; }
  if (ds.ptbridgeask) { const p = ptPet(ds.ptbridgeask); if (!p) return true;
    PT_MSG = ""; const el = document.querySelector("#ptSheet .pt-danger");
    if (el) el.innerHTML = `<form class="pt-form" data-ptbridge="${p.id}"><p class="pt-sub">We're so sorry. 💛 Pet Hub keeps ${esc(p.name)}'s photos and story in a quiet memorial page and stops the care reminders.</p>
      <label class="field">The day ${esc(p.name)} passed<input name="date" type="date" value="${today()}" max="${today()}" required></label><div class="pt-formbtns"><button class="pt-cta">Remember ${esc(p.name)}</button><button type="button" class="pt-ghost" data-ptedit="${p.id}">Cancel</button></div></form>`;
    return true; }
  if (ds.ptunbridge) { const p = ptPet(ds.ptunbridge); if (p) { p.passed = ""; save(); showPt("pet"); render(); } return true; }
  if (ds.ptremove) { const p = ptPet(ds.ptremove); if (!p) return true;
    if (PT_ARM !== "rm:" + p.id) { PT_ARM = "rm:" + p.id; showPt(); return true; }
    const P = pt(); [p.photo, ...["mems", "papers"].flatMap(k => P[k].filter(x => x.pet === p.id).map(x => x.photo))].forEach(ptPhotoDel);
    ["care", "meds", "shots", "visits", "weights", "mems", "papers", "journal", "walks", "costs", "supplies"].forEach(k => { P[k] = (Array.isArray(P[k]) ? P[k] : []).filter(x => x.pet !== p.id); }); if (P.walkOn && P.walkOn.pet === p.id) delete P.walkOn;
    delete P.badges[p.id]; delete P.tally.by[p.id];                   // 12/05 - its badges go with it
    P.pets = P.pets.filter(x => x.id !== p.id); P.cur = ""; ptReset(); save();
    if (!P.pets.length) { P.setup = false; hidePt(); render(); } else { PT_STACK = []; hidePt(); render(); }
    toast(`${p.name} removed`); return true; }
  return false;
}
// Ask and ⚙ Settings from More are the engine's own sheets, handled before ptClick: close ours first (capture phase) so theirs is on top.
if (typeof document !== "undefined") document.addEventListener("click", e => {
  if (typeof MODE === "undefined" || MODE !== "pet" || !e.target || !e.target.closest) return;
  const b = e.target.closest("[data-ptclose]"); if (b && (b.dataset.ask || b.dataset.open) && PT_OPEN) hidePt();
}, true);
// Keep only the last 45 days of ticks and doses (the history the screens show).
function ptTrim() { const P = pt(), cut = addDays(today(), -45); ptFold(P, cut); ["done", "doses"].forEach(k => Object.keys(P[k]).forEach(d => { if (d < cut) delete P[k][d]; })); }

// ------------------------------------------------------------ forms
function ptSubmit(f, data) {
  if (typeof MODE === "undefined" || MODE !== "pet") return false;
  const D = f.dataset, P = pt(), t = today();
  if (ptbHas() && ptbSubmit(f, data)) return true;                     // 12/16 petbook.js
  if (D.ptfavform) { const p = ptPet(D.ptid), k = D.ptfavform;                            // 12/11 Spoil My Pet: a favorite, typed; empty takes it off
    if (p && ptFavKeys(p).includes(k)) { const v = ptTxt(data.v, 40), F = { ...(p.favs || {}) }; if (v) F[k] = v; else delete F[k]; p.favs = F; ptAboutClean(p); save(); }
    PT_FORM = ""; showPt(); return true; }
  if (D.ptpetform) {
    if (PT_BUSY) return true;                                 // a second tap while the photo is still being kept: not a second pet
    const name = ptTxt(data.name, 30); if (!name) { PT_MSG = "Give your pet a name."; ptMsgShow(); return true; }
    const species = PT_SPECIES.some(s => s[0] === data.species) ? data.species : "other", old = D.ptid ? ptPet(D.ptid) : null;
    let bday = "", est = false;
    if (data.agehow === "est" && (data.ey !== "" || data.em !== "")) {
      const y = Math.max(0, Math.min(60, Math.floor(ptNum(data.ey)))), m = Math.max(0, Math.min(11, Math.floor(ptNum(data.em)))), A = old && old.est ? ptAge(old.bday) : null;
      // Unchanged years + months keep the date first worked out, so an edit never slides the age; a new estimate counts back from today.
      bday = A && A.y === y && A.m === m ? old.bday : ptIso(ptAddMonths(parseDay(t), -(y * 12 + m))); est = true; }
    else if (ptIsD(data.bday) && data.bday <= t) bday = data.bday;
    const vals = { name, species, breed: ptTxt(data.breed, 40), bday, est, gotcha: ptIsD(data.gotcha) && data.gotcha <= t ? data.gotcha : "", sex: ["m", "f"].includes(data.sex) ? data.sex : "",
      look: ptTxt(data.look, 40), color: PT_TONES.includes(data.color) ? data.color : PT_TONES[P.pets.length % PT_TONES.length] };
    if (data.about) { const al = ptTxt(data.allergy, 80);                                   // 12/11 Spoil My Pet: size, play style, allergies (all optional)
      Object.assign(vals, { size: PT_SIZES.some(x => x[0] === data.size) ? data.size : "", play: PT_PLAYS.some(x => x[0] === data.play) ? data.play : "", allergy: al, noAllergy: !al && !!data.noallergy }); }
    const finish = (photoId, memPhoto) => {
      PT_BUSY = false;
      let p = D.ptid ? ptPet(D.ptid) : null;
      if (p) { if (photoId && p.photo && p.photo !== photoId) ptPhotoDel(p.photo); Object.assign(p, vals, photoId ? { photo: photoId } : {}); ptAboutClean(p); }
      else { p = { id: uid(), ...vals, photo: photoId || "", added: t }; ptAboutClean(p); P.pets.push(p);
        if (data.starter) (PT_START[species] || PT_START.other).forEach(([kind, title, time]) => P.care.push({ id: uid(), pet: p.id, kind, title, every: "daily", times: [time], from: t }));
        // the memory keeps its OWN copy of the photo: deleting it never takes the profile photo, and a new profile photo never empties it
        if (memPhoto) P.mems.push({ id: uid(), pet: p.id, kind: p.gotcha ? "home" : "photo", title: p.gotcha ? "First Day Home" : `${p.name}'s first photo here`, date: p.gotcha || t, note: "", photo: memPhoto }); }
      if (D.ptpetform === "setup") { P.setup = true; if (data.owner !== undefined) S.name = ptTxt(data.owner, 30) || S.name || ""; }
      P.cur = p.id; const isNew = !D.ptid; PT_PENDING = ""; PT_EDIT = null; save();
      if (D.ptpetform === "setup") { render(); toast(`🐾 Welcome, ${p.name}!`); return; }
      PT_STACK = []; showPt("pet", false); render(); toast(isNew ? `🐾 ${p.name} joined the crew!` : "Saved ✓");
    };
    if (PT_PENDING && PT_PENDING.startsWith("data:")) { PT_BUSY = true; const pic = PT_PENDING;
      Promise.all([ptPhotoPut(pic), D.ptid ? "" : ptPhotoPut(pic)]).then(([a, b]) => finish(a, b), () => { PT_MSG = "Couldn't keep the photo on this phone (private browsing?). Saved without it."; finish("", ""); }); }
    else finish("", "");
    return true;
  }
  if (D.ptcare) {
    const title = ptTxt(data.title, 50) || ptCk(data.kind)[2], every = PT_EVERY.some(e => e[0] === data.every) ? data.every : "daily";
    P.care.push({ id: uid(), pet: D.ptcare, kind: PT_CARE.some(c => c[0] === data.kind) ? data.kind : "other", title, every, times: ptIsT(data.time) ? [data.time] : [],
      dow: Math.max(0, Math.min(6, Math.floor(ptNum(data.dow)))), dom: Math.max(1, Math.min(31, Math.floor(ptNum(data.dom)) || 1)), from: t });
    save(); showPt(); render(); toast(`🔁 ${title} added`); return true;
  }
  if (D.ptshot) { const name = ptTxt(data.name, 50); if (!name) return true;
    P.shots.push({ id: uid(), pet: D.ptshot, name, given: ptIsD(data.given) ? data.given : "", due: ptIsD(data.due) ? data.due : "" }); PT_FORM = ""; save(); showPt(); render(); toast("💉 Saved"); return true; }
  if (D.ptvisit) { if (!ptIsD(data.date)) return true;
    P.visits.push({ id: uid(), pet: D.ptvisit, date: data.date, time: ptIsT(data.time) ? data.time : "", vet: ptTxt(data.vet, 50), reason: ptTxt(data.reason, 60), notes: ptTxt(data.notes, 500), cost: ptTxt(data.cost, 15) });
    const p = ptPet(D.ptvisit); if (p && !p.vet && data.vet) p.vet = ptTxt(data.vet, 50);
    PT_FORM = ""; save(); showPt(); render(); toast("🩺 Saved"); return true; }
  if (D.ptmed) { const name = ptTxt(data.name, 50); if (!name) return true;
    P.meds.push({ id: uid(), pet: D.ptmed, name, dose: ptTxt(data.dose, 60), times: [data.t1, data.t2].filter(ptIsT).sort(), left: data.left === "" || data.left == null ? "" : Math.max(0, Math.floor(ptNum(data.left))), per: 1, start: t, end: ptIsD(data.end) ? data.end : "" });
    PT_FORM = ""; save(); showPt(); render(); toast("💊 Saved"); return true; }
  if (D.ptweight) { const lb = Math.round(ptNum(data.lb) * 10) / 10; if (!(lb > 0)) { PT_MSG = "Type the weight in pounds."; ptMsgShow(); return true; }
    P.weights.push({ id: uid(), pet: D.ptweight, date: ptIsD(data.date) ? data.date : t, lb }); PT_FORM = ""; save(); showPt(); render(); toast("⚖️ Saved"); return true; }
  if (D.ptpass) { const p = ptPet(D.ptpass); if (!p) return true;
    ["chip", "chipCo", "tag", "vet", "vetPh", "evet", "evetPh", "ins", "insNo"].forEach(k => { p[k] = ptTxt(data[k], 50); }); p.feed = ptTxt(data.feed, 500);
    save(); showPt(); toast("🛂 Passport saved"); return true; }
  if (D.ptmem) {
    if (PT_BUSY) return true;
    const kind = PT_MEMK.some(k => k[0] === data.kind) ? data.kind : "photo", date = ptIsD(data.date) && data.date <= t ? data.date : t, title = ptTxt(data.title, 60) || ptMk(kind)[2];
    const add = photo => { PT_BUSY = false; P.mems.push({ id: uid(), pet: D.ptmem, kind, title, date, note: ptTxt(data.note, 400), photo: photo || "" }); PT_MEMADD = false; PT_MEMPIC = ""; save(); showPt(); render(); toast("📸 Memory saved"); };
    if (PT_MEMPIC) { PT_BUSY = true; ptPhotoPut(PT_MEMPIC).then(add, () => { PT_MSG = "Couldn't keep the photo on this phone. Saved the memory without it."; add(""); }); } else add("");
    return true;
  }
  if (D.pttag) { if (!ptTagKeep(f)) return true; showPt(); toast("🏷️ Tag saved"); return true; }   // 11/28 (Scott: "just work your way through them") - lost-pet tag
  if (D.ptbridge) { const p = ptPet(D.ptbridge); if (!p || !ptIsD(data.date)) return true;
    p.passed = data.date; save(); PT_STACK = []; showPt("bridge", false); render(); return true; }
  return false;
}
// Photos picked: shrink on the phone, then show them in the form (saved with the form) or save straight away (papers).
if (typeof document !== "undefined") document.addEventListener("change", async e => {
  const el = e.target; if (typeof MODE === "undefined" || MODE !== "pet" || !el || !el.dataset) return;
  if (el.dataset.ptpapertype) { el.closest("form").dataset.type = el.value; return; }
  if (el.dataset.ptcardset) { const k = el.dataset.ptcardset; if (["hol", "d", "t", "w"].includes(k)) { PT_CARD[k] = ptTxt(el.value, 40); ptCardPaint(); } return; }   // 12/16 invitation + holiday card
  if (el.dataset.ptchange) {                                  // 12/11 Change Pet (the dropdown on a pet's page and on For <pet>)
    if (el.value === "+") { ptReset(); PT_EDIT = null; showPt("add"); return; }
    if (ptPet(el.value)) { pt().cur = el.value; save(); ptReset(); showPt(el.dataset.ptchange === "ideas" ? "ideas" : "pet", false); ptNavEnsure(); } return; }
  if (el.dataset.ptsitpet || el.dataset.ptsitopt) {          // 11/28 (Scott: "just work your way through them") - sitter sheet: which pets, vets, insurance
    if (el.dataset.ptsitpet) { if (el.checked) delete PT_SIT.off[el.dataset.ptsitpet]; else PT_SIT.off[el.dataset.ptsitpet] = 1; } else PT_SIT[el.dataset.ptsitopt] = el.checked;
    const pv = document.getElementById("ptSitPrev"); if (pv) { pv.innerHTML = ptSitSheetHtml(); ptPaint(pv); } return; }
  const pf = el.closest && el.closest("form[data-ptpetform]");
  if (pf && el.name === "agehow") { pf.classList.toggle("pt-est", el.value === "est"); return; }   // works without CSS :has() too
  if (pf && el.name === "species") { const n = pf.querySelector(".pt-startname"), face = pf.querySelector(".pt-photoin .pt-pic:not(.has) i");
    if (n) n.textContent = ptSp(el.value)[2].toLowerCase(); if (face) face.textContent = ptSp(el.value)[1]; return; }
  if (!el.files || !el.files[0] || el.id === "importFile") return;
  const file = el.files[0]; el.value = "";
  if (file.size > 30e6) { PT_MSG = "That photo is too big."; ptMsgShow(); return; }
  try {
    if (el.dataset.ptphoto) { PT_PENDING = await ptShrink(file, 900); const f = el.closest("form"), box = f && f.querySelector(".pt-photoin .pt-pic");
      if (box) { box.classList.add("has"); box.innerHTML = `<img src="${PT_PENDING}" alt="Chosen photo">`; } return; }
    if (el.dataset.ptmempic) { PT_MEMPIC = await ptShrink(file, 1400); const f = el.closest("form"), wrap = f && f.querySelector(".pt-photoin");
      if (wrap) { const old = wrap.querySelector(".pt-pic"); if (old) old.remove(); wrap.insertAdjacentHTML("afterbegin", `<span class="pt-pic pt-mempic has"><img src="${PT_MEMPIC}" alt="Chosen photo"></span>`); } return; }
    if (el.dataset.ptpaper) { const type = (el.closest("form") && el.closest("form").dataset.type) || "vacc", k = PT_PAPERS.find(x => x[0] === type) || PT_PAPERS[0];
      const id = await ptPhotoPut(await ptShrink(file, 1600)); pt().papers.unshift({ id: uid(), pet: el.dataset.ptpaper, type: k[0], title: `${k[2]} · ${ptDate(today())}`, date: today(), photo: id });
      save(); showPt(); toast("📄 Saved to the passport"); return; }
  } catch (er) { PT_MSG = "Couldn't read that photo here (private browsing?)."; ptMsgShow(); }
});

// 11/28 (Scott: "just work your way through them") - typing: the lost-pet tag follows its boxes, the card redraws with your line.
if (typeof document !== "undefined") document.addEventListener("input", e => {
  const el = e.target; if (typeof MODE === "undefined" || MODE !== "pet" || !el || !el.dataset) return;
  if (el.dataset.ptcardline) { PT_CARD.line = el.value; clearTimeout(PT_CARDT); PT_CARDT = setTimeout(ptCardPaint, 250); return; }
  const tf = el.closest && el.closest("form[data-pttag]"); if (tf) { clearTimeout(PT_TAGT); PT_TAGT = setTimeout(() => ptTagLive(tf), 350); }
});

// ------------------------------------------------------------ reminders, Life pulse, what Ask reads
// Reminders (⚙ → Reminders on; on the Play app they ring with the app closed): care with a time, medicine doses, a shot 7 days
// ahead and on the day, a vet visit the evening before and an hour before, birthdays and Gotcha Days (a week ahead and on the day).
function ptReminders(add, inWin) {
  if (!ptSet()) return;
  const t = today(), R = S.remind || {};
  [t, addDays(t, 1)].forEach(day => {
    ptCareDue(day).filter(x => x.time && !x.done).forEach(x => { const at = atMs(day, x.time);
      add(`ptc:${x.key}:${day}`, at + 60 * 60000, at, `${ptCk(x.c.kind)[1]} ${x.pet.name}: ${x.c.title}`, `${hm(x.time)} - tap ✓ in Pet Hub when it's done`); });
    ptDoses(day).filter(d => !d.st).forEach(d => { const at = atMs(day, d.time);
      add(`ptd:${d.k}:${day}`, at + 60 * 60000, at, `💊 ${d.pet.name}: ${d.m.name}`, `${hm(d.time)}${d.m.dose ? " · " + d.m.dose : ""} - tap Given in Pet Hub`); });
  });
  ptShotsDue().forEach(s => [7, 0].forEach(n => { const d = addDays(s.due, -n); const p = ptPet(s.pet);
    if (inWin(d)) add(`pts:${s.id}:${n}`, atMs(d, "23:59"), atMs(d, R.billHour || "09:00"), `💉 ${p.name}: ${s.name} ${n ? "due in a week" : "due today"}`, `Due ${ptDate(s.due)}${p.vet ? " · " + p.vet : ""}`); }));
  ptVisitsNext().forEach(v => { const p = ptPet(v.pet), st = atMs(v.date, v.time || "09:00"), eve = addDays(v.date, -1);
    if (inWin(eve)) add(`ptv:${v.id}:eve`, st, atMs(eve, "18:00"), `🩺 Tomorrow: ${p.name} at the vet`, `${v.time ? hm(v.time) : "Tomorrow"}${v.vet ? " · " + v.vet : ""}${v.reason ? " · " + v.reason : ""}`);
    if (v.time && inWin(v.date)) add(`ptv:${v.id}:soon`, st, st - 60 * 60000, `🩺 ${p.name}: vet at ${hm(v.time)}`, `${v.vet ? v.vet + " · " : ""}${v.reason || "Bring the vaccine record"}`); });
  ptLiving().forEach(p => { const b = ptNextBday(p), g = ptNextGotcha(p);
    if (b) [7, 0].forEach(n => { const d = addDays(b.date, -n); if (inWin(d)) add(`ptb:${p.id}:${b.date}:${n}`, atMs(d, "23:59"), atMs(d, "09:00"), n ? `🎂 ${p.name} turns ${b.turns} in a week` : `🎂 Happy birthday, ${p.name}! ${b.turns} today`, n ? "Treats, a toy or a party hat?" : "Add today's photo to the memories 📸"); });
    if (g && g.years > 0) [0].forEach(n => { const d = g.date; if (inWin(d)) add(`ptg:${p.id}:${d}`, atMs(d, "23:59"), atMs(d, "09:00"), `🏡 ${p.name}'s Gotcha Day`, `${ptPl(g.years, "year")} with your family today`); }); });
  if (ptbHas()) ptbReminders(add, inWin, atMs);                        // 12/16 supplies
}
function ptPulse(add) {
  if (typeof MODE === "undefined" || MODE !== "pet" || !ptSet()) return;
  ptNeeds().forEach(x => add(x.late ? 10 : 7, x.icon, `${x.text} - ${x.sub}`, null));
}
function ptContext() {
  if (!ptSet()) return {};
  const P = pt(), t = today();
  return { about: "This is the owner's own Pet Hub, typed by them on their phone. Never give veterinary advice, a diagnosis or dosing; for health questions say to ask the vet.",
    pets: P.pets.map(p => ({ name: p.name, species: ptSp(p.species)[2], breed: p.breed || undefined, sex: p.sex ? (p.sex === "f" ? "girl" : "boy") : undefined, born: p.bday ? (p.est ? "about " + p.bday.slice(0, 7) : p.bday) : undefined,
      age: ptAgeTxt(p, "long") || undefined, lifeStage: ptStage(p) || undefined, gotchaDay: p.gotcha || undefined, nextBirthday: (ptNextBday(p) || {}).date, passedAway: p.passed || undefined,
      vet: p.vet || undefined, microchipSaved: !!p.chip,
      careRoutine: ptOf(P.care, p.id).filter(c => !c.off).map(c => ({ what: c.title, how: ptEveryTxt(c), times: c.times })),
      careDoneToday: ptCareDue(t, p.id).map(x => ({ what: x.c.title, time: x.time || undefined, done: x.done })),
      medicines: ptOf(P.meds, p.id).filter(m => !m.off).map(m => ({ name: m.name, asTypedFromVet: m.dose || undefined, times: m.times, until: m.end || undefined })),
      shots: ptOf(P.shots, p.id).map(s => ({ name: s.name, given: s.given || undefined, due: s.due || undefined })),
      vetVisits: ptOf(P.visits, p.id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8).map(v => ({ date: v.date, reason: v.reason || undefined, vet: v.vet || undefined, notes: v.notes || undefined })),
      weightsLb: ptOf(P.weights, p.id).sort((a, b) => a.date.localeCompare(b.date)).slice(-12).map(w => ({ date: w.date, lb: w.lb })),
      memories: ptOf(P.mems, p.id).length })) };
}
