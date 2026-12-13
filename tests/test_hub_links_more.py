"""
SAVE AS: test_hub_links_more.py   LOCATION: C:/MarvelApps/dayhub/tests/test_hub_links_more.py

LINKS 4 TO 8 OF SCOTT'S 12/13 PLAN (hublinks.js, v2.16): Auto Hub -> Trip Hub (is the car ready for the road trip), Trip and Cruise Hub -> Pet Hub (the
sitter sheet), Cooking Hub -> Family Hub or Day Hub (groceries), Collection Hub -> Money Hub (what it's worth), Pet, Cooking, Collection Hub -> Hub
Universe (planets). Checks: one question each, nothing before a Yes; the right dates, miles and sums; groceries are written only on a tap, only to the
waiting list, join the list once and never twice; the collection's worth moves no Money Hub number; no recipe is named in Hub Universe; Hub family off,
the Play apps; crafted records; small phones. Made-up people only, no network, frozen clock (Tue 2026-10-20).

RUN:   python tests/test_hub_links_more.py [section ...]     (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}")
    else: FAIL += 1; print(f"  FAIL  {name}  {str(extra)[:700]}")

AT = "2026-10-20T14:00:00"
PETP, COOKP, UNI = "/../pethub/", "/../cookinghub/", T.UNIP
STORE = {T.TRIP: "triphub.v1", PETP: "pethub.v1", COOKP: "cookinghub.v1", UNI: "hubuniverse.v1", T.MONEYP: "moneyhub.v1", T.FAMILYP: "familyhub.v1", "/": "dayhub.v1"}
DRIVES = [{"id": "d1", "day": "2026-11-05", "from": "Dallas", "to": "Tulsa", "t": "08:00", "miles": 260, "mins": 250}, {"id": "d2", "day": "2026-11-09", "from": "Tulsa", "to": "Dallas", "t": "09:00", "miles": 260, "mins": 250}]
road = lambda **k: {"id": "r1", "type": "trip", "name": "Grandma's house", "start": "2026-11-05", "end": "2026-11-09", "drives": DRIVES, **k}
CAR = {"id": "c1", "nick": "Blue truck", "make": "Ford", "model": "F-150", "year": "2019", "miles": 61000, "odo": [{"date": "2026-09-20", "miles": 60000}, {"date": "2026-10-18", "miles": 61000}], "vin": "VINSECRET",
       "services": [{"id": "s1", "kind": "oil", "date": "2026-05-06", "miles": 57000}, {"id": "s2", "kind": "battery", "date": "2025-09-01", "miles": 50000}, {"id": "s3", "kind": "rotate", "date": "2026-09-15", "miles": 56000},
                    {"id": "s4", "kind": "wipers", "date": "2026-10-01", "miles": 60500}],
       "papers": [{"id": "p1", "kind": "insurance", "name": "", "expires": "2026-11-07", "num": "POLICYSECRET"}, {"id": "p2", "kind": "registration", "name": "", "expires": "2027-03-01"}], "fuel": []}
AUTO = {"garage": {"cars": [CAR]}}
PET = {"name": "Sam", "seenVersion": "99", "pt": {"setup": True, "cur": "p1", "pets": [{"id": "p1", "name": "Rex", "species": "dog", "bday": "2020-10-25", "color": "#f97316", "chip": "CHIPSECRET"},
        {"id": "p2", "name": "Old Tom", "species": "cat", "passed": "2024-01-01", "color": "#f97316"}],
    "shots": [{"id": "s1", "pet": "p1", "name": "Rabies", "date": "2025-10-10", "due": "2026-10-10"}, {"id": "s2", "pet": "p1", "name": "Lepto", "due": "2026-12-20"}, {"id": "s3", "pet": "p2", "name": "GONESHOT", "due": "2026-10-21"}],
    "visits": [{"id": "v1", "pet": "p1", "date": "2026-10-23", "time": "10:30", "reason": "Checkup", "vet": "Dr. Sample"}], "meds": [], "mems": [], "care": []}}
groc = lambda *t: [{"id": f"g{i}", "t": x, "from": "Grandma's Secret Stew", "done": False} for i, x in enumerate(t)]
COOK = {"name": "Sam", "seenVersion": "99", "ck": {"setup": True, "setupDay": "2026-10-18", "week": {"2026-10-20": {"r": "m-1", "done": False}, "2026-10-22": {"r": "m-1", "done": False}},
    "mine": [{"id": "m-1", "t": "Grandma's Secret Stew", "private": True, "ing": [["2", "potatoes"]], "steps": ["Cook"]}],
    "pantry": [{"id": "a", "name": "Milk", "cat": "ing", "exp": "2026-10-21"}, {"id": "b", "name": "Rice", "cat": "basic", "exp": ""}, {"id": "c", "name": "Yogurt", "cat": "ing", "exp": "2026-10-18"}],
    "groc": groc("2 cups all-purpose flour, sifted", "3 large potatoes", "Eggs") + [{"id": "gd", "t": "Butter", "from": "", "done": True}]}}
COLL = {"cl": {"setup": True, "watch": {"w1": {"t": "WATCHED"}}, "items": {
    "a1": {"t": "1921 Sample Dollar", "cat": "coins", "cost": 38, "vals": [{"d": "2026-09-01", "lo": 10, "hi": 20}, {"d": "2026-10-11", "lo": 40, "hi": 61}]}, "a2": {"t": "Sample Comic #1", "cat": "comics", "vals": [{"d": "2026-10-01", "lo": 100, "hi": 0}]},
    "a3": {"t": "No value yet", "cat": "cards"}, "a4": {"t": "Sold one", "cat": "coins", "sold": {"d": "2026-10-01", "amt": 900}, "vals": [{"d": "2026-10-01", "lo": 900, "hi": 900}]}}}}
FAM = {"name": "Sam", "seenVersion": "99", "fh": {"setup": True, "me": "m1", "name": "Sample", "members": [{"id": "m1", "name": "Sam", "role": "owner", "face": "🧑", "color": "#ff6b6b"}], "events": [], "chores": [], "todos": [], "payouts": [],
    "lists": [{"id": "L1", "name": "Household", "icon": "🧻", "items": []}, {"id": "L2", "name": "Grocery", "icon": "🛒", "items": [{"id": "x1", "text": "Potato", "by": "m1", "done": False}, {"id": "x2", "text": "eggs", "by": "m1", "done": True}]}]}}
DAY = {"name": "Sam", "seenVersion": "99", "lists": [{"id": "grocery", "name": "Grocery", "items": [{"id": "y1", "text": "All-Purpose Flour", "done": False}]}]}
AWAY = {"trips": [{"id": "w0", "name": "Day out", "start": "2026-10-22", "end": "2026-10-22"}, {"id": "w1", "name": "Orlando", "start": "2026-11-05", "end": "2026-11-09", "num": "CONFSECRET"}, {"id": "w2", "name": "Later", "start": "2027-02-01", "end": "2027-02-08"}]}
raw = lambda a, k: a.js(f"localStorage.getItem('{k}')")
home = lambda a: a.page.inner_text("#cards")
shown = lambda a, sel: a.js(f"!!document.querySelector('{sel}')")


def go(a, path, wait=True):
    a.page.goto(a.base + path); a.page.wait_for_function("typeof render === 'function' && document.querySelector('#hero .greet')")
    if wait: a.page.wait_for_function("typeof hlOn === 'function'", timeout=15000)
    if path == T.TRIP and wait: a.page.wait_for_function("!localStorage.getItem('autohub.v1') || S.family === false || typeof hcCars === 'function'", timeout=15000)
    a.js("try { if (briefOpen()) document.querySelector('[data-brief=go]').click(); } catch (e) {}; try { document.getElementById('sheet').classList.add('hidden'); } catch (e) {}; render(); 0"); a.page.wait_for_timeout(150)

def phone(b, base, path, own, recs, links=None, wait=True, play=False, **kw):
    """A phone with other Hubs' records (recs), opening the Hub at `path` with its own record."""
    a = T.App(b, base, path=path, at=AT, **kw); a.base = base; d = {"name": "Sam", "seenVersion": "99", **own}
    if links is not None: d["links"] = links
    a.js("([k, d, r]) => { for (const x in r) localStorage.setItem(x, JSON.stringify(r[x])); S = normalize(d); saveLocal(); 0; }", [STORE[path], d, recs])
    go(a, path + ("?src=play" if play else ""), wait); return a


def t_car(b, base):
    print("\n-- Trip Hub: is the car ready?")
    rec = {"autohub.v1": AUTO}; a = phone(b, base, T.TRIP, {"trips": [road()]}, rec); t = home(a); before = raw(a, "autohub.v1")
    check("it asks first, and shows nothing before the Yes", "Auto Hub is on this phone. Check your car before a road trip?" in t and "Is the car ready" not in t and "Oil change" not in t, t[:500])
    a.page.click('[data-hlset="car:1"]'); a.page.wait_for_timeout(200); t = home(a)
    check("after Yes: the trip, when they leave, the car", "Is the car ready?" in t and "Grandma's house: you leave in 16 days (Nov 5 to 9)" in t and "Blue truck" in t, t[:700])
    rows = a.js("[...document.querySelectorAll('.hl-card .hl-car li')].map(x => [x.textContent, x.className])")
    check("what's late comes first: the battery test", bool(rows) and rows[0][0].startswith("Battery test") and rows[0][1] == "late", rows)
    check("due by date inside the trip: the oil change on Nov 6", ["Oil change is due Nov 6, before you're back", ""] in rows, rows)
    check("due by miles: the tire rotation, worked out from how much they drive, says likely", ["Tire rotation is due in about 1,000 mi, likely before you're back", ""] in rows, rows)
    check("the insurance that runs out on the trip", ["Insurance runs out Nov 7, before you're back", ""] in rows, rows)
    check("not the wipers, not the registration", not any("Wiper" in r[0] or "Registration" in r[0] for r in rows) and len(rows) == 4, rows)
    check("no VIN and no policy number", "VINSECRET" not in a.page.content() and "POLICYSECRET" not in a.page.content())
    check("the same lines for the drive's own sheet", a.js("hlCarRows(S.trips[0])").count("<li") == 4)
    a.page.click(".hl-card [data-hlhide]"); a.page.wait_for_timeout(150); check("Hide for this trip", "Is the car ready?" not in home(a))
    go(a, T.TRIP); check("...and it stays hidden", "Is the car ready?" not in home(a)); a.js("S.trips[0].start = '2026-11-06'; save(); render(); 0"); check("...until the trip's dates change", "Is the car ready?" in home(a))
    check("Auto Hub's record wasn't touched", raw(a, "autohub.v1") == before); a.close()
    print("\n-- Which trips count")
    for name, tr, want in [("a flight is booked", road(bookings=[{"id": "b", "kind": "flight", "day": "2026-11-05", "a": "DFW", "b": "TUL"}]), False), ("a rental car is booked", road(bookings=[{"id": "b", "kind": "car", "day": "2026-11-05", "a": "Sample Rentals"}]), False),
                           ("two months away", road(start="2026-12-20", end="2026-12-24"), False), ("over", road(start="2026-10-01", end="2026-10-05"), False), ("on right now", road(start="2026-10-18", end="2026-10-22"), True),
                           ("no drive on it, named a road trip", road(drives=[], name="Fall road trip"), True), ("no drive on it, a plain name", road(drives=[]), False), ("no dates yet", road(start=None, end=None), False)]:
        a = phone(b, base, T.TRIP, {"trips": [tr]}, rec, {"car": 1}); check(f"{name}: {'a card' if want else 'no card'}", shown(a, "[data-hlcard=car]") == want, home(a)[:300]); a.close()
    a = phone(b, base, T.TRIP, {"trips": [road(start="2026-12-20", end="2026-12-24")]}, rec); check("no road trip coming up: no question either", "Auto Hub is on this phone" not in home(a)); a.close()
    print("\n-- What it can't know, it says")
    for why, car, want, no in [("no miles on the car: the dates are checked, the miles can't be", {**CAR, "miles": None, "odo": [], "papers": [], "services": [{"id": "s", "kind": "oil", "date": "2026-10-01", "miles": None}]}, ["This car has no miles in Auto Hub", "Nothing with a date logged"], ["is due in about"]),
                               ("no miles of its own: the newest log entry's are used", {**CAR, "miles": None, "papers": [], "services": [{"id": "s", "kind": "oil", "date": "2026-10-01", "miles": 56500}]}, ["Oil change is due in about 500 mi"], ["has no miles"]),
                               ("read 40 days ago, 50 a day: what was driven since counts", {**CAR, "miles": 60000, "odo": [{"date": "2026-08-01", "miles": 58000}, {"date": "2026-09-10", "miles": 60000}], "papers": [], "services": [{"id": "s", "kind": "oil", "date": "2026-07-01", "miles": 56000}]},
                                ["Oil change was due in about 1,000 mi on Sep 10, so it may be due now"], ["Nothing logged"]),
                               ("only an odd repair logged: it can't say", {**CAR, "papers": [], "services": [{"id": "s", "kind": "other", "date": "2026-10-01", "miles": 60500, "note": "Mirror"}]}, ["No regular services are logged for this car yet"], ["✅"])]:
        a = phone(b, base, T.TRIP, {"trips": [road()]}, {"autohub.v1": {"garage": {"cars": [car]}}}, {"car": 1}); t = a.page.inner_text("[data-hlcard=car]"); check(why, all(x in t for x in want) and not any(x in t for x in no), t); a.close()
    far = {**CAR, "papers": [], "services": [{"id": "s", "kind": "oil", "date": "2026-10-10", "miles": 58800}]}                              # 2,800 mi left, 1,000 a month
    for name, dr, want in (("a 1,200-mile way there with no way back yet: both ways count", [{**DRIVES[0], "miles": 1200}], True), ("there and back, 260 each: not due", DRIVES, False)):
        a = phone(b, base, T.TRIP, {"trips": [road(drives=dr)]}, {"autohub.v1": {"garage": {"cars": [far]}}}, {"car": 1}); check(name, ("Oil change is due in about 2,800 mi" in home(a)) is want, a.page.inner_text("[data-hlcard=car]")); a.close()
    a = phone(b, base, T.TRIP, {"trips": [road()]}, {"autohub.v1": {"garage": {"cars": [{**CAR, "id": f"c{i}", "nick": f"Car {i}"} for i in range(5)]}}}, {"car": 1}); check("five cars: three, and it says there are more", "And 2 more in Auto Hub." in home(a))
    check("a trip that's over, or with a rental car, says nothing on the drive's sheet", a.js("[{ ...S.trips[0], start: '2026-10-01', end: '2026-10-05' }, { ...S.trips[0], bookings: [{ id: 'b', kind: 'car', day: '2026-11-05' }] }].map(x => hlCarRows(x)).join('')") == ""); a.close()
    new = {**CAR, "services": [], "papers": []}; ok = {**CAR, "id": "c2", "nick": "Old van", "services": [{"id": "s4", "kind": "wipers", "date": "2026-10-01", "miles": 60500}], "papers": [], "odo": [{"date": "2026-08-01", "miles": 61000}]}
    a = phone(b, base, T.TRIP, {"trips": [road()]}, {"autohub.v1": {"garage": {"cars": [new, ok]}}}, {"car": 1}); t = a.page.inner_text("[data-hlcard=car]")
    check("no services logged: it says it can't tell, never that all is fine", "No regular services are logged for this car yet" in t and t.count("Nothing logged in Auto Hub is due") == 1, t)
    check("miles not updated since August: it says so", "miles were last updated Aug 1" in t, t); a.close()


def t_sit(b, base):
    print("\n-- Pet Hub: you're away, make the sitter sheet?")
    ship = {"trips": [{"id": "w9", "type": "cruise", "name": "Orlando", "start": "2026-11-05", "end": "2026-11-09"}, {"id": "k1", "name": "Sample Cruise", "start": "2026-11-08", "end": "2026-11-14"}]}
    a = phone(b, base, PETP, PET, {"triphub.v1": AWAY, "cruisehub.v1": ship}); t = home(a)
    check("one question for each Hub, nothing before a Yes", "Trip Hub is on this phone. Offer the sitter sheet before a trip?" in t and "Cruise Hub is on this phone" in t and "You're away" not in t, t[:500])
    a.page.click('[data-hlset="ptrip:1"]'); a.page.wait_for_timeout(120); a.page.click('[data-hlset="pcruise:1"]'); a.page.wait_for_timeout(150); t = home(a)
    check("the next trip with a night away, its dates, the pet that's here", "You're away Nov 5 to 9" in t and "Orlando is coming up. Make the sitter sheet for Rex?" in t and "Old Tom" not in a.page.inner_text("[data-hlcard=sit]"), t[:500])
    check("the same trip in both Hubs is asked about once", a.js("document.querySelectorAll('[data-hlcard=sit]').length") == 1 and "CONFSECRET" not in a.page.content())
    a.page.click("[data-hlcard=sit] [data-pttab=sit]"); a.page.wait_for_timeout(250); check("the button opens the sitter sheet", a.js("PT_TAB") == "sit", a.js("PT_TAB"))
    go(a, PETP); a.page.click("[data-hlcard=sit] [data-hlhide]"); a.page.wait_for_timeout(150); check("hidden for this trip, the cruise is next", "You're away Nov 8 to 14" in home(a), home(a)[:300]); a.close()
    a = phone(b, base, PETP, {"pt": {}}, {"triphub.v1": AWAY}); check("no pets yet: nothing to ask", "Trip Hub is on this phone" not in home(a)); a.close()


waits = lambda a, k: [x["t"] for x in json.loads(raw(a, k) or "{}").get("items", [])]
LIST = "(() => { const L = (MODE === 'family' ? fh().lists : S.lists).find(l => l.name === 'Grocery'); return L ? L.items.map(i => [i.text, !!i.done]) : null; })()"
list_of = lambda a: a.js(LIST)

def t_groc(b, base):
    print("\n-- Cooking Hub: groceries to the family's list, only on a tap")
    a = phone(b, base, COOKP, COOK, {"familyhub.v1": FAM, "dayhub.v1": DAY}); t = home(a); f0 = raw(a, "familyhub.v1")
    check("it asks about Family Hub only (Day Hub's list is for phones without it)", "Family Hub is on this phone. Put a button on your Grocery List" in t and "Day Hub is on this phone" not in t and "Nothing is added until you tap the button" in t, t[:600])
    a.js("showCk('groc'); 0"); a.page.wait_for_timeout(150); check("no button before the Yes", not shown(a, "#ckSheet [data-hlsend]")); go(a, COOKP)
    a.page.click('[data-hlset="gfam:1"]'); a.page.wait_for_timeout(150); a.js("showCk('groc'); 0"); a.page.wait_for_timeout(200); t = a.page.inner_text("#ckSheet")
    check("after Yes the button is there, and nothing went anywhere", "Add these 3 items to the family's shopping list" in t and raw(a, "familyhub.wait.v1") is None, t[:500])
    a.page.click("#ckSheet [data-hlsend=gfam]"); a.page.wait_for_timeout(200); t = a.page.inner_text("#ckSheet"); w = json.loads(raw(a, "familyhub.wait.v1") or "{}")
    check("a tap: the words wait, without the recipe's name", [x["t"] for x in w.get("items", [])] == ["2 cups all-purpose flour, sifted", "3 large potatoes", "Eggs"] and "Stew" not in json.dumps(w) and set(w["items"][0]) == {"t"}, w)
    check("...Family Hub's own record isn't written", raw(a, "familyhub.v1") == f0)
    check("...the page says when they arrive, and the button is gone", "3 items are on the way" in t and "the next time Family Hub opens on this phone" in t and not shown(a, "#ckSheet [data-hlsend]"), t[:600])
    a.page.fill("#ckSheet [name=t]", "Bananas"); a.page.keyboard.press("Enter"); a.page.wait_for_timeout(250); t = a.page.inner_text("#ckSheet"); check("one more item: only the new one is offered", "Add this item to the family's shopping list" in t, t[:400])
    a.page.click("#ckSheet [data-hlback=gfam]"); a.page.wait_for_timeout(200); check("Take them back: nothing waits", raw(a, "familyhub.wait.v1") is None and "Add these 4 items" in a.page.inner_text("#ckSheet"))
    a.page.click("#ckSheet [data-hlsend=gfam]"); a.page.wait_for_timeout(150)
    print("\n-- Family Hub opens")
    go(a, T.FAMILYP); a.page.wait_for_timeout(300); L = list_of(a)
    check("they join the grocery list; the potato already there isn't added again, the eggs already bought are", L == [["Potato", False], ["eggs", True], ["2 cups all-purpose flour, sifted", False], ["Eggs", False], ["Bananas", False]], L)
    check("...it's saved, and nothing waits any more", "Bananas" in (raw(a, "familyhub.v1") or "") and waits(a, "familyhub.wait.v1") == [])
    check("...each has an id and who added it", a.js("fh().lists.find(l => l.name === 'Grocery').items.every(i => i.id && i.by === 'm1')"))
    go(a, T.FAMILYP, False); check("opening it again adds nothing", list_of(a) == L, list_of(a))
    a.js("const X = fh().lists.find(l => l.name === 'Grocery'); X.items = X.items.filter(i => i.text !== 'Bananas'); save(); 0"); go(a, T.FAMILYP, False); check("one taken off there stays off", ["Bananas", False] not in list_of(a), list_of(a))
    go(a, COOKP); a.js("showCk('groc'); 0"); a.page.wait_for_timeout(200); t = a.page.inner_text("#ckSheet"); check("Cooking Hub: they were handed over, so they aren't offered again", "Family Hub has picked these up" in t and not shown(a, "#ckSheet [data-hlsend]"), t[:500])
    a.page.fill("#ckSheet [name=t]", "Rice"); a.page.keyboard.press("Enter"); a.page.wait_for_timeout(250); check("...a new one is", "Add this item to the family's shopping list" in a.page.inner_text("#ckSheet")); a.close()
    print("\n-- Day Hub's list, on a phone without Family Hub")
    a = phone(b, base, COOKP, COOK, {"dayhub.v1": DAY}); check("it asks about Day Hub", "Day Hub is on this phone. Put a button" in home(a), home(a)[:300]); a.page.click('[data-hlset="gday:1"]'); a.page.wait_for_timeout(120)
    a.js("showCk('groc'); 0"); a.page.wait_for_timeout(150); a.page.click("#ckSheet [data-hlsend=gday]"); a.page.wait_for_timeout(150); go(a, "/"); a.page.wait_for_timeout(300)
    check("they join it once: the flour was there", list_of(a) == [["All-Purpose Flour", False], ["3 large potatoes", False], ["Eggs", False]], list_of(a)); a.close()
    print("\n-- When Family Hub can't take them yet, they wait")
    W = {"v": 1, "items": [{"t": "Apples"}]}
    for why, own in (("not set up", {"fh": {}}), ("Hub family off", {**FAM, "family": False})):
        a = phone(b, base, T.FAMILYP, own, {"familyhub.wait.v1": W}, wait=False); a.page.wait_for_timeout(500); check(f"{why}: still waiting", waits(a, "familyhub.wait.v1") == ["Apples"]); a.close()
    a = phone(b, base, T.FAMILYP, FAM, {"familyhub.wait.v1": W}, wait=False); a.page.wait_for_timeout(500); check("...set up: they arrive", ["Apples", False] in list_of(a), list_of(a)); a.close()
    a = phone(b, base, T.FAMILYP, {**FAM, "fh": {**FAM["fh"], "lists": []}}, {"familyhub.wait.v1": W}, wait=False); a.page.wait_for_timeout(500); check("no grocery list there: one is made", list_of(a) == [["Apples", False]], list_of(a)); a.close()
    print("\n-- A phone that's full: nothing is lost, and it doesn't say it worked")
    a = phone(b, base, T.FAMILYP, FAM, {"familyhub.wait.v1": {"items": []}}); L0 = list_of(a)
    a.js("w => { localStorage.setItem('familyhub.wait.v1', w); window._set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'familyhub.v1') throw new Error('full'); return window._set.call(this, k, v); }; document.getElementById('toast').textContent = ''; hlPickup(); hlPickup(); 0; }", json.dumps(W))
    check("twice opened while full: still waiting, not on the page, no 'added'", waits(a, "familyhub.wait.v1") == ["Apples"] and list_of(a) == L0 and "added" not in a.page.inner_text("#toast"), (list_of(a), a.page.inner_text("#toast")))
    a.js("Storage.prototype.setItem = window._set; hlPickup(); 0"); check("room again: it arrives, once", list_of(a) == L0 + [["Apples", False]] and waits(a, "familyhub.wait.v1") == [], list_of(a)); a.close()
    print("\n-- Family Hub open twice")
    a = phone(b, base, T.FAMILYP, FAM, {"familyhub.wait.v1": {"items": []}}); p2 = a.page.context.new_page(); p2.goto(a.base + T.FAMILYP); p2.wait_for_function("typeof fh === 'function' && typeof hlLoad === 'function'")
    p2.evaluate("w => { localStorage.setItem('familyhub.wait.v1', w); hlLoad(); 0; }", json.dumps(W)); p2.wait_for_function("typeof hlOn === 'function'", timeout=15000); p2.wait_for_timeout(400); a.page.wait_for_timeout(400)
    check("the other window took them in: this one has them too, once", sum(x[0] == "Apples" for x in list_of(a)) == 1 and sum(x[0] == "Apples" for x in p2.evaluate(LIST)) == 1, (list_of(a), p2.evaluate(LIST)))
    a.js("fh().lists[0].items.push({ id: 'n1', text: 'Tape', by: 'm1', done: false }); save(); 0"); R = json.loads(raw(a, "familyhub.v1"))["fh"]["lists"]; check("...and a change made here doesn't lose them", "Apples" in json.dumps(R) and "Tape" in json.dumps(R))
    p2.evaluate("() => { hlLoad(); 0; }"); p2.wait_for_timeout(200); p2.close(); check("...still once", json.dumps(json.loads(raw(a, "familyhub.v1"))["fh"]["lists"]).count("Apples") == 1); a.close()
    print("\n-- The first time ever: the window that was open had never loaded the links file")
    a = phone(b, base, T.FAMILYP, FAM, {}, wait=False); check("not loaded", not a.js("typeof hlPickup === 'function'")); p2 = a.page.context.new_page(); p2.goto(a.base + T.FAMILYP); p2.wait_for_function("typeof fh === 'function' && typeof hlLoad === 'function'")
    p2.evaluate("w => { localStorage.setItem('familyhub.wait.v1', w); hlLoad(); 0; }", json.dumps(W)); p2.wait_for_function("typeof hlOn === 'function'", timeout=15000); p2.wait_for_timeout(300); p2.close()
    a.js("S.updatedAt = new Date().toISOString(); saveLocal(); hlLoad(); 0"); a.page.wait_for_function("typeof hlOn === 'function'", timeout=15000); a.page.wait_for_timeout(300)
    check("it had saved over them: they're back, once", sum(x[0] == "Apples" for x in list_of(a)) == 1 and raw(a, "familyhub.v1").count("Apples") == 1, list_of(a)); a.close()
    a = phone(b, base, T.FAMILYP, FAM, {"familyhub.wait.v1": {"items": []}}); a.js("([g, r]) => { HL_SEEN.clear(); localStorage.setItem('familyhub.wait.v1', JSON.stringify({ items: [], got: [{ id: 'zz1', t: 'Pears', at: Date.now() + 50 }] })); S.updatedAt = '2099-01-01T00:00:00.000Z'; saveLocal(); hlPickup(); hlPickup(); 0; }", [0, 0])
    check("one this window had already saved over is put back, once", sum(x[0] == "Pears" for x in list_of(a)) == 1 and "Pears" in raw(a, "familyhub.v1"), list_of(a))
    a.js("const X = fh().lists.find(l => l.name === 'Grocery'); X.items = X.items.filter(i => i.text !== 'Pears'); save(); hlPickup(); 0"); check("...and when it's taken off, it stays off", not any(x[0] == "Pears" for x in list_of(a)), list_of(a)); a.close()
    print("\n-- Two amounts of one food, and Family Hub with its switch off")
    a = phone(b, base, COOKP, {**COOK, "ck": {**COOK["ck"], "groc": groc("1 lb ground beef", "2 lb ground beef", "1 LB ground beef", "Cheese, cheddar", "Cheese, parmesan", "x" * 30 + " " + "y" * 60)}}, {"familyhub.v1": FAM}, {"gfam": 1}); a.js("showCk('groc'); 0"); a.page.click("#ckSheet [data-hlsend=gfam]"); a.page.wait_for_timeout(150); go(a, T.FAMILYP); a.page.wait_for_timeout(300); L = [x[0] for x in list_of(a)]
    check("both amounts and both cheeses arrive, the repeated line once, a long one ends in …", L[2:] == ["1 lb ground beef", "2 lb ground beef", "Cheese, cheddar", "Cheese, parmesan", "x" * 30 + "…"], L); a.close()
    a = phone(b, base, COOKP, COOK, {"familyhub.v1": {**FAM, "family": False}, "familyhub.wait.v1": W}, {"gfam": 1}); a.js("showCk('groc'); 0"); a.page.wait_for_timeout(150); t = a.page.inner_text("#ckSheet")
    check("no button, and what waits says why", not shown(a, "#ckSheet [data-hlsend]") and "Family Hub can't take it now: check its ⚙ → Hub family" in t, t[:500]); a.close()
    print("\n-- The same thing to buy")
    a = phone(b, base, COOKP, COOK, {"familyhub.v1": FAM}, {"gfam": 1})
    same = [("2 cups all-purpose flour, sifted", "All purpose flour"), ("1/2 cup milk", "Milk"), ("½ cup (4 oz) milk", "milk"), ("3 large eggs", "egg"), ("2 (14 oz) cans tomatoes", "1 can tomatoes"), ("1 bunch fresh basil", "Fresh basil"), ("Onions, finely chopped, divided", "2 onions"), ("1 tsp cloves", "Cloves"), ("Butter (softened)", "butter"), ("100g cherries", "cherry"), ("Asparagus", "asparagus")]
    other = [("Milk", "Coconut milk"), ("Ground beef", "Beef broth"), ("Peanut butter", "Butter"), ("2 lemons", "Lemonade"), ("Can opener", "Letter opener"), ("Cheese, cheddar", "Cheese, parmesan"), ("Beans, black", "Beans, kidney"), ("Pepper, red bell", "Pepper, black"), ("Milk (almond)", "Milk (whole)"), ("1 (14 oz) can, diced tomatoes", "1 can, chickpeas"), ("1 can tomatoes", "Tomatoes"), ("Fresh basil", "Dried basil"), ("Large trash bags", "Small trash bags"), ("Quart bags", "Gallon bags"), ("Paper plates, large", "Paper plates, small")]
    r = a.js("L => L.map(([x, y]) => hlFood(x) === hlFood(y))", same + other); check("amounts, units and plurals don't matter; a different thing is a different thing", r == [True] * len(same) + [False] * len(other), list(zip(same + other, r))); a.close()
    a = phone(b, base, COOKP, {**COOK, "ck": {**COOK["ck"], "groc": []}}, {"familyhub.v1": FAM}); check("an empty list: nothing to ask yet", "Family Hub is on this phone" not in home(a)); a.close()
    a = phone(b, base, COOKP, COOK, {"familyhub.v1": FAM, "familyhub.wait.v1": W, "dayhub.wait.v1": W}, {"gfam": 1}); a.js("eraseAll(); eraseAll(); 0")
    check("Erase everything in Cooking Hub takes the waiting items too", raw(a, "familyhub.wait.v1") is None and raw(a, "dayhub.wait.v1") is None and raw(a, "familyhub.v1") is not None); a.close()


MSEED = {"mh": {"setup": "2026-09-01", "accounts": [{"id": "a1", "kind": "checking", "name": "Everyday Checking", "bal": 2140, "at": "2026-10-19"}], "tx": []}}
def t_share(b, base):
    print("\n-- A shared family (the fake server of test_family_sync.py), Family Hub open in two windows of one phone")
    import test_family_sync as FS
    fake = FS.Fake(); a = FS.phone(b, base, fake, "uidA", name="Sam"); ok = lambda p, e, ms=9000: FS.until(p, e, ms)
    a.js("(() => { fh().lists.find(l => l.icon === '🛒').items.push({ id: 'p1', text: 'Potato', by: fhMe().id, done: false, at: 1 }); save(); })()"); a.js("showFh('share')"); a.page.click("#fhSheet [data-fhson]")
    check("sharing is on", ok(a, "FHS && FHS_STATE === 'ok'")); plan = f"families/{a.js('FHS.fid')}/all/plan"; on = lambda: json.dumps(fake.docs.get(plan, {}).get("r", {})); gid = a.js("fh().lists.find(l => l.icon === '🛒').id")
    it = lambda p: p.evaluate("fh().lists.find(l => l.icon === '🛒').items.map(i => i.text)")
    def second():
        p = a.ctx.new_page(); p.goto(base + T.FAMILYP); p.wait_for_function("typeof FHS !== 'undefined' && FHS && FHS_STATE === 'ok'", timeout=9000); return p
    far = lambda k, text: fake.docs[plan]["r"].update({f"it~{gid}|{k}": {"id": k, "text": text, "by": "jen", "done": False, "at": 2}}) or fake._bump(plan)
    send = lambda p, *w: p.evaluate("w => { localStorage.setItem('familyhub.wait.v1', JSON.stringify({ v: 1, at: new Date().toISOString(), items: w.map(t => ({ t })) })); hlLoad(); }", list(w))
    p2 = second(); p2.evaluate("fhsStopListening()")                          # the other window went quiet: it misses what comes from another phone
    far("e1", "Eggs"); check("another phone adds eggs: this window has them, the quiet one doesn't", ok(a, "fh().lists.find(l => l.icon === '🛒').items.some(i => i.text === 'Eggs')") and "Eggs" not in it(p2), it(p2))
    p2.evaluate("S.notes = [{ id: 'n1', text: 'A note from the other window' }]; saveLocal(); 0"); p2.wait_for_timeout(50); p2.evaluate("S.updatedAt = new Date().toISOString(); saveLocal(); 0"); raw0 = raw(a, "familyhub.v1"); check("...and the quiet one saved last", "other window" in raw0 and "Eggs" not in raw0)
    send(a.page, "Apples"); a.page.wait_for_function("typeof hlOn === 'function'", timeout=15000); a.page.wait_for_timeout(400)
    check("the groceries wait for the window that saved last: this one swaps nothing", "Apples" not in it(a.page) and waits(a, "familyhub.wait.v1") == ["Apples"] and "Eggs" in it(a.page) and "other window" in raw(a, "familyhub.v1"), it(a.page))
    p2.evaluate("hlLoad(); 0"); p2.wait_for_function("typeof hlOn === 'function'", timeout=15000); p2.wait_for_timeout(300); check("...that window takes them in when it's looked at, and its note is kept", "Apples" in it(p2) and waits(a, "familyhub.wait.v1") == [] and "other window" in raw(a, "familyhub.v1"), it(p2))
    p2.evaluate("fhsListen(); 0"); check("...and they reach this one", ok(a, "fh().lists.find(l => l.icon === '🛒').items.some(i => i.text === 'Apples')"), it(a.page)); a.page.wait_for_timeout(1500); L = it(a.page)
    check("the eggs stay, here and for the whole family, each thing once", sorted(L) == ["Apples", "Eggs", "Potato"] and all(x in on() for x in L), (L, on()))
    p2.close(); a.js("(() => { const L = fh().lists.find(l => l.icon === '🛒'); L.items = L.items.filter(i => i.text !== 'Potato'); save(); })()"); a.page.wait_for_timeout(1500); check("taking one off still takes it off for everybody", "Potato" not in on() and "Apples" in on(), on())
    fake.docs[plan]["r"].pop(f"it~{gid}|e1"); fake._bump(plan); check("...and one another phone takes off goes here too", ok(a, "!fh().lists.find(l => l.icon === '🛒').items.some(i => i.text === 'Eggs')") and "Eggs" not in on(), it(a.page))
    print("\n-- ...and when the other window is gone")
    p2 = second(); p2.evaluate("fhsStopListening()"); p2.evaluate("S.updatedAt = new Date(Date.now() + 1000).toISOString(); saveLocal(); 0"); p2.close(); send(a.page, "Pears"); a.page.wait_for_timeout(300)
    check("the groceries wait", "Pears" not in it(a.page) and waits(a, "familyhub.wait.v1") == ["Pears"], it(a.page)); a.page.wait_for_timeout(1200)
    a.js("fh().lists.find(l => l.icon === '🛒').items.push({ id: 's1', text: 'Soap', by: fhMe().id, done: false, at: Date.now() }); save(); hlLoad(); 0")
    check("...until something is saved here: then they join", ok(a, "fh().lists.find(l => l.icon === '🛒').items.some(i => i.text === 'Pears')"), it(a.page)); a.page.wait_for_timeout(1500); L = it(a.page)
    check("nothing went missing, here or for the family", sorted(L) == ["Apples", "Pears", "Soap"] and all(x in on() for x in L), (L, on()))
    print("\n-- ...and two windows that read the waiting list at the same moment")
    ids = a.js("(() => { const w = JSON.stringify({ v: 1, at: new Date().toISOString(), items: [{ t: 'Corn' }, { t: 'Peas' }] }), one = () => { localStorage.setItem('familyhub.wait.v1', w); hlPickup(); const L = fh().lists.find(l => l.icon === '🛒'), x = L.items.filter(i => /Corn|Peas/.test(i.text)).map(i => i.id); L.items = L.items.filter(i => !/Corn|Peas/.test(i.text)); return x; }; return [one(), one()]; })()")
    check("give the items the same ids, so the family has each once", len(set(ids[0])) == 2 and ids[0] == ids[1], ids)
    a.js("(() => { HL_SEEN.clear(); localStorage.setItem('familyhub.wait.v1', JSON.stringify({ v: 1, items: [], got: [{ id: 'gx1', t: 'Bought already', at: Date.now() }] })); hlPickup(); })()")
    check("one that was bought and cleared in the meantime doesn't come back", "Bought already" not in it(a.page) and len(it(a.page)) == 3, it(a.page))
    a.js("fhsStopListening(); 0"); a.ctx.close()


def t_worth(b, base):
    print("\n-- Money Hub: what the collection is worth, on its own line")
    a = phone(b, base, T.MONEYP, MSEED, {"collectionhub.v1": COLL}); t = home(a); tot = "JSON.stringify([cashNow(), netWorth(), monthTotals('2026-10'), mvForecast('2026-10-20', 60, {}).pts.map(p => p.bal)])"; was = a.js(tot)
    check("the costs are asked about first, the worth after that", "Show what you've paid for your pieces here?" in t and "what your pieces are worth" not in t, t[:400])
    a.page.click('[data-hlset="mcoll:0"]'); a.page.wait_for_timeout(150); t = home(a); check("...then this one", "Show what your pieces are worth on the Accounts page?" in t and "never added to your cash or net worth" in t, t[:400])
    a.page.click('[data-hlset="mworth:1"]'); a.page.wait_for_timeout(150); a.js("showMh('accounts'); 0"); a.page.wait_for_timeout(200); t = a.page.inner_text("#mhSheet .hl-worth")
    check("the last value of each piece, the middle of its range, not the sold one", "$150.50" in t and "2 of 3 pieces valued" in t and "Oct 1 to Oct 11" in t, t)
    top = a.page.inner_text("#mhSheet .mv-tiles3"); check("it says it's an estimate, and no number of Money Hub moves", "isn't in your cash or your net worth" in t and a.js(tot) == was and "2,140" in top and "2,290" not in top, top)
    check("not for the AI", "150.5" not in str(a.js("aiContext()")))
    check("with amounts hidden it's hidden too", "150.50" not in a.js("(() => { const keep = S.mh.hide; S.mh.hide = true; const on = mvHidden(), h = hlWorthHtml(); S.mh.hide = keep; return on ? h : 'no eye: ' + String(mvHidden); })()") and a.js("(() => { S.mh.hide = true; const r = mvHidden(); S.mh.hide = false; return r; })()"), a.js("String(mvHidden)"))
    a.close()
    a = phone(b, base, T.MONEYP, MSEED, {"collectionhub.v1": {"cl": {"setup": True, "items": {"a": {"t": "No value", "cost": 5}}}}}, {"mcoll": 1}); check("nothing valued yet: no question", "pieces are worth" not in home(a)); a.close()


def t_uni(b, base):
    print("\n-- Hub Universe: three more planets")
    rec = {"pethub.v1": PET, "cookinghub.v1": COOK, "collectionhub.v1": COLL, "dayhub.v1": DAY}; a = phone(b, base, UNI, {}, rec); t = home(a); keep = {k: raw(a, k) for k in rec}
    check("each is asked about; they stay faint until a Yes", t.count("Show it as a planet?") == 3 and "Pet Hub" in a.page.inner_text(".uni-soon") and not shown(a, '[data-uniplanet="pet"]'), t[:500])
    for x in ("upet", "ucook", "ucoll"): a.page.click(f'[data-hlset="{x}:1"]'); a.page.wait_for_timeout(150)
    t = home(a); check("three planets in an orbit of their own, and the faint list is gone", all(shown(a, f'[data-uniplanet="{x}"]') for x in ("pet", "cooking", "collection")) and "HOME LIFE" in t and not shown(a, ".uni-soon"), t[:500])
    H = {h["id"]: h for h in a.js("uniScan().map(h => ({ ...h }))")}
    check("Pet Hub: the overdue shot, the vet visit, the birthday; not the pet that passed", [(i["text"], i["late"]) for i in H["pet"]["items"]] == [("Rex: Rabies", True), ("Rex: vet visit", False), ("Rex's birthday", False)] and H["pet"]["val"] == "1 overdue", H["pet"])
    check("Cooking Hub: dinner's planned, what to use up", H["cooking"]["val"] == "dinner set" and [(i["text"], i["late"]) for i in H["cooking"]["items"]] == [("Use up: Yogurt", True), ("Use up: Milk", False)], H["cooking"])
    check("Collection Hub: pieces, worth, not valued yet", H["collection"]["val"] == "3 pieces" and all(x in H["collection"]["branches"] for x in (["📈", "Worth, est.", "$151"], ["❔", "Not valued", "1"], ["👀", "Watching", "1"])), H["collection"])
    check("no recipe is ever named, no chip number", "Stew" not in a.page.content() and "CHIPSECRET" not in a.page.content())
    check("what's due is in Needs you, with its Hub", "Rex: Rabies" in t and "Use up: Yogurt" in t and "Pet Hub · " in t, t[-900:])
    a.page.click('[data-uniplanet="cooking"]'); a.page.wait_for_timeout(200); s = a.page.inner_text("#uniSheet"); check("a planet's own page opens", "Cooking Hub" in s and "Use up: Milk" in s and "Open Cooking Hub" in s, s); a.js("hidePlanet(); 0")
    cal = json.dumps(a.js("bxItems(today(), addDays(today(), 30))"), ensure_ascii=False); check("its calendar shows the vet visit", "Rex: vet visit" in cal and "GONESHOT" not in cal, cal[:400])
    check("those Hubs' records weren't touched", {k: raw(a, k) for k in rec} == keep)
    a.js("hlSet('upet', false); 0"); a.page.wait_for_timeout(100)
    check("one switched off: it's faint again, the others stay", not shown(a, '[data-uniplanet="pet"]') and "Pet Hub" in a.page.inner_text(".uni-soon") and shown(a, '[data-uniplanet="cooking"]'), home(a)[:200]); a.close()


ONALL = {"car": 1, "ptrip": 1, "pcruise": 1, "gfam": 1, "gday": 1, "mworth": 1, "mcoll": 0, "upet": 1, "ucook": 1, "ucoll": 1}
CASES = [(T.TRIP, {"trips": [road()]}, {"autohub.v1": AUTO}, "[data-hlcard=car]"), (PETP, PET, {"triphub.v1": AWAY}, "[data-hlcard=sit]"),
         (UNI, {}, {"pethub.v1": PET, "cookinghub.v1": COOK, "collectionhub.v1": COLL}, '[data-uniplanet="pet"]')]
def t_off(b, base):
    print("\n-- Hub family off, and the Play apps")
    for path, own, rec, sel in CASES:
        a = phone(b, base, path, {**own, "family": False}, rec, ONALL, wait=False); a.page.wait_for_timeout(400); check(f"{STORE[path]}: Hub family off shows nothing", not shown(a, sel) and not shown(a, ".hl-ask")); a.close()
        a = phone(b, base, path, own, rec, None, wait=False, play=True); a.page.wait_for_timeout(500); t = home(a); a.js("openSettings(); 0"); a.page.wait_for_timeout(150)
        check(f"{STORE[path]}: the Play app offers nothing", not shown(a, sel) and "is on this phone" not in t and not shown(a, "#famBox [data-hllink]"), t[:300]); a.close()
    a = phone(b, base, COOKP, {**COOK, "family": False}, {"familyhub.v1": FAM}, ONALL, wait=False); a.js("showCk('groc'); 0"); a.page.wait_for_timeout(200); check("Cooking Hub with Hub family off: no button", not shown(a, "#ckSheet [data-hlsend]")); a.close()
    print("\n-- Settings: a switch for each, in plain words")
    for path, own, rec, words in [(T.TRIP, {"trips": [road()]}, {"autohub.v1": AUTO}, "Auto Hub: what's due on your car before a road trip"), (PETP, PET, {"triphub.v1": AWAY}, "Trip Hub: offer the sitter sheet before a trip"),
                                  (COOKP, COOK, {"familyhub.v1": FAM}, "Family Hub: a button that adds groceries"), (UNI, {}, {"pethub.v1": PET}, "Pet Hub: a planet here"), (T.MONEYP, MSEED, {"collectionhub.v1": COLL}, "Collection Hub: what your pieces are worth")]:
        a = phone(b, base, path, own, rec); a.js("openSettings(); 0"); a.page.wait_for_timeout(200); t = a.page.inner_text("#famBox"); check(f"{STORE[path]}", words in t and ("Nothing is added until you tap" in t if path == COOKP else "never changes them" in t), t); a.close()


X = "<img src=x onerror=window._x=1>"
BAD = ["null", "[]", "7", '"x"', "{", json.dumps({k: 7 for k in ("garage", "trips", "pt", "ck", "cl", "fh", "lists")}), json.dumps({
    "garage": {"cars": [None, 7, {"services": 7, "papers": [{"expires": ["2026-11-07"], "kind": "constructor"}, {"expires": "2026-11-06", "kind": "__proto__", "name": X}], "odo": [{"date": 7}], "miles": "x"}, {"nick": X, "services": [{"kind": "oil", "date": 7}]}]},
    "trips": [None, {"id": {}, "start": "2026-11-05", "end": "2026-11-09", "name": {"a": 1}}, {"id": X, "start": "2026-11-05", "end": "2026-11-09", "name": X}],
    "pt": {"setup": True, "pets": [None, {"id": "p", "name": X}, {"id": "q", "name": {"a": 1}}], "shots": [{"pet": "p", "due": "2026-10-21", "name": "<b id=inj>x</b>"}, {"pet": "p", "due": 7}], "visits": [{"pet": "p", "date": "2026-10-21", "time": ["10:00"], "vet": {}}]},
    "ck": {"setup": True, "week": {"2026-10-20": 7, "x": 1}, "pantry": [{"name": "<b id=inj>x</b>", "exp": "2026-10-21"}, None, 7], "groc": 7, "mine": "x"},
    "cl": {"setup": True, "items": {"a": {"t": "<b id=inj>x</b>", "vals": [{"d": "2026-10-01", "lo": "1e999", "hi": -4}, {"d": "2026-10-02", "lo": "$1,200", "hi": None}]}, "b": None, "c": {"t": {"x": 1}, "vals": 7}}, "watch": 7}, "fh": {"setup": True}})]
WAITS = ["null", "7", "{", '{"items":7}', '{"items":[null,7,{"t":7},{"t":{"a":1}},{"t":"<b id=inj>Pears</b>"},{"t":"   "}]}', json.dumps({"items": [{"t": f"Thing {i} " + "x" * 200} for i in range(400)]})]
DRAW = "(() => { try { render(); if (MODE === 'cooking') showCk('groc'); if (MODE === 'money') showMh('accounts'); openSettings(); document.getElementById('sheet').classList.add('hidden'); return ''; } catch (e) { return String(e.stack || e); } })()"
def t_crafted(b, base):
    print("\n-- Records that are broken or made to break things")
    keys = ["autohub.v1", "triphub.v1", "cruisehub.v1", "pethub.v1", "cookinghub.v1", "collectionhub.v1", "familyhub.v1", "dayhub.v1"]
    for path, own in [(T.TRIP, {"trips": [road()]}), (PETP, PET), (COOKP, COOK), (UNI, {}), (T.MONEYP, MSEED)]:
        rest = [k for k in keys if k != STORE[path]]; a = phone(b, base, path, own, {k: {} for k in rest}, ONALL); bad = []
        for i, r in enumerate(BAD):
            a.js("([ks, r]) => { ks.forEach(k => localStorage.setItem(k, r)); hlFresh(); 0; }", [rest, r]); e = a.js(DRAW); a.page.wait_for_timeout(60)
            if e or a.js("!!window._x || !!document.getElementById('inj')") or not a.js("document.getElementById('cards').children.length"): bad.append((i, e[:300]))
        check(f"{STORE[path]}: it still draws, and nothing in them runs", not bad, bad)
        if path == T.MONEYP: check("...a price typed as $1,200 counts, a nonsense one doesn't", a.js("hlWorthNow().sum") == 1200, a.js("hlWorthNow()"))
        a.close()
    for r in WAITS:
        a = phone(b, base, T.FAMILYP, FAM, {}, wait=False); a.js("r => localStorage.setItem('familyhub.wait.v1', r)", r); go(a, T.FAMILYP, False); a.page.wait_for_timeout(350); a.js("showFh('lists'); 0"); L = list_of(a)
        check(f"a waiting list of {r[:26]}: at most 100 short items join, nothing in them runs", 2 <= len(L) <= 102 and all(len(x[0]) <= 60 for x in L) and not shown(a, "#inj"), (len(L), L[-1])); a.close()


def t_fit(b, base):
    print("\n-- It fits")
    for path, own, rec, sel in CASES + [(COOKP, COOK, {"familyhub.v1": FAM, "dayhub.v1": DAY}, "#ckSheet .hl-groc"), (T.MONEYP, MSEED, {"collectionhub.v1": COLL}, "#mhSheet .hl-worth")]:
        for w, look in ((320, "classic"), (360, "tiles"), (412, "tiles")):
            a = phone(b, base, path, own, rec, ONALL, width=w, look=look)
            if path == COOKP: a.js("showCk('groc'); 0")
            if path == T.MONEYP: a.js("showMh('accounts'); 0")
            a.page.wait_for_timeout(200); box = sel if path != UNI else ".uni-group"
            bad = a.js("s => [...document.querySelectorAll(s + ', ' + s + ' *')].filter(x => { const r = x.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).map(x => String(x.className || x.tagName)).slice(0, 5)", box)
            low = a.js("s => [...document.querySelectorAll(s + ' a, ' + s + ' button')].filter(x => x.getBoundingClientRect().height < 38).map(x => x.textContent.slice(0, 30)).slice(0, 5)", box)
            check(f"{STORE[path]} {look} {w}", shown(a, sel) and not bad and not low, (shown(a, sel), bad, low)); a.close()

    print("\n-- Hub Universe's title, its count and the Share button never touch (12/13)")
    row = """() => { const T = document.querySelector('.uni-top'), b = [...T.children].map(x => { const r = document.createRange(); r.selectNodeContents(x); const q = x.matches('button') ? x.getBoundingClientRect() : r.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; }), t = T.getBoundingClientRect();
      const gap = (p, q) => Math.max(q[0] - p[2], p[0] - q[2], q[1] - p[3], p[1] - q[3]); return { title: gap(b[0], b[2]), count: gap(b[1], b[2]), lines: gap(b[0], b[1]), inside: b.every(q => q[0] >= t.left - 1 && q[2] <= t.right + 1), oneLine: T.children[0].getClientRects().length === 1 }; }"""
    for w in (320, 360, 390, 412):
        for big in (False, True):
            a = phone(b, base, UNI, {"simple": big} if big else {}, {}, width=w, wait=False); a.js("big => document.body.classList.toggle('simple', big)", big); a.page.wait_for_timeout(80); r = a.js(row)
            check(f"{w} px{', big letters' if big else ''}: 8 px or more on both sides of the button", r["title"] >= 8 and r["count"] >= 8 and r["lines"] >= 0 and r["inside"] and r["oneLine"], r)
            t = a.js("""() => { const q = s => document.querySelector(s), n = document.createRange(); n.selectNodeContents(q('.hero-top .brand')); const R = [...q('.hero-btns').children].filter(x => x.offsetWidth).map(x => x.getBoundingClientRect());
              return { gap: Math.round(R[0].left - n.getBoundingClientRect().right), right: Math.round(innerWidth - R[R.length - 1].right), small: Math.min(...R.map(x => Math.min(x.width, x.height))), n: R.length }; }""")
            check(f"{w} px{', big letters' if big else ''}: the top row: the name clear of the buttons, every button whole", t["gap"] >= 6 and t["right"] >= 8 and t["small"] >= 40 and t["n"] >= 3, t); a.close()


SECTIONS = {"car": t_car, "sit": t_sit, "groc": t_groc, "share": t_share, "worth": t_worth, "uni": t_uni, "off": t_off, "crafted": t_crafted, "fit": t_fit}
def main():
    srv, base = T.serve(); want = sys.argv[1:] or list(SECTIONS)
    with sync_playwright() as p:
        b = p.chromium.launch()
        for s in want:
            try: SECTIONS[s](b, base)
            except Exception as e: check(f"section {s} ran to its end", False, e)
        b.close()
    srv.shutdown()
    errs = [e for e in T.ERRORS if "ERR_FAILED" not in e]
    check("no page errors anywhere", not errs, errs[:5])
    print(f"\n{OK} passed, {FAIL} failed"); sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
