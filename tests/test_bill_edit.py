"""SAVE AS: test_bill_edit.py - LOCATION: C:/MarvelApps/dayhub/tests
v2.17: the pencil on a bill (Scott 12/13: "new due date is 18th"). Before it, a new due date meant deleting the bill and typing it again.
python tests/test_bill_edit.py   (pictures: --shots <folder>)
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T, test_my_hubs_calendar as C
from playwright.sync_api import sync_playwright
OK = FAIL = 0
SHOTS = sys.argv[sys.argv.index("--shots") + 1] if "--shots" in sys.argv else ""
def check(what, ok, got=""):
    global OK, FAIL
    OK, FAIL = OK + bool(ok), FAIL + (not ok); print(f"  {'PASS' if ok else 'FAIL'}  {what}" + ("" if ok else f"  {got}"))
BILLS = "S.name = 'Sam'; S.seenVersion = VERSION; S.bills = [{id:'b1',name:'Auto',amount:585,day:4,paid:'2026-11'},{id:'b2',name:'Phone',amount:85,day:20,paid:'2026-12'}]; save(); render(); 0"
bill = lambda a, i="b1": a.js(f"S.bills.find(b => b.id === '{i}')")
def fill(a, **v):
    for k, x in v.items(): a.page.fill(f"#qaForm [name={k}]", str(x))
def shown(a): return a.js("!document.getElementById('qa').classList.contains('hidden')")
def toast(a): return a.js("(document.getElementById('toast') || {}).innerText || ''")

def t_classic(b, base):
    print("\n[the Bills card]")
    a = T.App(b, base, at="2026-12-13T16:00:00"); a.js(BILLS)
    check("it's late before", a.js("nextDue(S.bills[0])") == "2026-12-04")
    a.js("document.querySelector('[data-billedit=b1]').click(); 0")
    check("the form opens filled in", shown(a) and [a.page.input_value(f"#qaForm [name={k}]") for k in ("title", "amount", "day")] == ["Auto", "585", "4"])
    check("its button says Save", a.js("document.querySelector('#qaForm > .btn:last-child').textContent") == "Save")
    fill(a, day=18); a.page.click("#qaForm > .btn:last-child"); a.page.wait_for_timeout(60)
    check("the 18th: the same bill, not a second one", a.js("S.bills.length") == 2 and bill(a)["day"] == 18 and bill(a)["amount"] == 585 and bill(a)["name"] == "Auto", a.js("S.bills"))
    check("...due this month, on the 18th", a.js("nextDue(S.bills[0])") == "2026-12-18" and "Dec 18" in toast(a), toast(a))
    check("...saved", a.js("JSON.parse(localStorage.getItem(STORE)).bills.find(b => b.id === 'b1').day") == 18)
    check("...and the calendar and the sheet get the new day", a.js("gcalWanted()['bill:b1'].start.date") == "2026-12-18" and a.js("gcalWanted()['bill:b1'].recurrence") == ["RRULE:FREQ=MONTHLY;BYMONTHDAY=18"], a.js("gcalWanted()['bill:b1']"))
    a.js("(document.querySelector('#toast [data-undo], #toast button') || {click() {}}).click(); 0"); a.page.wait_for_timeout(60)
    check("Undo puts the 4th back", bill(a)["day"] == 4, bill(a))
    a.js("document.querySelector('[data-billedit=b2]').click(); 0"); fill(a, day=25, amount="90.50", title="My phone"); a.page.click("#qaSave"); a.page.wait_for_timeout(60)
    check("a month that's paid stays paid", a.js("nextDue(S.bills.find(b => b.id === 'b2'))") == "2027-01-25" and bill(a, "b2")["paid"] == "2026-12", bill(a, "b2"))
    check("...name and amount too, with the Save button on top", bill(a, "b2")["name"] == "My phone" and bill(a, "b2")["amount"] == 90.5, bill(a, "b2"))
    a.js("openQA('bill'); 0"); check("Add a bill after that is an empty form, and says Add", [a.page.input_value(f"#qaForm [name={k}]") for k in ("title", "amount", "day")] == ["", "", ""] and a.js("document.querySelector('#qaForm > .btn:last-child').textContent") == "Add")
    a.js("closeQA(); document.querySelector('[data-billedit=b1]').click(); 0"); head = "[document.querySelector('#qa .sheet-head h2').textContent, getComputedStyle(document.getElementById('qaTypes')).display]"
    check("it says what it's doing, with no other kinds to tap", a.js(head) == ["Change bill", "none"], a.js(head))
    a.js("closeQA(); document.querySelector('[data-qa=bill]').click(); 0"); check("...and the + sheet is itself again after", a.js(head)[0] == "Add" and a.js(head)[1] != "none", a.js(head)); a.js("closeQA(); 0")
    a.js("document.querySelector('[data-billedit=b2]').click(); document.querySelector('[data-billdel]').click(); 0")
    check("Delete this bill: gone, the form closed, with Undo", a.js("S.bills.map(b => b.id)") == ["b1"] and not shown(a) and "Undo" in toast(a), (a.js("S.bills"), toast(a)))
    a.js("document.querySelector('#toast [data-undo], #toast button').click(); 0"); a.page.wait_for_timeout(60); check("...Undo brings it back", a.js("S.bills.length") == 2)
    a.js("document.querySelector('[data-billedit=b1]').click(); closeQA(); document.querySelector('[data-qa=bill]').click(); 0"); fill(a, title="Water", amount=40, day=28); a.page.click("#qaSave"); a.page.wait_for_timeout(60)
    check("closed without saving: the next new bill is its own", a.js("S.bills.length") == 3 and bill(a)["name"] == "Auto", a.js("S.bills"))
    a.js("S.bills[0].name = 'A \"b\" <i>x</i>'; save(); render(); document.querySelector('[data-billedit=b1]').click(); 0")
    check("odd characters in a name come through as typed", a.page.input_value("#qaForm [name=title]") == 'A "b" <i>x</i>'); a.js("closeQA(); 0")
    a.js("var x = document.createElement('button'); x.dataset.billedit = 'gone'; document.getElementById('cards').append(x); x.click(); 0")
    check("a bill that's gone opens nothing", not shown(a)); a.ctx.close()

def t_tiles(b, base):
    print("\n[the new look, phone sizes]")
    for w in (320, 390):
        a = T.App(b, base, at="2026-12-13T16:00:00", look="tiles", width=w); a.js(BILLS); a.page.wait_for_timeout(300)
        a.page.click("nav >> text=Money") if a.page.locator("nav >> text=Money").count() else a.page.click("text=Money"); a.page.wait_for_timeout(500)
        wide = "[...document.querySelectorAll('.dt-nextbills *, [data-card=bills] *')].filter(e => e.offsetParent && e.getBoundingClientRect().right > innerWidth + 1).length"
        check(f"{w}: Next bills due has the pencil and fits", a.js("[...document.querySelectorAll('.dt-nextbills [data-billedit]')].filter(e => e.offsetParent).length") == 2 and a.js(wide) == 0, a.js(wide))
        if SHOTS: a.page.screenshot(path=f"{SHOTS}/bills_over_{w}.png")
        a.page.click("[data-dtseg='money:bills'] >> nth=0"); a.page.wait_for_timeout(500)
        check(f"{w}: the Bills page too", a.js("[...document.querySelectorAll('[data-card=bills] [data-billedit]')].filter(e => e.offsetParent).length") == 2 and a.js(wide) == 0, a.js(wide))
        if SHOTS: a.page.screenshot(path=f"{SHOTS}/bills_all_{w}.png")
        a.page.locator("[data-billedit=b1]:visible").first.click(); a.page.wait_for_timeout(300)
        check(f"{w}: the form is filled in and fits", a.page.input_value("#qaForm [name=day]") == "4" and not a.js("[...document.querySelectorAll('#qaForm *')].some(e => e.getBoundingClientRect().right > innerWidth + 1)"))
        if SHOTS: a.page.screenshot(path=f"{SHOTS}/bills_form_{w}.png")
        fill(a, day=18); a.page.click("#qaSave"); a.page.wait_for_timeout(300); check(f"{w}: saved on the 18th", bill(a)["day"] == 18); a.ctx.close()

def main():
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for f in (t_classic, t_tiles):
            try: f(b, base)
            except Exception as e: check(f"{f.__name__} ran to the end", False, repr(e)[:400])
        b.close()
    srv.shutdown(); check("no page errors", not T.ERRORS, T.ERRORS[:4]); print(f"\n{OK} passed, {FAIL} failed"); return 1 if FAIL else 0
if __name__ == "__main__": sys.exit(main())
