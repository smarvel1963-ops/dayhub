"""
SAVE AS: test_weather.py   LOCATION: C:/MarvelApps/dayhub/tests/test_weather.py

THE WEATHER COMES FROM THE NATIONAL WEATHER SERVICE IN THE US, v2.25 (Open-Meteo's free service is for non-commercial use only).
What it proves, on a fake network and a frozen clock:
- A ZIP, "Conway, AR" and "Miami" get their forecast from api.weather.gov and never ask Open-Meteo for one. "Conway, AR" doesn't even ask it
  where Conway is. A town's name must match: "Little Rock" is not North Little Rock.
- A place outside the US, and a US spot they don't cover, still get a forecast (Open-Meteo), and the card says who it came from, with a link.
- Their bad hours: one more try, then the forecast from earlier today with its time, never older than 12 hours; a place they moved to another
  square is looked up again; late in the day today's high stays. With nothing to show, the card says so.
- No rain number never becomes "no rain": the greeting, the brief, the notification, the Weather screen, the route card.
- A place where the sun doesn't rise: no broken row, no crash. "Chance" of thunderstorms still warns.
- Trips: a US port shows about a week ahead, says so before that, and is asked again the next day; a port abroad shows 16 days ahead.
- Erase takes the saved forecast off the phone. At most 4 places are kept.
- All 13 Hubs open with a ZIP and show no "undefined", "NaN" or "null".
- The 13 privacy pages name both services and say which versions use which; the Google parts are not touched here.

RUN:   python tests/test_weather.py     (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
       SHOTS=<folder>                   also keeps pictures there
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T, test_marvelbar as M
from playwright.sync_api import sync_playwright

OK = FAIL = 0; SHOTS = os.environ.get("SHOTS"); ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}", flush=True)
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}", flush=True)
BAD = re.compile(r"undefined|\bNaN\b|\bnull\b|\[object")

ZIPCITY = {"/us/ar/conway": [("Conway", 35.0842, -92.4236), ("Conway", 35.1053, -92.3549), ("North Conway", 36.5, -93.5), ("Conway", 35.0792, -92.4606)],
           "/us/ar/little rock": [("Little Rock Air Force Base", 34.9074, -92.1397), ("North Little Rock", 34.7815, -92.2379), ("Little Rock", 34.7484, -92.2819), ("Little Rock", 34.7203, -92.3446)],
           "/us/mo/saint louis": [("Saint Louis", 38.6346, -90.1913)]}
def net(a):
    """What the phone asked, by service, and the answers a test can change: a.us = how api.weather.gov answers ('ok', 503, 'moved', 'nogrid')."""
    a.ask = []; a.us = "ok"; a.grid = None
    from urllib.parse import urlparse, unquote, parse_qs
    H = {"Access-Control-Allow-Origin": "*"}
    def zips(r):
        p = unquote(urlparse(r.request.url).path); a.ask.append("zip" + p); L = ZIPCITY.get(p)
        if re.match(r"/us/\d{5}$", p): return r.fulfill(headers=H, json={"places": [{"place name": "Boise", "state abbreviation": "ID", "latitude": "35.0900", "longitude": "-92.4400"}]})
        return r.fulfill(headers=H, json={"places": [{"place name": n, "latitude": str(x), "longitude": str(y), "post code": "0"} for n, x, y in L]}) if L else r.fulfill(headers=H, json={})
    def geo(r):
        q = parse_qs(urlparse(r.request.url).query); n = q["name"][0]; a.ask.append("om-search " + n); us = n in ("Miami", "Galveston", "Buoy")
        return r.fulfill(headers=H, json={"results": [{"name": n, "latitude": 24.1 if n == "Buoy" else 25.7743 if us else 25.06, "longitude": -80.1937 if us else -77.34, "admin1": "Florida" if us else "New Providence", "country_code": "US" if us else "BS"}]})
    def om(r): a.ask.append("om-forecast"); return r.fulfill(headers=H, json=T.forecast_fixture(parse_qs(urlparse(r.request.url).query)))
    def nws(r):
        p = urlparse(r.request.url).path; a.ask.append("nws" + p)
        if a.us == 503: return r.fulfill(headers=H, status=503, body="{}")
        if p.startswith("/points/"): return r.fulfill(headers=H, json={"properties": {"forecastGridData": None if a.us == "nogrid" else f"https://api.weather.gov/gridpoints/TST/{2 if a.us == 'moved' else 1},1", "timeZone": "America/Chicago"}})
        if a.us == "moved" and p.endswith("/1,1"): return r.fulfill(headers=H, status=404, body="{}")
        j = T.nws_fixture("/gridpoints/", a.at)
        if a.grid: a.grid(j["properties"])
        return r.fulfill(headers=H, json=j)
    a.ctx.route("**/api.zippopotam.us/**", zips); a.ctx.route("**/geocoding-api.open-meteo.com/**", geo); a.ctx.route("**/api.open-meteo.com/**", om); a.ctx.route("**/api.weather.gov/**", nws)
def phone(b, base, city, path="/", at="2026-10-01T08:00:00", look="classic", **kw):
    a = T.App(b, base, path=path, at=at, look=look, **kw); a.at = at; net(a); a.js(f"S.name = 'Sam'; S.city = {json.dumps(city)}; save(); loadWeather().then(() => {{ window.__w = 1; }}); 0"); a.page.wait_for_function("window.__w === 1", timeout=15000); a.page.wait_for_timeout(80); return a
def again(a, city=None):
    a.js(f"window.__w = 0; {f'S.city = {json.dumps(city)};' if city else ''} loadWeather().then(() => {{ window.__w = 1; }}); 0"); a.page.wait_for_function("window.__w === 1", timeout=15000); a.page.wait_for_timeout(60)
card = lambda a: a.js("(() => { const d = document.createElement('div'); d.innerHTML = CARDS.weather.body(); d.style.position = 'fixed'; document.body.append(d); const t = d.innerText; d.remove(); return t; })()")
src = lambda a: a.js("WXDATA.here && WXDATA.here.src")
def shot(a, name, sel=None):
    if SHOTS and sel and not a.page.locator(sel).count() and a.js("typeof shellOn === 'function' && shellOn()"): a.js("shellGo(shellTabFor('weather'))"); a.page.wait_for_timeout(300)
    if SHOTS: os.makedirs(SHOTS, exist_ok=True); (a.page.locator(sel).first if sel else a.page).screenshot(path=os.path.join(SHOTS, name + ".png"))


def sources(b, base):
    a = phone(b, base, "83702"); t = card(a); hl = a.js("[WXDATA.here.day.hi, WXDATA.here.day.lo, WXDATA.here.day.rain, WXDATA.here.day.rainFrom, WXDATA.here.days.length]")
    check("a ZIP: the forecast is the National Weather Service's, Open-Meteo is never asked", src(a) == "nws" and not [x for x in a.ask if x.startswith("om")] and a.ask[:3] == ["zip/us/83702", "nws/points/35.09,-92.44", "nws/gridpoints/TST/1,1"], a.ask)
    check("now, high, low, rain and six days read right", hl == [88, 66, 70, "2026-10-01T15:00", 6] and a.js("[WXDATA.here.cur.temperature_2m, WXDATA.here.cur.apparent_temperature, WXDATA.here.cur.wind_speed_10m, WXDATA.here.cur.is_day]") == [72, 74, 6, 1], hl)
    check("12 hours from now, the rain hours marked", a.js("WXDATA.here.hourly.map(x => x.t.slice(11, 13) + ':' + x.rain).join(' ')") == "08:10 09:10 10:10 11:10 12:10 13:10 14:10 15:70 16:70 17:70 18:70 19:10", a.js("WXDATA.here.hourly.map(x => x.t.slice(11, 13) + ':' + x.rain).join(' ')"))
    check("sunrise and sunset worked out on the phone", a.js("[WXDATA.here.day.sunrise, WXDATA.here.day.sunset]") == ["2026-10-01T07:04", "2026-10-01T18:53"], a.js("[WXDATA.here.day.sunrise, WXDATA.here.day.sunset]"))
    check("the card says where it comes from, with a link, and nothing is broken", "Weather data: US National Weather Service. Day Hub is not part of the government." in t and a.js("CARDS.weather.body()").count('href="https://www.weather.gov"') == 1 and not BAD.search(t), t[-300:])
    shot(a, "1_us_weather_card", '[data-card="weather"]'); a.ctx.close()
    a = phone(b, base, "Conway, AR"); p = a.js("JSON.parse(localStorage.getItem('hub.wx')).p")
    check('"Conway, AR": looked up like a ZIP, Open-Meteo is not asked at all', src(a) == "nws" and not [x for x in a.ask if x.startswith("om")] and a.js("WXDATA.here.label") == "Conway, Arkansas" and list(p) == ["35.0842,-92.4236"], (a.ask, list(p)))
    for typed, label, key in (("little rock, arkansas", "Little Rock, Arkansas", "34.7484,-92.2819"), ("St. Louis, MO 63101", "Saint Louis, Missouri", "38.6346,-90.1913")):
        a.ask.clear(); again(a, typed); check(f'"{typed}": the right town', a.js("WXDATA.here.label") == label and key in a.js("localStorage.getItem('hub.wx')") and not [x for x in a.ask if x.startswith("om")], (a.js("WXDATA.here.label"), a.ask))
    a.ask.clear(); again(a, "Miami"); check('"Miami", no state: found by Open-Meteo\'s search, forecast by the Weather Service', src(a) == "nws" and "om-search Miami" in a.ask and "om-forecast" not in a.ask, a.ask)
    a.ask.clear(); again(a, "Nassau, Bahamas"); t = card(a); check("outside the US: still a forecast, and the card names Open-Meteo", src(a) == "om" and "om-forecast" in a.ask and not [x for x in a.ask if x.startswith("nws")] and "Weather data: Open-Meteo." in t and "government" not in t and not BAD.search(t), (a.ask, t[-200:]))
    a.ask.clear(); a.us = "nogrid"; again(a, "Buoy"); check("a US spot they don't cover: Open-Meteo steps in", src(a) == "om" and [x[:4] for x in a.ask] == ["om-s", "nws/", "om-f"], a.ask)
    n = a.js("Object.keys(JSON.parse(localStorage.getItem('hub.wx')).p).length"); check("at most 4 places are kept on the phone", n == 4, n)
    a.js("S.city = '83702'; loadWeather(); eraseAll(); eraseAll(); 0"); a.page.wait_for_timeout(900); check("an answer on its way when they tap Erase isn't kept or shown", a.js("localStorage.getItem('hub.wx') === null && !(WXDATA && WXDATA.here)")); check("Erase takes the saved forecasts off the phone", a.js("localStorage.getItem('hub.wx')") is None, a.js("localStorage.getItem('hub.wx')")); a.ctx.close()


def hiccups(b, base):
    a = phone(b, base, "83702"); a.us = 503; a.ask.clear(); a.page.clock.run_for("02:00:00"); again(a); t = card(a)
    check("a bad hour there: one more try, then the forecast from earlier, with its time", src(a) == "nws" and a.js("!!WXDATA.here.stale") and a.ask.count("nws/gridpoints/TST/1,1") >= 2 and "8:00 AM" in a.js("CARDS.weather.meta()") and "updated" in a.js("CARDS.weather.meta()") and not BAD.search(t), (a.ask, a.js("CARDS.weather.meta()")))
    check("...and it starts at the hour it is now", a.js("WXDATA.here.hourly[0].t") == "2026-10-01T10:00", a.js("WXDATA.here.hourly[0].t"))
    a.page.clock.run_for("11:00:00"); again(a); check("older than 12 hours: the card says it's unavailable instead", a.js("!WXDATA.here") and "unavailable" in card(a), card(a)); a.us = "ok"; again(a)
    check("they're back: the card is too", src(a) == "nws" and not a.js("WXDATA.here.stale") and "updated" not in a.js("CARDS.weather.meta()"))
    a.us = "moved"; a.ask.clear(); again(a); check("they moved this place to another square: looked up again by itself", src(a) == "nws" and a.ask[-3:] == ["nws/gridpoints/TST/1,1", "nws/points/35.09,-92.44", "nws/gridpoints/TST/2,1"], a.ask); a.ctx.close()
    a = phone(b, base, "83702", at="2026-10-01T18:00:00")
    def evening(g): g["maxTemperature"]["values"].pop(0); g["minTemperature"]["values"].pop(0); g["temperature"]["values"] = g["temperature"]["values"][17:]
    a.grid = evening; a.page.clock.run_for("02:00:00"); again(a); d = a.js("[WXDATA.here.day.hi, WXDATA.here.day.lo, WXDATA.here.day.rain, WXDATA.here.cur.temperature_2m]")
    check("8 PM, and they dropped today's high and low: this morning's stay", d == [88, 66, 10, 75], d); a.ctx.close()
    a = T.App(b, base); a.at = "2026-10-01T08:00:00"; net(a); a.us = 503; a.js("S.name = 'Sam'; S.city = '83702'; save(); loadWeather().then(() => { window.__w = 1; }); 0"); a.page.wait_for_function("window.__w === 1", timeout=15000)
    check("a brand-new phone in their bad hour: said plainly, nothing broken", "Weather unavailable right now" in card(a) and not BAD.search(a.page.inner_text("#hero")), card(a)); a.ctx.close()


def words(b, base):
    a = phone(b, base, "83702"); R = r"no rain|none expected"
    say = lambda: " | ".join([T.hero(a), a.js("briefLines().join(' ')"), a.js("morningBrief() ? JSON.stringify(morningBrief()) : ''"), a.js("(showBrief(), document.getElementById('brief').innerText)"), a.js("(closeBrief(), dtWeatherHtml().replace(/<[^>]+>/g, ' '))"), a.js("CARDS.route.body().replace(/<[^>]+>/g, ' ')")])
    a.js("S.route = { from: '83702', to: '83702' }; WXDATA.from = WXDATA.to = WXDATA.here; WXDATA.here.day.rainFrom = null; WXDATA.here.day.rain = WXDATA.here.days[0].rain = 5; render()"); t = say()
    check("a dry day says no rain", len(re.findall(R, t, re.I)) >= 4, t[:600])
    a.js("WXDATA.here.day.rain = null; WXDATA.here.days.forEach(d => d.rain = null); WXDATA.here.hourly.forEach(h => h.rain = null); Object.values(WXDATA.here.byHour).forEach(h => h.rain = null); render()"); t = say()
    check("no rain number: nothing says no rain, nothing is broken", not re.search(R, t, re.I) and not BAD.search(t) and "rain 0%" not in t and "The rain forecast isn" in t, re.findall(r".{30}(?:no rain|none expected|null|NaN|undefined).{20}", t, re.I))
    a.js("WXDATA.here.day.sunrise = WXDATA.here.day.sunset = null; render()"); t = card(a); n = a.js("dayItems(today()).filter(x => x.kind === 'sun').length"); check("no sunrise that day (far north): the card says None, the schedule has no broken row", "Sunrise\nNone" in t and "Sunset\nNone" in t and n == 0, (n, t[:400]))
    a.js("WXDATA.here.days[0].code = 3; WXDATA.here.days[0].storm = true; render()"); check("a chance of thunderstorms still warns", "Thunderstorms possible" in a.js("wxAlerts(today()).map(x => x.text).join()"))
    a.js("WXDATA.here.days[0].storm = false; WXDATA.here.days[0].code = 79"); check("sleet has its own picture, words and warning", a.js("wmo(79)[1]") == "sleet" and "Sleet" in a.js("wxAlerts(today()).map(x => x.text).join()") and a.js("skyKind(79)") == "snow")
    P = a.js("""[nwSpan({ validTime: '2026-12-16T05:00:00+00:00/P6DT13H' })[1], nwSpan({ validTime: '2026-12-16T05:00:00+00:00/PT6H' })[1], nwCode([{ coverage: 'chance', weather: 'rain' }], 90, 40), nwCode([{ coverage: 'chance', weather: 'rain' }], 90, 60),
      nwCode([{ coverage: 'slight_chance', weather: 'thunderstorms' }, { coverage: 'likely', weather: 'rain_showers', intensity: 'light' }], 90, 70), nwCode([{ coverage: 'likely', weather: 'snow', intensity: 'heavy' }], 100, 90), nwCode([{ coverage: 'definite', weather: 'freezing_rain', intensity: 'light' }], 100, 90), nwCode([{ coverage: null, weather: null }], 10, 0),
      nwSun('2026-12-16', 71.2906, -156.7886, 'America/Anchorage').light, nwSun('2026-06-21', 71.2906, -156.7886, 'America/Anchorage').light, nwSun('2026-12-16', 25.7743, -80.1937, 'America/New_York').up, nwState('Arkansas'), nwState('AR 72032'), nwState('Bahamas'), nwState('')]""")
    check("how their answer is read: spans, likely and unlikely weather, the sun", P == [157, 6, 3, 63, 80, 75, 66, 0, False, True, "2026-12-16T07:00", "ar", "ar", "", ""], P); a.ctx.close()


def trips(b, base):
    TR = "S.trips = [{ ...(typeof blankTrip === 'function' ? blankTrip() : {}), id: 't1', type: 'cruise', name: 'Fall cruise', ship: '', port: 'Galveston', start: '%s', end: '%s', ports: [{ id: 'p1', name: 'Nassau', day: '%s' }], lists: {} }]; S.tripSel = 't1'; save(); render(); 0"
    a = phone(b, base, "83702", path=T.CRUISE); a.js(TR % ("2026-10-04", "2026-10-09", "2026-10-06")); a.page.wait_for_timeout(700); t = card(a); w = a.js("[PORTWX['Galveston|2026-10-04'], PORTWX['Nassau|2026-10-06']].map(x => x && [x.src, x.hi, x.lo, x.rain, x.uv])")
    check("a US port in 3 days: the Weather Service; the port abroad: Open-Meteo, with its UV", w == [["nws", 82, 38, 0, None], ["om", 88, 77, 30, 9.2]], w)
    check("the card shows both days and names both services", "Galveston" in t and "82°/38°" in t and "UV 9" in t and "Weather data: US National Weather Service and Open-Meteo. Cruise Hub is not part of the government." in t and not BAD.search(t), t[:700]); shot(a, "2_cruise_weather_card", '[data-card="weather"]')
    a.js("Object.keys(PORTWX).forEach(k => delete PORTWX[k]); 0"); a.js(TR % ("2026-10-11", "2026-10-16", "2026-10-13")); a.page.wait_for_timeout(700); t = card(a)
    check("10 days off: the US port says when its forecast comes, the one abroad shows", "the forecast shows up about a week before" in t and "88°/77°" in t and not BAD.search(t), t[:700]); shot(a, "3_cruise_10_days_off", '[data-card="weather"]')
    n = len(a.ask); a.js("render()"); a.page.wait_for_timeout(200); check("...and isn't asked again and again the same day", len(a.ask) == n, a.ask[n:])
    a.at = "2026-10-05T08:00:00"; a.page.clock.fast_forward(4 * 86400000); a.js("render()"); a.page.wait_for_timeout(900); t = card(a); check("the next time the day changes it asks again: now it shows", "about a week before" not in t and a.js("(PORTWX['Galveston|2026-10-11'] || {}).hi") == 83, t[:500]); a.ctx.close()
    a = phone(b, base, "83702", path=T.CRUISE); a.js(TR % ("2026-11-20", "2026-11-25", "2026-11-22")); a.page.wait_for_timeout(300); check("weeks off: says about a week, or 16 days outside the US", "the forecast shows up about a week before you sail, or up to 16 days before outside the US." in card(a), card(a)[:400]); a.ctx.close()


def hubs(b, base):
    for hid in M.HUBS:
        a = phone(b, base, "83702", path=M.HUBS[hid]["path"], look=None); a.js("render()"); t = a.page.inner_text("body"); c = card(a)
        check(f"{hid}: opens with US weather, nothing broken, Open-Meteo not asked for it", src(a) == "nws" and not [x for x in a.ask if x.startswith("om")] and not BAD.search(t) and not BAD.search(c), (src(a), a.ask, BAD.findall(t + c)))
        if hid in ("dayhub", "homehub", "triphub"): a.page.wait_for_timeout(300); shot(a, "4_" + hid)
        a.ctx.close()


def pages():
    one = re.compile(r"^[^A-Za-z]*((?:Day|Cruise|Trip|Home|Auto|Money|Health|Family|Pet|Cooking|Job|Collection) Hub|Hub Universe|All Hubs)$")
    odd = [x for x in json.load(open(os.path.join(ROOT, "dayhub", "version.json"), encoding="utf-8"))["notes"]["2.25"] if not one.match(x.split(":")[0])]
    check("What's New: every weather line names one Hub, or all of them (a line for two Hubs would show in all 13)", not odd, odd)
    row = "weather for US places comes from the US National Weather Service (weather.gov) instead. Versions before 2.25 use Open-Meteo for all weather."
    for hid in M.HUBS:
        rd = lambda f: open(os.path.join(ROOT, hid, f), encoding="utf-8").read() if os.path.exists(os.path.join(ROOT, hid, f)) else ""
        p, t, i = rd("privacy.html"), rd("terms.html"), rd("index.html")
        check(f"{hid}: the privacy row, the terms and the small print name both services", p.count(row) == 1 and p.count("Open-Meteo (place search, and weather for places the US National Weather Service doesn't cover).") == 1
              and all(("National Weather Service" in x) == ("Open-Meteo" in x) for x in (t, i)), (p.count(row), "National Weather Service" in t, "National Weather Service" in i))


def main():
    pick = sys.argv[1:]; run = lambda n: not pick or n in pick
    if run("pages"): pages()
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for n, f in (("sources", sources), ("hiccups", hiccups), ("words", words), ("trips", trips), ("hubs", hubs)):
            if run(n): f(b, base)
        b.close()
    srv.shutdown(); errs = [e for e in T.ERRORS if not re.search(r"status of (404|503)|Failed to fetch|favicon", e)]; check("no page or console errors", not errs, errs[:4])
    print(f"\n{OK} passed, {FAIL} failed"); sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
