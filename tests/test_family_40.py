"""
SAVE AS: test_family_40.py   LOCATION: C:/MarvelApps/dayhub/tests/test_family_40.py

FAMILY HUB HOLDS 40 MEMBERS (Scott 11/27: "family hub is design for extended family as well so need the max number to be 40").
Before: the home strip showed only 12 faces and hid its Add button at 16; the Family tab had no limit at all. Now one limit,
FH_MAX_MEMBERS = 40, everywhere. Drives the real Family Hub page with the main suite's helpers and made-up names (no real people).

RUN:   python tests/test_family_40.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
from playwright.sync_api import sync_playwright
from test_family_v2 import fam, tap, hscroll

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}")
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}")

def grow(a, total):
    a.js(f"""(() => {{ const F = fh(); let i = F.members.length;
      while (F.members.length < {total}) {{ i++; F.members.push({{ id: 'x' + i, name: 'Cousin ' + i, face: '🙂', color: '#48dbfb', role: 'guest', bday: '' }}); }}
      save(); render(); }})()"""); a.page.wait_for_timeout(150)

def home_faces(a): return a.js("document.querySelectorAll('.fh-face:not(.add)').length")
def home_add(a): return a.js("document.querySelectorAll('.fh-face.add').length")


def run(b, base):
    a = fam(b, base)
    check("the limit is 40", a.js("FH_MAX_MEMBERS") == 40)
    n = a.js("fh().members.length")
    check("a small family: every face on Today, plus Add", home_faces(a) == n and home_add(a) == 1, (n, home_faces(a), home_add(a)))

    grow(a, 20)
    check("20 members: all 20 faces on Today (was 12) and Add still there (it went away at 16)", home_faces(a) == 20 and home_add(a) == 1, (home_faces(a), home_add(a)))
    check("...and the faces row scrolls on its own - no sideways page scroll", not hscroll(a))

    grow(a, 39)
    a.js("fhClick({ fhmemnew: '1' })"); a.page.wait_for_timeout(250)
    form = a.page.locator('#fhSheet form[data-fhmember="new"]')
    check("member 40: the Add form opens", form.count() == 1)
    form.locator('[name=name]').fill("Aunt Forty"); form.locator('button[type=submit], button:not([type])').last.click(); a.page.wait_for_timeout(300)
    check("member 40 joins the family", a.js("fh().members.length") == 40 and a.js("fh().members.some(m => m.name === 'Aunt Forty')"))

    a.js("FH_OPEN = ''; render()") if a.js("typeof FH_OPEN !== 'undefined'") else None
    a.js("render()"); a.page.wait_for_timeout(150)
    check("at 40: all 40 faces on Today and no Add button", home_faces(a) == 40 and home_add(a) == 0, (home_faces(a), home_add(a)))
    a.js("fhClick({ fhmemnew: '1' })"); a.page.wait_for_timeout(250)
    check("at 40: any other Add (quick add, family tree) says the limit and opens no form",
          a.page.locator('#fhSheet form[data-fhmember="new"]').count() == 0 and "up to 40" in (a.js("document.body.innerText") or ""))
    a.js("showFh('family')"); a.page.wait_for_timeout(200)
    body = a.js("document.querySelector('#fhSheet') ? document.querySelector('#fhSheet').innerText : ''") or ""
    check("at 40: the Family tab shows the limit instead of the Add button",
          "holds up to 40" in body and a.page.locator('#fhSheet [data-fhmemnew]').count() == 0, body[-200:])
    a.js("FH_EDIT = 'mem:new'; showFh('family')"); a.page.wait_for_timeout(200)
    f2 = a.page.locator('#fhSheet form[data-fhmember="new"]')
    if f2.count():
        f2.locator('[name=name]').fill("One Too Many"); f2.locator('button[type=submit], button:not([type])').last.click(); a.page.wait_for_timeout(300)
    check("at 40: saving a 41st is refused", a.js("fh().members.length") == 40 and not a.js("fh().members.some(m => m.name === 'One Too Many')"))

    first = a.js("fh().members.find(m => m.role === 'guest').id")
    a.js(f"FH_EDIT = 'mem:{first}'; showFh('family')"); a.page.wait_for_timeout(200)
    f3 = a.page.locator(f'#fhSheet form[data-fhmember="{first}"]')
    if f3.count():
        f3.locator('[name=name]').fill("Renamed"); f3.locator('button[type=submit], button:not([type])').last.click(); a.page.wait_for_timeout(300)
    check("at 40: editing someone already in the family still works", a.js(f"fhMem('{first}').name") == "Renamed")
    a.ctx.close()


def main():
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        before = len(T.ERRORS)
        run(b, base)
        errs = [e for e in T.ERRORS[before:] if "favicon" not in e and "Failed to fetch" not in e]
        check("no page errors", not errs, errs[:3])
        b.close()
    print(f"\n{OK} passed, {FAIL} failed")
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
