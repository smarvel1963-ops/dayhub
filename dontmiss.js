/* SAVE AS: dontmiss.js · LOCATION: C:/MarvelApps/dayhub/dontmiss.js
 * TRIP HUB - DON'T MISS IT (Scott 12/13: two Florida map pictures, "trip app suggestions", then "Yes, build it"; first asked for 11/15:
 * "todo list for travel app ... so people dont miss it when in area").
 *   Then his 50-state list the same evening ("this would also be a fantastic addition to Trip Hub"): all 50 states, what kind of place, places
 *   to eat, and "What's along my route?".
 *   Pick a state (or All states) and a kind: a map with a photo of each place, its line to the exact spot, and the same places in a list.
 *   Tap one: photo, what it is, Add to my trip, Directions, Want to go, Been there, its own website, its Google reviews.
 *   On my way: from, to, how far off the road; the places in the order they come up. The way is worked out HERE from a small map of the big
 *   highways (places/roads.json, ../triphub/tools/roads_build.py), so no routing service is paid or told where anyone is going. Good to
 *   a few miles, never turn-by-turn. A town we don't have is looked up once, the way the trip map does (trip.js mapGeocode).
 *   My List (the heart on top): everything marked Want to go or Been there, in any state.
 * The places ship with the app (../triphub/places/: places.json, p/ photos, t/ small ones), looked up once on the PC by
 * ../triphub/tools/places_lookup.py and packed by places_build.py. This phone never asks Wikipedia or anyone else about them. Every
 * photo shows who took it and its licence. Hours and prices are never shown: the place's own website has them.
 * The map is the one Trip Hub has had since v0.99 (trip.js loadLeaflet, OpenStreetMap pictures), loaded only when this screen opens.
 * If the trip is going to a state we have, that state opens first with a star on the trip's town (one look-up, trip.js mapGeocode).
 * Saved in S.spots = { want: { placeId: "YYYY-MM-DD" }, been: { placeId: "YYYY-MM-DD" } }: part of the backup like everything else.
 * "Add to my trip" puts the place on the trip's own "We'd like to do" list (trip.js tr.wish, with dm = the place), so Free Time, Group
 * Vote, Favorites and Search already know it. The traveler says how long; nothing is guessed.
 * Own pop-up screen (#dmSheet), so a redraw of the app never wipes the map. Trip Hub only: loaded by ../triphub/index.html + dontmiss.css.
 * DEPLOY ORDER: push dayhub first and let Pages publish, then triphub (the places, its page and its worker). */
"use strict";

const DM_STATES = "AL Alabama,AK Alaska,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,FL Florida,GA Georgia,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VA Virginia,WA Washington,WV West Virginia,WI Wisconsin,WY Wyoming".split(",").map(x => [x.slice(0, 2), x.slice(3)]);
const DM_LIST = "LIST", DM_US = "US", DM_WAY = "WAY", DM_LONG = [[60, "1 hour"], [120, "2 hours"], [180, "3 hours"], [240, "Half a day"]];
const DM_KINDS = [["park", "🏞️", "Parks and views"], ["water", "💧", "Waterfalls and springs"], ["beach", "🏖️", "Beaches and islands"], ["cave", "🔦", "Caves"], ["hist", "🏛️", "History"], ["museum", "🖼️", "Museums and gardens"], ["road", "🗿", "Roadside wonders"], ["drive", "🛣️", "Scenic drives"], ["fun", "🎢", "Rides and fun"], ["town", "🏙️", "Towns and city sights"]];
const DM_FOODS = [["bbq", "🍖", "Barbecue"], ["burger", "🍔", "Burgers and drive-ins"], ["diner", "🥞", "Breakfast and diners"], ["steak", "🥩", "Steakhouses"], ["sea", "🦞", "Seafood"], ["pizza", "🍕", "Pizza"], ["mex", "🌮", "Mexican"], ["sweet", "🍦", "Ice cream and sweets"], ["eat", "🍽️", "Local favorites"]];
const dmKinds = () => DM_TAB === "eat" ? DM_FOODS : DM_KINDS, dmIcon = p => ((p.eat ? DM_FOODS : DM_KINDS).find(x => x[0] === (p.eat || p.k)) || ["", p.eat ? "🍽️" : "📍"])[1];
// The whole-country map has room for a few photos only: the best known, spread out. The rest are dots until it's zoomed in.
const DM_STARS = new Set("az-grand-canyon wy-yellowstone sd-rushmore ny-niagara ca-golden-gate fl-key-west me-acadia ut-arches or-crater-lake mi-mackinac la-jackson-square tn-cades-cove tx-big-bend ar-whitaker-point mn-split-rock nc-hatteras".split(" "));
const DM_USBOX = [[24.6, -124.6], [49.3, -67]];
const DM_KEY = "triphub.dmstate", DM_WAYKEY = "triphub.dmway";
let DM_DATA = null, DM_LOADING = null, DM_ST = "", DM_TAB = "see", DM_KIND = "", DM_SEL = "", DM_ADD = false, DM_MAP = null, DM_LAYER = null, DM_FAIL = false, DM_SCROLL = 0;
let DM_ROADS = null, DM_ROUTE = null, DM_WAYFORM = null, DM_WAYMSG = "", DM_WAYBUSY = false;
const dmName = st => (DM_STATES.find(x => x[0] === st) || ["", ""])[1];
const dmOpenNow = () => { const el = document.getElementById("dmSheet"); return !!el && !el.classList.contains("hidden"); };
const dmDepth = () => dmOpenNow() && DM_SEL ? 1 : 0;                         // triptiles.js: an open place is one more step for the phone's back button

// ---- the places (fetched once, kept offline by the worker)
function dmLoad() {
  if (DM_DATA) return Promise.resolve(DM_DATA);
  if (!DM_LOADING) DM_LOADING = fetch("places/places.json").then(r => { if (!r.ok) throw new Error("places"); return r.json(); })
    .then(d => { DM_DATA = (Array.isArray(d.places) ? d.places : []).filter(p => p && SAFE_ID.test(String(p.id)) && dmName(p.st) && Number.isFinite(p.ll[0]) && Number.isFinite(p.ll[1])); DM_FAIL = false; return DM_DATA; })
    .catch(e => { DM_LOADING = null; DM_FAIL = true; throw e; });
  return DM_LOADING;
}
const dmGet = id => (DM_DATA || []).find(p => p.id === id) || null;
// ---- what the traveler marked
function dmMarks() {
  const s = S.spots && typeof S.spots === "object" && !Array.isArray(S.spots) ? S.spots : {}, ok = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
  return { want: ok(s.want), been: ok(s.been) };
}
function dmMark(kind, id) {
  const M = dmMarks(), N = { want: { ...M.want }, been: { ...M.been } }, on = !N[kind][id];
  if (on) N[kind][id] = today(); else delete N[kind][id];
  if (on && kind === "been") delete N.want[id];                             // been there: off the Want to go list
  snap(); S.spots = N; save(); buzz();
  return on;
}
// ---- the trip this screen works for: the one picked, unless it's over
function dmTrip() { const tr = typeof curTrip === "function" ? curTrip() : null; return tr && !((tr.end || tr.start) && daysUntil(tr.end || tr.start) < 0) ? tr : null; }
const dmWish = (tr, id) => tr ? tripWish(tr).find(w => w && w.dm === id) : null;
// Which state the trip is going to, from its own words ("Orlando, FL", "Florida Keys", "Hot Springs, Arkansas"); never from a guess.
function dmTripState(tr) {
  if (!tr) return "";
  const s = ` ${[tr.port, tr.name].map(x => String(x || "")).join(" , ")} `;
  const ab = DM_STATES.find(([k]) => new RegExp(`,\\s*${k}\\b`).test(s)); if (ab) return ab[0];      // ", FL" only: "OK" and "LA" are words too
  const full = DM_STATES.slice().sort((a, b) => b[1].length - a[1].length).find(([, n]) => new RegExp(`\\b${n}\\b${n === "Kansas" ? "(?! City)" : n === "Washington" ? "(?!,? D\\.?C)" : ""}`, "i").test(s));   // West Virginia before Virginia; never Kansas City (it's in two states) or Washington DC
  return full ? full[0] : "";
}
const dmTripTown = tr => tr && tr.port && typeof geoCache === "function" ? geoCache()[tr.port] : null;
function dmMiles(a, b) { const r = Math.PI / 180, x = Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2; return 7918 * Math.asin(Math.sqrt(x)); }
function dmFar(p) {                                                         // only for the trip's own state, only once its town is known
  const tr = dmTrip(), ll = dmTripTown(tr); if (!Array.isArray(ll) || dmTripState(tr) !== p.st) return null;
  const m = dmMiles(ll, p.ll); return m < 400 ? Math.max(1, Math.round(m)) : null;
}
// ---- the places on the screen now. A state: north to south. A drive: in the order they come up.
const dmWhole = () => DM_ST === DM_US && !DM_KIND;                          // the whole country, no kind picked: the list is the states themselves
function dmScope() {                                                        // before the kind is picked
  const all = DM_DATA || [], M = dmMarks();
  if (DM_ST === DM_LIST) return all.filter(p => M.want[p.id] || M.been[p.id]).sort((a, b) => (M.been[a.id] ? 1 : 0) - (M.been[b.id] ? 1 : 0) || b.ll[0] - a.ll[0]);
  if (DM_ST === DM_WAY) return DM_ROUTE ? DM_ROUTE.hits.map(h => ({ ...dmGet(h.id), mile: h.mile, off: h.off })).filter(p => p.id && !!p.eat === (DM_TAB === "eat")) : [];
  return all.filter(p => (DM_ST === DM_US || p.st === DM_ST) && !!p.eat === (DM_TAB === "eat")).sort((a, b) => (DM_ST === DM_US ? dmName(a.st).localeCompare(dmName(b.st)) : 0) || b.ll[0] - a.ll[0]);
}
const dmKindOf = p => p.eat || p.k;
const dmNow = () => dmScope().filter(p => !DM_KIND || DM_ST === DM_LIST || dmKindOf(p) === DM_KIND).map((p, i) => ({ ...p, num: dmWhole() ? 0 : i + 1 }));

// ---- the way in: one wide button (Home, Things to Do, the Map tab). Small pictures unless ⚙ Real photo is off.
function dmEntryHtml() {
  const st = dmTripState(dmTrip()), pic = S.photo !== false;
  return `<button class="dm-entry" data-dmopen="1">${pic ? `<span class="dm-trio" aria-hidden="true">${["az-grand-canyon", "ar-whitaker-point", "sd-rushmore"].map(n => `<i style="background-image:url(places/t/${n}.webp)"></i>`).join("")}</span>` : `<span class="dm-trio off" aria-hidden="true">🗺️</span>`}
    <span class="grow"><b>Don't Miss It</b><small>${st ? `Places worth a stop in ${esc(dmName(st))}` : "Places worth a stop in all 50 states"}</small></span><span class="chev" aria-hidden="true">›</span></button>`;
}

// ---- the screen
function dmOpen(st) {
  let el = document.getElementById("dmSheet");
  if (!el) { el = document.createElement("div"); el.id = "dmSheet"; el.className = "sheet dm"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Don't Miss It"); document.body.appendChild(el); }
  let last = ""; try { last = localStorage.getItem(DM_KEY) || ""; } catch (e) { /* private mode */ }
  DM_ST = dmName(st) || [DM_LIST, DM_US, DM_WAY].includes(st) ? st : dmTripState(dmTrip()) || (dmName(last) ? last : "") || DM_US;
  DM_TAB = "see"; DM_KIND = ""; DM_SEL = ""; DM_ADD = false; DM_SCROLL = 0; DM_WAYFORM = null; DM_WAYMSG = "";
  el.innerHTML = `<div class="sheet-body dm-body"><div class="dm-head"><button class="dm-back" data-dmclose="1" aria-label="Back">‹</button><h2>Don't Miss It</h2><button class="dm-heart" id="dmHeart" data-dmst="${DM_LIST}"></button></div>
    <div class="dm-picks" id="dmPicks"></div><div id="dmMap" class="dm-map" role="region" aria-label="Map of the places"><div class="map-msg">Loading the map…</div></div><div class="dm-list" id="dmList" tabindex="-1"></div></div>`;
  el.classList.remove("hidden"); dmDropMap(); dmPaint();
  dmLoad().then(() => { if (!dmOpenNow()) return; dmPaint(); dmDraw(true); dmTown(); }, () => { if (dmOpenNow()) dmPaint(); });
}
function dmDropMap() { if (DM_MAP) { try { DM_MAP.remove(); } catch (e) { /* old map */ } } DM_MAP = DM_LAYER = null; }
function dmClose() { DM_SEL = ""; dmDropMap(); hideSheet("dmSheet"); render(); }
function dmPick(st) {                                                       // another state, All states, My List or a drive
  DM_ST = st; DM_KIND = ""; DM_SEL = ""; DM_ADD = false; DM_SCROLL = 0;
  if (dmName(st)) { try { localStorage.setItem(DM_KEY, st); } catch (e) { /* private mode */ } if (DM_TAB === "eat" && !(DM_DATA || []).some(p => p.st === st && p.eat)) DM_TAB = "see"; }
  dmPaint(); const b = document.getElementById("dmList"); if (b) b.scrollTop = 0; dmDraw(true);
}
function dmSelect(id) {                                                     // a place, or "" = back to the list
  const box = document.getElementById("dmList"); if (id && !DM_SEL && box) DM_SCROLL = box.scrollTop;
  DM_SEL = id; DM_ADD = false; dmPaint(); dmDraw(false);
  const b2 = document.getElementById("dmList"); if (b2) { b2.scrollTop = id ? 0 : DM_SCROLL; if (id) b2.focus({ preventScroll: true }); }
}
const dmThumb = p => p.ph && S.photo !== false ? `<span class="dm-th" aria-hidden="true" style="background-image:url(places/t/${p.id}.webp)"></span>` : `<span class="dm-th eat" aria-hidden="true">${dmIcon(p)}</span>`;
function dmPaint() {
  const picks = document.getElementById("dmPicks"), box = document.getElementById("dmList"), heart = document.getElementById("dmHeart"); if (!picks || !box) return;
  const M = dmMarks(), marked = DM_DATA ? DM_DATA.filter(p => M.want[p.id] || M.been[p.id]).length : 0, mine = dmTripState(dmTrip());
  if (heart) { heart.innerHTML = `❤️${marked ? `<s>${marked}</s>` : ""}`; heart.setAttribute("aria-label", `My List, ${marked} ${marked === 1 ? "place" : "places"}`); heart.classList.toggle("on", DM_ST === DM_LIST); }
  const opt = (v, t, on) => `<option value="${v}"${on ? " selected" : ""}>${esc(t)}</option>`, sc = DM_DATA ? dmScope() : [], n = {}; sc.forEach(p => { n[dmKindOf(p)] = (n[dmKindOf(p)] || 0) + 1; });
  const st = `<select id="dmState" aria-label="Pick a state">${DM_ST === DM_LIST ? opt(DM_LIST, "❤️ My List", true) : ""}${DM_ST === DM_WAY ? opt(DM_WAY, "🛣️ On my way", true) : ""}${mine ? opt(mine, `⭐ ${dmName(mine)} (your trip)`, DM_ST === mine) : ""}${opt(DM_US, "🇺🇸 All states", DM_ST === DM_US)}${DM_STATES.filter(([k]) => k !== mine).map(([k, t]) => opt(k, t, DM_ST === k)).join("")}</select>`;
  const kinds = dmKinds().filter(([k]) => n[k]);
  picks.innerHTML = st + (kinds.length > 1 && DM_ST !== DM_LIST ? `<select id="dmKind" aria-label="What kind of place">${opt("", DM_TAB === "eat" ? "All food" : "All kinds", !DM_KIND)}${kinds.map(([k, ic, t]) => opt(k, `${ic} ${t} (${n[k]})`, DM_KIND === k)).join("")}</select>` : "");
  if (!DM_DATA) { box.innerHTML = DM_FAIL ? `<div class="dm-msg">The places need a connection the first time. Check your signal, then <button class="btn sm" data-dmretry="1">Try again</button></div>` : `<div class="dm-msg">Getting the places…</div>`; return; }
  const p = DM_SEL && dmGet(DM_SEL); box.innerHTML = p ? dmPlaceHtml(p) : dmListHtml();
}
const dmOn = (on, attrs, t) => `<button ${attrs} class="${on ? "on" : ""}" aria-pressed="${!!on}">${t}</button>`;
function dmListHtml() {
  const L = dmNow(), M = dmMarks(), here = DM_ST === DM_LIST, way = DM_ST === DM_WAY;
  const tabs = here ? "" : `<div class="dm-tabs" role="group" aria-label="What to show">${dmOn(DM_TAB === "see", 'data-dmtab="see"', "📸 See")}${dmOn(DM_TAB === "eat", 'data-dmtab="eat"', "🍔 Eat")}${dmOn(way, 'data-dmst="WAY"', "🛣️ On my way")}</div>`;
  if (way && (!DM_ROUTE || DM_WAYFORM)) return tabs + dmWayForm();
  if (dmWhole()) { const n = {}; L.forEach(p => { n[p.st] = (n[p.st] || 0) + 1; });
    return tabs + `<h3>${DM_TAB === "eat" ? "Places to eat" : "Places to see"} in all 50 states</h3><div class="dm-grid">${DM_STATES.filter(([k]) => n[k]).map(([k, t]) => `<button data-dmst="${k}"><b>${t}</b><small>${n[k]} ${n[k] === 1 ? "place" : "places"}</small></button>`).join("")}</div>`; }
  const multi = here || way || DM_ST === DM_US;
  const row = p => { const far = dmFar(p), bits = [p.t + (multi ? `, ${dmName(p.st)}` : ""), way ? dmMileWords(p) : far ? `about ${far} mi from ${placeName(dmTrip().port)}` : ""].filter(Boolean);
    return `<button class="dm-row" data-dmsel="${p.id}"><span class="dm-n" aria-hidden="true">${p.num}</span>${dmThumb(p)}<span class="grow"><b>${esc(p.n)}</b><small>${bits.map(esc).join(" · ")}</small></span>${M.been[p.id] ? `<span class="dm-mk" role="img" aria-label="Been there">✅</span>` : M.want[p.id] ? `<span class="dm-mk" role="img" aria-label="Want to go">❤️</span>` : ""}<span class="chev" aria-hidden="true">›</span></button>`; };
  const top = way ? `<div class="dm-way"><span class="grow"><b>${esc(DM_ROUTE.from)} → ${esc(DM_ROUTE.to)}</b><small>About ${DM_ROUTE.miles} miles, stops within ${DM_ROUTE.far} miles of the road</small></span><button class="dm-b" data-dmwayedit="1">Change</button></div>` : "";
  if (!L.length) return tabs + top + `<div class="dm-msg">${here ? "Nothing here yet. Open a place and tap Want to go or Been there." : way ? `${DM_TAB === "eat" ? "No places to eat" : "Nothing to see"} on our list that close to this road. Tap Change and try farther off the road.` : DM_TAB === "eat" ? "No places to eat here yet. More are on the way." : "No places here yet."}</div>`;
  const body = here ? [["Want to go", L.filter(p => !M.been[p.id])], ["Been there", L.filter(p => M.been[p.id])]].filter(([, R]) => R.length).map(([h, R]) => `<h3>${h} (${R.length})</h3>${R.map(row).join("")}`).join("") : L.map(row).join("");
  return tabs + top + body + `<p class="fine dm-fine">${way ? "The orange line follows the big highways, so miles are close, not exact. Your maps app has the real turns. " : L.some(p => dmFar(p)) ? "Miles are in a straight line; the drive is longer. " : ""}Hours, prices and closings change, so check with a place before you drive there.</p>`;
}

// ---- ON MY WAY: which way the drive goes, worked out on this phone from towns and the highways that join them.
const dmMileWords = p => `${p.mile < 15 ? "near the start" : `about ${Math.round(p.mile / 10) * 10} mi in`}${p.off > 10 ? `, ${Math.round(p.off / 5) * 5} mi off the road` : ""}`;
function dmWayForm() {
  const F = DM_WAYFORM || (DM_WAYFORM = dmWayLast()), towns = DM_ROADS ? DM_ROADS.t : [];
  return `<form class="dm-form" id="dmWayForm" autocomplete="off"><h3>What's along my route?</h3>
    <label>Leaving from<input name="from" list="dmTowns" maxlength="60" value="${esc(F.from)}" placeholder="Conway, AR" autocapitalize="words"></label>
    <label>Going to<input name="to" list="dmTowns" maxlength="60" value="${esc(F.to)}" placeholder="Destin, FL" autocapitalize="words"></label>
    <datalist id="dmTowns">${towns.map(t => `<option value="${esc(t[0].slice(0, -3))}, ${t[0].slice(-2)}"></option>`).join("")}</datalist>
    <b class="dm-lbl" id="dmFarLbl">How far off the road?</b><div class="dm-tabs" role="group" aria-labelledby="dmFarLbl">${[15, 40, 75].map(n => dmOn(F.far === n, `type="button" data-dmfar="${n}"`, `${n} miles`)).join("")}</div>
    ${DM_WAYMSG ? `<p class="dm-warn" role="alert">${esc(DM_WAYMSG)}</p>` : ""}<button class="dm-b go" type="submit"${DM_WAYBUSY ? " disabled" : ""}>${DM_WAYBUSY ? "Looking…" : "Find places on the way"}</button></form>`;
}
function dmWayLast() {
  let v = {}; try { v = JSON.parse(localStorage.getItem(DM_WAYKEY) || "{}") || {}; } catch (e) { /* none yet */ }
  const tr = dmTrip(), str = x => typeof x === "string" ? x.slice(0, 60) : "", at = tr && tr.port && dmTripState(tr) ? String(tr.port).slice(0, 60) : "";
  return { from: str(v.from), to: at || str(v.to), far: [15, 40, 75].includes(v.far) ? v.far : 40 };
}
const dmPlain = s => String(s || "").toLowerCase().replace(/[.,']/g, " ").replace(/\b(saint)\b/g, "st").replace(/\s+/g, " ").trim();
function dmLoadRoads() {
  if (DM_ROADS) return Promise.resolve(DM_ROADS);
  return fetch("places/roads.json").then(r => { if (!r.ok) throw new Error("roads"); return r.json(); }).then(d => { DM_ROADS = { t: d.t, r: d.r }; return DM_ROADS; });
}
// "Conway, AR" / "conway arkansas": our own towns first; any other town is looked up once. Returns [lat, lon], 0 = no such place, null = no signal.
async function dmSpot(q) {
  const s = dmPlain(q), t = DM_ROADS.t, hit = t.find(x => { const c = dmPlain(x[0].slice(0, -3)), k = x[0].slice(-2); return s === `${c} ${k.toLowerCase()}` || s === `${c} ${dmName(k).toLowerCase()}`; });
  if (hit) return [hit[1], hit[2]];
  const only = t.filter(x => dmPlain(x[0].slice(0, -3)) === s); if (only.length === 1) return [only[0][1], only[0][2]];
  return mapGeocode(/,/.test(q) || q.length < 3 ? q : `${q}, USA`);
}
function dmRoadWay(a, b) {                                                  // Dijkstra: the quickest way, towns in between. { pts, miles } or null
  const T = DM_ROADS.t, N = T.length, A = N, B = N + 1, at = i => i === A ? a : i === B ? b : [T[i][1], T[i][2]], G = Array.from({ length: N + 2 }, () => []);
  const join = (i, j, d, k) => { G[i].push([j, d, d * k]); G[j].push([i, d, d * k]); };
  DM_ROADS.r.forEach(([i, j, k]) => join(i, j, dmMiles(at(i), at(j)), k ? 1.25 : 1));
  for (const [e, p] of [[A, a], [B, b]]) { const near = T.map((t, i) => [i, dmMiles(p, [t[1], t[2]])]).sort((x, y) => x[1] - y[1]).slice(0, 4); if (near[0][1] > 130) return null; near.forEach(([i, d]) => join(e, i, d, 1.5)); }
  if (dmMiles(a, b) < 45) join(A, B, dmMiles(a, b), 1.5);
  const cost = new Array(N + 2).fill(Infinity), from = new Array(N + 2).fill(-1), done = new Array(N + 2).fill(false); cost[A] = 0;
  for (;;) { let u = -1; for (let i = 0; i < N + 2; i++) if (!done[i] && cost[i] < Infinity && (u < 0 || cost[i] < cost[u])) u = i;
    if (u < 0) return null; if (u === B) break; done[u] = true;
    for (const [v, , c] of G[u]) if (cost[u] + c < cost[v]) { cost[v] = cost[u] + c; from[v] = u; } }
  const pts = []; for (let i = B; i >= 0; i = from[i]) pts.unshift(at(i));
  return { pts, miles: pts.slice(1).reduce((s, p, i) => s + dmMiles(pts[i], p), 0) };
}
const DM_BEND = 1.06;                                                       // real highways run about 6% longer than straight hops between these towns (checked on 4 long drives)
function dmAlong(W, far) {                                                  // every place within `far` miles of the line, with how many miles in it comes
  const hits = []; let run = 0; const legs = W.pts.slice(1).map((p, i) => { const d = dmMiles(W.pts[i], p), l = { a: W.pts[i], b: p, d, run }; run += d; return l; });
  (DM_DATA || []).forEach(p => { let best = null;
    legs.forEach(l => { const k = Math.cos(p.ll[0] * Math.PI / 180), ax = (l.a[1] - p.ll[1]) * k, ay = l.a[0] - p.ll[0], bx = (l.b[1] - p.ll[1]) * k, by = l.b[0] - p.ll[0], q = (bx - ax) ** 2 + (by - ay) ** 2;
      const t = q ? Math.max(0, Math.min(1, -(ax * (bx - ax) + ay * (by - ay)) / q)) : 0, off = Math.hypot(ax + t * (bx - ax), ay + t * (by - ay)) * 69.1;
      if (!best || off < best.off) best = { id: p.id, off, mile: (l.run + t * l.d) * DM_BEND }; });
    if (best && best.off <= far) hits.push(best); });
  return hits.sort((x, y) => x.mile - y.mile);
}
async function dmFindWay() {
  const F = DM_WAYFORM; if (!F || DM_WAYBUSY) return;
  const say = m => { DM_WAYMSG = m; DM_WAYBUSY = false; if (dmOpenNow() && DM_ST === DM_WAY) dmPaint(); };
  if (!F.from.trim() || !F.to.trim()) { say("Type both towns, like Conway, AR."); return; }
  DM_WAYBUSY = true; DM_WAYMSG = ""; dmPaint();
  try { await dmLoadRoads(); } catch (e) { say("This needs a connection the first time. Check your signal and try again."); return; }
  const ends = []; for (const q of [F.from, F.to]) { const ll = await dmSpot(q); if (!Array.isArray(ll)) { say(ll === null ? "That town needs a connection to look up. Check your signal and try again." : `I can't find "${q.trim()}". Add the state, like Conway, AR.`); return; } ends.push(ll); }
  if (!dmOpenNow() || DM_ST !== DM_WAY) { DM_WAYBUSY = false; return; }
  const W = dmRoadWay(ends[0], ends[1]);
  if (!W || W.miles < 5) { say(W ? "Those two are the same place." : "I only know the roads inside the United States, and this drive leaves them."); return; }
  const nice = q => { const s = q.trim().replace(/\s+/g, " ").split(",")[0]; return s.charAt(0).toUpperCase() + s.slice(1); };
  DM_ROUTE = { from: nice(F.from), to: nice(F.to), q: [F.from.trim(), F.to.trim()], far: F.far, pts: W.pts, miles: Math.round(W.miles * DM_BEND / 10) * 10 || 10, hits: dmAlong(W, F.far) };
  try { localStorage.setItem(DM_WAYKEY, JSON.stringify({ from: F.from.trim(), to: F.to.trim(), far: F.far })); } catch (e) { /* private mode */ }
  DM_WAYFORM = null; DM_WAYBUSY = false; DM_KIND = ""; dmPaint(); const b = document.getElementById("dmList"); if (b) b.scrollTop = 0; dmDraw(true);
}
// 2.37 SCOTT'S SAVED VIDEOS (12/25: "in my fb messenber i want place uniquily incorporated into my travel app and recipes and also same use vids as
// well for that"). p.v = the posts and reels he saved for this place (../triphub/tools/places_library.py): "Watch the video" with the page's
// name, opened on Facebook. The video itself is never copied into the app; each place is on the list once, so its videos sit on its own card.
const dmVids = p => {
  const L = (Array.isArray(p.v) ? p.v : []).filter(x => x && /^https:\/\/(www\.)?facebook\.com\//.test(String(x.u || "")));
  return L.length ? `<div class="dm-vids">${L.map(x => `<a class="dm-b dm-vid" href="${esc(x.u)}" target="_blank" rel="noopener"><span>▶ Watch the video</span>${x.by ? `<small>${esc(x.by)}</small>` : ""}</a>`).join("")}</div>` : "";
};
function dmPlaceHtml(p) {
  const M = dmMarks(), tr = dmTrip(), w = dmWish(tr, p.id), st = dmName(p.st), far = dmFar(p), name = tr ? String(tr.name || "my trip") : "", way = DM_ST === DM_WAY && DM_ROUTE ? DM_ROUTE.hits.find(h => h.id === p.id) : null;
  const q = encodeURIComponent(`${p.n}, ${p.a || p.t + ", " + st}`);
  const add = w ? `<button class="dm-b on" data-dmunadd="${p.id}">✓ On your trip's list</button>` : `<button class="dm-b go" data-dmadd="${p.id}">＋ ${tr ? "Add to my trip" : "Start a trip here"}</button>`;
  return `<button class="dm-all" data-dmsel="">‹ All places</button>
    ${p.ph && S.photo !== false ? `<img class="dm-photo" src="places/p/${p.id}.webp" width="${p.ph.w}" height="${p.ph.h}" alt="${esc(p.n)}">` : ""}
    <div class="dm-card"><h3>${esc(p.n)}</h3><p class="dm-town">${dmIcon(p)} ${esc(p.t)}, ${esc(st)}${way ? ` · ${esc(dmMileWords(way))}` : far ? ` · about ${far} mi from ${esc(placeName(tr.port))}` : ""}</p><p class="dm-w">${esc(p.w)}</p>
    ${DM_ADD && tr && !w ? `<div class="dm-long" role="group" aria-label="How long would you like there?"><b>How long would you like there?</b><div class="dm-btns">${DM_LONG.map(([m, l]) => `<button class="dm-b" data-dmlong="${p.id}|${m}">${l}</button>`).join("")}</div><small>It goes on the "We'd like to do" list of ${esc(name)}.</small></div>`
    : `<div class="dm-btns">${add}<a class="dm-b" href="https://www.google.com/maps/dir/?api=1&destination=${q}" target="_blank" rel="noopener">🚗 Directions</a>
      <button class="dm-b${M.want[p.id] ? " on" : ""}" data-dmwant="${p.id}" aria-pressed="${!!M.want[p.id]}">❤️ Want to go</button><button class="dm-b${M.been[p.id] ? " on" : ""}" data-dmbeen="${p.id}" aria-pressed="${!!M.been[p.id]}">✅ Been there</button></div>`}
    ${dmVids(p)}
    <p class="dm-links">${p.site ? `<a href="${esc(p.site)}" target="_blank" rel="noopener">Its website</a>` : ""}<a href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener">Google reviews and hours</a>${p.wiki ? `<a href="${esc(p.wiki)}" target="_blank" rel="noopener">More about it</a>` : ""}</p>
    ${p.ph && S.photo !== false ? `<p class="fine dm-fine">Photo: ${esc(p.ph.by)}, <a href="${esc(p.ph.page)}" target="_blank" rel="noopener">Wikimedia Commons</a>, ${p.ph.licu ? `<a href="${esc(p.ph.licu)}" target="_blank" rel="noopener">${esc(p.ph.lic)}</a>` : esc(p.ph.lic)}, made smaller.</p>` : ""}${p.eat ? `<p class="fine dm-fine">We picked it, nobody paid to be here. Stars and reviews are on Google.</p>` : ""}</div>`;
}

// ---- the map: a dot on the exact spot, a round photo beside it, a line between. Photos never cover each other or a dot; one with no room is
// its numbered dot until the map is zoomed in.
async function dmDraw(fit) {
  const el = document.getElementById("dmMap"); if (!el || !DM_DATA) return;
  const L = dmNow();
  let G; try { G = await loadLeaflet(); } catch (e) { if (dmOpenNow()) el.innerHTML = `<div class="map-msg">The map needs a connection. The places are listed below.</div>`; return; }
  if (!dmOpenNow() || !document.body.contains(el)) return;                  // closed while the map code loaded
  if (!DM_MAP) {
    el.innerHTML = "";
    DM_MAP = G.map(el, { zoomControl: true, attributionControl: true, zoomSnap: .25, minZoom: 3 });
    G.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: "© OpenStreetMap contributors" }).addTo(DM_MAP);
    DM_MAP.setView([38, -96], 4); fit = true;
    if (DM_MAP.on) DM_MAP.on("zoomend moveend resize", () => dmPins());
  }
  if (DM_SEL) { const p = dmGet(DM_SEL); if (p) DM_MAP.setView(p.ll, Math.max(8, DM_MAP.getZoom ? DM_MAP.getZoom() : 8)); }
  else if (fit !== null) {
    const low = L.some(p => p.st !== "AK" && p.st !== "HI"), pts = DM_ST === DM_WAY && DM_ROUTE ? DM_ROUTE.pts : DM_ST === DM_US && low ? DM_USBOX : L.map(p => p.ll);
    if (pts.length > 1) DM_MAP.fitBounds(pts, { padding: DM_ST === DM_US ? [6, 6] : [44, 44], maxZoom: 10 }); else if (pts.length) DM_MAP.setView(pts[0], 8); else if (DM_ST === DM_US || DM_ST === DM_WAY) DM_MAP.fitBounds(DM_USBOX, { padding: [6, 6] });
  }
  dmPins();
}
// Where each photo goes (screen points): near its own spot, fanned away from the middle of the group.
function dmPlan(P, W, H, R) {
  const D = 8, cx = P.reduce((s, p) => s + p.x, 0) / (P.length || 1), cy = P.reduce((s, p) => s + p.y, 0) / (P.length || 1), put = [], lines = [];
  const cross = (a, b, c, d) => { const s = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x); return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0; };
  const toLine = (p, a, b) => { const l = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / l)); return Math.hypot(p.x - a.x - t * (b.x - a.x), p.y - a.y - t * (b.y - a.y)); };
  const inside = p => p.x > 0 && p.y > 0 && p.x < W && p.y < H;
  P.slice().sort((a, b) => (b.sel ? 1 : 0) - (a.sel ? 1 : 0) || Math.hypot(b.x - cx, b.y - cy) - Math.hypot(a.x - cx, a.y - cy)).forEach(p => {
    const out = Math.atan2(p.y - cy, p.x - cx); let best = null;
    if (p.sel && p.alone) best = null;
    for (const d of [R + 14, R + 30, R + 50, R + 74].concat(p.sel ? [R + 102, R + 134] : [])) for (let i = 0; i < 24; i++) {
      const t = out + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 12, b = { x: p.x + Math.cos(t) * d, y: p.y + Math.sin(t) * d };
      if (inside(p) && (b.x < R + 4 || b.y < R + 4 || b.x > W - R - 4 || b.y > H - R - 14 || (b.x < R + 44 && b.y < R + 76))) continue;   // in view, clear of the + and - buttons
      if (put.some(o => Math.hypot(o.x - b.x, o.y - b.y) < 2 * R + 3) || P.some(o => Math.hypot(o.x - b.x, o.y - b.y) < R + D + 2)) continue;
      const cost = d + Math.abs(t - out) * 10 + lines.filter(l => cross(p, b, l[0], l[1])).length * 70 + put.filter(o => toLine(o, p, b) < R).length * 70 + lines.filter(l => toLine(b, l[0], l[1]) < R).length * 70;
      if (!best || cost < best.cost) best = { ...b, cost };
    }
    if (best && best.cost < 320) { put.push({ ...best, id: p.id }); lines.push([p, best]); }
  });
  return Object.fromEntries(put.map(b => [b.id, b]));
}
function dmPins() {
  const G = window.L, m = DM_MAP; if (!m || !G || !dmOpenNow()) return;
  if (DM_LAYER && DM_LAYER.remove) DM_LAYER.remove();
  if (!G.layerGroup || !m.latLngToContainerPoint) return;                    // (the main test suite's tiny stand-in map has neither)
  DM_LAYER = G.layerGroup().addTo(m);
  const sz = m.getSize(), R = sz.x < 350 ? 22 : 26, L = dmNow();
  const P = L.map(p => ({ ...m.latLngToContainerPoint(p.ll), id: p.id, sel: p.id === DM_SEL })), near = P.filter(p => p.x > -40 && p.y > -40 && p.x < sz.x + 40 && p.y < sz.y + 40);
  const few = near.length <= 45, pic = new Set(L.filter(p => p.ph && S.photo !== false).map(p => p.id)), spot = dmPlan(near.filter(p => pic.has(p.id) && (few || p.sel || DM_STARS.has(p.id))), sz.x, sz.y, R);       // the whole country: a few photos, dots for the rest
  if (DM_ST === DM_WAY && DM_ROUTE) G.polyline(DM_ROUTE.pts, { color: "#e8742a", weight: 5, opacity: .85, interactive: false }).addTo(DM_LAYER);
  L.forEach(p => { const b = spot[p.id], sel = p.id === DM_SEL, go = () => { if (DM_SEL !== p.id) { dmSelect(p.id); if (typeof ttSyncSoon === "function") ttSyncSoon(); } };
    const mk = (ll, cls, html, n, z) => G.marker(ll, { title: p.n, keyboard: few && (!b || cls === "dm-bub"), zIndexOffset: z, icon: G.divIcon({ className: `${cls}${sel ? " sel" : ""}${p.eat ? " eat" : ""}`, html, iconSize: [n, n] }) }).on("click", go).addTo(DM_LAYER);
    if (b) { const ll = m.containerPointToLatLng([b.x, b.y]); G.polyline([p.ll, ll], { color: "#c62828", weight: 2.5, interactive: false, className: "dm-line" }).addTo(DM_LAYER);
      const inner = `<i style="background-image:url(places/t/${p.id}.webp)"></i>`;
      mk(p.ll, "dm-dot", "", 14, 0); mk(ll, "dm-bub", `${inner}${p.num ? `<s>${p.num}</s>` : ""}`, R * 2, sel ? 900 : 500); }
    else if (p.num && few) mk(p.ll, "dm-num", `<em>${dmIcon(p)}</em><s>${p.num}</s>`, 34, sel ? 900 : 300);   // no photo, or no room for it: a small pin on the exact spot
    else mk(p.ll, "dm-pip", "<s></s>", 24, 100); });
  const tr = dmTrip(), ll = dmTripTown(tr);
  if (Array.isArray(ll) && dmTripState(tr) === DM_ST) G.marker(ll, { title: `Your trip: ${placeName(tr.port)}`, keyboard: false, zIndexOffset: 200, icon: G.divIcon({ className: "dm-star", html: "⭐", iconSize: [26, 26] }) }).addTo(DM_LAYER);
}
// The trip's own town: one look-up, the same one the trip map does, kept on this phone.
async function dmTown() {
  const tr = dmTrip(); if (!tr || !tr.port || !dmTripState(tr) || typeof mapGeocode !== "function" || tr.port in geoCache()) return;
  await mapGeocode(tr.port); if (dmOpenNow()) { const b = document.getElementById("dmList"), y = b ? b.scrollTop : 0; if (!DM_ADD) dmPaint(); if (b) b.scrollTop = y; dmPins(); }
}
function dmStartTrip(p) {                                                   // no trip ahead: the trip form with this place's town filled in, dates are theirs
  const st = dmName(p.st); dmClose(); TRIP_EDIT = null; openQA("trip");
  const f = document.getElementById("qaForm"); if (!f) return;
  const set = (n, v) => { const x = f.querySelector(`[name="${n}"]`); if (x) x.value = v; };
  set("tname", `${st} trip`); set("port", `${p.t}, ${p.st}`);
}

document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-dmopen], #dmSheet button"); if (!b || typeof MODE === "undefined" || MODE !== "trip") return;
  const ds = b.dataset;
  if (ds.dmopen) { dmOpen(ds.dmopen); return; }
  if (ds.dmclose) { if (DM_SEL) dmSelect(""); else dmClose(); return; }      // ‹ : the place first, then the screen
  if (ds.dmretry) { DM_FAIL = false; dmPaint(); dmLoad().then(() => { if (dmOpenNow()) { dmPaint(); dmDraw(true); dmTown(); } }, () => { if (dmOpenNow()) dmPaint(); }); return; }
  if (ds.dmst) { if (ds.dmst === DM_WAY) { if (DM_ST === DM_WAY) return; dmLoadRoads().then(() => { if (dmOpenNow() && DM_ST === DM_WAY && (!DM_ROUTE || DM_WAYFORM) && !DM_WAYBUSY) { const f = document.activeElement; if (!f || !f.closest || !f.closest("#dmWayForm")) dmPaint(); } }, () => {}); }
    dmPick(ds.dmst); return; }
  if (ds.dmfar) { if (DM_WAYFORM) { DM_WAYFORM.far = Number(ds.dmfar); document.querySelectorAll("#dmWayForm [data-dmfar]").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); }); } return; }
  if (ds.dmwayedit) { DM_WAYFORM = DM_ROUTE ? { from: DM_ROUTE.q[0], to: DM_ROUTE.q[1], far: DM_ROUTE.far } : dmWayLast(); DM_WAYMSG = ""; dmPaint(); return; }
  if (ds.dmtab) { DM_TAB = ds.dmtab === "eat" ? "eat" : "see"; DM_KIND = ""; DM_SEL = ""; if (DM_ST === DM_LIST) DM_ST = DM_US; DM_SCROLL = 0; dmPaint(); const box = document.getElementById("dmList"); if (box) box.scrollTop = 0; dmDraw(true); return; }
  if (ds.dmsel !== undefined) { if (!ds.dmsel || dmGet(ds.dmsel)) dmSelect(ds.dmsel); return; }
  const p = dmGet(ds.dmwant || ds.dmbeen || ds.dmadd || ds.dmunadd || String(ds.dmlong || "").split("|")[0]); if (!p) return;
  if (ds.dmwant) { const on = dmMark("want", p.id); dmPaint(); toast(on ? "❤️ On My List" : "Taken off My List"); return; }
  if (ds.dmbeen) { const on = dmMark("been", p.id); dmPaint(); toast(on ? "✅ Been there" : "Taken off Been there"); return; }
  const tr = dmTrip();
  if (ds.dmadd) { if (!tr) { dmStartTrip(p); return; } DM_ADD = true; dmPaint(); const l = document.querySelector("#dmList .dm-long"); if (l) l.scrollIntoView({ block: "nearest" }); return; }
  if (!tr) return;
  if (ds.dmlong) { const m = Number(ds.dmlong.split("|")[1]) || 60; DM_ADD = false;
    if (!dmWish(tr, p.id)) wishSave(tr.id, t => t.wish.push({ id: uid(), title: p.n.slice(0, 60), mins: m, where: `${p.t}, ${p.st}`.slice(0, 60), dm: p.id }));
    buzz(); dmPaint(); toast(`Added to ${String(tr.name || "your trip").slice(0, 40)}`); return; }
  if (ds.dmunadd) { wishSave(tr.id, t => { t.wish = t.wish.filter(w => w.dm !== p.id); }); dmPaint(); toast("Taken off your trip's list"); }
});
// The two lists on top, and the drive's form (kept as it's typed, so a redraw never wipes it).
document.addEventListener("change", e => {
  if (e.target.id === "dmState") { dmPick(e.target.value); if (typeof ttSyncSoon === "function") ttSyncSoon(); }
  else if (e.target.id === "dmKind") { DM_KIND = e.target.value; DM_SEL = ""; DM_SCROLL = 0; dmPaint(); const b = document.getElementById("dmList"); if (b) b.scrollTop = 0; dmDraw(true); }
});
document.addEventListener("input", e => { if (DM_WAYFORM && e.target.closest && e.target.closest("#dmWayForm") && (e.target.name === "from" || e.target.name === "to")) DM_WAYFORM[e.target.name] = e.target.value.slice(0, 60); });
document.addEventListener("submit", e => { if (e.target.id !== "dmWayForm") return; e.preventDefault(); e.stopPropagation(); if (document.activeElement) document.activeElement.blur(); dmFindWay(); }, true);
