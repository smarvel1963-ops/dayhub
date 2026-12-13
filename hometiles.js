/* SAVE AS: hometiles.js · LOCATION: C:/MarvelApps/dayhub/hometiles.js
 * HOME HUB NEW LOOK - "Lamplight" (Scott 11/06: his own ChatGPT board, then "Home Hub" = build it next). A warm house at dusk: deep forest-green
 * bars with brass edges, cream cards, glossy coloured tiles with white line icons, a painted picture at the top of each inner screen
 * (../homehub/art/, made on OpenArt for this look: no brands, text or people).
 *   HOME  = the house logo, the Your House card (spaces, the next thing due, tonight's weather warning), his 12 tiles in his order
 *           (Rooms, Outdoors, Systems, Upkeep, Coming Up, Home Value, Bills Due, To-Do, Lists, Weather, Ask Home Hub, Add a Space),
 *           then Coming up one scroll down.
 *   TABS  = Home | Rooms | Upkeep | Money | More (his board). Home Hub had no tab bar; it runs on the shell while this look is on (as Auto Hub's does).
 *   FULL SCREENS (back arrow, no tab bar, a picture across the top, as on his board): a room (Overview / Items / Tasks / Notes, home.js's own
 *           pane and forms), Coming Up, Home Value, Bills Due, To-Do, Lists, Weather.
 * Everything opens what Home Hub already has (home.js, homevalue.js, the shared cards). Nothing new is stored; nothing is worked out a new way.
 * 12/11 TRANSFORM MY HOME (Scott's 11/25 board, the no-cost part, "Yes, build them"): Home adds My Rooms (6 picture tiles; Home Office drawn in
 *   code), Transform My Home (a Before/After slider between the user's OWN two photos), My Home Projects, a Home Value card and Home Maintenance.
 *   New: Projects (S.house.projects: name, room, status, budget, spent, note, Before / After photo ids - photos in this phone's own IndexedDB,
 *   homehub.photos, never in S or the backup), Costs & Budget (projects + the Bills), Try Paint Colors (named colors saved to a room's notes),
 *   a header bell (Reminders), "by Marvel Corp", and a Night look to pick (homehub.look = "night"; the cream look stays the default).
 *   No AI, no shop, no prices from outside, nothing that costs money.
 * SWITCH: HT_ON is ON for everyone since 2026-11-10 (Scott "Yes, all of them"); it was false - customers keep the classic look and fetch none of the art. A phone gets it with ?look=tiles (kept in homehub.look),
 * by holding Scott Hub or the owner's OK (once), or with five quick taps on the app's name at the bottom of Settings. More -> Classic Look turns
 * it back. Home Hub only, and only once the home is set up (the first-run screen stays the classic one).
 * Loaded by ../homehub/index.html after home.js (+ hometiles.css). Hooks: shell.js shellOn / shellGo / shellHtml / paintTabs, each guarded;
 * home.js showSpace / hideHomeSheet are wrapped so a room opens as a full screen (the old sheet when the look is off).
 * DEPLOY ORDER: push dayhub first and let Pages publish, then homehub (its page, its worker and the art).
 */
"use strict";

const HT_ON = true;                  // THE SWITCH: ON 2026-11-10 (Scott: "Yes, all of them") - everyone on Home Hub gets the new look; More -> Classic Look (or ?look=classic) keeps the old one on that phone
const HT_KEY = "homehub.look";
(function htFromLink() {             // ?look=tiles|classic sets this phone's look, then leaves the address as it was
  try {
    const u = new URL(location.href), v = u.searchParams.get("look");
    if (!["tiles", "classic", "night", "day"].includes(v)) return;
    localStorage.setItem(HT_KEY, v === "day" ? "tiles" : v); u.searchParams.delete("look");
    history.replaceState(null, "", u.pathname + (u.search || "") + u.hash);
  } catch (e) { /* private mode: the link just doesn't stick */ }
})();
const htPick = () => { try { return localStorage.getItem(HT_KEY); } catch (e) { return null; } };
const htNight = () => htPick() === "night";   // 12/11: the Night look (navy, glowing blue edges, gold) - a pick, never the default
// A phone that may flip the look by five taps (as Auto Hub's atOwnerish): it already picked a look, or it holds Scott Hub or the owner's OK.
const htOwnerish = () => { try { return !!htPick() || !!localStorage.getItem("scotthub.k") || localStorage.getItem("dayhub.ownerok") === "1"; } catch (e) { return false; } };
let HT_OWNER_CHECKED = false;
function htOwnerOnce() {             // the owner's phone turns it on by itself, once; after that Classic Look sticks. Customers have neither key.
  if (HT_OWNER_CHECKED) return; HT_OWNER_CHECKED = true;
  try {
    if (localStorage.getItem("homehub.ownerlook") || !(localStorage.getItem("scotthub.k") || localStorage.getItem("dayhub.ownerok") === "1")) return;
    localStorage.setItem("homehub.ownerlook", "1"); localStorage.setItem(HT_KEY, "tiles");
  } catch (e) { /* private mode */ }
}
function htOn() {                    // never calls shellOn() - shellOn() calls this
  if (typeof MODE === "undefined" || MODE !== "home" || typeof S === "undefined" || !S || S.simple) return false;
  if (typeof homeSet !== "function" || !homeSet()) return false;           // the first-run "Set up your home" stays the classic screen
  htOwnerOnce();
  return HT_ON ? htPick() !== "classic" : htPick() === "tiles";
}

// ---- drawn icons (white line icons on his glossy coloured tiles)
const HT_SVG = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const HI = {
  home: HT_SVG('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
  sofa: HT_SVG('<path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3"/><path d="M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3z"/><path d="M5 17v2M19 17v2"/>'),
  trees: HT_SVG('<path d="M8 3l4 6H9.5l3 4.5H3.5l3-4.5H4z"/><path d="M8 13.500V17"/><path d="M16 6l3.500 5H17.500l2.500 4h-7l2.500-4H14z"/><path d="M16.500 15v2"/><path d="M2 17h20M3 17v3M21 17v3M7 17v3M11 17v3M15 17v3"/>'),
  gear: HT_SVG('<circle cx="12" cy="12" r="3"/><path d="M12 2.500v2.200M12 19.300v2.200M4.200 4.200l1.600 1.600M18.200 18.200l1.600 1.600M2.500 12h2.200M19.300 12h2.200M4.200 19.800l1.600-1.600M18.200 5.800l1.600-1.600"/><circle cx="12" cy="12" r="6.500"/>'),
  tools: HT_SVG('<path d="M14.500 6.500a4 4 0 0 1 5-1.200l-2.700 2.700 1.800 1.800 2.700-2.700a4 4 0 0 1-5.300 5.200L8 20.500a1.900 1.900 0 0 1-2.700-2.700l8.200-7.900a4 4 0 0 1 1-3.400z"/><path d="M4 4l5 5M3 7l3-3"/>'),
  cal: HT_SVG('<rect x="3.500" y="5" width="17" height="15.500" rx="2"/><path d="M3.500 10h17M8 3v4M16 3v4"/><path d="M7.500 13.500h2M11 13.500h2M14.500 13.500h2M7.500 17h2M11 17h2"/>'),
  chart: HT_SVG('<path d="M4 20h16"/><path d="M6 16l4-4 3 3 5-6"/><path d="M15 9h3v3"/><rect x="5" y="16" width="2" height="4"/><rect x="9.500" y="13" width="2" height="7"/><rect x="14" y="14" width="2" height="6"/>'),
  bill: HT_SVG('<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M12.500 9.500c-.6-.6-1.400-.8-2.200-.6-.9.2-1.400 1-1.100 1.800.3.700 1.200.9 2 1.100.900.200 1.700.6 1.700 1.500 0 .900-.900 1.500-2 1.500-.8 0-1.500-.3-2-.8M10.500 8v1M10.500 15v1"/>'),
  check: HT_SVG('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12.500l3 3 5.500-6"/>'),
  list: HT_SVG('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.500" cy="6" r="1.200"/><circle cx="4.500" cy="12" r="1.200"/><circle cx="4.500" cy="18" r="1.200"/>'),
  weather: HT_SVG('<path d="M7 18h10a4 4 0 0 0 .4-8 5.500 5.500 0 0 0-10.600 1.500A3.300 3.300 0 0 0 7 18z"/><path d="M15 4.500V3M19.500 6.500l1-1M21 11h1.500"/>'),
  ask: HT_SVG('<path d="M4 5h16v11H9l-5 4z"/><path d="M12 8v5M9.500 10.500h5"/>'),
  plus: HT_SVG('<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>'),
  bed: HT_SVG('<path d="M3 18V7M3 13h18v5M21 18v-3a3 3 0 0 0-3-3h-7v1"/><circle cx="7" cy="10.500" r="1.800"/>'),
  coins: HT_SVG('<ellipse cx="12" cy="6.500" rx="7" ry="2.800"/><path d="M5 6.500v4c0 1.500 3.100 2.800 7 2.800s7-1.300 7-2.800v-4"/><path d="M5 10.500v4c0 1.500 3.100 2.800 7 2.800s7-1.300 7-2.800v-4"/>'),
  grid: HT_SVG('<rect x="4" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.500"/>'),
  bell: HT_SVG('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>'),
  palette: HT_SVG('<path d="M12 3a9 9 0 1 0 0 18c1.200 0 1.800-.8 1.800-1.700 0-.6-.3-1-.6-1.400-.3-.4-.5-.8-.5-1.300 0-1 .8-1.800 1.800-1.800H17a4 4 0 0 0 4-4C21 6.500 17 3 12 3z"/><circle cx="7.500" cy="11" r="1"/><circle cx="10" cy="7.500" r="1"/><circle cx="14.500" cy="7.500" r="1"/>'),
  star: HT_SVG('<path d="M12 3.500l2.600 5.300 5.800.8-4.200 4.100 1 5.800L12 16.800l-5.200 2.700 1-5.800-4.200-4.100 5.800-.8z"/>'),
  people: HT_SVG('<circle cx="9" cy="8.500" r="3"/><path d="M3.500 19c.6-3 2.800-4.800 5.500-4.800s4.900 1.800 5.500 4.800"/><circle cx="17" cy="9.500" r="2.300"/><path d="M15.500 14.500c2.300 0 4.300 1.500 5 4"/>'),
  back: HT_SVG('<path d="M15 5l-7 7 7 7"/>'),
  proj: HT_SVG('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.8h6V4"/><path d="M8.5 12.5l2.2 2.2 4.8-5"/>'),
  brush: HT_SVG('<rect x="3" y="3" width="15" height="6" rx="1.5"/><path d="M18 6h2.5v5.5H12V14"/><rect x="10.5" y="14" width="3" height="7" rx="1"/>'),
  moon: HT_SVG('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'),
  sun: HT_SVG('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M4.2 4.2l1.6 1.6M18.2 18.2l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.2 19.8l1.6-1.6M18.2 5.8l1.6-1.6"/>'),
};
const HT_LOGO = `<svg viewBox="0 0 48 44" aria-hidden="true"><path d="M4 22L24 5l20 17" fill="none" stroke="#f0a43a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M10 20v19a2 2 0 0 0 2 2h24a2 2 0 0 0 2-2V20L24 8z" fill="#fff7e6"/><rect x="20" y="27" width="8" height="14" rx="1" fill="#7a4a1e"/><rect x="13" y="24" width="5" height="5" rx=".8" fill="#f6c560"/><rect x="30" y="24" width="5" height="5" rx=".8" fill="#f6c560"/>
  <rect x="31" y="9" width="4" height="7" fill="#fff7e6"/></svg>`;
const HT_TABS = [["home", HI.home, "Home"], ["rooms", HI.bed, "Rooms"], ["upkeep", HI.tools, "Upkeep"], ["money", HI.coins, "Money"], ["more", HI.grid, "More"]];
const HT_TAB_NAME = { home: "Home", rooms: "Rooms", upkeep: "Upkeep", money: "Money", more: "More" };
const HT_CHEV = `<span class="chev" aria-hidden="true">›</span>`;

// ---- the pictures (one per kind of space; a space with no picture keeps its own icon)
const HT_ART = ["home", "kitchen", "living", "bedroom", "bathroom", "laundry", "backyard", "garage", "garden", "systems", "toolbox", "value", "weather", "bills"];
const HT_SPACE_ART = { kitchen: "kitchen", living: "living", dining: "living", office: "office", entry: "living", nursery: "bedroom", game: "living",
  main_bed: "bedroom", guest_bed: "bedroom", kids_bed: "bedroom", bath: "bathroom", half_bath: "bathroom", laundry: "laundry", pantry: "laundry", attic: "laundry", basement: "laundry",
  front_yard: "backyard", backyard: "backyard", patio: "backyard", pool: "backyard", driveway: "backyard", roof: "backyard", shed: "garage", garage: "garage", workshop: "garage",
  garden: "garden", hvac: "systems", electrical: "systems", plumbing: "systems", security: "systems" };
// 12/11: the Home Office picture, drawn here (no art to buy or make): a desk, a glowing screen, a lamp, a window at dusk, books and a plant.
const HT_OFFICE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice"><defs>
<linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9d9b8"/><stop offset="1" stop-color="#cfb88c"/></linearGradient>
<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b3f78"/><stop offset=".62" stop-color="#e98a5a"/><stop offset="1" stop-color="#f6c27a"/></linearGradient>
<linearGradient id="m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6cc0ff"/><stop offset="1" stop-color="#1d4f9a"/></linearGradient>
<radialGradient id="g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe7a3" stop-opacity=".9"/><stop offset="1" stop-color="#ffe7a3" stop-opacity="0"/></radialGradient></defs>
<rect width="320" height="180" fill="url(#w)"/><rect y="140" width="320" height="40" fill="#8a5a33"/><path d="M0 150h320M0 161h320M0 172h320" stroke="#6e4524" stroke-width="1.5"/>
<rect x="16" y="24" width="80" height="70" rx="3" fill="#5b4330"/><rect x="21" y="29" width="70" height="60" fill="url(#s)"/><path d="M21 80l15-10 12 6 15-12 13 9 15-6v22H21z" fill="#3a2f4f" opacity=".75"/><path d="M56 29v60M21 59h70" stroke="#5b4330" stroke-width="3"/>
<rect x="110" y="28" width="42" height="32" rx="2" fill="#6b4a2a"/><rect x="114" y="32" width="34" height="24" fill="#9ec5a0"/><circle cx="125" cy="41" r="5" fill="#f6e3a1"/><path d="M114 56l12-10 10 6 12-8v12z" fill="#5f8f62"/>
<rect x="250" y="38" width="58" height="5" fill="#6b4a2a"/><rect x="254" y="19" width="6" height="19" fill="#b4472f"/><rect x="261" y="22" width="5" height="16" fill="#3f6b8a"/><rect x="267" y="17" width="7" height="21" fill="#d9a441"/><rect x="275" y="23" width="5" height="15" fill="#4b7a45"/><rect x="284" y="28" width="16" height="10" rx="2" fill="#efe2c0"/>
<rect x="250" y="70" width="58" height="5" fill="#6b4a2a"/><rect x="256" y="52" width="7" height="18" fill="#7a3e6e"/><rect x="264" y="55" width="5" height="15" fill="#c9774a"/><rect x="290" y="56" width="12" height="14" rx="6" fill="#5f8f62"/>
<circle cx="150" cy="86" r="26" fill="url(#g)"/><path d="M138 106V80l10-10" stroke="#2a2a2a" stroke-width="3" fill="none"/><path d="M142 66l15 8-7 6z" fill="#2a2a2a"/>
<rect x="160" y="58" width="66" height="42" rx="3" fill="#1e2433"/><rect x="164" y="62" width="58" height="34" fill="url(#m)"/><path d="M170 70h30M170 77h40M170 84h24" stroke="#d9efff" stroke-width="2.5" opacity=".75"/><rect x="189" y="100" width="8" height="6" fill="#1e2433"/>
<rect x="118" y="106" width="156" height="8" rx="2" fill="#5a3b22"/><rect x="126" y="114" width="8" height="30" fill="#4a2f1a"/><rect x="258" y="114" width="8" height="30" fill="#4a2f1a"/><rect x="218" y="114" width="40" height="22" fill="#6b4a2a"/><rect x="232" y="123" width="12" height="3" rx="1" fill="#d9a441"/>
<rect x="172" y="103" width="40" height="3" rx="1" fill="#2a3040"/><rect x="186" y="124" width="34" height="8" rx="3" fill="#2c2c34"/><rect x="201" y="132" width="4" height="10" fill="#2c2c34"/><path d="M190 143h26" stroke="#2c2c34" stroke-width="3"/>
<ellipse cx="196" cy="166" rx="74" ry="9" fill="#3f5e7a" opacity=".5"/><path d="M286 140h20l-3-18h-14z" fill="#c9774a"/><path d="M296 122c-12-10-14-24-6-30 4 8 6 18 6 30zm0 0c8-12 18-16 24-12-6 6-14 10-24 12zm0 0c-4-14 0-26 8-30 2 10-2 22-8 30z" fill="#4f8a4a"/></svg>`;
const HT_DRAWN = { office: "data:image/svg+xml," + encodeURIComponent(HT_OFFICE_SVG.replace(/\n/g, "")) };
const htArtUrl = art => HT_DRAWN[art] || `art/${art}.webp`;
const htSpaceArt = sp => HT_SPACE_ART[sp.key] || (sp.area === "outdoor" ? "backyard" : sp.area === "systems" ? "systems" : "living");
let HT_ART_ASKED = false;
function htPreloadArt() {            // only on a phone with the new look on, and only with pictures on; the worker keeps them
  if (HT_ART_ASKED || S.photo === false) return; HT_ART_ASKED = true;
  HT_ART.forEach(n => fetch(`art/${n}.webp`).catch(() => {}));
}
const htBand = (art, alt) => S.photo === false ? "" : `<div class="ht-band" style="background-image:url('${htArtUrl(art)}')" role="img" aria-label="${esc(alt || "")}"></div>`;
const htYmd = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));

function htTopHtml(home) {
  const due = htComing(3).length;                                        // late, or due in the next 3 days
  return `<div class="ht-top"><span class="ht-logo" aria-hidden="true">${HT_LOGO}</span>
    <div class="ht-brand"><b>Home Hub</b>${home ? `<small class="ht-by">by Marvel Corp</small>` : `<small>${esc(HT_TAB_NAME[TAB] || "")}</small>`}${navigator.onLine === false ? ` <span class="offline-pill">🟠 Offline</span>` : ""}</div>
    <button class="ht-gear ht-bell" data-htgo="reminders" aria-label="Reminders${due ? `, ${due} due soon` : ""}">${HI.bell}${due ? `<i class="ht-belldot" aria-hidden="true"></i>` : ""}</button><button class="ht-gear stm-hd" data-stm="1" aria-label="Share the Magic - share this app">✨</button><button class="ht-gear" data-htgo="settings" aria-label="Settings">${HI.gear}</button></div>${home ? `<p class="ht-tag">Transform · Organize · Improve · Enjoy</p>` : ""}`;
}
// The hidden hero's must-see chips (new version, Install, Pro paused / ending, backup waiting), all of them for this one read.
function htNoticesHtml() {
  const was = CHIPS_ALL; CHIPS_ALL = true; let html = "";
  try { html = heroHtml(); } finally { CHIPS_ALL = was; }
  const box = document.createElement("template"); box.innerHTML = html;
  const keep = [...box.content.querySelectorAll(".chips > [data-update], .chips > [data-install], .chips > [data-prolapse], .chips > [data-cloudask]" + (needTap().includes("sheet") ? ", .chips > [data-syncall]" : ""))];   // v2.12: and the sheet's "Tap to sync"
  return keep.length ? `<div class="ht-notices">${keep.map(c => c.outerHTML).join("")}</div>` : "";
}

// ---- what's coming up: the rooms' dated tasks (home.js) and the Upkeep list (the Home card), in date order. Read only.
function htComing(within) {
  const t = today(), end = within != null ? addDays(t, within) : "9999-12-31";
  const rooms = house().spaces.flatMap(sp => openTasks(sp).filter(x => htYmd(x.due) && x.due <= end).map(x => ({ day: x.due, title: x.title, where: sp.name, icon: sp.icon, act: `data-hspace="${esc(sp.id)}" data-htabgo="tasks"` })));
  const up = typeof upkeepDue === "function" ? (S.upkeep || []).filter(x => x.area === "home").map(x => ({ x, day: upkeepNext(x) })).filter(o => htYmd(o.day) && o.day <= end)
    .map(({ x, day }) => ({ day, title: x.name, where: "Upkeep", icon: "🧰", act: 'data-shellgo="upkeep"' })) : [];
  return [...rooms, ...up].sort((a, b) => a.day.localeCompare(b.day));
}
const htWhen = d => { const n = daysUntil(d); return n < 0 ? `${-n} day${n === -1 ? "" : "s"} late` : n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`; };
const htRow = x => `<button class="ht-row" ${x.act}><span class="ht-rowic" aria-hidden="true">${esc(x.icon)}</span><span class="grow"><b>${esc(x.title)}</b><small>${esc(x.where)} · ${esc(prettyDate(x.day))}</small></span>
    <span class="ht-pill ${daysUntil(x.day) < 0 ? "late" : daysUntil(x.day) <= 14 ? "soon" : ""}">${esc(htWhen(x.day))}</span></button>`;

// ---- YOUR HOUSE (his board): the home, its spaces, the next thing due, and tonight's weather warning when there is one
function htHouseCardHtml() {
  const h = house(), sp = h.spaces, typeName = (HOME_TYPES.find(x => x[0] === h.type) || [, "🏡 My home"])[1].replace(/^\S+\s/, "My ");
  const nx = htComing()[0];
  // the house's warning: tonight's freeze first; the day's own warnings only until 6 PM (the board's "Freeze tonight" strip)
  const al = typeof wxAlerts === "function" ? wxAlerts(today()) : [], late = new Date().getHours() >= 18;
  const wx = ["freeze", "ice", "snow", "storm", "heat", "wind"].filter(k => !late || k === "freeze").map(k => al.find(a => a.key === k)).find(Boolean) || null;
  return `<section class="ht-house"><h3><span class="ht-hic" aria-hidden="true">${HI.home}</span>Your House</h3>
    <button class="ht-housebody" data-shellgo="rooms"><b class="ht-hname">${esc(typeName)}</b>
      <span class="ht-hline"><span aria-hidden="true">🏠</span>${sp.length} space${sp.length === 1 ? "" : "s"}</span>
      <span class="ht-hline"><span aria-hidden="true">📅</span>${nx ? `Next due: ${esc(nx.title)} - ${esc(htWhen(nx.day))}` : "Nothing due yet. Add a task in any room"}</span></button>
    ${wx ? `<button class="ht-alert" data-htgo="weather"><span aria-hidden="true">${esc(wx.icon)}</span><span>${esc(wx.text)}</span></button>` : ""}</section>`;
}

// ---- the 12 tiles (his board, his order). Each opens what Home Hub already has.
function htTiles() {
  const sp = house().spaces, n = a => sp.filter(x => x.area === a).length, coming = htComing(14).length;
  return [
    ["sofa", "Rooms", 'data-shellgo="rooms" data-htarea="indoor"', `${n("indoor")}`, "t-rooms"],
    ["trees", "Outdoors", 'data-shellgo="rooms" data-htarea="outdoor"', `${n("outdoor")}`, "t-out"],
    ["gear", "Systems", 'data-shellgo="rooms" data-htarea="systems"', `${n("systems")}`, "t-sys"],
    ["tools", "Upkeep", 'data-shellgo="upkeep"', "", "t-up"],
    ["cal", "Coming Up", 'data-htgo="coming"', coming ? `${coming} soon` : "", "t-coming"],
    ["chart", "Home Value", 'data-htgo="value"', "", "t-value"],
    ["bill", "Bills Due", 'data-htgo="bills"', "", "t-bills"],
    ["check", "To-Do", 'data-htgo="todos"', "", "t-todo"],
    ["list", "Lists", 'data-htgo="lists"', "", "t-lists"],
    ["weather", "Weather", 'data-htgo="weather"', "", "t-wx"],
    ["ask", "Ask Home Hub", 'data-ask="open"', "", "t-ask"],
    ["plus", "Add a Space", 'data-haddspace="indoor"', "", "t-add"],
  ];
}
const htTileHtml = t => `<button class="ht-tile ${t[4] || ""}" ${t[2]}><span class="ht-ic" aria-hidden="true">${HI[t[0]] || ""}</span><b>${esc(t[1])}</b>${t[3] ? `<small>${esc(t[3])}</small>` : ""}</button>`;

function htHomeHtml() {
  const up = htComing(30).slice(0, 4);
  return `<section class="ht-hero">${htTopHtml(true)}${htHouseCardHtml()}</section>` + htNoticesHtml()
    + `<nav class="ht-grid ht-main" aria-label="Home Hub">${htTiles().map(htTileHtml).join("")}</nav>`
    + htRoomStripHtml() + htTransformHtml()
    + `<div class="ht-trio">${htProjCardHtml()}${htValueCardHtml()}<section class="ht-card ht-below"><h4>Home Maintenance</h4>${up.length ? up.map(htRow).join("") : `<p class="ht-note">Nothing in the next 30 days. Open a room and add a task, like "Change HVAC filter".</p>`}
      <button class="ht-more-link" data-htgo="coming">See everything coming up ${HT_CHEV}</button></section></div>`;
}

// ---- ROOMS: Indoors / Outdoors / Systems, a picture tile per space (his board), the same counts as the old dashboard, Add on each
function htRoomsHtml() {
  const h = house(), all = h.spaces, items = all.reduce((n, s) => n + s.items.length, 0), open = all.reduce((n, s) => n + openTasks(s).length, 0);
  const tile = s => { const o = openTasks(s), late = o.some(t => t.due && t.due < today());
    return `<button class="ht-space" data-hspace="${esc(s.id)}">${S.photo === false ? `<span class="ht-spic" aria-hidden="true">${esc(s.icon)}</span>` : `<span class="ht-spimg" style="background-image:url('${htArtUrl(htSpaceArt(s))}')" aria-hidden="true"></span>`}
      <b>${esc(s.name)}</b><small>${s.items.length} item${s.items.length === 1 ? "" : "s"} · ${o.length} task${o.length === 1 ? "" : "s"}${late ? " · late" : ""}</small></button>`; };
  const group = ([area, label]) => { const list = all.filter(s => s.area === area);
    return `<h4 class="ht-group" id="ht-${area}"><span aria-hidden="true">${label.split(" ")[0]}</span> ${esc(label.replace(/^\S+\s/, ""))}<small>${list.length}</small></h4>
      <div class="ht-spaces">${list.map(tile).join("")}<button class="ht-space add" data-haddspace="${area}"><span class="ht-spic" aria-hidden="true">＋</span><b>Add</b><small>${area === "systems" ? "a system" : area === "outdoor" ? "an outdoor space" : "a room"}</small></button></div>`; };
  return `<section class="ht-stats"><div><b>${all.length}</b><small>Rooms & spaces</small></div><div><b>${items}</b><small>Items tracked</small></div><div><b>${open}</b><small>Open tasks</small></div></section>`
    + HOME_AREAS.map(group).join("");
}
// ---- UPKEEP: the Upkeep list (the Home card, with its Done buttons) and every room's open tasks in one list
function htUpkeepHtml(cardHtml) {
  const tasks = house().spaces.flatMap(sp => openTasks(sp).map(t => ({ sp, t }))).sort((a, b) => (a.t.due || "9999").localeCompare(b.t.due || "9999"));
  const card = cardHtml("home").replace('<span class="ci">🏠</span>Home<', '<span class="ci">🧰</span>Upkeep<');   // his board calls it Upkeep; the same card, its title only
  return htBand("toolbox", "A workbench with tools") + card
    + `<section class="ht-card"><h4>Room tasks</h4>${tasks.length ? tasks.map(({ sp, t }) => `<button class="ht-row" data-hspace="${esc(sp.id)}" data-htabgo="tasks"><span class="ht-rowic" aria-hidden="true">${esc(sp.icon)}</span>
        <span class="grow"><b>${esc(t.title)}</b><small>${esc(sp.name)}${t.every ? ` · every ${t.every === 1 ? "month" : `${esc(String(t.every))} months`}` : ""}</small></span>
        ${t.due ? `<span class="ht-pill ${t.due < today() ? "late" : dueSoon(t) ? "soon" : ""}">${esc(htWhen(t.due))}</span>` : `<span class="ht-pill">no date</span>`}</button>`).join("")
      : `<p class="ht-note">No open room tasks. Open a room to add one.</p>`}</section>`;
}
// ---- MONEY: Bills Due and Home Value, the cards Home Hub already has
function htMoneyHtml(cardHtml) {
  return `<button class="ht-linkcard" data-htgo="budget"><span aria-hidden="true">💰</span>Costs & Budget<small>projects + bills</small>${HT_CHEV}</button>`
    + cardHtml("bills") + (typeof hpvCardHtml === "function" ? hpvCardHtml() : "");
}
// ---- MORE: everything, by what it's for
const htPassOffered = () => switchOn("PRO_GATE") && !STORE_MODE;          // never in the Play app (no Pro wording outside ⚙ there)
function htMoreHtml(cardHtml) {
  const groups = [
    ["Your home", [["sofa", "Rooms", 'data-shellgo="rooms" data-htarea="indoor"', ""], ["trees", "Outdoors", 'data-shellgo="rooms" data-htarea="outdoor"', ""],
      ["gear", "Systems", 'data-shellgo="rooms" data-htarea="systems"', ""], ["plus", "Add a Space", 'data-haddspace="indoor"', ""], ["cal", "Coming Up", 'data-htgo="coming"', ""], ["tools", "Upkeep", 'data-shellgo="upkeep"', ""],
      ["proj", "Projects", 'data-htgo="projects"', ""], ["brush", "Paint Colors", 'data-htgo="paint"', ""]]],
    ["Money", [["bill", "Bills Due", 'data-htgo="bills"', ""], ["coins", "Costs & Budget", 'data-htgo="budget"', ""], typeof hpvOn === "function" && hpvOn() && ["chart", "Home Value", 'data-htgo="value"', ""]]],
    ["Every day", [["check", "To-Do", 'data-htgo="todos"', ""], ["list", "Lists", 'data-htgo="lists"', ""], ["weather", "Weather", 'data-htgo="weather"', ""]]],
    ["Tools", [["cal", "Calendar", 'data-bx="cal"', "every date"], ["note", "Notes", 'data-bx="notes"', ""], ["calc", "Calculator", 'data-bx="calc"', ""]]],   // v1.73 basics.js
    ["This app", [["ask", "Ask Home Hub", 'data-ask="open"', ""], ["bell", "Reminders", 'data-htgo="reminders"', ""],
      htPassOffered() && ["star", proName(), 'data-htgo="passsettings"', ""], ["gear", "Settings", 'data-htgo="settings"', ""],
      htNight() ? ["sun", "Day Look", 'data-htgo="look:tiles"', "cream + brass"] : ["moon", "Night Look", 'data-htgo="look:night"', "navy + gold"],
      ["palette", "Classic Look", 'data-htgo="classic"', "the old screen"]]]];
  return groups.map(([h, T]) => { const t = T.filter(Boolean);
      return `<h4 class="ht-group">${esc(h)}</h4><nav class="ht-grid ht-more" aria-label="${esc(h)}">${t.map(x => htTileHtml([...x, "t-plain"])).join("")}</nav>`; }).join("")
    + cardHtml("family");
}

// ============================================================ 12/11 TRANSFORM MY HOME (Scott's 11/25 board, the no-cost part)
// ---- projects: S.house.projects, cleaned on every read (a backup or another phone can hand us anything)
const HT_PSTAT = [["doing", "🔨", "In progress"], ["planned", "📝", "Planned"], ["idea", "💡", "Idea"], ["done", "✅", "Done"]];
const htPStat = p => HT_PSTAT.find(x => x[0] === (p && p.status)) || HT_PSTAT[1];
const HT_PHOTO_ID = /^[a-z0-9]{6,40}$/i;
let HT_PEDIT = null, HT_PDEL = null;                                     // the project open on the Projects screen ("new" = the add form); Remove asked once
function htProjects() {
  const h = house(); if (!Array.isArray(h.projects)) h.projects = [];
  const ids = new Set();
  h.projects = h.projects.filter(p => p && typeof p === "object" && typeof p.id === "string" && /^[\w-]{1,40}$/.test(p.id) && !ids.has(p.id) && ids.add(p.id) && typeof p.name === "string" && p.name.trim());
  h.projects.forEach(p => {
    p.name = p.name.trim().slice(0, 80);
    if (!HT_PSTAT.some(x => x[0] === p.status)) p.status = "planned";
    ["budget", "spent"].forEach(k => { const n = Number(p[k]); if (Number.isFinite(n) && n > 0 && n < 1e8) p[k] = Math.round(n * 100) / 100; else delete p[k]; });
    if (typeof p.room !== "string" || !h.spaces.some(x => x.id === p.room)) delete p.room;
    if (typeof p.note === "string" && p.note.trim()) p.note = p.note.slice(0, 500); else delete p.note;
    ["before", "after"].forEach(k => { if (typeof p[k] !== "string" || !HT_PHOTO_ID.test(p[k])) delete p[k]; });
    if (!htYmd(p.added)) p.added = today();
    if (p.status === "done") { if (!htYmd(p.doneOn)) p.doneOn = today(); } else delete p.doneOn;
    if (p.status !== "done" || !HT_PSTAT.some(x => x[0] === p.was && x[0] !== "done")) delete p.was;   // what it was before the tick, so un-ticking puts it back
  });
  return h.projects;
}
const htMoney = n => "$" + (Math.round(Number(n || 0) * 100) / 100).toLocaleString("en-US", { minimumFractionDigits: Number(n || 0) % 1 ? 2 : 0, maximumFractionDigits: 2 });
const htRoomName = id => { const sp = id && spaceById(id); return sp ? sp.name : ""; };
const htPCost = p => p.budget ? `${htMoney(p.spent || 0)} of ${htMoney(p.budget)}` : p.spent ? `${htMoney(p.spent)} spent` : "";
const HT_PORDER = { doing: 0, planned: 1, idea: 2, done: 3 };
const htPSort = (a, b) => HT_PORDER[a.status] - HT_PORDER[b.status] || String(b.doneOn || b.added).localeCompare(String(a.doneOn || a.added)) || a.name.localeCompare(b.name);
const htProjRow = p => { const done = p.status === "done", room = htRoomName(p.room), cost = htPCost(p);
  return `<div class="ht-prow"><button class="ht-pchk${done ? " on" : ""}" data-htpdone="${esc(p.id)}" aria-pressed="${done}" aria-label="${esc(p.name)}: ${done ? "done" : "mark done"}">${done ? "✓" : ""}</button>
    <button class="ht-row" data-htproj="${esc(p.id)}"><span class="grow"><b>${esc(p.name)}</b><small>${esc(htPStat(p)[1] + " " + htPStat(p)[2])}${room ? ` · ${esc(room)}` : ""}${cost ? ` · ${esc(cost)}` : ""}</small></span>${HT_CHEV}</button></div>`; };

// ---- photos: this phone's own IndexedDB (homehub.photos), never in S or the backup; Erase empties it (app.js ERASE_DBS)
let HT_DB = null; const HT_IMG = {};
const htDb = () => HT_DB || (HT_DB = new Promise((ok, no) => { const r = indexedDB.open("homehub.photos", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("pics"); r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); HT_DB = null; }; ok(r.result); }; r.onerror = () => { HT_DB = null; no(r.error); }; }));
const htIdb = async (mode, fn) => { const db = await htDb(); return new Promise((ok, no) => { const t = db.transaction("pics", mode), r = fn(t.objectStore("pics"));
  t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error || new Error("not saved")); }); };
async function htShrink(file, max) {
  const url = URL.createObjectURL(file);
  try { const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("not a photo")); i.src = url; });
    const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k)); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", .84);
  } finally { URL.revokeObjectURL(url); }
}
async function htPhotoPut(data) { const id = uid() + uid(); await htIdb("readwrite", st => st.put(data, id)); HT_IMG[id] = data; return id; }
const htPhotoDel = id => { if (!id) return; delete HT_IMG[id]; try { htIdb("readwrite", st => st.delete(id)).catch(() => {}); } catch (e) { /* private mode */ } };
async function htPaintImgs() {
  if (typeof document === "undefined") return;
  for (const im of document.querySelectorAll("#cards img[data-htimg]")) {
    const id = im.dataset.htimg; if (!id || im.dataset.htdone === id) continue;
    im.dataset.htdone = id;
    try { const d = HT_IMG[id] || (HT_IMG[id] = await htIdb("readonly", st => st.get(id))); if (d) im.src = d; else { delete HT_IMG[id]; im.closest(".ht-ph, .ht-ba") && im.closest(".ht-ph, .ht-ba").classList.add("gone"); } }
    catch (e) { /* private mode: the frame stays empty */ }
  }
}
const htBaHtml = p => `<div class="ht-ba" style="--ba:50%"><img data-htimg="${esc(p.after)}" alt="After: ${esc(p.name)}"><div class="ht-ba-before"><img data-htimg="${esc(p.before)}" alt="Before: ${esc(p.name)}"></div>
  <span class="ht-ba-line" aria-hidden="true"></span><span class="ht-ba-knob" aria-hidden="true">‹ ›</span><span class="ht-ba-tag b" aria-hidden="true">Before</span><span class="ht-ba-tag a" aria-hidden="true">After</span>
  <input type="range" min="0" max="100" value="50" data-htba="1" aria-label="Slide between Before and After"><em class="ht-ba-gone">A photo isn't on this phone</em></div>`;
const htPhSlot = (p, k) => { const word = k === "before" ? "Before" : "After";
  return `<div class="ht-phwrap"><label class="ht-ph${p[k] ? " has" : ""}"><em>${word}</em>${p[k] ? `<img data-htimg="${esc(p[k])}" alt="${word} photo">` : `<span>📷<br>Add ${k === "before" ? "a Before" : "an After"} photo</span>`}
    <input type="file" accept="image/*" data-htphoto="${k}" data-htpid="${esc(p.id)}" aria-label="${p[k] ? "Change" : "Add"} the ${word} photo"></label>${p[k] ? `<button class="ht-phdel" data-htphotodel="${k}" data-htpid="${esc(p.id)}">Remove ${word}</button>` : ""}</div>`; };

// ---- HOME: My Rooms (his six picture tiles, from the user's own spaces)
function htRoomStripHtml() {
  const sp = house().spaces.filter(x => x.area !== "systems"), pick = [], take = x => { if (x && !pick.includes(x) && pick.length < 6) pick.push(x); };
  ["living", "kitchen", "main_bed", "bath"].forEach(k => take(sp.find(x => x.key === k)));
  take(["patio", "backyard", "pool", "garden", "front_yard"].map(k => sp.find(x => x.key === k)).find(Boolean) || sp.find(x => x.area === "outdoor"));   // his "Outdoor Living"
  take(sp.find(x => x.key === "office")); sp.forEach(take);
  if (!pick.length) return "";
  return `<div class="ht-striphead"><h4>My Rooms</h4><button class="ht-alllink" data-shellgo="rooms">All ${HT_CHEV}</button></div>
    <nav class="ht-rooms6" aria-label="My rooms">${pick.map(x => `<button class="ht-room6" data-hspace="${esc(x.id)}">${S.photo === false ? `<span class="ht-spic" aria-hidden="true">${esc(x.icon)}</span>`
      : `<span class="ht-r6img" style="background-image:url('${htArtUrl(htSpaceArt(x))}')" aria-hidden="true"></span>`}<b>${esc(x.name)}</b></button>`).join("")}</nav>`;
}
// ---- HOME: Transform My Home - the newest project with both photos, as a slider; otherwise how to start one
function htTransformHtml() {
  const ba = htProjects().filter(p => p.before && p.after).sort((a, b) => String(b.doneOn || b.added).localeCompare(String(a.doneOn || a.added)))[0];
  return `<section class="ht-card ht-transform"><h3>Transform My Home</h3><p class="ht-tfsub">Your photos · Your style · Your budget</p>
    ${ba ? `${htBaHtml(ba)}<button class="ht-tfname" data-htproj="${esc(ba.id)}">${esc(ba.name)}${htRoomName(ba.room) ? ` · ${esc(htRoomName(ba.room))}` : ""} ${HT_CHEV}</button>`
      : `<p class="ht-note">Snap a Before photo when a project starts and an After when it's done, then slide between them here.</p>`}
    <div class="ht-tfbtns"><button data-htgo="${ba ? "projects" : "projadd"}"><span aria-hidden="true">📷</span>${ba ? "My Projects" : "Start a Project"}</button>
      <button data-htgo="paint"><span aria-hidden="true">🎨</span>Try Paint Colors</button><button data-htgo="budget"><span aria-hidden="true">💰</span>Costs & Budget</button></div></section>`;
}
// ---- HOME: My Home Projects (open first), Home Value (the estimate Home Value already keeps)
function htProjCardHtml() {
  const ps = htProjects(), top = ps.slice().sort(htPSort).slice(0, 3);
  return `<section class="ht-card ht-projcard"><h4>My Home Projects</h4>${top.length ? top.map(htProjRow).join("") : `<p class="ht-note">No projects yet. A patio, new lights, a cleaner garage: add one and track it to done.</p>`}
    <button class="ht-more-link" data-htgo="${ps.length ? "projects" : "projadd"}">${ps.length ? `See all ${ps.length} project${ps.length === 1 ? "" : "s"}` : "＋ Add a project"} ${HT_CHEV}</button></section>`;
}
function htValueCardHtml() {
  if (typeof hpvOn !== "function" || !hpvOn()) return "";
  const v = typeof hpvState === "function" ? hpvState() : null, est = v && Number(v.est), yoy = v && Number(v.yoy);
  return `<section class="ht-card ht-valcard"><h4>Home Value Tracker</h4><button class="ht-valbody" data-htgo="value">${est > 0
    ? `<small>Estimated home value</small><b class="ht-valbig">${hpvMoney(est)}</b>${Number.isFinite(yoy) ? `<span class="ht-valyoy ${yoy >= 0 ? "up" : "down"}">${yoy >= 0 ? "▲" : "▼"} ${Math.abs(yoy * 100).toFixed(1)}% vs a year ago (local sales)</span>` : ""}`
    : `<b class="ht-valask">What's your home worth?</b><small>A free estimate from local home sales</small>`}${HT_CHEV}</button></section>`;
}

// ---- PROJECTS screen: the list by status, or one project (its Before / After, its form)
function htProjectsHtml() {
  const ps = htProjects();
  if (HT_PEDIT) { const p = HT_PEDIT === "new" ? null : ps.find(x => x.id === HT_PEDIT); if (HT_PEDIT === "new" || p) return htProjEditHtml(p); HT_PEDIT = null; }
  const sum = k => ps.reduce((n, p) => n + (p[k] || 0), 0), open = ps.filter(p => p.status !== "done").length;
  return htBackHtml("My Projects", `<button class="ht-plus" data-htgo="projadd" aria-label="Add a project">＋</button>`)
    + `<section class="ht-stats ht-money"><div><b>${open}</b><small>Open</small></div><div><b>${esc(htMoney(sum("budget")))}</b><small>Budget</small></div><div><b>${esc(htMoney(sum("spent")))}</b><small>Spent</small></div></section>`
    + (ps.length ? HT_PSTAT.map(([k, ic, l]) => { const list = ps.filter(p => p.status === k).sort(htPSort);
        return list.length ? `<section class="ht-card"><h4>${ic} ${esc(l)} <small>${list.length}</small></h4>${list.map(htProjRow).join("")}</section>` : ""; }).join("")
      : `<section class="ht-card"><p class="ht-note">Plan a patio, new kitchen lights, a garage clean-out. Give it a budget, log what you spend, and snap a Before and an After.</p>
          <button class="btn" data-htgo="projadd">＋ Add a project</button></section>`)
    + `<button class="ht-linkcard" data-htgo="budget"><span aria-hidden="true">💰</span>Costs & Budget<small>projects + bills</small>${HT_CHEV}</button>`;
}
function htProjEditHtml(p) {
  const v = p || {}, id = p ? p.id : "new", sp = house().spaces;
  return htBackHtml(p ? p.name : "New Project", "", 'data-htgo="projlist"')
    + (p ? `<section class="ht-card ht-baedit"><h4>Before & After</h4>${p.before && p.after ? htBaHtml(p) : ""}<div class="ht-photos">${htPhSlot(p, "before")}${htPhSlot(p, "after")}</div>
        <p class="ht-note">Your own photos, kept on this phone only.</p></section>` : "")
    + `<section class="ht-card"><form class="ht-pform" data-htprojform="${esc(id)}" autocomplete="off">
      <label>Project<input name="name" required maxlength="80" value="${esc(v.name || "")}" placeholder="Backyard patio upgrade"></label>
      <label>Room or space<select name="room"><option value="">Whole home</option>${sp.map(x => `<option value="${esc(x.id)}"${v.room === x.id ? " selected" : ""}>${esc(x.icon)} ${esc(x.name)}</option>`).join("")}</select></label>
      <label>Status<select name="status">${HT_PSTAT.map(([k, ic, l]) => `<option value="${k}"${(v.status || "planned") === k ? " selected" : ""}>${ic} ${esc(l)}</option>`).join("")}</select></label>
      <div class="ht-row2"><label>Budget ($)<input name="budget" inputmode="decimal" maxlength="12" value="${v.budget || ""}" placeholder="0"></label><label>Spent so far ($)<input name="spent" inputmode="decimal" maxlength="12" value="${v.spent || ""}" placeholder="0"></label></div>
      <label>Notes<textarea name="note" rows="3" maxlength="500" placeholder="Steps, sizes, who to call">${esc(v.note || "")}</textarea></label>
      <div class="ht-pbtns"><button class="btn" type="submit">${p ? "Save" : "Add project"}</button><button class="btn ghost" type="button" data-htgo="projlist">Cancel</button>${p ? `<button class="btn ghost ht-pdel" type="button" data-htpdel="${esc(p.id)}">${HT_PDEL === p.id ? "Tap again to remove" : "Remove"}</button>` : ""}</div>
    </form></section>`;
}
function htProjSave(f, data) {
  const list = htProjects(), name = String(data.name || "").trim().slice(0, 80);
  if (!name) { toast("Give the project a name"); return; }
  let p = f.dataset.htprojform !== "new" && list.find(x => x.id === f.dataset.htprojform);
  const isNew = !p; if (!p) { p = { id: uid() + uid(), added: today() }; list.push(p); }
  p.name = name; p.status = HT_PSTAT.some(x => x[0] === data.status) ? data.status : "planned";
  if (data.room && spaceById(data.room)) p.room = data.room; else delete p.room;
  ["budget", "spent"].forEach(k => { const n = Number(String(data[k] || "").replace(/[$,\s]/g, "")); if (Number.isFinite(n) && n > 0) p[k] = n; else delete p[k]; });
  p.note = String(data.note || "").trim();
  htProjects(); save();
  HT_PEDIT = isNew ? p.id : null; HT_PDEL = null; render(); window.scrollTo({ top: 0 });
  toast(isNew ? "Project added. Add a Before photo any time" : "Project saved");
}

// ---- COSTS & BUDGET: the projects' money with the Bills (each bill once a month, as Bills Due counts it)
function htBudgetHtml() {
  const ps = htProjects(), sum = k => ps.reduce((n, p) => n + (p[k] || 0), 0), budget = sum("budget"), spent = sum("spent");
  const left = ps.filter(p => p.status !== "done").reduce((n, p) => n + Math.max(0, (p.budget || 0) - (p.spent || 0)), 0);
  const bills = (Array.isArray(S.bills) ? S.bills : []).reduce((n, b) => n + (Number(b && b.amount) > 0 ? Number(b.amount) : 0), 0);
  const up = typeof upcomingBills === "function" ? upcomingBills().slice(0, 3) : [], withCost = ps.filter(p => p.budget || p.spent).sort(htPSort);
  const bar = p => { const pc = p.budget ? Math.min(100, Math.round((p.spent || 0) / p.budget * 100)) : 100, over = p.budget && (p.spent || 0) > p.budget;
    return `<button class="ht-row ht-brow" data-htproj="${esc(p.id)}"><span class="grow"><b>${esc(p.name)}</b><small>${esc(htPCost(p))}${over ? " · over budget" : ""}</small>
      <span class="ht-pbar" aria-hidden="true"><i class="${over ? "over" : ""}" style="width:${pc}%"></i></span></span>${HT_CHEV}</button>`; };
  return htBackHtml("Costs & Budget") + htBand("bills", "A notebook and a calculator on a desk")
    + `<section class="ht-stats ht-money"><div><b>${esc(htMoney(bills))}</b><small>Bills a month</small></div><div><b>${esc(htMoney(budget))}</b><small>Project budgets</small></div><div><b>${esc(htMoney(spent))}</b><small>Spent on projects</small></div></section>`
    + `<section class="ht-card ht-together"><h4>Home costs together</h4>
      <div class="ht-sumrow"><span>Bills each month</span><b>${esc(htMoney(bills))}</b></div>
      <div class="ht-sumrow"><span>Still to spend on open projects</span><b>${esc(htMoney(left))}</b></div>
      <div class="ht-sumrow tot"><span>This month's bills + projects left</span><b>${esc(htMoney(bills + left))}</b></div>
      <p class="ht-note">Bills come from Bills Due, each one once a month. Projects are your budgets minus what you've spent so far.</p></section>`
    + `<section class="ht-card"><h4>Projects</h4>${withCost.length ? withCost.map(bar).join("") : `<p class="ht-note">No project has a budget yet. Open a project and add one.</p>`}
      <button class="ht-more-link" data-htgo="projects">My Projects ${HT_CHEV}</button></section>`
    + `<section class="ht-card"><h4>Next bills</h4>${up.length ? up.map(b => `<button class="ht-row" data-htgo="bills"><span class="ht-rowic" aria-hidden="true">🧾</span><span class="grow"><b>${esc(b.name || "Bill")}</b>
        <small>${Number(b.amount) > 0 ? `${esc(htMoney(b.amount))} · ` : ""}${esc(prettyDate(b.due))}</small></span><span class="ht-pill ${daysUntil(b.due) < 0 ? "late" : daysUntil(b.due) <= 7 ? "soon" : ""}">${esc(htWhen(b.due))}</span></button>`).join("")
        : `<p class="ht-note">No bills yet. Add them on Bills Due.</p>`}<button class="ht-more-link" data-htgo="bills">Bills Due ${HT_CHEV}</button></section>`;
}

// ---- TRY PAINT COLORS: plain named colors (no paint brands), a drawn room to see them on, saved as a line in the room's notes
const HT_PAINTS = [["Warm White", "#f3ede1"], ["Cream", "#efe2c2"], ["Soft Gray", "#c9c9c4"], ["Greige", "#bdb3a3"], ["Taupe", "#a39382"], ["Sage Green", "#a3b18a"],
  ["Forest Green", "#3f5e45"], ["Sky Blue", "#a9c8de"], ["Navy Blue", "#24365a"], ["Teal", "#2f7f80"], ["Lavender", "#c4b5d9"], ["Blush Pink", "#e8c3bd"],
  ["Butter Yellow", "#f2dc8e"], ["Terracotta", "#c06b4a"], ["Charcoal", "#3c3f44"], ["Black", "#1d1d1f"]];
const HT_HEX = /^#[0-9a-f]{6}$/i, HT_PAINT_LINE = /🎨 Paint: ([^\n()]{1,40}) \((#[0-9a-fA-F]{6})\)/g;
let HT_PAINT = null, HT_PAINT_ROOM = null;                               // the color being tried; the room the Paint Colors screen is on
function htPaintsSaved(sp) { const out = []; String(sp.notes || "").replace(HT_PAINT_LINE, (m, n, h) => { if (!out.some(x => x[1].toLowerCase() === h.toLowerCase())) out.push([n.trim(), h.toLowerCase()]); return m; }); return out; }
const htWallSvg = (hex, name) => `<svg class="ht-paintprev" viewBox="0 0 320 150" role="img" aria-label="A room with ${esc(name)} walls"><rect width="320" height="150" fill="${hex}"/>
  <path d="M0 0h26v118H0z" fill="#000" opacity=".13"/><path d="M294 0h26v118h-26z" fill="#000" opacity=".13"/><rect y="118" width="320" height="32" fill="#a77a4f"/><rect y="114" width="320" height="5" fill="#f4efe6"/>
  <rect x="190" y="22" width="70" height="58" rx="2" fill="#f4efe6"/><rect x="195" y="27" width="60" height="48" fill="#bfe0f2"/><path d="M225 27v48M195 51h60" stroke="#f4efe6" stroke-width="3"/>
  <rect x="44" y="30" width="46" height="34" fill="#f4efe6"/><rect x="48" y="34" width="38" height="26" fill="#d9c7a0"/>
  <path d="M36 96h120v22H36z" fill="#5d6b7a"/><rect x="30" y="84" width="16" height="34" rx="5" fill="#4e5b69"/><rect x="146" y="84" width="16" height="34" rx="5" fill="#4e5b69"/><rect x="44" y="80" width="104" height="20" rx="6" fill="#66758a"/>
  <path d="M278 118l4-22h12l4 22z" fill="#c9774a"/><path d="M288 96c-10-8-12-20-5-26 4 7 5 16 5 26zm0 0c7-10 15-13 20-10-5 5-12 8-20 10z" fill="#4f8a4a"/>
  <rect x="172" y="66" width="3" height="52" fill="#3a3a3a"/><path d="M164 58h19l-4 10h-11z" fill="#efe2c0"/></svg>`;
function htPaintHtml(sp) {
  const saved = htPaintsSaved(sp), cur = HT_PAINT && HT_HEX.test(HT_PAINT[1]) ? HT_PAINT : saved[0] || HT_PAINTS[0], hex = cur[1].toLowerCase(), have = saved.some(x => x[1] === hex);
  return `<section class="ht-card ht-paint"><h4>🎨 Try Paint Colors</h4>${htWallSvg(hex, cur[0])}
    <p class="ht-paintname"><span class="ht-sw" style="--sw:${hex}" aria-hidden="true"></span><b>${esc(cur[0])}</b><small>${hex}</small></p>
    <div class="ht-paints">${HT_PAINTS.map(([n, h], i) => `<button data-htpaint="${i}" aria-pressed="${h === hex}"><span class="ht-sw" style="--sw:${h}" aria-hidden="true"></span>${esc(n)}</button>`).join("")}</div>
    <label class="ht-paintown">Your own color <input type="color" data-htpaintown="1" value="${hex}"></label>
    <button class="btn ht-paintsave" data-htpaintsave="${esc(sp.id)}"${have ? " disabled" : ""}>${have ? `✓ ${esc(cur[0])} is in ${esc(sp.name)}'s notes` : `Save ${esc(cur[0])} to ${esc(sp.name)}'s notes`}</button>
    ${saved.length ? `<h4>Saved for ${esc(sp.name)}</h4><div class="ht-saved">${saved.map(([n, h]) => `<span class="ht-savedc"><button data-htpaintpick="${h}" data-htpaintname="${esc(n)}"><span class="ht-sw" style="--sw:${h}" aria-hidden="true"></span>${esc(n)}</button><button class="ht-x" data-htpaintdel="${h}" data-htpsp="${esc(sp.id)}" aria-label="Take ${esc(n)} off the notes">×</button></span>`).join("")}</div>` : ""}
    <p class="ht-note">A screen shows color differently from a real wall: try a small patch on the wall first.</p></section>`;
}
function htPaintScreenHtml() {
  const rooms = house().spaces.filter(x => x.area !== "systems"), sp = rooms.find(x => x.id === HT_PAINT_ROOM) || rooms.find(x => x.area === "indoor") || rooms[0];
  if (!sp) return htBackHtml("Try Paint Colors") + `<section class="ht-card"><p class="ht-note">Add a room first, then try colors on it here.</p></section>`;
  HT_PAINT_ROOM = sp.id;
  return htBackHtml("Try Paint Colors") + `<section class="ht-card ht-paintroom"><label>Room <select data-htpaintroom="1">${rooms.map(x => `<option value="${esc(x.id)}"${x.id === sp.id ? " selected" : ""}>${esc(x.icon)} ${esc(x.name)}</option>`).join("")}</select></label></section>` + htPaintHtml(sp);
}
function htSetNotes(sp, text) {                                          // the notes box on screen takes it too, so a redraw can't put the old words back
  sp.notes = String(text || "").slice(0, 5000);
  const ta = document.querySelector(`textarea[data-hnotes="${CSS.escape(sp.id)}"]`); if (ta) { ta.value = sp.notes; ta.defaultValue = sp.notes; }
  save(); render();
}

// ---- taps, typing and photos for all of the above
document.addEventListener("click", e => {
  if (!e.target.closest || typeof MODE === "undefined" || MODE !== "home" || !htOn()) return;
  const b = e.target.closest("[data-htproj], [data-htpdone], [data-htpdel], [data-htphotodel], [data-htpaint], [data-htpaintpick], [data-htpaintsave], [data-htpaintdel]"); if (!b) return;
  const ds = b.dataset, ps = htProjects();
  if (ds.htproj) { if (!ps.some(x => x.id === ds.htproj)) return; if (HT_SCREEN !== "projects") { HT_FROM = HT_SCREEN || null; HT_SCREEN = "projects"; }
    HT_PEDIT = ds.htproj; HT_PDEL = null; render(); window.scrollTo({ top: 0 }); return; }
  if (ds.htpdone) { const p = ps.find(x => x.id === ds.htpdone); if (!p) return;
    if (p.status === "done") { p.status = HT_PSTAT.some(x => x[0] === p.was && x[0] !== "done") ? p.was : "doing"; delete p.was; } else { p.was = p.status; p.status = "done"; }
    htProjects(); save(); render(); toast(p.status === "done" ? `✅ ${p.name} - done` : `${p.name} - back to ${htPStat(p)[2].toLowerCase()}`); return; }
  if (ds.htpdel) { const p = ps.find(x => x.id === ds.htpdel); if (!p) return;
    if (HT_PDEL !== p.id) { HT_PDEL = p.id; render(); return; }
    htPhotoDel(p.before); htPhotoDel(p.after); house().projects = ps.filter(x => x !== p); HT_PEDIT = null; HT_PDEL = null; save(); render(); toast("Project removed"); return; }
  if (ds.htphotodel) { const p = ps.find(x => x.id === ds.htpid), k = ds.htphotodel; if (!p || !["before", "after"].includes(k)) return;
    htPhotoDel(p[k]); delete p[k]; save(); render(); return; }
  if (ds.htpaint !== undefined) { const c = HT_PAINTS[Number(ds.htpaint)]; if (c) { HT_PAINT = c; render(); } return; }
  if (ds.htpaintpick) { if (HT_HEX.test(ds.htpaintpick)) { HT_PAINT = [String(ds.htpaintname || "My color").slice(0, 40), ds.htpaintpick]; render(); } return; }
  if (ds.htpaintsave) { const sp = spaceById(ds.htpaintsave); if (!sp) return;
    const saved = htPaintsSaved(sp), cur = HT_PAINT && HT_HEX.test(HT_PAINT[1]) ? HT_PAINT : saved[0] || HT_PAINTS[0], hex = cur[1].toLowerCase();
    if (saved.some(x => x[1] === hex)) return;
    const name = String(cur[0]).replace(/[()\n]/g, "").trim().slice(0, 40) || "My color", old = String(sp.notes || "").replace(/\s+$/, "");
    htSetNotes(sp, (old ? old + "\n" : "") + `🎨 Paint: ${name} (${hex})`); toast(`🎨 ${name} saved to ${sp.name}'s notes`); return; }
  if (ds.htpaintdel) { const sp = spaceById(ds.htpsp), hex = String(ds.htpaintdel).toLowerCase(); if (!sp || !HT_HEX.test(hex)) return;
    htSetNotes(sp, String(sp.notes || "").split("\n").filter(l => !(l.includes("🎨 Paint:") && l.toLowerCase().includes(hex))).join("\n")); return; }
});
document.addEventListener("input", e => {
  const r = e.target; if (!r || !r.dataset || r.dataset.htba === undefined) return;
  const box = r.closest(".ht-ba"); if (box) box.style.setProperty("--ba", `${Math.max(0, Math.min(100, Number(r.value) || 0))}%`);
});
document.addEventListener("change", async e => {
  const t = e.target; if (!t || !t.dataset || typeof MODE === "undefined" || MODE !== "home") return;
  if (t.dataset.htpaintroom) { HT_PAINT_ROOM = t.value; render(); return; }
  if (t.dataset.htpaintown) { if (HT_HEX.test(t.value)) { HT_PAINT = ["My color", t.value.toLowerCase()]; render(); } return; }
  if (!t.dataset.htphoto) return;
  const k = t.dataset.htphoto, file = t.files && t.files[0], p = htProjects().find(x => x.id === t.dataset.htpid);
  if (!p || !file || !["before", "after"].includes(k)) return;
  try { const id = await htPhotoPut(await htShrink(file, 1280)); if (p[k]) htPhotoDel(p[k]); p[k] = id; save(); render(); toast(`${k === "before" ? "Before" : "After"} photo saved on this phone`); }
  catch (err) { toast("That photo couldn't be saved - try another"); }
});
document.addEventListener("submit", e => {                               // before ui.js's own form handler (this file loads first)
  const f = e.target; if (!f || !f.dataset || !f.dataset.htprojform || typeof MODE === "undefined" || MODE !== "home") return;
  e.preventDefault(); htProjSave(f, Object.fromEntries(new FormData(f)));
});

// ---- full screens
let HT_SCREEN = null, HT_FROM = null;
const htBackHtml = (t, right, attrs) => `<h2 class="ht-title"><button class="ht-back" ${attrs || 'data-htgo="back"'} aria-label="Back">${HI.back}</button><span class="grow">${esc(t)}${navigator.onLine === false ? `<span class="offline-pill">🟠 Offline</span>` : ""}</span>${right || `<span class="ht-titlepad" aria-hidden="true"></span>`}</h2>`;
const htAdd = (qa, what) => `<button class="ht-plus" data-qa="${qa}" aria-label="Add ${esc(what)}">＋</button>`;   // the + opens that screen's own add form
// A ROOM (his Kitchen screen): its picture, the four tabs, home.js's own pane with its forms and buttons.
function htSpaceHtml() {
  const sp = HOME_OPEN && spaceById(HOME_OPEN);
  if (!sp) { HT_SCREEN = null; return null; }
  const tabs = `<nav class="ht-tabs" aria-label="${esc(sp.name)}">${HOME_TABS.map(([k, , l]) => `<button class="${HOME_TAB === k ? "on" : ""}" data-htab="${k}" aria-pressed="${HOME_TAB === k}">${esc(l)}</button>`).join("")}</nav>`;
  return htBackHtml(sp.name) + htBand(htSpaceArt(sp), sp.name)
    + `<p class="ht-where">${esc((HOME_AREAS.find(a => a[0] === sp.area) || [, ""])[1])}${sp.floor ? ` · ${esc(sp.floor)}` : ""}</p>${tabs}<section class="ht-card ht-pane">${spacePane(sp)}</section>${HOME_TAB === "notes" && sp.area !== "systems" ? htPaintHtml(sp) : ""}`;
}
function htComingHtml() {
  const all = htComing(180);
  return htBackHtml("Coming Up") + `<section class="ht-card">${all.length ? all.map(htRow).join("") : `<p class="ht-note">Nothing with a date in the next 6 months. Add a task in any room, or a job on the Upkeep list.</p>`}</section>`;
}
function htScreenHtml(sc, cardHtml) {
  if (sc === "space") return htSpaceHtml();
  if (sc === "coming") return htComingHtml();
  if (sc === "projects") return htProjectsHtml();
  if (sc === "budget") return htBudgetHtml();
  if (sc === "paint") return htPaintScreenHtml();
  if (sc === "value") return htBackHtml("Home Value") + htBand("value", "A house at sunset") + (typeof hpvCardHtml === "function" && hpvCardHtml() ? hpvCardHtml() : `<section class="ht-card"><p class="ht-note">Home Value isn't on in this version.</p></section>`);
  if (sc === "bills") return htBackHtml("Bills Due", htAdd("bill", "a bill")) + htBand("bills", "A notebook and a calculator on a desk") + cardHtml("bills");
  if (sc === "todos") return htBackHtml("To-Do", htAdd("todo", "a to-do")) + cardHtml("todos");
  if (sc === "lists") return htBackHtml("Lists", htAdd("item", "a list item")) + cardHtml("lists");
  if (sc === "weather") return htBackHtml("Weather") + htBand("weather", "Frosty hills at sunrise") + cardHtml("weather");
  return null;
}

// Called by shell.js shellHtml() while the new look is on.
// A redraw from outside (coming back to the app, the weather landing, the phone going offline) rewrites #cards, and a room's form boxes with it.
// What's been typed goes back in the new boxes (Auto Hub's atSnapshotFields / atRefill). A form that just saved is left alone, so it shows what's stored.
let HT_SAVED_FORM = "";
const htFormSig = f => f ? Object.entries(f.dataset).map(([k, v]) => `${k}=${v}`).sort().join("&") : "";
function htFieldKey(el) { const n = el.name || el.id || (el.dataset.hnotes ? "notes" : ""); return n ? `${el.form ? htFormSig(el.form) : (el.dataset.hnotes ? `hnotes=${el.dataset.hnotes}` : "")}|${n}` : ""; }
function htSnapshotFields() {
  const out = [], root = document.getElementById("cards"), active = document.activeElement, saved = HT_SAVED_FORM; HT_SAVED_FORM = "";
  if (!root) return out;
  root.querySelectorAll("input, select, textarea").forEach(el => {
    if (el.type === "file" || el.type === "hidden") return;
    const key = htFieldKey(el); if (!key || (saved && el.form && htFormSig(el.form) === saved)) return;
    const box = el.type === "checkbox" || el.type === "radio";
    const changed = box ? el.checked !== el.defaultChecked : el.tagName === "SELECT" ? el.value !== ([...el.options].find(o => o.defaultSelected) || el.options[0] || {}).value : el.value !== el.defaultValue;
    if (changed || el === active) out.push({ key, box, val: box ? el.checked : el.value, focus: el === active });
  });
  return out;
}
function htRefill(snap) {
  document.querySelectorAll("#cards input, #cards select, #cards textarea").forEach(el => {
    if (el.type === "file" || el.type === "hidden") return;
    const s = snap.find(x => x.key === htFieldKey(el)); if (!s) return;
    if (s.box) el.checked = s.val; else el.value = s.val;
    if (s.focus) { try { el.focus({ preventScroll: true }); } catch (e) { /* the value is what matters */ } }
  });
}
document.addEventListener("submit", e => { if (typeof MODE !== "undefined" && MODE === "home" && e.target && e.target.closest && e.target.closest("#cards")) HT_SAVED_FORM = htFormSig(e.target); }, true);
function htShellHtml(cardHtml) {
  const snap = htSnapshotFields(); if (snap.length) queueMicrotask(() => htRefill(snap));
  htPreloadArt();
  document.body.classList.toggle("ht-noart", S.photo === false);
  document.body.classList.toggle("htn", htNight());
  setTimeout(htPaintImgs, 0);
  let body = null;
  if (HT_SCREEN) { body = htScreenHtml(HT_SCREEN, cardHtml); if (body == null) HT_SCREEN = null; }
  document.body.dataset.htscreen = HT_SCREEN || "";
  HT_LEVELS = htLevels(); htSyncSoon();
  if (body != null) return `<div class="ht-screen">${body}</div>`;
  if (TAB === "home") return htHomeHtml();
  const top = `<section class="ht-bar">${htTopHtml(false)}</section>`;
  if (TAB === "rooms") return top + htRoomsHtml();
  if (TAB === "upkeep") return top + htUpkeepHtml(cardHtml);
  if (TAB === "money") return top + htMoneyHtml(cardHtml);
  if (TAB === "more") return top + htMoreHtml(cardHtml);
  return htHomeHtml();
}

// ---- a room opens as a full screen while the look is on (home.js's own handlers call these by name)
const HT_OLD = { showSpace, hideHomeSheet };
showSpace = function (id, tab) {
  if (!htOn()) return HT_OLD.showSpace(id, tab);
  if (!spaceById(id)) return;
  const sh = document.getElementById("homeSheet"); if (sh) sh.classList.add("hidden");   // "Add a space" just added it: the sheet gives way to the room
  HOME_OPEN = id; if (tab) HOME_TAB = tab;
  if (HT_SCREEN !== "space") { HT_FROM = HT_SCREEN; HT_SCREEN = "space"; window.scrollTo({ top: 0 }); }
  render();
};
hideHomeSheet = function () {
  if (!htOn()) return HT_OLD.hideHomeSheet();
  const sh = document.getElementById("homeSheet"); if (sh) sh.classList.add("hidden");
  if (HT_SCREEN === "space") { HT_SCREEN = HT_FROM; HT_FROM = null; }
  HOME_OPEN = null;
};

function htSettingsAt(id) { openSettings(); setTimeout(() => { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60); }
document.addEventListener("click", e => {
  if (!e.target.closest || typeof MODE === "undefined" || MODE !== "home" || !htOn()) return;
  const sg = e.target.closest("button[data-shellgo]");
  if (sg) { HT_SCREEN = null; HT_FROM = null; HOME_OPEN = null;               // a tab, or a tile that goes to one, leaves a full screen
    const area = sg.dataset.htarea;
    setTimeout(() => { const el = area && document.getElementById(`ht-${area}`); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60); }
  const b = e.target.closest("button[data-htgo]");
  if (!b) return;
  const go = b.dataset.htgo;
  if (go === "back") { if (HT_SCREEN === "space") { hideHomeSheet(); } else { HT_SCREEN = HT_FROM; HT_FROM = null; } render(); window.scrollTo({ top: 0 }); return; }
  if (go === "projects") { HT_PEDIT = null; HT_PDEL = null; }
  if (go === "projadd" || go === "projlist") { if (go === "projadd" && HT_SCREEN !== "projects") { HT_FROM = HT_SCREEN || null; HT_SCREEN = "projects"; }
    HT_PEDIT = go === "projadd" ? "new" : null; HT_PDEL = null; render(); window.scrollTo({ top: 0 }); return; }
  if (go === "look:night" || go === "look:tiles") { try { localStorage.setItem(HT_KEY, go.slice(5)); } catch (e2) { /* private mode */ } render(); toast(go === "look:night" ? "🌙 Night look on this phone" : "☀️ Day look on this phone"); return; }
  if (["coming", "value", "bills", "todos", "lists", "weather", "projects", "budget", "paint"].includes(go)) { HT_FROM = HT_SCREEN && HT_SCREEN !== go ? HT_SCREEN : null; HT_SCREEN = go; render(); window.scrollTo({ top: 0 }); return; }
  if (go === "fab") { const f = document.getElementById("fab"); if (f) f.click(); return; }
  if (go === "reminders") { htSettingsAt("remindBox"); return; }
  if (go === "passsettings") { htSettingsAt("proBox"); return; }
  if (go === "settings") { if (typeof openSettings === "function") openSettings(); return; }
  if (go === "classic") { try { localStorage.setItem(HT_KEY, "classic"); } catch (e2) { /* private mode */ } HT_SCREEN = null; HOME_OPEN = null; TAB = "home"; render(); window.scrollTo({ top: 0 }); toast("Classic look on this phone"); return; }
});
// Any other copy on his phone: five quick taps on the app's name at the bottom of Settings flip the look, whatever browser it lives in.
let HT_NAME_TAPS = [];
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("#sheet p.fine > b");
  if (!b || !/Marvel Corp app/.test(b.textContent) || typeof MODE === "undefined" || MODE !== "home" || !homeSet() || !htOwnerish()) return;   // never on a customer's phone
  const now = Date.now(); HT_NAME_TAPS = HT_NAME_TAPS.filter(x => now - x < 3000).concat(now);
  if (HT_NAME_TAPS.length < 5) return;
  HT_NAME_TAPS = []; const on = !htOn();
  try { localStorage.setItem(HT_KEY, on ? "tiles" : "classic"); localStorage.setItem("homehub.ownerlook", "1"); } catch (e2) { /* private mode */ }
  HT_SCREEN = null; HOME_OPEN = null; TAB = "home"; closeSettings(); render(); window.scrollTo({ top: 0 }); toast(on ? "New look on for this phone" : "Classic look on this phone");
});
// The phone's own back button walks the same path as the arrow on screen (as Cruise and Trip Hub's new looks do): an open sheet closes first,
// a full screen goes back, a tab goes Home, only Home leaves the app. Steps are added at the tap that opened a screen. Never on the old look.
let HT_LEVELS = 0, HT_DEPTH = 0, HT_SKIP = 0, HT_SYNC_T = 0;
const HT_CLOSERS = ["close", "hclose", "upclose", "billclose", "readyclose", "forgetclose"].map(k => `[data-${k}]`).join(", ");
function htLevels() { const up = TAB && TAB !== "home" ? 1 : 0; return HT_SCREEN ? 1 + (HT_FROM ? 1 : 0) + up + (HT_SCREEN === "projects" && HT_PEDIT ? 1 : 0) : up; }
function htSyncHistory() {
  HT_SYNC_T = 0;
  if (HT_SKIP || typeof MODE === "undefined" || MODE !== "home") return;
  const want = htOn() ? HT_LEVELS + (document.querySelector(".sheet:not(.hidden)") ? 1 : 0) : 0;
  try {
    if (want && "scrollRestoration" in history) history.scrollRestoration = "manual";
    while (HT_DEPTH < want) history.pushState({ ht: ++HT_DEPTH }, "");
    if (HT_DEPTH > want) { HT_SKIP++; setTimeout(() => { HT_SKIP = 0; }, 1500); history.go(want - HT_DEPTH); HT_DEPTH = want; }
  } catch (e) { HT_DEPTH = want; /* some browsers limit this; the arrow still works */ }
}
function htSyncSoon() { if (!HT_SYNC_T) HT_SYNC_T = setTimeout(htSyncHistory, 0); }
document.addEventListener("click", () => { if (typeof MODE !== "undefined" && MODE === "home") htSyncSoon(); });
window.addEventListener("popstate", () => {
  if (HT_SKIP) { HT_SKIP--; htSyncSoon(); return; }
  if (typeof MODE === "undefined" || MODE !== "home" || !htOn()) return;
  HT_DEPTH = Math.max(0, HT_DEPTH - 1);
  const open = [...document.querySelectorAll(".sheet:not(.hidden)")];
  if (open.length) { let bare = false;
    open.forEach(el => { const x = el.querySelector(HT_CLOSERS); if (x) x.click(); else { el.classList.add("hidden"); bare = true; } });
    if (bare) render(); htSyncSoon(); return; }
  const arrow = document.querySelector("#cards .ht-back");
  if (arrow) { arrow.click(); htSyncSoon(); return; }
  if (TAB !== "home") { shellGo("home"); htSyncSoon(); return; }
  if (history.state && history.state.ht) history.back();
});
