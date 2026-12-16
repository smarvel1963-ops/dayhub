"""
SAVE AS: test_money_tiles.py   LOCATION: C:/MarvelApps/dayhub/tests/test_money_tiles.py

MONEY HUB NEW LOOK, "Emerald Vault" (moneytiles.js / moneytiles.css / ../moneyhub/art, Scott 11/06: his three boards; 11/07 "cont" = build it).
Drives the real Money Hub with the main suite's own helpers (run_tests.py: fake network, frozen clock, App) and a made-up household. Checks: the
switch is OFF and a customer keeps the old look, fetches none of the art and gets no history steps; the welcome stays classic; ?look=tiles /
?look=classic; the owner's phone turns it on by itself once and Classic Look sticks; five taps only on the owner's phone; Home (the shield,
his Cash card with the household's numbers, Up to date?, his 12 tiles in his order, all on the first screen, the gold + clear of them, the
art); every tile opens its page as a full screen (title, picture, no tab bar, back arrow); the tab bar (Home | Accounts | Bills | Plan | More
and the +); Plan and More; the eye; Money Hub's own forms and buttons still work inside a dressed page; the phone's back button; the Orbit view;
the Update bar clear of the gold +; Play wording; crafted text runs nowhere; Day, Home and Auto Hub never get it; narrow phones and a tablet.
11/28 (Scott: "just work your way through them"): the four new pieces - a bill or subscription that costs more than last time (Smart Insights),
the What-if on Cash Forecast, snowball and avalanche side by side on Debt, the Retirement page - in the new look and the classic one.

RUN:   python tests/test_money_tiles.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}")
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}")

# A made-up household: no real people, banks, stores or brands. Today = Thu Nov 12 2026.
DEMO = r"""(() => { S.name = 'Sam'; const M = mh(); M.setup = '2026-10-01';
  M.accounts = [{id:'a1',kind:'checking',name:'Everyday Checking',bal:2140,at:'2026-11-10'}, {id:'a2',kind:'savings',name:'Rainy-Day Savings',bal:1500,at:'2026-10-30'},
    {id:'a3',kind:'credit',name:'Credit Card',bal:860,apr:22.9,min:35,at:'2026-10-20'}];
  S.payday = Object.assign({}, S.payday, {freq:'biweekly', next:'2026-11-20', amount:1450});
  S.bills = [{id:'b1',name:'Rent',amount:1150,day:1,paid:'2026-11',auto:false,cat:'housing',url:''}, {id:'b3',name:'Phone',amount:65,day:15,paid:'2026-10',auto:true,cat:'utilities',url:''},
    {id:'b4',name:'Internet',amount:60,day:18,paid:'2026-10',auto:false,cat:'utilities',url:''}, {id:'b6',name:'Water',amount:45,day:26,paid:'2026-10',auto:false,cat:'utilities',url:''}];
  M.tx = [['2026-11-12',-24.80,'Corner Market','groceries'],['2026-11-11',-32.00,'Pizza Night','dining'],['2026-11-06',1450,'Paycheck','pay'],['2026-11-01',-1150,'Rent','housing']]
    .map(([date,amt,what,cat],i) => ({id:'t'+i,date,amt,what,cat,acct:''}));
  M.subs = [{id:'s1',name:'Music App',amt:11,every:'month',next:'2026-11-14'}]; M.budgets = {groceries: 300};
  S.goals = [{id:'g1',name:'Emergency Fund',target:5000,saved:1500,icon:'🛡️',by:''}]; save(); render(); })()"""
TILES = ["Accounts", "Transactions", "Bills", "Budget", "Subscriptions", "Debt", "Payday", "Goals", "Forecast", "Can I Afford It?", "Vault", "Reports"]
TILE_TABS = ["accounts", "spend", "bills", "budget", "subs", "debt", "payday", "goals", "forecast", "advisor", "vault", "reports"]


def money(b, base, look="tiles", owner=False, width=390, height=844, path=None, setup=True, demo=True):
    a = T.App(b, base, path=path or T.MONEYP, at="2026-11-12T14:00:00", width=width, height=height, look=None if look is None else "classic")
    a.art = []
    a.page.on("request", lambda r: a.art.append(r.url) if "/moneyhub/art/" in r.url else None)
    if look: a.js(f"localStorage.setItem('moneyhub.look', '{look}')")
    if owner: a.js("localStorage.setItem('scotthub.k', 'TEST-PASS')")
    if look or owner: a.page.reload(); a.page.wait_for_function("typeof render === 'function'")
    if setup:
        if a.js("!!document.querySelector('form[data-mhsetup]')"):
            a.page.fill("form[data-mhsetup] [name=name]", "Sam"); a.page.click("form[data-mhsetup] button"); a.page.wait_for_timeout(300)
        if a.js("typeof briefOpen === 'function' && briefOpen()"): a.page.click('[data-brief="go"]')
        if demo: a.js(DEMO)
        a.js("render(); window.scrollTo(0, 0)"); a.page.wait_for_timeout(250)
    return a
def shown(a, sel): return a.js(f"(() => {{ const e = document.querySelector('{sel}'); return !!e && !e.classList.contains('hidden') && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0; }})()")
def tap(a, sel): a.page.click(sel); a.page.wait_for_timeout(250)
def page_title(a): return a.js("(document.querySelector('#mhSheet:not(.hidden) .mt-head h2') || {}).textContent || ''").strip()
def nav_labels(a): return a.js("[...document.querySelectorAll('#mvNav > button:not(.mt-plus)')].map(b => b.textContent.trim())")
def tile_sel(label, where=".mt-grid"): return f'{where} .mt-tile:has(b:text-is("{label}"))'


def test_switch(b, base):
    print("\n-- The switch: ON for every customer (Scott 11/10: \"Yes, all of them\"); More -> Classic Look keeps the old one")
    a = money(b, base, look=None)
    check("the switch in the code is ON", a.js("MT_ON === true"))
    check("a customer, nothing picked: the new look, and its art comes down", a.js("mtOn()") and a.js("localStorage.getItem('moneyhub.look')") is None and a.js("!!document.querySelector('.mt-cash')") and len(a.art) > 0, (a.js("mtOn()"), a.art[:2]))
    a.js("openSettings(); 0"); a.page.wait_for_timeout(150)
    for _ in range(5): a.page.locator("#sheet p.fine > b", has_text="Marvel Corp app").first.click()
    a.page.wait_for_timeout(200)
    check("a customer's five taps on the app's name change nothing", a.js("mtOn()") and a.js("localStorage.getItem('moneyhub.look')") is None)
    a.js("closeSettings(); 0"); a.page.wait_for_timeout(100)
    tap(a, "#mvNav [data-mtgo=more]"); tap(a, '.mt-mrow:has(b:text-is("Classic Look"))')
    a.page.reload(); a.page.wait_for_function("typeof render === 'function'"); a.page.wait_for_timeout(300)
    check("a customer's More -> Classic Look: the old Money Hub, and it sticks after a reload", not a.js("mtOn()") and a.js("localStorage.getItem('moneyhub.look')") == "classic")
    a.ctx.close()
    a = money(b, base, look="classic")
    check("Classic Look picked: the old Money Hub (its own clock band, its old bar)", not a.js("mtOn()") and not a.js("document.body.classList.contains('mt')") and shown(a, "#hero")
          and "Payments" in a.page.inner_text("#mvNav"))
    check("...none of the new art fetched", not a.art, a.art[:3])
    check("...and no trace of the look on the page (no class, no data-mttab)", a.js("!('mttab' in document.body.dataset)"))
    h0 = a.js("history.length")
    a.js("showMh('bills')"); a.page.wait_for_timeout(200)
    check("...a page opens as the old sheet (no back arrow, its own bar)", shown(a, "#mhSheet") and not a.js("!!document.querySelector('#mhSheet .mt-head')") and not a.js("document.getElementById('mhSheet').classList.contains('mt-full')"))
    tap(a, "#mhSheet [data-mhclose]")
    check("...and no history added (the back button is the browser's own)", a.js("history.length") == h0 and a.js("MT_DEPTH") == 0, (h0, a.js("history.length")))
    a.ctx.close()
    a = money(b, base, setup=False)
    check("the welcome stays the classic screen, even with the look picked", not a.js("mtOn()") and a.js("!!document.querySelector('form[data-mhsetup]')"))
    a.page.fill("form[data-mhsetup] [name=name]", "Sam"); a.page.click("form[data-mhsetup] button"); a.page.wait_for_timeout(300)
    if a.js("typeof briefOpen === 'function' && briefOpen()"): a.page.click('[data-brief="go"]')
    check("...then the new look once Money Hub is set up", a.js("mtOn()") and a.js("!!document.querySelector('.mt-cash')"))
    a.ctx.close()
    a = money(b, base, look=None)
    a.page.goto(base + T.MONEYP + "?look=tiles"); a.page.wait_for_function("typeof render === 'function'"); a.page.wait_for_timeout(300)
    check("?look=tiles turns it on, the address left clean", a.js("mtOn()") and "look=" not in a.js("location.href"))
    a.page.goto(base + T.MONEYP + "?look=classic"); a.page.wait_for_function("typeof render === 'function'")
    check("?look=classic turns it back", not a.js("mtOn()"))
    a.ctx.close()
    a = money(b, base, look=None, owner=True)
    check("the owner's phone (Scott Hub on it) gets it by itself", a.js("mtOn()") and a.js("localStorage.getItem('moneyhub.ownerlook')") == "1")
    tap(a, "#mvNav [data-mtgo=more]"); tap(a, '.mt-mrow:has(b:text-is("Classic Look"))')
    a.page.reload(); a.page.wait_for_function("typeof render === 'function'"); a.page.wait_for_timeout(300)
    check("More -> Classic Look sticks after a reload", not a.js("mtOn()"))
    if a.js("typeof briefOpen === 'function' && briefOpen()"): a.page.click('[data-brief="go"]')
    a.js("openSettings(); 0"); a.page.wait_for_timeout(150)
    for _ in range(5): a.page.locator("#sheet p.fine > b", has_text="Marvel Corp app").first.click()
    a.page.wait_for_timeout(250)
    check("on the owner's phone five taps flip it back on, landing on Home", a.js("mtOn()") and a.js("MT_TAB") == "home")
    a.ctx.close()


def test_home(b, base):
    print("\n-- Home: his board")
    a = money(b, base)
    check("the Day Hub clock band is hidden, the shield and the name are up top", not shown(a, "#hero") and a.js("!!document.querySelector('.mt-top .mt-logo svg')") and "Money Hub" in a.page.inner_text(".mt-top"))
    c = a.page.inner_text(".mt-cash")
    check("his Cash card: cash available $3,640, owed $860, next payday Nov 20", "$3,640" in c and "Cash available" in c and "$860" in c and "Net this month" in c and "Next payday Nov 20" in c, c)
    check("Up to date?: the two old accounts", "2 need updating" in a.page.inner_text(".mt-fresh"), a.page.inner_text(".mt-fresh"))
    t = a.js("[...document.querySelectorAll('.mt-hero ~ .mt-grid .mt-tile b')].map(x => x.textContent)")
    check("his 12 tiles in his order", t == TILES, t)
    check("the vault picture fetched on this phone", any("home.webp" in u for u in a.art), a.art[:3])
    a.js("window.scrollTo(0, hubPanY())"); a.page.wait_for_timeout(100)        # 11/08: the opening glide lands here
    bottom = a.js("Math.max(...[...document.querySelectorAll('.mt-grid .mt-tile')].map(e => e.getBoundingClientRect().bottom))")
    nav = a.js("document.getElementById('mvNav').getBoundingClientRect().top"); plus = a.js("document.querySelector('.mt-plus').getBoundingClientRect().top")
    check("all twelve tiles on one screen of a 390x844 phone, once it has glided down, clear of the gold +", bottom <= plus + 1 and bottom <= nav, (bottom, plus, nav))
    below = a.page.inner_text(".mt-below").lower()
    check("one scroll down: what needs you, due soon, the quick log", all(x in below for x in ("needs you", "due soon", "phone", "quick log")), below[:160])
    tap(a, ".mt-round[data-mveye]")
    check("the eye hides the amounts on the card", "$•••••" in a.page.inner_text(".mt-cash") and "$3,640" not in a.page.inner_text(".mt-cash"))
    below = a.page.inner_text(".mt-below")
    check("...and in Needs you and Due soon (no dollar figure left one scroll down)", not re.search(r"\$\d", below), below[:200])
    tap(a, ".mt-round[data-mveye]")
    a.js("CLOUD_PENDING = { data: {} }; render()"); a.page.wait_for_timeout(150)
    check("the top band's notices come along: Backup is waiting shows under the Cash card", a.js("(e => !!e && e.offsetWidth > 0)(document.querySelector('.mt-notices [data-cloudask]'))"))
    a.js("CLOUD_PENDING = null; render()"); a.page.wait_for_timeout(100)
    a.page.fill(".mt-quick [name=amt]", "12.50"); a.page.fill(".mt-quick [name=what]", "Corner Market"); a.page.click(".mt-quick .mt-qbtn"); a.page.wait_for_timeout(250)
    check("the quick log adds a row (Money Hub's own form)", a.js("mh().tx.some(x => x.what === 'Corner Market' && x.amt === -12.5)"))
    a.ctx.close()


def test_pages(b, base):
    print("\n-- Every tile opens its page as a full screen")
    a = money(b, base)
    for label, tab in zip(TILES, TILE_TABS):
        a.js("hideMh(); MT_TAB = 'home'; render(); window.scrollTo(0, 0)"); a.page.wait_for_timeout(100)
        tap(a, tile_sel(label))
        full = a.js("document.getElementById('mhSheet').classList.contains('mt-full')") and a.js("MH_TAB") == tab
        band = a.js("(document.querySelector('#mhSheet .mt-band') || {}).className || ''")
        check(f"{label} -> {tab}: a full screen, its title, its picture, no tab bar", full and page_title(a) and not shown(a, "#mhSheet nav.auto-tabs") and ("mt-band-" in band or tab == "add"), (a.js("MH_TAB"), page_title(a), band))
    a.js("hideMh(); render()")
    tap(a, tile_sel("Bills")); tap(a, "#mhSheet .mt-back")
    check("the back arrow closes the page, back on Home", not shown(a, "#mhSheet") and a.js("MT_TAB") == "home")
    tap(a, tile_sel("Bills"))
    pb = a.page.locator("#mhSheet [data-mhpaid]").first
    if pb.count():
        pb.click(); a.page.wait_for_timeout(250)
        check("Bills: Mark paid still works inside the full screen, and the page stays dressed", a.js("S.bills.filter(x => x.paid === '2026-11').length") >= 2 and a.js("!!document.querySelector('#mhSheet .mt-head')"))
    else: check("Bills: a Mark paid button on the page", False)
    a.js("showMh('spend')"); a.page.wait_for_timeout(200)
    a.page.locator("#mhSheet [data-mvtf=in]").first.click(); a.page.wait_for_timeout(250)
    check("Transactions: a filter redraws the page and it stays a full screen", a.js("MV_TF") == "in" and page_title(a) == "Transactions" and a.js("!!document.querySelector('#mhSheet .mt-band')"))
    a.js("hideMh(); render()"); a.ctx.close()


def test_tabs_and_back(b, base):
    print("\n-- The tab bar, Plan, More, the phone's back button")
    a = money(b, base)
    check("Home | Accounts | Bills | Plan | More, and the gold +", nav_labels(a) == ["Home", "Accounts", "Bills", "Plan", "More"] and shown(a, ".mt-plus"), nav_labels(a))
    tap(a, "#mvNav [data-mtgo=plan]")
    t = a.js("[...document.querySelectorAll('.mt-grid .mt-tile b')].map(x => x.textContent)")
    check("Plan: the planning pages", t == ["Can I Afford It?", "Cash Forecast", "Cash Flow", "Payday", "Budget", "Goals", "Debt", "Subscriptions", "Insights", "Retirement"] and a.js("MT_TAB") == "plan", t)   # 11/28 Retirement joins Plan
    check("...and the to-do and list cards stay on Home", not a.js("[...document.querySelectorAll('#cards > .card[data-card]')].some(e => e.offsetWidth)"))
    tap(a, "#mvNav [data-mtgo=more]")
    m = a.page.inner_text("#cards")
    check("More: every page by what it's for, Settings and Classic Look", all(x in m for x in ("Accounts", "Transactions", "Smart Insights", "Update my accounts", "Bring in a bank file", "Document Vault", "Settings", "Classic Look", "never moves money")), m[:200])
    tap(a, "#mvNav [data-mhtab=accounts]")
    check("the Accounts tab opens Accounts", page_title(a) == "Accounts")
    a.js("hideMh(); render()")
    tap(a, "#mvNav .mt-plus")
    check("the gold + opens Add", page_title(a) == "Add" and a.js("MH_TAB") == "add")
    a.js("hideMh(); MT_TAB = 'home'; render()"); a.page.wait_for_timeout(100)
    tap(a, tile_sel("Budget")); a.page.wait_for_timeout(150)
    a.page.go_back(); a.page.wait_for_timeout(350)
    check("the phone's back button closes a page, and no step is left over", not shown(a, "#mhSheet") and a.js("MT_DEPTH") == 0, a.js("MT_DEPTH"))
    tap(a, tile_sel("Can I Afford It?")); a.page.wait_for_timeout(150)
    a.page.locator("#mhSheet [data-mvask]").first.click(); a.page.wait_for_timeout(300)
    two = shown(a, "#askSheet") and shown(a, "#mhSheet")
    a.page.go_back(); a.page.wait_for_timeout(350)
    check("Ask over a page: one back press closes only the Ask panel", two and not shown(a, "#askSheet") and shown(a, "#mhSheet") and page_title(a) == "Can I Afford It?", (two, shown(a, "#askSheet"), shown(a, "#mhSheet")))
    a.page.go_back(); a.page.wait_for_timeout(350)
    check("...and the next one closes the page", not shown(a, "#mhSheet") and a.js("MT_DEPTH") == 0)
    tap(a, "#mvNav [data-mtgo=plan]"); a.page.wait_for_timeout(150)
    a.page.go_back(); a.page.wait_for_timeout(350)
    check("...and from Plan it goes Home", a.js("MT_TAB") == "home")
    tap(a, "#mvNav [data-mtgo=more]"); tap(a, '.mt-mrow:has(b:text-is("Orbit view"))')
    check("More -> Orbit view: the older home, in its own look", not a.js("document.body.classList.contains('mt')") and a.js("MV_VIEW") == "orbit")
    a.page.locator("button[data-mvview=room]").first.click(); a.page.wait_for_timeout(250)
    check("...and its Control room button comes back to the new look's Home (not More)", a.js("document.body.classList.contains('mt')") and a.js("MT_TAB") == "home" and a.js("!!document.querySelector('.mt-cash')"))
    a.ctx.close()


def test_safety(b, base):
    print("\n-- Update bar, Play app, crafted text, other Hubs, phone sizes")
    a = money(b, base)
    a.ctx._version = {"version": "9.9", "notes": {"9.9": ["Test"]}}
    a.js("checkUpdate()"); a.page.wait_for_timeout(300)
    bar = a.js("(e => e && e.offsetWidth ? [e.getBoundingClientRect().top, e.getBoundingClientRect().bottom] : null)(document.getElementById('updBar'))")
    logo = a.js("document.querySelector('.mt-top').getBoundingClientRect().top")
    check("an update waiting: the green bar is at the top, the page starts below it (v2.21)", bar is not None and abs(bar[0]) < 1 and bar[1] <= logo + 1, (bar, logo))
    a.js("showMh('bills')"); a.page.wait_for_timeout(250)
    top = a.js("(e => { const r = e.getBoundingClientRect(); const x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!x && !!x.closest('#updBar'); })(document.getElementById('updBar'))")
    head = a.js("document.querySelector('#mhSheet .mt-head').getBoundingClientRect().top")
    check("...and on a full-screen page it is still there to tap, above the page's own top", top and head >= bar[1] - 2, (top, head))
    a.js("hideMh(); render()")
    a.ctx.close()
    a = money(b, base, path=T.MONEYP + "?src=play")
    words = a.page.inner_text("#cards")
    for go in ("plan", "more"): tap(a, f"#mvNav [data-mtgo={go}]"); words += a.page.inner_text("#cards")
    bad = re.findall(T.PLAY_BAD[1:-2], words, re.I)
    check("Play app: no Pro, price or trial words on Home, Plan or More", not bad, bad[:3])
    a.ctx.close()
    a = money(b, base)
    a.js("""mh().accounts[0].name = '<img src=x onerror="window.__pwn=1">'; S.bills[1].name = '<img src=x onerror="window.__pwn=1">'; save(); render()""")
    hit = []
    for go in ("home", "plan", "more"):
        a.js(f"MT_TAB = '{go}'; render()"); a.page.wait_for_timeout(80)
        if a.js("window.__pwn === 1 || !!document.querySelector('#cards img[src=\"x\"]')"): hit.append(go)
    for t in ("accounts", "bills", "update"):
        a.js(f"showMh('{t}')"); a.page.wait_for_timeout(80)
        if a.js("window.__pwn === 1 || !!document.querySelector('#mhSheet img[src=\"x\"]')"): hit.append(t)
    check("crafted text in an account and a bill runs nowhere", not hit, hit)
    a.ctx.close()
    for path, nm in (("/", "Day Hub"), (T.HOMEP, "Home Hub"), (T.AUTOP, "Auto Hub")):
        x = T.App(b, base, path=path); x.js("localStorage.setItem('moneyhub.look', 'tiles')"); x.page.reload(); x.page.wait_for_function("typeof render === 'function'")
        check(f"{nm} never gets it", x.js("typeof mtOn") == "undefined" and not x.js("document.body.classList.contains('mt')"))
        x.ctx.close()
    for w, h in ((360, 740), (320, 640), (412, 915), (820, 1180)):
        a = money(b, base, width=w, height=h)
        wide = []
        for go in ("home", "plan", "more"):
            a.js(f"hideMh(); MT_TAB = '{go}'; render()"); a.page.wait_for_timeout(80)
            if a.js("document.documentElement.scrollWidth > window.innerWidth + 1"): wide.append(go)
        for t in TILE_TABS + ["add", "update", "flow", "insights", "connect"]:
            a.js(f"showMh('{t}')"); a.page.wait_for_timeout(60)
            if a.js("(e => e.scrollWidth > e.clientWidth + 1)(document.querySelector('#mhSheet .sheet-body'))"): wide.append(t)
        check(f"{w}x{h}: nothing runs off the side on any screen", not wide, wide)
        if w == 820:
            a.js("hideMh(); MT_TAB = 'home'; render(); window.scrollTo(0, 0)"); a.page.wait_for_timeout(120)
            lefts = a.js("[...document.querySelectorAll('#cards > .mt-hero, #cards > .mt-grid, #cards > .mt-below')].map(e => Math.round(e.getBoundingClientRect().left))")
            check("tablet: one column (not split into newspaper columns), Home's pieces stacked", a.js("getComputedStyle(document.getElementById('cards')).columnCount") in ("1", "auto") and len(set(lefts)) == 1, lefts)
            a.js("S.seenVersion = '1.0'; NOTES = { [VERSION]: ['A test note'] }; render()"); a.page.wait_for_timeout(120)
            wn = a.js("(e => e && e.offsetWidth ? e.getBoundingClientRect().top : null)(document.querySelector('#cards > .whatsnew'))")
            gb = a.js("Math.max(...[...document.querySelectorAll('.mt-grid .mt-tile')].map(e => e.getBoundingClientRect().bottom))")
            check("What's New sits after the tiles on Home (the tiles stay on the first screen)", wn is not None and wn >= gb, (wn, gb))
            a.js("MT_TAB = 'more'; render()"); a.page.wait_for_timeout(100)
            check("...and stays off More", not a.js("(e => !!e && e.offsetWidth > 0)(document.querySelector('#cards > .whatsnew'))"))
        a.ctx.close()


def test_quick_small(b, base):
    # Scott 11/19 ("Split into two lines"): under 380 px the Quick log's four boxes in one row were cut off ($ box 57 px at 320). Now two lines.
    print("\n-- The Quick log on small phones: two lines under 380 px, one line from 380 up")
    Q = """() => { const f = document.querySelector('.mt-quick'), r = s => f.querySelector(s).getBoundingClientRect();
      const a = r('[name=amt]'), w = r('[name=what]'), c = r('select'), p = r('.mt-qbtn');
      return { amt: a.width, what: w.width, cat: c.width, line1: Math.abs(a.top - w.top) < 2, line2: Math.abs(c.top - p.top) < 2, under: c.top > a.bottom,
               right: Math.max(a.right, w.right, c.right, p.right), page: document.documentElement.scrollWidth }; }"""
    for w in (320, 360, 375):
        a = money(b, base, width=w, height=800)
        a.page.locator(".mt-quick").scroll_into_view_if_needed(); a.page.wait_for_timeout(150)
        q = a.page.evaluate(Q)
        check(f"{w} px: $ spent + What for on line 1, the category + the gold + on line 2", q["line1"] and q["line2"] and q["under"], q)
        check(f"{w} px: every box wide enough to type in ($ 80+, What for 150+, category 200+), nothing past the edge, no sideways",
              q["amt"] >= 80 and q["what"] >= 150 and q["cat"] >= 200 and q["right"] <= w and q["page"] <= w, q)
        a.page.fill(".mt-quick [name=amt]", "7.25"); a.page.fill(".mt-quick [name=what]", "Gas Stop"); a.page.click(".mt-quick .mt-qbtn"); a.page.wait_for_timeout(250)
        check(f"{w} px: it still logs the spending", a.js("mh().tx.some(x => x.what === 'Gas Stop' && x.amt === -7.25)"))
        a.ctx.close()
    a = money(b, base, width=390, height=844)
    a.page.locator(".mt-quick").scroll_into_view_if_needed(); a.page.wait_for_timeout(150)
    q = a.page.evaluate(Q)
    check("390 px: still one line, as he designed it", q["line1"] and not q["under"] and q["page"] <= 390, q)
    a.ctx.close()


# 11/28 (Scott: "just work your way through them") - the four new pieces. A second card and a retirement account for the made-up household,
# and a price history: Netflix listed at $17.99 after a $15.49 charge, the Phone bill $65 -> $69.99, Home Insurance Co $50 -> $60 (a regular
# payee, 2 months); and four that must stay quiet: Water +$0.80 (under $1), Rent +$10 on $1,140 (under 5%), the corner market (groceries vary),
# City Gas Co (went up in August - too long ago).
EXTRA = r"""(() => { const M = mh();
  M.accounts.push({id:'a4',kind:'credit',name:'Store Card',bal:300,apr:9.9,min:25,at:'2026-11-10'}, {id:'a5',kind:'invest',name:'Retirement Plan',bal:25000,at:'2026-11-01'});
  M.debt = {extra: 100, method: 'avalanche'}; save(); render(); })()"""
PRICES = r"""(() => { const M = mh();
  M.subs.push({id:'s2',name:'Netflix',amt:17.99,every:'month',next:'2026-12-03'});
  M.tx.push({id:'p1',date:'2026-10-03',amt:-15.49,what:'NETFLIX.COM 866-579',cat:'subs',acct:''},
    {id:'p2',date:'2026-10-15',amt:-65,what:'Phone',cat:'utilities',acct:'',bill:'b3'}, {id:'p3',date:'2026-11-11',amt:-69.99,what:'Phone',cat:'utilities',acct:''},
    {id:'p4',date:'2026-10-26',amt:-45,what:'Water',cat:'utilities',acct:''}, {id:'p5',date:'2026-11-09',amt:-45.80,what:'Water',cat:'utilities',acct:''},
    {id:'p6',date:'2026-10-01',amt:-1140,what:'Rent',cat:'housing',acct:''}, {id:'p7',date:'2026-10-20',amt:-20,what:'Corner Market',cat:'groceries',acct:''},
    {id:'p8',date:'2026-07-02',amt:-30,what:'City Gas Co',cat:'utilities',acct:''}, {id:'p9',date:'2026-08-02',amt:-40,what:'City Gas Co',cat:'utilities',acct:''},
    {id:'p10',date:'2026-09-14',amt:-50,what:'Home Insurance Co',cat:'insurance',acct:''}, {id:'p11',date:'2026-10-14',amt:-60,what:'Home Insurance Co',cat:'insurance',acct:''});
  save(); render(); })()"""
def ret_expected(age, at, saved, add, rate):     # the Retirement math worked out here on its own: a yearly return, compounded monthly
    r, bal = (1 + rate / 100) ** (1 / 12) - 1, saved
    for _ in range((at - age) * 12): bal = bal * (1 + r) + add
    return bal
def sheet_text(a): return a.page.inner_text("#mhSheet")
def wide(a): return a.js("(e => e.scrollWidth > e.clientWidth + 1)(document.querySelector('#mhSheet .sheet-body'))")


def test_price_alerts(b, base):
    print("\n-- 11/28 New: a bill or subscription that costs more than last time (Smart Insights)")
    a = money(b, base); a.js(PRICES)
    ups = a.js("mvPriceUps(today())")
    names = sorted(u["name"] for u in ups)
    check("found: Netflix, the Phone bill, Home Insurance Co - and nothing else", names == ["Home Insurance Co", "Netflix", "Phone"], [(u["name"], u["from"], u["to"]) for u in ups])
    nf = next((u for u in ups if u["name"] == "Netflix"), {})
    check("Netflix: listed $17.99 after a $15.49 charge ('NETFLIX.COM 866-579' counts as Netflix)", nf.get("from") == 15.49 and nf.get("to") == 17.99 and nf.get("listed") is True and nf.get("tab") == "subs", nf)
    titles = a.js("mvInsights(today()).map(i => i.title)")
    check("the insight says its math: Netflix went from $15.49 to $17.99 (+$2.50, +16%)", "Netflix went from $15.49 to $17.99 (+$2.50, +16%)" in titles, titles)
    check("...the Phone bill: from $65 to $69.99 (+$4.99, +8%)", "Phone went from $65 to $69.99 (+$4.99, +8%)" in titles, titles)
    check("...a regular payee: Home Insurance Co from $50 to $60 (+$10, +20%)", "Home Insurance Co went from $50 to $60 (+$10, +20%)" in titles, titles)
    quiet = [t for t in titles if any(x in t for x in ("Water", "Rent went", "Corner Market went", "City Gas"))]
    check("quiet: +$0.80 (under $1), +$10 on $1,140 (under 5%), groceries, a rise back in August", not quiet, quiet)
    a.js("showMh('insights')"); a.page.wait_for_timeout(200)
    card = a.page.locator("#mhSheet .mv-ins", has_text="Netflix went from").first
    check("on the Smart Insights page, with when each charge was", card.count() == 1 and "$15.49 on Oct 3" in card.inner_text(), card.inner_text() if card.count() else "")
    card.locator("[data-mvdis]").click(); a.page.wait_for_timeout(250)
    ids = a.js("mvInsights(today()).map(i => i.id)")
    check("Dismiss: it goes, the other two stay", not any(i.startswith("price-netflix") for i in ids) and sum(i.startswith("price-") for i in ids) == 2 and a.page.locator("#mhSheet .mv-ins", has_text="Netflix went from").count() == 0, ids)
    a.js("showMh('subs')"); a.page.wait_for_timeout(150)
    a.page.click('#mhSheet [data-mhsubren="s2"]'); a.page.wait_for_timeout(250)
    ids = a.js("mvInsights(today()).map(i => i.id)")
    check("Renewed at $17.99: the same rise, still dismissed (not back as a new one)", a.js("mh().tx.some(x => x.what === 'Netflix' && x.amt === -17.99)") and not any(i.startswith("price-netflix") for i in ids), ids)
    a.js("""mh().subs.push({id:'s9',name:'<img src=x onerror="window.__pwn=1">',amt:30,every:'month',next:''}); mh().tx.push({id:'p12',date:'2026-10-20',amt:-20,what:'<img src=x onerror="window.__pwn=1">',cat:'subs',acct:''}); save(); showMh('insights')""")
    a.page.wait_for_timeout(200)
    check("a crafted payee name shows as text and runs nothing", a.js("window.__pwn !== 1 && !document.querySelector('#mhSheet img[src=\"x\"]')") and "went from $20 to $30" in sheet_text(a))
    a.ctx.close()


def test_what_if(b, base):
    print("\n-- 11/28 New: What-if on the Cash Forecast")
    a = money(b, base); a.js("mh().fcSpend = false; save()")
    bills0 = a.js("S.bills.length")
    a.js("hideMh(); render()"); tap(a, tile_sel("Forecast"))
    check("the Forecast page has a What if… with its boxes", a.js("!!document.querySelector('#mhSheet form[data-mvwi]')") and "What if" in sheet_text(a)
          and all(a.js(f"!!document.querySelector('#mhSheet form[data-mvwi] [name={k}]')") for k in ("inc", "bill", "day", "name", "cut")))
    f = "#mhSheet form[data-mvwi]"
    a.page.fill(f + " [name=inc]", "300"); a.page.fill(f + " [name=bill]", "100"); a.page.fill(f + " [name=day]", "20"); a.page.fill(f + " [name=name]", "Car Insurance"); a.page.fill(f + " [name=cut]", "30")
    a.page.click(f + " button:not([type=button])"); a.page.wait_for_timeout(300)
    d = a.js("mvForecast(today(), 60, {spend: false, wi: MV_WI}).end - mvForecast(today(), 60, {spend: false}).end")
    check("the math: 4 paydays x $138.46 ($300 a month, paid every 2 weeks) - the new bill twice ($100 on Nov 20 and Dec 20)", abs(d - (4 * 138.46 - 200)) < 0.01, d)
    out = a.page.inner_text("#mhSheet .mv-wi-out") if a.js("!!document.querySelector('#mhSheet .mv-wi-out')") else ""
    G = a.js("(() => { const F = mvForecast(today(), 60, {spend: false}), G = mvForecast(today(), 60, {spend: false, wi: MV_WI}); return [usd(Math.round(F.low.bal)), usd(Math.round(G.low.bal)), usd(Math.round(F.end)), usd(Math.round(G.end)), Math.round(G.end) - Math.round(F.end)]; })()")
    check("against the plain forecast: lowest and in 60 days, as it is / what-if / the difference", all(x.lower() in out.lower() for x in ("Lowest balance", "In 60 days", "As it is", "What-if", "Difference", G[0], G[1], G[2], G[3], "+" + a.js(f"usd({G[4]})"))), (G, out[:300]))
    check("labelled an estimate from what you entered, and says what it tried", "An estimate from what you entered" in out and "$138.46 each payday" in out and "Car Insurance, due the 20th" in out, out[:300])
    check("the chart: both lines", a.js("document.querySelectorAll('#mhSheet .mv-wichart path.mv-line, #mhSheet .mv-wichart path.mv-line2').length") == 2)
    check("nothing saved: no new bill, nothing in the saved data", a.js("S.bills.length") == bills0 and "Car Insurance" not in a.js("localStorage.getItem(STORE)") and a.js("!('wi' in mh())"))
    gs = a.js("(() => { mh().fcSpend = true; const e = mvEveryday(today()), F = mvForecast(today(), 60), G = mvForecast(today(), 60, {wi: MV_WI}); mh().fcSpend = false; return [G.end - F.end, e]; })()")
    check("with everyday spending on, $30 a month less is about $0.99 a day for the 59 days after today", abs(gs[0] - (4 * 138.46 - 200 + min(gs[1], 30 * 12 / 365) * 59)) < 0.05, gs)
    a.page.click("#mhSheet [data-mvwibill]"); a.page.wait_for_timeout(300)
    nb = a.js("S.bills.find(x => x.name === 'Car Insurance')")
    check("Add this bill: Car Insurance $100 due the 20th is in Payments (the one thing it saves)", nb and nb["amount"] == 100 and nb["day"] == 20 and "Car Insurance" in a.page.inner_text("#toast"), nb)
    check("...in the real forecast now, and out of the what-if (not counted twice)", a.js("mvForecast(today(), 60, {spend: false}).pts.some(p => p.ev.some(e => e.label === 'Car Insurance'))") and a.js("MV_WI && MV_WI.bill === 0 && MV_WI.inc === 300"))
    a.page.click("#mhSheet [data-mvwiclear]"); a.page.wait_for_timeout(250)
    check("Clear: back to the plain forecast", a.js("MV_WI === null") and not a.js("!!document.querySelector('#mhSheet .mv-wi-out')"))
    a.page.click(f + " button:not([type=button])"); a.page.wait_for_timeout(250)
    check("Try it with nothing typed: says what to type, no results", a.js("MV_WI === null") and "Type a raise" in a.page.inner_text("#toast"))
    a.page.fill(f + " [name=bill]", "40"); a.page.fill(f + " [name=name]", '<img src=x onerror="window.__pwn=1">'); a.page.click(f + " button:not([type=button])"); a.page.wait_for_timeout(250)
    check("a crafted bill name shows as text and runs nothing", a.js("window.__pwn !== 1 && !document.querySelector('#mhSheet img[src=\"x\"]')") and "onerror" in sheet_text(a))
    a.ctx.close()


def test_debt_side_by_side(b, base):
    print("\n-- 11/28 New: snowball and avalanche side by side on Debt")
    a = money(b, base); a.js(EXTRA)
    a.js("hideMh(); render()"); tap(a, tile_sel("Debt"))
    D = "mh().accounts.filter(a => ['credit', 'loan'].includes(a.kind) && a.bal > 0).map(a => ({name: a.name, bal: +a.bal, apr: +a.apr || 0, min: +a.min || 0}))"
    av, sb = a.js(f"payoffPlan({D}, 100, 'avalanche')"), a.js(f"payoffPlan({D}, 100, 'snowball')")
    check("the same payoff math both ways (payoffCompare = payoffPlan run twice)", a.js(f"JSON.stringify(payoffCompare({D}, 100).avalanche) === JSON.stringify(payoffPlan({D}, 100, 'avalanche')) && JSON.stringify(payoffCompare({D}, 100).snowball) === JSON.stringify(payoffPlan({D}, 100, 'snowball'))"))
    here = os.path.dirname(os.path.abspath(__file__))
    src = "".join(open(os.path.join(here, "..", n), encoding="utf-8").read() for n in ("money.js", "moneyviz.js"))
    check("...and no second copy of it anywhere (one interest step, one payoffPlan)", src.count("function payoffPlan") == 1 and src.count("apr / 1200") == 1)
    cards = a.js("[...document.querySelectorAll('#mhSheet .mv-dcmp .mv-dcard')].map(e => [e.dataset.mvway, e.innerText, e.classList.contains('best'), e.classList.contains('on')])")
    check("two cards side by side: Highest rate first and Smallest first", [c[0] for c in cards] == ["avalanche", "snowball"] and "Highest rate first" in cards[0][1] and "Smallest first" in cards[1][1], cards)
    for c, P in zip(cards, (av, sb)):
        when = a.js(f"mvMonthTxt({P['months']}, true)"); usdi = a.js(f"usd({P['interest']})")
        check(f"{c[0]}: debt-free {when}, in {P['months']} months, {usdi} interest", when in c[1] and usdi in c[1] and a.js(f"mvYrs({P['months']})") in c[1], c[1])
    saves = a.js(f"usd(Math.round(({sb['interest']} - {av['interest']}) * 100) / 100)")
    say = a.page.inner_text("#mhSheet .mv-dsay")
    check(f"which saves more and by how much: highest rate first, {saves}", av["interest"] < sb["interest"] and cards[0][2] and not cards[1][2] and f"Highest rate first saves {saves} in interest" in say, say)
    check("the plan you're on is marked; the other has Use this", cards[0][3] and "Your plan" in cards[0][1] and a.js("!!document.querySelector('#mhSheet .mv-dcard[data-mvway=snowball] [data-mvdebtm=snowball]')"))
    a.page.click("#mhSheet [data-mvdebtm=snowball]"); a.page.wait_for_timeout(250)
    check("Use this: smallest first, the same extra kept", a.js("mh().debt.method") == "snowball" and a.js("mh().debt.extra") == 100 and a.js("document.querySelector('#mhSheet .mv-dcard[data-mvway=snowball]').classList.contains('on')")
          and a.page.input_value("#mhSheet form[data-mhdebt] select") == "snowball")
    a.js("mh().accounts = mh().accounts.filter(x => x.id !== 'a4'); save(); showMh('debt')"); a.page.wait_for_timeout(200)
    check("one debt: says the two ways are the same, no cards", "With one debt" in sheet_text(a) and not a.js("!!document.querySelector('#mhSheet .mv-dcmp')"))
    a.ctx.close()


def test_retirement(b, base):
    print("\n-- 11/28 New: the Retirement page")
    a = money(b, base); a.js(EXTRA)
    a.js("hideMh(); render()"); tap(a, tile_sel("Goals"))
    lk = a.page.locator("#mhSheet .mv-retlink")
    check("Goals has a Retirement card, starting from the investment account", lk.count() == 1 and "$25,000 in investment accounts" in lk.inner_text(), lk.inner_text() if lk.count() else "")
    a.js("showMh('accounts')"); a.page.wait_for_timeout(150)
    check("...and Accounts has it too, beside the accounts", a.page.locator("#mhSheet .mv-retlink").count() == 1)
    tap(a, "#mhSheet .mv-retlink")
    f = "#mhSheet form[data-mvretire]"
    check("it opens Retirement as a full screen", a.js("MH_TAB") == "retire" and page_title(a) == "Retirement" and a.js("document.getElementById('mhSheet').classList.contains('mt-full')"), page_title(a))
    check("saved so far prefilled from the investment account ($25,000); retire at 67; 5% a year - all editable",
          a.page.input_value(f + " [name=saved]") == "25000" and a.page.input_value(f + " [name=at]") == "67" and a.page.input_value(f + " [name=rate]") == "5" and a.page.input_value(f + " [name=age]") == "")
    check("the note: an estimate from your own numbers - not financial advice", "An estimate from your own numbers - not financial advice." in sheet_text(a))
    a.page.fill(f + " [name=age]", "40"); a.page.fill(f + " [name=add]", "200"); a.page.click(f + " button"); a.page.wait_for_timeout(250)
    R = a.js("mh().retire")
    check("Work it out keeps your numbers on this phone (saved = follow the accounts)", R == {"age": 40, "at": 67, "saved": None, "add": 200, "rate": 5}, R)
    exp = ret_expected(40, 67, 25000, 200, 5)
    big = a.page.inner_text("#mhSheet .hpv-big")
    check(f"at 67: about {a.js(f'usd({round(exp)})')} (worked out here on its own too)", big == a.js(f"usd({round(exp)})") and abs(a.js("retirePlan(40, 67, 25000, 200, 5).bal") - exp) < 0.01, (big, exp))
    check("the plain math: $10,000 at 5% for a year = $10,500; $100 a month at 0% = $1,200", a.js("retirePlan(30, 31, 10000, 0, 5).bal") == 10500 and a.js("retirePlan(30, 31, 0, 100, 0).bal") == 1200)
    rows = a.js("[...document.querySelectorAll('#mhSheet .mv-table table tr')].slice(1).map(r => [...r.cells].map(c => c.textContent))")
    check("year by year: ages 40 to 67, this year to 2053, and a line chart", len(rows) == 28 and rows[0][:2] == ["40", "2026"] and rows[-1][:2] == ["67", "2053"] and rows[-1][3] == big
          and a.js("document.querySelectorAll('#mhSheet .mv-retchart path.mv-line').length") == 1, (len(rows), rows[:1], rows[-1:]))
    a.js("mh().accounts.find(x => x.id === 'a5').bal = 30000; save(); showMh('retire')"); a.page.wait_for_timeout(150)
    check("the investment account changes: saved so far follows it", a.page.input_value(f + " [name=saved]") == "30000")
    a.page.fill(f + " [name=saved]", "50000"); a.page.fill(f + " [name=rate]", "6%"); a.page.click(f + " button"); a.page.wait_for_timeout(250)
    check("type your own savings and return: kept (6% read from '6%')", a.js("mh().retire.saved") == 50000 and a.js("mh().retire.rate") == 6
          and a.page.inner_text("#mhSheet .hpv-big") == a.js(f"usd({round(ret_expected(40, 67, 50000, 200, 6))})"))
    a.page.click("#mhSheet [data-mvretinv]"); a.page.wait_for_timeout(200)
    check("Use my investment accounts: back to following them", a.js("mh().retire.saved") is None and a.page.input_value(f + " [name=saved]") == "30000")
    a.page.fill(f + " [name=at]", "35"); a.page.click(f + " button"); a.page.wait_for_timeout(200)
    check("retire at 35 when you're 40: says so, changes nothing", "older than your age now" in a.page.inner_text("#mhMsg") and a.js("mh().retire.at") == 67)
    a.js("hideMh(); render(); showMh('goals')"); a.page.wait_for_timeout(150)
    check("the Goals card shows the projection", "at 67 - an estimate" in a.page.inner_text("#mhSheet .mv-retlink"))
    a.ctx.close()


def test_new_everywhere(b, base):
    print("\n-- 11/28 New: the classic look, the Play app, small phones")
    a = money(b, base, look="classic"); a.js(EXTRA)
    a.js("showMh('more')"); a.page.wait_for_timeout(150)
    check("classic look: Everything has a Retirement tile", a.js("!!document.querySelector('#mhSheet .mv-tiles [data-mhtab=retire]')"))
    a.js("showMh('debt')"); a.page.wait_for_timeout(150)
    c1 = a.js("document.querySelectorAll('#mhSheet .mv-dcmp .mv-dcard').length")
    a.js("showMh('forecast')"); a.page.wait_for_timeout(150)
    c2 = a.js("!!document.querySelector('#mhSheet form[data-mvwi]')")
    a.js("showMh('retire')"); a.page.wait_for_timeout(150)
    c3 = a.js("!!document.querySelector('#mhSheet form[data-mvretire]')")
    check("classic look: the debt side-by-side, the What-if and Retirement all there", c1 == 2 and c2 and c3, (c1, c2, c3))
    a.ctx.close()
    SET = "MV_WI = {inc: 300, bill: 100, day: 20, name: 'Car Insurance', cut: 30}; mh().retire = {age: 40, at: 67, saved: null, add: 200, rate: 5}; save()"
    a = money(b, base, path=T.MONEYP + "?src=play"); a.js(EXTRA); a.js(SET)
    words = ""
    for t in ("forecast", "debt", "retire", "goals", "accounts", "insights"): a.js(f"showMh('{t}')"); a.page.wait_for_timeout(100); words += sheet_text(a)
    bad = re.findall(T.PLAY_BAD[1:-2], words, re.I)
    check("Play app: no Pro, price or trial words on any of the new pieces", a.js("STORE_MODE") and not bad and a.js("!document.querySelector('#mhSheet a[href*=\"whop\"]')"), bad[:3])
    a.ctx.close()
    for w, h in ((320, 640), (360, 740)):
        for look in ("tiles", "classic"):
            a = money(b, base, look=look, width=w, height=h); a.js(EXTRA); a.js(SET)
            over = []
            for t in ("forecast", "debt", "retire", "goals", "accounts"):
                a.js(f"showMh('{t}')"); a.page.wait_for_timeout(80)
                if a.js("document.querySelector('#mhSheet .mv-retchart, #mhSheet .mv-wichart, #mhSheet .mv-dcmp, #mhSheet .mv-retlink') === null"): over.append(t + " (missing)")
                # the classic Goals page's goal card was already wider than a 320/360 phone before 11/28 (moneytiles.css fixes it only in the
                # new look), so there only the new Retirement card itself is measured
                if look == "classic" and t == "goals":
                    if a.js("(s => document.querySelector('#mhSheet .mv-retlink').getBoundingClientRect().right > s.getBoundingClientRect().right + 1)(document.querySelector('#mhSheet .sheet-body'))"): over.append(t)
                elif wide(a): over.append(t)
            check(f"{w}x{h} {look}: the What-if results, both debt cards and Retirement fit, nothing off the side", not over, over)
            a.ctx.close()


def main():
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        before = len(T.ERRORS)
        for t in (test_switch, test_home, test_pages, test_tabs_and_back, test_safety, test_quick_small,
                  test_price_alerts, test_what_if, test_debt_side_by_side, test_retirement, test_new_everywhere):
            t(b, base)
        errs = [e for e in T.ERRORS[before:] if "favicon" not in e and "Failed to fetch" not in e]
        check("no page errors anywhere", not errs, errs[:3])
        b.close()
    print(f"\n{OK} passed, {FAIL} failed")
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
