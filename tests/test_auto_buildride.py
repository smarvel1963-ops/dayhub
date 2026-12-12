"""
SAVE AS: test_auto_buildride.py   LOCATION: C:/MarvelApps/dayhub/tests/test_auto_buildride.py

AUTO HUB "BUILD MY RIDE" (Day Hub 2.03; Scott 12/11 "Yes, build them", the no-cost list in
docs/hub_improvement/new_looks_2026-11-25/AUTO_DESIGN_VS_BUILT_2026-12-11.md):
"by Marvel Corp" + a bell with a dot on Home, the My Ride Profile card, a Color box on Edit Car (kept with Car Facts),
Extras as Build My Ride with his 7 upgrade groups (old Extras still read), Saved with hearts, View Build and Build Cost
from the owner's own numbers, the teal look kept, narrow phones, odd data, and nothing for sale anywhere.

RUN:   python tests/test_auto_buildride.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
import test_auto_tiles as A
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}")
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}")

app, text, page, car, tap, c1 = A.app, A.text, A.page, A.car, A.tap, A.c1
def home(a): a.js("atReset(); TAB = 'home'; render(); 0"); a.page.wait_for_timeout(60)
SHOP = re.compile(r"\b(buy now|add to cart|cart|shop|deal|deals|sale price|free trial|trial|pro\b|upgrade to|subscribe|whop|affiliate|compatible|in stock)\b", re.I)


def test_home(b, base):
    print("\n-- Home: 'by Marvel Corp', the bell, the My Ride Profile card (teal kept)")
    a = app(b, base); home(a)
    check("AUTO HUB with 'by Marvel Corp' under it", a.js("(e => e && e.textContent.replace(/\\s+/g, ' ').trim())(document.querySelector('.at-home .at-logo b'))") == "AUTO HUBby Marvel Corp")
    check("a bell in the header, before the + button", a.js("(t => t.indexOf('data-atgo=\"reminders\"') > -1 && t.indexOf('data-atgo=\"reminders\"') < t.indexOf('data-atgo=\"log\"'))(document.querySelector('.at-home .at-top').innerHTML)"))
    n = a.js("atBellCount()")
    check("the bell has a dot: insurance due in 7 days + an open recall", n >= 2 and a.js("!!document.querySelector('.at-bell .at-belldot')"), n)
    check("...and says how many to a screen reader", f", {n} coming up" in a.js("document.querySelector('.at-bell').getAttribute('aria-label')"))
    tap(a, ".at-bell")
    check("tapping the bell opens Reminders", a.js("AT.page") == "reminders" and "Reminders" in text(a))
    c1(a, "(c.papers = [], c.recalls.list = [], c.services = c.services.map(s => ({ ...s, date: today(), miles: c.miles })), 0)")
    a.js("garage().cars.forEach(c => { c.every = {}; }); saveLocal(); 0"); home(a)
    n0 = a.js("garage().cars.map(c => carDue(c, today()).filter(d => d.late || d.soon).length + papersSoon(c, today()).length + openRecalls(c).length).reduce((x, y) => x + y, 0)")
    check("nothing due: the count matches Upcoming's rows, and no dot when it is 0", a.js("atBellCount()") == n0 and (n0 > 0 or not a.js("!!document.querySelector('.at-belldot')")), n0)
    t = a.js("document.querySelector('.at-ride') ? document.querySelector('.at-ride').innerText : ''")
    check("My Ride Profile card on Home", "My Ride Profile" in t and "Sample Sedan" in t, t[:200])
    check("...year, trim, mileage and the installed mod", "2020" in t and "LX" in t and "42,320 mi" in t and "Window tint" in t, t)
    check("...a wish-list part is not a current mod", "Roof rack" not in t)
    check("...no Color row until one is set", "Color" not in t)
    check("the teal look is kept (cyan, not orange)", a.js("getComputedStyle(document.body).getPropertyValue('--at-cy').trim()") == "#22d3ee")
    tap(a, ".at-ride .at-buildgo")
    check("its Build My Ride button opens the car's Build My Ride", a.js("AT.car") == "c1" and a.js("AUTO_TAB") == "extras" and "Build My Ride" in text(a))
    a.close()


def test_color(b, base):
    print("\n-- Edit Car: a Color box, kept with Car Facts' Color")
    a = app(b, base); page(a, "details")
    check("Edit Car has a Color box", a.js("!!document.querySelector('form[data-aedit] [name=color]')"))
    a.page.fill("form[data-aedit] [name=color]", "  Velocity Blue  "); a.page.fill("form[data-aedit] [name=nick]", "Blue Bird")
    a.page.click("form[data-aedit] button.at-big"); a.page.wait_for_timeout(150)
    check("saved to the car's facts, trimmed; the rest still saves", c1(a, "c.facts && c.facts.color") == "Velocity Blue" and c1(a, "c.nick") == "Blue Bird")
    check("...and the car's other facts are kept", c1(a, "Object.keys(c.facts).length") >= 1)
    page(a, "facts")
    check("Car Facts shows the same color", a.js("(e => e ? e.value : '')(document.querySelector('form[data-atfacts] [name=color]'))") == "Velocity Blue")
    home(a)
    check("the My Ride Profile card shows it", "Velocity Blue" in a.js("document.querySelector('.at-ride').innerText"))
    page(a, "details")
    check("the box shows the saved color", a.js("document.querySelector('form[data-aedit] [name=color]').value") == "Velocity Blue")
    a.page.fill("form[data-aedit] [name=color]", ""); a.page.click("form[data-aedit] button.at-big"); a.page.wait_for_timeout(150)
    check("clearing the box clears the color", c1(a, "c.facts && c.facts.color") is None)
    page(a, "details")
    a.page.fill("form[data-aedit] [name=color]", "Red"); a.page.fill("form[data-aedit] [name=vin]", "123"); a.page.click("form[data-aedit] button.at-big"); a.page.wait_for_timeout(250)
    check("a refused save (a 3-letter VIN) keeps no color either (reviewer 12/11)", c1(a, "c.facts && c.facts.color") is None and "17 letters" in a.js("AUTO_MSG"))
    a.close()


def test_build_page(b, base):
    print("\n-- Build My Ride: 7 groups over Extras, Mods / Saved with hearts")
    a = app(b, base); car(a, "extras"); t = text(a)
    check("headed Build My Ride", "Build My Ride" in t and "Upgrades · Mods · Performance · Style".upper() in t.upper())
    labels = a.js("[...document.querySelectorAll('.at-btile span')].map(x => x.textContent)")
    check("his 7 groups, then Other for older Extras", labels == ["Wheels & Tires", "Suspension & Handling", "Exhaust & Sound", "Lighting & Electrical", "Interior & Comfort", "Performance & Power", "Exterior & Style", "Other"], labels)
    check("every tile is drawn in code (an svg, no picture download)", a.js("[...document.querySelectorAll('.at-btile')].every(x => x.querySelector('svg') && !x.querySelector('img'))"))
    check("View Build and Build Cost buttons", a.js("!!document.querySelector('[data-atgo=viewbuild]') && !!document.querySelector('[data-atgo=buildcost]')"))
    check("Mods (1) / Saved (1) and the totals", "Mods (1)" in t and "Saved (1)" in t and "$300" in t and "$350" in t, t[:400])
    check("the car's tile reads Build My Ride", (car(a, "overview") or True) and "Build My Ride" in a.js("[...document.querySelectorAll('.at-tiles button')].map(x => x.innerText).join('|')"))
    car(a, "extras"); a.js("AT.seg.extras = 'wish'; render(); 0")
    check("Saved shows a heart on each part", a.js("document.querySelectorAll('.at-list .at-love').length") == 1 and "Roof rack" in text(a))
    tap(a, '[data-atbcat="exterior"]')
    check("a group tile shows that group only", a.js("AT.bcat") == "exterior" and "Showing Exterior & Style" in text(a) and a.js("document.querySelector('[data-atbcat=exterior]').getAttribute('aria-pressed')") == "true")
    tap(a, '[data-atbcat="wheels"]')
    check("another group: nothing in it yet says so", "Nothing saved yet" in text(a))
    tap(a, "[data-atform=extras]")
    check("Add Upgrade picks the group you are in, and Saved when on Saved", a.js("document.querySelector('form[data-aextra] [name=cat]').value") == "wheels" and a.js("document.querySelector('form[data-aextra] [name=status]').value") == "wish")
    a.page.fill("form[data-aextra] [name=name]", "Winter wheels"); a.page.fill("form[data-aextra] [name=cost]", "900")
    a.page.click("form[data-aextra] button.at-big"); a.page.wait_for_timeout(150)
    check("saved under Wheels & Tires as a Saved part", c1(a, "(x => x && x.cat + '/' + x.status + '/' + x.cost)(c.extras.find(x => x.name === 'Winter wheels'))") == "wheels/wish/900")
    check("...and the Wheels tile counts it", a.js("document.querySelector('[data-atbcat=wheels] i') && document.querySelector('[data-atbcat=wheels] i').textContent") == "1")
    tap(a, '[data-atbcat="wheels"]')
    check("tapping the picked group again shows all", a.js("AT.bcat") == "" and "Roof rack" in text(a))
    c1(a, "(c.extras.push({ id: 'old1', name: 'Seat covers', cat: 'other', cost: 40, status: 'installed', date: today() }, { id: 'old2', name: 'Mystery part', cat: 'zzz', cost: 10, status: 'installed', date: today() }), 0)")
    a.js("AT.seg.extras = 'installed'; AT.bcat = 'other'; render(); 0")
    t = text(a)
    check("older Extras still read: 'other' and an unknown kind both sit in Other", "Seat covers" in t and "Mystery part" in t, t[:300])
    a.js("atReset(); TAB = 'home'; render(); 0")
    check("leaving the car forgets the picked group", a.js("AT.bcat") == "")
    car(a, "extras"); a.js("AT.seg.extras = 'wish'; render(); 0"); tap(a, '[data-ainstall="e2"]')
    check("Saved -> Installed still works", c1(a, "c.extras.find(x => x.id === 'e2').status") == "installed")
    a.close()


def test_view_and_cost(b, base):
    print("\n-- View Build and Build Cost: only the owner's own numbers")
    a = app(b, base)
    c1(a, "(c.extras.push({ id: 'w1', name: 'Coilovers', cat: 'suspension', cost: 1200, status: 'wish' }, { id: 'w2', name: 'LED bar', cat: 'lighting', cost: 'x', status: 'wish' }, { id: 'i2', name: 'Cat-back', cat: 'exhaust', cost: 950, status: 'installed', date: today() }), c.facts = { ...(c.facts || {}), color: 'Red' }, 0)")
    car(a, "extras"); tap(a, "[data-atgo=viewbuild]"); t = text(a)
    check("View Build opens for this car", a.js("AT.page") == "viewbuild" and "View Build" in t)
    check("installed mods by group with what they cost", "Exterior & Style" in t and "Window tint" in t and "Exhaust & Sound" in t and "Cat-back" in t and "$950" in t, t[:500])
    check("...total spent $1,250 and 2 mods; the color shows", "$1,250" in t and "Red" in t, t[:300])
    check("...Saved parts are not on it", "Coilovers" not in t and "Roof rack" not in t)
    check("...Share My Build uses the existing build sheet", a.js("!!document.querySelector('[data-atsheet=c1]')"))
    a.js("atBack ? atBack() : history.back(); 0"); a.page.wait_for_timeout(80)
    a.js("atGo('buildcost'); 0"); a.page.wait_for_timeout(80); t = text(a)
    check("Build Cost: installed $1,250 + saved $1,550 = $2,800", "$2,800" in t and "$1,250" in t and "$1,550" in t, t[:400])
    check("...a part with no cost counts $0 and says so", "1 part has no cost yet" in t, t[-300:])
    check("...a bar per group that has parts", a.js("document.querySelectorAll('.at-bcrow').length") == 4, a.js("document.querySelectorAll('.at-bcrow').length"))
    c1(a, "(c.extras = [], 0)"); a.js("render(); 0")
    check("nothing added: Build Cost says so, $0", "Nothing added yet" in text(a) and "$0" in text(a))
    a.js("atGo('viewbuild'); 0"); a.page.wait_for_timeout(60)
    check("nothing installed: View Build says how to add", "No mods installed yet" in text(a))
    a.close()


def test_odd_data_and_no_shop(b, base):
    print("\n-- Odd data, names that look like code, nothing for sale, narrow phones")
    a = app(b, base, width=320)
    x = "<img src=x onerror=window.__pwn=1>"
    c1(a, f"(c.extras.push({{ id: 'h1', name: {json.dumps(x)}, cat: 'wheels', cost: -50, status: 'installed', date: 'nope', note: {json.dumps(x)} }}, null, 7, {{ id: 'h2', name: 'Spoiler', cat: 'exterior', cost: '1e9x', status: 'wish' }}), c.facts = {{ color: {json.dumps(x)} }}, c.trim = {json.dumps(x)}, 0)")
    for where in ("home", "build", "viewbuild", "buildcost"):
        if where == "home": home(a)
        elif where == "build": car(a, "extras")
        else: page(a, where)
        check(f"{where}: draws, the names show as text, nothing runs", a.js("window.__pwn") is None and a.js("!!document.querySelector('.at-screen, .at-home')") and a.js("!document.querySelector('#cards img[onerror]')"))
        check(f"{where}: fits a 320px phone", a.js("document.documentElement.scrollWidth <= window.innerWidth + 1"), a.js("document.documentElement.scrollWidth"))
    check("a cost below zero or not a number counts $0", a.js("atXCost({ cost: -50 }) + atXCost({ cost: '1e9x' }) + atXCost({ cost: '12' })") == 12)
    home(a)
    hd = a.js("(t => ({ name: t.querySelector('.at-logo b').getBoundingClientRect().height, sub: t.querySelector('.at-logo b small').getBoundingClientRect().height, logoR: t.querySelector('.at-logo').getBoundingClientRect().right, bellL: t.querySelector('.at-bell').getBoundingClientRect().left, rightmost: Math.max(...[...t.querySelectorAll('.at-ic')].map(b => b.getBoundingClientRect().right)) }))(document.querySelector('.at-home .at-top'))")
    check("the header fits at 320px: AUTO HUB on one line, the bell clear of it, every button on screen", hd["name"] - hd["sub"] < 26 and hd["logoR"] <= hd["bellL"] and hd["rightmost"] <= 310, hd)
    for where in ("build", "viewbuild", "buildcost"):
        if where == "build": car(a, "extras")
        else: page(a, where)
        t = text(a)
        check(f"{where}: no shop, cart, deal, trial, Pro or 'compatible' wording", not SHOP.search(t), (SHOP.search(t) or [""])[0])
    a.close()
    a = app(b, base, query="?src=play")
    check("the Play app knows it is the Play app", a.js("STORE_MODE") is True)
    seen = []
    for p_ in ("viewbuild", "buildcost", "reminders"):
        page(a, p_); seen.append(text(a))
    car(a, "extras"); seen.append(text(a)); home(a); seen.append(text(a))
    check("Play app: Build My Ride, View Build, Build Cost and Home show no Pro / price / trial / Whop words", not any(re.search(r"\b(pro|price|trial|whop|/month)\b", t, re.I) for t in seen), [re.search(r"\b(pro|price|trial|whop|/month)\b", t, re.I).group(0) for t in seen if re.search(r"\b(pro|price|trial|whop|/month)\b", t, re.I)])
    a.close()


def test_classic(b, base):
    print("\n-- Classic Look: the same groups to pick from, nothing else moved")
    a = app(b, base, look="classic")
    a.js("showCar('c1', 'extras'); 0"); a.page.wait_for_timeout(80)
    opts = a.js("[...document.querySelectorAll('#autoSheet select[name=cat] option')].map(o => o.value)")
    check("Classic's kind list has the 7 groups + Other", opts == ["wheels", "suspension", "exhaust", "lighting", "interior", "performance", "exterior", "other"], opts)
    check("no new-look header, bell or ride card", not a.js("!!document.querySelector('.at-bell, .at-ride')"))
    a.close()


def main():
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for t in (test_home, test_color, test_build_page, test_view_and_cost, test_odd_data_and_no_shop, test_classic):
            if len(sys.argv) < 2 or any(x in t.__name__ for x in sys.argv[1:]): t(b, base)
        b.close()
    srv.shutdown()
    errs = [e for e in T.ERRORS if "favicon" not in e and "ERR_" not in e and "Failed to load" not in e]
    check("no page / console errors anywhere", not errs, errs[:6])
    print(f"\n{OK} passed, {FAIL} failed")
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
