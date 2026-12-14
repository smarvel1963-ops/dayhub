"""SAVE AS: test_two_copies.py - LOCATION: C:/MarvelApps/dayhub/tests
v2.18 (Scott 12/13, his car payment): Backup's open question ("which of two copies?") used to stop the Google Sheet without a word, and a backup whose
answer never came back was taken for another phone's copy. Made-up bills, a pretend Google (test_google_sheet.py's).
python tests/test_two_copies.py   (pictures: --shots <folder>)
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T, test_google_sheet as S
from playwright.sync_api import sync_playwright
OK = FAIL = 0
SHOTS = sys.argv[sys.argv.index("--shots") + 1] if "--shots" in sys.argv else ""
def check(what, ok, got=""):
    global OK, FAIL
    OK, FAIL = OK + bool(ok), FAIL + (not ok); print(f"  {'PASS' if ok else 'FAIL'}  {what}" + ("" if ok else f"  {got}"))
BACKUP = f"DTOKEN = 'tok:{S.DRIVE}'; DTOKEN_EXP = Date.now() + 3e7; S.sync.on = true; saveLocal(); 0"
BILLS = 4102
row = lambda G, name: next((r for r in G.rows(BILLS) if name in r), None)
def opened(a, ms=40000): a.js("STOKEN_EXP = DTOKEN_EXP = Date.now() + 3e7; LAST_SYNC = 0; syncOnOpen(true); 0"); a.page.wait_for_timeout(200); S.settle(a, ms)
def question(a): a.js("openSettings(); 0"); a.page.wait_for_timeout(60); return a.page.inner_text("#syncBox")

def start(b, base, look):
    G = S.Google(); a = S.phone(b, base, G, "day", look=look); a.js(BACKUP); S.connect(a); a.js("closeSettings(); save(); 0"); S.settle(a, 40000)
    return G, a

def t_lost(b, base):
    for look in ("classic", "tiles"):
        print(f"\n[our own backup, its answer never came back: {look}]")
        G, a = start(b, base, look); ok0 = "copy" in G.backups and not a.js("S.sync.dirty")
        check("set up: backed up and in the sheet", ok0 and row(G, "Car insurance"), (a.js("S.sync"), G.rows(BILLS)))
        # the upload lands in Google, the app is closed before it hears back
        real = G.backup
        def lose(path, m, q, req):
            out = real(path, m, q, req)
            if m in ("PATCH", "POST"): raise S.Bad(500, "backendError")
            return out
        G.backup = lose; a.js("S.bills[0].amount = 150; save(); 0"); S.settle(a, 9000); G.backup = real
        check("the copy in Google is newer than what this phone noted", G.backups["copy"]["savedAt"] > a.js("S.sync.last") and a.js("S.sync.dirty"), a.js("S.sync"))
        a.js("S.bills[0].day = 18; save(); clearTimeout(backupTimer); 0"); opened(a)
        check("opened again: no question, it knows its own copy", not a.js("!!CLOUD_PENDING"), a.js("S.sync"))
        check("...and the new due day is in the backup and in the sheet", G.backups["copy"]["data"]["bills"][0]["day"] == 18 and 18 in row(G, "Car insurance"), row(G, "Car insurance"))
        a.close()

def t_lost_old(b, base):
    print("\n[the same, left behind by the version before this one]")
    G, a = start(b, base, "tiles")
    copy = G.backups["copy"]; copy["v"] = "2.17"; copy["data"]["sync"] = {"on": True, "last": a.js("S.sync.last"), "dirty": True}; copy["savedAt"] = a.js("new Date(Date.now() + 1000).toISOString()")
    a.js("delete S.sync.sent; S.bills[0].day = 18; save(); clearTimeout(backupTimer); 0"); opened(a)
    check("it knows its own copy there too, and the change lands", not a.js("!!CLOUD_PENDING") and G.backups["copy"]["data"]["bills"][0]["day"] == 18 and 18 in row(G, "Car insurance"), (a.js("S.sync"), row(G, "Car insurance")))
    copy = G.backups["copy"]; copy["data"]["sync"] = {"on": True, "last": a.js("S.sync.last"), "dirty": True}; copy["savedAt"] = a.js("new Date(Date.now() + 1000).toISOString()")
    copy["data"]["bills"].append({"id": "zz", "name": "Only in the copy", "amount": 5, "day": 9, "paid": ""})
    a.js("S.bills[0].day = 19; save(); clearTimeout(backupTimer); 0"); opened(a)
    check("...but a copy holding anything this phone doesn't have: it asks, and saves over nothing", a.js("!!CLOUD_PENDING") and len(G.backups["copy"]["data"]["bills"]) == 3, a.js("S.sync"))
    a.close()

def t_other(b, base):
    for look in ("classic", "tiles"):
        print(f"\n[another phone really did change it: {look}]")
        G, a = start(b, base, look)
        copy = G.backups["copy"]; copy["savedAt"] = a.js("new Date(Date.now() + 1000).toISOString()"); copy["data"]["sync"] = {"on": True, "last": "2026-11-01T00:00:00.000Z", "dirty": True, "sent": [copy["savedAt"]]}
        copy["data"]["bills"] = copy["data"]["bills"][:1]; before = copy["savedAt"]
        a.js("S.bills[0].day = 18; save(); clearTimeout(backupTimer); 0"); opened(a)
        check("it asks, and the other copy is left alone", a.js("!!CLOUD_PENDING") and G.backups["copy"]["savedAt"] == before)
        check("...the sheet still gets the new due day by itself", 18 in row(G, "Car insurance"), row(G, "Car insurance"))
        a.js("closeSettings(); S.bills[0].amount = 151; save(); 0"); S.settle(a, 60000)
        check("...and the next change too", 151 in row(G, "Car insurance") and G.backups["copy"]["savedAt"] == before, row(G, "Car insurance"))
        a.js("closeSettings(); render(); 0"); hero = T.hero(a)
        check("Home says so, not folded away", "Backup is waiting" in hero.split("more")[0] and a.js("(e => !!e && e.getBoundingClientRect().height > 0)(document.querySelector('#hero [data-cloudask=\"1\"], [data-cloudask=\"1\"]'))"), hero[:200])
        said = question(a)
        check("the question says what's in each copy", "two copies" in said and "This phone's" in said and "2 bills" in said and "1 bill," in said, said)
        check("...the newer one is the main button, first", a.js("[...document.querySelectorAll('#syncBox [data-sync]')].map(x => [x.dataset.sync, x.classList.contains('ghost')])") in ([["keep", False], ["use", True]], [["use", False], ["keep", True]]), a.js("document.getElementById('syncBox').innerHTML"))
        if SHOTS: a.js("document.getElementById('syncBox').scrollIntoView({block:'center'}); 0"); a.page.wait_for_timeout(200); a.page.screenshot(path=os.path.join(SHOTS, f"two_copies_{look}.png"))
        check("nothing runs off the screen", a.js("document.getElementById('syncBox').scrollWidth <= document.getElementById('syncBox').clientWidth + 1"))
        a.page.click("#syncBox [data-sync=keep]"); a.page.wait_for_timeout(200); S.settle(a, 30000)
        check("Keep this phone's: backed up, no question left", not a.js("!!CLOUD_PENDING") and len(G.backups["copy"]["data"]["bills"]) == 2 and not a.js("S.sync.dirty"), a.js("S.sync"))
        a.close()

def t_takeover(b, base):
    print("\n[a second phone, with the question open, doesn't take over the sheet]")
    G, a = start(b, base, "classic"); rows = G.rows(BILLS)
    c = S.phone(b, base, G, "day"); c.js(BACKUP); c.js("S.sync.last = '2026-01-01T00:00:00.000Z'; S.sync.dirty = true; S.bills = [{id:'q',name:'Phone B bill',amount:9,day:3,paid:''}]; saveLocal(); CLOUD_PENDING = { savedAt: '2026-11-13T00:00:00.000Z', data: JSON.parse(JSON.stringify(S)) }; 0")
    said = S.connect(c); bx = S.box(c)
    check("it waits, says why, and has the button", G.rows(BILLS) == rows and "two different copies" in bx and c.js("!!document.querySelector('#sheetBox [data-cloudask]')"), (said, bx))
    c.page.click("#sheetBox [data-cloudask]"); c.page.wait_for_timeout(700)
    check("...the button goes to the question", c.js("(r => r.top < innerHeight && r.bottom > 0)(document.getElementById('syncBox').getBoundingClientRect())") and c.js("!!document.querySelector('#syncBox [data-sync=keep]')"))
    a.close(); c.close()

def t_late(b, base):
    print("\n[signed out with changes waiting: 'Tap to sync' is in view]")
    for look in ("classic", "tiles"):
        G, a = start(b, base, look); a.js("S.bills[0].day = 18; save(); STOKEN = null; STOKEN_EXP = 0; saveTokens(); sheetTouch(); 0"); S.settle(a, 30000); a.js("closeSettings(); render(); 0"); a.page.wait_for_timeout(80)
        check(f"{look}", "changes waiting" in T.hero(a), T.hero(a)[:250]); a.close()

def main():
    only = [x for x in sys.argv[1:] if not x.startswith("--") and x != SHOTS]
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for t in (t_lost, t_lost_old, t_other, t_takeover, t_late):
            if only and t.__name__[2:] not in only: continue
            try: t(b, base)
            except Exception as e: check(f"{t.__name__} ran to the end", False, f"{type(e).__name__}: {str(e)[:600]}")
        b.close()
    srv.shutdown()
    print(f"\n{OK} passed, {FAIL} failed"); sys.exit(1 if FAIL else 0)

if __name__ == "__main__":
    main()
