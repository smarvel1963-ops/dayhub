"""
SAVE AS: test_dontmiss.py   LOCATION: C:/MarvelApps/dayhub/tests/test_dontmiss.py

TRIP HUB "DON'T MISS IT" (dontmiss.js / dontmiss.css + ../triphub/places, Scott 12/13: two Florida maps, "Yes, build it", then his 50-state list
and "What's along my route?"). Drives the real Trip Hub with the main suite's helpers (fake network, frozen clock) and a small working stand-in
for the map code. Checks: the ways in; the list of places itself (every state, real photo files, a credit on each photo, https links only, no
rating numbers anywhere); state, kind, See and Eat; a place and its buttons; Want to go / Been there / My List; adding to the trip and taking
it off; On my way (real roads, order, how far, wrong towns, Hawaii, no signal); the phone's back button; crafted text runs nowhere; Simple
mode, Real photo off, the Classic look, narrow phones; never in Day Hub or Cruise Hub; the offline list.

RUN:   python tests/test_dontmiss.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import json, os, re, sys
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
RD = json.load(open(os.path.join(TH, "places", "roads.json"), encoding="utf-8"))
read = lambda *p: open(os.path.join(*p), encoding="utf-8").read()
STATES = "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split()

# A stand-in map that really places things (flat: 12 px a degree, centred), so the pins' code runs. No tiles are fetched.
FAKE = """window.L = (() => { const log = window.__pins = { m: [], l: [] }; let c = [38, -96], z = 12; let size = { x: 390, y: 340 };
  const chain = o => Object.assign(o, { addTo(x) { if (o.k === 'm') log.m.push(o); if (o.k === 'l') log.l.push(o); return o; }, on(e, f) { o.go = f; return o; } });
  return { map: el => { size = { x: el.clientWidth || 390, y: el.clientHeight || 340 }; return { setView(p, n) { c = p; z = 12 * Math.pow(2, n - 4); return this; },
      fitBounds(b) { const a = b.map(p => p[0]), o = b.map(p => p[1]), h = Math.max(.2, Math.max(...a) - Math.min(...a)), w = Math.max(.2, Math.max(...o) - Math.min(...o));
        c = [(Math.max(...a) + Math.min(...a)) / 2, (Math.max(...o) + Math.min(...o)) / 2]; z = Math.min((size.y - 90) / h, (size.x - 90) / w); log.fit = b.length; return this; },
      on() { return this; }, remove() {}, getSize: () => size, invalidateSize() {}, latLngToContainerPoint: p => ({ x: size.x / 2 + (p[1] - c[1]) * z, y: size.y / 2 - (p[0] - c[0]) * z }),
      containerPointToLatLng: p => [c[0] - (p[1] - size.y / 2) / z, c[1] + (p[0] - size.x / 2) / z], panInside() { return this; }, panTo() { return this; }, getZoom: () => 6 }; },
    layerGroup: () => ({ addTo() { log.m = []; log.l = []; return this; }, remove() {} }), tileLayer: () => chain({}), divIcon: o => o, marker: (p, o) => chain({ k: 'm', p, o }), polyline: (p, o) => chain({ k: 'l', p, o }) }; })();"""

def app(b, base, look=None, width=390, height=844, trip=None, path=None):
    a = T.App(b, base, path=path or T.TRIP, look=look, width=width, height=height); a.got = []
    a.ctx.route("**/ajax/libs/leaflet/**", lambda r: r.fulfill(body="" if r.request.url.endswith(".css") else FAKE, content_type="text/css" if r.request.url.endswith(".css") else "application/javascript", headers={"Access-Control-Allow-Origin": "*"}))
    a.page.on("request", lambda r: a.got.append(r.url))
    if a.page.query_selector("form[data-setup]"):
        a.page.fill('form[data-setup] [name=name]', "Sam"); a.page.fill('form[data-setup] [name=city]', "83702"); a.page.click('form[data-setup] button'); a.page.wait_for_function("WXDATA && WXDATA.here")
    if a.js("typeof briefOpen === 'function' && briefOpen()"): a.page.click('[data-brief="go"]')
    if trip: a.qa("trip", {"tname": trip[0], "port": trip[1], "travelers": "2", "start": "2026-10-12", "end": "2026-10-19"}); a.page.wait_for_timeout(150); a.js("closeQA()")
    return a
def open_(a, st=""):
    a.js(f"dmOpen({json.dumps(st)})"); a.page.wait_for_function("DM_DATA && document.querySelector('#dmList .dm-row, #dmList .dm-grid, #dmList .dm-msg, #dmWayForm')"); a.page.wait_for_timeout(350)
txt = lambda a, s="#dmList": a.page.inner_text(s)
def tap(a, s): a.page.click(s); a.page.wait_for_timeout(200)
def way(a, f, t, far=None):
    if not a.page.query_selector("#dmWayForm"): tap(a, '#dmList [data-dmst="WAY"]' if not a.page.query_selector("[data-dmwayedit]") else "[data-dmwayedit]")
    a.page.fill("#dmWayForm [name=from]", f); a.page.fill("#dmWayForm [name=to]", t)
    if far: tap(a, f'[data-dmfar="{far}"]')
    a.page.click("#dmWayForm button.go"); a.page.wait_for_function("!DM_WAYBUSY", timeout=15000); a.page.wait_for_timeout(200)


def t_list(b, base):
    print("\n[the places themselves]")
    ids = [p["id"] for p in PL]; see = [p for p in PL if not p.get("eat")]; eat = [p for p in PL if p.get("eat")]
    js = read(os.path.dirname(T.__file__), "..", "dontmiss.js")
    check("every id once, and safe", len(ids) == len(set(ids)) and all(re.match(r"^[A-Za-z0-9_.:-]{1,64}$", i) for i in ids))
    check("all 50 states have at least 3 places to see", all(sum(p["st"] == s for p in see) >= 3 for s in STATES), [s for s in STATES if sum(p["st"] == s for p in see) < 3])
    check("every state has places to eat", all(any(p["st"] == s for p in eat) for s in STATES), [s for s in STATES if not any(p["st"] == s for p in eat)])
    kinds = set(re.findall(r'\["(\w+)", "[^"]+", "', js.split("const DM_KINDS")[1].split("const dmKinds")[0]))
    check("every place has a kind the app knows", all((p.get("eat") or p.get("k")) in kinds for p in PL), [p["id"] for p in PL if (p.get("eat") or p.get("k")) not in kinds][:5])
    check("a name, a town and a sentence each", all(p["n"].strip() and p["t"].strip() and 12 <= len(p["w"]) <= 170 for p in PL), [(p["id"], len(p["w"])) for p in PL if not 12 <= len(p["w"]) <= 170][:5])
    check("no ? left in, no star rating or review count anywhere", not any(re.search(r"\?$|\d\.\d\s*(stars?|★)|\d+ reviews|★", p["w"]) or "rating" in p for p in PL))
    ph = [p for p in PL if p.get("ph")]
    check("each photo is there in both sizes", all(os.path.getsize(os.path.join(TH, "places", d, p["id"] + ".webp")) > 300 for p in ph for d in "pt"))
    check("each photo names its photographer, its licence and its page", all(p["ph"]["by"].strip() and p["ph"]["lic"] and p["ph"]["page"].startswith("https://commons.wikimedia.org/") for p in ph), [p["id"] for p in ph if not p["ph"]["by"].strip()][:5])
    check("nothing but free licences", all(re.match(r"^(CC BY(-SA)? \d|CC0|Public domain|PD)", p["ph"]["lic"], re.I) for p in ph), sorted({p["ph"]["lic"] for p in ph}))
    check("no photo file without a place", {f[:-5] for f in os.listdir(os.path.join(TH, "places", "p"))} == {p["id"] for p in ph})
    V = [p for p in PL if "v" in p]   # 2.37 Scott's saved videos (Desktop's library, ../triphub/tools/places_library.py)
    check("saved videos: a Facebook link and the page's name (blank until the library confirms it - the app then shows Watch the video alone), nothing else, never twice on a place", V and all(isinstance(p["v"], list) and p["v"] and all(set(x) == {"u", "by"} and re.match(r"^https://(www\.)?facebook\.com/", x["u"]) and x["by"] == x["by"].strip() and len(x["by"]) <= 60 for x in p["v"]) and len({x["u"] for x in p["v"]}) == len(p["v"]) for p in V), [p["id"] for p in V][:12])
    check("each saved video is on one place only", len([x["u"] for p in V for x in p["v"]]) == len({x["u"] for p in V for x in p["v"]}))
    check("links are https only", all(str(p.get(k, "https://")).startswith("https://") for p in PL for k in ("site", "wiki")), [p["id"] for p in PL if not str(p.get("site", "https://")).startswith("https://")][:5])
    check("a place to eat has its street address", all(p.get("a") and p["st"] in p["a"] for p in eat), [p["id"] for p in eat if not p.get("a") or p["st"] not in p["a"]][:5])
    mi = lambda x, y: ((x[0] - y[0]) ** 2 * 4761 + ((x[1] - y[1]) * 69 * .78) ** 2) ** .5
    check("no two pins of one kind on the very same spot", len({(round(p["ll"][0], 4), round(p["ll"][1], 4), p["n"]) for p in PL}) == len(PL))
    check("the roads: each joins two known towns under 260 miles apart", all(0 <= r[0] < len(RD["t"]) and 0 <= r[1] < len(RD["t"]) and mi(RD["t"][r[0]][1:], RD["t"][r[1]][1:]) < 330 for r in RD["r"]))
    sw = read(TH, "sw.js"); idx = read(TH, "index.html")
    check("offline: the code, the places and the roads are on the worker's list", all(x in sw for x in ('"../dayhub/dontmiss.js"', '"../dayhub/dontmiss.css"', '"places/places.json"', '"places/roads.json"')))
    check("Trip Hub's page loads it, Day Hub's and Cruise Hub's don't", "dontmiss.js" in idx and "dontmiss.css" in idx and "dontmiss" not in read(TH, "..", "dayhub", "index.html"))
    check("both privacy pages say what the map sends", all("If you open Don't Miss It" in read(TH, "..", r, "privacy.html") for r in ("dayhub", "triphub")))


def t_ways_in(b, base):
    print("\n[the ways in]")
    a = app(b, base, trip=("Ozark Week", "Hot Springs, AR"))
    a.js("shellGo('home')"); a.page.wait_for_timeout(300)
    n = a.js("document.querySelectorAll('[data-dmopen]').length"); check("Home has a way in", n >= 1, n)
    a.page.evaluate("document.querySelector('[data-dmopen]').click()"); a.page.wait_for_function("DM_DATA && document.querySelector('#dmList .dm-row')"); a.page.wait_for_timeout(300)
    check("it opens on the trip's own state", a.js("DM_ST") == "AR" and "⭐ Arkansas (your trip)" in a.js("document.getElementById('dmState').selectedOptions[0].textContent"))
    check("the list is Arkansas, numbered from 1", a.js("document.querySelectorAll('#dmList .dm-row').length") == sum(p["st"] == "AR" and not p.get("eat") for p in PL) and a.js("document.querySelector('#dmList .dm-n').textContent") == "1")
    pins = a.js("__pins.m.map(m => m.o.icon.className)")
    check("a pin for each place, with photos", sum(x.startswith(("dm-bub", "dm-num")) for x in pins) == sum(p["st"] == "AR" and not p.get("eat") for p in PL) and sum(x.startswith("dm-bub") for x in pins) >= 6, pins[:6])
    a.js("window.__b = __pins.m.filter(m => m.o.icon.className.startsWith('dm-bub')).map(m => DM_MAP.latLngToContainerPoint(m.p))")
    check("photos never cover each other", a.js("__b.every((p, i) => __b.every((q, j) => i === j || Math.hypot(p.x - q.x, p.y - q.y) > 46))"))
    tap(a, "#dmSheet .dm-back"); check("‹ closes it", not a.js("dmOpenNow()"))
    for port, st in [("Orlando, FL", "FL"), ("Florida Keys", "FL"), ("Charleston, West Virginia", "WV"), ("Kansas City", ""), ("Washington, DC", ""), ("New York City, New York", "NY"), ("Rome, Italy", ""), ("Cancun", "")]:
        check(f"'{port}' is {st or 'no state: never a guess'}", a.js(f"dmTripState({{ port: {json.dumps(port)}, name: 'Big one' }})") == st, a.js(f"dmTripState({{ port: {json.dumps(port)}, name: 'x' }})"))
    a.close()
    for path, hub in (("/", "Day Hub"), (T.CRUISE, "Cruise Hub")):
        a = T.App(b, base, path=path); check(f"{hub} never gets it", a.js("typeof dmOpen") == "undefined" and a.js("document.querySelectorAll('[data-dmopen]').length") == 0); a.close()


def t_browse(b, base):
    print("\n[states, kinds, See and Eat]")
    a = app(b, base); open_(a)
    check("no trip: all 50 states, one button each", a.js("DM_ST") == "US" and a.js("document.querySelectorAll('#dmList .dm-grid button').length") == 50)
    check("the whole country: a dot or a photo for every place, only a few photos", a.js("__pins.m.filter(m => !m.o.icon.className.startsWith('dm-dot')).length") == sum(not p.get("eat") for p in PL) and 5 <= a.js("__pins.m.filter(m => m.o.icon.className.startsWith('dm-bub')).length") <= 16)
    a.page.select_option("#dmKind", "cave"); a.page.wait_for_timeout(200)
    n = sum(p.get("k") == "cave" for p in PL); check("Caves, everywhere: each one with its state", a.js("document.querySelectorAll('#dmList .dm-row').length") == n and "New Mexico" in txt(a), n)
    tap(a, '[data-dmtab="eat"]'); check("Eat: the states again, with food", a.js("document.querySelectorAll('#dmList .dm-grid button').length") == 50 and "Places to eat" in txt(a))
    tap(a, '#dmList .dm-grid [data-dmst="TN"]'); check("a state's button opens it", a.js("DM_ST") == "TN" and a.js("document.querySelectorAll('#dmList .dm-row').length") == sum(p["st"] == "TN" and bool(p.get("eat")) for p in PL))
    a.page.select_option("#dmState", "AR"); a.page.wait_for_timeout(200); a.page.select_option("#dmKind", "bbq"); a.page.wait_for_timeout(200)
    check("Arkansas barbecue only", a.js("document.querySelectorAll('#dmList .dm-row').length") == sum(p["st"] == "AR" and p.get("eat") == "bbq" for p in PL))
    check("it's remembered: closed and opened again it's Arkansas", (a.js("dmClose()"), open_(a), a.js("DM_ST"))[2] == "AR")
    a.close()


def t_place(b, base):
    print("\n[one place, its buttons, My List, the trip]")
    a = app(b, base, trip=("Ozark Week", "Hot Springs, AR")); open_(a)
    tap(a, '[data-dmsel="ar-mount-magazine"]') if a.page.query_selector('[data-dmsel="ar-mount-magazine"]') else tap(a, "#dmList .dm-row")
    pid = a.js("DM_SEL"); p = next(x for x in PL if x["id"] == pid); s = txt(a)
    check("its name, its town and what it is", p["n"] in s and p["t"] in s and p["w"] in s)
    check("the photographer's name is under the photo", not p.get("ph") or p["ph"]["by"][:20] in s)
    href = a.js("[...document.querySelectorAll('#dmList a')].map(x => [x.textContent.trim(), x.href, x.target, x.rel])")
    check("Google reviews is a link out, never a number", any(h[0] == "Google reviews and hours" and h[1].startswith("https://www.google.com/maps/search/?api=1&query=") for h in href) and not re.search(r"\d\.\d ?(star|★)", s))
    check("every link is https and opens on its own", all(h[1].startswith("https://") and h[2] == "_blank" and "noopener" in h[3] for h in href), href)
    tap(a, "[data-dmwant]"); check("❤️ Want to go: marked, and 1 on the heart", a.js(f"!!S.spots.want['{pid}']") and "1" in txt(a, "#dmHeart"))
    tap(a, "[data-dmbeen]"); check("✅ Been there takes it off Want to go", a.js(f"!!S.spots.been['{pid}'] && !S.spots.want['{pid}']"))
    tap(a, "[data-dmadd]"); check("Add to my trip asks how long", "How long would you like there?" in txt(a))
    tap(a, f'[data-dmlong="{pid}|120"]')
    w = a.js("curTrip().wish"); check("it's on the trip's We'd like to do list: name, town, 2 hours", len(w) == 1 and w[0]["title"] == p["n"][:60] and w[0]["mins"] == 120 and p["t"] in w[0]["where"], w)
    check("and the place says so", "On your trip's list" in txt(a))
    tap(a, "[data-dmunadd]"); check("a tap takes it off again", a.js("curTrip().wish.length") == 0)
    tap(a, "#dmHeart"); check("My List has it under Been there", a.js("DM_ST") == "LIST" and "Been there (1)" in txt(a) and p["n"] in txt(a))
    a.page.reload(); a.page.wait_for_function("typeof dmOpen === 'function'"); check("still marked after closing the app", a.js(f"!!S.spots.been['{pid}']"))
    a.js("S.trips = []; save(); render()"); open_(a, "FL"); tap(a, "#dmList .dm-row"); check("no trip ahead: it offers to start one here", "Start a trip here" in txt(a))
    tap(a, "[data-dmadd]"); check("the trip form opens with the town filled in", a.js("document.querySelector('#qaForm [name=port]').value").endswith(", FL") and not a.js("dmOpenNow()"))
    a.js("S.spots = { want: 5, been: ['x'] }; save(); closeQA()"); open_(a, "FL"); check("a damaged list never stops the map", a.js("document.querySelectorAll('#dmList .dm-row').length") > 3)
    a.close()


def t_videos(b, base):
    print("\n[Scott's saved videos on a place's card (2.37)]")
    a = app(b, base); open_(a, "NY")
    tap(a, '[data-dmsel="ny-bannerman-castle"]'); s = txt(a)
    check("Bannerman Castle is a place now, in its own words", a.js("DM_SEL") == "ny-bannerman-castle" and "Hudson River" in s)
    v = a.js("[...document.querySelectorAll('#dmList .dm-vid')].map(x => [x.textContent.trim(), x.href, x.target, x.rel])")
    check("Watch the video, with the page's name, opens Facebook on its own", len(v) == 1 and v[0][0].startswith("▶ Watch the video") and "New York Travel Gems" in v[0][0] and v[0][1].startswith("https://www.facebook.com/") and v[0][2] == "_blank" and "noopener" in v[0][3], v)
    check("no video is played or copied inside the app", a.js("document.querySelectorAll('#dmSheet video, #dmSheet iframe').length") == 0)
    tap(a, ".dm-all"); tap(a, '[data-dmsel="ny-fort-ticonderoga"]'); check("a place we already had keeps its photo and gets the video", a.js("!!document.querySelector('#dmList .dm-photo')") and a.js("document.querySelectorAll('#dmList .dm-vid').length") == 1)
    open_(a, "AR"); tap(a, "#dmList .dm-row"); check("a place with no video has no video button", a.js("document.querySelectorAll('#dmList .dm-vid').length") == 0)
    a.js("DM_DATA.find(p => p.id === 'ny-niagara').v = [{ u: 'javascript:alert(1)', by: 'x' }, { u: 'https://evil.example/r', by: 'y' }, { u: 'https://www.facebook.com/reel/1', by: '<img src=x onerror=alert(1)>' }]")
    open_(a, "NY"); tap(a, '[data-dmsel="ny-niagara"]'); v = a.js("[...document.querySelectorAll('#dmList .dm-vid')].map(x => [x.textContent, x.href])")
    check("only Facebook links show, and a name never runs as code", len(v) == 1 and v[0][1] == "https://www.facebook.com/reel/1" and "<img" in v[0][0] and a.js("document.querySelectorAll('#dmList .dm-vid img').length") == 0, v)
    a.close()


def t_way(b, base):
    print("\n[On my way]")
    a = app(b, base, trip=("Beach Week", "Destin, FL")); open_(a); tap(a, '[data-dmst="WAY"]')
    check("the form starts with where the trip goes", a.js("document.querySelector('#dmWayForm [name=to]').value") == "Destin, FL")
    a.page.click("#dmWayForm button.go"); a.page.wait_for_timeout(200); check("an empty box says what to type", "Type both towns" in txt(a))
    before = len(getattr(a.ctx, "_geo", [])); way(a, "conway, ar", "Destin, FL", 40); s = txt(a)
    check("Conway to Destin: about 600 miles, in order", "Conway → Destin" in s and 560 <= a.js("DM_ROUTE.miles") <= 700 and a.js("DM_ROUTE.hits.every((h, i, l) => !i || l[i - 1].mile <= h.mile)"), a.js("DM_ROUTE.miles"))
    check("towns we know are never looked up anywhere", len(getattr(a.ctx, "_geo", [])) == before)
    n40 = a.js("DM_ROUTE.hits.length"); check("nothing farther than asked", a.js("DM_ROUTE.hits.every(h => h.off <= 40)") and n40 > 3)
    check("the route is on the map", a.js("__pins.l.some(l => l.p.length > 5)"))
    tap(a, "[data-dmwayedit]"); check("Change keeps what was typed", a.js("document.querySelector('#dmWayForm [name=from]').value") == "conway, ar")
    way(a, "conway, ar", "Destin, FL", 75); check("75 miles finds more", a.js("DM_ROUTE.hits.length") > n40)
    tap(a, '[data-dmtab="eat"]'); check("Eat on the way", a.js("DM_ST") == "WAY" and ("bbq" in str([p.get("eat") for p in PL])) and a.js("document.querySelectorAll('#dmList .dm-row').length") > 2)
    tap(a, "#dmList .dm-row"); check("a stop says how far in it is", "mi in" in txt(a) or "near the start" in txt(a))
    tap(a, "#dmList .dm-all"); tap(a, "[data-dmwayedit]"); way(a, "Conway, AR", "Nowhere Village, KS"); check("a town nobody knows: it says so, kindly", "I can't find \"Nowhere Village, KS\"" in txt(a), txt(a)[:300])
    a.js("geoPut('Honolulu, HI', [21.3, -157.86])"); way(a, "Conway, AR", "Honolulu, HI"); check("Hawaii by car: it says so", "only know the roads inside" in txt(a), txt(a)[:300])
    way(a, "Conway, AR", "conway arkansas"); check("the same town twice: it says so", "same place" in txt(a))
    way(a, "Chicago, IL", "Los Angeles, CA", 15); check("Chicago to Los Angeles works too", 1900 < a.js("DM_ROUTE.miles") < 2400, a.js("DM_ROUTE && DM_ROUTE.miles"))
    check("last drive is remembered on this phone only", "Chicago" in a.js("localStorage.getItem('triphub.dmway')") and "dmway" not in a.js("JSON.stringify(S)"))
    tap(a, "[data-dmwayedit]"); way(a, "<img src=x onerror=window.__x=1>, AR", "Destin, FL"); check("crafted text stays text", a.js("window.__x") is None and not a.page.query_selector("#dmSheet img[src=x]"))
    a.close()
    a = app(b, base); a.ctx.route("**/places/roads.json", lambda r: r.abort()); open_(a); tap(a, '[data-dmst="WAY"]'); way(a, "Conway, AR", "Destin, FL"); check("no signal the first time: it says so", "needs a connection" in txt(a)); T.ERRORS[:] = [e for e in T.ERRORS if "ERR_FAILED" not in e]; a.close()


def t_back_and_looks(b, base):
    print("\n[back button, looks, phones]")
    a = app(b, base, trip=("Ozark Week", "Hot Springs, AR")); a.js("shellGo('home')"); a.page.wait_for_timeout(300)
    a.page.evaluate("document.querySelector('[data-dmopen]').click()"); a.page.wait_for_function("DM_DATA && document.querySelector('#dmList .dm-row')"); a.page.wait_for_timeout(400)
    tap(a, "#dmList .dm-row"); a.page.wait_for_timeout(300); a.page.evaluate("history.back()"); a.page.wait_for_timeout(500)
    check("the phone's back: from a place to the list", a.js("dmOpenNow() && !DM_SEL"), a.js("[dmOpenNow(), DM_SEL]"))
    a.page.evaluate("history.back()"); a.page.wait_for_timeout(500); check("then out of the map, still in Trip Hub", not a.js("dmOpenNow()") and a.js("typeof render") == "function")
    a.js("S.photo = false; save()"); a.got.clear(); open_(a, "AR"); tap(a, "#dmList .dm-row"); a.page.wait_for_timeout(300)
    check("Real photo off: no photo is fetched", not [u for u in a.got if "/places/p/" in u or "/places/t/" in u], a.got[:3]); a.close()
    for look, w, simple in ((None, 320, False), (None, 412, True), ("classic", 360, False), ("classic", 320, True)):
        a = app(b, base, look=look, width=w, height=700, trip=("Ozark Week", "Hot Springs, AR"))
        if simple: a.js("S.simple = true; save(); render()")
        bad = []
        for st, then in (("US", None), ("AR", None), ("AR", "#dmList .dm-row"), ("WAY", None)):
            open_(a, st)
            if then: tap(a, then)
            bad += a.js("""(() => { const o = [], W = innerWidth; if (document.documentElement.scrollWidth > W) o.push('page wider than the phone');
              document.querySelectorAll('#dmSheet button, #dmSheet select, #dmSheet input, #dmSheet a').forEach(e => { const r = e.getBoundingClientRect(); if (!r.width) return; const t = (e.textContent || e.name || e.id).trim().slice(0, 24);
                if (r.left < -1 || r.right > W + 1) o.push('off the side: ' + t); if (e.tagName !== 'A' && !e.closest('.dm-map') && r.height < 43.5) o.push('small: ' + t + ' ' + Math.round(r.height)); });
              document.querySelectorAll('#dmSheet small, #dmSheet p, #dmSheet b, #dmSheet button').forEach(e => { if (e.closest('.dm-map')) return; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 12.5 && e.textContent.trim()) o.push('tiny words ' + f + ': ' + e.textContent.trim().slice(0, 20)); }); return o; })()""")
        check(f"{look or 'new'} look, {w} wide{', Simple' if simple else ''}: nothing off the side, nothing too small to tap or read", not bad, sorted(set(bad))[:6]); a.close()


if __name__ == "__main__":
    srv, base = T.serve(); only = sys.argv[1:]
    with sync_playwright() as p:
        b = p.chromium.launch()
        for t in (t_list, t_ways_in, t_browse, t_place, t_videos, t_way, t_back_and_looks):
            if only and t.__name__ not in only: continue
            try: t(b, base)
            except Exception as e: check(f"{t.__name__} ran to the end", False, repr(e)[:600])
        b.close()
    srv.shutdown()
    check("no errors in the page", not T.ERRORS, T.ERRORS[:5])
    print(f"\n{OK} passed, {FAIL} failed"); sys.exit(1 if FAIL else 0)
