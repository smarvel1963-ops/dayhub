"""
SAVE AS: test_hubprice.py   LOCATION: C:/MarvelApps/dayhub/tests/test_hubprice.py

THE NEW HUBS' PRICES (v2.33, Scott 12/22 "Go in order" on the suggested prices): 30 days free on this phone, then each Hub's own plan on Whop,
with the same lock as every paid Hub (v1.65): only the price, the buy link, "I already bought it" and "Save a copy". Driven in Grant Hub and
Senior Hub (the two that draw their own pages) on a phone, against a made-up relay - nothing is bought and no Whop page is opened (12/22: the ten real links are in; the test checks them):
  a Hub with no Whop link yet sells nothing, locks nothing and doesn't start its free month; with its link, the free-month line on the Hub's
  home and the right price on the unlock page; after 30 days the lock in place of the Hub's own pages; unlocking with an email opens it again;
  the Google Play app never shows a price or locks; Day Hub itself is untouched; the lock fits a small phone.

RUN:   python tests/test_hubprice.py      (from the dayhub folder or a worktree of it)   Exit 0 = all passed.
"""
import http.server, json, os, re, sys, threading, urllib.parse
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace("\\", "/")      # this dayhub folder (or a worktree of it)
APPS = "C:/MarvelApps"
OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}", flush=True)
    else: FAIL += 1; print(f"  FAIL  {name}  {str(extra)[:600]}", flush=True)

class Site(http.server.SimpleHTTPRequestHandler):                  # /dayhub/ is this folder; every other app sits beside it, as on the web
    def log_message(self, *a): pass
    def translate_path(self, path):
        p = urllib.parse.unquote(urllib.parse.urlsplit(path).path); top = p.strip("/").split("/")[0]
        return ROOT + p[len("/dayhub"):] if top == "dayhub" else APPS + p
Site.extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".svg": "image/svg+xml"}
def serve():
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Site); threading.Thread(target=s.serve_forever, daemon=True).start(); return s, f"http://127.0.0.1:{s.server_address[1]}"

FEATURES = open(ROOT + "/features.js", encoding="utf-8").read()
NEW = ["grant", "senior", "knowledge", "repair", "legacy", "emergency", "faith", "savings", "insurance", "tool"]
LINK = {m: (re.search(r'\n    %s:\s+\{[^\n]*?url: "([^"]*)"' % m, FEATURES) or [None, None])[1] for m in NEW}   # the real Whop links (12/22); never opened here
def features_no_link(mode):
    """features.js as it was before Scott created the Hub's Whop product: that Hub's row has no link."""
    out, n = re.subn(r'(\n    %s:\s+\{[^\n]*?url: )"[^"]*"' % mode, r'\1""', FEATURES)
    assert n == 1, mode
    return out
AGO = """(() => { const d = new Date(Date.now() - %d * 86400000); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })()"""

class Hub:
    def __init__(self, b, base, app, mode, sells=True, ago=None, play=False, relay_ok=False, width=390, height=844):
        self.ctx = b.new_context(viewport={"width": width, "height": height}, timezone_id="America/Chicago", is_mobile=True, has_touch=True, device_scale_factor=2)
        self.base, self.app, self.mode, self.sells, self.relay_ok, self.asked, self.errors = base, app, mode, sells, relay_ok, [], []
        init = f"try {{ localStorage.setItem('{app}.tour', 'x');"
        if ago is not None: init += f" localStorage.setItem('{app}.trial1', {AGO % ago});"
        self.ctx.add_init_script(init + " } catch (e) {}")
        self.ctx.route("**/*", self.net); self.page = self.ctx.new_page()
        self.page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.page.goto(f"{base}/{app}/" + ("?src=play" if play else "")); self.up()
    def net(self, r):
        url = r.request.url
        if url.startswith(self.base):
            if not self.sells and self.mode in LINK and urllib.parse.urlsplit(url).path == "/dayhub/features.js":
                return r.fulfill(status=200, body=features_no_link(self.mode), headers={"Content-Type": "text/javascript"})
            return r.continue_()
        if "script.google.com" in url and r.request.method == "POST":
            try: q = json.loads(r.request.post_data or "{}")
            except Exception: q = {}
            self.asked.append(q.get("task"))
            if q.get("task") == "verify":
                a = {"valid": True, "status": "active", "until": None, "who": "w1", "product": self.app} if self.relay_ok else {"valid": False, "status": "not found"}
                return r.fulfill(json=a, headers={"Access-Control-Allow-Origin": "*"})
            return r.fulfill(json={"error": "unknown task"}, headers={"Access-Control-Allow-Origin": "*"})
        return r.fulfill(status=200, body="{}", headers={"Content-Type": "application/json", "Access-Control-Allow-Origin": "*"})   # no internet in this test
    def up(self): self.page.wait_for_function("typeof render === 'function' && typeof npPaused === 'function'"); self.page.wait_for_timeout(300)
    def js(self, e): return self.page.evaluate(e)
    def wait(self, ms=150): self.page.wait_for_timeout(ms)
    def seed(self):                                     # set up, on its home page
        if self.mode == "grant":
            self.js("""(() => { S.name = 'Pat'; const D = gh(); D.set.hi = true; D.prof.push({ id: 'p1', type: 'biz', n: 'Riverbend Woodworks (TEST)', where: 'Conway, AR', kind: 'A woodworking shop', start: 'March 2019', people: '6', for: 'New equipment' }); D.cur = 'p1'; save(); render(); ghGo('home'); })()""")
        else:
            self.js("(() => { S.name = 'Ruth'; sn().set.hi = true; SN.page = 'today'; SN.back = []; save(); render(); })()")
        self.wait(250)
    def shown(self, sel): return self.page.locator(sel).first.is_visible() if self.page.locator(sel).count() else False
    def lock_text(self): return self.js("(document.querySelector('#cards .np-lock') || {}).innerText || ''").replace("\n", " ")
    def close(self): self.ctx.close()

def run():
    srv, base = serve()
    with sync_playwright() as p:
        b = p.chromium.launch()

        print("\n[the ten Whop links (created 12/22)]")
        check("every new Hub has its own Whop link on Marvel Corp's store", all((LINK[m] or "").startswith("https://whop.com/commander-marvel-por-picks/") for m in NEW) and len(set(LINK.values())) == 10, LINK)
        check("Tool Hub is the one paid once", re.search(r'\n    tool:\s+\{[^\n]*once: true', FEATURES) is not None)

        print("\n[a Hub with no Whop link yet (Grant before 12/22)]")
        a = Hub(b, base, "granthub", "grant", sells=False); a.seed()
        check("nothing sells yet", a.js("npSells()") is False and a.js("newHubPass()") is True, a.js("[npSells(), newHubPass()]"))
        check("no free-month line and no lock", a.page.locator(".np-trialbar").count() == 0 and not a.js("document.body.classList.contains('np-locked')"))
        check("the free month doesn't start before the price exists", a.js("localStorage.getItem('granthub.trial1')") is None)
        check("Grant Hub's own home shows", a.shown("#ghApp h1"))
        pro = a.js("openSettings(), document.getElementById('proBox').innerText").replace("\n", " ")
        check("the unlock page says its plan opens soon (no price, no buy link)", "own plan opens soon" in pro and "$4.99" not in pro, pro)
        check("no page errors", not a.errors, a.errors); a.close()

        print("\n[Grant Hub selling, first day]")
        a = Hub(b, base, "granthub", "grant"); a.seed()
        bar = a.js("(document.querySelector('#ghApp .np-trialbar') || {}).innerText || ''").replace("\n", " ")
        check("the free-month line is on Grant Hub's home", "Free for 30 more days" in bar and "Then $4.99/month, cancel any time." in bar, bar)
        check("its free month started today on this phone", a.js("localStorage.getItem('granthub.trial1') === today()"))
        check("not locked during the free month", not a.js("document.body.classList.contains('np-locked')") and a.shown("#ghApp h1"))
        a.page.locator("#ghApp .np-have").first.click(); a.wait(300)
        pro = a.js("document.getElementById('proBox').innerText").replace("\n", " ")
        check("'Already bought it?' opens the unlock page", a.js("!document.getElementById('sheet').classList.contains('hidden')"))
        check("...named Grant Hub, with its price after the free month", "Grant Hub" in pro and "$4.99/month after your free month" in pro, pro)
        check("...and its own buy link", a.js(f"!![...document.querySelectorAll('#proBox a')].find(x => x.href === '{LINK['grant']}')"))
        check("no page errors", not a.errors, a.errors); a.close()

        print("\n[Grant Hub selling, day 31]")
        a = Hub(b, base, "granthub", "grant", ago=31, relay_ok=True); a.seed()
        t = a.lock_text()
        check("the lock shows in place of Grant Hub's pages", a.js("document.body.classList.contains('np-locked')") and a.shown("#cards .np-lock") and not a.shown("#ghApp"), t)
        check("...with its price and nothing else of the Hub", "Your free month has ended" in t and "$4.99 a month" in t and "Riverbend" not in t, t)
        check("...the buy button goes to Grant Hub's own Whop link", a.js(f"document.querySelector('#cards .np-lock .hl-buy').href === '{LINK['grant']}'"))
        check("...'Save a copy of my info' is there (nothing is deleted)", a.page.locator("#cards .np-lock [data-data='export']").count() == 1 and a.js("gh().prof.length") == 1)
        a.page.locator("#cards .np-lock .hl-link[data-open='sheet']").first.click(); a.wait(300)
        a.page.fill("#proBox form[data-proform] input[name=key]", "buyer@example.com"); a.page.locator("#proBox form[data-proform] button").first.click(); a.wait(900)
        a.js("render()"); a.wait(250)
        check("unlocking with the email bought with asks the relay", "verify" in a.asked, a.asked)
        check("...and opens Grant Hub again", not a.js("document.body.classList.contains('np-locked')") and a.shown("#ghApp h1") and a.page.locator("#cards .np-lock").count() == 0)
        check("...with no free-month line once paid", a.page.locator("#ghApp .np-trialbar").count() == 0)
        check("no page errors", not a.errors, a.errors); a.close()

        print("\n[the Google Play app: never a price, never a lock]")
        a = Hub(b, base, "granthub", "grant", ago=60, play=True); a.seed()
        check("STORE_MODE is on", a.js("STORE_MODE") is True)
        check("no lock and no free-month line", not a.js("document.body.classList.contains('np-locked')") and a.page.locator(".np-trialbar").count() == 0 and a.shown("#ghApp h1"))
        check("no price words on the page", not re.search(r"\$\d|Whop|free month", a.js("document.body.innerText")))
        check("no page errors", not a.errors, a.errors); a.close()

        print("\n[Senior Hub selling]")
        a = Hub(b, base, "seniorhub", "senior"); a.seed()
        bar = a.js("(document.querySelector('#snApp .np-trialbar') || {}).innerText || ''").replace("\n", " ")
        check("the free-month line is on Senior Hub's today page", "Free for 30 more days" in bar and "$2.99/month or $19.99/year" in bar, bar)
        check("no page errors", not a.errors, a.errors); a.close()
        a = Hub(b, base, "seniorhub", "senior", ago=45, width=360, height=740); a.seed()
        t = a.lock_text()
        check("day 45: the lock shows in place of Senior Hub's pages", a.shown("#cards .np-lock") and not a.shown("#snApp"), t)
        check("...with both of its plans", "$2.99 a month or $19.99 a year" in t, t)
        check("...it fits a small phone (nothing off the side)", a.js("document.documentElement.scrollWidth <= innerWidth + 1"))
        check("...in Senior Hub's own sizes: every button 56 high", a.js("[...document.querySelectorAll('#cards .np-lock .hl-buy, #cards .np-lock .hl-link')].every(x => x.getBoundingClientRect().height >= 55.4)"),
              a.js("[...document.querySelectorAll('#cards .np-lock .hl-buy, #cards .np-lock .hl-link')].map(x => Math.round(x.getBoundingClientRect().height))"))
        small = a.js("[...document.querySelectorAll('#cards .np-lock *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 18 && !e.matches('.hl-art')).map(e => e.textContent.trim().slice(0, 30))")
        check("...every word 18 or bigger, dark words on the light card", not small and a.js("getComputedStyle(document.querySelector('#cards .np-lock')).color") == "rgb(11, 31, 77)", small)
        check("no page errors", not a.errors, a.errors); a.close()

        print("\n[Day Hub itself]")
        a = Hub(b, base, "dayhub", "day", sells=False, ago=90)
        check("Day Hub has no new-Hub plan and never this lock", a.js("npHub()") is None and not a.js("npPaused()") and not a.js("document.body.classList.contains('np-locked')"))
        check("no page errors", not a.errors, a.errors); a.close()
        b.close()
    srv.shutdown()
    print(f"\n{OK} passed, {FAIL} failed"); sys.exit(1 if FAIL else 0)

if __name__ == "__main__":
    run()
