"""
SAVE AS: theme_check.py   LOCATION: C:/MarvelApps/dayhub/tests/theme_check.py

LIGHT AND DARK, EVERY HUB, EVERY PAGE IT CAN REACH (Scott 12/25: "All apps must have light and dark mode ability"). For each Hub, in its own
look and in the other one: the first screen, then the first-run form filled in, then Home and every bottom tab. On each page every line of
text is measured against what is really behind it: the text is made see-through, the screen is photographed, the colors behind each line
are read from the picture (so photos and color blends count), and the contrast is worked out the way WCAG does it.
  FAIL = under 3 to 1 (hard to read) in the made look where the Hub's own look is fine on the same page.
Writes theme_check.json next to it. RUN: python theme_check.py [hub ...]   (no names = all 20)
"""
import os, sys, io, json, re, threading, http.server, functools, socket
from playwright.sync_api import sync_playwright
from PIL import Image

HUBS = "dayhub cruisehub triphub homehub autohub moneyhub seniorhub granthub legacyhub toolhub savingshub emergencyhub repairhub hubuniverse healthhub familyhub pethub jobhub collectionhub cookinghub".split()
LIGHT = {"seniorhub", "granthub", "legacyhub", "toolhub", "savingshub", "emergencyhub", "repairhub", "familyhub", "pethub", "cookinghub"}
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))   # C:/MarvelApps
W = 390

COLLECT = r"""(() => {
  const out = [], seen = new Set(), H = document.documentElement.clientHeight;
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = tw.nextNode())) {
    const t = n.nodeValue.replace(/\s+/g, ' ').trim();
    if (!/[A-Za-z0-9]/.test(t)) continue;                       // emoji / symbols carry their own colors
    const el = n.parentElement; if (!el || seen.has(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || +cs.opacity === 0 || el.closest('[aria-hidden="true"]') || el.closest('input,textarea,select,option,svg')) continue;
    let o = 1, e = el; while (e && e !== document.body) { o *= +getComputedStyle(e).opacity; e = e.parentElement; } if (o < 0.35) continue;
    const r = document.createRange(); r.selectNodeContents(n); const b = [...r.getClientRects()].find(x => x.width > 2 && x.height > 4);
    if (!b || b.bottom < 0 || b.top > H || b.right < 0 || b.left > innerWidth) continue;
    const top = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, b.left + Math.min(b.width, 30) / 2)), Math.min(H - 1, Math.max(0, b.top + b.height / 2)));
    if (top && top !== el && !el.contains(top) && !top.contains(el)) continue;   // covered by something else
    // scrolled out of sight inside a panel (12/26: the Pro table's top row above the Settings sheet's edge was measured against the page behind)
    { const cx = b.left + Math.min(b.width, 30) / 2, cy = b.top + b.height / 2; let a = el.parentElement, out = false;
      while (a && a !== document.body) { const as = getComputedStyle(a);
        if (as.overflowY !== 'visible' || as.overflowX !== 'visible') { const ar = a.getBoundingClientRect(); if (cy < ar.top || cy > ar.bottom || cx < ar.left || cx > ar.right) { out = true; break; } }
        a = a.parentElement; }
      if (out) continue; }
    { const z = window.__tcSkip && el.closest(window.__tcSkip); if (z && z !== document.body) continue; }   // a keep zone (photo header, the dawn brief): the same in both looks by design; a page-wide class (Day Hub's .dt-art) is not one
    seen.add(el); el.dataset.tcm = out.length;
    // gradient words (background-clip: text, color transparent): the glyphs are painted by the gradient, so the word's color is the
    // gradient's middle stop, and its box is marked so the background photo leaves the gradient out (12/26 Job / Collection / Auto Hub gold)
    let g = el, clip = null; while (g && g !== document.body) { const gs = getComputedStyle(g); if ((gs.webkitBackgroundClip || gs.backgroundClip) === 'text' && gs.backgroundImage !== 'none') { clip = g; break; } g = g.parentElement; }
    let col = cs.webkitTextFillColor || cs.color;
    if (clip) { const st = getComputedStyle(clip).backgroundImage.match(/rgba?\([^)]*\)/g) || []; if (st.length) col = st[Math.floor(st.length / 2)]; clip.dataset.tcclip = '1';
      const br = (getComputedStyle(clip).filter.match(/brightness\(([\d.]+)\)/) || [])[1];   // the made light look draws them darker
      if (br) { const v = col.match(/[\d.]+/g).map(Number); col = `rgba(${Math.round(v[0] * br)}, ${Math.round(v[1] * br)}, ${Math.round(v[2] * br)}, ${v.length > 3 ? v[3] : 1})`; } }
    const nm = q => q.tagName.toLowerCase() + (q.id ? '#' + q.id : '') + (q.classList.length ? '.' + [...q.classList].slice(0, 2).join('.') : '');
    const path = []; let p = el; for (let i = 0; i < 4 && p && p !== document.body; i++, p = p.parentElement) path.unshift(nm(p));
    // the exact address, for when one rule would land on two different backgrounds: 8 levels, and which one of its kind it is
    const p8 = []; p = el; for (let i = 0; i < 8 && p && p !== document.body; i++, p = p.parentElement) {
      const sib = p.parentElement ? [...p.parentElement.children].filter(c => c.tagName === p.tagName) : [];
      p8.unshift(nm(p) + (sib.length > 1 && !p.id ? ':nth-of-type(' + (sib.indexOf(p) + 1) + ')' : '')); }
    out.push({ t: t.slice(0, 50), c: col, clip: !!clip, p8: p8.join(' > '), fs: parseFloat(cs.fontSize), fw: +cs.fontWeight || 400, x: b.left, y: b.top, w: Math.min(b.width, innerWidth - b.left), h: b.height, path: path.join(' > ') });
  }
  return out;
})()"""
HIDE = "[data-tcclip]{background-image:none!important;background-color:transparent!important}*,*::before,*::after{transition:none!important;color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important;text-decoration-color:transparent!important}"

def rgba(s):
    v = [float(x) for x in re.findall(r"[\d.]+", s)]
    return (v + [1.0])[:4] if len(v) >= 3 else [0, 0, 0, 1]
def lum(c):
    f = lambda x: (x / 255) / 12.92 if x / 255 <= 0.03928 else (((x / 255) + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2])
def ratio(a, b):
    la, lb = lum(a), lum(b); hi, lo = max(la, lb), min(la, lb); return (hi + 0.05) / (lo + 0.05)

NOTOAST = "#toast,.toast{display:none!important;transition:none!important}"   # 12/26: a toast floating over a line made its background flip from round to round
RECTS = "(() => [...document.querySelectorAll('[data-tcm]')].map(e => { const r = e.getBoundingClientRect(); return [+e.dataset.tcm, Math.round(r.left), Math.round(r.top)]; }))()"
def measure(pg):
    # 12/26: pictures that load late and content that arrives late (the printables list) moved the page between reading where each line is
    # and photographing what is behind it, so backgrounds changed from run to run. Wait for the network to go quiet, and measure again if
    # anything moved while it was being photographed.
    try: pg.wait_for_load_state("networkidle", timeout=3000)
    except Exception: pass
    pg.add_style_tag(content=NOTOAST).evaluate("e => e.id = '__tnotoast'")
    try:
        for attempt in range(3):
            pg.evaluate("document.querySelectorAll('[data-tcm]').forEach(e => delete e.dataset.tcm)")
            m, moved = _measure(pg)
            if not moved: return m
            pg.wait_for_timeout(500)
        return m
    finally: pg.evaluate("(() => { const e = document.getElementById('__tnotoast'); if (e) e.remove(); })()")
def _measure(pg):
    items = pg.evaluate(COLLECT)
    if not items: return [], False
    before = {i: (x, y) for i, x, y in pg.evaluate(RECTS)}
    # while the background is photographed: no words, and no fix rules (they are !important and keyed on html[data-hub], so they would
    # beat the hiding and paint the fixed words into the "background" - the 12/26 bug that kept the Pro box spots from settling)
    pg.evaluate("(() => { const h = document.documentElement; h.dataset.tcHub = h.dataset.hub || ''; h.dataset.hub = '__measure'; })()")
    pg.add_style_tag(content=HIDE).evaluate("e => e.id = '__thide'")
    pg.wait_for_timeout(60)
    img = Image.open(io.BytesIO(pg.screenshot())).convert("RGB"); sx = img.width / W
    after = {i: (x, y) for i, x, y in pg.evaluate(RECTS)}
    moved = any(abs(after.get(i, (1e9, 1e9))[0] - x) > 2 or abs(after.get(i, (1e9, 1e9))[1] - y) > 2 for i, (x, y) in before.items())
    pg.evaluate("(() => { document.getElementById('__thide').remove(); const h = document.documentElement; h.dataset.hub = h.dataset.tcHub; delete h.dataset.tcHub; })()")
    out = []
    for it in items:
        x0, y0 = int(it["x"] * sx), int(it["y"] * sx); x1, y1 = int((it["x"] + it["w"]) * sx), int((it["y"] + it["h"]) * sx)
        px = []
        for gx in range(6):
            for gy in range(3):
                X = min(img.width - 1, max(0, x0 + (x1 - x0) * (gx + 0.5) / 6)); Y = min(img.height - 1, max(0, y0 + (y1 - y0) * (gy + 0.5) / 3))
                px.append(img.getpixel((int(X), int(Y))))
        px.sort(key=lum); bg = px[len(px) // 2]                  # the middle color behind the line
        tc = rgba(it["c"]); a = tc[3]
        fg = tuple(tc[i] * a + bg[i] * (1 - a) for i in range(3))
        big = it["fs"] >= 24 or (it["fs"] >= 18.6 and it["fw"] >= 700)
        out.append({"t": it["t"], "path": it["path"], "p8": it.get("p8", ""), "c": it["c"], "clip": it.get("clip", False), "r": round(ratio(fg, bg), 2), "big": big, "fg": "#%02x%02x%02x" % tuple(int(v) for v in fg), "bg": "#%02x%02x%02x" % bg})
    return out, moved

# ------------------------------------------------------------ hooked into the whole test suite (run_tests.App, TC_SCAN=<file>)
SIG = r"""(() => { const vis = e => e && e.offsetParent !== null; const sh = [...document.querySelectorAll('[id$="Sheet"], .sheet, [role=dialog]')].filter(e => !e.classList.contains('hidden') && vis(e)).map(e => e.id || e.className).join('|');
  const h = [...document.querySelectorAll('h1, h2, h3')].filter(vis).slice(0, 3).map(e => e.innerText.slice(0, 20)).join('|');
  return [location.pathname.split('/').filter(Boolean)[0] || '', document.documentElement.dataset.theme || '', document.body.className, sh, h].join(' ~ '); })()"""
_SEEN = set()
def scan_into(pg, path):
    sig = pg.evaluate(SIG)
    if sig in _SEEN: return
    _SEEN.add(sig)
    hub, theme = sig.split(" ~ ")[:2]
    m = measure(pg)
    with open(path, "a", encoding="utf-8") as f:
        f.write(json.dumps({"hub": hub, "theme": theme, "sig": sig[:160], "m": m}) + "\n")

def compare(native_file, other_file):
    """Lines under 3:1 in the made look that read fine (3:1 or better) in the Hub's own look, by Hub."""
    def load(fn):
        best = {}
        for line in open(fn, encoding="utf-8"):
            d = json.loads(line)
            for x in d["m"]:
                k = (d["hub"], x["t"], x["path"])
                if k not in best or x["r"] < best[k]["r"]: best[k] = dict(x, sig=d["sig"], theme=d["theme"])
        return best
    own, made = load(native_file), load(other_file)
    out = {}
    for k, x in made.items():
        o = own.get(k)
        hub = out.setdefault(k[0], {"lines": 0, "fails": [], "own_low": 0, "themes": set()})
        hub["lines"] += 1; hub["themes"].add(x["theme"])
        if x["r"] < 3.0 and (o is None or o["r"] >= 3.0): hub["fails"].append(dict(x, own=o and o["r"]))
    for k, o in own.items():
        if o["r"] < 3.0 and k[0] in out: out[k[0]]["own_low"] += 1
    return out

TAG = """(() => { document.querySelectorAll('[data-tcidx]').forEach(e => delete e.dataset.tcidx); let i = 0;
  for (const b of document.querySelectorAll('button, a[href^="#"], [role=tab]')) { const r = b.getBoundingClientRect();
    if (b.offsetParent && r.top > innerHeight * 0.8 && r.bottom <= innerHeight + 2 && r.height < 130 && r.width > 30) b.dataset.tcidx = i++; } return i; })()"""
SCROLLER = """(() => { const c = [...document.querySelectorAll('*')].filter(e => { const s = getComputedStyle(e); return /(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 40 && e.getBoundingClientRect().height > 200; })
  .sort((x, y) => y.getBoundingClientRect().height - x.getBoundingClientRect().height)[0]; return c ? (c.dataset.tcscroll = '1', 1) : 0; })()"""

def scrolls(pg, name, steps=3):
    """The page as it opens, then a screen further down, a few times (each its own page in the report)."""
    yield name
    for k in range(1, steps):
        moved = pg.evaluate("""(k) => { const el = document.querySelector('[data-tcscroll]'); const before = el ? el.scrollTop : scrollY;
          if (el) el.scrollTop += el.clientHeight * 0.85; else scrollBy(0, innerHeight * 0.85); return (el ? el.scrollTop : scrollY) !== before; }""", k)
        if not moved: break
        pg.wait_for_timeout(250)
        yield f"{name} (down {k})"
    pg.evaluate("(() => { const el = document.querySelector('[data-tcscroll]'); if (el) { el.scrollTop = 0; delete el.dataset.tcscroll; } scrollTo(0, 0); })()")

def pages(pg, hub, theme, port):
    """Yield a page name after getting there; the caller measures."""
    pg.goto(f"http://127.0.0.1:{port}/{hub}/", wait_until="load"); pg.wait_for_timeout(1800)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    yield "first screen"
    # the first-run form: a name, then its main button
    try:
        f = pg.locator("form:visible").first
        if f.count():
            inp = f.locator("input[type=text]:visible, input:not([type]):visible").first
            if inp.count(): inp.fill("Sam")
            city = f.locator("[name=city]:visible").first
            if city.count(): city.fill("83702")
            btn = f.locator("button[type=submit]:visible, button:visible").last
            if btn.count(): btn.click(timeout=3000); pg.wait_for_timeout(1200)
            for _ in range(2): pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
            pg.evaluate("(() => { const b = document.querySelector('[data-brief=\"go\"]'); if (b) b.click(); })()")
            yield from scrolls(pg, "home")
    except Exception: pass
    # the bottom bar: each button, tapped one by one (tagged again after every tap: the bar is drawn again)
    n = pg.evaluate(TAG); names = []
    for i in range(min(n, 7)):
        try:
            pg.evaluate(TAG)
            loc = pg.locator(f'[data-tcidx="{i}"]').first
            if not loc.count(): continue
            name = (loc.inner_text(timeout=1000) or loc.get_attribute("aria-label") or str(i)).strip().replace("\n", " ")[:20]
            if name in names: continue
            names.append(name)
            loc.click(timeout=3000); pg.wait_for_timeout(800)
            pg.evaluate(SCROLLER)
            yield from scrolls(pg, "tab: " + name)
            for _ in range(2): pg.keyboard.press("Escape"); pg.wait_for_timeout(150)
        except Exception: continue
    # Settings (where Light or dark lives), all the way down
    try:
        if pg.evaluate("typeof openSettings === 'function'"):
            pg.evaluate("openSettings()"); pg.wait_for_timeout(800)
            pg.evaluate(SCROLLER)
            yield from scrolls(pg, "settings", 6)
            pg.keyboard.press("Escape"); pg.wait_for_timeout(250)
    except Exception: pass

def main(hubs):
    s = socket.socket(); s.bind(("127.0.0.1", 0)); port = s.getsockname()[1]; s.close()
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Q, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    report = {}
    with sync_playwright() as p:
        b = p.chromium.launch()
        for hub in hubs:
            native = "light" if hub in LIGHT else "dark"; other = "dark" if native == "light" else "light"
            res = {}
            for theme in (native, other):
                ctx = b.new_context(viewport={"width": W, "height": 800}, device_scale_factor=1, has_touch=True, is_mobile=True)
                ctx.add_init_script(f"try {{ localStorage.setItem('hub.theme', '{'own' if theme == native else theme}'); localStorage.setItem('{hub}.tour', '1'); }} catch (e) {{}}")
                ctx.add_init_script("window.__tcSkip = " + json.dumps(skip_sel(hub)) + ";")
                ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{port}") or "fonts.g" in r.request.url else r.abort())
                pg = ctx.new_page(); got = {}
                try:
                    for name in pages(pg, hub, theme, port):
                        if name in got: continue
                        got[name] = {"m": measure(pg), "shown": pg.evaluate("document.documentElement.dataset.theme")}
                except Exception as e:
                    got["ERROR"] = {"m": [], "shown": str(e)[:120]}
                res[theme] = got; ctx.close()
            # compare: a line that is fine in the Hub's own look but under 3:1 in the made one
            fails, checked = [], 0
            ownall = {(x["t"], x["path"]): x for d in res[native].values() for x in d["m"]}
            for page, d in res[other].items():
                own = {(x["t"], x["path"]): x for x in res[native].get(page, {}).get("m", [])}
                for x in d["m"]:
                    checked += 1
                    o = own.get((x["t"], x["path"])) or ownall.get((x["t"], x["path"]))
                    if x["r"] < 3.0 and (o is None or o["r"] >= 3.0): fails.append(dict(x, page=page, own=o and o["r"], own_c=o and o["c"]))
            own_low_list = [dict(x, page=k) for k, d in res[native].items() for x in d["m"] if x["r"] < 3.0]
            own_low = len(own_low_list)
            shown_ok = all(d["shown"] == other for k, d in res[other].items() if k != "ERROR")
            report[hub] = {"native": native, "pages": list(res[other]), "checked": checked, "fails": fails, "own_look_low": own_low, "own_low_list": own_low_list, "shown_ok": shown_ok}
            print(f"{hub:14} {native:5}->{other:5} pages {len(res[other])}  lines {checked:4}  FAIL {len(fails):3}  (own look under 3:1: {own_low})  switch {'ok' if shown_ok else 'NOT APPLIED'}", flush=True)
        b.close()
    srv.shutdown()
    json.dump(report, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "theme_check.json"), "w"), indent=1)
    return report

def scan_report(own_file, other_file, skip=None):
    """12/26: the test suite's scan (TC_SCAN, run once with TC_THEME=own and once with flip) as a report write_fixes takes - the pages only a
    Hub with data shows (a trip's Home blocks, Nightly Reset, Upkeep...), which this file's own walk of a fresh phone never reaches. Made-look
    spots only (fails). skip = {hub: body class}: a page of that Hub with that class is skipped (Trip's "tt", Cruise's "ct": their new look's
    own Day and Night looks ARE their light and dark, nothing is made there); their Classic look is made and gets fixes like any other."""
    skip = skip or {}
    def load(fn):
        rows = {}
        for line in open(fn, encoding="utf-8"):
            d = json.loads(line)
            if d["hub"] in skip and skip[d["hub"]] in d["sig"].split(" ~ ")[2].split(): continue
            for x in d["m"]:
                k = (d["hub"], x["t"], x["path"])
                if k not in rows or x["r"] < rows[k]["r"]: rows[k] = dict(x, page=d["sig"][-60:], theme=d["theme"])
        return rows
    own, made = load(own_file), load(other_file)
    rep = {}
    for k, x in made.items():
        hub = k[0]
        if hub not in HUBS: continue
        o = own.get(k); v = rep.setdefault(hub, {"native": "light" if hub in LIGHT else "dark", "fails": [], "own_low_list": []})
        if x["r"] < 3.0 and (o is None or o["r"] >= 3.0): v["fails"].append(dict(x, own=o and o["r"], own_c=o and o["c"]))
    return rep

# ------------------------------------------------------------ --fix: the most readable word color for each spot the check found
FIX_START = "/* === THEME FIXES: made by tests/theme_check.py --fix (one rule per spot it found; re-made by every --fix run, old ones kept) === */"
FIX_END = "/* === END THEME FIXES === */"
OWN_FIX_BELOW = 2.5
SAFE = re.compile(r"^[\w#.\- >():]+$")
def skip_sel(hub):
    """The keep zones of this Hub (make_theme_css.KEEP: styles.css's for every Hub + its own file's): their words keep the Hub's own
    colors in both looks by design, so they are not measured and never get a fix (12/26: Health Hub's photo header and the dawn brief
    changed with the time of day and the photo, so fixes written at dawn would have put dark words on the night sky)."""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "tools"))
    import make_theme_css as M
    return ", ".join(M.KEEP.get("styles.css", []) + M.KEEP.get(HUB_CSS.get(hub, ""), [])) or None
HUB_CSS = {"dayhub": "daytiles.css", "cruisehub": "cruisetiles.css", "triphub": "triptiles.css", "homehub": "hometiles.css", "autohub": "autotiles.css",
           "moneyhub": "moneytiles.css", "seniorhub": "seniortiles.css", "granthub": "granttiles.css", "legacyhub": "legacytiles.css", "toolhub": "tooltiles.css",
           "savingshub": "savingstiles.css", "emergencyhub": "emergencytiles.css", "repairhub": "repairtiles.css", "hubuniverse": "styles.css",
           "healthhub": "healthtiles.css", "familyhub": "family.css", "pethub": "pettiles.css", "jobhub": "jobtiles.css", "collectionhub": "collectiontiles.css",
           "cookinghub": "cookingtiles.css"}      # each Hub's fixes live in its OWN style file (only that Hub loads it); Hub Universe has none, so styles.css
DH_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def _read_block(fn):
    src = open(os.path.join(DH_DIR, fn), encoding="utf-8").read(); rules = {}
    if FIX_START in src:
        blk = src[src.index(FIX_START) + len(FIX_START):src.index(FIX_END)]
        for m in re.finditer(r"^(html\[[^{]+?) \{ (.*?) \}$", blk, re.M): rules[m.group(1)] = m.group(2)
        src = src[:src.index(FIX_START)].rstrip("\n") + src[src.index(FIX_END) + len(FIX_END):]
    return src, rules
def write_fixes(report):
    old, srcs = {}, {}
    for fn in sorted(set(HUB_CSS.values())):
        srcs[fn], r = _read_block(fn); old.update(r)
    added, skipped, picks, own_picks = 0, [], [], []
    for hub, v in report.items():
        other = "dark" if v["native"] == "light" else "light"
        for f in v["fails"]:
            if f.get("clip") or not SAFE.match(f["path"]) or not re.search(r"[#.]", f["path"]): skipped.append((hub, f["t"], f["path"])); continue   # gradient words: a hand fix, never a flat color
            bg = tuple(int(f["bg"][i:i + 2], 16) for i in (1, 3, 5))
            cands = ["#ffffff", "#14161c"]
            if f.get("own_c"):
                oc = rgba(f["own_c"]); cands.insert(0, "#%02x%02x%02x" % tuple(int(oc[i] * oc[3] + bg[i] * (1 - oc[3])) for i in range(3)))
            con = lambda c: ratio(tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)), bg)
            best = cands[0] if f.get("own_c") and con(cands[0]) >= 4.5 else max(cands, key=con)      # the Hub's own color when it reads well there
            pre = f'html[data-theme="{other}"][data-native="{v["native"]}"][data-hub="{hub}"] '
            picks.append((pre + f["path"], pre + f["p8"] if f.get("p8") and SAFE.match(f["p8"]) else "", best))
    # the Hub's OWN look too (12/26: the engine's Settings page in the newer light Hubs was navy on navy): only what is truly unreadable,
    # under 2.5 to 1, so a designed color choice (white on an orange button) stays as drawn
    for hub, v in report.items():
        nat = v["native"]
        for f in v.get("own_low_list", []):
            if f["r"] >= OWN_FIX_BELOW or f.get("clip") or not SAFE.match(f["path"]) or not re.search(r"[#.]", f["path"]): continue
            bg = tuple(int(f["bg"][i:i + 2], 16) for i in (1, 3, 5))
            best = max(["#ffffff", "#14161c"], key=lambda c: ratio(tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)), bg))
            pre = f'html[data-theme="{nat}"][data-native="{nat}"][data-hub="{hub}"] '
            if f.get("p8") and SAFE.match(f["p8"]): own_picks.append((pre + f["p8"], best))      # the own look: ONLY the exact spot measured, never a look-alike
    for sel, c in own_picks:
        if sel not in old: added += 1
        old[sel] = f"color: {c} !important;"
    short = {}
    for s4, s8, c in picks: short.setdefault(s4, set()).add(c)
    for s4, s8, c in picks:
        clash = len(short[s4]) > 1 or (s4 in old and old[s4] != f"color: {c} !important;")
        sel = s8 if clash and s8 else s4
        if sel not in old: added += 1
        old[sel] = f"color: {c} !important;"
    per = {fn: {} for fn in srcs}
    for k, v in old.items():
        m = re.search(r'\[data-hub="(\w+)"\]', k); per[HUB_CSS.get(m.group(1) if m else "", "styles.css")][k] = v
    for fn, rules in per.items():
        src = srcs[fn].rstrip("\n")
        if rules: src += "\n\n" + FIX_START + "\n" + "\n".join(f"{k} {{ {v} }}" for k, v in sorted(rules.items())) + "\n" + FIX_END
        open(os.path.join(DH_DIR, fn), "w", encoding="utf-8", newline="\n").write(src + "\n")
    print(f"--fix: {added} new rules, {len(old)} in all, each in its Hub's own style file; {len(skipped)} spots need a hand fix: {skipped[:6]}")

if __name__ == "__main__":
    if "--fix-from-scan" in sys.argv:          # 12/26: python tests/theme_check.py --fix-from-scan own.jsonl flip.jsonl
        i = sys.argv.index("--fix-from-scan"); write_fixes(scan_report(sys.argv[i + 1], sys.argv[i + 2], skip={"triphub": "tt", "cruisehub": "ct"})); sys.exit(0)
    rep_ = main([h for h in sys.argv[1:] if h in HUBS] or HUBS)
    if "--fix" in sys.argv: write_fixes(rep_)
