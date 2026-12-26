"""
SAVE AS: test_trip_seen.py   LOCATION: C:/MarvelApps/dayhub/tests/test_trip_seen.py

TRIP HUB DONE & SEEN (v2.40, Scott 12/26: "also on trip hub a check list of things you have done sites you have seen page"). Drives the real
Trip Hub with the main suite's helpers (run_tests.py: fake network, frozen clock, App). Checks: More -> On the trip has it and it opens with its
back arrow; the list holds the trip's Fun Finder picks, ideas, tickets / tours / dinners and the places added here - never flights, cars or
hotels; a tick moves a row to "Done and seen" with the day, stamps seenOn on the thing itself, comes off again, and Undo brings it back; a place
added before the trip starts waits on the list, one added during the trip is done already; only a place added here can be taken off; the
ticks stay after a reload; another trip's ticks show under "Every trip"; crafted text runs nowhere; the search bar finds it ("visited");
the Night look; Classic look never shows it; Light or dark picks the Day or Night look (2.40); no page errors.

RUN:   python tests/test_trip_seen.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}")
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}")

THINGS = """(() => { const tr = curTrip(); tr.bookings = [
  { id: 'f1', kind: 'flight', a: 'AAA', b: 'BBB', day: '2026-10-12', t: '07:10', endDay: '', endT: '10:45', num: 'SK 204' },
  { id: 'c1', kind: 'car', a: 'Sample Rentals', b: 'BBB airport', day: '2026-10-12', t: '11:15', endDay: '2026-10-19', endT: '09:00' },
  { id: 'h1', kind: 'hotel', a: 'Ridgeline Lodge', b: '', day: '2026-10-12', t: '15:00', endDay: '2026-10-19', endT: '11:00' },
  { id: 'd1', kind: 'dinner', a: 'Trailside Grill', b: '', day: '2026-10-15', t: '19:30' },
  { id: 't1', kind: 'ticket', a: 'Canyon Tour', b: 'North Rim', day: '2026-10-14', t: '09:00' }];
  tr.wish = [{ id: 'w1', title: 'Mini golf', mins: 60, where: 'Pine St' }];
  tr.fun = [{ id: 'p1', day: '2026-10-13', t: '14:00', end: '15:00', title: 'Gondola ride', where: 'Summit', pick: 'must' }];
  save(); render(); })()"""


def trip(b, base, at="2026-09-21T09:00:00", look="tiles", name="Mountain Week", start="2026-10-12", end="2026-10-19"):
    a = T.App(b, base, path=T.TRIP, at=at, look=None if look else "classic")
    a.js("localStorage.setItem('triphub.startTab', 'home')")
    if look: a.js(f"localStorage.setItem('triphub.look', '{look}')")
    a.page.fill('form[data-setup] [name=name]', "Sam"); a.page.fill('form[data-setup] [name=city]', "83702")
    a.page.click('form[data-setup] button'); a.page.wait_for_function("WXDATA && WXDATA.here")
    if a.js("briefOpen()"): a.page.click('[data-brief="go"]')
    a.qa("trip", {"tname": name, "port": "Silver Pines", "travelers": "3", "start": start, "end": end})
    a.page.wait_for_timeout(150); a.js("closeQA()")
    a.js(THINGS)
    a.js("shellGo('home')"); a.page.wait_for_timeout(250)
    return a
def tap(a, sel): a.page.click(sel); a.page.wait_for_timeout(250)
def title(a): return a.js("(document.querySelector('#cards .tt-title .grow') || {}).textContent || ''").strip()
def section(a, h):
    return a.js("""h => { const s = [...document.querySelectorAll('#cards .tt-seen')].find(x => (x.querySelector('h4') || {}).textContent.startsWith(h));
      return s ? [...s.querySelectorAll('.tt-seenrow b')].map(b => b.textContent) : null; }""", h)
def has(rows, word): return any(word in r for r in (rows or []))
def open_seen(a): a.js("TT_SCREEN = null; shellGo('ai')"); a.page.wait_for_timeout(200); tap(a, '[data-ttgo="seen"]')
def tick(a, word): a.page.click(f'#cards .tt-seenrow:has(b:has-text("{word}")) .tt-tick'); a.page.wait_for_timeout(250)
def seen_on(a, kind, xid): return a.js(f"(() => {{ const tr = curTrip(); const L = {{ b: tr.bookings, w: tr.wish, f: tr.fun, s: tr.sights || [] }}['{kind}']; const o = L.find(x => x.id === '{xid}'); return o ? (o.seenOn || '') : null; }})()")


def test_list(b, base):
    print("\n-- the list, a tick, Undo, adding and taking off (before the trip)")
    a = trip(b, base)
    a.js("shellGo('ai')"); a.page.wait_for_timeout(200)
    check("More -> On the trip has Done & Seen", a.js("""(() => { const h = [...document.querySelectorAll('#cards .tt-more-h')].find(x => x.textContent === 'On the trip');
      return !!h && !!h.nextElementSibling.querySelector('[data-ttgo="seen"]'); })()"""))
    tap(a, '[data-ttgo="seen"]')
    check("it opens the Done & Seen screen", title(a) == "Done & Seen", title(a))
    todo = section(a, "To do and see")
    check("the list: the dinner, the ticket, the idea and the Fun Finder pick", all(has(todo, w) for w in ("Trailside Grill", "Canyon Tour", "Mini golf", "Gondola ride")), todo)
    check("...never the flight, the car or the hotel", not any(has(todo, w) for w in ("AAA", "Sample Rentals", "Ridgeline Lodge")), todo)
    check("the count line: 0 of 4 done", "0 of 4 done on Mountain Week" in a.page.inner_text("#cards .tt-seensum"), a.page.inner_text("#cards .tt-seensum"))
    check("before the trip, 'Done it already' starts unticked", a.js("!document.querySelector('form[data-ttseenadd] [name=done]').checked"))
    tick(a, "Trailside Grill")
    done = section(a, "Done and seen")
    check("a tick moves it to Done and seen", has(done, "Trailside Grill") and not has(section(a, "To do and see"), "Trailside Grill"), done)
    check("...with the day it was ticked", "Mon, Sep 21" in a.page.inner_text("#cards .tt-seen:nth-of-type(2)") or "Sep 21" in a.js("document.querySelector('#cards .tt-seenrow.on small').textContent"))
    check("...stamped on the booking itself (seenOn)", seen_on(a, "b", "d1") == "2026-09-21", seen_on(a, "b", "d1"))
    check("...a list item's done: true is untouched (nothing else stamped)", a.js("!curTrip().bookings.some(x => x.id !== 'd1' && x.seenOn)"))
    check("the count line: 1 of 4", "1 of 4 done" in a.page.inner_text("#cards .tt-seensum"))
    tick(a, "Trailside Grill")
    check("a second tap takes the tick off", seen_on(a, "b", "d1") == "" and has(section(a, "To do and see"), "Trailside Grill"))
    tick(a, "Mini golf")
    a.page.evaluate("undoNow()"); a.page.wait_for_timeout(300)
    check("Undo takes a fresh tick back off", seen_on(a, "w", "w1") == "", seen_on(a, "w", "w1"))
    check("...and the screen stays Done & Seen", title(a) == "Done & Seen", title(a))
    a.page.fill('form[data-ttseenadd] [name=title]', "The Arch"); a.page.fill('form[data-ttseenadd] [name=where]', "Downtown")
    tap(a, 'form[data-ttseenadd] button')
    todo = section(a, "To do and see")
    check("a place added before the trip waits on the list", has(todo, "📍 The Arch") and not has(section(a, "Done and seen"), "The Arch"), todo)
    check("...saved on the trip (sights)", a.js("(curTrip().sights || []).some(x => x.title === 'The Arch' && x.where === 'Downtown' && !x.seenOn)"))
    check("...and the box is ready for the next one (empty, focused)", a.js("(() => { const i = document.querySelector('form[data-ttseenadd] [name=title]'); return i.value === '' && document.activeElement === i; })()"))
    check("only a place added here can be taken off", a.js("document.querySelectorAll('#cards .tt-seendel').length") == 1)
    a.page.click('#cards .tt-seenrow:has(b:has-text("The Arch")) .tt-seendel'); a.page.wait_for_timeout(250)
    check("✕ takes it off the list", not has(section(a, "To do and see"), "The Arch") and a.js("!(curTrip().sights || []).length"))
    tick(a, "Canyon Tour"); tick(a, "Gondola ride")
    a.page.reload(); a.page.wait_for_function("typeof render === 'function'"); a.page.wait_for_timeout(300)
    if a.js("briefOpen()"): a.page.click('[data-brief="go"]')
    open_seen(a)
    check("ticks stay after the app is opened again", has(section(a, "Done and seen"), "Canyon Tour") and has(section(a, "Done and seen"), "Gondola ride"), section(a, "Done and seen"))
    check("the phone's back arrow goes back", (tap(a, '#cards .tt-back') or True) and title(a) != "Done & Seen")
    a.close()


def test_during_and_every_trip(b, base):
    print("\n-- during the trip, every trip, crafted text, the search bar, Night look, Classic look")
    a = trip(b, base, at="2026-10-14T10:00:00")
    open_seen(a)
    check("during the trip, 'Done it already' starts ticked", a.js("document.querySelector('form[data-ttseenadd] [name=done]').checked"))
    a.page.fill('form[data-ttseenadd] [name=title]', "Old Faithful"); tap(a, 'form[data-ttseenadd] button')
    check("a place added during the trip goes straight to Done and seen", has(section(a, "Done and seen"), "Old Faithful"), section(a, "Done and seen"))
    evil = '<img src=x onerror="window.__pwn=1">'
    a.page.fill('form[data-ttseenadd] [name=title]', evil); tap(a, 'form[data-ttseenadd] button')
    check("crafted text shows as words and runs nowhere", not a.js("window.__pwn") and not a.js("!!document.querySelector('#cards .tt-seen img')") and has(section(a, "Done and seen"), "onerror"))
    first = a.js("curTrip().id")
    a.qa("trip", {"tname": "Beach Week", "port": "Gulf Shores", "travelers": "2", "start": "2026-11-02", "end": "2026-11-06"})
    a.page.wait_for_timeout(150); a.js("closeQA()")
    second = a.js("(S.trips.find(t => t.name === 'Beach Week') || {}).id")
    a.js(f"S.tripSel = '{second}'; save()"); open_seen(a)
    check("another trip: its own empty list", "Nothing on the list yet" in a.page.inner_text("#cards .tt-seen"), a.page.inner_text("#cards .tt-seen")[:120])
    every = section(a, "Every trip")
    check("...and the first trip's ticks under Every trip", has(every, "Old Faithful") and a.js("[...document.querySelectorAll('#cards .tt-seen h5')].some(h => h.textContent.startsWith('Mountain Week'))"), every)
    check("...the first trip keeps its own ticks (2 places added, both done)", a.js(f"(() => {{ const t = S.trips.find(x => x.id === '{first}'); return (t.sights || []).filter(x => x.seenOn).length; }})()") == 2)
    a.js(f"S.tripSel = '{first}'; save(); TT_SCREEN = null; shellGo('home')"); a.page.wait_for_timeout(200)
    a.page.click("#mbBar [data-mbopen='1']"); a.page.wait_for_timeout(60)
    a.page.fill("#mbPanel .mb-in", "visited"); a.page.wait_for_timeout(80)
    rows = a.js("MB.rows.map(r => r.t)")
    check("the search bar finds it ('visited')", "Done & Seen" in rows, rows[:6])
    i = a.js("t => MB.rows.findIndex(r => r.t === t)", "Done & Seen")
    if i >= 0: a.page.click(f'#mbPanel [data-mbi="{i}"]'); a.page.wait_for_timeout(350)
    check("...and opens it", title(a) == "Done & Seen", title(a))
    a.js("localStorage.setItem('hub.theme', 'own'); localStorage.setItem('triphub.look', 'night'); render()"); a.page.wait_for_timeout(200)
    c = a.js("(() => { const t = document.querySelector('#cards .tt-tick.on'); const s = t && getComputedStyle(t); return s ? [s.backgroundColor, s.color] : null; })()")
    check("Night look: a done tick is green with a white check", c and c[1] == "rgb(255, 255, 255)" and c[0] == "rgb(47, 143, 78)", c)
    a.close()
    a = trip(b, base, look=None)
    check("Classic look: no Done & Seen tile (the old screen)", not a.js("!!document.querySelector('[data-ttgo=\"seen\"]')"))
    a.close()


LOOK = "[document.body.classList.contains('ttn') ? 'night' : 'day', document.documentElement.dataset.theme, document.documentElement.dataset.native]"
LUM = """sel => { const L = c => { const m = c.match(/[\\d.]+/g).map(Number); const f = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
    return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); };
  const e = document.querySelector(sel); if (!e) return null; let bg = e, c = getComputedStyle(e);
  while (bg && /rgba\\(0, 0, 0, 0\\)|transparent/.test(getComputedStyle(bg).backgroundColor)) bg = bg.parentElement;
  const h = e.querySelector('h4') || e; return [L(getComputedStyle(bg).backgroundColor), L(getComputedStyle(h).color)]; }"""


def test_light_dark(b, base):
    print("\n-- Light or dark (2.40): the Day look is Trip Hub's light, the Night look its dark - nothing color-flipped")
    a = trip(b, base)
    a.js("localStorage.setItem('hub.theme', 'auto'); themeApply(); render()"); a.page.emulate_media(color_scheme="light"); a.page.wait_for_timeout(300)
    check("Match my phone, light phone: the Day look, html says light and light (nothing made)", a.js(LOOK) == ["day", "light", "light"], a.js(LOOK))
    r = a.js(LUM, "#cards .tt-glance")
    check("...Home's at-a-glance block is a light card with dark words (2.39 made it dark brown with dark words)", r and r[0] > 0.5 and r[1] < 0.1, r)
    a.page.emulate_media(color_scheme="dark"); a.page.wait_for_timeout(400)
    check("the phone turns dark: the Night look, no reload", a.js(LOOK) == ["night", "dark", "dark"], a.js(LOOK))
    r = a.js(LUM, "#cards .tt-glance")
    check("...the block reads: light words on a dark card", r and r[0] < 0.1 and r[1] > 0.5, r)
    a.js("localStorage.setItem('hub.theme', 'light'); localStorage.setItem('triphub.look', 'night'); themeApply(); render()"); a.page.wait_for_timeout(250)
    check("Light picked: the Day look even with Night picked in Trip Hub", a.js(LOOK) == ["day", "light", "light"], a.js(LOOK))
    a.js("localStorage.setItem('hub.theme', 'own'); themeApply(); render()"); a.page.wait_for_timeout(250)
    check("Own look: Trip Hub's own pick (Night)", a.js(LOOK) == ["night", "dark", "dark"], a.js(LOOK))
    a.js("localStorage.removeItem('hub.theme'); themeApply(); render()"); a.page.emulate_media(color_scheme="light"); a.page.wait_for_timeout(300)
    check("picked Night before 2.40 and never picked in Light or dark: stays Night on a light phone", a.js(LOOK)[0] == "night", a.js(LOOK))
    a.js("localStorage.setItem('hub.theme', 'auto'); localStorage.setItem('triphub.look', 'tiles'); themeApply(); render()"); a.page.wait_for_timeout(250)
    a.js("shellGo('ai')"); a.page.wait_for_timeout(200)
    tap(a, '[data-ttgo="look:night"]')
    check("More -> Night Look with Match my phone on: it sets Dark (one control, as Senior Hub's Dark screen)", a.js("localStorage.getItem('hub.theme')") == "dark" and a.js(LOOK)[0] == "night", (a.js("localStorage.getItem('hub.theme')"), a.js(LOOK)))
    tap(a, '[data-ttgo="look:tiles"]')
    check("...Day Look sets Light", a.js("localStorage.getItem('hub.theme')") == "light" and a.js(LOOK) == ["day", "light", "light"], a.js(LOOK))
    a.js("localStorage.setItem('triphub.look', 'classic'); TT_SCREEN = null; themeApply(); render()"); a.page.wait_for_timeout(250)
    check("Classic look on Light: the old screen's made light look (its own is dark)", a.js("[document.documentElement.dataset.theme, document.documentElement.dataset.native]") == ["light", "dark"],
          a.js("[document.documentElement.dataset.theme, document.documentElement.dataset.native]"))
    a.close()


def main():
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        before = len(T.ERRORS)
        for t in (test_list, test_during_and_every_trip, test_light_dark):
            t(b, base)
        errs = [e for e in T.ERRORS[before:] if "favicon" not in e]
        check("no page errors anywhere", not errs, errs[:3])
        b.close()
    print(f"\n{OK} passed, {FAIL} failed")
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
