"""
SAVE AS: test_theme.py   LOCATION: C:/MarvelApps/dayhub/tests/test_theme.py

LIGHT AND DARK (features.js THEME_KEY "hub.theme" + ui.js #themeBox + the made blocks at the end of each style file, Scott 12/25: "All apps must
have light and dark mode ability"). Checks: the style files all carry their made block (and the tool makes the same thing again); a brand-new
phone follows the phone's light or dark (Scott 12/26 "Yes, both"); Settings has "Light or dark" with Match my phone / Light / Dark /
Own look; Dark on a light Hub and Light on a dark Hub really turn the page (the page and its cards, not just a flag);
Match my phone follows the phone both ways and when the phone changes; the pick stays after a reload and reaches another Hub; the Marvel Bar
finds it ("dark mode"); the bar color at the top of the phone follows; no page errors.

RUN:   python tests/test_theme.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import os, re, sys, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}")
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}")

DH = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CKP, SNP = "/../cookinghub/", "/../seniorhub/"
AT = "2026-12-20T15:00:00"
LUM = """(sel) => { const el = document.querySelector(sel); if (!el) return -1; let e = el, c = '';
  while (e) { c = getComputedStyle(e).backgroundColor; if (c && !/rgba\\(0, 0, 0, 0\\)|transparent/.test(c)) break; e = e.parentElement; }
  if (!e) c = getComputedStyle(document.documentElement).backgroundColor;
  const v = (c.match(/[\\d.]+/g) || [255, 255, 255]).map(Number); return Math.round(0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]); }"""
TEXTLUM = """(sel) => { const el = document.querySelector(sel); if (!el) return -1; const v = getComputedStyle(el).color.match(/[\\d.]+/g).map(Number);
  return Math.round(0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]); }"""
BODY_BG = """() => { const pick = c => c && !/rgba\\(0, 0, 0, 0\\)|transparent/.test(c) ? c : ''; const c = pick(getComputedStyle(document.body).backgroundColor) ||
  pick(getComputedStyle(document.documentElement).backgroundColor) || 'rgb(255,255,255)'; const im = getComputedStyle(document.body).backgroundImage;
  const v = ((im && im !== 'none' ? (im.match(/rgba?\\([^)]*\\)|#[0-9a-f]{3,6}/i) || [c])[0] : c).match(/[\\d.]+/g) || [255, 255, 255]).map(Number);
  return Math.round(0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]); }"""

def theme(a): return a.page.evaluate("[document.documentElement.dataset.theme, document.documentElement.dataset.native, document.documentElement.style.colorScheme]")

def settings(a):
    a.page.evaluate("openSettings()"); a.page.wait_for_selector("#themeBox")

def main():
    os.environ["TC_THEME"] = "none"      # this test checks the real first-visit default (the rest of the suite pins each Hub's own look)
    T.ERRORS.clear()
    # ---- the made blocks: every style file has exactly one, and making them again changes nothing
    import importlib.util
    spec = importlib.util.spec_from_file_location("mtc", os.path.join(DH, "tools", "make_theme_css.py")); M = importlib.util.module_from_spec(spec); spec.loader.exec_module(M)
    for f in [x for x in M.DARK_NATIVE + M.LIGHT_NATIVE if os.path.exists(os.path.join(DH, x))]:
        s = open(os.path.join(DH, f), encoding="utf-8").read()
        check(f"{f}: one made light/dark block", s.count(M.START) == 1 and s.count(M.END) == 1 and s.index(M.START) < s.index(M.END), f)
        want = "light" if f in M.DARK_NATIVE else "dark"
        blk = s[s.index(M.START):s.index(M.END)]
        if f in M.OWN_DARK:
            check(f"{f}: keeps its own designed dark look (nothing made)", "[data-theme" not in blk and f"data-{M.OWN_DARK[f]}" in blk, blk[:200]); continue
        check(f"{f}: its block is only for the {want} look", blk.count('[data-theme="') == blk.count(f'[data-theme="{want}"]') and blk.count('[data-theme="') > 3, blk.count('[data-theme="'))
    check("every style file in the engine has a look listed (a new Hub's too)", not M.unlisted(), M.unlisted())
    before = {f: open(os.path.join(DH, f), encoding="utf-8").read() for f in M.DARK_NATIVE + M.LIGHT_NATIVE if os.path.exists(os.path.join(DH, f))}
    r = subprocess.run([sys.executable, "-I", "-X", "utf8", os.path.join(DH, "tools", "make_theme_css.py"), "--check"], capture_output=True, text=True, encoding="utf-8")
    check("the color tool runs clean", r.returncode == 0 and "total rules" in r.stdout, r.stderr[-300:])
    check("the check run writes nothing", all(open(os.path.join(DH, f), encoding="utf-8").read() == before[f] for f in before))
    # every Hub's own look is listed the same in the engine and the tool
    fj = open(os.path.join(DH, "features.js"), encoding="utf-8").read()
    i0 = fj.index("THEME_LIGHT_HUBS"); light_hubs = set(re.findall(r'"(\w+hub)"', fj[i0:fj.index("]);", i0)]))
    tool_light = {"seniorhub", "granthub", "legacyhub", "toolhub", "savingshub", "emergencyhub", "repairhub", "familyhub", "pethub", "cookinghub",
                  "carehub", "contractorhub", "faithhub", "insurancehub", "lifeadminhub", "movinghub", "paycheckhub", "realestatehub", "refundhub", "womenshub"}
    check("the engine's light Hubs match the style files", light_hubs == tool_light, light_hubs ^ tool_light)

    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        # ---- Day Hub (dark by design). Scott 12/26 "Yes, both": a new phone follows the phone's light or dark, with a switch
        a = T.App(b, base, at=AT, look=None); T.setup(a)
        t = theme(a)
        check("Day Hub, new phone that is light: Match my phone shows it light", t == ["light", "dark", "light"], t)
        check("... nothing stored: the first-visit default", a.page.evaluate("localStorage.getItem('hub.theme')") is None)
        a.page.emulate_media(color_scheme="dark"); a.page.wait_for_timeout(150)
        t = theme(a)
        check("the phone turns dark: Day Hub's own dark look, without a reload", t == ["dark", "dark", "dark"], t)
        dark_bg = a.page.evaluate(BODY_BG)
        check("Day Hub's own page is dark", dark_bg < 60, dark_bg)
        a.page.emulate_media(color_scheme="light"); a.page.wait_for_timeout(150)
        settings(a)
        btns = a.page.eval_on_selector_all("#themeBox button", "bs => bs.map(b => [b.dataset.themeset, b.innerText.replace(/\\s+/g, ' ').trim(), b.getAttribute('aria-pressed')])")
        check("Settings: Light or dark, four choices", [x[0] for x in btns] == ["auto", "light", "dark", "own"], btns)
        check("the four say Match my phone / Light / Dark / Own look", [re.sub(r"^\W+\s*", "", x[1]) for x in btns] == ["Match my phone", "Light", "Dark", "Own look"], btns)
        check("Match my phone is picked on a new phone", btns[0][2] == "true" and all(x[2] == "false" for x in btns[1:]), btns)
        note = a.page.inner_text("#themeBox .fine")
        check("the note says Day Hub's own look is dark", "Day Hub" in note and "dark" in note and "Match my phone" in note, note)
        check("Light or dark sits right under Text size", a.page.evaluate("document.getElementById('textBox').nextElementSibling.id") == "themeBox")
        a.page.click('#themeBox [data-themeset="light"]'); a.page.wait_for_timeout(150)
        t = theme(a)
        check("Light: Day Hub is light", t == ["light", "dark", "light"], t)
        check("Light: the pick is marked", a.page.get_attribute('#themeBox [data-themeset="light"]', "aria-pressed") == "true")
        check("Light: stored on the phone", a.page.evaluate("localStorage.getItem('hub.theme')") == "light")
        a.page.emulate_media(color_scheme="dark"); a.page.wait_for_timeout(150)
        check("Light stays light on a dark phone", theme(a)[0] == "light", theme(a))
        a.page.emulate_media(color_scheme="light")
        a.page.evaluate("closeSheet && closeSheet()") if a.page.evaluate("typeof closeSheet === 'function'") else a.page.keyboard.press("Escape")
        a.page.wait_for_timeout(200)
        lb = a.page.evaluate("(() => { const v = getComputedStyle(document.documentElement).backgroundColor.match(/[\\d.]+/g).map(Number); return Math.round(0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]); })()")
        check("Light: Day Hub's page really is light (its home photo stays)", lb > 200, lb)
        gc = a.page.evaluate(TEXTLUM, "#hero .greet")
        check("Light: the greeting on the home photo stays white", gc > 230, gc)
        card = a.page.evaluate(LUM, "#cards .card")
        check("Light: Day Hub's cards are light", card > 180, card)
        tl = a.page.evaluate(TEXTLUM, "#cards .card h2, #cards .card h3, #cards .card p")
        check("Light: card words are dark", 0 <= tl < 110, tl)
        a.page.reload(); a.page.wait_for_function("document.querySelector('#hero .greet')")
        check("Light stays after a reload", theme(a)[0] == "light")
        mc = a.page.get_attribute('meta[name="theme-color"]', "content")
        check("Light: the top bar color isn't the dark one", mc and mc.lower() != "#12141c", mc)
        # Own look: Day Hub's own dark, whatever the phone says
        settings(a); a.page.click('#themeBox [data-themeset="own"]'); a.page.wait_for_timeout(100)
        check("Own look: Day Hub's own dark on a light phone", theme(a)[0] == "dark" and a.page.evaluate("localStorage.getItem('hub.theme')") == "own", theme(a))
        mc = a.page.get_attribute('meta[name="theme-color"]', "content")
        own = a.page.evaluate("document.querySelector('meta[name=\"theme-color\"]').dataset.own")
        check("Own look: the top bar color is Day Hub's own again", mc == own, [mc, own])
        tst = a.page.evaluate("[...document.querySelectorAll('.toast, #toast')].map(e => e.innerText).join(' ')")
        check("Own look: says so", "own look" in tst, tst)
        # Match my phone, picked again
        settings(a); a.page.click('#themeBox [data-themeset="auto"]'); a.page.wait_for_timeout(100)
        check("Match my phone picked: light phone -> light", theme(a)[0] == "light", theme(a))
        a.page.emulate_media(color_scheme="dark"); a.page.wait_for_timeout(100)
        check("Match my phone: phone turns dark -> dark, without a reload", theme(a)[0] == "dark", theme(a))
        a.page.emulate_media(color_scheme="light"); a.page.wait_for_timeout(100)
        tst = a.page.evaluate("[...document.querySelectorAll('.toast, #toast')].map(e => e.innerText).join(' ')")
        check("Match my phone: says what it shows now", "Match my phone" in tst, tst)
        # Marvel Bar
        hit = a.page.evaluate("typeof MB_ITEMS !== 'undefined' ? 1 : 0")
        mb = open(os.path.join(DH, "marvelbar.js"), encoding="utf-8").read()
        check("Marvel Bar: 'dark mode' finds Light or dark", '["theme", "🌓", "Light or dark"' in mb and "dark mode" in mb[mb.index('["theme"'):mb.index('["theme"') + 200])
        a.ctx.close()

        # ---- Cooking Hub (light by design)
        ctx = b.new_context(viewport={"width": 390, "height": 844}); T.route(ctx); ctx._at = AT
        pg = ctx.new_page(); pg.on("pageerror", lambda e: T.ERRORS.append(f"pageerror: {e}"))
        pg.goto(base + CKP); pg.wait_for_function("typeof showCk === 'function' || document.querySelector('form[data-cksetup]')")
        t = pg.evaluate("[document.documentElement.dataset.theme, document.documentElement.dataset.native]")
        check("Cooking Hub, new phone that is light: its own light look", t == ["light", "light"], t)
        lb = pg.evaluate(BODY_BG)
        check("Cooking Hub's own page is light", lb > 200, lb)
        pg.emulate_media(color_scheme="dark"); pg.wait_for_timeout(300)
        t = pg.evaluate("[document.documentElement.dataset.theme, document.documentElement.dataset.native]")
        check("the phone turns dark: Cooking Hub turns dark", t == ["dark", "light"], t)
        db = pg.evaluate(BODY_BG)
        check("Dark: Cooking Hub's page really is dark", db < 80, db)
        pg.emulate_media(color_scheme="light"); pg.evaluate("localStorage.setItem('hub.theme', 'dark')"); pg.reload(); pg.wait_for_timeout(600)
        t = pg.evaluate("[document.documentElement.dataset.theme, document.documentElement.dataset.native]")
        check("Dark picked: Cooking Hub dark on a light phone", t == ["dark", "light"], t)
        ctx.close()

        # ---- Cruise Hub (2.40): its Day look IS its light look and its Night look its dark - nothing color-flipped
        ctx = b.new_context(viewport={"width": 390, "height": 844}); T.route(ctx); ctx._at = AT
        pg = ctx.new_page(); pg.on("pageerror", lambda e: T.ERRORS.append(f"pageerror: {e}"))
        pg.add_init_script("try { localStorage.setItem('cruisehub.look', 'tiles'); } catch (e) {}")
        pg.emulate_media(color_scheme="light"); pg.goto(base + T.CRUISE); pg.wait_for_function("typeof render === 'function'"); pg.wait_for_timeout(300)
        pg.evaluate("S.name = 'Sam'; S.city = 'Miami'; saveLocal()"); pg.reload(); pg.wait_for_function("typeof render === 'function'"); pg.wait_for_timeout(400)   # the new look needs a set-up phone (shellOn)
        cl = "[document.body.classList.contains('ctn') ? 'night' : 'day', document.documentElement.dataset.theme, document.documentElement.dataset.native]"
        check("Cruise Hub, new phone that is light: the Day look, html says light and light", pg.evaluate(cl) == ["day", "light", "light"], pg.evaluate(cl))
        pg.emulate_media(color_scheme="dark"); pg.wait_for_timeout(400)
        check("the phone turns dark: Cruise Hub's own Night look, no reload", pg.evaluate(cl) == ["night", "dark", "dark"], pg.evaluate(cl))
        pg.evaluate("localStorage.setItem('hub.theme', 'own'); localStorage.setItem('cruisehub.look', 'night'); themeApply(); render()"); pg.emulate_media(color_scheme="light"); pg.wait_for_timeout(300)
        check("Own look: Cruise Hub's own pick (Night) on a light phone", pg.evaluate(cl) == ["night", "dark", "dark"], pg.evaluate(cl))
        pg.evaluate("localStorage.setItem('cruisehub.look', 'classic'); localStorage.setItem('hub.theme', 'light'); themeApply(); render()"); pg.wait_for_timeout(300)
        check("Cruise Hub's Classic look on Light: the made light look (its own is dark)", pg.evaluate("[document.documentElement.dataset.theme, document.documentElement.dataset.native]") == ["light", "dark"],
              pg.evaluate("[document.documentElement.dataset.theme, document.documentElement.dataset.native]"))
        ctx.close()

        # ---- the pick reaches another Hub (one phone, one storage)
        ctx = b.new_context(viewport={"width": 390, "height": 844}); T.route(ctx); ctx._at = AT
        pg = ctx.new_page(); pg.goto(base + "/"); pg.wait_for_timeout(500)
        pg.evaluate("localStorage.setItem('hub.theme', 'dark')")
        pg.goto(base + SNP); pg.wait_for_timeout(700)
        t = pg.evaluate("[document.documentElement.dataset.theme, document.documentElement.dataset.native]")
        check("Dark picked in Day Hub shows in Senior Hub too", t == ["dark", "light"], t)
        check("Senior Hub shows its own designed dark look", pg.evaluate("document.documentElement.hasAttribute('data-sndark')"))
        pg.evaluate("localStorage.setItem('hub.theme', 'own')"); pg.reload(); pg.wait_for_timeout(700)
        check("Own look: Senior Hub's own light look", not pg.evaluate("document.documentElement.hasAttribute('data-sndark')"))
        # on Own look, Senior Hub's own Dark screen switch still works on its own, and the page says it is dark (so the fix rules reach it)
        pg.evaluate("SN_ACT.dark()"); pg.wait_for_timeout(300)
        check("Own look + Senior Hub's own Dark screen: its dark look, only here", pg.evaluate("document.documentElement.hasAttribute('data-sndark')") and pg.evaluate("localStorage.getItem('hub.theme')") == "own")
        check("... and the page says dark", pg.evaluate("document.documentElement.dataset.theme") == "dark")
        # someone who turned the Dark screen on before 2.39 and never picked: keeps it dark on a light phone
        pg.evaluate("localStorage.removeItem('hub.theme')"); pg.reload(); pg.wait_for_timeout(700)
        check("Dark screen from before, nothing picked: still dark on a light phone", pg.evaluate("document.documentElement.hasAttribute('data-sndark')"))
        pg.evaluate("SN_ACT.dark()"); pg.wait_for_timeout(300)
        check("... its Dark screen switch now sets the shared pick: light", pg.evaluate("localStorage.getItem('hub.theme')") == "light" and not pg.evaluate("document.documentElement.hasAttribute('data-sndark')"))
        # its own Dark screen switch is the same switch
        pg.evaluate("SN_ACT.dark()"); pg.wait_for_timeout(300)
        check("Senior Hub's Dark screen, with Light picked: turns everything dark", pg.evaluate("localStorage.getItem('hub.theme')") == "dark" and pg.evaluate("document.documentElement.hasAttribute('data-sndark')"))
        pg.evaluate("SN_ACT.dark()"); pg.wait_for_timeout(300)
        check("Dark screen again: light", pg.evaluate("localStorage.getItem('hub.theme')") == "light" and not pg.evaluate("document.documentElement.hasAttribute('data-sndark')"))
        pg.emulate_media(color_scheme="dark"); pg.evaluate("localStorage.setItem('hub.theme', 'auto')"); pg.reload(); pg.wait_for_timeout(700)
        check("Match my phone: Senior Hub dark when the phone is", pg.evaluate("document.documentElement.hasAttribute('data-sndark')"))
        pg.emulate_media(color_scheme="light"); pg.wait_for_timeout(300)
        check("... and light when the phone turns light", not pg.evaluate("document.documentElement.hasAttribute('data-sndark')"))
        ctx.close()
        b.close()
    srv.shutdown()
    errs = [e for e in T.ERRORS if "favicon" not in e]
    check("no page errors", not errs, errs[:3])
    print(f"\n{OK} passed, {FAIL} failed")
    return 1 if FAIL else 0

if __name__ == "__main__":
    sys.exit(main())
