"""
SAVE AS: test_nearme.py   LOCATION: C:/MarvelApps/dayhub/tests/test_nearme.py

TRIP HUB "NEAR ME" (nearme.js / nearme.css, Day Hub 2.42; Scott 12/27: "so trip hub should have a page with info based on where the location
is or can enter location manually and then it have page buttons for homes resturants water falls attracktions rest areas motels reccomneded
by travelrs and such"). Drives the real Trip Hub with the main suite's helpers, a fake OpenStreetMap place server (Overpass), a fake town
look-up (Nominatim), the phone's location set by the test, and a small working stand-in for the map code. Checks: the ways in (More, Things
to Do, the Marvel bar); where the phone is is asked only on the tap, and sent rounded; a typed town, the trip's town, the last town; the
buttons in Scott's order; each list (Don't Miss It picks first, well known, closest, how far and which way, numbered pins, the same place
never twice, more than 60, close-first for busy kinds); a place (Directions, Reviews, Call, its site, never hours); Add to my trip and
off again; Homes (Airbnb, Vrbo, Booking.com); travelers' top rated (Google Maps, Tripadvisor); kept on the phone for a day; no signal, a
server down, nothing found; the phone's back button; crafted text runs nowhere; Night look, Classic look, narrow phones; never in Day Hub
or Cruise Hub; no page errors.

RUN:   python tests/test_nearme.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import json, math, os, re, sys, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}")
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}")

TH = os.path.join(os.path.dirname(T.__file__), "..", "..", "triphub")
PL = json.load(open(os.path.join(TH, "places", "places.json"), encoding="utf-8"))["places"]
HOME = [36.64371, -93.21853]                         # "Branson, Missouri" in the fake town look-up
MILE = 1 / 69.0                                      # about a mile of latitude

def at(c, north, east):                              # a spot so many miles north / east of c
    return [c[0] + north * MILE, c[1] + east * MILE / math.cos(math.radians(c[0]))]
def miles(a, b):
    r = math.pi / 180; x = math.sin((b[0] - a[0]) * r / 2) ** 2 + math.cos(a[0] * r) * math.cos(b[0] * r) * math.sin((b[1] - a[1]) * r / 2) ** 2
    return 7917.6 * math.asin(math.sqrt(x))
def node(i, ll, **tags): return {"type": "node", "id": i, "lat": ll[0], "lon": ll[1], "tags": tags}
def way(i, ll, **tags): return {"type": "way", "id": i, "center": {"lat": ll[0], "lon": ll[1]}, "tags": tags}

def fixture(kind, c):
    """The places the fake Overpass knows, laid out around the asked spot c."""
    if kind == "water":
        L = [node(1001, at(c, 1.5, 1.5), natural="waterfall", name="Hidden Falls", opening_hours="Mo-Su 09:00-17:00"),
             node(1004, at(c, 1.5, 1.5), natural="waterfall", name="Hidden Falls"),                       # the same one twice
             node(1002, at(c, -8, 0), natural="waterfall", name="Big Falls", wikipedia="en:Big Falls"),
             way(1003, at(c, 0, -0.5), waterway="waterfall", name="Twin Falls", website="javascript:alert(1)"),
             node(1005, at(c, 3, 0), natural="waterfall", name='<img src=x onerror="window.__x=1">Sneaky Falls')]
        for p in PL:                                                                                       # OSM has our own picks too
            if p.get("k") == "water" and re.search(r"\bfalls?\b", p["n"], re.I) and miles(c, p["ll"]) < 20: L.append(node(5000 + len(L), p["ll"], natural="waterfall", name=p["n"]))
        return L
    if kind == "eat":
        L = [node(2000 + i, at(c, (i % 6) * .12 - .3, (i // 6) * .12 - .3), amenity="restaurant", name=f"Diner {i}") for i in range(30)]
        L[0]["tags"].update(name="Smokehouse BBQ", cuisine="barbecue;american", phone="+1 417-555-0101", website="example-bbq.com", opening_hours="Mo-Su 11:00-21:00",
                            **{"addr:housenumber": "100", "addr:street": "Main Street", "addr:city": "Branson", "addr:state": "MO"})
        return L
    if kind == "see": return [node(3000 + i, at(c, (i % 10) - 4.5, (i // 10) - 3), tourism="attraction", name=f"Sight {i:02d}") for i in range(70)]
    if kind == "home": return [way(4001, at(c, 2, -2), tourism="chalet", name="Lakeside Cabin")]
    if kind == "motel": return [node(4101, at(c, .5, .2), tourism="motel", name="Shady Oak Motel"), node(4102, at(c, 3, 1), tourism="hotel", name="Grand Hotel", stars="3")]
    if kind == "rest": return [node(4201, at(c, 0, 10), highway="rest_area")]
    return []

KINDS = [("waterfall", "water"), ("restaurant", "eat"), ("attraction", "see"), ("guest_house", "home"), ("motel", "motel"), ("rest_area", "rest"), ("fuel", "gas")]
FAKE_MAP = """window.L = (() => { const log = window.__pins = { m: [], views: [] };
  const chain = o => Object.assign(o, { addTo() { if (o.k === 'm') log.m.push(o); return o; }, on(e, f) { o.go = f; return o; }, bindPopup() { return o; } });
  return { map: () => ({ setView(p, z) { log.views.push(['view', p, z]); return this; }, fitBounds(b) { log.views.push(['fit', b.length]); return this; }, remove() {}, invalidateSize() {}, on() { return this; } }),
    layerGroup: () => ({ addTo() { log.m = []; return this; }, remove() {} }), tileLayer: () => chain({}), divIcon: o => o, marker: (p, o) => chain({ k: 'm', p, o }), polyline: (p, o) => chain({ k: 'l', p, o }) }; })();"""

def app(b, base, trip=None, look=None, width=390, height=844, path=None):
    a = T.App(b, base, path=path or T.TRIP, look=look, width=width, height=height)
    a.op = []; a.rev = []; a.state = {"fail": False}
    def overpass(r):
        q = urllib.parse.parse_qs(r.request.post_data or "").get("data", [""])[0]; m = re.search(r"\(around:(\d+),(-?[\d.]+),(-?[\d.]+)\)", q)
        a.op.append((urllib.parse.urlparse(r.request.url).netloc, q))
        if a.state["fail"] or not m: return r.fulfill(status=500, body="busy", headers={"Access-Control-Allow-Origin": "*"})
        rad, c = int(m.group(1)) / 1609.34, [float(m.group(2)), float(m.group(3))]
        kind = next((k for w, k in KINDS if w in q), "")
        E = [e for e in fixture(kind, a.state.get("base") or c) if miles(c, [e["lat"], e["lon"]] if e["type"] == "node" else [e["center"]["lat"], e["center"]["lon"]]) <= rad]
        r.fulfill(json={"version": 0.6, "elements": E}, headers={"Access-Control-Allow-Origin": "*"})
    def nomi(r):
        u = urllib.parse.urlparse(r.request.url); q = urllib.parse.parse_qs(u.query)
        if u.path.startswith("/reverse"):
            a.rev.append((q.get("lat", [""])[0], q.get("lon", [""])[0])); return r.fulfill(json={"address": {"city": "Branson", "county": "Taney County", "state": "Missouri"}}, headers={"Access-Control-Allow-Origin": "*"})
        s = (q.get("q") or [""])[0].lower()
        if "nowhere" in s: return r.fulfill(json=[], headers={"Access-Control-Allow-Origin": "*"})
        ll = HOME if ("branson" in s or "65616" in s) else [29.23, -82.05]
        r.fulfill(json=[{"lat": str(ll[0]), "lon": str(ll[1])}], headers={"Access-Control-Allow-Origin": "*"})
    a.ctx.route("**/api/interpreter", overpass)
    a.ctx.route("https://nominatim.openstreetmap.org/**", nomi)
    a.ctx.route("**/ajax/libs/leaflet/**", lambda r: r.fulfill(body="" if r.request.url.endswith(".css") else FAKE_MAP, content_type="text/css" if r.request.url.endswith(".css") else "application/javascript", headers={"Access-Control-Allow-Origin": "*"}))
    if a.page.query_selector("form[data-setup]"):
        a.page.fill('form[data-setup] [name=name]', "Sam"); a.page.fill('form[data-setup] [name=city]', "83702"); a.page.click('form[data-setup] button'); a.page.wait_for_function("WXDATA && WXDATA.here")
    if a.js("typeof briefOpen === 'function' && briefOpen()"): a.page.click('[data-brief="go"]')
    if trip: a.qa("trip", {"tname": trip[0], "port": trip[1], "travelers": "2", "start": "2026-10-12", "end": "2026-10-19"}); a.page.wait_for_timeout(150); a.js("closeQA()")
    a.js("window.__gps = 0; const g = navigator.geolocation; if (g) { const f = g.getCurrentPosition.bind(g); g.getCurrentPosition = (...x) => { window.__gps++; return f(...x); }; } 0")
    return a
txt = lambda a, s="#nmList": a.page.inner_text(s)
def tap(a, s, wait=250): a.page.click(s); a.page.wait_for_timeout(wait)
def gps(a, ll=HOME):
    a.state["base"] = ll; a.ctx.grant_permissions(["geolocation"]); a.ctx.set_geolocation({"latitude": ll[0], "longitude": ll[1]})
    tap(a, "[data-nmgps]"); a.page.wait_for_function("NM_SPOT && NM_SPOT.name", timeout=8000); a.page.wait_for_timeout(150)
def typed(a, q):
    a.page.fill("#nmForm [name=q]", q); a.page.click("#nmForm button[type=submit]"); a.page.wait_for_function("!NM_BUSY", timeout=8000); a.page.wait_for_timeout(200)
def cat(a, k):
    tap(a, f'[data-nmcat="{k}"]', 100); a.page.wait_for_function("NM_LIST || NM_ERR", timeout=10000); a.page.wait_for_timeout(250)
rows = lambda a: a.js("[...document.querySelectorAll('#nmList .dm-row[data-nmsel]')].map(b => b.querySelector('b').textContent)")


def t_ways_in(b, base):
    print("\n[the ways in]")
    a = app(b, base, trip=("Ozark Week", "Branson, MO"))
    a.js("shellGo('ai')"); a.page.wait_for_timeout(300)
    check("More -> On the trip has Near Me, right after Don't Miss It", a.js("(() => { const t = [...document.querySelectorAll('#cards [data-nmopen], #cards [data-dmopen]')].map(x => x.textContent); const i = t.findIndex(x => x.includes(\"Don't Miss It\")); return i >= 0 && /Near Me/.test(t[i + 1] || ''); })()"))
    a.page.evaluate("document.querySelector('#cards [data-nmopen]').click()"); a.page.wait_for_timeout(300)
    check("it opens, asking where", a.js("nmOpenNow()") and "Use where I am now" in txt(a) and "Where are you looking?" in txt(a, "#nmWhere"))
    check("where the phone is: never asked before the tap", a.js("window.__gps") == 0)
    tap(a, "#nmSheet .dm-back"); check("‹ closes it", not a.js("nmOpenNow()"))
    a.js("shellGo('explore')"); a.page.wait_for_timeout(300)
    a.js("ttTo('things')") if a.js("typeof ttTo") == "function" else None; a.page.wait_for_timeout(300)
    check("Things to Do has a way in", a.js("document.querySelectorAll('.nm-entry[data-nmopen]').length") >= 1)
    src = open(os.path.join(os.path.dirname(T.__file__), "..", "marvelbar.js"), encoding="utf-8").read()
    check("the Marvel bar knows it (near me, rest area, motel, waterfall...)", re.search(r'\["nearme", "📍", "Near Me", "near me[^"]*rest area[^"]*motel[^"]*waterfall', src) is not None)
    a.close()
    for path, hub in (("/", "Day Hub"), (T.CRUISE, "Cruise Hub")):
        a = T.App(b, base, path=path); check(f"{hub} never gets it", a.js("typeof nmOpen") == "undefined" and a.js("document.querySelectorAll('[data-nmopen]').length") == 0); a.close()


def t_where(b, base):
    print("\n[where: the phone, a typed town, the trip's town, last time]")
    a = app(b, base, trip=("Ozark Week", "Branson, MO")); a.js("nmOpen()"); a.page.wait_for_timeout(200)
    check("the trip's own town is one tap", "⭐ Branson, MO" in txt(a))
    gps(a)
    check("where you are now, named by the town look-up", "Branson, Missouri" in txt(a, "#nmWhere") and "where you are now" in txt(a, "#nmWhere"), txt(a, "#nmWhere"))
    check("the town look-up got a spot rounded to about half a mile", a.rev and all(re.fullmatch(r"-?\d+\.\d{2}", x) for x in a.rev[-1]), a.rev)
    check("where the phone is, is not kept", a.js("localStorage.getItem('triphub.nmspot')") is None)
    names = a.js("[...document.querySelectorAll('#nmList [data-nmcat]')].map(x => x.textContent.trim())")
    check("the buttons, in Scott's order: Homes, Restaurants, Waterfalls, Attractions, Rest areas, Motels, then the rest",
          [re.sub(r"^[^A-Za-z]+", "", n) for n in names][:6] == ["Homes and cabins", "Restaurants", "Waterfalls", "Attractions", "Rest areas", "Motels and hotels"] and len(names) == 10, names)
    check("how far: 5, 15, 30, 60 mi, 15 to start", a.js("[...document.querySelectorAll('[data-nmmi]')].map(x => x.textContent + (x.getAttribute('aria-pressed') === 'true' ? '*' : ''))") == ["5 mi", "15 mi*", "30 mi", "60 mi"])
    tap(a, "[data-nmchange]"); typed(a, "nowhere at all")
    check("a town that isn't anywhere: said plainly, nothing breaks", "Couldn't find" in txt(a) and not a.js("NM_SPOT"))
    typed(a, "Branson, MO")
    check("a typed town", a.js("NM_SPOT.how") == "typed" and "Branson, MO" in txt(a, "#nmWhere"))
    check("...and it's kept for next time", json.loads(a.js("localStorage.getItem('triphub.nmspot')") or "{}").get("name") == "Branson, MO")
    tap(a, "[data-nmchange]")
    check("last time's town is one tap (unless it's the trip's)", "last time" not in txt(a) or "Branson, MO" not in txt(a).split("last time")[0].split("\n")[-1])
    tap(a, '[data-nmspot="trip"]'); a.page.wait_for_function("!NM_BUSY", timeout=8000); a.page.wait_for_timeout(200)
    check("the trip's town", a.js("NM_SPOT && NM_SPOT.how") == "trip" and "your trip" in txt(a, "#nmWhere"))
    a.close()
    a = app(b, base); a.js("nmOpen()"); a.page.wait_for_timeout(200)
    a.ctx.clear_permissions(); a.page.evaluate("navigator.geolocation.getCurrentPosition = (ok, bad) => setTimeout(() => bad({ code: 1 }), 10); 0")
    tap(a, "[data-nmgps]", 400)
    check("location turned off: says so, and typing still works", "isn't allowed to see where you are" in txt(a) and a.page.query_selector("#nmForm"))
    check("no trip: no trip button", not a.page.query_selector('[data-nmspot="trip"]'))
    a.close()


def t_lists(b, base):
    print("\n[the lists]")
    a = app(b, base, trip=("Ozark Week", "Branson, MO")); a.js("nmOpen()"); a.page.wait_for_timeout(200); gps(a); a.op.clear()
    cat(a, "water"); R = rows(a)
    q = a.op[-1][1] if a.op else ""
    check("the place server gets a rounded spot and the miles (+1 so none are missed)", "(around:25749,36.64,-93.22)" in q and len(a.op) == 1, q[:160])
    check("well known first, then the closest", R[:3] == ["Big Falls", "Twin Falls", "Hidden Falls"] or R[:1] == ["Big Falls"], R)
    check("the same waterfall never twice", R.count("Hidden Falls") == 1, R)
    t = txt(a)
    check("how far and which way", re.search(r"2\.1 mi northeast", t) is not None and re.search(r"8\.0 mi south", t) is not None, t[:400])
    check("Well known is marked", "Well known" in t)
    check("crafted text is only text", a.js("window.__x") is None and "<img" in t)
    check("a numbered pin for each, and the spot", len(a.js("__pins.m")) == len(R) + 1 and a.js("__pins.m.filter(m => m.o.icon.className === 'nm-pin').map(m => m.o.icon.html)")[:2] == ["<b>1</b>", "<b>2</b>"])
    a.js("__pins.m.find(m => m.o.icon.html === '<b>2</b>').go()"); a.page.wait_for_timeout(250)
    check("a pin opens its place", a.js("NM_SEL") and "Twin Falls" in txt(a))
    tap(a, '[data-nmsel=""]')
    links = a.js("[...document.querySelectorAll('.nm-rate a')].map(x => x.href)")
    check("Top rated by travelers: Google Maps and Tripadvisor, for waterfalls near the town", len(links) == 2 and "query=waterfalls%20near%20Branson%2C%20Missouri" in links[0] and links[1].startswith("https://www.tripadvisor.com/Search?q=Branson%2C%20Missouri%20waterfalls"), links)
    tap(a, "#nmList .dm-all")
    check("‹ All kinds", a.page.query_selector('[data-nmcat="eat"]') is not None)
    a.op.clear(); cat(a, "eat")
    check("restaurants (busy): looked close first, once was enough", len(a.op) == 1 and "(around:3219," in a.op[0][1] and "Plenty within 1 mi" in txt(a), [x[1][-80:] for x in a.op])
    tap(a, '#nmList [data-nmsel="n2000"]'); c = txt(a)
    check("a place: name, how far, kind, cuisine, address", "Smokehouse BBQ" in c and "Restaurant · barbecue" in c and "100 Main Street, Branson, MO" in c)
    check("never hours or prices", "11:00" not in c and "21:00" not in c)
    hrefs = a.js("[...document.querySelectorAll('#nmList a')].map(x => x.getAttribute('href'))")
    check("Directions to the exact spot", any(h.startswith("https://www.google.com/maps/dir/?api=1&destination=") for h in hrefs))
    check("Reviews and photos on Google", any(h.startswith("https://www.google.com/maps/search/?api=1&query=Smokehouse%20BBQ") for h in hrefs))
    check("Call", "tel:+14175550101" in hrefs, hrefs)
    check("its own site (https added to a bare address)", "https://example-bbq.com" in hrefs)
    check("its OpenStreetMap page", "https://www.openstreetmap.org/node/2000" in hrefs)
    tap(a, "[data-nmadd]"); tap(a, '[data-nmlong="n2000|60"]')
    w = a.js("curTrip().wish")
    check("Add to my trip: on the trip's list, 1 hour, with where", len(w) == 1 and w[0]["title"] == "Smokehouse BBQ" and w[0]["mins"] == 60 and w[0]["nm"] == "n2000" and "Main Street" in w[0]["where"], w)
    check("...and it says so", "On your trip's list" in txt(a))
    tap(a, "[data-nmunadd]"); check("...and off again", a.js("curTrip().wish.length") == 0)
    tap(a, '[data-nmsel=""]'); tap(a, "#nmList .dm-all")
    a.op.clear(); cat(a, "see")
    more = a.js("NM_LIST.length") - 60
    check("more than 60: the first 60, and how many more", len(rows(a)) == 60 and more >= 10 and f"And {more} more farther out" in txt(a), more)
    check("...our own Don't Miss It picks around Branson lead the Attractions", a.js("NM_LIST[0].dm") is not None and "Don't Miss It pick" in txt(a), a.js("NM_LIST.slice(0, 3).map(p => p.n)"))
    tap(a, "#nmList .dm-all"); cat(a, "rest")
    check("a rest area with no name is a Rest area, 10 mi east", rows(a) == ["Rest area"] and "10 mi east" in txt(a), txt(a)[:300])
    tap(a, "#nmList .dm-all"); cat(a, "home")
    h = a.js("[...document.querySelectorAll('.nm-homes a')].map(x => x.href)")
    check("Homes: Airbnb, Vrbo and Booking.com for the town, and the cabins OSM has", len(h) == 3 and "airbnb.com/s/Branson%2C%20Missouri/homes" in h[0] and "vrbo.com" in h[1] and "booking.com" in h[2] and rows(a) == ["Lakeside Cabin"], h)
    tap(a, "#nmList .dm-all"); tap(a, '[data-nmmi="5"]'); cat(a, "gas")
    check("nothing found: said plainly, with a farther look", "No gas found within 5 mi" in txt(a) and a.page.query_selector('#nmList [data-nmmi="15"]'))
    a.close()


def t_dm_and_cache(b, base):
    print("\n[Don't Miss It picks, kept on the phone, no signal, a server down]")
    wp = next(p for p in PL if p.get("k") == "water" and re.search(r"\bfalls?\b", p["n"], re.I))
    a = app(b, base); a.js("nmOpen()"); a.page.wait_for_function("typeof DM_DATA !== 'undefined' && DM_DATA"); gps(a, at(wp["ll"], 2, 0))
    cat(a, "water"); R = rows(a)
    check("our own Don't Miss It pick first, with its photo, and never twice", R[0] == wp["n"] and R.count(wp["n"]) == 1 and "Don't Miss It pick" in txt(a) and a.page.query_selector("#nmList .dm-row .dm-th"), R[:4])
    tap(a, "#nmList .dm-row"); tap(a, "[data-nmdm]", 500)
    check("it opens in Don't Miss It, on top", a.js("dmOpenNow() && DM_SEL") == wp["id"] and a.js("[...document.body.children].indexOf(document.getElementById('dmSheet')) > [...document.body.children].indexOf(document.getElementById('nmSheet'))"))
    a.js("dmClose()"); a.page.wait_for_timeout(200); check("...and its ‹ comes back to Near Me", a.js("nmOpenNow()"))
    tap(a, '[data-nmsel=""]'); tap(a, "#nmList .dm-all"); n = len(a.op); cat(a, "water")
    check("kept on the phone: going back costs nothing", len(a.op) == n)
    tap(a, "#nmList .dm-all"); a.ctx.set_offline(True); cat(a, "motel")
    check("no signal: said plainly, Try again", "No signal just now" in txt(a) and a.page.query_selector("[data-nmretry]"))
    a.ctx.set_offline(False); a.state["fail"] = True; a.op.clear(); tap(a, "[data-nmretry]", 100); a.page.wait_for_function("NM_LIST || NM_ERR", timeout=10000); a.page.wait_for_timeout(200)
    check("a server down: the next one is tried, all three", sorted({x[0] for x in a.op}) == ["overpass-api.de", "overpass.kumi.systems", "overpass.private.coffee"] and "didn't answer" in txt(a), [x[0] for x in a.op])
    check("...and travelers' top rated still opens", len(a.js("[...document.querySelectorAll('.nm-rate a')]")) == 2)
    a.state["fail"] = False; tap(a, "[data-nmretry]", 100); a.page.wait_for_function("NM_LIST", timeout=10000); a.page.wait_for_timeout(200)
    check("...then Try again works", "Shady Oak Motel" in txt(a))
    a.close()


def t_back_and_looks(b, base):
    print("\n[the phone's back button, looks, phones]")
    a = app(b, base, trip=("Ozark Week", "Branson, MO")); a.js("shellGo('ai')"); a.page.wait_for_timeout(300)
    a.page.evaluate("document.querySelector('#cards [data-nmopen]').click()"); a.page.wait_for_timeout(300); gps(a); cat(a, "motel"); tap(a, "#nmList .dm-row[data-nmsel]")
    a.page.evaluate("history.back()"); a.page.wait_for_timeout(500); check("back: from a place to the list", a.js("nmOpenNow() && !NM_SEL && NM_CAT === 'motel'"), a.js("[nmOpenNow(), NM_SEL, NM_CAT]"))
    a.page.evaluate("history.back()"); a.page.wait_for_timeout(500); check("back: from the list to the buttons", a.js("nmOpenNow() && !NM_CAT"))
    a.page.evaluate("history.back()"); a.page.wait_for_timeout(500); check("back: out, still in Trip Hub", not a.js("nmOpenNow()") and a.js("typeof render") == "function")
    a.close()
    for look, w in ((None, 320), ("classic", 360), ("night", 390)):
        a = app(b, base, look=None if look == "night" else look, width=w)
        if look == "night": a.js("document.body.insertAdjacentHTML('beforeend', '<button id=\"nl\" data-ttgo=\"look:night\">n</button>'); document.getElementById('nl').click()"); a.page.wait_for_timeout(300)
        a.js("nmOpen()"); a.page.wait_for_timeout(200); gps(a); cat(a, "eat"); tap(a, '#nmList [data-nmsel="n2000"]')
        over = a.js("[...document.querySelectorAll('#nmSheet *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('#nmMap')).map(e => e.className || e.tagName).slice(0, 4)")
        ink = a.js("(() => { const c = getComputedStyle(document.querySelector('#nmSheet .dm-card h3')).color, bg = getComputedStyle(document.querySelector('#nmSheet .dm-body')).backgroundColor; return [c, bg]; })()")
        check(f"{look or 'new look'} at {w}px: nothing runs off the side, words readable", not over and ink[0] != ink[1] and (look != "night" or a.js("document.body.classList.contains('ttn')")), [over, ink])
        a.close()


def t_places(b, base):
    print("\n[Places I've Been: went, saw, ate, stayed - and his own stars]")
    a = app(b, base, trip=("Ozark Week", "Branson, MO")); a.js("shellGo('ai')"); a.page.wait_for_timeout(300)
    check("More -> On the trip has Places I've Been", a.js("[...document.querySelectorAll('#cards [data-pbopen]')].some(x => x.textContent.includes(\"Places I've Been\"))"))
    a.page.evaluate("document.querySelector('#cards [data-pbopen]').click()"); a.page.wait_for_timeout(300)
    check("it opens, empty, saying how to fill it", a.js("nmOpenNow() && NM_MODE === 'mine'") and "Places I've Been" in txt(a, "#nmSheet .dm-head") and "Add a place" in txt(a) and "I've been here" in txt(a))
    tap(a, "#nmSheet .dm-back"); check("‹ closes it", not a.js("nmOpenNow()"))
    a.js("nmOpen()"); a.page.wait_for_timeout(200); gps(a); cat(a, "eat"); tap(a, '#nmList [data-nmsel="n2000"]')
    tap(a, "[data-pbbeen]")
    check("✅ I've been here: what you did is guessed from the kind of place (Ate), today", a.js("NM_DRAFT && NM_DRAFT.k") == "ate" and a.page.input_value('#pbForm [name="d"]') == a.js("today()"))
    tap(a, '#pbForm [data-pbstar="4"]'); a.page.fill('#pbForm [name="note"]', 'Get the brisket <b>early</b>')
    check("4 stars light up without losing the note", a.js("document.querySelectorAll('#pbForm .pb-star.on').length") == 4 and "brisket" in a.page.input_value('#pbForm [name="note"]'))
    a.page.click("#pbForm button[type=submit]"); a.page.wait_for_timeout(250)
    v = a.js("S.visits")
    check("saved: name, Ate, 4 stars, the note, the spot, where it came from", len(v) == 1 and v[0]["n"] == "Smokehouse BBQ" and v[0]["k"] == "ate" and v[0]["r"] == 4 and v[0]["src"] == "nm:n2000"
          and "brisket" in v[0]["note"] and abs(v[0]["ll"][0] - a.js("NM_LIST.find(p => p.id === 'n2000').ll[0]")) < 1e-4, v)
    check("the place says so", "Been here · ★★★★☆" in txt(a) and "Get the brisket <b>early</b>" in txt(a))
    tap(a, '[data-nmsel=""]')
    R = rows(a); check("Near Me now puts it first, with his stars", R[:1] == ["Smokehouse BBQ"] and "You: ★★★★☆" in txt(a), [R[:3], a.js("[NM_MODE, NM_CAT, NM_SEL, !!NM_DRAFT]")])
    tap(a, '#nmList [data-nmsel="n2001"]'); tap(a, "[data-pbbeen]"); tap(a, '#pbForm [data-pbstar="1"]'); a.page.click("#pbForm button[type=submit]"); a.page.wait_for_timeout(250); tap(a, '[data-nmsel=""]')
    R = rows(a); check("...and a place he gave 1 star goes last", R[-1:] == ["Diner 1"] and "You: ★☆☆☆☆" in txt(a), [R[-3:], a.js("[NM_MODE, NM_CAT, NM_SEL, !!NM_DRAFT, (S.visits || []).length]")])
    check("the ✅ on top counts his places", a.js("document.querySelector('#nmSheet .nm-mine s').textContent") == "2")
    tap(a, '#nmSheet .nm-mine')
    check("✅ opens Places I've Been", a.js("NM_MODE") == "mine" and "2 places" in txt(a, "#nmWhere"))
    tap(a, '[data-pbsort="top"]'); L = a.js("[...document.querySelectorAll('#nmList .pb-row b')].map(x => x.textContent)")
    check("Top rated: his 4 stars before his 1", len(L) > 1 and L[0].endswith("Smokehouse BBQ") and L[1].endswith("Diner 1"), L)
    check("both on the map, numbered as the list", len(a.js("__pins.m.filter(m => m.o.icon.className.includes('pb-pin'))")) == 2)
    a.page.evaluate("history.back()"); a.page.wait_for_timeout(500)
    check("the phone's back: to Near Me's list", a.js("nmOpenNow() && NM_MODE === '' && NM_CAT === 'eat'"), a.js("[NM_MODE, NM_CAT]"))
    tap(a, "#nmSheet .nm-mine"); tap(a, "[data-pbadd]")
    a.page.fill('#pbForm [name="n"]', "Grandma's Kitchen"); a.page.fill('#pbForm [name="w"]', "Tulsa, OK"); tap(a, '#pbForm [data-pbkind="stayed"]'); tap(a, '#pbForm [data-pbstar="5"]')
    a.page.fill('#pbForm [name="d"]', "2026-08-14"); a.page.click("#pbForm button[type=submit]"); a.page.wait_for_timeout(250)
    v = [x for x in a.js("S.visits") if x["n"] == "Grandma's Kitchen"]
    check("by hand: name, where, Stayed, 5 stars, its day, no spot", len(v) == 1 and v[0]["w"] == "Tulsa, OK" and v[0]["k"] == "stayed" and v[0]["r"] == 5 and v[0]["d"] == "2026-08-14" and "ll" not in v[0], v)
    check("...and its own page shows it", "★★★★★" in txt(a) and "Stayed" in txt(a) and "Find it on the map" in txt(a))
    tap(a, '[data-pbsel=""]'); tap(a, '[data-pbsort="new"]')
    L = a.js("[...document.querySelectorAll('#nmList .pb-row b')].map(x => x.textContent)")
    check("Newest: today's first, August's last", L[-1:] and L[-1].endswith("Grandma's Kitchen"), L)
    tap(a, '[data-pbkindf="ate"]'); L = a.js("[...document.querySelectorAll('#nmList .pb-row b')].map(x => x.textContent)")
    check("only what he ate", len(L) == 2 and all("🍽️" in x for x in L), L)
    tap(a, '[data-pbkindf=""]')
    # Done & Seen: a tick shows up, ready to rate; rating it keeps it once
    a.js("(() => { const tr = curTrip(); tr.sights = [{ id: 'x1', title: 'Dolly Parton Stampede', where: 'Branson', seenOn: today() }]; save(); })()"); a.js("nmPaint()"); a.page.wait_for_timeout(150)
    check("a Done & Seen tick is here, ready to rate", "Dolly Parton Stampede" in txt(a) and "From Done & Seen" in txt(a))
    a.page.click("#nmList .pb-row:has-text('Dolly Parton Stampede')"); a.page.wait_for_timeout(200); tap(a, "[data-pbrate]"); tap(a, '#pbForm [data-pbstar="5"]'); a.page.click("#pbForm button[type=submit]"); a.page.wait_for_timeout(250)
    tap(a, '[data-pbsel=""]')
    check("rated: kept with his stars, and listed once", a.js("S.visits.filter(v => v.n === 'Dolly Parton Stampede' && v.r === 5 && v.src.startsWith('seen:')).length") == 1 and txt(a).count("Dolly Parton Stampede") == 1)
    a.page.click("#nmList .pb-row:has-text('Grandma')"); a.page.wait_for_timeout(200); tap(a, "[data-pbdel]")
    check("take one off", not a.js("S.visits.some(v => v.n === \"Grandma's Kitchen\")"))
    a.page.reload(); a.page.wait_for_function("typeof pbOpen === 'function'"); a.js("pbOpen()"); a.page.wait_for_timeout(300)
    check("still there after closing the app", "Smokehouse BBQ" in txt(a) and "4 places" not in txt(a, "#nmWhere") and a.js("S.visits.length") == 3)
    check("crafted note text is only text", a.js("document.querySelector('#nmList b b')") is None)
    a.js("S.visits = [5, null, { id: 7 }, { id: 'ok', n: 'Fine Place', r: 99, d: 'yesterday', ll: ['x', 2] }]; save(); nmPaint()"); a.page.wait_for_timeout(150)
    check("a damaged list never stops the page", "Fine Place" in txt(a) and "★" not in txt(a).split("Fine Place")[1][:40])
    a.js("shellGo('home')"); a.page.wait_for_timeout(200); a.js("ttTo('seen')") if a.js("typeof ttTo") == "function" else None; a.page.wait_for_timeout(300)
    check("Done & Seen has a way in", a.js("document.querySelectorAll('.tt-seenrate[data-pbopen]').length") >= 1)
    a.close()


if __name__ == "__main__":
    srv, base = T.serve(); only = sys.argv[1:]
    with sync_playwright() as p:
        b = p.chromium.launch()
        for t in (t_ways_in, t_where, t_lists, t_dm_and_cache, t_places, t_back_and_looks):
            if only and t.__name__ not in only: continue
            try: t(b, base)
            except Exception as e: check(f"{t.__name__} ran to the end", False, repr(e)[:600])
        b.close()
    srv.shutdown()
    errs = [e for e in T.ERRORS if "ERR_INTERNET_DISCONNECTED" not in e and "Failed to load resource" not in e]
    check("no errors in the page", not errs, errs[:5])
    print(f"\n{OK} passed, {FAIL} failed"); sys.exit(1 if FAIL else 0)
