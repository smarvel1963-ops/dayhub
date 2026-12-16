/* SAVE AS: scenes.js · LOCATION: C:/MarvelApps/dayhub/scenes.js
 * HUB SCENES (Scott 10/4: "all our apps need little lite background behind
 * clock like the weather for day hub, ocean scenery for cruise hub and beachs
 * make that normal for all our apps").
 *
 * EVERY hub app gets a faint scene behind the clock. It is a small SVG painted
 * as the hero's background image (--scene), on top of the time-of-day colour
 * (--hero), so the clock, weather and chips stay readable. No image files, no
 * network. Gentle motion lives inside the SVG and stops for phones set to
 * reduce motion. The SVG only changes when the scene's key changes (weather
 * code, day/night, phase), so the minute redraw never restarts the motion.
 *
 *   Day Hub    -> "weather": sun / moon + stars / clouds / rain / snow / storm / fog
 *   Cruise Hub -> "ocean":   sea + waves, a ship on the horizon, beach + palm,
 *                            with the same weather on top
 * A NEW hub adds its own scene to SCENES and picks it in SCENE_FOR (below).
 *
 * Loaded after app.js, before ui.js (needs MODE, WXDATA, PHASES).
 */
"use strict";

const SCENE_FOR = { day: "weather", cruise: "ocean", trip: "travel", home: "weather", auto: "weather", money: "weather", health: "weather", family: "weather" };   // v1.53 Health Hub: live weather (v1.54: its own photo set, PHOTO_SETS.health)   // v0.97 Trip Hub: skyline + plane; v1.25 Home Hub: live weather
let SCENE_KEY = null;
// v1.51 REAL PHOTOS (Scott 10/17: "a faded real picture in background with app motive" + "a few themed ones that rotate").
// 3 Pexels photos per app (free licence, sources in photos/SOURCES.csv), faded under the clock, a different one each day.
// The drawn weather scene stays on top of the colour and shows through. ⚙ → Background → Real photo turns it off (S.photo).
const PHOTO_SETS = { day: 3, cruise: 3, trip: 3, home: 3, auto: 3, money: 3, health: 3 };   // v1.54 Health Hub: its own 3 (yoga above clouds, walking path, stacked stones)
const PHOTO_FOR_SCENE = { ocean: "cruise", travel: "trip", weather: "day" };   // a picked scene brings its own app's photos
// Day Hub (Scott 10/17: "day hub can have several that match the weather forecast"): the photo follows the live weather -
// rain / snow / storm / fog day or night, stars or the moon at night, sunrise before 9, sunset after 5, else sky or clouds.
const WX_PHOTOS = { morning: ["day_1", "day_2"], evening: ["day_3"], nightcloud: ["wx_nightcloud_1"] };   // the rest: wx_<kind>_1..3
function photoKind(kind, night, h) {
  if (["rain", "snow", "storm", "fog"].includes(kind)) return kind;
  if (night) return kind === "cloudy" ? "nightcloud" : "night";
  return kind === "cloudy" ? "cloudy" : h < 9 ? "morning" : h >= 17 ? "evening" : "clear";
}
function photoUrl(kind, night, pick) {
  if (S.photo === false || pick === "off") return "";
  const set = PHOTO_FOR_SCENE[pick] || (PHOTO_SETS[MODE] ? MODE : "day");
  const d = new Date(), doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
  let file;
  if (set === "day") { const k = photoKind(kind, night, d.getHours()), list = WX_PHOTOS[k] || [1, 2, 3].map(n => `wx_${k}_${n}`); file = list[doy % list.length]; }
  else file = `${set}_${doy % PHOTO_SETS[set] + 1}`;
  return new URL(`photos/${file}.jpg`, BASE_URL).href;
}

// What the sky is doing: clear | cloudy | rain | snow | storm | fog (WMO codes; 79 = sleet, weather.js).
function skyKind(code) {
  if (code == null) return "clear";
  if (code >= 95) return "storm";
  if ((code >= 71 && code <= 79) || code === 85 || code === 86) return "snow";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if (code === 45 || code === 48) return "fog";
  if (code >= 2) return "cloudy";
  return "clear";
}

const SC_STYLE = `<style>
.drift{animation:drift 60s ease-in-out infinite alternate}
.drift2{animation:drift 85s ease-in-out infinite alternate-reverse}
@keyframes drift{from{transform:translateX(-14px)}to{transform:translateX(14px)}}
.spin{transform-origin:215px 62px;animation:spin 120s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.tw{animation:tw 4s ease-in-out infinite alternate}.tw2{animation:tw 6s ease-in-out infinite alternate-reverse}
@keyframes tw{from{opacity:.25}to{opacity:.9}}
.fall{animation:fall 1.1s linear infinite}.fall2{animation:fall 1.1s linear -.55s infinite}
@keyframes fall{from{transform:translate(0,-30px)}to{transform:translate(-8px,30px)}}
.flake{animation:flake 7s linear infinite}.flake2{animation:flake 9s linear -4s infinite}
@keyframes flake{from{transform:translate(0,-40px)}to{transform:translate(10px,60px)}}
.flash{animation:flash 9s steps(1) infinite}
@keyframes flash{0%,93%,97%{opacity:0}94%,98%{opacity:.8}}
.wave{animation:wave 9s ease-in-out infinite alternate}.wave2{animation:wave 13s ease-in-out infinite alternate-reverse}
@keyframes wave{from{transform:translateX(-18px)}to{transform:translateX(18px)}}
.bob{animation:bob 5s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:center}
@keyframes bob{from{transform:translateY(0)}to{transform:translateY(2px)}}
.lane{animation:lane 1.6s linear infinite}
@keyframes lane{from{transform:translateX(0)}to{transform:translateX(-28px)}}
.sway{animation:sway 7s ease-in-out infinite alternate;transform-origin:380px 240px}
@keyframes sway{from{transform:rotate(-1.5deg)}to{transform:rotate(1.5deg)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>`;

const cloud = (x, y, s, o) => `<g transform="translate(${x} ${y}) scale(${s})" opacity="${o}"><path fill="#fff" d="M10 40a18 18 0 0 1 6-35 24 24 0 0 1 44 4 16 16 0 0 1 24 15 13 13 0 0 1-4 26H14a10 10 0 0 1-4-10z"/></g>`;

// The weather layer, shared by every scene. `night` swaps the sun for moon + stars.
function weatherLayer(kind, night) {
  let s = "";
  if (kind === "clear" || kind === "cloudy") s += night
    ? `<g fill="#fff"><circle class="tw" cx="40" cy="30" r="1.4"/><circle class="tw2" cx="120" cy="18" r="1.1"/><circle class="tw" cx="300" cy="40" r="1.2"/>
       <circle class="tw2" cx="250" cy="14" r="1"/><circle class="tw" cx="80" cy="70" r="1"/><circle class="tw2" cx="150" cy="96" r="1.3"/><circle class="tw" cx="360" cy="90" r="1.1"/></g>
       <path d="M227 38a26 26 0 1 0 22 40 21 21 0 1 1-22-40z" fill="#fff6d8" opacity=".5"/>`
    : `<g class="spin" opacity=".28" stroke="#fff3c4" stroke-width="3" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map(a =>
        `<line x1="215" y1="22" x2="215" y2="10" transform="rotate(${a} 215 62)"/>`).join("")}</g>
       <circle cx="215" cy="62" r="28" fill="#fff3c4" opacity=".3"/>`;
  if (kind === "cloudy") s += `<g class="drift">${cloud(40, 20, 1, .22)}${cloud(230, 50, .8, .18)}</g><g class="drift2">${cloud(140, 70, .7, .14)}</g>`;
  if (kind === "rain" || kind === "storm" || kind === "snow")
    s += `<g class="drift">${cloud(20, 10, 1.3, kind === "storm" ? .3 : .24)}${cloud(200, 20, 1.2, .22)}</g>`;
  if (kind === "rain" || kind === "storm") {
    const drops = c => Array.from({ length: 16 }, (_, i) => `<line x1="${20 + i * 24}" y1="${100 + (i % 3) * 22}" x2="${14 + i * 24}" y2="${114 + (i % 3) * 22}"/>`).join("");
    s += `<g stroke="#cfe6ff" stroke-width="1.6" stroke-linecap="round" opacity=".38"><g class="fall">${drops()}</g><g class="fall2" transform="translate(12 30)">${drops()}</g></g>`;
  }
  if (kind === "storm") s += `<path class="flash" d="M250 70l-14 30h12l-10 28 26-38h-13l11-20z" fill="#fff8c0"/>`;
  if (kind === "snow") {
    const flakes = Array.from({ length: 18 }, (_, i) => `<circle cx="${12 + i * 22}" cy="${90 + (i % 4) * 30}" r="${1.4 + (i % 3) * .6}"/>`).join("");
    s += `<g fill="#fff" opacity=".55"><g class="flake">${flakes}</g><g class="flake2" transform="translate(10 -20)">${flakes}</g></g>`;
  }
  if (kind === "fog") s += `<g fill="#fff" opacity=".12"><rect class="drift" x="-20" y="80" width="440" height="16" rx="8"/>
    <rect class="drift2" x="-20" y="118" width="440" height="20" rx="10"/><rect class="drift" x="-20" y="160" width="440" height="16" rx="8"/></g>`;
  return s;
}

const SCENES = {
  // Day Hub: the sky as it is right now, over soft hills.
  weather: (kind, night) => weatherLayer(kind, night) +
    `<path d="M0 214c60-26 110-30 170-14s110 10 160-8 60-4 70 2V240H0z" fill="#fff" opacity=".07"/>
     <path d="M0 226c80-18 140-14 200-2s130 8 200-10V240H0z" fill="#fff" opacity=".06"/>`,
  // Cruise Hub: sea to the horizon, a ship, a beach and a palm, weather on top.
  ocean: (kind, night) => weatherLayer(kind, night) +
    `<rect x="0" y="178" width="400" height="62" fill="#5eead4" opacity=".10"/>
     <g class="bob" opacity=".4" fill="#fff"><path d="M318 176h30l-4 5h-22z"/><rect x="324" y="171" width="17" height="5" rx="1"/><rect x="328" y="167" width="8" height="4" rx="1"/>
       <rect x="333" y="163" width="2.5" height="4" fill="#fb923c"/></g>
     <g fill="none" stroke="#fff" stroke-linecap="round">
       <path class="wave" d="M-30 192q20-5 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0" stroke-width="1.8" opacity=".2"/>
       <path class="wave2" d="M-30 210q25-6 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0" stroke-width="2.2" opacity=".16"/>
       <path class="wave" d="M-30 228q30-7 60 0t60 0 60 0 60 0 60 0 60 0 60 0" stroke-width="2.4" opacity=".13"/></g>
     <path d="M262 240c26-20 76-30 138-28V240z" fill="#fcd9a0" opacity=".22"/>
     <g class="sway" opacity=".34" fill="#fff" transform="translate(196 92) scale(.5)">
       <path d="M372 240c-2-30 2-58 12-84l4 1c-9 26-12 53-10 83z"/>
       <path d="M386 156c-20-10-40-6-52 6 16-4 30-4 44 2zm0 0c-8-16-24-24-42-22 14 6 26 14 34 26zm0 0c14-14 30-16 44-10-14 0-28 4-38 14zm0 0c4-18 18-28 32-30-10 8-18 18-24 32z"/></g>`,
  // Trip Hub (Scott 10/7: "would like to use car sceen as faint background"): a road trip - rolling hills,
  // a sunset glow on the horizon, the road with moving lane lines and a car driving along it, weather on top.
  travel: (kind, night) => weatherLayer(kind, night) +
    `<path d="M0 196c50-22 100-26 150-12s90 10 140-6 80-8 110 2V240H0z" fill="#fff" opacity=".06"/>
     <path d="M0 204c90-14 200-14 290-4s80 2 110-4v8H0z" fill="#fcd34d" opacity=".07"/>
     <rect x="0" y="212" width="400" height="28" fill="#fff" opacity=".07"/>
     <g class="lane" fill="#fff" opacity=".16">${Array.from({ length: 16 }, (_, i) => `<rect x="${i * 28}" y="225" width="14" height="2.2" rx="1"/>`).join("")}</g>
     <g transform="translate(170 195) scale(.8)"><g class="bob" opacity=".3" fill="#fff">
       <path d="M4 18c0-5 3-8 8-8l9-1 10-7c3-2 6-2 9-2h19c4 0 7 1 10 4l8 6 9 1c5 1 8 4 8 9v3H4z"/>
       <path d="M34 4h11v7H27zm15 0h10c2 0 4 1 6 3l4 4H49z" fill="#1e3a8a" opacity=".55"/>
       <circle cx="22" cy="21" r="6"/><circle cx="74" cy="21" r="6"/>
       <circle cx="22" cy="21" r="2.4" fill="#1e3a8a" opacity=".6"/><circle cx="74" cy="21" r="2.4" fill="#1e3a8a" opacity=".6"/>
       <rect x="93" y="12" width="5" height="3" rx="1.5" fill="#fde68a"/></g></g>`,
};

// Called from paintHero(): sets --scene on the hero only when the scene changes.
function paintScene(hero) {
  const pick = S.scene && S.scene !== "auto" ? S.scene : null;          // v1.10 the person's own pick (⚙ → Background)
  if (pick === "off") { SCENE_KEY = "off"; hero.style.removeProperty("--scene"); hero.style.removeProperty("--photo"); hero.dataset.scene = "off"; hero.dataset.photo = ""; return; }
  const name = (pick && SCENES[pick] ? pick : SCENE_FOR[MODE]) || "weather", h = new Date().getHours();
  const w = WXDATA && WXDATA.here && WXDATA.here.cur;
  const night = w && w.is_day != null ? !w.is_day : (h < 6 || h >= 19);
  const kind = skyKind(w ? w.weather_code : null);
  const ph = photoUrl(kind, night, pick);                              // v1.51 the faded real photo (its own layer, hero::before)
  if (hero.dataset.photo !== ph) { if (ph) hero.style.setProperty("--photo", `url("${ph}")`); else hero.style.removeProperty("--photo"); hero.dataset.photo = ph; }
  const key = `${name}|${kind}|${night ? "n" : "d"}`;
  if (key === SCENE_KEY && hero.style.getPropertyValue("--scene")) return;
  SCENE_KEY = key;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240" preserveAspectRatio="xMidYMax slice">${SC_STYLE}${SCENES[name](kind, night)}</svg>`;
  hero.style.setProperty("--scene", `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
  hero.dataset.scene = key;
}

// v1.10 PICK YOUR BACKGROUND (plan "user-picked backgrounds"): ⚙ → 🖼️ Background.
// Auto = this app's own scene; any hub can show any scene, or none. Saved in S.scene.
const SCENE_PICKS = [["auto", "✨", "Auto"], ["ocean", "🌊", "Ocean"], ["travel", "🚗", "Road trip"], ["weather", "⛅", "Sky"], ["off", "⬜", "None"]];
function drawSceneBox() {
  const g = document.getElementById("sceneBox"); if (!g) return;
  const cur = S.scene || "auto", own = SCENE_PICKS.find(x => x[0] === SCENE_FOR[MODE]);
  g.innerHTML = `<h3>🖼️ Background</h3><div class="scene-picks">` + SCENE_PICKS.map(([k, ic, l]) =>
    `<button class="chip${k === cur ? " on" : ""}" data-scenepick="${k}" aria-pressed="${k === cur}">${ic} ${l}</button>`).join("") +
    `</div><p class="fine" style="margin-top:6px">The faint picture behind the clock. Auto = ${own ? own[2].toLowerCase() : "this app's own"}. It follows the real weather and day / night.</p>
    <div class="scene-picks" style="margin-top:8px"><button class="chip${S.photo !== false ? " on" : ""}" data-scenephoto="1" aria-pressed="${S.photo !== false}">📷 Real photo ${S.photo !== false ? "on" : "off"}</button></div>
    <p class="fine" style="margin-top:4px">A soft real photo for this app behind the clock - a different one each day.</p>`;
}
function sceneClick(ds) {
  if (ds.scenephoto) { S.photo = S.photo === false ? undefined : false; save(); render(); drawSceneBox(); return true; }   // v1.51
  if (!ds.scenepick) return false;
  S.scene = ds.scenepick === "auto" ? undefined : ds.scenepick; SCENE_KEY = null; save(); render(); drawSceneBox();
  if (typeof drawSetJump === "function") drawSetJump(); return true;
}
