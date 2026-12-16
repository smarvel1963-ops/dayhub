/* SAVE AS: weather.js · LOCATION: C:/MarvelApps/dayhub/weather.js
 * v2.25 US WEATHER FROM THE NATIONAL WEATHER SERVICE, for every Hub (loaded once, by wxLoad() in app.js).
 * Why: Open-Meteo's free service is for non-commercial use only. api.weather.gov is "open data, free to use for any purpose"
 * (weather.gov/documentation/services-web-api), needs no key, and lets a phone ask it directly. It covers the 50 states, DC, Puerto Rico,
 * the US Virgin Islands, Guam and the Northern Marianas. Everywhere else, and the search for a place name with no state, is still
 * Open-Meteo (app.js forecast / geocode). Sources and the open choices: docs/hub_improvement/night_2026-12-16/WEATHER_SOURCE.md.
 * - nwForecast(place): the same answer app.js forecast() always gave the cards. nwDay(place, day): one day of a trip.
 * - "Conway, AR" is looked up at Zippopotam.us, the postal service the Hubs already use for ZIP codes (nwCity).
 * - No UV number here (the Weather Service doesn't have one), and it reaches about 7 days.
 * - Sunrise and sunset are worked out on the phone (sun), good to about a minute.
 * - The last answer per place stays on this phone (hub.wx, 4 places, shared by the Hubs), so a bad hour at the Weather Service shows the
 *   forecast from a little earlier, with its time, instead of nothing. Erase removes it (app.js forgetPhone).
 */
"use strict";
const NWS = "https://api.weather.gov", NW_KEY = "hub.wx", NW_HOUR = 3600000, NW_KEEP = 12 * NW_HOUR;
const NW_ST = Object.fromEntries(("AL Alabama,AK Alaska,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,DC District of Columbia,FL Florida,GA Georgia,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VA Virginia,WA Washington,WV West Virginia,WI Wisconsin,WY Wyoming")
  .split(",").map(x => [x.slice(0, 2).toLowerCase(), x.slice(3)]));

// ---- "City, ST" -> its place on the map. Only an exact name in that state counts: "Little Rock" is not North Little Rock.
const nwName = s => String(s || "").toLowerCase().replace(/\./g, "").replace(/['\u2019-]/g, " ").replace(/\s+/g, " ").trim().replace(/\bst (?=\w)/g, "saint ").replace(/^ft /, "fort ").replace(/^mt /, "mount "), nwSame = s => nwName(s).replace(/ /g, "");
function nwState(s) {
  const t = String(s || "").toLowerCase().replace(/[^a-z ]/g, "").trim(); if (NW_ST[t]) return t;
  return t.length < 4 ? "" : Object.keys(NW_ST).find(k => NW_ST[k].toLowerCase() === t) || "";
}
async function nwCity(name, state) {
  const st = nwState(state), nm = nwName(name); if (!st || !nm) return null;
  const r = await fetch(`https://api.zippopotam.us/us/${st}/${encodeURIComponent(nm)}`); if (!r.ok) return null;
  const L = ((await r.json()).places || []).filter(p => isFinite(p.latitude) && isFinite(p.longitude)), is = n => L.filter(p => nwSame(p["place name"]) === n), all = is(nwSame(nm)), P = all.length ? all : is(nwSame(nm) + "city"); if (!P.length) return null;   // "New York" = New York City
  const spot = p => p.latitude + "," + p.longitude, one = P.filter(p => P.filter(x => spot(x) === spot(p)).length < 3), U = one.length ? one : P;      // PO-box ZIP codes all sit on one spot far from town (Honolulu's is out at sea)
  const mid = k => { const a = U.map(p => Number(p[k])).sort((x, y) => x - y); return a[a.length >> 1]; };                 // the middle of the town's ZIP codes
  return { lat: mid("latitude"), lon: mid("longitude"), us: true, label: `${P[0]["place name"]}, ${NW_ST[st]}` };
}

// ---- clocks and the sun
const NW_FMT = {};
function nwLocal(ms, tz) {                                                  // the place's own clock: "2026-12-16T09:00"
  const f = NW_FMT[tz] || (NW_FMT[tz] = new Intl.DateTimeFormat("en-CA", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }));
  const p = {}; f.formatToParts(new Date(ms)).forEach(x => { p[x.type] = x.value; }); return `${p.year}-${p.month}-${p.day}T${p.hour === "24" ? "00" : p.hour}:${p.minute}`;
}
// NOAA's sunrise equations (public domain). up / down = null where the sun doesn't rise or set that day; then `light` says which.
function nwSun(day, lat, lon, tz) {
  const rad = Math.PI / 180, start = Date.parse(day + "T00:00:00Z"), out = { up: null, down: null, light: false };
  for (const dir of [1, -1]) { let t = start + 12 * NW_HOUR - lon / 360 * 24 * NW_HOUR;
    for (let i = 0; i < 4; i++) {
      const T = (t / 86400000 + 2440587.5 - 2451545) / 36525, L = (280.46646 + T * (36000.76983 + T * .0003032)) % 360, M = 357.52911 + T * (35999.05029 - .0001537 * T), e = .016708634 - T * .000042037,
        C = Math.sin(M * rad) * (1.914602 - T * .004817) + Math.sin(2 * M * rad) * (.019993 - .000101 * T) + Math.sin(3 * M * rad) * .000289, om = (125.04 - 1934.136 * T) * rad, lam = (L + C - .00569 - .00478 * Math.sin(om)) * rad,
        ob = (23 + (26 + 21.448 / 60) / 60 - .0130042 * T + .00256 * Math.cos(om)) * rad, dec = Math.asin(Math.sin(ob) * Math.sin(lam)), y = Math.tan(ob / 2) ** 2,
        eq = 4 / rad * (y * Math.sin(2 * L * rad) - 2 * e * Math.sin(M * rad) + 4 * e * y * Math.sin(M * rad) * Math.cos(2 * L * rad) - .5 * y * y * Math.sin(4 * L * rad) - 1.25 * e * e * Math.sin(2 * M * rad)),
        ch = Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(dec)) - Math.tan(lat * rad) * Math.tan(dec);
      if (Math.abs(ch) > 1) return { up: null, down: null, light: ch < -1 };
      t = start + (720 - 4 * (lon + dir * Math.acos(ch) / rad) - eq) * 60000;
    }
    out[dir === 1 ? "up" : "down"] = nwLocal(t, tz); }
  return out;
}

// ---- the Weather Service's answer -> plain hours
const nwF = c => c == null ? null : Math.round((c * 9 / 5 + 32) * 10) / 10, nwMph = k => k == null ? null : Math.round(k / 1.609344 * 10) / 10;
const nwSpan = v => { const [a, d] = String(v.validTime).split("/"), q = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?)?/.exec(d || "") || []; return [Date.parse(a), (Number(q[1] || 0) * 24 + Number(q[2] || 0)) || 1]; };
function nwLayer(L) {                                                       // "2026-12-16T09:00:00+00:00/PT3H" -> each hour in it
  const m = new Map(); ((L && L.values) || []).forEach(v => { const [t, n] = nwSpan(v); if (isFinite(t)) for (let i = 0; i < Math.min(n, 240); i++) m.set(t + i * NW_HOUR, v.value); }); return m;
}
const NW_WEAK = /^(slight_chance|isolated)$/;
const NW_CODE = { light: { snow: 71, rain: 61, rain_showers: 80, freezing_rain: 66, freezing_drizzle: 56, snow_showers: 85 }, heavy: { snow: 75, rain: 65, rain_showers: 82, freezing_rain: 67, freezing_drizzle: 57, snow_showers: 86, drizzle: 55, blowing_snow: 75 },
  moderate: { thunderstorms: 95, hail: 96, snow: 73, blowing_snow: 73, snow_showers: 85, rain: 63, rain_showers: 81, drizzle: 53, freezing_rain: 67, freezing_drizzle: 57, sleet: 79, ice_pellets: 79, fog: 45, freezing_fog: 48, ice_fog: 48 } };
// The picture for one hour, in the codes the Hubs already draw (wmo in app.js). Rain or snow only counts when it is the likely thing; otherwise the sky does.
function nwCode(list, sky, pop) {
  const c = Math.max(-1, ...(list || []).filter(x => x && x.weather && (/fog/.test(x.weather) ? x.coverage !== "patchy" : !NW_WEAK.test(x.coverage || "") && (pop >= 50 || !/^(chance|scattered)$/.test(x.coverage || ""))))
    .map(x => (NW_CODE[/light/.test(x.intensity || "") ? "light" : x.intensity === "heavy" ? "heavy" : "moderate"] || {})[x.weather] ?? NW_CODE.moderate[x.weather] ?? -1));
  return c >= 0 ? c : sky == null ? 2 : sky <= 12 ? 0 : sky <= 37 ? 1 : sky <= 69 ? 2 : 3;
}
function nwRead(g, tz) {                                                    // one grid answer -> { h: hours, d: { day: [high, low] } }
  const T = nwLayer(g.temperature), A = nwLayer(g.apparentTemperature), P = nwLayer(g.probabilityOfPrecipitation), W = nwLayer(g.weather), K = nwLayer(g.skyCover), V = nwLayer(g.windSpeed), G = nwLayer(g.windGust), d = {};
  const h = [...T.keys()].sort((a, b) => a - b).slice(0, 240).filter(t => T.get(t) != null).map(t => { const pop = P.get(t) ?? null, w = W.get(t);
    return [t / NW_HOUR, nwF(T.get(t)), nwF(A.get(t) ?? T.get(t)), pop == null ? null : Math.round(pop), nwCode(w, K.get(t), pop || 0), nwMph(V.get(t)), nwMph(G.get(t)), (w || []).some(x => x && x.weather === "thunderstorms" && !NW_WEAK.test(x.coverage || "")) ? 1 : 0]; });
  // The forecaster's own high and low. Both end in the day they belong to: the high around 8 PM, the low around 9 AM.
  const hl = (L, i) => ((L && L.values) || []).forEach(v => { const [t, n] = nwSpan(v), end = nwLocal(t + (n - 1) * NW_HOUR, tz); if (v.value == null || (i === 1 && Number(end.slice(11, 13)) > 14)) return; (d[end.slice(0, 10)] = d[end.slice(0, 10)] || [null, null])[i] = nwF(v.value); });
  hl(g.maxTemperature, 0); hl(g.minTemperature, 1); return { h, d };
}

// ---- asking, and the copy on this phone
const nwKey = p => `${Number(p.lat).toFixed(4).replace(/\.?0+$/, "")},${Number(p.lon).toFixed(4).replace(/\.?0+$/, "")}`;   // four decimals at most, as they ask
const nwSaved = () => { try { const o = JSON.parse(localStorage.getItem(NW_KEY) || "{}"); return o && o.p && typeof o.p === "object" ? o.p : {}; } catch (e) { return {}; } };
function nwKeep(k, rec) {
  const all = { ...nwSaved(), [k]: rec }; Object.keys(all).sort((a, b) => ((all[b] || {}).at || 0) - ((all[a] || {}).at || 0)).slice(4).forEach(x => delete all[x]);
  try { localStorage.setItem(NW_KEY, JSON.stringify({ p: all })); } catch (e) { /* private mode or full: this visit still has it */ }
}
async function nwGet(url) {
  for (let n = 0; ; n++) {
    let r = null; try { r = await Promise.race([fetch(url), new Promise((_, no) => setTimeout(() => no(new Error("slow")), 20000))]); } catch (e) { if (n) throw e; }
    if (r && r.ok) return r.json();
    if (r && r.status === 404) { const e = new Error("not covered"); e.gone = true; throw e; }
    if (n) throw new Error("weather service " + (r ? r.status : "")); await new Promise(ok => setTimeout(ok, 1500));       // it has short hiccups: one more try
  }
}
const NW_ASK = {};                                                         // one question at a time per place
const nwHours = place => { const k = nwKey(place); return NW_ASK[k] || (NW_ASK[k] = nwHoursNow(place, k).finally(() => { delete NW_ASK[k]; })); };
const nwOld = k => { const x = nwSaved()[k]; return x && x.g && x.tz && Array.isArray(x.h) && x.d ? x : null; }, nwFresh = x => !!x && Date.now() >= x.at && Date.now() - x.at < NW_KEEP;
async function nwHoursNow(place, k) {
  const old = nwOld(k), now = Date.now();
  const learn = async () => { const p = (await nwGet(`${NWS}/points/${k}`)).properties || {}; if (!/^https:\/\/api\.weather\.gov\//.test(p.forecastGridData || "") || !p.timeZone) { const e = new Error("not covered"); e.gone = true; throw e; } return { g: p.forecastGridData, tz: p.timeZone, ga: now }; };
  try {
    let at = old && now - old.ga < 7 * 24 * NW_HOUR && now >= old.ga ? { g: old.g, tz: old.tz, ga: old.ga } : await learn(), j;
    try { j = await nwGet(at.g); } catch (e) { if (!e.gone || at.ga === now) throw e; at = await learn(); j = await nwGet(at.g); }                // they move a place to another square now and then
    const rec = { ...at, at: now, ...nwRead(j.properties || {}, at.tz) }, t = nwLocal(now, at.tz).slice(0, 10), had = old && old.tz === at.tz && old.d[t];
    if (had) { const n = rec.d[t] = rec.d[t] || [null, null]; n[0] = n[0] ?? had[0]; n[1] = n[1] ?? had[1]; }                                   // late in the day they drop today's high and low: keep this morning's
    if (!rec.h.length) throw new Error("empty forecast"); if (now > WX_ERASED) nwKeep(k, rec); return rec;
  } catch (e) { if (!e.gone && nwFresh(old)) return { ...old, stale: old.at }; throw e; }
}

// ---- hours -> what the cards read
const nwMax = a => { const v = a.filter(x => x != null); return v.length ? Math.max(...v) : null; }, nwMin = a => { const v = a.filter(x => x != null); return v.length ? Math.min(...v) : null; };
function nwDays(rec, now) {
  const by = {}, t0 = Math.floor(now / NW_HOUR), today = nwLocal(now, rec.tz).slice(0, 10);
  rec.h.forEach(x => { const l = nwLocal(x[0] * NW_HOUR, rec.tz); (by[l.slice(0, 10)] = by[l.slice(0, 10)] || []).push([...x, Number(l.slice(11, 13))]); });
  return Object.keys(by).sort().filter(d => d >= today).map(d => { const all = by[d], L = d === today && all.some(x => x[0] >= t0) ? all.filter(x => x[0] >= t0) : all, hl = rec.d[d] || [null, null];   // today's rain, wind and picture: from now on
    const wet = L.filter(x => x[4] >= 51).map(x => x[4]), dry = L.filter(x => x[8] >= 7 && x[8] < 20).map(x => x[4]).sort((a, b) => a - b);
    return { d, n: all.length, hi: nwMax([hl[0], ...all.map(x => x[1])]), lo: nwMin([hl[1], ...all.map(x => x[1])]), rain: nwMax(L.map(x => x[3])), code: wet.length ? Math.max(...wet) : dry.length ? dry[dry.length >> 1] : L[0][4], wind: nwMax(L.map(x => x[5])), gust: nwMax(L.map(x => x[6])), storm: L.some(x => x[7]) };
  }).filter((x, i) => x.d === today || x.n >= 18);                           // the last day often has only its first hours
}
function nwBuild(rec, place, now) {
  const t0 = Math.floor(now / NW_HOUR), H = rec.h.filter(x => x[0] >= t0), n = H[0]; if (!n || n[0] - t0 > 3) throw new Error("forecast too old");
  const at = x => nwLocal(x[0] * NW_HOUR, rec.tz), suns = {}, lit = l => { const d = l.slice(0, 10), s = suns[d] = suns[d] || nwSun(d, place.lat, place.lon, rec.tz); return s.up && s.down ? (l >= s.up && l < s.down ? 1 : 0) : s.light ? 1 : 0; };
  const nowL = nwLocal(now, rec.tz), today = nowL.slice(0, 10), days = nwDays(rec, now).slice(0, 6), d0 = days[0], byHour = {}, s = nwSun(today, place.lat, place.lon, rec.tz);
  if (!d0 || d0.d !== today) throw new Error("forecast too old");
  rec.h.forEach(x => { byHour[at(x).slice(0, 13)] = { rain: x[3], temp: x[1], code: x[4] }; });
  d0.hi = Math.max(d0.hi, n[1]); d0.lo = Math.min(d0.lo, n[1]);             // never a high below (or a low above) right now
  const wet = H.find(x => at(x).slice(0, 10) === today && (x[3] ?? -1) >= 50);
  return { src: "nws", stale: rec.stale || 0, label: place.label, cur: { time: nowL, temperature_2m: n[1], apparent_temperature: n[2] ?? n[1], weather_code: n[4], wind_speed_10m: n[5] ?? 0, is_day: lit(nowL) },
    hourly: H.slice(0, 12).map(x => ({ t: at(x), temp: x[1], code: x[4], rain: x[3], isDay: lit(at(x)) })), days, byHour,
    day: { hi: d0.hi, lo: d0.lo, rain: d0.rain, code: d0.code, sunrise: s.up, sunset: s.down, rainFrom: wet ? at(wet) : null } };
}
let NW_LATE = 0;
async function nwForecast(place) {
  const old = nwOld(nwKey(place)), ask = nwHours(place), rec = nwFresh(old) ? await Promise.race([ask, new Promise(ok => setTimeout(ok, 2500))]) : await ask;
  if (rec) return nwBuild(rec, place, Date.now());
  // Their first answer for a place can take ten seconds. Show the one from earlier right away, and the new one when it lands.
  ask.then(() => { if (Math.abs(Date.now() - NW_LATE) > 600000) { NW_LATE = Date.now(); loadWeather(); } }, () => {});
  return nwBuild({ ...old, stale: Date.now() - old.at > 2 * NW_HOUR ? old.at : 0 }, place, Date.now());
}
async function nwDay(place, day) {                                          // one day of a trip; null = too far ahead for them
  const x = nwDays(await nwHours(place), Date.now()).find(d => d.d === day);
  return x ? { src: "nws", hi: x.hi, lo: x.lo, rain: x.rain, code: x.code, storm: x.storm, uv: null, wind: x.wind, gust: x.gust, lat: place.lat, lon: place.lon } : null;
}
