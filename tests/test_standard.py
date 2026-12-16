"""
SAVE AS: test_standard.py   LOCATION: C:/MarvelApps/dayhub/tests/test_standard.py

SCOTT'S MASTER LIST (12/16/2026, docs/app_standard/MASTER_LIST_FROM_SCOTT_2026-12-16.md): the pieces every Hub gets, checked in all 13 at once.
  1.10 text size: Regular / Big / Biggest in Settings, kept after reopening, one pick for every Hub on the phone, nothing cut off sideways
  2.17 Report a problem / Send an idea: the email has the app, its version and the kind of phone, and nothing the person saved

RUN:   python tests/test_standard.py [hub ...]    (from C:/MarvelApps/dayhub)   Exit 0 = all passed.   SHOTS=<folder> keeps pictures.
"""
import os, sys
from urllib.parse import unquote
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T, test_marvelbar as M
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}", flush=True)
    else: FAIL += 1; print(f"  FAIL  {name}  {str(extra)[:400]}", flush=True)

class Phone:
    """A browser whose pages behave like a phone's: the viewport line in the page counts, and it is touched, not clicked."""
    def __init__(self, b): self.b = b; self.browser_type = b.browser_type
    def new_context(self, **k): return self.b.new_context(is_mobile=True, has_touch=True, device_scale_factor=2, **k)

SHOTS = os.environ.get("SHOTS")
def shot(a, name):
    if SHOTS: a.page.screenshot(path=f"{SHOTS}/{name}.png")
WIDE = """() => { const W = innerWidth, o = []; if (document.documentElement.scrollWidth > W + 1) o.push('page ' + document.documentElement.scrollWidth + ' > ' + W);
  for (const e of document.querySelectorAll('#hero *, #cards *, #mbBar *, nav *, .tabbar *')) { const r = e.getBoundingClientRect(); if (!r.width || r.left >= W || r.right <= W + 2) continue;
    let p = e.parentElement, ok = false; while (p && p !== document.body) { const s = getComputedStyle(p); if (s.overflowX !== 'visible') { ok = true; break; } p = p.parentElement; }
    if (!ok && getComputedStyle(e).position !== 'fixed' && !e.closest('svg')) o.push((e.className || e.tagName).toString().slice(0, 40) + ' to ' + Math.round(r.right)); }
  return o.slice(0, 6); }"""

def one(b, base, hid):
    name = M.HUBS[hid]["name"]; print(f"\n[{name}]")
    for width in (360, 412):
        a = M.app(Phone(b), base, hid, None, width=width, height=800)
        if width == 360:
            a.js("openSettings()"); a.page.wait_for_timeout(250)
            check(f"{name}: Settings has Text size with three choices, Regular on", a.js("[...document.querySelectorAll('#textBox [data-textsize]')].map(x => x.innerText.replace(/\\s+/g, ' ').trim() + (x.classList.contains('on') ? '*' : ''))") == ["A Regular*", "A Big", "A Biggest"])
            check("...and Report a problem + Send an idea, above the version", a.js("[...document.querySelectorAll('#tellBox button')].length === 2 && !!(document.getElementById('tellBox').compareDocumentPosition(document.getElementById('ver')) & 4)"))
            m = unquote(a.js("tellMail('bug')"))
            check("the email names the app, its version and the phone", f"{name}: a problem" in m and f"{name} {a.js('VERSION')} · " in m and "What went wrong" in m, m)
            check("...and nothing the person saved", not any(s in m for s in M.HUBS[hid].get("secrets", []) + ["Dentist", "Scott"]), m)
            a.js("window.__mail = ''; tellUs.go = u => { window.__mail = u; }"); a.page.click("#tellBox [data-tell='idea']"); a.page.wait_for_timeout(120)
            check("Send an idea opens it", "an idea" in unquote(a.js("window.__mail")))
            a.page.click("#textBox [data-textsize='big']"); a.page.wait_for_timeout(350)
            check("Big: the page is laid out 313 wide and fills the screen", abs(a.js("innerWidth") - 313) <= 2, a.js("innerWidth")); check("Big is marked", a.js("document.querySelector('#textBox .on').dataset.textsize") == "big")
            shot(a, f"{hid}_set_big"); a.js("closeSettings()")
        else: a.js("textSizeSet('big')"); a.page.wait_for_timeout(350)
        check(f"Big on a {width}-wide phone: nothing sideways on Home", a.js(WIDE) == [], a.js(WIDE)); shot(a, f"{hid}_{width}_big")
        a.js("textSizeSet('max')"); a.page.wait_for_timeout(350); want = max(300, round(width / 1.3))
        check(f"Biggest: laid out {want} wide", abs(a.js("innerWidth") - want) <= 2, a.js("innerWidth"))
        check("...nothing sideways on Home", a.js(WIDE) == [], a.js(WIDE)); shot(a, f"{hid}_{width}_max")
        M.fresh(a); check("opened again: still Biggest", abs(a.js("innerWidth") - want) <= 2 and a.js("textSize()") == "max", a.js("innerWidth"))
        if width == 412:
            a.page.goto(base + M.HUBS["dayhub" if hid != "dayhub" else "pethub"]["path"]); a.page.wait_for_function("typeof render === 'function'"); a.page.wait_for_timeout(300)
            check("another Hub on this phone has it too", abs(a.js("innerWidth") - want) <= 2, a.js("innerWidth"))
            a.js("textSizeSet('')"); a.page.wait_for_timeout(300); check("Regular: back to the phone's own width", a.js("innerWidth") == 412, a.js("innerWidth"))
        a.ctx.close()

def main():
    srv, base = T.serve(); hubs = [h for h in sys.argv[1:] if h in M.HUBS] or list(M.HUBS)
    with sync_playwright() as p:
        b = p.chromium.launch()
        for h in hubs: one(b, base, h)
        print("\n[on a computer]")
        a = M.app(b, base, "dayhub", None, width=1200, height=800); a.js("textSizeSet('max')"); a.page.wait_for_timeout(400)
        check("a computer gets the page zoomed", a.js("document.documentElement.style.zoom") == "1.3", a.js("document.documentElement.style.zoom")); shot(a, "pc_max")
        check("...nothing sideways", a.js("document.documentElement.scrollWidth <= innerWidth + 1"))
        R = M.typ(a, "bigger letters"); check("the Marvel Bar finds it: “bigger letters”", any(r["t"] == "Text size" for r in R), R)
        R = M.typ(a, "report a bug"); check("...and “report a bug”", any(r["t"] == "Report a problem" for r in R), R); a.ctx.close()
        b.close()
    srv.shutdown(); check("no page errors", not M.errors, M.errors[:5]); print(f"\n{OK} passed, {FAIL} failed"); sys.exit(1 if FAIL else 0)

if __name__ == "__main__": main()
