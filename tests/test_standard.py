"""
SAVE AS: test_standard.py   LOCATION: C:/MarvelApps/dayhub/tests/test_standard.py

SCOTT'S MASTER LIST (12/16/2026, docs/app_standard/MASTER_LIST_FROM_SCOTT_2026-12-16.md): the pieces every Hub gets, checked in all 13 at once.
  1.10 text size: Regular / Big / Biggest in Settings, kept after reopening, one pick for every Hub on the phone, nothing cut off sideways
  4.8  Undo: every remove button in every Hub offers Undo, and Undo brings the thing back with its picture
  7.15 Erase everything offers a copy first, and one tap never erases
  1.14 + 4.10 a page opened by hand is on the bar's Last used, and an app closed in the middle of a page offers it again, once
  6.5  free and paid side by side, from the plan's own list
  2.17 Report a problem / Send an idea: the email has the app, its version and the kind of phone, and nothing the person saved

RUN:   python tests/test_standard.py [hub ...]   ("left" = only pick up where you left off and the plans side by side)    (from C:/MarvelApps/dayhub)   Exit 0 = all passed.   SHOTS=<folder> keeps pictures.
"""
import glob, os, re, sys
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

# words that don't fit: cut short at the top of Home or in a button, under a button at the top, or wider than their own button
FITS = """(() => { const o = [], vis = e => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.visibility !== 'hidden' && +s.opacity > .05 && r.width > 1 && r.height > 1; };
  const B = [...document.querySelectorAll('button, a.btn, [role=button]')].filter(vis), T = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (T.nextNode()) { const n = T.currentNode, p = n.parentElement, w = n.data.trim(); if (!w || !p || !/[a-z0-9]/i.test(w) || p.closest('svg, script, style, #toast, #mbBar, #verFoot, option') || !vis(p)) continue;
    const g = document.createRange(); g.selectNodeContents(n); const R = [...g.getClientRects()].filter(r => r.width > 1); if (!R.length) continue;
    const t = Math.min(...R.map(r => r.top)), l = Math.min(...R.map(r => r.left)), r = Math.max(...R.map(r => r.right)), b = Math.max(...R.map(r => r.bottom)), own = p.closest('button, a.btn, [role=button]'); if (t + scrollY > 1400 || r < 0 || l > innerWidth) continue; let long = false;
    for (let e = p; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if (s.textOverflow === 'ellipsis' && s.overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1) { if (t < 170 && !own || w.length <= 14) o.push('cut short: ' + w.slice(0, 30)); long = true; break; } }
    if (own && !long) { const q = own.getBoundingClientRect(); if (l < q.left - 1 || r > q.right + 1) o.push('wider than its button: ' + w.slice(0, 30)); }
    else if (!own && t < 170 && t >= 0) for (const x of B) { const q = x.getBoundingClientRect(); if (x.contains(p) || p.contains(x) || q.width > innerWidth * .8 || getComputedStyle(x).position === 'fixed') continue; if (R.some(z => z.left < q.right - 2 && z.right > q.left + 2 && z.top < q.bottom - 4 && z.bottom > q.top + 4)) { o.push('under a button: ' + w.slice(0, 30)); break; } } }
  for (const x of B) { const q = x.getBoundingClientRect(); if (q.top >= 0 && q.top < 170 && q.left < innerWidth && q.right > innerWidth + 1 && !x.closest('.chips')) o.push('off the edge: ' + (x.getAttribute('aria-label') || x.innerText || '').trim().slice(0, 30)); }
  return [...new Set(o)].slice(0, 8); })()"""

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
            was = a.js("JSON.stringify(S).length"); a.page.click("#dataBox [data-data='erase']"); a.page.wait_for_timeout(150)
            check("Erase: one tap only asks, and offers a copy first", a.js("document.querySelector('#eraseAsk [data-data=copyfirst]').innerText").startswith("⬇️ Save a copy first") and a.js("JSON.stringify(S).length") == was); shot(a, f"{hid}_erase")
            with a.page.expect_download() as d: a.page.click("#eraseAsk [data-data='copyfirst']")
            check("...the copy is a file", d.value.suggested_filename.endswith(".json"), d.value.suggested_filename); check("...and the box says it is saved", "Your copy is saved" in a.js("document.getElementById('eraseAsk').innerText"))
            a.page.click("#eraseAsk [data-data='keep']"); a.page.wait_for_timeout(80); check("Keep everything: nothing erased, the box is gone", a.js("!document.getElementById('eraseAsk')") and a.js("JSON.stringify(S).length") == was)
            a.js("window.__mail = ''; tellUs.go = u => { window.__mail = u; }"); a.page.click("#tellBox [data-tell='idea']"); a.page.wait_for_timeout(120)
            check("Send an idea opens it", "an idea" in unquote(a.js("window.__mail")))
            a.page.click("#textBox [data-textsize='big']"); a.page.wait_for_timeout(350)
            check("Big: the page is laid out 313 wide and fills the screen", abs(a.js("innerWidth") - 313) <= 2, a.js("innerWidth")); check("Big is marked", a.js("document.querySelector('#textBox .on').dataset.textsize") == "big")
            shot(a, f"{hid}_set_big"); a.js("closeSettings()")
        else: a.js("textSizeSet('big')"); a.page.wait_for_timeout(350)
        check(f"Big on a {width}-wide phone: nothing sideways on Home", a.js(WIDE) == [], a.js(WIDE)); check("...every word fits", a.js(FITS) == [], a.js(FITS)); shot(a, f"{hid}_{width}_big")
        a.js("textSizeSet('max')"); a.page.wait_for_timeout(350); want = max(300, round(width / 1.3))
        check(f"Biggest: laid out {want} wide", abs(a.js("innerWidth") - want) <= 2, a.js("innerWidth"))
        check("...nothing sideways on Home", a.js(WIDE) == [], a.js(WIDE)); check("...every word fits", a.js(FITS) == [], a.js(FITS)); shot(a, f"{hid}_{width}_max")
        M.fresh(a); check("opened again: still Biggest", abs(a.js("innerWidth") - want) <= 2 and a.js("textSize()") == "max", a.js("innerWidth"))
        if width == 412:
            a.page.goto(base + M.HUBS["dayhub" if hid != "dayhub" else "pethub"]["path"]); a.page.wait_for_function("typeof render === 'function'"); a.page.wait_for_timeout(300)
            check("another Hub on this phone has it too", abs(a.js("innerWidth") - want) <= 2, a.js("innerWidth"))
            a.js("textSizeSet('')"); a.page.wait_for_timeout(300); check("Regular: back to the phone's own width", a.js("innerWidth") == 412, a.js("innerWidth"))
        a.ctx.close()

PIC = "'data:image/jpeg;base64,' + btoa('picture-one')"
# Hub, what it is, get ready (may wait), the button's data name, its value, what must be there, the picture as it is read back (or None), taps needed
UNDO = [
 ("dayhub", "a note in Tools", "S.notes.push({ id: 'nx', text: 'Undo me', pinned: false, updated: '' }); bxOpen('notes')", 'bxact', 'notedel', "S.notes.some(n => n.id === 'nx')", None, 2),
 ("homehub", "a thing in a room", "showSpace('sp1', 'items')", "hdel", "item:it1", "house().spaces[0].items.length === 1", None, 1),
 ("homehub", "a room", "showSpace('sp1', 'overview')", "hrmspace", "sp1", "house().spaces.length === 1", None, 2),
 ("autohub", "a car with a photo", "await photoPut('ph1', " + PIC + "); carById('c1').photos.push({ id: 'ph1', tag: '', date: '2026-09-01', cap: '' }); showCar('c1', 'overview')", "armcar", "c1", "!!carById('c1')", "(delete PHOTO_CACHE.ph1, await photoGet('ph1'))", 2),
 ("autohub", "a service", "showCar('c1', 'service')", "adel", "service:sv1", "carById('c1').services.length === 1", None, 1),
 ("moneyhub", "a paper in the vault", "await mvTx('readwrite', s => s.put(" + PIC + ", 'v1')); showMh('vault')", "mvvdel", "v1", "mh().vault.length === 1", "await mvTx('readonly', s => s.get('v1'))", 1),
 ("moneyhub", "an account", "showMh('accts')", "mhdel", "acct:a1", "mh().accounts.length === 1", None, 1),
 ("healthhub", "an appointment", "showHh('appts')", "hhapdel", "a1", "hh().appts.length === 1", None, 1),
 ("healthhub", "a document", "await hhIdb('readwrite', s => s.put(" + PIC + ", 'v1')); showHh('vault')", "hhvvdel", "v1", "hh().vault.length === 1", "await hhIdb('readonly', s => s.get('v1'))", 1),
 ("healthhub", "a reading", "showHh('vitals')", "hhvdel", "vi1", "hh().vitals.length === 1", None, 1),
 ("familyhub", "an event", "showFh('cal')", "fhevdel", "fe1", "fh().events.some(e => e.id === 'fe1')", None, 1),
 ("familyhub", "a to-do", "showFh('todo')", "fhtododel", "ft1", "fh().todos.some(e => e.id === 'ft1')", None, 1),
 ("familyhub", "a recipe", "showFh('meals')", "fhlrecdel", "r1", "fh().recipes.some(e => e.id === 'r1')", None, 1),
 ("pethub", "a shot", "showPt('health')", "ptdel", "shots:s1", "pt().shots.length === 1", None, 1),
 ("pethub", "a pet with its photo", "const i = await ptPhotoPut(" + PIC + "); ptPet('pp1').photo = i; window.__pic = i; save(); showPt('pet')", "ptremove", "pp1", "pt().pets.length === 1", "(delete PT_IMG[window.__pic], await ptIdb('readonly', s => s.get(window.__pic)))", 2),
 ("cookinghub", "a recipe with its photo", "const i = await ckPhotoPut(" + PIC + "); ck().mine[0].photo = i; window.__pic = i; save(); showCk('book')", "ckdel", "m-1", "ck().mine.some(r => r.id === 'm-1') && ck().week['2026-10-01'].r === 'm-1'", "(delete CK_IMG[window.__pic], await ckIdb('readonly', s => s.get(window.__pic)))", 2),
 ("cookinghub", "a pantry item", "showCk('pantry')", "ckpdel", "pa1", "ck().pantry.length === 1", None, 1),
 ("jobhub", "a letter", "showJh('letters')", "jhletdel", "l-acme1", "jh().letters.length === 1", None, 2),
 ("collectionhub", "a coin with its photo", "const i = await clPhotoPut(" + PIC + "); clItem('p1').ph.push(i); cl().cloud.map[i] = 'abc'; window.__pic = i; save(); showCl('item', false)", "cldel", "p1", "!!clItem('p1') && clItem('p1').ph.length === 1", "(delete CL_IMG[window.__pic], !cl().cloud.map[window.__pic] && await clIdb('readonly', s => s.get(window.__pic)))", 2),
]
def tap(a, key, val):
    a.js("([k, v]) => { document.querySelectorAll('#__u').forEach(x => x.remove()); const b = document.createElement('button'); b.id = '__u'; b.dataset[k] = v; document.body.appendChild(b); b.click(); }", [key, val]); a.page.wait_for_timeout(160)
def undo(b, base, hubs):
    print("\n[Undo]")
    for hid, what, ready, key, val, there, pic, taps in UNDO:
        if hid not in hubs: continue
        a = M.app(b, base, hid, None); name = M.HUBS[hid]["name"]
        a.js("async () => { " + ready + "; }"); a.page.wait_for_timeout(150)
        if key == "bxact":
            for i in range(taps): a.page.click("[data-bxact='notedel'][data-id='nx']"); a.page.wait_for_timeout(160)
        else:
            for i in range(taps):
                if i: check(f"{name}: {what}: the first tap only asks", a.js(there) and not a.js("!!document.querySelector('#toast.show [data-undo]')"))
                tap(a, key, val)
        check(f"{name}: {what} is gone", not a.js(there))
        if pic: check("...and its picture is deleted", not a.js("async () => " + pic))
        ok = a.js("!!document.querySelector('#toast.show [data-undo]')"); check("...Undo is offered", ok, a.js("document.getElementById('toast').innerText"))
        if ok:
            a.js("document.querySelector('#toast [data-undo]').click()"); a.page.wait_for_timeout(350)
            check("...Undo brings it back", a.js(there))
            if pic: check("...with its picture", "cGljdHVyZS1vbmU" in str(a.js("async () => " + pic)), a.js("async () => String(" + pic + ").slice(0, 60)"))
            a.page.reload(); a.page.wait_for_function("typeof render === 'function' && document.querySelector('#hero .greet')"); check("...and it is still there after opening again", a.js(there))
        a.ctx.close()

def code():
    """Every remove button in the code is one Undo knows, or is on this list with its reason."""
    print("\n[every remove button in the code]")
    WHY = {"fhsrm": "takes a phone off sharing: on the server", "ckrvdrop": "takes a shared recipe off the server", "aform": "a form"}
    word = re.compile(r"(del|remove|rm|drop|off)$"); known = re.compile(r"(del|delitem|dellist|delset|remove|rmspace|armcar|rdrop|rmove|clear|mhbudgetoff|mhsuboff|fhmannoff)$")
    keys = set()
    for f in glob.glob("*.js"):
        if f == "sw.js": continue
        s = open(f, encoding="utf8").read(); keys |= {(k, f) for k in re.findall(r"\bds\.([a-z0-9]+)\b", s) if word.search(k) and not k.endswith("form")}
    left = sorted({k for k, f in keys if not known.search(k) and k not in WHY}); print("   not covered by name:", left)
    check("none is left out but the ones that only switch something off", set(left) <= {"fhpinoff"}, left)

# A page with a button on the screen: tapped by hand, the app closed on it, opened again.
def left_off(b, base):
    print("\n[pick up where you left off]")
    FIND = """() => { const L = mbGoList().filter(g => g.run && typeof g.run === 'object' && !Array.isArray(g.run) && !MB_NOBACK.test(g.id)); for (const g of L) { const K = Object.entries(g.run); if (!K.length) continue;
      const e = [...document.querySelectorAll('button, a, [role=button], [tabindex]')].find(x => { const r = x.getBoundingClientRect(); return K.every(([k, v]) => x.dataset[k] === String(v)) && r.width > 20 && r.height > 20 && !x.closest('#mbPanel') && getComputedStyle(x).visibility !== 'hidden'; }); if (e) { e.setAttribute('data-testpick', '1'); return [g.id, g.t]; } } return null; }"""
    seen = 0
    for hid in M.HUBS:
        a = M.app(Phone(b), base, hid, None, width=390, height=844); name = M.HUBS[hid]["name"]; a.page.wait_for_function("window.__marvelBar === true"); g = a.js(FIND)
        if not g: print(f"  (  {name}: no page button on its first screen)"); a.ctx.close(); continue
        a.page.locator("[data-testpick]").first.click(); a.page.wait_for_timeout(350); used = a.js("(mbRead().used || []).map(u => u[0])"); deep = a.js("!!history.state && MB.page"); a.page.reload(); a.page.wait_for_function("window.__marvelBar === true"); a.page.wait_for_timeout(700); chip = a.js("(document.getElementById('mbBack') || {}).innerText || ''")
        check(f"{name}: {g[1]} is on Last used", g[0] in used, used)
        if deep:
            seen += 1; r = a.js("(() => { const e = document.getElementById('mbBack'); if (!e) return null; const r = e.getBoundingClientRect(), b = document.getElementById('mbBar').getBoundingClientRect(); return [r.left >= 0 && r.right <= innerWidth, r.top >= b.bottom, r.height]; })()")
            check(f"{name}: opened again, it offers 'Back to {g[1]}' under the bar", chip.endswith(f"Back to {g[1]}") and r and r[0] and r[1] and r[2] >= 44, [chip, r]); shot(a, f"{hid}_back")
            if r: a.js("typeof briefOpen === 'function' && briefOpen() && closeBrief()"); a.page.wait_for_timeout(250); a.page.click("#mbBack"); a.page.wait_for_timeout(350); check(f"{name}: one touch and it is there", a.js("MB.page") == g[0] and a.js("!document.getElementById('mbBack')"), a.js("MB.page")); a.page.go_back(); a.page.wait_for_timeout(300)
            a.page.reload(); a.page.wait_for_function("window.__marvelBar === true"); a.page.wait_for_timeout(700); check(f"{name}: after going back to Home it offers nothing", a.js("!document.getElementById('mbBack')"), a.js("JSON.stringify(mbRead())"))
        a.ctx.close()
    check("five Hubs have a page button on their first screen to try it with", seen >= 5, seen)
    print("\n[free and paid side by side]")
    for hid in ("dayhub", "cruisehub", "triphub", "autohub", "moneyhub", "homehub", "healthhub", "pethub"):
        a = M.app(Phone(b), base, hid, None, width=360, height=800); r = a.js("(() => { openSettings(); localStorage.removeItem(PRO_KEY); drawProBox(); const t = document.querySelector('#proBox .pro-cmp'); if (!t) return null; const R = [...t.querySelectorAll('tbody tr')].map(x => [...x.children].map(c => c.innerText.trim())); return { head: [...t.querySelectorAll('thead th')].map(x => x.innerText.trim()), rows: R, wide: t.scrollWidth > t.parentElement.clientWidth + 1 }; })()")
        if r is None: print(f"  (  {hid}: no plan box here)"); a.ctx.close(); continue
        check(f"{hid}: free on the left, the plan on the right, both with something in it", r["head"][1] == "Free" and len(r["rows"]) >= 5 and any(x[1] == "✓" for x in r["rows"]) and any(x[1] == "–" and x[2] == "✓" for x in r["rows"]) and not r["wide"], r); shot(a, f"{hid}_compare"); a.ctx.close()

def picked(b, base):
    print("\n[the picked button and the rows, Cruise Hub; the research form, Collection Hub]")
    for scheme, want in ((None, "light"), ("classic", "classic")):
        a = M.app(Phone(b), base, "cruisehub", scheme, width=390, height=844); a.page.click("#tabbar button:nth-child(2)"); a.page.wait_for_timeout(500)
        r = a.js("""(() => { const n = c => (c.match(/[\\d.]+/g) || []).map(Number), L = c => { const f = c.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
          return [...document.querySelectorAll('.tile.on')].filter(e => e.getBoundingClientRect().width).map(e => { const s = getComputedStyle(e), g = n(s.backgroundColor), a = L(n(s.color)), k = L(g); return [(e.innerText || '').trim().slice(-12), g.length === 3 || g[3] === 1, +((Math.max(a, k) + .05) / (Math.min(a, k) + .05)).toFixed(1)]; }); })()""")
        if want == "light": check("Cruise Hub: the picked button is solid and its word can be read", len(r) > 0 and all(x[1] and x[2] >= 4.5 for x in r), r)
        e = a.js("[...document.querySelectorAll('.tl-row .chev')].map(x => Math.round(x.getBoundingClientRect().right)).filter(Boolean)"); check(f"Cruise Hub ({want}): every arrow at the same edge", len(set(e)) <= 1, sorted(set(e))); shot(a, f"cruise_picked_{want}"); a.ctx.close()
    a = M.app(Phone(b), base, "triphub", "classic", width=390, height=844); e = a.js("[...document.querySelectorAll('.rn-row .chev')].map(x => Math.round(x.getBoundingClientRect().right)).filter(Boolean)"); check("Trip Hub (classic): every arrow at the same edge", len(e) > 1 and len(set(e)) == 1, e); a.ctx.close()
    a = M.app(Phone(b), base, "collectionhub", None, width=390, height=844); a.js("showCl('research', false)"); a.page.wait_for_timeout(400)
    g = a.js("(() => { const f = document.querySelector('[data-clsrq]'), c = f.querySelector('.cl-cta').getBoundingClientRect(), s = f.querySelector('select').getBoundingClientRect(); return Math.round(c.top - s.bottom); })()"); check("Collection Hub: room between the list and Research", g >= 8, g); shot(a, "coll_research"); a.ctx.close()

def main():
    srv, base = T.serve(); hubs = [h for h in sys.argv[1:] if h in M.HUBS] or list(M.HUBS)
    with sync_playwright() as p:
        b = p.chromium.launch()
        if "left" in sys.argv: picked(b, base); left_off(b, base); hubs = []
        else: code(); undo(b, base, hubs); picked(b, base); left_off(b, base)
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
