"""
SAVE AS: test_money_refer.py   LOCATION: C:/MarvelApps/dayhub/tests/test_money_refer.py

MONEY HUB INVITE LINKS (money.js MH_REFER / mhReferCardHtml, Scott 12/06: "https://atlasfin.onelink.me/TcYm/a94aa5t3 referal altas" ->
"maybe money hub"; "we need to always advertise referals anywhere we can"). Drives the real Money Hub with test_money_tiles.py's helpers
(made-up household, fake network, frozen clock). Checks: the new look's Home card (Atlas, what it is, the link opens his invite in a new tab,
the referral note, the X); More lists every link with no X; X takes it off Home only, stays off after a reload, still in More; the
classic control room and the Orbit view show the card, the control room's More lists it; never in the Google Play app (any look); never in
Day Hub; a phone that can't save still takes it off Home for the visit; fits a 320 px phone; no page errors.

RUN:   python tests/test_money_refer.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
import test_money_tiles as MT
from playwright.sync_api import sync_playwright

URL = "https://atlasfin.onelink.me/TcYm/a94aa5t3"
OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}")
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}")

CARD = """(sel) => { const c = document.querySelector(sel); if (!c) return null; const a = c.querySelector('a.mh-refer-go');
  return { text: c.innerText, href: a && a.getAttribute('href'), target: a && a.target, rel: a && a.rel, x: c.querySelectorAll('[data-mhrefhide]').length,
    h: c.getBoundingClientRect().height }; }"""


def test_new_look(b, base):
    print("\n-- The new look (every customer): Home's card, More's list, the X")
    a = MT.money(b, base, look=None)
    check("a customer is on the new look", a.js("mtOn()") and a.js("!!document.querySelector('.mt-cash')"))
    c = a.js(CARD, "#cards .mh-refer.mt-card")
    check("Home has the invite card", bool(c) and c["h"] > 0, c)
    if c:
        check("it names Atlas and says what it is", "Atlas" in c["text"] and "A rewards credit card app." in c["text"], c["text"][:200])
        check("Open goes to his invite link, in a new tab, noopener", c["href"] == URL and c["target"] == "_blank" and "noopener" in c["rel"], c)
        check("it says it is a referral link", "Referral link: we may get a reward if you join" in c["text"], c["text"][-200:])
        check("Home's card has the X", c["x"] == 1, c)
    check("the card sits below the quick log", a.js("(() => { const q = document.querySelector('.mt-below'), r = document.querySelector('#cards .mh-refer'); return !!q && !!r && !!(q.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING); })()"))
    # never reach the real link from a test (it would count as a tap on his invite): the new tab gets a stand-in page
    a.ctx.route("https://atlasfin.onelink.me/**", lambda r: r.fulfill(status=200, content_type="text/html", body="<p>stand-in</p>"))
    with a.ctx.expect_page() as pg:
        a.page.click("#cards .mh-refer a.mh-refer-go")
    pg.value.wait_for_load_state()
    check("tapping Open opens his invite link in a new tab", pg.value.url == URL, pg.value.url)
    pg.value.close()
    check("Money Hub stays where it was", a.js("!!document.querySelector('.mt-cash')") and a.js("MT_TAB") == "home")

    MT.tap(a, '#mvNav [data-mtgo="more"]')
    m = a.js(CARD, "#cards .mh-refer.mt-card")
    check("More lists the invite links", bool(m) and "Atlas" in m["text"] and m["href"] == URL, m)
    check("More's list has no X", bool(m) and m["x"] == 0, m)
    MT.tap(a, '#mvNav [data-mtgo="home"]')

    MT.tap(a, "#cards .mh-refer [data-mhrefhide=atlas]")
    check("X takes it off Home", a.js("!document.querySelector('#cards .mh-refer')"))
    check("and says it stays in More", "stays in More" in a.js("(document.getElementById('toast') || {}).textContent || ''"), a.js("(document.getElementById('toast') || {}).textContent"))
    check("it is kept on this phone", a.js("localStorage.getItem('moneyhub.refer.hide')") == "atlas")
    a.page.reload(); a.page.wait_for_function("typeof render === 'function'"); a.page.wait_for_timeout(300)
    check("still off Home after a reload", a.js("!!document.querySelector('.mt-cash')") and a.js("!document.querySelector('#cards .mh-refer')"))
    MT.tap(a, '#mvNav [data-mtgo="more"]')
    check("still in More after X", "Atlas" in (a.js(CARD, "#cards .mh-refer.mt-card") or {}).get("text", ""))
    a.close()


def test_classic(b, base):
    print("\n-- The classic look: the control room, its More, the Orbit view")
    a = MT.money(b, base, look="classic")
    check("this phone is on the classic look", not a.js("mtOn()") and a.js("!!document.querySelector('.mv-home')"))
    c = a.js(CARD, ".mv-home .mh-refer")
    check("the control room's Home has the card with the X", bool(c) and "Atlas" in c["text"] and c["href"] == URL and c["x"] == 1 and c["h"] > 0, c)
    a.js("showMh('more'); 0"); a.page.wait_for_timeout(250)
    m = a.js(CARD, "#mhSheet .mh-refer")
    check("the control room's More lists it, no X", bool(m) and "Atlas" in m["text"] and m["x"] == 0, m)
    a.js("hideMh(); render(); 0"); a.page.wait_for_timeout(150)
    MT.tap(a, '.mv-home [data-mvview="orbit"]')
    o = a.js(CARD, ".hos-money .mh-refer")
    check("the Orbit view's Home has the card", bool(o) and "Atlas" in o["text"] and o["x"] == 1, o)
    MT.tap(a, ".hos-money .mh-refer [data-mhrefhide=atlas]")
    check("X works in the Orbit view too", a.js("!!document.querySelector('.hos-money') && !document.querySelector('.hos-money .mh-refer')") and a.js("localStorage.getItem('moneyhub.refer.hide')") == "atlas")
    a.close()


def test_never_play_or_dayhub(b, base):
    print("\n-- Never in the Google Play app (any look), never in Day Hub")
    a = MT.money(b, base, look=None, path=T.MONEYP + "?src=play")
    check("Play app: store mode is on", a.js("STORE_MODE === true"))
    check("Play app, new look: no card on Home", a.js("!!document.querySelector('.mt-cash')") and a.js("!document.querySelector('.mh-refer')"))
    MT.tap(a, '#mvNav [data-mtgo="more"]')
    check("Play app, new look: nothing in More", a.js("!document.querySelector('.mh-refer')") and "atlasfin" not in a.js("document.body.innerHTML"))
    a.close()
    a = MT.money(b, base, look="classic", path=T.MONEYP + "?src=play")
    check("Play app, classic: no card on Home", a.js("!!document.querySelector('.mv-home')") and a.js("!document.querySelector('.mh-refer')"))
    a.js("showMh('more'); 0"); a.page.wait_for_timeout(250)
    check("Play app, classic: nothing in More", "atlasfin" not in a.js("document.body.innerHTML"))
    a.close()
    d = T.App(b, base, path="/", at="2026-11-12T14:00:00")
    check("Day Hub: no invite links", "atlasfin" not in d.js("document.body.innerHTML") and d.js("!document.querySelector('.mh-refer')"))
    d.close()


def test_cant_save(b, base):
    print("\n-- A phone that can't save (private mode): X still takes it off Home for this visit")
    a = MT.money(b, base, look=None)
    a.js("Storage.prototype.setItem = function () { throw new Error('QuotaExceededError'); }; 0")
    MT.tap(a, "#cards .mh-refer [data-mhrefhide=atlas]")
    check("off Home even though nothing was saved", a.js("!document.querySelector('#cards .mh-refer')") and a.js("localStorage.getItem('moneyhub.refer.hide')") is None)
    a.js("render(); 0"); a.page.wait_for_timeout(150)
    check("stays off Home on the next draw", a.js("!document.querySelector('#cards .mh-refer')"))
    a.close()


def test_small_phone(b, base):
    print("\n-- A 320 px phone")
    a = MT.money(b, base, look=None, width=320, height=640)
    c = a.js("""(() => { const r = document.querySelector('#cards .mh-refer'); if (!r) return null; const W = innerWidth;
      const box = s => { const e = r.querySelector(s); return e ? e.getBoundingClientRect() : null; };
      const go = box('.mh-refer-go'), x = box('.mh-refer-x');
      return { wide: document.documentElement.scrollWidth <= W, go: !!go && go.right <= W && go.left >= 0, x: !!x && x.right <= W && x.width >= 36 && x.height >= 36 }; })()""")
    check("no sideways scroll", bool(c) and c["wide"], c)
    check("Open fits on the screen", bool(c) and c["go"], c)
    check("X fits and is big enough to tap", bool(c) and c["x"], c)
    a.close()


def main():
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        before = len(T.ERRORS)
        for t in (test_new_look, test_classic, test_never_play_or_dayhub, test_cant_save, test_small_phone):
            t(b, base)
        errs = [e for e in T.ERRORS[before:] if "favicon" not in e and "Failed to fetch" not in e]
        check("no page errors anywhere", not errs, errs[:3])
        b.close()
    print(f"\n{OK} passed, {FAIL} failed")
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
