/* SAVE AS: triptiles.js · LOCATION: C:/MarvelApps/dayhub/triptiles.js
 * TRIP HUB NEW LOOK - "Atlas" (Scott 11/06: his own ChatGPT board, saved as docs/hub_improvement/triphub/SCOTT_BOARD_1_2026-11-06.webp,
 * then "Build it"). An explorer's atlas: parchment cards with brass edges, painted ridgelines and pines behind every screen, one
 * orange route line, painted icons (../triphub/art/, made on OpenArt for this look, no brands or people).
 *   HOME  = the compass logo, the My Trip card for the moment (days to go + Ready, travel day + leave time, Day n of N, welcome home),
 *           his 12 tiles (My Trip, Bookings, Today, Map, Packing, Trip Money, Spending, Fix My Trip, Hotel, Road Trip, Things to Do, Help),
 *           then Needs you and the big button one scroll down.
 *   TABS  = Home | Plan | Map | Money | More (the shell's own keys home / plan / explore / wallet / ai, as Cruise Hub's new look does).
 *   FULL SCREENS (a back arrow and a big title, no tab bar, the painting to the bottom edge, as on his board): Trip Timeline, Bookings,
 *           Things to Do, Trip Money. The pop-ups (a booking, a day, the hotel, the wrap-up, Fix my trip, Help) keep their own content in the look.
 * Every tile opens what Trip Hub already has (trip.js, shell.js, ui.js); nothing new is decided or stored here, it is only laid out.
 * Where his board's words would say more than the app does, the app's own words stay (Things to Do needs the AI; the map is the real map).
 * SWITCH: TT_ON is ON for everyone since 2026-11-10 (Scott "Yes, all of them"); it was false - customers keep the classic look. One phone previews it with ?look=tiles (kept on that phone, triphub.look);
 * the owner's phone (Scott Hub or the owner's OK on it) turns it on by itself, once. More -> Classic Look or ?look=classic turns it back.
 * Trip Hub only (MODE "trip"); Simple mode always wins. Loaded by ../triphub/index.html after shell.js (+ triptiles.css).
 * Hooks: shell.js homeHtml / shellHtml / paintTabs. #hero is hidden in this look, so ttNoticesHtml brings over the chips people must
 * not miss (new version, Install, Pro paused / ending, backup waiting).
 * DEPLOY ORDER: push dayhub first and let Pages publish, then triphub (the art, its page and its worker).
 * 12/11 MY ADVENTURE (Scott's 11/25 design, "Yes, build them"; docs/hub_improvement/new_looks_2026-11-25/TRIP_DESIGN_VS_BUILT_2026-12-11.md,
 * its "Buildable now" list, from the user's own data only - nothing looked up, nothing bought, no shops, prices or deals):
 *   HEADER   "by Marvel Corp" under the name, "Plan · Discover · Explore · Save" under it, a bell (Reminders) with a dot when one is due in a day.
 *   MY TRIP  before the trip: a round countdown (days to go) and Days / Hours / Minutes boxes (to the first leave time or booking on day 1,
 *            else the start of day 1), who's going (Split the Cost names or the number typed on the trip), a heart that saves the trip.
 *   HOME     under the tiles: Search my trips, My Itinerary at a Glance (the next days with bookings and drives), My Trip Planner (paid,
 *            hotel, check-in, documents, packing - a row only where the trip's own data can answer it), Explore Destinations (pictures that
 *            open the trip form with the place filled in: Cruise Hub's port paintings and Trip Hub's own road; nothing new drawn or bought).
 *   SCREENS  Favorites (hearted trips, bookings and ideas; heart anything below) and Search (the user's own trips, bookings, ideas, drives,
 *            lists and notes). More -> Favorites, Search, Night Look.
 *   NIGHT    a look a phone can pick (More, Settings -> Display, ?look=night): navy, glowing blue edges, gold. The Atlas day look stays the default.
 */
"use strict";

const TT_ON = true;                  // THE SWITCH: ON 2026-11-10 (Scott: "Yes, all of them") - everyone on Trip Hub gets the new look; More -> Classic Look (or ?look=classic) keeps the old one on that phone
const TT_KEY = "triphub.look";
(function ttFromLink() {             // ?look=tiles|classic|night (day = tiles) sets this phone's look, then leaves the address as it was
  try {
    const u = new URL(location.href), v0 = u.searchParams.get("look"), v = v0 === "day" ? "tiles" : v0;
    if (v !== "tiles" && v !== "classic" && v !== "night") return;
    localStorage.setItem(TT_KEY, v); u.searchParams.delete("look");
    history.replaceState(null, "", u.pathname + (u.search || "") + u.hash);
  } catch (e) { /* private mode: the link just doesn't stick */ }
})();
const ttPick = () => { try { return localStorage.getItem(TT_KEY); } catch (e) { return null; } };
// 12/11 NIGHT LOOK (his 11/25 design: dark navy, glowing blue, gold) - the same new look in night colours, picked per phone (triphub.look = "night").
// 12/26 (2.40) Light or dark: the Day look IS Trip Hub's light look and the Night look its dark. Match my phone, Light and Dark pick between
// them; Own look keeps the pick made here (Day Look / Night Look). A phone that picked Night before and never picked in Light or dark keeps it.
const ttNight = () => (typeof themeNightLook === "function" ? themeNightLook(ttPick() === "night") : ttPick() === "night");
// A phone that may flip the look by five taps (as Auto Hub's atOwnerish; Home Hub's review 11/06): it already picked a look, or it holds Scott Hub
// or the owner's OK. A customer's phone has none of these, so five taps there do nothing.
const ttOwnerish = () => { try { return !!ttPick() || !!localStorage.getItem("scotthub.k") || localStorage.getItem("dayhub.ownerok") === "1"; } catch (e) { return false; } };
// The owner's phone holds Scott Hub or the owner's OK, so it turns the new look on by itself, once. After that Classic Look and Simple Mode
// still stick. Customers have neither, so nothing changes for them.
let TT_OWNER_CHECKED = false;
function ttOwnerOnce() {
  if (TT_OWNER_CHECKED) return; TT_OWNER_CHECKED = true;
  try {
    if (localStorage.getItem("triphub.ownerlook") || !(localStorage.getItem("scotthub.k") || localStorage.getItem("dayhub.ownerok") === "1")) return;
    localStorage.setItem("triphub.ownerlook", "1"); localStorage.setItem(TT_KEY, "tiles");
    if (S.simple) { S.simple = false; saveLocal(); }
  } catch (e) { /* private mode */ }
}
function ttOn() {
  if (typeof MODE === "undefined" || MODE !== "trip") return false;
  ttOwnerOnce();
  return typeof shellOn === "function" && shellOn() && !S.simple && (TT_ON ? ttPick() !== "classic" : ttPick() === "tiles" || ttPick() === "night");
}

// ---- the five tabs (his board: Home, Plan, Map, Money, More) - line icons on the dark pine bar
const TT_SVG = p => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const TT_TABS = [
  ["home", TT_SVG('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>'), "Home"],
  ["plan", TT_SVG('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.8h6V4"/><path d="M8.5 11l2 2 4-4M8.5 17h7"/>'), "Plan"],
  ["explore", TT_SVG('<path d="M9 4L3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>'), "Map"],
  ["wallet", TT_SVG('<ellipse cx="12" cy="6.5" rx="7" ry="2.8"/><path d="M5 6.5v4c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-4"/><path d="M5 10.5v4c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-4"/>'), "Money"],
  ["ai", TT_SVG('<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>'), "More"],
];
const TT_TAB_NAME = { home: "Home", plan: "Plan", explore: "Map", wallet: "Money", ai: "More" };
// The compass logo (his board's brass compass with the orange needle).
const TT_LOGO = `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><radialGradient id="ttcg" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#fbf3dd"/><stop offset="1" stop-color="#e6d3a6"/></radialGradient></defs>
  <circle cx="24" cy="24" r="21" fill="#b8893b"/><circle cx="24" cy="24" r="18.2" fill="url(#ttcg)" stroke="#7a5a22" stroke-width="1"/>
  <g stroke="#7a5a22" stroke-width="1.4" stroke-linecap="round"><path d="M24 7.5v3M24 37.5v3M7.5 24h3M37.5 24h3"/></g>
  <path d="M24 9.5l4.2 14.5H19.8z" fill="#e8742a"/><path d="M24 38.5l-4.2-14.5h8.4z" fill="#3d5a6c"/><circle cx="24" cy="24" r="2.6" fill="#7a5a22"/></svg>`;
const TT_GEAR = TT_SVG('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>');
const TT_CHEV = `<span class="chev" aria-hidden="true">›</span>`;
// The painted icons: one picture each, cut from two icon sheets (../triphub/art/ic_*.webp). Decorative - every tile also has its words.
const TT_ICONS = ["backpack", "ticket", "calendar", "map", "bags", "coins", "wallet", "tools", "bed", "suv", "peak", "help",
  "journal", "weather", "folder", "clipboard", "hourglass", "ballot", "sparkle", "gear", "bell", "palette", "glasses", "tag"];
// 12/11: four icons drawn in code in the same painted manner (no new art made or bought): a heart, a magnifier, the moon and the sun.
const TT_SVGIC = {
  heart: `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="tthg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f58a5c"/><stop offset="1" stop-color="#c2361f"/></linearGradient></defs><path d="M32 55C20 46 7 36 7 22.5 7 14.5 13 9 20.5 9c5 0 9 2.800 11.500 7 2.500-4.200 6.500-7 11.500-7C51 9 57 14.500 57 22.500 57 36 44 46 32 55z" fill="url(#tthg)" stroke="#6e1c10" stroke-width="2.500"/><path d="M17 19c1.500-3 4-4.500 7-4.500" stroke="#ffe1cf" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
  search: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="27" cy="27" r="17" fill="#dff1f7" stroke="#8a6424" stroke-width="6"/><circle cx="27" cy="27" r="17" fill="none" stroke="#d9b062" stroke-width="2.500"/><path d="M19 22c2-4 5-6 9-6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M40 40l14 14" stroke="#5a3d12" stroke-width="9" stroke-linecap="round"/><path d="M40 40l14 14" stroke="#b8893b" stroke-width="5" stroke-linecap="round"/></svg>`,
  moon: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M41 8a24 24 0 1 0 15 38A20 20 0 0 1 41 8z" fill="#f7c948" stroke="#8a6424" stroke-width="2.500"/><circle cx="20" cy="17" r="2.400" fill="#f7c948"/><circle cx="13" cy="30" r="1.600" fill="#f7c948"/><path d="M50 19l1.300 3 3 1.300-3 1.300-1.300 3-1.300-3-3-1.300 3-1.300z" fill="#fde68a"/></svg>`,
  sun: `<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#e8742a" stroke-width="5" stroke-linecap="round"><path d="M32 5v8M32 51v8M5 32h8M51 32h8M12.900 12.900l5.700 5.700M45.400 45.400l5.700 5.700M12.900 51.100l5.700-5.700M45.400 18.600l5.700-5.700"/></g><circle cx="32" cy="32" r="13" fill="#f7c948" stroke="#b5561a" stroke-width="2.500"/></svg>`,
};
const ttIc = n => TT_SVGIC[n] ? `<span class="tt-svgic">${TT_SVGIC[n]}</span>` : `<img class="tt-icimg" src="art/ic_${n}.webp" alt="" width="64" height="64" decoding="async">`;
// The scenes. Fetched only on a phone with the new look on; going through the worker keeps them for a trip with no signal.
const TT_ART = ["home", "screen", "card", "parchment", "booking", "road", "lodge"];
let TT_ART_ASKED = false;
function ttPreloadArt() {
  if (TT_ART_ASKED) return; TT_ART_ASKED = true;
  TT_ICONS.forEach(n => fetch(`art/ic_${n}.webp`).catch(() => {}));      // the icons are part of the screen, whatever the picture setting
  if (S.photo !== false) TT_ART.forEach(n => fetch(`art/${n}.webp`).catch(() => {}));
}
const ttMoney = n => Number.isInteger(n) ? `$${n.toLocaleString("en-US")}` : money(n);   // whole dollars as on his board; cents only when there are cents
const ttPl = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const ttDates = tr => tr.start ? prettyDate(tr.start) + (tr.end && tr.end !== tr.start ? ` – ${prettyDate(tr.end)}` : "") : "";
const ttYmd = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));

// 12/11 (his design): the bell = Reminders (Settings), with a dot when a reminder is due in the next day; "by Marvel Corp" and his four words on Home.
const TT_BELL = TT_SVG('<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>');
function ttBellCount() {
  if (typeof reminderList !== "function") return 0;
  try { const now = Date.now(); return reminderList().filter(r => r && r.start >= now && r.start <= now + 864e5).length; } catch (e) { return 0; }
}
function ttTopHtml(home) {
  const n = ttBellCount();
  return `<div class="tt-top"><span class="tt-logo" aria-hidden="true">${TT_LOGO}</span>
    <div class="tt-brand"><b>Trip Hub</b>${home ? `<small class="tt-by">by Marvel Corp</small>` : `<small>${esc(TT_TAB_NAME[TAB] || "")}</small>`}${navigator.onLine === false ? ` <span class="offline-pill">🟠 Offline</span>` : ""}</div>
    <button class="tt-gear tt-bell" data-ttgo="reminders" aria-label="Reminders${n ? `, ${n} in the next day` : ""}">${TT_BELL}${n ? `<i class="tt-belldot" aria-hidden="true"></i>` : ""}</button><button class="tt-gear stm-hd" data-stm="1" aria-label="Share the Magic - share this app">✨</button><button class="tt-gear" data-ttgo="settings" aria-label="Settings">${TT_GEAR}</button></div>${home ? `<p class="tt-tag">Plan · Discover · Explore · Save</p>` : ""}`;
}
// The hidden hero's must-see chips (app.js heroHtml builds them; all of them for this one read, none folded behind "+N more").
function ttNoticesHtml() {
  const was = CHIPS_ALL; CHIPS_ALL = true; let html = "";
  try { html = heroHtml(); } finally { CHIPS_ALL = was; }
  const box = document.createElement("template"); box.innerHTML = html;
  const keep = [...box.content.querySelectorAll(".chips > [data-update], .chips > [data-install], .chips > [data-prolapse], .chips > [data-cloudask]" + (needTap().includes("sheet") ? ", .chips > [data-syncall]" : ""))];   // v2.12: and the sheet's "Tap to sync"
  return keep.length ? `<div class="tt-notices">${keep.map(c => c.outerHTML).join("")}</div>` : "";
}

// ---- the day the day-tools open on: today during the trip, else the first day
function ttFunDay(tr) {
  const end = tr.end || tr.start, during = !!tr.start && daysUntil(tr.start) <= 0 && daysUntil(end) >= 0;
  return during ? today() : tr.start;
}
// The next booking still ahead (today's not yet started, or a later day).
function ttNextBooking(tr) {
  const t = today(), now = nowT();
  return bookingsSorted(tr).find(b => ttYmd(b.day) && (b.day > t || (b.day === t && (!b.t || b.t >= now)))) || null;
}
// Travel day: the booking whose leave time is still ahead, with that time (trip.js leaveAt).
function ttLeaveNext(tr) {
  const t = today(), now = nowT();
  for (const b of bookingsSorted(tr)) {
    if (!ttYmd(b.day) || b.day < t || b.day > addDays(t, 1)) continue;
    const L = leaveAt(b); if (!L) continue;
    if (L.day > t || (L.day === t && L.t >= now)) return { b, L };
  }
  return null;
}

// 12/11 who's going (his design's "2 Travelers (Scott & Roxanne)"): the trip's Split the Cost names, else the number typed on the trip. Nothing saved = no line.
function ttTravelers(tr) {
  const names = (tr.split && Array.isArray(tr.split.people) ? tr.split.people : []).map(x => String(x || "").trim().slice(0, 40)).filter(Boolean);
  const n = Math.min(999, Math.max(Math.floor(Number(tr.travelers)) || 0, names.length));
  if (!n) return "";
  const shown = names.slice(0, 4), more = n - shown.length;
  const list = shown.length <= 1 ? shown.join("") : more > 0 ? shown.join(", ") : `${shown.slice(0, -1).join(", ")} & ${shown[shown.length - 1]}`;
  return ttPl(n, "traveler") + (list ? ` (${list}${more > 0 ? ` + ${more}` : ""})` : "");
}
const TT_PEOPLE = TT_SVG('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.6 2.7-6 6-6s6 2.4 6 6"/><circle cx="17" cy="9" r="2.6"/><path d="M15.6 14.2c3 .1 5.4 2.300 5.4 5.800"/>');
const ttWhoLine = tr => { const t = ttTravelers(tr); return t ? `<span class="tt-who"><span class="tt-whoic" aria-hidden="true">${TT_PEOPLE}</span>${esc(t)}</span>` : ""; };
// 12/11 the countdown to the moment the trip starts: the first leave time or booking time on day 1 (a leave time can fall the evening before), else
// the start of day 1. Days / hours / minutes of plain clock time - the round dial keeps the calendar's "days to go", as before.
function ttCountdown(tr) {
  if (!ttYmd(tr.start)) return null;
  const first = bookingsSorted(tr).find(b => b.day === tr.start && /^\d{2}:\d{2}$/.test(String(b.t || ""))), L = first ? leaveAt(first) : null;
  let at = atMs(tr.start, "00:00"), what = `till ${prettyDate(tr.start)}`;
  if (L) { at = atMs(L.day, L.t); what = `till you leave · ${hm(L.t)}`; }
  else if (first) { at = atMs(tr.start, first.t); what = `till ${bookKind(first).icon} ${hm(first.t)}`; }
  const ms = at - Date.now(); if (!(ms > 0)) return null;
  const m = Math.floor(ms / 60000);
  return { d: Math.floor(m / 1440), h: Math.floor((m % 1440) / 60), m: m % 60, what };
}
const ttCdHtml = c => `<span class="tt-cd" data-ttcd><span><b>${c.d}</b><small>${c.d === 1 ? "Day" : "Days"}</small></span><span><b>${c.h}</b><small>${c.h === 1 ? "Hour" : "Hours"}</small></span><span><b>${c.m}</b><small>Min</small></span><em>${esc(c.what)}</em></span>`;
// the round countdown (as Cruise Hub's, in brass and the route's orange): the days to go inside it
function ttDialHtml(n) {
  const lab = n === 1 ? "Day to go" : "Days to go", s = String(n);
  return `<span class="tt-big tt-dialbox"><span class="tt-dial" role="img" aria-label="${esc(`${s} ${lab}`)}"><svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="ttdialg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7c948"/><stop offset=".6" stop-color="#f08a3c"/><stop offset="1" stop-color="#c95a1a"/></linearGradient></defs>
      <circle class="tt-dialbg" cx="50" cy="50" r="44" fill="rgba(251,243,221,.86)" stroke="rgba(138,100,36,.25)" stroke-width="7"/><circle cx="50" cy="50" r="44" fill="none" stroke="url(#ttdialg)" stroke-width="7" stroke-linecap="round" stroke-dasharray="248 28.5" transform="rotate(108 50 50)"/>
      <path d="M50 1.500l4 8h-8z" fill="#8a6424"/></svg><span class="tt-dialt"><b class="${s.length > 2 ? "long" : ""}">${esc(s)}</b><small>${esc(lab)}</small></span></span></span>`;
}
const TT_HEART = on => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500C7.500 17 3 13.300 3 8.700 3 6 5.100 4 7.700 4c1.800 0 3.300.9 4.300 2.400C13 4.900 14.500 4 16.300 4 18.900 4 21 6 21 8.700c0 4.600-4.500 8.300-9 11.800z" fill="${on ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`;
const ttFavBtn = (key, on, label, cls) => `<button class="tt-heart${on ? " on" : ""}${cls ? " " + cls : ""}" data-ttfav="${esc(key)}" aria-pressed="${on}" aria-label="${esc(on ? `${label} is in Favorites - tap to take it out` : `Save ${label} to Favorites`)}">${TT_HEART(on)}</button>`;

// ---- MY TRIP: the card for the moment (his board: name, dates, the big number, the Ready bar)
function ttStageHtml(tr) {
  const head = sub => `<span class="tt-k">My Trip</span><span class="tt-name">${esc(tr.name || "My trip")}</span>${sub ? `<span class="tt-sub">${sub}</span>` : ""}`;
  const where = tr.port ? esc(placeName(tr.port)) : "";
  if (!tr.start) return `<button class="tt-stage tt-card" data-tripedit="${esc(tr.id)}"><span class="tt-cardtext">${head(where)}</span>
      <span class="tt-big"><b>📅</b><small>Add your dates</small></span></button>`;
  const R = readiness(tr), sd = daysUntil(tr.start), end = tr.end || tr.start, ed = daysUntil(end), dates = esc(ttDates(tr));
  if (ed < 0) return `<button class="tt-stage tt-card" data-wrapopen="1"><span class="tt-cardtext">${head(dates)}</span>
      <span class="tt-big tt-home"><b>🏠</b><small>Welcome home · see your wrap-up</small></span></button>`;
  const all = tripLen(tr), n = -sd + 1;
  let big, lab, extra = "";
  if (sd > 0) { big = sd; lab = sd === 1 ? "Day to go" : "Days to go"; }
  else if (sd === 0) { const lv = ttLeaveNext(tr), nb = lv ? lv.b : ttNextBooking(tr); big = "✈️"; lab = "Travel day";   // no leave time typed (or already past): still the next booking
    if (lv) extra = `<span class="tt-leave">Leave at ${esc(hm(lv.L.t))}${lv.L.day !== today() ? ` ${esc(dayName(lv.L.day))}` : ""}</span>`;
    if (nb && nb.day <= addDays(today(), 1)) extra += `<span class="tt-next">${esc(bookKind(nb).icon)} ${esc(bookTitle(nb))}${nb.day !== today() ? " · tomorrow" : ""}${nb.t ? ` · ${esc(hm(nb.t))}` : ""}</span>`; }
  else { big = n; lab = `Day ${n} of ${all}`; const nb = ttNextBooking(tr);   // the next booking today or tomorrow (the day itself is already the big number)
    if (nb && nb.day <= addDays(today(), 1)) extra = `<span class="tt-next">Next: ${esc(bookKind(nb).icon)} ${esc(bookTitle(nb))} · ${nb.day === today() ? "today" : "tomorrow"}${nb.t ? ` ${esc(hm(nb.t))}` : ""}</span>`; }
  const ready = sd > 0 ? `<button class="tt-ready" data-cd="open" aria-label="${R.pct}% ready to go - open the checklist"><span class="tt-readyt"><b>${R.pct}%</b> Ready to Go</span><span class="tt-bar"><i style="width:${R.pct}%"></i></span></button>` : "";
  const heart = myTrips().includes(tr) ? ttFavBtn(`t|${tr.id}`, tr.fav === true, tr.name || "this trip", "tt-cardheart") : "";   // a copy from the other Hub is shown, never changed
  if (sd > 0) { const cd = ttCountdown(tr);                                // 12/11: before the trip, the round countdown + Days / Hours / Minutes + who's going
    return `<div class="tt-stage tt-upc"><button class="tt-card" data-ttgo="timeline"><span class="tt-cardtext">${head(dates)}${ttWhoLine(tr)}${cd ? ttCdHtml(cd) : ""}</span>
      ${ttDialHtml(sd)}</button>${ready}${heart}</div>`; }   // the heart sits at the right end of the Ready row (CSS), clear of the countdown
  return `<div class="tt-stage"><button class="tt-card" data-ttgo="timeline"><span class="tt-cardtext">${head(dates)}${extra}</span>
      <span class="tt-big"><b>${esc(String(big))}</b><small>${esc(lab)}</small></span></button>${heart}</div>`;
}

// ---- the 12 tiles (his board, in his order). Each opens what Trip Hub already has; a tile that needs something first says so.
function ttTiles(tr) {
  const W = tripWallet(tr), [pd, pn] = typeof listFrac === "function" ? listFrac(tr, "packing") : [0, 0], nights = tr.start ? tripNights(tr) : 0;
  const books = tripBookings(tr), timed = books.some(b => b.day && b.t), hotels = bookingsSorted(tr).filter(b => b.kind === "hotel");
  const hotel = (typeof hotelNow === "function" && hotelNow(tr)) || hotels.find(b => !ttYmd(b.day) || (b.endDay || b.day) >= today()) || hotels[hotels.length - 1];   // tonight's, else the next stay, else the last
  const during = !!tr.start && daysUntil(tr.start) <= 0 && daysUntil(tr.end || tr.start) >= 0, spent = tripSpent(tr);
  const fix = typeof fixClashes === "function" ? fixClashes(tr).length : 0;
  return [
    ["backpack", "My Trip", 'data-ttgo="timeline"', nights ? ttPl(nights, "night") : ""],
    ["ticket", "Bookings", 'data-ttgo="bookings"', books.length ? `${books.length} booked` : ""],
    ["calendar", "Today", during ? `data-tlday="${esc(today())}"` : 'data-shellgo="plan" data-planview="today"', ""],
    ["map", "Map", 'data-shellgo="explore"', ""],
    ["bags", "Packing", 'data-shellgo="plan" data-planview="packing" data-triplistgo="packing"', pn ? `packed ${pd}/${pn}` : ""],
    ["coins", "Trip Money", 'data-shellgo="wallet"', W.total > 0 ? (W.left > 0 ? `${ttMoney(W.left)} left` : "paid ✓") : ""],
    ["wallet", "Spending", 'data-shellgo="wallet" data-triptabgo="onboard"', spent > 0 ? `${ttMoney(spent)} so far` : ""],
    ["tools", "Fix My Trip", timed ? 'data-fixopen="pick"' : 'data-ttgo="bookings"', fix ? `${ttPl(fix, "clash")}` : timed ? "" : "add a booking first", timed ? "" : "need"],
    ["bed", "Hotel", hotel ? `data-hotelopen="${esc(hotel.id)}"` : 'data-ttgo="bookings"', hotel ? "" : "add a hotel first", hotel ? "" : "need"],
    ["suv", "Road Trip", tr.start ? `data-ttgo="day:${esc(ttFunDay(tr))}:drive"` : 'data-tripedit="' + esc(tr.id) + '"', "breaks, food, fuel"],
    ["peak", "Things to Do", 'data-ttgo="things"', ""],
    ["help", "Help", 'data-help="home"', ""],
  ];
}
const ttTileHtml = t => `<button class="tt-tile${t[4] ? " " + t[4] : ""}" ${t[2]}><span class="tt-ic" aria-hidden="true">${ttIc(t[0])}</span><b>${esc(t[1])}</b>${t[3] ? `<small>${esc(t[3])}</small>` : ""}</button>`;

function ttHomeHtml() {
  const tr = curTrip();
  const hero = body => `<section class="tt-hero">${ttTopHtml(true)}${body}</section>`;
  if (!tr) return hero("") + ttNoticesHtml() + `<div class="tt-ways">${addTripHtml()}</div>` + ttDestHtml();   // no trip yet: the ways in (+ 12/11 where to)
  // Needs you = the old Home's RIGHT NOW rows; on the trip, NEXT closes the list (the old Home's rule: never a repeat of a row above).
  const bb = bigButton(tr), items = rightNow(tr), onTrip = daysUntil(tr.start || today()) <= 0 && !!tr.start, nxRaw = onTrip ? nextUp() : "";
  const nxWhat = (nxRaw.split(" — ")[1] || "").toLowerCase();
  const nx = nxWhat && items.some(r => String(r.text).toLowerCase().includes(nxWhat)) ? "" : nxRaw;
  const needs = items.length || nx ? `<section class="tt-needs">${items.length ? "<h4>Needs you</h4>" : ""}${items.map(x => `<button class="tt-need" ${x.act || ""}>${x.icon ? `<span aria-hidden="true">${x.icon}</span>` : ""}<span class="grow">${esc(x.text)}${x.sub ? `<small>${esc(x.sub)}</small>` : ""}</span><span class="chev" aria-hidden="true">›</span></button>`).join("")}
      ${nx ? `<div class="tt-nextup"><span>NEXT</span>${nx}</div>` : ""}</section>` : "";
  const phase = typeof phaseCardHtml === "function" ? phaseCardHtml(tr) : "";
  return hero(ttStageHtml(tr)) + ttNoticesHtml()
    + `<nav class="tt-grid tt-main" aria-label="Trip Hub">${ttTiles(tr).map(ttTileHtml).join("")}</nav>`
    + `<div class="tt-below"><button class="tt-big-btn" ${bb.act}>${esc(bb.label)}</button>${ttSearchRowHtml()}${phase ? `<div class="tt-phase">${phase}</div>` : ""}${needs}`
    + `${ttItinHtml(tr)}${ttPlannerHtml(tr)}${ttDestHtml()}</div>`;
}

// ---- MORE: everything that isn't one of the tiles, by when you need it. A trip-only tile shows only once there is a trip (no dead taps).
const ttPassOffered = () => switchOn("PRO_GATE") && !STORE_MODE;          // never in the Play app (no Pass wording outside ⚙ there)
function ttMoreHtml() {
  const tr = curTrip(), when = !!tr && !!tr.start, on = when && daysUntil(tr.end || tr.start) >= 0, started = when && daysUntil(tr.start) <= 0, fun = when ? ttFunDay(tr) : "";
  const wishes = tr && typeof tripWish === "function" ? tripWish(tr).length : 0, timed = !!tr && tripBookings(tr).some(b => b.day && b.t);
  const groups = [
    ["Before you go", [tr && ["bags", "Packing", 'data-shellgo="plan" data-planview="packing" data-triplistgo="packing"', ""],
      tr && ["folder", "Documents", 'data-shellgo="plan" data-triplistgo="docs"', ""],   // no planview: Packing would reset the list (shell.js planHtml)
      tr && when && ["clipboard", "Before You Go", 'data-cd="open"', "the ready checklist"],
      tr && when && daysUntil(tr.start) >= 0 && ["tag", "What Am I Forgetting?", 'data-forget="1"', ""],
      tr && ["ticket", "Bookings", 'data-ttgo="bookings"', ""], timed && ["tools", "Fix My Trip", 'data-fixopen="pick"', ""]]],
    ["On the trip", [tr && ["calendar", "My Day", 'data-shellgo="plan" data-planview="today"', ""], tr && ["backpack", "Trip Timeline", 'data-ttgo="timeline"', ""],
      typeof dmOpen === "function" && ["glasses", "Don't Miss It", 'data-dmopen="1"', "a map of places worth a stop"],   // v2.19 dontmiss.js (Scott 12/13 "Yes, build it")
      typeof nmOpen === "function" && ["map", "Near Me", 'data-nmopen="1"', "food, sights, rest areas, places to stay"],   // v2.42 nearme.js (Scott 12/27 "page buttons for homes resturants water falls ...")
      ["peak", "Things to Do", 'data-ttgo="things"', ""], ["weather", "Weather", 'data-ttgo="things:weather"', ""],
      on && ["hourglass", "Free Time", `data-ttgo="day:${esc(fun)}:free"`, ""],
      on && ["ballot", "Group Vote", wishes >= 2 ? `data-voteopen="${esc(tr.id)}"` : `data-ttgo="day:${esc(fun)}:free"`, wishes >= 2 ? "" : "add 2 ideas first"],
      tr && when && ["suv", "Road Trip", `data-ttgo="day:${esc(fun)}:drive"`, ""], tr && ["map", "Map", 'data-shellgo="explore"', ""],
      tr && ["journal", "Trip Diary", 'data-shellgo="plan" data-planview="diary"', ""],
      tr && ["clipboard", "Done & Seen", 'data-ttgo="seen"', "what you did and saw"],   // 12/26 Scott "a check list of things you have done sites you have seen"
      typeof pbOpen === "function" && ["sparkle", "Places I've Been", 'data-pbopen="1"', "where you went, ate, stayed - your stars"]]],   // 2.42 nearme.js (Scott 12/27 "track sites and places you went saw ate stayed whatever" + "and rate them")
    ["Money", [tr && ["coins", "Trip Money", 'data-shellgo="wallet"', ""], tr && ["wallet", "Spending", 'data-shellgo="wallet" data-triptabgo="onboard"', ""],
      tr && ["coins", "Split the Cost", `data-splitopen="${esc(tr.id)}"`, "who owes what"],
      tr && typeof exportMoney === "function" && ["clipboard", "Export the Money", `data-moneyexport="${esc(tr.id)}"`, "for a spreadsheet"]]],
    ["Coming home", [started && ["journal", "Trip Wrap-up", 'data-wrapopen="1"', "share or save it"]]],
    ["Tools", [tr && ["heart", "Favorites", 'data-ttgo="favs"', "what you saved"], ["search", "Search", 'data-ttgo="search"', "trips, bookings, notes"],   // 12/11
      ["calendar", "Calendar", 'data-bx="cal"', "every date"], ["journal", "Notes", 'data-bx="notes"', ""], ["tools", "Calculator", 'data-bx="calc"', ""]]],   // v1.73 basics.js
    ["This app", [["sparkle", "Ask Trip Hub", 'data-ask="open"', ""], ["bell", "Reminders", 'data-ttgo="reminders"', ""],
      ttPassOffered() && ["tag", proName(), 'data-ttgo="passsettings"', hubProState().word], ["gear", "Settings", 'data-ttgo="settings"', ""],
      ["glasses", "Simple Mode", 'data-ttgo="simple"', "big buttons"],
      ttNight() ? ["sun", "Day Look", 'data-ttgo="look:tiles"', "parchment + pine"] : ["moon", "Night Look", 'data-ttgo="look:night"', "navy + gold"],   // 12/11
      ["palette", "Classic Look", 'data-ttgo="classic"', "the old screen"]]]];
  return groups.map(([h, T]) => { const t = T.filter(Boolean);
      return t.length ? `<h4 class="tt-more-h">${esc(h)}</h4><nav class="tt-grid tt-more" aria-label="${esc(h)}">${t.map(ttTileHtml).join("")}</nav>` : ""; }).join("")
    + (tr && typeof prefsCardHtml === "function" ? prefsCardHtml() : "")
    + (typeof aiTabHtml === "function" ? aiTabHtml() : "");
}

// ================================================================ 12/11 MY ADVENTURE: the blocks under the tiles, Favorites, Search
const TT_GLANCEIC = { itin: TT_SVG('<path d="M12 21s-6-5.4-6-11a6 6 0 0 1 12 0c0 5.600-6 11-6 11z"/><circle cx="12" cy="10" r="2.300"/>'),
  plan: TT_SVG('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M8.5 11l2 2 4-4M8.5 17h7"/>'), dest: TT_SVG('<circle cx="12" cy="12" r="9"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/>'),
  search: TT_SVG('<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>') };
// The search row on Home: it opens the Search screen (the box is there, so typing never fights a redraw of Home).
const ttSearchRowHtml = () => `<button class="tt-searchrow" data-ttgo="search"><span class="tt-searchic" aria-hidden="true">${TT_GLANCEIC.search}</span><span class="grow">Search my trips, bookings &amp; notes</span></button>`;

// MY ITINERARY AT A GLANCE (his design): the next four days of the trip that have something on them - its bookings, leave times and drives,
// the day's own list (trip.js bookingItems / driveItems). A row opens that day; "Full itinerary" opens the Trip Timeline. Gone once the trip ends.
function ttItinHtml(tr) {
  if (!ttYmd(tr.start) || daysUntil(tr.end || tr.start) < 0) return "";
  const end = ttYmd(tr.end) && tr.end >= tr.start ? tr.end : tr.start, days = [];
  for (let d = tr.start > today() ? tr.start : today(), i = 0; d <= end && i < 120 && days.length < 4; d = addDays(d, 1), i++) {
    const it = bookingItems(tr, d).concat(typeof driveItems === "function" ? driveItems(tr, d) : []).sort((a, b) => String(a.t || "99").localeCompare(String(b.t || "99")));
    if (it.length) days.push([d, it]);
  }
  if (!days.length) return "";
  const wk = d => parseDay(d).toLocaleDateString([], { weekday: "short" });
  const line = x => `<span class="tt-itline">${esc(x.icon || "")} ${x.t ? `${esc(hm(x.t))} ` : ""}${esc(x.title)}</span>`;
  return `<section class="tt-glance tt-itin" aria-label="My Itinerary at a Glance"><h4><span class="tt-gic" aria-hidden="true">${TT_GLANCEIC.itin}</span>My Itinerary at a Glance</h4>
    ${days.map(([d, it]) => `<button class="tt-itrow" data-tlday="${esc(d)}"><span class="tt-itday"><b>${esc(wk(d))}</b><small>${esc(prettyDate(d))}</small></span><span class="grow">${it.slice(0, 2).map(line).join("")}${it.length > 2 ? `<small>+${it.length - 2} more</small>` : ""}</span>${TT_CHEV}</button>`).join("")}
    <button class="tt-glancebtn" data-ttgo="timeline">Full itinerary ${TT_CHEV}</button></section>`;
}

// MY TRIP PLANNER (his design's checklist, Cruise Hub's 12/03 rows made trip-shaped): a row only where the trip's own data can answer it, a tick
// only when that data says done. Paid = the payments cover the trip's price. Hotel = a hotel in Bookings (a trip with nights). Check-in = a check-in
// item on Documents / Before you go. Documents = every item ticked and no saved ID running out before the trip. Packing = x of y packed.
// Each row opens where it's fixed. Shown until the trip starts.
const ttIsCheckin = t => /\bcheck[\s-]?in\b/i.test(t) && /\b(online|app|boarding pass)\b/i.test(t) && !/\b(luggage|tags?)\b/i.test(t);
function ttPlannerRows(tr) {
  ensureLists(tr);
  const L = tr.lists || {}, rows = [], listGo = k => `data-shellgo="plan" ${k === "packing" ? 'data-planview="packing" ' : ""}data-triplistgo="${k}"`, arr = k => Array.isArray(L[k]) ? L[k] : [];
  if (Number(tr.total) > 0) { const left = tripLeft(tr) || 0;
    rows.push({ k: "paid", label: "Trip paid", done: left <= 0, sub: left > 0 ? `${ttMoney(left)} left of ${ttMoney(Number(tr.total))}` : "", act: 'data-shellgo="wallet"' }); }
  if (tr.start && tripNights(tr) > 0 && !(typeof isCruise === "function" && isCruise(tr))) { const h = bookingsSorted(tr).find(b => b.kind === "hotel");   // a cruise sleeps on the ship
    rows.push({ k: "hotel", label: "Hotel booked", done: !!h, sub: h ? "" : "Not in Bookings yet", act: h ? `data-hotelopen="${esc(h.id)}"` : 'data-ttgo="bookings"' }); }
  const ci = ["docs", "before"].flatMap(k => arr(k).filter(i => i && ttIsCheckin(String(i.text || ""))).map(i => ({ k, i })));
  if (ci.length) rows.push({ k: "checkin", label: "Online check-in", done: ci.some(x => x.i.done), sub: "", act: listGo((ci.find(x => !x.i.done) || ci[0]).k) });
  const Dl = arr("docs").filter(i => i && i.text);
  if (Dl.length) { const d = Dl.filter(i => i.done).length, bad = typeof idDocs === "function" && typeof docCheck === "function" && tr.start ? idDocs().filter(x => x.exp && docCheck(tr, x).level === "bad") : [];
    rows.push({ k: "docs", label: "Documents ready", done: d === Dl.length && !bad.length,
      sub: bad.length ? "An ID runs out before the trip" : d < Dl.length ? `${d} of ${Dl.length} ready` : "", act: bad.length ? 'data-help="docs"' : listGo("docs") }); }
  const P = arr("packing").filter(i => i && i.text);
  if (P.length) { const d = P.filter(i => i.done).length;
    rows.push({ k: "packing", label: "Packing list", done: d === P.length, sub: d < P.length ? `${d} of ${P.length} packed` : "", act: listGo("packing") }); }
  return rows;
}
function ttPlannerHtml(tr) {
  if (!tr.start || daysUntil(tr.start) < 0) return "";
  const rows = ttPlannerRows(tr); if (!rows.length) return "";
  const n = rows.filter(r => r.done).length;
  return `<section class="tt-glance tt-plan" aria-label="My Trip Planner"><h4><span class="tt-gic" aria-hidden="true">${TT_GLANCEIC.plan}</span>My Trip Planner<small>${n} of ${rows.length} done</small></h4>
    ${rows.map(r => `<button class="tt-planrow${r.done ? " done" : ""}" data-plan="${r.k}" ${r.act}><span class="tt-box${r.done ? " on" : ""}" role="img" aria-label="${r.done ? "Done" : "Not done yet"}">${r.done ? "✓" : ""}</span><span class="grow"><b>${esc(r.label)}</b>${r.sub ? `<small>${esc(r.sub)}</small>` : ""}</span>${TT_CHEV}</button>`).join("")}</section>`;
}

// EXPLORE DESTINATIONS (his design's picture strip). A picture opens "Enter my trip" with the place filled in - nothing is looked up or sold.
// Pictures: Cruise Hub's painted ports (../cruisehub/art, as Family Hub borrows its art) and Trip Hub's own road. ⚙ Real photo off = no pictures.
const TT_DEST = [["caribbean", "Caribbean", "../cruisehub/art/port_island.webp"], ["mexico", "Mexico", "../cruisehub/art/port_ruins.webp"],
  ["alaska", "Alaska", "../cruisehub/art/port_alaska.webp"], ["europe", "Europe", "../cruisehub/art/port_europe.webp"],
  ["usa", "USA Road Trips", "art/road.webp"], ["bahamas", "Bahamas", "../cruisehub/art/port_beach.webp"]];
function ttDestHtml() {
  const pic = S.photo !== false;
  return `<section class="tt-glance tt-dest" aria-label="Explore Destinations"><h4><span class="tt-gic" aria-hidden="true">${TT_GLANCEIC.dest}</span>Explore Destinations</h4>
    ${typeof dmEntryHtml === "function" ? dmEntryHtml() : ""}
    <nav class="tt-destgrid" aria-label="Start a trip to">${TT_DEST.map(([k, l, src]) => `<button class="tt-desttile${pic ? "" : " noimg"}" data-ttdest="${k}">${pic ? `<img src="${src}" alt="" loading="lazy" width="200" height="150">` : ""}<b>${esc(l)}</b></button>`).join("")}</nav>
    <p class="tt-destnote">Tap one to start a trip there - you add the dates and the rest.</p></section>`;
}
function ttDestGo(k) {
  const D = TT_DEST.find(x => x[0] === k); if (!D || typeof openQA !== "function") return;
  TRIP_EDIT = null; openQA("trip");
  const f = document.getElementById("qaForm"); if (!f) return;
  const set = (n, v) => { const el = f.querySelector(`[name="${n}"]`); if (el) el.value = v; };
  set("tname", k === "usa" ? "USA road trip" : `${D[1]} trip`); set("port", k === "usa" ? "" : D[1]);
  // The weather and the map look the place up by name, and a region ("Mexico") can land on the wrong town: the place box gets the focus with
  // its words selected, so the first letter typed replaces them, and a line under it asks for the town (reviewer 12/11).
  const port = f.querySelector('[name="port"]'), old = f.querySelector(".tt-desthint"); if (old) old.remove();
  if (port) { const hint = document.createElement("p"); hint.className = "fine tt-desthint";
    hint.textContent = k === "usa" ? "Type where you're headed - a city or a park - so the weather and the map can find it."
      : `Type the town or port in ${D[1]} you're going to (it can stay "${D[1]}"), so the weather and the map find the right place.`;
    (port.closest("label") || port).insertAdjacentElement("afterend", hint); }
  setTimeout(() => { if (port) { port.focus(); try { port.select(); } catch (e) {} } }, 80);
}

// FAVORITES (his design's heart): a trip, a booking or an idea ("We'd like to do") the user hearts - fav: true on the thing itself, so it
// travels with the trip (backup, sync). Saved first (from every trip), then what can be hearted: this trip, its bookings, its ideas, the other trips.
function ttFavFind(key) {
  const [k, tid, xid] = String(key || "").split("|"), tr = myTrips().find(t => t.id === tid); if (!tr) return null;
  return k === "t" ? tr : k === "b" ? tripBookings(tr).find(b => b && b.id === xid) || null : k === "w" ? tripWish(tr).find(w => w && w.id === xid) || null : null;
}
function ttFavRows() {
  const rows = [], cur = curTrip();
  myTrips().forEach(tr => {
    const name = String(tr.name || "My trip"), where = tr.port ? (typeof placeName === "function" ? placeName(tr.port) : String(tr.port)) : "";
    rows.push({ key: `t|${tr.id}`, on: tr.fav === true, mine: tr === cur, grp: tr === cur ? 0 : 3, label: name, t: `🧳 ${name}`, s: [where, ttDates(tr)].filter(Boolean).join(" · "), go: `data-ttgo="trip:${esc(tr.id)}"` });
    tripBookings(tr).forEach(b => { if (!b || !b.id) return;
      rows.push({ key: `b|${tr.id}|${b.id}`, on: b.fav === true, mine: tr === cur, grp: 1, label: bookTitle(b), t: `${bookKind(b).icon} ${bookTitle(b)}`, s: [ttYmd(b.day) ? prettyDate(b.day) : "", tr === cur ? "" : name].filter(Boolean).join(" · "), go: `data-bkopen="${esc(b.id)}"` }); });
    tripWish(tr).forEach(w => { if (!w || !w.id) return;
      rows.push({ key: `w|${tr.id}|${w.id}`, on: w.fav === true, mine: tr === cur, grp: 2, label: String(w.title || "Idea"), t: `💡 ${String(w.title || "Idea")}`, s: [String(w.where || ""), tr === cur ? "" : name].filter(Boolean).join(" · "), go: `data-ttgo="idea:${esc(tr.id)}"` }); });
  });
  return rows;
}
function ttFavsHtml() {
  const rows = ttFavRows(), saved = rows.filter(r => r.on), cur = curTrip();
  const row = r => `<div class="tt-favrow"><button class="tt-favopen" ${r.go}><span class="grow"><b>${esc(r.t)}</b>${r.s ? `<small>${esc(r.s)}</small>` : ""}</span></button>${ttFavBtn(r.key, r.on, r.label)}</div>`;
  const add = [[`${cur ? esc(cur.name || "This trip") : "This trip"}`, rows.filter(r => !r.on && r.mine && r.grp === 0)], ["Its bookings", rows.filter(r => !r.on && r.mine && r.grp === 1)],
    ["Your ideas", rows.filter(r => !r.on && r.mine && r.grp === 2)], ["Other trips", rows.filter(r => !r.on && !r.mine && r.grp === 3)]].filter(([, R]) => R.length);
  return `<div class="tt-screen">${ttBackHtml("Favorites", "heart")}
    <section class="tt-glance tt-favs"><h4><span class="tt-gic tt-gheart" aria-hidden="true">${TT_HEART(true)}</span>Saved<small>${saved.length}</small></h4>
      ${saved.length ? saved.map(row).join("") : `<p class="tt-favempty">Nothing saved yet. Tap ♡ on anything below, or on your trip card on Home.</p>`}</section>
    ${add.length ? `<section class="tt-glance tt-favs"><h4>Heart what you love</h4>${add.map(([h, R]) => `<h5>${h}</h5>${R.map(row).join("")}`).join("")}</section>` : ""}
    <div class="tt-artgap" aria-hidden="true"></div></div>`;
}

// DONE & SEEN (Scott 12/26: "also on trip hub a check list of things you have done sites you have seen page"). One checklist per trip of
// what there is to do and see: the trip's own Fun Finder picks, its ideas ("We'd like to do"), its tickets, tours and dinners, and the places
// the traveler adds here (tr.sights = [{ id, title, where }]). A tick stamps the day on the thing itself (seenOn: "YYYY-MM-DD", as a heart's
// fav: it travels with the trip, backup and sync). Below: what's done on this trip, newest first, then every other trip's ticks - the places
// you've seen. Nothing is looked up. Lists keep their own done: true; seenOn is only this page's.
const TT_SEEN_KINDS = ["ticket", "dinner", "excursion"];
const ttSights = tr => (tr && Array.isArray(tr.sights) ? tr.sights : []);
const ttSeenDay = o => (o && ttYmd(o.seenOn) ? o.seenOn : "");
function ttSeenRows(tr) {
  const rows = [], when = d => (ttYmd(d) ? prettyDate(d) : "");
  tripFun(tr).forEach(f => { if (f && f.id && f.title) rows.push({ key: `f|${tr.id}|${f.id}`, o: f, label: String(f.title), ic: "❤️", s: [f.where, when(f.day)] }); });
  tripBookings(tr).forEach(b => { if (b && b.id && TT_SEEN_KINDS.includes(b.kind)) rows.push({ key: `b|${tr.id}|${b.id}`, o: b, label: bookTitle(b), ic: bookKind(b).icon, s: [when(b.day)] }); });
  tripWish(tr).forEach(w => { if (w && w.id && w.title) rows.push({ key: `w|${tr.id}|${w.id}`, o: w, label: String(w.title), ic: "💡", s: [w.where] }); });
  ttSights(tr).forEach(x => { if (x && x.id && x.title) rows.push({ key: `s|${tr.id}|${x.id}`, o: x, label: String(x.title), ic: "📍", s: [x.where], own: true }); });
  return rows.map(r => ({ ...r, day: ttSeenDay(r.o), s: r.s.map(v => String(v || "").trim()).filter(Boolean).join(" · ") }));
}
function ttSeenFind(key) {
  const [k, tid, xid] = String(key || "").split("|"), tr = myTrips().find(t => t.id === tid); if (!tr) return null;
  const L = k === "f" ? tripFun(tr) : k === "b" ? tripBookings(tr) : k === "w" ? tripWish(tr) : k === "s" ? ttSights(tr) : [];
  return L.find(x => x && x.id === xid) || null;
}
const ttSeenDate = d => parseDay(d).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
function ttSeenHtml() {
  const tr = curTrip(), name = String((tr && tr.name) || "This trip"), R = tr ? ttSeenRows(tr) : [];
  const todo = R.filter(r => !r.day), done = R.filter(r => r.day).sort((a, b) => b.day.localeCompare(a.day));
  const started = !!tr && ttYmd(tr.start) && daysUntil(tr.start) <= 0;
  const tick = r => `<button class="tt-tick${r.day ? " on" : ""}" data-ttseen="${esc(r.key)}" aria-pressed="${!!r.day}" aria-label="${esc(r.day ? `${r.label}: done ${ttSeenDate(r.day)} - tap to take the tick off` : `Mark ${r.label} done`)}">${TT_SVG('<path d="M5 12.5l4.5 4.5L19 7.5"/>')}</button>`;
  const del = r => r.own ? `<button class="tt-seendel" data-ttseendel="${esc(r.key)}" aria-label="${esc(`Take ${r.label} off the list`)}">✕</button>` : "";
  const row = r => `<div class="tt-favrow tt-seenrow${r.day ? " on" : ""}">${tick(r)}<div class="tt-favopen"><b>${esc(`${r.ic} ${r.label}`)}</b>${r.day || r.s ? `<small>${esc([r.day ? `✓ ${ttSeenDate(r.day)}` : "", r.s].filter(Boolean).join(" · "))}</small>` : ""}</div>${del(r)}</div>`;
  const others = myTrips().filter(t => t !== tr).map(t => ({ t, D: ttSeenRows(t).filter(r => r.day).sort((a, b) => b.day.localeCompare(a.day)) })).filter(x => x.D.length)
    .sort((a, b) => String(b.t.start || "").localeCompare(String(a.t.start || "")));
  const all = done.length + others.reduce((n, x) => n + x.D.length, 0);
  return `<div class="tt-screen">${ttBackHtml("Done & Seen", "clipboard")}
    ${typeof pbOpen === "function" ? `<button class="btn sm ghost tt-seenrate" data-pbopen="1">⭐ Rate the places you've been <span aria-hidden="true">›</span></button>` : ""}
    <p class="tt-favempty tt-seensum">${R.length ? `<b>${done.length} of ${R.length}</b> done on ${esc(name)}.` : `Your checklist for ${esc(name)}: the places to see and the things to do. Tick each one when it's done.`}</p>
    <section class="tt-glance tt-favs tt-seen"><h4>To do and see<small>${todo.length}</small></h4>
      ${todo.length ? todo.map(row).join("") : `<p class="tt-favempty">${R.length ? "All done. 🎉 Add another below." : "Nothing on the list yet. Add a place or a thing below. Your trip's ideas, tickets and Fun Finder picks show here too."}</p>`}
      <form class="qa-form tt-seenadd" data-ttseenadd="${tr ? esc(tr.id) : ""}">
        <input name="title" maxlength="80" placeholder="A place or a thing: the Arch, a ball game, the beach…" required autocomplete="off" aria-label="A place or a thing to do or see">
        <input name="where" maxlength="80" placeholder="Where (optional)" autocomplete="off" aria-label="Where (optional)">
        <label class="tt-seenchk"><input type="checkbox" class="tick" name="done"${started ? " checked" : ""}> Done it already</label>
        <button class="btn sm">＋ Add to the list</button></form></section>
    <section class="tt-glance tt-favs tt-seen"><h4>Done and seen<small>${done.length}</small></h4>
      ${done.length ? done.map(row).join("") : `<p class="tt-favempty">Nothing ticked yet on this trip.</p>`}</section>
    ${others.length ? `<section class="tt-glance tt-favs tt-seen"><h4>Every trip<small>${all}</small></h4>
      ${others.map(x => `<h5>${esc(String(x.t.name || "A trip"))}${ttYmd(x.t.start) ? ` · ${esc(prettyDate(x.t.start))}` : ""} · ${x.D.length}</h5>${x.D.map(row).join("")}`).join("")}</section>` : ""}
    <div class="tt-artgap" aria-hidden="true"></div></div>`;
}
// Add to the list (before ui.js's own form handler - this file loads first).
document.addEventListener("submit", e => {
  const f = e.target && e.target.closest && e.target.closest("form[data-ttseenadd]"); if (!f) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const tr = myTrips().find(t => t.id === f.dataset.ttseenadd), d = new FormData(f), title = String(d.get("title") || "").trim().slice(0, 80);
  if (!tr || !title) return;
  const done = !!d.get("done");
  snap(); tr.sights = ttSights(tr).concat({ id: uid(), title, where: String(d.get("where") || "").trim().slice(0, 80), ...(done ? { seenOn: today() } : {}) });
  save(); render(); toast(done ? `✓ ${title} - done` : `Added: ${title}`, true);
  setTimeout(() => { const i = document.querySelector('form[data-ttseenadd] input[name="title"]'); if (i) i.focus(); }, 60);
});

// SEARCH (his design's "Where Do You Want to Go?" bar, kept to what the user saved): trips, bookings, drives, ideas, list items and Notes on this
// phone. Nothing is looked up anywhere. Results update as you type; a result opens where it lives (a list result switches to its trip first).
let TT_Q = "";
function ttSearch(q0) {
  const q = String(q0 || "").trim().toLowerCase(); if (q.length < 2) return null;
  const hit = v => v != null && String(v).toLowerCase().includes(q), out = [];
  myTrips().forEach(tr => {
    const name = String(tr.name || "My trip"), where = tr.port ? (typeof placeName === "function" ? placeName(tr.port) : String(tr.port)) : "";
    if ([name, where, tr.line, tr.ship, tr.travel, tr.booking].some(hit)) out.push({ g: "Trips", t: `🧳 ${name}`, s: [where, ttDates(tr)].filter(Boolean).join(" · "), go: `data-ttgo="trip:${esc(tr.id)}"` });
    tripBookings(tr).forEach(b => { if (!b || !b.id) return;
      if ([bookTitle(b), b.a, b.b, b.num, b.note].some(hit)) out.push({ g: "Bookings", t: `${bookKind(b).icon} ${bookTitle(b)}`, s: [ttYmd(b.day) ? prettyDate(b.day) : "", b.num, name].filter(Boolean).join(" · "), go: `data-bkopen="${esc(b.id)}"` }); });
    (typeof tripDrives === "function" ? tripDrives(tr) : []).forEach(dv => { if (!dv || !dv.id) return;
      if ([dv.from, dv.to].some(hit)) out.push({ g: "Drives", t: `🚗 ${dv.from || "?"} → ${dv.to || "?"}`, s: [ttYmd(dv.day) ? prettyDate(dv.day) : "", name].filter(Boolean).join(" · "), go: `data-driveopen="${esc(tr.id)}|${esc(dv.id)}"` }); });
    tripWish(tr).forEach(w => { if (w && [w.title, w.where].some(hit)) out.push({ g: "Ideas", t: `💡 ${String(w.title || "Idea")}`, s: [w.where, name].filter(Boolean).join(" · "), go: `data-ttgo="idea:${esc(tr.id)}"` }); });
    Object.entries(tr.lists && typeof tr.lists === "object" ? tr.lists : {}).forEach(([k, items]) => {
      if (!Array.isArray(items) || !TRIP_LISTS[k]) return;
      items.forEach(i => { if (i && hit(i.text)) out.push({ g: "Lists", t: `${i.done ? "✅" : "⬜"} ${String(i.text)}`, s: `${TRIP_LISTS[k]} · ${name}`,
        go: `data-tttrip="${esc(tr.id)}" data-shellgo="plan" ${k === "packing" ? 'data-planview="packing" ' : ""}data-triplistgo="${esc(k)}"` }); });
    });
  });
  (Array.isArray(S.notes) ? S.notes : []).forEach(n => { if (n && hit(n.text)) out.push({ g: "Notes", t: `📝 ${String(n.text).split("\n")[0].slice(0, 120)}`, s: "Notes", go: 'data-bx="notes"' }); });
  return out;
}
function ttMark(text, q) {                                                  // the words that matched, marked (escaped piece by piece)
  const s = String(text), lo = s.toLowerCase(), i = q && lo.length === s.length ? lo.indexOf(q) : -1;
  return i < 0 ? esc(s) : esc(s.slice(0, i)) + `<mark>${esc(s.slice(i, i + q.length))}</mark>` + esc(s.slice(i + q.length));
}
function ttResultsHtml(q0) {
  const R = ttSearch(q0), q = String(q0 || "").trim().toLowerCase();
  if (!R) return `<p class="tt-shint">Type a place, a booking, a confirmation number, something on a list or a word from your notes.</p>`;
  if (!R.length) return `<p class="tt-shint">Nothing found for “${esc(String(q0).trim())}”.</p>`;
  const MAX = 40, shown = R.slice(0, MAX), groups = [...new Set(shown.map(r => r.g))];
  return groups.map(g => `<h5>${esc(g)}</h5>${shown.filter(r => r.g === g).map(r => `<button class="tt-srow" ${r.go}><span class="grow"><b>${ttMark(r.t, q)}</b>${r.s ? `<small>${ttMark(r.s, q)}</small>` : ""}</span>${TT_CHEV}</button>`).join("")}`).join("")
    + (R.length > MAX ? `<p class="tt-shint">+${R.length - MAX} more - type a little more to narrow it.</p>` : "");
}
const ttSearchHtml = () => `<div class="tt-screen">${ttBackHtml("Search", "search")}
  <div class="tt-sbox"><span class="tt-searchic" aria-hidden="true">${TT_GLANCEIC.search}</span><input type="search" data-ttsearch value="${esc(TT_Q)}" maxlength="60" placeholder="Search your trips" aria-label="Search your trips, bookings, lists and notes" autocomplete="off" enterkeyhint="search"></div>
  <section class="tt-glance tt-sres" aria-live="polite">${ttResultsHtml(TT_Q)}</section><div class="tt-artgap" aria-hidden="true"></div></div>`;
document.addEventListener("input", e => {
  const i = e.target.closest && e.target.closest("input[data-ttsearch]"); if (!i || typeof MODE === "undefined" || MODE !== "trip") return;
  TT_Q = i.value.slice(0, 60); const box = document.querySelector(".tt-sres"); if (box) box.innerHTML = ttResultsHtml(TT_Q);
});
document.addEventListener("submit", e => { if (e.target && e.target.closest && e.target.closest(".tt-sbox")) e.preventDefault(); });

// Settings -> Display (shell.js drawSimpleBox): the three looks side by side, Trip Hub only. Works from Classic too, so a phone can always come back.
function ttLookBoxHtml() {
  if (typeof MODE === "undefined" || MODE !== "trip") return "";
  const cur = ttPick() === "classic" ? "classic" : ttNight() ? "night" : TT_ON || ttPick() === "tiles" ? "tiles" : "classic";
  const chip = (k, l, go) => `<button class="chip${k === cur ? " on" : ""}" data-ttgo="${go}" aria-pressed="${k === cur}">${l}</button>`;
  return `<div class="tt-lookpick"><b>Look</b><div class="scene-picks">${chip("tiles", "☀️ Day", "look:tiles")}${chip("night", "🌙 Night", "look:night")}${chip("classic", "🗂️ Classic", "classic")}</div>
    <p class="fine" style="margin-top:4px">Day = parchment and pine. Night = dark navy with gold. Classic = the old screen. Kept on this phone.</p></div>`;
}

// ---- full screens: ‹ comes back, a tab leaves them
let TT_SCREEN = null, TT_FROM = null, TT_TAB_FROM = null;
const ttBackHtml = (t, ic, right, attrs) => `<h2 class="tt-title"><button class="tt-back" ${attrs || 'data-ttgo="back"'} aria-label="Back">‹</button><span class="grow">${ic ? `<span class="tt-titleic" aria-hidden="true">${ttIc(ic)}</span>` : ""}${esc(t)}${navigator.onLine === false ? `<span class="offline-pill">🟠 Offline</span>` : ""}</span>${right || `<span class="tt-titlepad" aria-hidden="true"></span>`}</h2>`;
const TT_ADD = `<button class="tt-plus" data-ttgo="fab" aria-label="Add something">＋</button>`;

// TRIP TIMELINE (his board: a vertical route, a card per day). The rows are the old Plan → Trip ones; the trip card waits below the picture.
function ttTimelineHtml(tr, cardHtml) {
  return `<div class="tt-screen">${ttBackHtml("Trip Timeline", "backpack", TT_ADD)}${typeof timelineHtml === "function" ? timelineHtml() : ""}
    <div class="tt-artgap" aria-hidden="true"></div>${cardHtml("trips")}</div>`;
}
// BOOKINGS: the old Reservations, which holds the bookings, Fix my trip, paste an email and one tap to add each kind.
function ttBookingsHtml(tr) {
  return `<div class="tt-screen">${ttBackHtml("Bookings", "ticket", TT_ADD)}${reservationsHtml()}<div class="tt-artgap" aria-hidden="true"></div></div>`;
}
// THINGS TO DO: the AI's idea buttons for where you're going (they need Trip Hub AI, and say so), then the weather and the Hub family.
function ttThingsHtml(tr, cardHtml) {
  return `<div class="tt-screen">${ttBackHtml("Things to Do", "peak")}${typeof tripExploreHtml === "function" ? tripExploreHtml() : ""}
    ${SHELL_CARDS.explore.map(k => cardHtml(k)).join("")}<div class="tt-artgap" aria-hidden="true"></div></div>`;
}
// TRIP MONEY (his board): Trip Total / Paid / Left to Pay, what it adds up to, who owes whom, then the spending pace.
const TT_KIND = { flight: ["ticket", "Flights"], hotel: ["bed", "Hotel"], car: ["suv", "Car"], train: ["ticket", "Trains & buses"], ticket: ["peak", "Tickets & tours"], dinner: ["calendar", "Dining"],
  travel: ["ticket", "Travel"], parking: ["suv", "Parking"], excursion: ["peak", "Activities"], package: ["bags", "Packages"], insurance: ["folder", "Insurance"], other: ["coins", "Other"] };
const TT_KIND_ORDER = ["flight", "hotel", "car", "train", "ticket", "dinner", "travel", "parking", "excursion", "package", "insurance", "other"];
function ttMoneyTopHtml(tr) {
  const W = tripWallet(tr), books = tripBookings(tr);
  const row = (ic, l, n, sub) => `<div class="tt-mrow"><span class="tt-mic" aria-hidden="true">${ttIc(ic)}</span><span class="grow">${esc(l)}${sub ? `<small>${esc(sub)}</small>` : ""}</span><b>${esc(ttMoney(n))}</b></div>`;
  if (!(W.total > 0)) return `<section class="tt-money"><div class="tt-mlist"><div class="tt-mempty">Add what the trip costs (Edit the trip) or a booking with a price, and Trip Total, Paid and Left to Pay show here.</div></div>${ttSplitHtml(tr)}${ttPulseHtml(tr)}</section>`;
  const by = {};                                                             // a booking's cost by its kind (Flights, Hotel, Car...), the rest by its own kind
  W.costs.forEach(c => { const b = c.bk && books.find(x => x.id === c.bk), k = b && TT_KIND[b.kind] ? b.kind : TT_KIND[c.cat] ? c.cat : "other"; by[k] = (by[k] || 0) + Number(c.amt); });
  const left = tripLeft(tr) || 0, fd = ttYmd(tr.finalDue) ? daysUntil(tr.finalDue) : null;
  const due = W.fare > 0 && left > 0 && fd !== null ? `<div class="tt-due${fd < 0 ? " late" : fd <= 14 ? " soon" : ""}"><span aria-hidden="true">🔔</span><span><b>Final payment ${fd < 0 ? "was due" : "due"} ${esc(prettyDate(tr.finalDue))}</b><small>${fd >= 0 ? esc(inDays(fd)) : `${-fd} day${fd === -1 ? "" : "s"} ago`} · ${esc(ttMoney(left))} left on the trip cost</small></span></div>` : "";
  const rows = [W.fare > 0 && row("backpack", "Trip Cost", W.fare), ...TT_KIND_ORDER.filter(k => by[k] > 0).map(k => row(TT_KIND[k][0], TT_KIND[k][1], by[k]))].filter(Boolean);
  const longest = Math.max(...[W.total, W.paid, W.left].map(n => ttMoney(n).length));
  return `<section class="tt-money"><div class="tt-stats${longest > 8 ? " tiny" : longest > 6 ? " mid" : ""}"><div><small>Trip Total</small><b>${esc(ttMoney(W.total))}</b></div>
      <div class="paid"><small>Paid</small><b>${esc(ttMoney(W.paid))}</b></div><div class="left"><small>Left to Pay</small><b>${esc(ttMoney(W.left))}</b></div></div>${due}
      ${rows.length ? `<div class="tt-mlist">${rows.join("")}</div>` : ""}${ttSplitHtml(tr)}${ttPulseHtml(tr)}</section>`;
}
// Split the cost (his board's row of initials): the split sheet's own math (trip.js splitMath). Nobody added yet = one row that opens it.
function ttSplitHtml(tr) {
  if (typeof splitMath !== "function") return "";
  let M = null; try { M = splitMath(tr); } catch (e) { M = null; }
  if (!M || M.people.length < 2 || !(M.total > 0)) return `<button class="tt-mrow tt-splitrow" data-splitopen="${esc(tr.id)}"><span class="tt-mic" aria-hidden="true">${ttIc("coins")}</span><span class="grow">Split the Cost<small>Who owes what</small></span>${TT_CHEV}</button>`;
  const ini = n => esc((String(n).trim()[0] || "?").toUpperCase());
  const say = r => r.net < -0.004 ? `owes ${ttMoney(Math.abs(r.net))}` : r.net > 0.004 ? `is owed ${ttMoney(r.net)}` : "is even";
  return `<button class="tt-split" data-splitopen="${esc(tr.id)}"><span class="tt-splith"><b>Split the Cost</b>${TT_CHEV}</span>
      ${M.rows.slice(0, 6).map((r, i) => `<span class="tt-person"><i class="tt-ini c${i % 4}" aria-hidden="true">${ini(r.name)}</i><span class="grow">${esc(r.name)}</span><small>${esc(say(r))}</small></span>`).join("")}
      ${M.rows.length > 6 ? `<small class="tt-splitopen">+${M.rows.length - 6} more: tap to see everyone</small>` : ""}
      ${M.open.length ? `<small class="tt-splitopen">${ttPl(M.open.length, "cost")} not split yet</small>` : ""}</button>`;
}
// The spending pace in one line (the Spending tab's own pulse); it opens that tab.
function ttPulseHtml(tr) {
  if (typeof spendPulse !== "function") return "";
  const P = spendPulse(tr), ok = !!P && ["ok", "before"].includes(P.status);
  const say = !P ? "Set a budget and see your daily pace" : P.status === "over" ? "You're over your budget" : P.status === "fast" ? "Running ahead of your plan" : P.status === "before" ? `About ${ttMoney(Math.round(P.perDay))} a day` : "You're on track with your plan!";
  return `<button class="tt-pulse" data-shellgo="wallet" data-triptabgo="onboard" data-ttspend="1"><span class="tt-mic big" aria-hidden="true">${ttIc("wallet")}</span><span class="grow"><b>Spending</b><small>${esc(say)}</small></span>${P ? `<span class="tt-dot ${ok ? "ok" : "warn"}" aria-hidden="true">${ok ? "✓" : "!"}</span>` : TT_CHEV}</button>`;
}
// TRIP MAP: the real map (OpenStreetMap, trip.js) - the painting is only around it - and the next stop under it.
function ttMapHtml(tr) {
  const dm = typeof dmEntryHtml === "function" ? dmEntryHtml() : "";       // v2.19 Don't Miss It, above the trip's own map
  if (!tr) return dm + (typeof tripMapHtml === "function" ? tripMapHtml() : "");
  const b = ttNextBooking(tr), K = b ? bookKind(b) : null;
  const next = b ? `<button class="tt-nextstop" data-bkopen="${esc(b.id)}"><span class="tt-mic big" aria-hidden="true">${ttIc("map")}</span><span class="grow"><small>Next stop</small><b>${esc(K.icon)} ${esc(bookTitle(b))}</b>
      <small>${esc(dayName(b.day))} ${esc(prettyDate(b.day))}${b.t ? ` · ${esc(hm(b.t))}` : ""}</small></span>${TT_CHEV}</button>` : "";
  return next + dm + (typeof tripMapHtml === "function" ? tripMapHtml() : "");
}

// Called by shell.js shellHtml() while the new look is on.
function ttShellHtml(cardHtml) {
  ttPreloadArt();
  const tr = curTrip();
  const sc = TT_SCREEN === "things" || TT_SCREEN === "search" ? TT_SCREEN : tr ? TT_SCREEN : null;   // Search also finds Notes with no trip yet
  const moneyScreen = !sc && TAB === "wallet" && !!tr;
  document.body.dataset.ttscreen = sc || (moneyScreen ? "money" : "");
  TT_LEVELS = ttLevels(sc, moneyScreen); ttSyncSoon();
  document.body.classList.toggle("tt-noart", S.photo === false);           // ⚙ Real photo off: no pictures behind the screens
  document.body.classList.toggle("ttn", ttNight());                         // 12/11 the Night look (shell.js paintTabs sets it too)
  ttThemeSync();                                                            // 12/26 html[data-theme] = the look that shows
  if (sc === "timeline") return ttTimelineHtml(tr, cardHtml);
  if (sc === "bookings") return ttBookingsHtml(tr);
  if (sc === "things") return ttThingsHtml(tr, cardHtml);
  if (sc === "favs") return ttFavsHtml();
  if (sc === "seen") return ttSeenHtml();
  if (sc === "search") return ttSearchHtml();
  if (TAB === "home") return homeHtml();                                   // homeHtml() hands over to ttHomeHtml()
  const top = `<section class="tt-band">${ttTopHtml(false)}</section>`;
  const cards = () => SHELL_CARDS[TAB].filter(k => k !== "inbox" || S.mail.on || S.mail.found.length).map(k => cardHtml(k)).join("");
  if (TAB === "ai") return top + ttMoreHtml();
  if (moneyScreen) return `<div class="tt-screen">${ttBackHtml("Trip Money", "coins", TT_ADD, 'data-ttgo="tabback"')}</div>` + ttMoneyTopHtml(tr) + `<div class="tt-artgap" aria-hidden="true"></div>` + cards();
  if (TAB === "explore") return top + ttMapHtml(tr);
  if (TAB === "plan") return top + planHtml(cardHtml);
  return top + cards();
}

// 12/26 (2.40) Light or dark (features.js): on the new look Trip Hub names its own look (Day = light, Night = dark), so no made colors are used.
const ttThemeSync = () => { if (typeof themeSyncOwn === "function") themeSyncOwn(); };
if (typeof MODE !== "undefined" && MODE === "trip") {
  window.hubOwnTheme = () => (ttOn() ? (ttNight() ? "dark" : "light") : "");
  window.hubThemeHook = () => { if (typeof render === "function" && ttOn() && document.body.classList.contains("ttn") !== ttNight()) render(); };
  // no themeApply() here: ttOn() / ctOn() turn the owner's phone on once and need the saved settings, which load later; the first redraw
  // sets the look (themeSyncOwn in the shell)
}

// ---- taps that belong to the new look only
function ttSettingsAt(id) { openSettings(); setTimeout(() => { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60); }
function ttDayAt(d, what) {                // open a day's screen at one of its tools
  showDay(d);
  setTimeout(() => { const sh = document.getElementById("daySheet"); if (!sh) return;
    const el = what === "drive" ? sh.querySelector(".drive-box, .drive-add") : [...sh.querySelectorAll(".day-label")].find(x => /Free time/.test(x.textContent));
    if (el) { if (el.tagName === "DETAILS") el.open = true; el.scrollIntoView({ behavior: "smooth", block: "start" }); } }, 60);
}
const ttTo = (screen, from) => { TT_FROM = from; TT_SCREEN = screen; render(); window.scrollTo({ top: 0 }); };
document.addEventListener("click", e => {
  if (!e.target.closest || typeof MODE === "undefined" || MODE !== "trip") return;
  const tsw = e.target.closest("button[data-tttrip]");                       // 12/11 a search result on another trip: that trip first (ui.js then opens its list)
  if (tsw && myTrips().some(t => t.id === tsw.dataset.tttrip)) { S.tripSel = tsw.dataset.tttrip; save(); }
  const fv = e.target.closest("button[data-ttfav]");
  if (fv) { const o = ttFavFind(fv.dataset.ttfav); if (!o) return;
    if (o.fav === true) delete o.fav; else o.fav = true;
    save(); render(); toast(o.fav ? "♥ Saved to Favorites" : "Taken out of Favorites"); return; }
  const sn = e.target.closest("button[data-ttseen]");                        // 12/26 Done & Seen: a tick on, or off
  if (sn) { const o = ttSeenFind(sn.dataset.ttseen); if (!o) return;
    snap(); if (ttSeenDay(o)) delete o.seenOn; else o.seenOn = today();
    save(); render(); toast(o.seenOn ? `✓ ${String(o.title || o.a || "Done")}` : "Tick taken off", true); return; }
  const sx = e.target.closest("button[data-ttseendel]");
  if (sx) { const [, tid, xid] = String(sx.dataset.ttseendel).split("|"), tr = myTrips().find(t => t.id === tid); if (!tr) return;
    snap(); tr.sights = ttSights(tr).filter(x => x && x.id !== xid); save(); render(); toast("Taken off the list", true); return; }
  const dst = e.target.closest("button[data-ttdest]");
  if (dst) { ttDestGo(dst.dataset.ttdest); return; }
  const sg = e.target.closest("button[data-shellgo], button[data-readygo]");
  if (sg && ttOn()) { const to = sg.dataset.shellgo;                        // Money opened from another screen: its ‹ goes back there
    if (!(to === TAB && !TT_SCREEN))                                        // a tap that stays on Money (Spending row) keeps where ‹ goes
      TT_TAB_FROM = to === "wallet" && !sg.closest("#tabbar") && (TT_SCREEN || TAB !== "home") ? { tab: TAB, screen: TT_SCREEN } : null;
    TT_SCREEN = null; TT_FROM = null; }                                     // a tab, or a tile that goes to one, leaves a full screen
  if (ttOn() && e.target.closest("button[data-ttspend], button[data-triptabgo]")) setTimeout(() => { const c = document.querySelector('#cards [data-card="trips"]'); if (c) c.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
  const b = e.target.closest("button[data-ttgo]");
  if (!b) return;
  const go = b.dataset.ttgo;
  if (go === "back") { TT_SCREEN = TT_FROM; TT_FROM = null; render(); window.scrollTo({ top: 0 }); return; }
  if (go === "tabback") { const f = TT_TAB_FROM; TT_TAB_FROM = null; if (!f) { shellGo("home"); return; } TT_SCREEN = f.screen; shellGo(f.tab); return; }
  if (go === "timeline" || go === "bookings" || go === "things" || go === "favs" || go === "seen" || go === "search") { ttTo(go, TT_SCREEN && TT_SCREEN !== go ? TT_SCREEN : null);
    if (go === "search") setTimeout(() => { const i = document.querySelector("input[data-ttsearch]"); if (i) i.focus(); }, 60);
    return; }
  if (go.startsWith("trip:")) { const id = go.slice(5); if (!myTrips().some(t => t.id === id)) return;   // 12/11 a trip from Favorites / Search: it becomes the trip, its timeline opens
    S.tripSel = id; save(); ttTo("timeline", TT_SCREEN && TT_SCREEN !== "timeline" ? TT_SCREEN : null); return; }
  if (go.startsWith("idea:")) { const tr = myTrips().find(t => t.id === go.slice(5)); if (!tr) return;      // an idea lives on a day's Free Time
    S.tripSel = tr.id; save(); if (ttYmd(tr.start)) { render(); ttDayAt(ttFunDay(tr), "free"); } else ttTo("timeline", TT_SCREEN); return; }
  if (go.startsWith("look:")) { const v = go.slice(5) === "night" ? "night" : "tiles"; try { localStorage.setItem(TT_KEY, v); } catch (e2) { /* private mode */ }
    if (typeof themeLookTap === "function") themeLookTap(v === "night");   // 12/26 one control
    TT_SCREEN = null; render(); if (typeof drawSimpleBox === "function") drawSimpleBox(); if (!document.querySelector(".sheet:not(.hidden)")) window.scrollTo({ top: 0 });
    toast(S.simple ? "Saved - it shows when Simple mode is off" : v === "night" ? "Night look on this phone" : "Day look on this phone"); return; }
  if (go === "things:weather") { ttTo("things", TT_SCREEN); setTimeout(() => { const c = document.querySelector('#cards [data-card="weather"]'); if (c) c.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60); return; }
  if (go === "fab") { const f = document.getElementById("fab"); if (f) f.click(); return; }
  if (go === "reminders") { ttSettingsAt("remindBox"); return; }
  if (go === "passsettings") { ttSettingsAt("proBox"); return; }
  if (go === "simple") { ttSettingsAt("simpleBox"); return; }
  if (go === "settings") { if (typeof openSettings === "function") openSettings(); return; }
  if (go.startsWith("day:")) { const [, d, what] = go.split(":"); if (ttYmd(d)) ttDayAt(d, what); return; }
  if (go === "classic") { try { localStorage.setItem(TT_KEY, "classic"); } catch (e2) { /* private mode */ } TT_SCREEN = null; TAB = "home"; if (typeof themeApply === "function") themeApply(); render(); if (typeof drawSimpleBox === "function") drawSimpleBox(); window.scrollTo({ top: 0 }); toast("Classic look on this phone"); return; }
});
// Any other copy on his phone: five quick taps on the app's name at the bottom of Settings flip the look, whatever browser it lives in.
let TT_NAME_TAPS = [];
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("#sheet p.fine > b");
  if (!b || !/Marvel Corp app/.test(b.textContent) || typeof MODE === "undefined" || MODE !== "trip" || !ttOwnerish()) return;   // never on a customer's phone
  const now = Date.now(); TT_NAME_TAPS = TT_NAME_TAPS.filter(x => now - x < 3000).concat(now);
  if (TT_NAME_TAPS.length < 5) return;
  TT_NAME_TAPS = []; const on = !ttOn();
  try { localStorage.setItem(TT_KEY, on ? "tiles" : "classic"); localStorage.setItem("triphub.ownerlook", "1"); } catch (e2) { /* private mode */ }
  if (on && S.simple) { S.simple = false; saveLocal(); }
  TT_SCREEN = null; TAB = "home"; closeSettings(); render(); window.scrollTo({ top: 0 }); toast(on ? "New look on for this phone" : "Classic look on this phone");
});
// The phone's own back button walks the same path as the arrow on screen (as Cruise Hub's new look): an open sheet closes first, a full
// screen goes back, a plain tab goes to Home, and only Home leaves the app. One step of history per press it takes to reach Home, added
// at the tap that opened the screen (Chrome skips a step a page adds with no tap). Never on the old look, so customers are untouched.
let TT_LEVELS = 0, TT_DEPTH = 0, TT_SKIP = 0, TT_SYNC_T = 0, TT_SKIP_T = 0;
// The sheets' own close buttons (each runs its sheet's tidy-up). Not Ask's: closing it can reopen Settings.
const TT_CLOSERS = ["close", "dayclose", "bkclose", "hotelclose", "wrapclose", "splitclose", "voteclose", "driveclose", "fixclose", "helpclose", "readyclose", "forgetclose", "pulseclose", "rgclose", "dmclose", "nmclose"].map(k => `[data-${k}]`).join(", ");
function ttLevels(sc, money) {
  const up = t => t && t !== "home" ? 1 : 0;
  if (sc) return 1 + (TT_FROM ? 1 : 0) + up(TAB);
  if (money) { const f = TT_TAB_FROM; return 1 + (f ? (f.screen ? 1 : 0) + up(f.tab) : 0); }
  return up(TAB);
}
function ttSyncHistory() {
  TT_SYNC_T = 0;
  if (TT_SKIP || typeof MODE === "undefined" || MODE !== "trip") return;   // steps being taken away: their popstate runs this again
  const want = ttOn() ? TT_LEVELS + (document.querySelector(".sheet:not(.hidden)") ? 1 : 0) + (typeof dmDepth === "function" ? dmDepth() : 0) + (typeof nmDepth === "function" ? nmDepth() : 0) : 0;
  try {
    if (want && "scrollRestoration" in history) history.scrollRestoration = "manual";
    while (TT_DEPTH < want) history.pushState({ tt: ++TT_DEPTH }, "");
    if (TT_DEPTH > want) { TT_SKIP++; clearTimeout(TT_SKIP_T); TT_SKIP_T = setTimeout(() => { TT_SKIP = 0; }, 1500); history.go(want - TT_DEPTH); TT_DEPTH = want; }
    // 2.42: the safety timer is restarted, never stacked - an older step's timer firing between a new step and its popstate made that
    // popstate look like the phone's back button, one screen too far (quick taps: a place, back, another place, back)
  } catch (e) { TT_DEPTH = want; /* some browsers limit this; the arrow still works */ }
}
function ttSyncSoon() { if (!TT_SYNC_T) TT_SYNC_T = setTimeout(ttSyncHistory, 0); }   // after every handler and redraw of this tap has run
document.addEventListener("click", () => { if (typeof MODE !== "undefined" && MODE === "trip") ttSyncSoon(); });
window.addEventListener("popstate", () => {
  if (TT_SKIP) { TT_SKIP--; ttSyncSoon(); return; }
  if (typeof MODE === "undefined" || MODE !== "trip" || !ttOn()) return;
  TT_DEPTH = Math.max(0, TT_DEPTH - 1);
  const open = [...document.querySelectorAll(".sheet:not(.hidden)")];
  if (open.length) {                     // each sheet's own close button where it has one (some redraw the screen behind, e.g. the split's sums)
    let bare = false;
    open.forEach(el => { const x = el.querySelector(TT_CLOSERS); if (x) x.click(); else { el.classList.add("hidden"); bare = true; } });
    if (bare) render();                  // a sheet with no close button we know: hidden, then the screen redrawn so nothing stale stays on it
    ttSyncSoon(); return; }
  const arrow = document.querySelector("#cards .tt-back");
  if (arrow) { arrow.click(); ttSyncSoon(); return; }
  if (TAB !== "home") { shellGo("home"); ttSyncSoon(); return; }
  if (history.state && history.state.tt) history.back();                   // a step left over from before a reload: keep walking out
});
