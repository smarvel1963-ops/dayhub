/* SAVE AS: nearme.js · LOCATION: C:/MarvelApps/dayhub/nearme.js
 * TRIP HUB - NEAR ME (Day Hub 2.42; Scott 12/27, sent on by the eBay sync session: "so trip hub should have a page with info based on where
 *   the location is or can enter location manually and then it have page buttons for homes resturants water falls attracktions rest areas
 *   motels reccomneded by travelrs and such").
 * WHERE: the phone's own location (asked only when "Use where I am now" is tapped), a town, address or ZIP typed in, or the trip's own town.
 * Then a button for each kind of place - Homes, Restaurants, Waterfalls, Attractions, Rest areas, Motels and hotels, Fast food and coffee,
 *   Parks, Campgrounds and RV, Gas - and how far to look (5, 15, 30 or 60 miles).
 * EACH LIST: real places from OpenStreetMap (free, no key, no account). Our own Don't Miss It picks come first (with their photo), then
 *   places well known enough to have a Wikipedia page, then the closest. Each place: how far and which way, its address, Call, its own
 *   website, Directions, Reviews and photos (Google Maps, where travelers' star ratings are), Add to my trip.
 * RATINGS: no free source lets an app copy travelers' star ratings, so none are shown or made up. Every list has "Top rated by travelers"
 *   buttons that open Google Maps and Tripadvisor for the same kind of place around the same spot.
 * HOMES: rentals are not on OpenStreetMap, so Airbnb, Vrbo and Booking.com open for that town; any cabins and guest houses OSM has are listed.
 * PRIVACY: OpenStreetMap is sent a spot rounded to about half a mile and what kind of place - never a name, a trip or anything else. A list
 *   is kept on this phone for a day (triphub.nmcache), so going back to it costs nothing and works with no signal. A town that was typed
 *   is remembered for next time (triphub.nmspot); where the phone is, is not. Hours and prices are never shown: they change, and the
 *   place's own site has them.
 * Its own pop-up (#nmSheet), dressed like Don't Miss It (nearme.css). Trip Hub only: loaded by ../triphub/index.html.
 * DEPLOY ORDER: push dayhub first and let Pages publish, then triphub (its page and its worker list this file). */
"use strict";

const NM_SERVERS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter"];
const NM_MILES = [5, 15, 30, 60], NM_SHOW = 60, NM_DAY = 864e5, NM_CACHE = "triphub.nmcache", NM_SPOTKEY = "triphub.nmspot", NM_LONG = [[30, "30 min"], [60, "1 hour"], [120, "2 hours"], [240, "Half a day"]];
// [key, icon, button, OpenStreetMap filters, words for Google / Tripadvisor, Don't Miss It kinds that belong here, busy = look close first]
const NM_CATS = [
  ["home", "🏠", "Homes and cabins", ['nwr["tourism"~"^(guest_house|chalet|apartment)$"]["name"]'], "vacation rentals", [], 0],
  ["eat", "🍽️", "Restaurants", ['nwr["amenity"="restaurant"]["name"]'], "restaurants", ["eat"], 1],
  ["water", "💧", "Waterfalls", ['nwr["natural"="waterfall"]["name"]', 'nwr["waterway"="waterfall"]["name"]'], "waterfalls", ["water"], 0],
  ["see", "🎡", "Attractions", ['nwr["tourism"~"^(attraction|museum|theme_park|zoo|aquarium|viewpoint|gallery)$"]["name"]', 'nwr["historic"~"^(monument|castle|fort|battlefield|lighthouse|ruins)$"]["name"]'],
    "things to do", ["park", "water", "beach", "cave", "hist", "museum", "road", "drive", "fun", "town"], 0],
  ["rest", "🚻", "Rest areas", ['nwr["highway"~"^(rest_area|services)$"]'], "rest areas", [], 0],
  ["motel", "🛏️", "Motels and hotels", ['nwr["tourism"~"^(motel|hotel)$"]["name"]'], "hotels", [], 0],
  ["quick", "🍔", "Fast food and coffee", ['nwr["amenity"~"^(fast_food|cafe)$"]["name"]'], "fast food", [], 1],
  ["park", "🌲", "Parks and trails", ['nwr["boundary"~"^(national_park|protected_area)$"]["name"]', 'nwr["leisure"~"^(nature_reserve|park)$"]["name"]'], "parks", ["park"], 0],
  ["camp", "⛺", "Campgrounds and RV", ['nwr["tourism"~"^(camp_site|caravan_site)$"]'], "campgrounds", [], 0],
  ["gas", "⛽", "Gas", ['nwr["amenity"="fuel"]'], "gas stations", [], 1]];
const NM_WORD = { restaurant: "Restaurant", fast_food: "Fast food", cafe: "Coffee and cafe", attraction: "Attraction", museum: "Museum", theme_park: "Theme park", zoo: "Zoo",
  aquarium: "Aquarium", viewpoint: "Scenic view", gallery: "Art gallery", monument: "Monument", castle: "Castle", fort: "Fort", battlefield: "Battlefield", lighthouse: "Lighthouse",
  ruins: "Ruins", waterfall: "Waterfall", national_park: "National park", protected_area: "Nature area", nature_reserve: "Nature reserve", park: "Park", rest_area: "Rest area",
  services: "Travel plaza", motel: "Motel", hotel: "Hotel", guest_house: "Guest house", chalet: "Cabin", apartment: "Vacation apartment", camp_site: "Campground",
  caravan_site: "RV park", fuel: "Gas station" };
let NM_SPOT = null, NM_MI = 15, NM_CAT = "", NM_SEL = "", NM_LIST = null, NM_GOT = 0, NM_ERR = "", NM_MSG = "", NM_BUSY = false, NM_ADD = false, NM_TOKEN = 0, NM_SCROLL = 0;
let NM_MAP = null, NM_LAYER = null;
const nmCat = k => NM_CATS.find(c => c[0] === k) || null;
const nmOpenNow = () => { const el = document.getElementById("nmSheet"); return !!el && !el.classList.contains("hidden"); };
const nmDepth = () => nmOpenNow() ? (NM_CAT ? 1 : 0) + (NM_SEL ? 1 : 0) : 0;   // triptiles.js: each step is one more for the phone's back button
const nmTrip = () => typeof dmTrip === "function" ? dmTrip() : (typeof curTrip === "function" ? curTrip() : null);

// ---- distance, way, words
function nmMiles(a, b) { const r = Math.PI / 180, x = Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2; return 7917.6 * Math.asin(Math.min(1, Math.sqrt(x))); }
function nmWay(a, b) {
  const r = Math.PI / 180, y = Math.sin((b[1] - a[1]) * r) * Math.cos(b[0] * r), x = Math.cos(a[0] * r) * Math.sin(b[0] * r) - Math.sin(a[0] * r) * Math.cos(b[0] * r) * Math.cos((b[1] - a[1]) * r);
  return ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"][Math.round(((Math.atan2(y, x) / r) + 360) % 360 / 45) % 8];
}
const nmFar = m => m < 0.1 ? "right here" : `${m < 10 ? m.toFixed(1) : Math.round(m)} mi`;
const nmFarWay = p => p.mi < 0.1 ? "right here" : `${nmFar(p.mi)} ${nmWay(NM_SPOT.ll, p.ll)}`;
const nmWhere = () => NM_SPOT ? NM_SPOT.name || `${NM_SPOT.ll[0].toFixed(3)},${NM_SPOT.ll[1].toFixed(3)}` : "";
const nmOkLL = ll => Array.isArray(ll) && ll.length === 2 && ll.every(Number.isFinite) && Math.abs(ll[0]) <= 90 && Math.abs(ll[1]) <= 180;

// ---- the spot
function nmSetSpot(sp) {
  NM_SPOT = sp; NM_CAT = ""; NM_SEL = ""; NM_LIST = null; NM_ERR = ""; NM_MSG = ""; NM_ADD = false; NM_TOKEN++;
  if (sp && sp.how === "typed") { try { localStorage.setItem(NM_SPOTKEY, JSON.stringify({ ll: sp.ll, name: sp.name })); } catch (e) { /* private mode */ } }
  nmPaint(); nmDraw();
}
function nmLastSpot() { try { const v = JSON.parse(localStorage.getItem(NM_SPOTKEY) || "null"); return v && nmOkLL(v.ll) && typeof v.name === "string" ? { ll: v.ll, name: v.name.slice(0, 60), how: "typed" } : null; } catch (e) { return null; } }
function nmGps() {
  if (typeof navigator === "undefined" || !navigator.geolocation) { NM_MSG = "This phone can't share its location here. Type a town or ZIP instead."; nmPaint(); return; }
  NM_BUSY = true; NM_MSG = "Finding where you are…"; nmPaint();
  navigator.geolocation.getCurrentPosition(pos => {
    NM_BUSY = false; const ll = [pos.coords.latitude, pos.coords.longitude]; if (!nmOkLL(ll)) { NM_MSG = "Couldn't find where you are just now. Type a town or ZIP instead."; nmPaint(); return; }
    const sp = { ll, name: "", how: "gps" }; nmSetSpot(sp);
    nmTownName(ll).then(n => { if (n && NM_SPOT === sp) { sp.name = n; nmPaint(); } });
  }, err => {
    NM_BUSY = false;
    NM_MSG = err && err.code === 1 ? "Trip Hub isn't allowed to see where you are. Type a town or ZIP instead, or allow location for this app in the phone's settings." : "Couldn't find where you are just now. Type a town or ZIP instead.";
    nmPaint();
  }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 });
}
// "Branson, Missouri" for the spot the phone is at: one look-up (OpenStreetMap, the spot rounded to about half a mile). Nothing = coordinates.
async function nmTownName(ll) {
  try {
    const j = await (await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&zoom=10&lat=${ll[0].toFixed(2)}&lon=${ll[1].toFixed(2)}`)).json(), a = j && j.address;
    if (!a || typeof a !== "object") return "";
    const town = [a.city, a.town, a.village, a.hamlet, a.county].find(x => typeof x === "string" && x.trim()), st = typeof a.state === "string" ? a.state : "";
    return [town, st].filter(Boolean).join(", ").slice(0, 60);
  } catch (e) { return ""; }
}
async function nmTyped(q) {
  q = String(q || "").replace(/\s+/g, " ").trim().slice(0, 60); if (q.length < 2) { NM_MSG = "Type a town, address or ZIP code."; nmPaint(); return; }
  NM_BUSY = true; NM_MSG = `Looking up ${q}…`; nmPaint();
  let ll = null; try { ll = await mapGeocode(/,/.test(q) ? q : `${q}, USA`); } catch (e) { ll = null; }
  NM_BUSY = false; if (!nmOpenNow()) return;
  if (ll === null) { NM_MSG = "That needs a connection. Check your signal and try again."; nmPaint(); return; }
  if (!nmOkLL(ll)) { NM_MSG = `Couldn't find "${q}". Try the town and state, like "Branson, MO", or a ZIP code.`; nmPaint(); return; }
  nmSetSpot({ ll, name: q, how: "typed" });
}
async function nmTripSpot() {
  const tr = nmTrip(); if (!tr || !tr.port) return;
  NM_BUSY = true; NM_MSG = `Looking up ${placeName(tr.port)}…`; nmPaint();
  let ll = null; try { ll = await mapGeocode(tr.port); } catch (e) { ll = null; }
  NM_BUSY = false; if (!nmOpenNow()) return;
  if (!nmOkLL(ll)) { NM_MSG = ll === null ? "That needs a connection. Check your signal and try again." : `Couldn't find ${placeName(tr.port)} on the map. Type the town and state instead.`; nmPaint(); return; }
  nmSetSpot({ ll, name: placeName(tr.port).slice(0, 60), how: "trip" });
}

// ---- the places: OpenStreetMap, close first for busy kinds (a city has hundreds of restaurants), farther only if there are few
const nmKey = (c, ll, mi) => `${c}|${ll[0].toFixed(2)},${ll[1].toFixed(2)}|${mi}`;
function nmQuery(cat, ll, mi) {
  const at = `(around:${Math.round((mi + 1) * 1609.34)},${ll[0].toFixed(2)},${ll[1].toFixed(2)})`;   // a spot rounded to ~half a mile, plus a mile so none is missed
  return `[out:json][timeout:25];(${cat[3].map(f => f + at + ";").join("")});out tags center 300;`;
}
async function nmFetch(q) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) throw new Error("offline");
  for (const url of NM_SERVERS) {
    const ac = typeof AbortController === "function" ? new AbortController() : null, t = ac ? setTimeout(() => ac.abort(), 25000) : 0;
    try {
      const r = await fetch(url, { method: "POST", body: new URLSearchParams({ data: q }), signal: ac ? ac.signal : undefined });
      if (r.ok) { const j = await r.json(); if (j && Array.isArray(j.elements)) return j.elements; }
    } catch (e) { /* busy or down: the next one */ } finally { if (t) clearTimeout(t); }
  }
  throw new Error("places");
}
function nmSite(t) {
  for (const u of [t.website, t["contact:website"], t.url]) {
    const s = String(u || "").trim().split(";")[0].trim();
    if (/^https?:\/\/[^\s"'<>]+$/i.test(s)) return s.slice(0, 300);
    if (/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/[^\s"'<>]*)?$/i.test(s)) return ("https://" + s).slice(0, 300);
  }
  return "";
}
function nmPlace(e, k) {
  const t = e && e.tags && typeof e.tags === "object" ? e.tags : {}, ll = e && e.type === "node" ? [Number(e.lat), Number(e.lon)] : e && e.center ? [Number(e.center.lat), Number(e.center.lon)] : null;
  if (!nmOkLL(ll) || !/^(node|way|relation)$/.test(String(e.type)) || !/^\d{1,15}$/.test(String(e.id))) return null;
  const v = t.amenity || t.tourism || t.historic || t.natural || t.waterway || t.leisure || t.boundary || t.highway, word = NM_WORD[v] || "";
  const cu = k === "eat" || k === "quick" ? String(t.cuisine || "").split(";")[0].replace(/_/g, " ").trim().slice(0, 30) : "";
  const name = String(t.name || t.brand || t.operator || word || "Place").replace(/\s+/g, " ").trim().slice(0, 80);
  const a = [[t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" "), t["addr:city"], t["addr:state"]].filter(Boolean).join(", ").slice(0, 90);
  const ph = String(t.phone || t["contact:phone"] || "").split(";")[0].trim(), phone = /^[+()\d .-]{7,24}$/.test(ph) && ph.replace(/\D/g, "").length >= 7 ? ph : "";
  return { id: e.type[0] + e.id, n: name, ll, w: [word, cu].filter(Boolean).join(" · "), a, ph: phone, web: nmSite(t), wd: !!(t.wikipedia || t.wikidata), own: !!t.name };
}
function nmClean(E, k) {
  const out = [], seen = new Set();
  E.forEach(e => { const p = nmPlace(e, k); if (!p) return; const key = p.n.toLowerCase() + "|" + p.ll[0].toFixed(3) + "," + p.ll[1].toFixed(3); if (seen.has(key)) return; seen.add(key); out.push(p); });
  return out;
}
function nmCacheGet(key) { try { const v = (JSON.parse(localStorage.getItem(NM_CACHE) || "{}") || {})[key]; return v && Array.isArray(v.list) && Date.now() - v.at < NM_DAY && Date.now() >= v.at ? v : null; } catch (e) { return null; } }
function nmCachePut(key, list, mi) {
  try { const c = JSON.parse(localStorage.getItem(NM_CACHE) || "{}") || {}; c[key] = { at: Date.now(), mi, list };
    Object.keys(c).sort((a, b) => (c[b].at || 0) - (c[a].at || 0)).slice(12).forEach(k => delete c[k]); localStorage.setItem(NM_CACHE, JSON.stringify(c)); } catch (e) { /* full or private mode */ }
}
async function nmLoad(force) {
  const cat = nmCat(NM_CAT), sp = NM_SPOT; if (!cat || !sp) return;
  const tok = ++NM_TOKEN, key = nmKey(cat[0], sp.ll, NM_MI); let got = force ? null : nmCacheGet(key);
  if (!got) {
    NM_LIST = null; NM_ERR = ""; nmPaint(); nmDraw();
    try {
      const rings = cat[6] ? [1, 5, NM_MI] : [NM_MI], tried = rings.filter((r, i) => r <= NM_MI && rings.indexOf(r) === i);
      let E = [], mi = NM_MI;
      for (const r of tried) { E = await nmFetch(nmQuery(cat, sp.ll, r)); mi = r; if (tok !== NM_TOKEN) return; if (nmClean(E, cat[0]).filter(p => nmMiles(sp.ll, p.ll) <= r).length >= 25) break; }
      got = { list: nmClean(E, cat[0]), mi }; nmCachePut(key, got.list, mi);
    } catch (e) { if (tok === NM_TOKEN) { NM_ERR = e && e.message === "offline" ? "offline" : "fail"; if (nmOpenNow()) { nmPaint(); nmDraw(); } } return; }
  }
  if (tok !== NM_TOKEN || !nmOpenNow()) return;
  NM_GOT = Number(got.mi) || NM_MI; NM_LIST = nmRank(got.list, cat); nmPaint(); nmDraw();
  const box = document.getElementById("nmList"); if (box) box.scrollTop = 0;
}
// Our own Don't Miss It picks of this kind inside the miles first (photo, and their own page), then the well known, then the closest.
function nmRank(L, cat) {
  const s = NM_SPOT.ll, lim = Math.min(NM_GOT || NM_MI, NM_MI) + 0.05;
  const dm = typeof DM_DATA !== "undefined" && Array.isArray(DM_DATA) ? DM_DATA.filter(p => cat[5].includes(p.eat ? "eat" : p.k) && (cat[0] !== "water" || /\bfalls?\b|cascade/i.test(p.n + " " + p.w)) && nmMiles(s, p.ll) <= lim)
    .map(p => ({ id: "dm:" + p.id, dm: p.id, n: p.n, ll: p.ll, w: `${p.t}, ${typeof dmName === "function" ? dmName(p.st) : p.st}`, a: p.a || "", ph: "", web: "", wd: true, own: true })) : [];
  const near = (a, b) => a.n.toLowerCase().replace(/[^a-z0-9]/g, "") === b.n.toLowerCase().replace(/[^a-z0-9]/g, "") && nmMiles(a.ll, b.ll) < 1;
  return dm.concat(L.filter(p => !dm.some(d => near(d, p)))).map(p => ({ ...p, mi: nmMiles(s, p.ll) })).filter(p => p.mi <= lim)
    .sort((a, b) => (!!b.dm - !!a.dm) || (b.wd - a.wd) || (b.own - a.own) || (a.mi - b.mi));
}

// ---- the screen
function nmOpen() {
  let el = document.getElementById("nmSheet");
  if (!el) { el = document.createElement("div"); el.id = "nmSheet"; el.className = "sheet dm nm"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Near Me"); document.body.appendChild(el); }
  else document.body.appendChild(el);                                       // on top of anything opened since
  el.innerHTML = `<div class="sheet-body dm-body"><div class="dm-head"><button class="dm-back" data-nmclose="1" aria-label="Back">‹</button><h2>Near Me</h2><span class="nm-gap" aria-hidden="true"></span></div>
    <div class="nm-where" id="nmWhere"></div><div id="nmMap" class="dm-map nm-map hidden" role="region" aria-label="Map of the places"></div><div class="dm-list" id="nmList" tabindex="-1"></div></div>`;
  NM_MAP = NM_LAYER = null; NM_SEL = ""; NM_ADD = false; NM_MSG = ""; NM_BUSY = false;
  el.classList.remove("hidden"); nmPaint();
  if (typeof dmLoad === "function") dmLoad().then(() => { if (nmOpenNow() && NM_CAT && NM_LIST) { NM_LIST = nmRank(NM_LIST.filter(p => !p.dm), nmCat(NM_CAT)); nmPaint(); nmDraw(); } }, () => {});
  if (NM_CAT && NM_SPOT) nmLoad(); else nmDraw();
}
function nmDropMap() { if (NM_MAP) { try { NM_MAP.remove(); } catch (e) { /* old map */ } } NM_MAP = NM_LAYER = null; }
function nmClose() { NM_SEL = ""; NM_ADD = false; nmDropMap(); hideSheet("nmSheet"); if (typeof render === "function") render(); }
function nmBack() {                                                          // ‹ and the phone's back: the place, then the list, then the screen
  if (NM_SEL) { nmSelect(""); return; }
  if (NM_CAT) { NM_CAT = ""; NM_LIST = null; NM_ERR = ""; NM_TOKEN++; nmPaint(); nmDraw(); const b = document.getElementById("nmList"); if (b) b.scrollTop = 0; return; }
  nmClose();
}
function nmShowCat(k) { if (!nmCat(k) || !NM_SPOT) return; NM_CAT = k; NM_SEL = ""; NM_ADD = false; NM_SCROLL = 0; nmLoad(); }
function nmSelect(id) {
  const box = document.getElementById("nmList"); if (id && !NM_SEL && box) NM_SCROLL = box.scrollTop;
  NM_SEL = id && NM_LIST && NM_LIST.some(p => p.id === id) ? id : ""; NM_ADD = false; nmPaint(); nmDraw();
  const b2 = document.getElementById("nmList"); if (b2) { b2.scrollTop = NM_SEL ? 0 : NM_SCROLL; if (NM_SEL) b2.focus({ preventScroll: true }); }
}
const nmOn = (on, attrs, t) => `<button ${attrs} class="nm-chip${on ? " on" : ""}" aria-pressed="${!!on}">${t}</button>`;
function nmPaint() {
  const wh = document.getElementById("nmWhere"), box = document.getElementById("nmList"); if (!wh || !box) return;
  wh.innerHTML = NM_SPOT ? `<div class="nm-at"><span aria-hidden="true">📍</span> <b>${esc(nmWhere())}</b>${NM_SPOT.how === "gps" ? "<small>where you are now</small>" : NM_SPOT.how === "trip" ? "<small>your trip</small>" : ""}</div>
      <button class="nm-change" data-nmchange="1">Change</button><div class="nm-mi" role="group" aria-label="How far to look"><span>Within</span>${NM_MILES.map(m => nmOn(NM_MI === m, `data-nmmi="${m}"`, `${m} mi`)).join("")}</div>`
    : `<div class="nm-at"><b>Where are you looking?</b></div>`;
  if (!NM_SPOT) { box.innerHTML = nmSpotHtml(); return; }
  const cat = nmCat(NM_CAT);
  if (!cat) { box.innerHTML = nmCatsHtml(); return; }
  const p = NM_SEL && NM_LIST && NM_LIST.find(x => x.id === NM_SEL);
  box.innerHTML = p ? nmPlaceHtml(p, cat) : nmListHtml(cat);
}
function nmSpotHtml() {
  const tr = nmTrip(), last = nmLastSpot(), msg = NM_MSG ? `<div class="dm-msg nm-msg" role="status">${esc(NM_MSG)}</div>` : "";
  return `${msg}<button class="dm-b go nm-gps" data-nmgps="1"${NM_BUSY ? " disabled" : ""}>📍 Use where I am now</button>
    <form class="dm-form nm-form" id="nmForm" autocomplete="off"><label>Or type a town, address or ZIP<input name="q" type="text" maxlength="60" enterkeyhint="search" placeholder="Branson, MO"></label>
      <button class="dm-b go" type="submit"${NM_BUSY ? " disabled" : ""}>Look there</button></form>
    ${tr && tr.port ? `<button class="dm-b nm-spot" data-nmspot="trip">⭐ ${esc(placeName(tr.port))} <small>your trip</small></button>` : ""}
    ${last && !(tr && tr.port && placeName(tr.port) === last.name) ? `<button class="dm-b nm-spot" data-nmspot="last">🕘 ${esc(last.name)} <small>last time</small></button>` : ""}
    <p class="fine dm-fine">Where the phone is, is only asked for when you tap the button above. Places come from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>: it is sent a spot rounded to about half a mile, never your name or your trip.</p>`;
}
function nmDmCount() { if (typeof DM_DATA === "undefined" || !Array.isArray(DM_DATA) || !NM_SPOT) return null; const L = DM_DATA.filter(p => nmMiles(NM_SPOT.ll, p.ll) <= NM_MI); return L.length ? L : null; }
function nmCatsHtml() {
  const dm = nmDmCount(), st = dm ? Object.entries(dm.reduce((o, p) => (o[p.st] = (o[p.st] || 0) + 1, o), {})).sort((a, b) => b[1] - a[1])[0][0] : "";
  return `<h3>What are you looking for?</h3><div class="dm-grid nm-grid">${NM_CATS.map(c => `<button data-nmcat="${c[0]}"><span class="nm-ic" aria-hidden="true">${c[1]}</span>${esc(c[2])}</button>`).join("")}</div>
    ${dm ? `<button class="dm-row nm-dmall" data-nmdmall="${esc(st)}"><span class="dm-th eat" aria-hidden="true">⭐</span><span class="grow"><b>Don't Miss It</b><small>${dm.length} ${dm.length === 1 ? "place" : "places"} worth a stop within ${NM_MI} mi</small></span><span class="chev" aria-hidden="true">›</span></button>` : ""}
    <p class="fine dm-fine">Places from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>. Travelers' star ratings are a tap away on each list.</p>`;
}
// Google Maps and Tripadvisor for the same kind of place around the same spot: that's where travelers' ratings are.
function nmRateHtml(cat) {
  const w = nmWhere(), named = !!(NM_SPOT && NM_SPOT.name);
  const g = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${cat[4]} near ${w}`)}`, ta = `https://www.tripadvisor.com/Search?q=${encodeURIComponent(`${w} ${cat[4]}`)}`;
  const homes = cat[0] === "home" ? (named ? `<div class="dm-btns nm-homes"><a class="dm-b go" href="https://www.airbnb.com/s/${encodeURIComponent(w)}/homes" target="_blank" rel="noopener">Airbnb</a>
      <a class="dm-b go" href="https://www.vrbo.com/search?destination=${encodeURIComponent(w)}" target="_blank" rel="noopener">Vrbo</a><a class="dm-b go" href="https://www.booking.com/searchresults.html?ss=${encodeURIComponent(w)}" target="_blank" rel="noopener">Booking.com</a></div>
      <p class="fine dm-fine">Rental homes open on those sites for ${esc(w)}: prices, dates and reviews are there.</p>` : `<p class="dm-msg">Type the town to look for rental homes there.</p>`) : "";
  return `${homes}<div class="nm-rate"><b>⭐ Top rated by travelers</b><div class="dm-btns"><a class="dm-b" href="${esc(g)}" target="_blank" rel="noopener">Google Maps ↗</a>${named ? `<a class="dm-b" href="${esc(ta)}" target="_blank" rel="noopener">Tripadvisor ↗</a>` : ""}</div></div>`;
}
function nmListHtml(cat) {
  const head = `<button class="dm-all" data-nmclose="1">‹ All kinds</button><h3>${cat[1]} ${esc(cat[2])} <small>within ${NM_MI} mi</small></h3>${nmRateHtml(cat)}`;
  if (NM_ERR) return head + `<div class="dm-msg">${NM_ERR === "offline" ? "No signal just now." : "The place list didn't answer just now."} <button class="btn sm" data-nmretry="1">Try again</button></div>`;
  if (!NM_LIST) return head + `<div class="dm-msg" role="status">Looking for ${esc(cat[2].toLowerCase())} near ${esc(nmWhere())}…</div>`;
  if (!NM_LIST.length) { const more = NM_MILES.find(m => m > NM_MI);
    return head + `<div class="dm-msg">No ${esc(cat[2].toLowerCase())} found within ${NM_MI} mi on OpenStreetMap.${more ? ` <button class="btn sm" data-nmmi="${more}">Look within ${more} mi</button>` : ""}</div>`; }
  const L = NM_LIST.slice(0, NM_SHOW), close = NM_GOT < NM_MI ? `<p class="fine dm-fine">Plenty within ${NM_GOT} mi, so these are the closest.</p>` : "";
  return head + close + L.map((p, i) => `<button class="dm-row" data-nmsel="${esc(p.id)}"><span class="nm-num" aria-hidden="true">${i + 1}</span>${p.dm && S.photo !== false ? `<span class="dm-th" aria-hidden="true" style="background-image:url(places/t/${esc(p.dm)}.webp)"></span>` : ""}
      <span class="grow"><b>${esc(p.n)}</b><small>${esc(nmFarWay(p))}${p.w ? " · " + esc(p.w) : ""}</small>${p.dm ? `<span class="nm-tag">⭐ Don't Miss It pick</span>` : p.wd ? `<span class="nm-tag soft">Well known</span>` : ""}</span><span class="chev" aria-hidden="true">›</span></button>`).join("")
    + (NM_LIST.length > NM_SHOW ? `<p class="fine dm-fine">And ${NM_LIST.length - NM_SHOW} more farther out. Pick fewer miles, or see them all on Google Maps above.</p>` : "")
    + `<p class="fine dm-fine">Don't Miss It picks first, then places well known enough to have a Wikipedia page, then the closest. Places from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>.</p>`;
}
const nmWish = (tr, p) => tr ? tripWish(tr).find(w => w && (p.dm ? w.dm === p.dm : w.nm === p.id)) : null;
function nmPlaceHtml(p, cat) {
  const tr = nmTrip(), w = nmWish(tr, p), name = tr ? String(tr.name || "my trip") : "", q = encodeURIComponent(`${p.n}${p.a ? ", " + p.a : NM_SPOT.name ? " near " + NM_SPOT.name : ` near ${p.ll[0].toFixed(4)},${p.ll[1].toFixed(4)}`}`);
  const add = !tr ? "" : w ? `<button class="dm-b on" data-nmunadd="${esc(p.id)}">✓ On your trip's list</button>` : `<button class="dm-b go" data-nmadd="${esc(p.id)}">＋ Add to my trip</button>`;
  return `<button class="dm-all" data-nmsel="">‹ All ${esc(cat[2].toLowerCase())}</button>
    <div class="dm-card"><h3>${esc(p.n)}</h3><p class="dm-town">${cat[1]} ${esc(nmFarWay(p))}${p.w ? " · " + esc(p.w) : ""}</p>${p.a ? `<p class="dm-w nm-addr">${esc(p.a)}</p>` : ""}
    ${p.dm ? `<p class="dm-w"><button class="dm-b" data-nmdm="${esc(p.dm)}">⭐ Open it in Don't Miss It</button></p>` : ""}
    ${NM_ADD && tr && !w ? `<div class="dm-long" role="group" aria-label="How long would you like there?"><b>How long would you like there?</b><div class="dm-btns">${NM_LONG.map(([m, l]) => `<button class="dm-b" data-nmlong="${esc(p.id)}|${m}">${l}</button>`).join("")}</div><small>It goes on the "We'd like to do" list of ${esc(name)}.</small></div>`
    : `<div class="dm-btns">${add}<a class="dm-b" href="https://www.google.com/maps/dir/?api=1&destination=${p.ll[0].toFixed(6)},${p.ll[1].toFixed(6)}" target="_blank" rel="noopener">🚗 Directions</a>
      <a class="dm-b" href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener">⭐ Reviews and photos</a>${p.ph ? `<a class="dm-b" href="tel:${esc(p.ph.replace(/[^\d+]/g, ""))}">📞 Call</a>` : ""}</div>`}
    <p class="dm-links">${p.web ? `<a href="${esc(p.web)}" target="_blank" rel="noopener">Its website</a>` : ""}${p.dm ? "" : `<a href="https://www.openstreetmap.org/${{ n: "node", w: "way", r: "relation" }[p.id[0]]}/${esc(p.id.slice(1))}" target="_blank" rel="noopener">On OpenStreetMap</a>`}</p>
    <p class="fine dm-fine">Check hours and prices before you go: the place's own site or its Google page has them. Travelers' star ratings are on its Google page.</p></div>`;
}

// ---- the map: the spot (blue) and the numbered places (the same numbers as the list). Never stops the list if the map can't load.
async function nmDraw() {
  const el = document.getElementById("nmMap"); if (!el) return;
  const show = !!(NM_SPOT && NM_CAT && NM_LIST && NM_LIST.length); el.classList.toggle("hidden", !show); if (!show) return;
  let G; try { G = await loadLeaflet(); } catch (e) { el.classList.add("hidden"); return; }
  if (!nmOpenNow() || !document.body.contains(el) || !NM_LIST || !NM_SPOT) return;
  try {
    if (!NM_MAP) { el.innerHTML = ""; NM_MAP = G.map(el, { zoomControl: true, attributionControl: true }); G.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: "© OpenStreetMap contributors" }).addTo(NM_MAP); }
    if (NM_LAYER && NM_LAYER !== NM_MAP && NM_LAYER.remove) NM_LAYER.remove();
    NM_LAYER = G.layerGroup ? G.layerGroup().addTo(NM_MAP) : NM_MAP;
    G.marker(NM_SPOT.ll, { icon: G.divIcon({ className: "nm-pin nm-me", html: "<i></i>", iconSize: [22, 22] }), title: "Here" }).addTo(NM_LAYER);
    const L = NM_LIST.slice(0, NM_SHOW);
    L.forEach((p, i) => { const m = G.marker(p.ll, { icon: G.divIcon({ className: "nm-pin", html: `<b>${i + 1}</b>`, iconSize: [28, 28] }), title: p.n }); if (m.on) m.on("click", () => nmSelect(p.id)); m.addTo(NM_LAYER); });
    const sel = NM_SEL && L.find(p => p.id === NM_SEL);
    if (sel) NM_MAP.setView(sel.ll, 15); else NM_MAP.fitBounds([NM_SPOT.ll].concat(L.slice(0, 25).map(p => p.ll)), { padding: [28, 28], maxZoom: 15 });
    if (NM_MAP.invalidateSize) setTimeout(() => { if (NM_MAP) NM_MAP.invalidateSize(); }, 60);
  } catch (e) { /* the list is the main thing */ }
}

// ---- the way in (Things to Do, and the tile + Marvel bar call nmOpen)
function nmEntryHtml() {
  return `<button class="dm-entry nm-entry" data-nmopen="1"><span class="dm-trio off" aria-hidden="true">📍</span>
    <span class="grow"><b>Near Me</b><small>Food, sights, rest areas and places to stay around you or any town</small></span><span class="chev" aria-hidden="true">›</span></button>`;
}

document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-nmopen], #nmSheet button"); if (!b || typeof MODE === "undefined" || MODE !== "trip") return;
  const ds = b.dataset;
  if (ds.nmopen) { nmOpen(); return; }
  if (!nmOpenNow()) return;
  if (ds.nmclose) { nmBack(); return; }
  if (ds.nmgps) { nmGps(); return; }
  if (ds.nmspot) { if (ds.nmspot === "trip") nmTripSpot(); else { const l = nmLastSpot(); if (l) nmSetSpot(l); } return; }
  if (ds.nmchange) { NM_SPOT = null; NM_CAT = ""; NM_SEL = ""; NM_LIST = null; NM_ERR = ""; NM_MSG = ""; NM_TOKEN++; nmPaint(); nmDraw(); return; }
  if (ds.nmmi) { const m = Number(ds.nmmi); if (!NM_MILES.includes(m)) return; NM_MI = m; NM_SEL = ""; if (NM_CAT) nmLoad(); else nmPaint(); return; }
  if (ds.nmcat) { nmShowCat(ds.nmcat); return; }
  if (ds.nmretry) { NM_ERR = ""; nmLoad(true); return; }
  if (ds.nmsel !== undefined) { nmSelect(ds.nmsel); return; }
  if (ds.nmdmall || ds.nmdm) {                                               // Don't Miss It opens on top; its ‹ comes back here
    if (typeof dmOpen !== "function") return;
    const d = document.getElementById("dmSheet"); if (d) document.body.appendChild(d);
    const pick = ds.nmdm && typeof dmGet === "function" ? dmGet(ds.nmdm) : null;
    dmOpen(pick ? pick.st : ds.nmdmall); const d2 = document.getElementById("dmSheet"); if (d2) document.body.appendChild(d2);
    if (pick && typeof dmSelect === "function") dmSelect(pick.id);
    return;
  }
  const p = NM_LIST && NM_LIST.find(x => x.id === (ds.nmadd || ds.nmunadd || String(ds.nmlong || "").split("|")[0])); if (!p) return;
  const tr = nmTrip(); if (!tr) return;
  if (ds.nmadd) { NM_ADD = true; nmPaint(); const l = document.querySelector("#nmList .dm-long"); if (l) l.scrollIntoView({ block: "nearest" }); return; }
  if (ds.nmlong) { const m = Number(ds.nmlong.split("|")[1]) || 60; NM_ADD = false;
    if (!nmWish(tr, p)) wishSave(tr.id, t => t.wish.push({ id: uid(), title: p.n.slice(0, 60), mins: m, where: (p.a || nmWhere()).slice(0, 60), ...(p.dm ? { dm: p.dm } : { nm: p.id }) }));
    buzz(); nmPaint(); toast(`Added to ${String(tr.name || "your trip").slice(0, 40)}`); return; }
  if (ds.nmunadd) { wishSave(tr.id, t => { t.wish = t.wish.filter(w => !(p.dm ? w.dm === p.dm : w.nm === p.id)); }); nmPaint(); toast("Taken off your trip's list"); }
});
document.addEventListener("submit", e => {
  if (e.target.id !== "nmForm") return; e.preventDefault(); e.stopPropagation();
  const q = e.target.querySelector("[name=q]"); if (document.activeElement) document.activeElement.blur(); nmTyped(q ? q.value : "");
}, true);
