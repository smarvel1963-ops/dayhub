"""
SAVE AS: test_update_bar.py   LOCATION: C:/MarvelApps/dayhub/tests/test_update_bar.py

THE BIG GREEN UPDATE BUTTON IS AT THE TOP, v2.21 (Scott 12/15: "remeber all apps supposed to have big green update button at top to update").
It fails if the bar ever goes back to the bottom, in any of the 13 Hubs. What it proves:
- All 13 Hubs, the new look, the classic one and the Night look, 320 to 412 px wide: the bar is the first thing on the screen, edge to edge, and
  nothing of the page is under it. The page moved down by the bar's height, the Marvel Bar sits right below it.
- Every tab. Scrolled down: it stays, and nothing else sticks to its place. Arriving while the page is scrolled: what was on the screen moves down with it.
- The full pages (Money, Health, Family, Pet, Cooking, Job and Collection Hub's, Trip Hub's map, Brain Dump, the morning brief, Cruise Hub's Help):
  the bar shows on them, their back button is free to tap, and it is still there when they close.
- A pop-up lies over it as before (a half-typed form can't be lost to a stray tap) and it is back when that closes.
- A phone with a notch: the green reaches behind the status bar, its words don't, and the page has no double gap.
- No update waiting: nothing on the screen is moved.
- The lock screen (free time over), the Recipe Reel's messages, and printing: the bar isn't on paper.
- Wide screens, big letters, the opening glide: the card it glides to lands below the bar.
What a tap does is tested in test_update_ready.py. Made-up records and helpers come from test_marvelbar.py (fake network, frozen clock).

RUN:   python tests/test_update_bar.py            (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
       python tests/test_update_bar.py pethub     only that Hub
       SHOTS=<folder>                             also keeps pictures there
"""
import glob, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T, test_marvelbar as M
from playwright.sync_api import sync_playwright

OK = FAIL = 0; RAN = {}                        # RAN: how many Hubs each check that only some have really ran in
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}", flush=True)
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}", flush=True)

NIGHT = {"cruisehub": "cruisehub.look", "triphub": "triphub.look", "homehub": "homehub.look"}
# a full page of each Hub: how it opens, the sheet, what closes it
PAGES = {
 "dayhub": [("Brain Dump", "openQA('dump')", "#qa", "closeQA()"), ("the morning brief", "showBrief()", "#brief", "closeBrief()")],
 "cruisehub": [("Help", "showHelp()", "#helpSheet", "hideSheet('helpSheet')"), ("the morning brief", "showBrief()", "#brief", "closeBrief()")],
 "triphub": [("Don't Miss It", "dmOpen('')", "#dmSheet", "dmClose()")],
 "moneyhub": [("Bills", "showMh('bills')", "#mhSheet", "hideMh()")],
 "healthhub": [("Meds", "showHh('meds')", "#hhSheet", "hideHh()")],
 "familyhub": [("Calendar", "showFh('cal')", "#fhSheet", "hideFh()"), ("Messages", "showFh('msgs')", "#fhSheet", "hideFh()")],
 "pethub": [("Care", "showPt('care')", "#ptSheet", "hidePt()")],
 "cookinghub": [("My Pantry", "showCk('pantry')", "#ckSheet", "hideCk()")],
 "jobhub": [("Jobs", "showJh('jobs')", "#jhSheet", "hideJh()")],
 "collectionhub": [("Find", "showCl('find')", "#clSheet", "hideCl()")],
}
LOCKS = {"familyhub": "fhLockHtml", "cookinghub": "ckLockHtml", "jobhub": "jhLockHtml", "collectionhub": "clLockHtml"}
TABS = "#tabbar button, #mvNav > button:not(.mt-plus), #hhNav > button, #fhNav > button"

JS = """(() => {
  window.UB = {
    vis: e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > .05; },
    bar: () => { const e = document.getElementById('updBar'); if (!e || !e.offsetWidth) return null; const r = e.getBoundingClientRect(), x = [.06, .3, .5, .7, .94].map(f => r.left + r.width * f), y = [.2, .5, .85].map(f => r.top + (window.__notch || 0) + (r.height - (window.__notch || 0)) * f);
      const sm = getComputedStyle(e.querySelector('.upd-t small')).color; const own = y.every(b => x.every(a => { const h = document.elementFromPoint(a, b); return !!h && !!h.closest('#updBar'); })), t = e.querySelector('.upd-t b').getBoundingClientRect(), go = e.querySelector('.upd-go');
      const gr = go ? go.getBoundingClientRect() : null;
      return { sm, top: r.top, bottom: r.bottom, left: r.left, right: r.right, w: innerWidth, h: innerHeight, body: document.body.getBoundingClientRect().width, own, text: e.innerText, words: t.top, go: gr && { w: gr.width, h: gr.height, right: gr.right, cut: go.scrollWidth > go.clientWidth + 1 } }; },
    // words, buttons and boxes of the page (or of one full page) that lie under the bar
    under: root => { const b = document.getElementById('updBar').getBoundingClientRect(); return [...document.querySelectorAll((root || 'body') + ' *')].filter(e => { if (e.closest('#updBar, #toast, .confetti, script, style') || !UB.vis(e)) return false;
      if (!root && e.closest('.sheet, .brief')) return false;
      if (!(e.matches('button, a, input, select, textarea, label, summary') || [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()))) return false;
      const r = e.getBoundingClientRect(); return r.top < b.bottom - 1 && r.bottom > b.top + 1 && r.right > 0 && r.left < innerWidth; }).map(e => `${e.tagName}.${e.className && e.className.baseVal === undefined ? e.className : ''} "${(e.innerText || e.value || '').slice(0, 30)}" ${Math.round(e.getBoundingClientRect().top)}`).slice(0, 5); },
    spots: () => [...document.querySelectorAll('#mbBar .mb-pill, #cards button, #cards input, #hero button, #cards h3')].filter(UB.vis).slice(0, 40).map(e => e.getBoundingClientRect().top + scrollY),
    hit: sel => { const e = [...document.querySelectorAll(sel)].find(UB.vis); if (!e) return null; const r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!h && (h === e || e.contains(h) || h.contains(e)) && !h.closest('#updBar'); },
  };
  window.still = () => { if (typeof hubPanStop === 'function') { hubPanStop(); window.hubPanGlide = () => {}; } };   // the opening glide would move the page while it's being measured
  return 1; })()"""


def ran(k): RAN[k] = RAN.get(k, 0) + 1


def settle(a, first=200):                      # the cards rise into place when a page is drawn: measure when that's over
    a.page.wait_for_timeout(first)
    a.page.wait_for_function("!document.getAnimations().some(x => x.playState === 'running' && x.effect && x.effect.getComputedTiming().iterations !== Infinity)", timeout=8000, polling=60)


def arrive(a):
    a.ctx._version = {"version": "99.9", "notes": {"99.9": ["Test"]}}
    a.js("checkUpdate()"); settle(a, 400)


def good(g, notch=0):
    """At the top, edge to edge, all of it showing and tappable, its button not cut, its words under the status bar."""
    return bool(g) and abs(g["top"]) < 1 and g["bottom"] <= notch + 86 and g["bottom"] - notch >= 48 and g["right"] - g["left"] >= min(g["w"], g["body"]) - 1 and g["own"] and g["words"] >= notch + 4 \
        and "Update ready" in g["text"] and "Update now" in g["text"] and g["sm"] == "rgb(255, 255, 255)" and not g["go"]["cut"] and g["go"]["right"] <= g["w"] - 4


def notch_on(a, px=47):
    c = a.ctx.new_cdp_session(a.page); c.send("Emulation.setSafeAreaInsetsOverride", {"insets": {"top": px, "topMax": px, "bottom": 34, "bottomMax": 34}}); a.page.wait_for_timeout(80)
    a.js("px => { window.__notch = px; }", px)
    return a.js("(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;top:0;height:env(safe-area-inset-top,0px)'; document.body.appendChild(d); const h = d.offsetHeight; d.remove(); return h; })()")


def one(b, base, hid, look, w, h, name, more="", notch=0):
    a = M.app(b, base, hid, look, width=w, height=h, more=more); a.js(JS); a.js("still(); window.scrollTo(0, 0); 0"); settle(a)
    if notch: check(f"{name}: the test phone has a notch", notch_on(a, notch) == notch)
    was = a.js("UB.spots()"); check(f"{name}: no update waiting, no bar", a.js("UB.bar()") is None and not a.js("document.body.classList.contains('upd-on') || !!document.documentElement.style.getPropertyValue('--upd-h')"))
    gap0 = a.js("(e => e ? e.getBoundingClientRect().top : null)(document.querySelector('#mbBar .mb-pill'))")
    arrive(a); g = a.js("UB.bar()")
    check(f"{name}: the bar is at the TOP, edge to edge, all of it showing", good(g, notch), g)
    un = a.js("UB.under()"); check(f"{name}: nothing of the page is under it", un == [], un)
    now = a.js("UB.spots()"); room = (g["bottom"] if g else 0) - notch
    moved = sorted({round(y - x) for x, y in zip(was, now)}); check(f"{name}: the page moved down by the bar's height", len(was) == len(now) > 0 and all(abs(m - room) <= 2 for m in moved), (room, moved, len(was), len(now)))
    pill = a.js("(e => e ? e.getBoundingClientRect().top : null)(document.querySelector('#mbBar .mb-pill'))")
    if gap0 is not None: check(f"{name}: the Marvel Bar sits right below it, no double gap", pill is not None and abs((pill - g["bottom"]) - (gap0 - notch)) <= 2, (gap0, pill, g["bottom"]))
    return a, g


def hub(b, base, hid):
    H = M.HUBS[hid]; nm = H["name"]; print(f"\n[{nm}]")
    a, g = one(b, base, hid, None, 390, 844, nm); M.shot(a, f"{hid}_390")
    # scrolled
    a.js("window.scrollTo(0, 700)"); a.page.wait_for_timeout(120); g = a.js("UB.bar()"); sy = a.js("scrollY")
    check(f"{nm}: scrolled down ({round(sy)} px) it stays at the top", good(g), g)
    p = a.js("(e => e ? e.getBoundingClientRect().top : null)(document.querySelector('#mbBar .mb-pill'))"); check(f"{nm}: ...and the Marvel Bar stays right below it", p is None or 0 < p - g["bottom"] < 14, (p, g and g["bottom"]))
    tb = a.js("(e => e && UB.vis(e) ? e.getBoundingClientRect().top : null)(document.querySelector('.fh-topbar'))")
    if tb is not None: check(f"{nm}: ...and its blue top line under that", tb >= (p or 0) + 30, (tb, p))
    M.shot(a, f"{hid}_390_scrolled"); a.js("window.scrollTo(0, 0)"); a.page.wait_for_timeout(80)
    # every tab
    n = a.js("sel => [...document.querySelectorAll(sel)].filter(UB.vis).length", TABS); bad = []
    for i in range(n):
        a.js("([sel, i]) => { const t = [...document.querySelectorAll(sel)].filter(UB.vis)[i]; if (t) t.click(); }", [TABS, i]); a.page.wait_for_timeout(180)
        sh = a.js("(() => { const s = [...document.querySelectorAll('.sheet:not(.hidden)')].find(UB.vis); return s ? '#' + s.id : ''; })()"); full = sh and a.js("id => getComputedStyle(document.querySelector(id)).top !== '0px'", sh)
        if sh and not full: a.js("id => document.querySelector(id).classList.add('hidden')", sh)
        else: a.js("sh => { if (sh) { const b = document.querySelector(sh + ' .sheet-body'); b && (b.scrollTop = 0); } else window.scrollTo(0, 0); }", sh); a.page.wait_for_timeout(60)
        g = a.js("UB.bar()"); u = a.js("r => UB.under(r)", sh if full else "")
        if not good(g) or u: bad.append((i, g, u))
        if full: a.js("typeof hideMh === 'function' && MODE === 'money' && hideMh(); MODE === 'health' && hideHh(); MODE === 'family' && hideFh(); 0"); a.page.wait_for_timeout(80)
    if n: ran("tabs"); check(f"{nm}: on every tab ({n}) it's at the top with nothing under it", not bad, bad[:2])
    # the full pages
    for what, op, sel, cl in PAGES.get(hid, []):
        ran("full pages"); a.js(f"window.scrollTo(0, 0); {op}; 0"); a.page.wait_for_timeout(500)
        st = a.js("""sel => { const s = document.querySelector(sel); if (!s || !UB.vis(s)) return null; const r = (s.querySelector('.sheet-body') || s).getBoundingClientRect(); return { top: r.top, bottom: r.bottom, h: innerHeight }; }""", sel); g = a.js("UB.bar()")
        check(f"{nm}, {what}: the bar is at the top of the full page too", good(g), g)
        check(f"{nm}, {what}: the page starts right below it and reaches the bottom", bool(st) and g and abs(st["top"] - g["bottom"]) <= 12 and st["bottom"] >= st["h"] - 2 and st["bottom"] <= st["h"] + 2, (st, g and g["bottom"]))
        u = a.js("r => UB.under(r)", sel); check(f"{nm}, {what}: nothing of it is under the bar", u == [], u)
        back = a.js("sel => UB.hit([sel + ' [data-close]', sel + ' [aria-label=\"Back\"]', sel + ' [aria-label^=\"Back\"]', sel + ' [aria-label=\"Close\"]', sel + ' .icon-btn', sel + ' [data-brief]'].join(', '))", sel); check(f"{nm}, {what}: its back or close button is free to tap", back is True, back)
        M.shot(a, f"{hid}_390_{re.sub('[^a-z]', '', what.lower())}")
        a.js(f"{cl}; 0"); a.page.wait_for_timeout(250); g = a.js("UB.bar()"); check(f"{nm}, {what}: closed, the bar is still there", good(g), g)
    # a pop-up
    if a.js("!!document.getElementById('qa')"):
        a.js("openQA('event'); 0"); a.page.wait_for_timeout(350); r = a.js("(() => { const x = document.querySelector('#qa [data-close]').getBoundingClientRect(); return { hit: UB.hit('#qa [data-close]'), over: !UB.bar().own, x: x.top }; })()")
        check(f"{nm}: a pop-up lies over it, its ✕ free to tap", r["hit"] is True and r["over"], r)
        a.page.click("#qa [data-close]"); a.page.wait_for_timeout(250); check(f"{nm}: ...closed, the bar is back", good(a.js("UB.bar()")), a.js("UB.bar()"))
    a.ctx.close()
    # other sizes and looks
    for w, h in ((320, 568), (360, 740), (412, 915)):
        a, g = one(b, base, hid, None, w, h, f"{nm}, {w} px"); M.shot(a, f"{hid}_{w}")
        if hid in PAGES and w == 320:
            what, op, sel, cl = PAGES[hid][0]; a.js(f"{op}; 0"); a.page.wait_for_timeout(450); u = a.js("r => UB.under(r)", sel); g = a.js("UB.bar()"); check(f"{nm}, {w} px, {what}: the same on the full page", good(g) and u == [], (g, u)); M.shot(a, f"{hid}_{w}_page")
        a.ctx.close()
    if "classic" in H["looks"]: a, g = one(b, base, hid, "classic", 390, 844, f"{nm}, classic look"); M.shot(a, f"{hid}_classic"); a.ctx.close()
    if hid in NIGHT:
        a, g = one(b, base, hid, "night", 390, 844, f"{nm}, Night look"); check(f"{nm}: it really is the Night look", a.js("/\\b(ctn|ttn|htn)\\b/.test(document.body.className)"), a.js("document.body.className")); M.shot(a, f"{hid}_night"); a.ctx.close()
    if hid == "pethub":
        a, g = one(b, base, hid, None, 390, 844, f"{nm}, Night look", more="pt().night = true; try { localStorage.setItem('pethub.look', 'night'); } catch (e) {}"); M.shot(a, f"{hid}_night"); a.ctx.close()
    a, g = one(b, base, hid, None, 390, 844, f"{nm}, big letters", more="S.simple = true;"); M.shot(a, f"{hid}_simple"); a.ctx.close()
    # a notch
    a, g = one(b, base, hid, None, 390, 844, f"{nm}, a phone with a notch", notch=47); M.shot(a, f"{hid}_notch")
    for what, op, sel, cl in PAGES.get(hid, [])[:1]:
        a.js(f"{op}; 0"); a.page.wait_for_timeout(500); g = a.js("UB.bar()"); u = a.js("r => UB.under(r)", sel)
        check(f"{nm}, a notch, {what}: all of the bar shows, the page starts below it", good(g, 47) and u == [], (g, u)); M.shot(a, f"{hid}_notch_page")
    a.ctx.close()
    # it arrives while the page is scrolled: what was on the screen moves down, it isn't covered
    a = M.app(b, base, hid, None); a.js(JS); a.js("still(); window.scrollTo(0, 400); 0"); settle(a)
    mark = a.js("""(() => { const e = [...document.querySelectorAll('#cards button, #cards h3, #cards b')].filter(UB.vis).find(e => { const r = e.getBoundingClientRect(); return r.top > 80 && r.top < innerHeight - 200; }); if (!e) return null; e.dataset.ubmark = 1; window.__mark = { y: scrollY, t: e.getBoundingClientRect().top, s: (e.innerText || '').slice(0, 20) }; return window.__mark; })()""")
    if mark and mark["y"] > 60:
        ran("arrives while scrolled")
        a.ctx._version = {"version": "99.9", "notes": {"99.9": ["Test"]}}
        a.js("(() => { window.__r = render; render = function () { paintUpd(); }; return checkUpdate(); })()"); a.page.wait_for_timeout(500)   # the same page (not drawn again), so the marked piece can be followed
        r = a.js("(() => { const e = document.querySelector('[data-ubmark]'); render = window.__r; return e ? { t: e.getBoundingClientRect().top, y: scrollY, b: document.getElementById('updBar').getBoundingClientRect().bottom } : null; })()")
        check(f"{nm}: it arrives while the page is scrolled: what was on the screen moves down with it", bool(r) and abs((r["t"] - mark["t"]) - r["b"]) <= 3, (mark, r))
    a.ctx.close()
    # a button that jumps to a card further down: the card lands below the bar, not under it
    a = M.app(b, base, hid, None); a.js(JS); a.js("still(); window.scrollTo(0, 0); 0"); arrive(a)
    r = a.js("""(() => { const c = [...document.querySelectorAll('#cards > *')].filter(UB.vis).find(e => { const t = e.getBoundingClientRect().top; return t > innerHeight * .8 && document.documentElement.scrollHeight - t > innerHeight + 10; }); if (!c) return null;
      c.scrollIntoView({ block: 'start' }); const p = document.querySelector('#mbBar .mb-pill'); return { card: c.getBoundingClientRect().top, bar: Math.max(document.getElementById('updBar').getBoundingClientRect().bottom, p ? p.getBoundingClientRect().bottom : 0) }; })()""")
    if r: ran("jump to a card"); check(f"{nm}: a button that jumps to a card: the card lands below the bar", r["card"] >= r["bar"] - 1, r)
    a.ctx.close()
    # the opening glide
    a = M.app(b, base, hid, None); a.js(JS); a.js("still(); window.scrollTo(0, 0); 0"); y0 = a.js("hubPanY()"); arrive(a); y1 = a.js("hubPanY()")
    if y0 and y1:
        ran("glide")
        a.js("y => window.scrollTo(0, y)", y1); a.page.wait_for_timeout(120)
        r = a.js("""(() => { const el = HUB_PAN_TO.map(s => document.querySelector(s)).map(x => x && x.matches('.ck-search') && !x.offsetHeight ? x.nextElementSibling : x).find(Boolean) || document.getElementById('cards'); const mb = document.getElementById('mbBar'), tb = document.querySelector('.fh-topbar'); return { el: el.getBoundingClientRect().top, edge: Math.max(document.getElementById('updBar').getBoundingClientRect().bottom, mb ? mb.getBoundingClientRect().bottom : 0, tb ? tb.getBoundingClientRect().bottom : 0) }; })()""")
        check(f"{nm}: the opening glide lands below the bar", r["el"] >= r["edge"] - 2 and r["el"] - r["edge"] < 30, (y0, y1, r)); M.shot(a, f"{hid}_glide")
    a.ctx.close()

    if hid in LOCKS:
        for px in (0, 47):
            a = M.app(b, base, hid, None); a.js(JS); a.js("still(); window.scrollTo(0, 0); 0"); nt = f", a phone with a notch" if px else ""
            if px: notch_on(a, px)
            arrive(a); a.js(f"document.getElementById('updBar').remove(); window.hubLockHtml = () => {LOCKS[hid]}(); render(); 0"); g = a.js("UB.bar()")
            check(f"{nm}, locked{nt}: the bar is there the moment the lock screen is", bool(g) and a.js("document.body.classList.contains('hub-locked')"), g)
            settle(a); g = a.js("UB.bar()"); u = a.js("UB.under()"); t = a.js("document.querySelector('.hub-lock').getBoundingClientRect().top")
            check(f"{nm}, locked{nt}: at the top, the lock screen starts below it", good(g, px) and u == [] and t >= g["bottom"] - 1, (g, u, t)); ran("lock"); M.shot(a, f"{hid}_lock{px or ''}"); a.ctx.close()
    if hid == "cookinghub":
        a = M.app(b, base, hid, None); a.js(JS); a.js("still(); 0"); arrive(a); a.js("showCk('reel'); 0"); a.page.wait_for_timeout(600); a.js("toast('Saved to Favorites'); 0"); a.page.wait_for_timeout(400)
        r = a.js("""(() => { const t = document.getElementById('toast').getBoundingClientRect(), k = [...document.querySelectorAll('#ckSheet button')].filter(UB.vis).filter(e => { const q = e.getBoundingClientRect(); return q.bottom > t.top + 1 && q.top < t.bottom - 1 && q.right > t.left && q.left < t.right && q.height < 60; }); return { on: document.body.classList.contains('ck-reelon'), top: t.top, h: t.height, bar: UB.bar().bottom, over: k.map(e => e.innerText.slice(0, 20)) }; })()""")
        check(f"{nm}, the Recipe Reel: a message shows below the bar and on no button", r["on"] and r["h"] > 20 and r["top"] >= r["bar"] and r["over"] == [], r); M.shot(a, f"{hid}_reel"); a.ctx.close()


def rules():
    print("\n[The rule itself: never at the bottom again]")
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    css = {os.path.basename(f): re.sub(r"/\*.*?\*/", "", open(f, encoding="utf-8").read(), flags=re.S) for f in glob.glob(os.path.join(root, "*.css"))}
    bad = [(f, m.group(0)[:160]) for f, t in css.items() for m in re.finditer(r"[^{}]*(?:#updBar|\.upd-bar)(?![\w-])[^{}]*\{([^}]*)\}", t) if re.search(r"(?:^|[;\s])bottom\s*:|position\s*:\s*(?:fixed|absolute)", m.group(1))]
    check("no style sheet puts the Update bar at the bottom or floats it over the page", not bad, bad)
    app = open(os.path.join(root, "app.js"), encoding="utf-8").read(); i = app.index("function paintUpd("); fn = app[i:app.index("\n}\n", i)]
    check("app.js puts it first on the page and never sets a bottom", "body.prepend(el)" in fn and "style.bottom" not in fn and "appendChild(el)" not in fn)
    hubs = [h for h in sorted(os.listdir(os.path.dirname(root))) if os.path.exists(os.path.join(os.path.dirname(root), h, "index.html")) and "../dayhub/app.js" in open(os.path.join(os.path.dirname(root), h, "index.html"), encoding="utf-8").read()]
    check("every other Hub runs this same engine (12 of them), none has a bar of its own", len(hubs) >= 12 and all(not re.search(r"upd-bar|updBar", open(f, encoding="utf-8").read()) for h in hubs for f in glob.glob(os.path.join(os.path.dirname(root), h, "*.*")) if f.endswith((".css", ".js", ".html"))), hubs)


def wide(b, base):
    print("\n[A tablet and a computer]")
    for hid, w in (("dayhub", 820), ("moneyhub", 1280), ("familyhub", 820)): a, g = one(b, base, hid, None, w, 900, f"{M.HUBS[hid]['name']}, {w} px"); M.shot(a, f"{hid}_{w}"); a.ctx.close()
    for w, moved in ((390, True), (700, False)):      # on a phone the Home picture moves down with its tiles; on a wide screen it fills the screen and stays, or a plain strip would show beside the bar
        a = M.app(b, base, "moneyhub", None, width=w, height=844); a.js(JS); arrive(a); t = a.js("getComputedStyle(document.body, '::before').translate")
        check(f"Money Hub, {w} px: the Home picture {'moves down with its tiles' if moved else 'stays, filling the screen'}", (t not in ("none", "0px")) == moved, t); a.ctx.close()
    a = M.app(b, base, "collectionhub", None); a.js(JS); arrive(a); a.js("showCl('find'); 0"); a.page.wait_for_timeout(300); a.page.emulate_media(media="print")
    r = a.js("[getComputedStyle(document.getElementById('updBar')).display, getComputedStyle(document.getElementById('clSheet')).clipPath]"); check("printed: no green bar on the paper, nothing of the page cut off", r == ["none", "none"], r); a.ctx.close()


def main():
    pick = [x for x in sys.argv[1:] if x in M.HUBS or x in ("wide", "rules")]
    if not pick or "rules" in pick: rules()
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for hid in M.HUBS:
            if not pick or hid in pick: hub(b, base, hid)
        if not pick or "wide" in pick: wide(b, base)
        b.close()
    if not pick: check("each check that only some Hubs have really ran", all(RAN.get(k, 0) >= n for k, n in {"tabs": 8, "full pages": 12, "jump to a card": 8, "arrives while scrolled": 11, "glide": 9, "lock": 8}.items()), RAN)
    print(" ", RAN); srv.shutdown(); errs = [e for e in T.ERRORS + M.errors if "favicon" not in e and "Failed to fetch" not in e and "status of 404" not in e]   # 404 = the fake network has no answer for it
    check("no page or console errors", not errs, errs[:4])
    print(f"\n{OK} passed, {FAIL} failed"); sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
