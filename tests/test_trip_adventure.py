"""
SAVE AS: test_trip_adventure.py   LOCATION: C:/MarvelApps/dayhub/tests/test_trip_adventure.py

TRIP HUB "MY ADVENTURE" (Day Hub 2.06; Scott 12/11 "Yes, build them", the no-cost list in
docs/hub_improvement/new_looks_2026-11-25/TRIP_DESIGN_VS_BUILT_2026-12-11.md):
the header bell, "by Marvel Corp" and Plan · Discover · Explore · Save; the round countdown with Days / Hours / Minutes and who's going on My
Trip; the heart and the Favorites screen; Search over the user's own trips, bookings, drives, ideas, lists and notes; My Itinerary at a Glance;
My Trip Planner; Explore Destinations opening the trip form with the place filled in; the Night look as a pick (More, Settings -> Display,
?look=night) with the day look still the default; junk and crafted words; no shop or Pro words in the Play app; narrow phones; no page errors.

RUN:   python tests/test_trip_adventure.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
import test_trip_tiles as TT
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}")
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}")

trip, tap, cards, shown, title, home = TT.trip, TT.tap, TT.cards, TT.shown, TT.title, TT.home
EXTRA = """(() => { const tr = curTrip(); tr.total = 2400; tr.payments = [{ id: 'p1', amt: 900, day: '2026-09-01' }];
  tr.wish = [{ id: 'w1', title: 'Sunrise hike', mins: 120, where: 'Eagle Peak' }, { id: 'w2', title: 'Hot springs', mins: 90, where: '' }];
  tr.drives = [{ id: 'dv1', day: '2026-10-13', from: 'Ridgeline Lodge', to: 'Eagle Peak', t: '08:00', miles: 64, mins: 80 }];
  ensureLists(tr); tr.lists.packing.forEach((i, n) => { i.done = n < 3; }); save(); render(); })()"""
def go(a, sc): a.js(f"TT_SCREEN = {sc!r}; TT_FROM = null; render(); window.scrollTo(0, 0); 0"); a.page.wait_for_timeout(150)
SHOP = re.compile(r"(\bshop\b|\bcart\b|\bbuy\b|\bdeals?\b|\baffiliate|\bin stock\b|\bPro\b|\bprice|\btrial\b|\bWhop\b|\bupgrade to\b|\bbook now\b)", re.I)


def test_header(b, base):
    print("\n-- The header: by Marvel Corp, his four words, the bell")
    a = trip(b, base)
    top = a.page.inner_text(".tt-hero .tt-top") + " | " + a.page.inner_text(".tt-hero .tt-tag")
    check("'by Marvel Corp' under the name and 'Plan · Discover · Explore · Save' under it", "BY MARVEL CORP" in top.upper() and "Plan · Discover · Explore · Save" in top, top)
    n0 = a.js("ttBellCount()")
    a.js("S.work.shifts.push({ id: 'sx', day: today(), start: '13:00', end: '17:00', brk: 0 }); save(); render(); 0"); a.page.wait_for_timeout(150)
    lab = a.js("document.querySelector('.tt-hero .tt-bell').getAttribute('aria-label')")
    check("the bell counts what's due in the next day, with a dot", a.js("ttBellCount()") == n0 + 1 and lab == f"Reminders, {n0 + 1} in the next day" and a.js("!!document.querySelector('.tt-hero .tt-belldot')"), (n0, lab))
    tap(a, ".tt-hero .tt-bell")
    check("the bell opens Reminders", shown(a, "#sheet") and a.js("!!document.getElementById('remindBox')"))
    a.js("closeSettings(); shellGo('plan')"); a.page.wait_for_timeout(150)
    check("the other tabs' bar has the bell too, and no tagline", a.js("!!document.querySelector('.tt-band .tt-bell')") and not a.js("!!document.querySelector('.tt-band .tt-tag')"))
    a.ctx.close()


def test_card(b, base):
    print("\n-- My Trip: the round countdown, Days / Hours / Minutes, who's going, the heart")
    a = trip(b, base)
    dial = a.js("document.querySelector('.tt-stage .tt-dial').getAttribute('aria-label')")
    check("the round countdown: 21 days to go", dial == "21 Days to go" and "21" in a.page.inner_text(".tt-dial"), dial)
    cd = a.js("[...document.querySelectorAll('.tt-cd b')].map(x => +x.textContent)")
    check("Days / Hours / Minutes to the leave time on day 1 (6:35 AM Oct 12, from 9:00 AM Sep 21)", cd[:2] == [20, 21] and 30 <= cd[2] <= 35, cd)
    check("...and it says what it counts to", "till you leave · 6:35 AM" in a.page.inner_text(".tt-cd em"))
    a.page.clock.run_for("00:10:00"); a.page.wait_for_timeout(200)
    cd2 = a.js("[...document.querySelectorAll('.tt-cd b')].map(x => +x.textContent)")
    check("the minutes move on with the clock (the app's own once-a-minute redraw)", cd2[:2] == [20, 21] and cd2[2] < cd[2], (cd, cd2))
    check("who's going: the Split the Cost names", "3 travelers (Alex, Blair & Casey)" in a.page.inner_text(".tt-who"))
    a.js("(() => { const tr = curTrip(); tr.split.people = ['Ann', 'Bo', 'Cy', 'Di', 'Ed', 'Flo']; save(); render(); })()"); a.page.wait_for_timeout(100)
    check("six names: four shown and + 2", "6 travelers (Ann, Bo, Cy, Di + 2)" in a.page.inner_text(".tt-who"), a.page.inner_text(".tt-who"))
    a.js("(() => { const tr = curTrip(); tr.split.people = []; tr.travelers = 2; save(); render(); })()"); a.page.wait_for_timeout(100)
    check("no names: the number on the trip", a.page.inner_text(".tt-who").strip() == "2 travelers")
    a.js("(() => { const tr = curTrip(); tr.travelers = ''; save(); render(); })()"); a.page.wait_for_timeout(100)
    check("nobody saved: no line", not a.js("!!document.querySelector('.tt-who')"))
    a.js("(() => { curTrip().bookings.forEach(b => { delete b.leave; }); save(); render(); })()"); a.page.wait_for_timeout(100)
    check("no leave time: to the first booking on day 1 (the 7:10 AM flight)", "till ✈️ 7:10 AM" in a.page.inner_text(".tt-cd em"), a.page.inner_text(".tt-cd em"))
    a.js("(() => { curTrip().bookings = []; save(); render(); })()"); a.page.wait_for_timeout(100)
    check("no bookings: to the start of day 1", "till Oct 12" in a.page.inner_text(".tt-cd em") and a.js("+document.querySelector('.tt-cd b').textContent") == 20)
    h = ".tt-stage > .tt-heart"
    check("a heart on the card, not pressed", a.js(f"document.querySelector('{h}').getAttribute('aria-pressed')") == "false")
    tap(a, h)
    check("tap: the trip is saved to Favorites", a.js("curTrip().fav") is True and a.js(f"document.querySelector('{h}').getAttribute('aria-pressed')") == "true" and "Saved to Favorites" in a.page.inner_text("#toast"))
    tap(a, h)
    check("again: taken out (nothing left behind)", a.js("'fav' in curTrip()") is False)
    check("the twelve tiles and the Ready bar are as they were", a.js("document.querySelectorAll('.tt-main .tt-tile').length") == 12 and a.js("!!document.querySelector('.tt-stage .tt-ready')"))
    a.ctx.close()
    a = trip(b, base, at="2026-10-14T10:00:00")
    s = a.page.inner_text(".tt-stage")
    check("on the trip: Day 3 of 8 as before, the heart still there, no countdown", "Day 3 of 8" in s and a.js("!!document.querySelector('.tt-stage > .tt-heart')") and not a.js("!!document.querySelector('.tt-cd, .tt-dial')"))
    a.ctx.close()


def test_home_blocks(b, base):
    print("\n-- Home under the tiles: search, My Itinerary at a Glance, My Trip Planner, Explore Destinations")
    a = trip(b, base); a.js(EXTRA); a.page.wait_for_timeout(200)
    order = a.js("[...document.querySelector('.tt-below').children].map(e => e.className.split(' ').filter(c => c.startsWith('tt-'))[0] || e.tagName)")
    check("the big button first, then search, Needs you, the itinerary, the planner, the destinations", order[:2] == ["tt-big-btn", "tt-searchrow"] and order[-3:] == ["tt-glance", "tt-glance", "tt-glance"]
          and a.js("[...document.querySelectorAll('.tt-below .tt-glance')].map(e => e.getAttribute('aria-label'))") == ["My Itinerary at a Glance", "My Trip Planner", "Explore Destinations"], order)
    days = a.js("[...document.querySelectorAll('.tt-itin .tt-itrow')].map(r => r.dataset.tlday)")
    check("the itinerary: the first four days with something on them", days == ["2026-10-12", "2026-10-13", "2026-10-15", "2026-10-19"], days)
    it = a.page.inner_text(".tt-itin")
    check("...each day's first two things, the rest counted", "6:35 AM Leave for SK 204" in it and "7:10 AM" in it and "+3 more" in it and "8:00 AM Drive Ridgeline Lodge" in it and "7:30 PM Trailside Grill" in it, it)
    tap(a, '.tt-itin .tt-itrow[data-tlday="2026-10-13"]')
    check("a day opens that day", shown(a, "#daySheet"))
    TT.close_sheets(a); tap(a, ".tt-itin .tt-glancebtn")
    check("Full itinerary opens the Trip Timeline", title(a) == "Trip Timeline")
    home(a)
    rows = a.js("[...document.querySelectorAll('.tt-plan .tt-planrow')].map(r => r.dataset.plan + (r.classList.contains('done') ? '+' : '-'))")
    check("the planner: paid, hotel, documents, packing (no check-in item on the lists, so no check-in row)", rows == ["paid-", "hotel+", "docs-", "packing-"], rows)
    p = a.page.inner_text(".tt-plan")
    check("...with what's left", "$1,500 left of $2,400" in p and "1 of 4 done" in p and "3 of" in p and "packed" in p, p)
    a.js("(() => { const tr = curTrip(); tr.lists.docs.push({ id: 'ci', text: 'Check in online for the flight', done: true }); save(); render(); })()"); a.page.wait_for_timeout(100)
    check("a check-in item on Documents adds the row, ticked from the list", a.js("(r => r && r.classList.contains('done'))(document.querySelector('.tt-planrow[data-plan=checkin]'))"))
    tap(a, ".tt-planrow[data-plan=hotel]")
    check("Hotel booked opens the hotel", shown(a, "#hotelSheet"))
    TT.close_sheets(a); home(a); tap(a, ".tt-planrow[data-plan=packing]")
    check("Packing list opens Packing", a.js("TAB") == "plan" and a.js("S.tripList") == "packing")
    home(a); tap(a, ".tt-planrow[data-plan=paid]")
    check("Trip paid opens Trip Money", a.js("TAB") == "wallet")
    home(a)
    a.js("(() => { const tr = curTrip(); tr.total = 0; tr.bookings = tr.bookings.filter(b => b.kind !== 'hotel'); save(); render(); })()"); a.page.wait_for_timeout(100)
    a.js("(() => { const tr = curTrip(); window.__ty = tr.type; tr.type = 'cruise'; save(); render(); })()"); a.page.wait_for_timeout(100)
    check("a cruise sleeps on the ship: no Hotel booked row (reviewer 12/11)", a.js("isCruise(curTrip())") and not a.js("!!document.querySelector('.tt-planrow[data-plan=hotel]')"))
    a.js("(() => { const tr = curTrip(); if (window.__ty === undefined) delete tr.type; else tr.type = window.__ty; save(); render(); })()"); a.page.wait_for_timeout(100)
    rows = a.js("[...document.querySelectorAll('.tt-plan .tt-planrow')].map(r => r.dataset.plan + (r.classList.contains('done') ? '+' : '-'))")
    check("no price: no paid row; no hotel: Hotel booked not ticked, it opens Bookings", rows[0] == "hotel-" and "paid-" not in rows and "Not in Bookings yet" in a.page.inner_text(".tt-plan"), rows)
    dest = a.js("[...document.querySelectorAll('.tt-dest .tt-desttile')].map(t => t.textContent + '|' + (t.querySelector('img') || {}).src)")
    check("Explore Destinations: his six, each with a painted picture we already have", [d.split("|")[0] for d in dest] == ["Caribbean", "Mexico", "Alaska", "Europe", "USA Road Trips", "Bahamas"]
          and all(("/cruisehub/art/port_" in d or "/triphub/art/road.webp" in d) for d in dest), dest)
    ok = a.js("Promise.all([...document.querySelectorAll('.tt-desttile img')].map(i => fetch(i.src).then(r => r.ok)))")
    check("...and every picture is really there", all(ok), ok)
    tap(a, '.tt-desttile[data-ttdest="alaska"]')
    check("Alaska opens Enter my trip with the place filled in", shown(a, "#qa") and a.js("document.querySelector('#qaForm [name=tname]').value") == "Alaska trip" and a.js("document.querySelector('#qaForm [name=port]').value") == "Alaska")
    a.page.wait_for_timeout(200)
    check("...the place box ready to type the town over (selected), with a line saying why", a.js("document.activeElement && document.activeElement.name") == "port"
          and a.js("(e => e.selectionStart === 0 && e.selectionEnd === e.value.length)(document.activeElement)") and "town or port in Alaska" in a.page.inner_text("#qaForm .tt-desthint"))
    a.page.fill("#qaForm [name=start]", "2027-06-01"); a.page.fill("#qaForm [name=end]", "2027-06-08"); a.page.click("#qaForm > .btn:last-child"); a.page.wait_for_timeout(250)
    check("...save it and it's a trip", a.js("S.trips.some(t => t.name === 'Alaska trip' && t.port === 'Alaska' && t.start === '2027-06-01')"))
    a.js("closeQA(); S.tripSel = S.trips[0].id; save(); shellGo('home')"); a.page.wait_for_timeout(150)
    tap(a, '.tt-desttile[data-ttdest="usa"]')
    check("USA Road Trips: a road trip, the place left for you", a.js("document.querySelector('#qaForm [name=tname]').value") == "USA road trip" and a.js("document.querySelector('#qaForm [name=port]').value") == "")
    check("...one hint line, not two", a.js("document.querySelectorAll('#qaForm .tt-desthint').length") == 1)
    a.js("closeQA(); S.photo = false; save(); render()"); a.page.wait_for_timeout(150)
    check("Real photo off: the same tiles with no pictures", a.js("document.querySelectorAll('.tt-desttile.noimg').length") == 6 and not a.js("!!document.querySelector('.tt-desttile img')"))
    a.ctx.close()
    a = trip(b, base, at="2026-10-14T10:00:00"); a.js(EXTRA); a.page.wait_for_timeout(150)
    d0 = a.js("document.querySelector('.tt-itin .tt-itrow').dataset.tlday")
    check("on the trip: the itinerary from today on (Oct 14 is empty, so Oct 15 first), no planner", d0 == "2026-10-15" and not a.js("!!document.querySelector('.tt-plan')"), d0)
    a.ctx.close()
    a = trip(b, base, at="2026-10-21T10:00:00"); a.js(EXTRA); a.page.wait_for_timeout(150)
    check("after the trip: neither", not a.js("!!document.querySelector('.tt-itin, .tt-plan')") and a.js("!!document.querySelector('.tt-dest')"))
    a.ctx.close()
    a = T.App(b, base, path=T.TRIP); a.js("localStorage.setItem('triphub.look', 'tiles')")
    a.page.fill('form[data-setup] [name=name]', "Sam"); a.page.fill('form[data-setup] [name=city]', "83702"); a.page.click('form[data-setup] button')
    a.page.wait_for_function("WXDATA && WXDATA.here")
    if a.js("briefOpen()"): a.page.click('[data-brief="go"]')
    a.js("shellGo('home')"); a.page.wait_for_timeout(200)
    check("no trip yet: the ways in, then Explore Destinations", "Add my trip" in cards(a) and a.js("!!document.querySelector('.tt-ways + .tt-dest')"))
    a.ctx.close()


def test_favs(b, base):
    print("\n-- Favorites: saved first, then what can be hearted; each opens where it lives")
    a = trip(b, base); a.js(EXTRA); a.page.wait_for_timeout(150)
    a.js("shellGo('ai')"); a.page.wait_for_timeout(150)
    tap(a, '.tt-more [data-ttgo="favs"]')
    check("More -> Favorites, a full screen", title(a) == "Favorites" and a.js("document.body.dataset.ttscreen") == "favs")
    t = cards(a)
    check("nothing saved yet says how", "Nothing saved yet" in t and "MOUNTAIN WEEK" in t.upper() and "ITS BOOKINGS" in t.upper() and "YOUR IDEAS" in t.upper())
    tap(a, '[data-ttfav$="|h1"]')
    check("heart the lodge: it moves to Saved", a.js("curTrip().bookings.find(b => b.id === 'h1').fav") is True
          and "Ridgeline Lodge" in a.page.inner_text(".tt-favs") and a.js("document.querySelector('.tt-favs [data-ttfav$=\"|h1\"]').getAttribute('aria-pressed')") == "true")
    tap(a, '[data-ttfav$="|w1"]'); tap(a, f'[data-ttfav="t|{a.js("curTrip().id")}"]')
    check("an idea and the trip too: three saved", a.page.inner_text(".tt-favs h4 small") == "3")
    tap(a, '.tt-favs .tt-favopen[data-bkopen="h1"]')
    check("a booking opens its booking", shown(a, "#bookSheet"))
    TT.close_sheets(a)
    tap(a, '.tt-favs .tt-favopen[data-ttgo^="idea:"]')
    check("an idea opens a day's Free Time (where the ideas live)", shown(a, "#daySheet"))
    TT.close_sheets(a); go(a, "favs")
    tap(a, '.tt-favs .tt-favopen[data-ttgo^="trip:"]')
    check("the trip opens its timeline", title(a) == "Trip Timeline")
    a.js("history.back()"); a.page.wait_for_timeout(400)
    check("the phone's back button comes back to Favorites", title(a) == "Favorites")
    tap(a, '.tt-favs [data-ttfav$="|h1"]')
    check("un-heart from Saved", "fav" not in a.js("curTrip().bookings.find(b => b.id === 'h1')"))
    a.js("""(() => { const tr = curTrip(); tr.fav = 'yes'; tr.wish = 'nope'; tr.bookings.push({ kind: 'hotel', a: 'No id' }); save(); render(); })()"""); a.page.wait_for_timeout(150)
    check("junk: a fav that isn't true doesn't count, odd lists and rows without an id are skipped", a.page.inner_text(".tt-favs h4 small") == "0" and "No id" not in cards(a))
    check("...and a heart on an unknown key does nothing", a.js("ttFavFind('b|nope|x')") is None and a.js("ttFavFind('t|' + curTrip().id)") is not None)
    a.ctx.close()


def test_search(b, base):
    print("\n-- Search: the user's own trips, bookings, drives, ideas, lists and notes")
    a = trip(b, base); a.js(EXTRA)
    a.js("""(() => { S.notes = [{ id: 'n1', text: 'Gate code 4471 for the lodge\\nsecond line', updated: Date.now() }];
      const t2 = ensureLists({ id: 'tB', name: 'Beach Week', port: 'Sandy Cove', start: '2027-03-01', end: '2027-03-05', bookings: [], payments: [], spends: [], ports: [], perks: [], lists: newLists('trip') });
      t2.lists.packing.push({ id: 'pz', text: 'Snorkel mask', done: false }); S.trips.push(t2); save(); render(); })()"""); a.page.wait_for_timeout(150)
    check("v2.09: the search row steps back while the Marvel Bar is there", a.js("!!document.querySelector('#mbBar') && !document.querySelector('.tt-searchrow').offsetHeight"))
    a.js("mbWrite({ off: 1 }); render()"); a.page.wait_for_timeout(100)
    tap(a, ".tt-searchrow")
    check("the search row opens Search, the box ready to type in", title(a) == "Search" and a.js("document.activeElement && document.activeElement.matches('input[data-ttsearch]')"))
    check("before typing: what it can find", "Type a place" in cards(a))
    a.page.keyboard.type("lodge"); a.page.wait_for_timeout(150)
    groups = a.js("[...document.querySelectorAll('.tt-sres h5')].map(h => h.textContent)")
    check("'lodge': the booking, the drive and the note", groups == ["Bookings", "Drives", "Notes"], groups)
    check("...the words that matched marked, and the box still being typed in", a.js("document.querySelectorAll('.tt-sres mark').length") >= 3 and a.js("document.activeElement.matches('input[data-ttsearch]')"))
    a.page.fill("input[data-ttsearch]", "htl-77"); a.page.wait_for_timeout(100)
    check("a confirmation number finds its booking", a.js("[...document.querySelectorAll('.tt-srow')].map(r => r.dataset.bkopen)") == ["h1"])
    tap(a, '.tt-srow[data-bkopen="h1"]')
    check("...which opens it", shown(a, "#bookSheet"))
    TT.close_sheets(a)
    a.page.fill("input[data-ttsearch]", "snorkel"); a.page.wait_for_timeout(100)
    r = a.js("(r => r && [r.dataset.tttrip, r.dataset.triplistgo, r.textContent])(document.querySelector('.tt-srow'))")
    check("a list item on the other trip: shown with its list and trip", r and r[0] == "tB" and r[1] == "packing" and "Beach Week" in r[2], r)
    tap(a, ".tt-srow")
    check("...tap: that trip becomes the trip and its Packing opens", a.js("S.tripSel") == "tB" and a.js("TAB") == "plan" and a.js("S.tripList") == "packing")
    go(a, "search"); a.page.fill("input[data-ttsearch]", "sandy"); a.page.wait_for_timeout(100)
    tap(a, '.tt-srow[data-ttgo="trip:tB"]')
    check("a trip opens its timeline", title(a) == "Trip Timeline" and a.js("S.tripSel") == "tB")
    go(a, "search"); a.page.fill("input[data-ttsearch]", "gate code"); a.page.wait_for_timeout(100)
    tap(a, '.tt-srow[data-bx="notes"]')
    check("a note opens Notes", a.js("(s => !!s && !s.classList.contains('hidden') && BX.tool === 'notes')(document.getElementById('bxSheet'))"))
    a.js("bxClose(); 0"); go(a, "search")
    a.page.fill("input[data-ttsearch]", "zzqx"); a.page.wait_for_timeout(100)
    check("nothing found says so", "Nothing found for “zzqx”" in cards(a))
    a.page.fill("input[data-ttsearch]", "e"); a.page.wait_for_timeout(100)
    check("one letter: waits for more", "Type a place" in cards(a))
    x = "<img src=x onerror=window.__pwn=1>"
    a.js(f"(() => {{ curTrip().bookings.push({{ id: 'bx', kind: 'ticket', a: {x!r}, day: '2026-10-13' }}); S.notes.push({{ id: 'n2', text: {x!r} }}); save(); }})()")
    a.page.fill("input[data-ttsearch]", "onerror"); a.page.wait_for_timeout(200)
    check("crafted words show as text, nothing runs", a.js("window.__pwn") is None and not a.js("!!document.querySelector('#cards img[onerror]')") and "onerror" in a.page.inner_text(".tt-sres"))
    a.ctx.close()


def test_night(b, base):
    print("\n-- The Night look: a pick (More, Settings -> Display, ?look=night); the day look stays the default")
    a = trip(b, base, look=None)
    check("a customer, nothing picked: the day look", a.js("ttOn()") and not a.js("document.body.classList.contains('ttn')"))
    a.js("shellGo('ai')"); a.page.wait_for_timeout(150); tap(a, '.tt-more [data-ttgo="look:night"]')
    check("More -> Night Look: navy and gold, kept on this phone", a.js("document.body.classList.contains('ttn')") and a.js("localStorage.getItem('triphub.look')") == "night" and "Night look on this phone" in a.page.inner_text("#toast"))
    home(a)
    bc = a.js("getComputedStyle(document.querySelector('.tt-main .tt-tile')).borderTopColor")
    check("...the tiles get the glowing blue edge", bc.startswith("rgba(96, 182, 255"), bc)
    check("...and More offers the Day Look back", (a.js("shellGo('ai')") or True) and a.js("!!document.querySelector('.tt-more [data-ttgo=\"look:tiles\"]')"))
    a.page.reload(); a.page.wait_for_function("typeof render === 'function'"); a.page.wait_for_timeout(300)
    if a.js("briefOpen()"): a.page.click('[data-brief="go"]')
    check("still Night after a reload", a.js("document.body.classList.contains('ttn')"))
    a.js("openSettings(); 0"); a.page.wait_for_timeout(200)
    chips = a.js("[...document.querySelectorAll('#simpleBox .tt-lookpick .chip')].map(c => c.textContent + (c.getAttribute('aria-pressed') === 'true' ? '*' : ''))")
    check("Settings -> Display: Day, Night (picked), Classic", chips == ["☀️ Day", "🌙 Night*", "🗂️ Classic"], chips)
    a.page.click('#simpleBox .tt-lookpick [data-ttgo="look:tiles"]'); a.page.wait_for_timeout(200)
    check("Day from Settings: the day look, the chips follow", not a.js("document.body.classList.contains('ttn')") and a.js("document.querySelector('#simpleBox [data-ttgo=\"look:tiles\"]').getAttribute('aria-pressed')") == "true")
    a.page.click('#simpleBox .tt-lookpick [data-ttgo="classic"]'); a.page.wait_for_timeout(200)
    check("Classic from Settings: the old screen", not a.js("ttOn()") and a.js("document.querySelector('#simpleBox [data-ttgo=\"classic\"]').getAttribute('aria-pressed')") == "true")
    a.page.click('#simpleBox .tt-lookpick [data-ttgo="look:night"]'); a.page.wait_for_timeout(200)
    check("...and Night from there brings the new look back, at night", a.js("ttOn()") and a.js("document.body.classList.contains('ttn')"))
    a.js("closeSettings(); 0")
    a.page.goto(base + T.TRIP + "?look=day"); a.page.wait_for_function("typeof render === 'function'"); a.page.wait_for_timeout(300)
    check("?look=day: the day look, the address left clean", a.js("ttOn()") and not a.js("document.body.classList.contains('ttn')") and "look=" not in a.js("location.href"))
    a.page.goto(base + T.TRIP + "?look=night"); a.page.wait_for_function("typeof render === 'function'"); a.page.wait_for_timeout(300)
    check("?look=night: Night", a.js("document.body.classList.contains('ttn')"))
    a.js("S.simple = true; save(); render()"); a.page.wait_for_timeout(150)
    check("Simple mode wins, and nothing of the night look is left on it", not a.js("ttOn()") and not a.js("document.body.classList.contains('ttn')"))
    a.ctx.close()


def test_play_and_narrow(b, base):
    print("\n-- The Play app, narrow phones, a tablet")
    a = trip(b, base, path=T.TRIP + "?src=play"); a.js(EXTRA); a.page.wait_for_timeout(150)
    check("the Play app knows it is the Play app", a.js("STORE_MODE") is True)
    seen = [a.page.inner_text(".tt-hero") + a.page.inner_text(".tt-below")]
    for sc in ("favs", "search"):
        go(a, sc); seen.append(cards(a))
    a.page.fill("input[data-ttsearch]", "lodge"); a.page.wait_for_timeout(100); seen.append(cards(a))
    hits = [m.group(0) for t in seen for m in SHOP.finditer(t)]
    check("no shop, cart, deal, Pro, price or trial words on Home, Favorites or Search", not hits, hits[:5])
    a.ctx.close()
    for w, h in ((320, 640), (360, 740), (820, 1180)):
        a = trip(b, base, width=w, height=h); a.js(EXTRA)
        a.js("curTrip().name = 'A really long trip name for the whole family reunion week'; save(); render()")
        wide = []
        for sc in (None, "favs", "search"):
            if sc: go(a, sc)
            else: home(a)
            a.page.wait_for_timeout(100)
            if a.js("document.documentElement.scrollWidth > window.innerWidth + 1"): wide.append(sc or "home")
        check(f"{w}x{h}: nothing runs off the side", not wide, wide)
        home(a); a.js("window.scrollTo(0, 0)")
        r = a.js("(() => { const t = document.querySelector('.tt-hero .tt-top'), bs = [...t.querySelectorAll('button')]; return [Math.round(Math.max(...bs.map(x => x.getBoundingClientRect().right))), Math.round(t.querySelector('.tt-brand b').getBoundingClientRect().right), Math.round(bs[0].getBoundingClientRect().left)]; })()")
        check(f"{w}x{h}: the header fits - the name clear of the bell, the buttons on screen", r[0] <= w and r[1] <= r[2], r)
        c = a.js("(() => { const d = document.querySelector('.tt-dial').getBoundingClientRect(), s = document.querySelector('.tt-stage').getBoundingClientRect(); return [Math.round(d.right), Math.round(s.right)]; })()")
        check(f"{w}x{h}: the countdown sits inside the card", c[0] <= c[1], c)
        a.ctx.close()


def main():
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for t in (test_header, test_card, test_home_blocks, test_favs, test_search, test_night, test_play_and_narrow):
            if len(sys.argv) < 2 or any(x in t.__name__ for x in sys.argv[1:]): t(b, base)
        b.close()
    srv.shutdown()
    errs = [e for e in T.ERRORS if "favicon" not in e and "ERR_" not in e and "Failed to load" not in e]
    check("no page / console errors anywhere", not errs, errs[:6])
    print(f"\n{OK} passed, {FAIL} failed")
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
