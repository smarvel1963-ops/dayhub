"""
SAVE AS: test_appsend.py   LOCATION: C:/MarvelApps/dayhub/tests/test_appsend.py

SEND AN APP (Scott 11/24: "all apps at bottom of app list need to be able to forward app install to anyone but sending them to app on whop";
12/16: "a list of all our apps to be able to send to someopne else is requirement for all apps"). appsend.js: the last row of every app
list. What this proves:
- Every Hub, all 13: the Hub family card and Settings -> Hub family end with "Send an app to someone". It opens the list of ALL our apps
  (this app first), each with its own Send button, and "Send the whole list". No page errors, nothing sideways, nothing cut off.
- EVERY app we have is on the list: the 13 Hubs in ui.js HUBS, Photo Hub, Marvel Magic, UseMart and the CMMG app - and on the Hubs page.
- Send: the phone's share menu gets the app's name, one line and THE LINK - the app's Whop page (Day Hub -> day-hub-pro, Marvel Magic ->
  marvel-magic, Cooking Hub -> cooking-hub-44); an app with no Whop page yet (Home Hub, Photo Hub, UseMart) -> its own page.
- Inside the Google Play app (?src=play): never a Whop link - always the app's own page - and no sports-picks app.
- No share menu on the phone: the link is copied and a note says so, on top of the open list.
- The Hubs website (hubs/) has the row under its app list; Scott Hub's Apps list ends with it (app.js) and loads appsend.js.
Drives the real app with the main suite's helpers (fake network, frozen clock).

RUN:   python tests/test_appsend.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}", flush=True)
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}", flush=True)

HUBS = {"dayhub": "/", "cruisehub": T.CRUISE, "triphub": T.TRIP, "homehub": T.HOMEP, "autohub": T.AUTOP, "moneyhub": T.MONEYP, "hubuniverse": T.UNIP,
        "healthhub": T.HEALTHP, "familyhub": T.FAMILYP, "pethub": "/../pethub/", "cookinghub": "/../cookinghub/", "jobhub": "/../jobhub/", "collectionhub": "/../collectionhub/", "seniorhub": "/../seniorhub/", "emergencyhub": "/../emergencyhub/", "savingshub": "/../savingshub/", "granthub": "/../granthub/", "legacyhub": "/../legacyhub/", "toolhub": "/../toolhub/", "repairhub": "/../repairhub/"}
N = 24   # every app we have; a new app = one line in appsend.js APPS, its card on the Hubs page and +1 here
WHOP = "https://whop.com/commander-marvel-por-picks/"
SHARE = "(() => { window.__shared = []; navigator.share = d => { window.__shared.push(d); return Promise.resolve(); }; })()"
NO_SHARE = "(() => { window.__copied = []; try { delete Navigator.prototype.share; } catch (e) {} navigator.share = undefined;" \
           " Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__copied.push(t); return Promise.resolve(); } } }); })()"
OPEN = """(scope) => { const el = document.querySelector(scope + ' [data-appsend]'); if (!el) return null; el.querySelector('[data-asopen]').click();
  const d = document.querySelector('dialog.as-dlg'); if (!d) return null; const L = d.querySelector('.as-list'), r = d.getBoundingClientRect();
  const li = [...d.querySelectorAll('.as-list li')];
  return { ids: li.map(x => x.dataset.app), sends: li.filter(x => x.querySelector('[data-asgo]')).length, all: !!d.querySelector('[data-asall]'),
    wide: Math.round(r.right) > innerWidth + 1 || L.scrollWidth > L.clientWidth + 1, tall: Math.round(r.bottom) > innerHeight + 1 || r.top < -1,
    small: Math.min(...[...d.querySelectorAll('button')].map(b => Math.min(b.offsetWidth, b.offsetHeight))),
    last: !el.nextElementSibling || el.nextElementSibling.tagName === 'P' }; }"""
errors = []


def page(b, base, path, init=SHARE, width=390):
    ctx = b.new_context(viewport={"width": width, "height": 844}, timezone_id="America/Chicago")
    T.route(ctx); ctx.add_init_script(init)
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errors.append(f"{path}: {e}"))
    pg.clock.install(time="2026-10-01T08:00:00-05:00")
    pg.goto(base + path)
    return ctx, pg


def ready(pg, ms=8000):
    try: pg.wait_for_function("!!window.appSend", timeout=ms); pg.wait_for_timeout(300); return True
    except Exception: return False


def send(pg, app_id, scope="#famBox"):
    if not pg.evaluate("!!window.appSend && appSend.isOpen()"): pg.evaluate(OPEN, scope)
    pg.evaluate("id => document.querySelector(id ? `dialog.as-dlg [data-asgo='${id}']` : 'dialog.as-dlg [data-asall]').click()", app_id)
    pg.wait_for_timeout(200)


def main():
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()

        print("\n[1. every Hub: the last row of the Hub family list (card + Settings)]")
        for hid, path in HUBS.items():
            ctx, pg = page(b, base, path)
            if not ready(pg): check(f"{hid}: appsend.js loads", False); ctx.close(); continue
            pg.evaluate("openSettings()")
            pg.wait_for_timeout(400)
            fam = pg.evaluate(OPEN, "#famBox")
            check(f"{hid}: Settings -> Hub family ends with the list of all {N} apps, this one first, each with Send", bool(fam) and len(fam["ids"]) == N == fam["sends"] and fam["ids"][0] == hid and fam["all"] and fam["last"], fam)
            check(f"{hid}: the list fits the screen and every button is big enough to tap", bool(fam) and not fam["wide"] and not fam["tall"] and fam["small"] >= 44, fam)
            if hid == "dayhub":
                ids = set(fam["ids"]); hubs = set(pg.evaluate("HUBS.map(h => h.id)"))
                check("every Hub in the Hub family is on the list, plus Photo Hub, Marvel Magic, UseMart and CMMG", ids == hubs | {"photohub", "marvelmagic", "usemart", "cmmg"}, sorted(hubs ^ ids))
            pg.evaluate("document.querySelector('[data-asclose]').click()"); pg.wait_for_timeout(120)
            check(f"{hid}: it closes", pg.evaluate("!appSend.isOpen() && !document.querySelector('dialog.as-dlg')"))
            card = pg.evaluate("(() => { const c = typeof CARDS !== 'undefined' && CARDS.family && CARDS.family.body(); return typeof c === 'string' && c.includes('data-appsend'); })()")
            check(f"{hid}: the Hub family card has the row too", card)
            check(f"{hid}: nothing sideways", not pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1"))
            if hid == "hubuniverse":                                       # its home screen IS an app list (the planets)
                check("hubuniverse: the planets list on Home ends with the row (filled)", pg.evaluate("!!document.querySelector('.uni-home [data-appsend] [data-asopen]')"))
            ctx.close()

        print("\n[2. Send: the Whop page, or the app's own page]")
        ctx, pg = page(b, base, "/"); ready(pg)
        pg.evaluate("openSettings()"); pg.wait_for_timeout(300)
        for app_id, want in [("dayhub", WHOP + "day-hub-pro"), ("marvelmagic", WHOP + "marvel-magic"), ("cookinghub", WHOP + "cooking-hub-44"),
                             ("homehub", "https://smarvel1963-ops.github.io/homehub/"), ("photohub", "https://smarvel1963-ops.github.io/hubs/photohub/"),
                             ("usemart", "https://usemart.net/#getapp")]:
            send(pg, app_id)
            d = pg.evaluate("window.__shared[window.__shared.length - 1] || {}")
            check(f"{app_id}: the share menu gets its name, a line about it and {want}", d.get("url") == want and d.get("title") and d.get("text", "").startswith(d.get("title", "?")), d)
        send(pg, "")
        d = pg.evaluate("window.__shared[window.__shared.length - 1] || {}")
        check("the whole list: one page with every app on it", d.get("url") == "https://smarvel1963-ops.github.io/hubs/" and str(N) in d.get("text", ""), d)
        ctx.close()

        print("\n[3. inside the Google Play app: never a Whop link]")
        ctx, pg = page(b, base, "/?src=play"); ready(pg)
        pg.evaluate("openSettings()"); pg.wait_for_timeout(300)
        check("the row says it is the Play app", pg.evaluate("(document.querySelector('#famBox [data-appsend]') || {}).dataset.store") == "1")
        send(pg, "dayhub")
        d = pg.evaluate("window.__shared[window.__shared.length - 1] || {}")
        check("Play app: Day Hub goes to its own page, not Whop", d.get("url") == "https://smarvel1963-ops.github.io/dayhub/", d)
        ids = pg.evaluate("[...document.querySelectorAll('dialog.as-dlg li')].map(x => x.dataset.app)")
        check("Play app: the sports app isn't on the list, every other app is", len(ids) == N - 1 and "cmmg" not in ids, ids)
        send(pg, "")
        d = pg.evaluate("window.__shared[window.__shared.length - 1] || {}")
        check("Play app: the whole list is names and own pages, no Whop", d.get("text", "").count("https://") == N - 1 and "whop" not in d.get("text", "").lower() and not d.get("url"), d)
        ctx.close()

        print("\n[4. no share menu: the link is copied]")
        ctx, pg = page(b, base, "/", init=NO_SHARE); ready(pg)
        pg.evaluate("openSettings()"); pg.wait_for_timeout(300)
        send(pg, "jobhub"); pg.wait_for_timeout(200)
        cp = pg.evaluate("window.__copied")
        check("copied: the line and the Whop link", bool(cp) and cp[-1].endswith(WHOP + "job-hub-marvel"), cp)
        check("a note says the link was copied", "copied" in pg.evaluate("(document.getElementById('asNote') || {}).textContent || ''").lower() and pg.evaluate("!!document.querySelector('dialog.as-dlg #asNote')"))
        ctx.close()

        print("\n[5. the Hubs website and Scott Hub]")
        ctx, pg = page(b, base, "/../hubs/")
        ok = ready(pg)
        r = pg.evaluate(OPEN, "body") if ok else None
        check(f"hubs site: Send an app row under the app list, all {N} apps", bool(r) and len(r["ids"]) == N and not r["wide"], r)
        cards = pg.evaluate("document.querySelectorAll('article.app').length")
        check(f"hubs site: the page itself shows every app ({N} cards)", cards == N, cards)
        send(pg, "familyhub", scope="body")
        d = pg.evaluate("window.__shared[window.__shared.length - 1] || {}") if ok else {}
        check("hubs site: Family Hub -> its Whop page", d.get("url") == WHOP + "family-hub-a5", d)
        ctx.close()
        sh = open(os.path.join(os.path.dirname(T.ROOT), "scotthub", "app.js"), encoding="utf-8").read()
        shi = open(os.path.join(os.path.dirname(T.ROOT), "scotthub", "index.html"), encoding="utf-8").read()
        check("Scott Hub: the Apps list ends with the row and the page loads appsend.js", 'data-appsend=""' in sh and "/dayhub/appsend.js" in shi)

        b.close()
    srv.shutdown()
    real = [e for e in errors if "appsend" in e.lower() or "appSend" in e]
    check("no page errors from appsend.js", not real, real[:3])
    print(f"\n{OK} passed, {FAIL} failed")
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
