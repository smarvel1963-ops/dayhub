"""
SAVE AS: test_newhubs_price.py   LOCATION: C:/MarvelApps/dayhub/tests/test_newhubs_price.py

THE FIVE HUBS THAT GO ONLINE IN 2.35 (Scott 12/22 "Yes, all five"): Legacy, Tool, Savings, Emergency and Repair Hub. Each has its own plan
(PLAN.NEW_HUBS, Scott 12/22 "Go in order"): 30 days free on this phone, then its own Whop link. The same checks test_hubprice.py runs for
Grant and Senior Hub, driven in each of the five on a phone against a made-up relay (nothing is bought, no Whop page is opened):
  day 1: the free-month line at the top of the Hub's own home, its price after the free month, "Already bought it?" opens the unlock page
  with the Hub's own buy link; day 31: the lock in place of the Hub's own pages (its price, its buy link, "Save a copy"), fitting a small
  phone; the Google Play app (?src=play): never a price, never a lock.

RUN:   python tests/test_newhubs_price.py      (from the dayhub folder or a worktree of it; the Hubs' own folders sit beside it)   Exit 0 = all passed.
"""
import http.server, json, os, re, sys, threading, urllib.parse
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace("\\", "/")      # this dayhub folder (or a worktree of it)
APPS = os.path.dirname(ROOT).replace("\\", "/") if os.path.isdir(os.path.join(os.path.dirname(ROOT), "legacyhub")) else "C:/MarvelApps"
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
def row(m, k):
    x = re.search(r'\n    %s:\s+\{[^\n]*?%s: "([^"]*)"' % (m, k), FEATURES); return x[1] if x else None
# mode, folder, its box, what puts it on its home page past the welcome
HUBS = [("legacy", "legacyhub", "#lgApp", "(() => { lgD().set.hi = true; lgGo('home'); })()"),
        ("tool", "toolhub", "#tkApp", "(() => { if (typeof tkD === 'function' && tkD().set) tkD().set.hi = true; tkGo('home'); })()"),
        ("savings", "savingshub", "#svApp", "(() => { sv().set.hi = true; save(); svGo('home'); })()"),
        ("emergency", "emergencyhub", "#emApp", "(() => { em().set.hi = true; save(); emGo('home'); })()"),
        ("repair", "repairhub", "#rpApp", "(() => { rpD().set.hi = true; rpGo('home'); })()")]
AGO = """(() => { const d = new Date(Date.now() - %d * 86400000); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })()"""

class Hub:
    def __init__(self, b, base, app, seed, ago=None, play=False, relay_ok=False, width=390, height=844):
        self.ctx = b.new_context(viewport={"width": width, "height": height}, timezone_id="America/Chicago", is_mobile=True, has_touch=True, device_scale_factor=2)
        self.base, self.app, self.relay_ok, self.asked, self.errors = base, app, relay_ok, [], []
        init = f"try {{ localStorage.setItem('{app}.tour', 'x');"
        if ago is not None: init += f" localStorage.setItem('{app}.trial1', {AGO % ago});"
        self.ctx.add_init_script(init + " } catch (e) {}")
        self.ctx.route("**/*", self.net); self.page = self.ctx.new_page()
        self.page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.page.goto(f"{base}/{app}/" + ("?src=play" if play else ""))
        self.page.wait_for_function("typeof render === 'function' && typeof npPaused === 'function'"); self.wait(400)
        self.js(seed); self.wait(300)
    def net(self, r):
        url = r.request.url
        if url.startswith(self.base): return r.continue_()
        if "script.google.com" in url and r.request.method == "POST":
            try: q = json.loads(r.request.post_data or "{}")
            except Exception: q = {}
            self.asked.append(q.get("task"))
            if q.get("task") == "verify":
                a = {"valid": True, "status": "active", "until": None, "who": "w1", "product": self.app} if self.relay_ok else {"valid": False, "status": "not found"}
                return r.fulfill(json=a, headers={"Access-Control-Allow-Origin": "*"})
            return r.fulfill(json={"error": "unknown task"}, headers={"Access-Control-Allow-Origin": "*"})
        return r.fulfill(status=200, body="{}", headers={"Content-Type": "application/json", "Access-Control-Allow-Origin": "*"})   # no internet in this test
    def js(self, e): return self.page.evaluate(e)
    def wait(self, ms=150): self.page.wait_for_timeout(ms)
    def shown(self, sel): return self.page.locator(sel).first.is_visible() if self.page.locator(sel).count() else False
    def locked(self): return self.js("document.body.classList.contains('np-locked')")
    def close(self): self.ctx.close()

def run():
    srv, base = serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for mode, app, box, seed in HUBS:
            name, price, say, link, once = row(mode, "name"), row(mode, "price"), row(mode, "say"), row(mode, "url"), bool(re.search(r'\n    %s:\s+\{[^\n]*once: true' % mode, FEATURES))
            print(f"\n[{name}: its plan]")
            check(f"{name} has its own Whop link and price", (link or "").startswith("https://whop.com/commander-marvel-por-picks/") and price, [link, price])

            print(f"[{name}: day 1]")
            a = Hub(b, base, app, seed)
            check("its own home is showing", a.js(f"!!document.querySelector('{box}')") and a.shown(box) and not a.locked())
            bar = a.js(f"(document.querySelector('{box} .np-trialbar') || {{}}).innerText || ''").replace("\n", " ")
            want = f"Then {price}, " + ("paid once." if once else "cancel any time.")
            check("the free-month line is at the top of its home, with its price", "Free for 30 more days" in bar and want in bar, bar)
            top = a.js(f"(() => {{ const t = document.querySelector('{box} .np-trialbar'); return t ? Math.round(t.getBoundingClientRect().top) : -1; }})()")
            check("...where it can be seen without scrolling", 0 <= top < 600, top)
            check("its free month started today on this phone", a.js(f"localStorage.getItem('{app}.trial1') === today()"))
            a.page.locator(f"{box} .np-have").first.click(); a.wait(350)
            pro = a.js("(document.getElementById('proBox') || {}).innerText || ''").replace("\n", " ")
            check("'Already bought it?' opens the unlock page, named for this Hub with its price", a.js("!document.getElementById('sheet').classList.contains('hidden')") and name in pro and price in pro, pro[:300])
            check("...and its own buy link", a.js(f"!![...document.querySelectorAll('#proBox a')].find(x => x.href === '{link}')"))
            check("no page errors", not a.errors, a.errors); a.close()

            print(f"[{name}: day 31, a small phone]")
            a = Hub(b, base, app, seed, ago=31, relay_ok=True, width=360, height=740)
            t = a.js("(document.querySelector('#cards .np-lock') || {}).innerText || ''").replace("\n", " ")
            check("the lock shows in place of its own pages", a.locked() and a.shown("#cards .np-lock") and not a.shown(box), t)
            check("...with its price", "Your free month has ended" in t and say in t and (("cancel any time" not in t) if once else ("cancel any time" in t)), t)
            check("...the buy button goes to its own Whop link", a.js(f"(document.querySelector('#cards .np-lock .hl-buy') || {{}}).href === '{link}'"))
            check("...'Save a copy of my info' is there (nothing is deleted)", a.page.locator("#cards .np-lock [data-data='export']").count() == 1)
            check("...nothing of the Hub shows around it (no + button, no menus)", not a.shown("#fab") and not a.js(f"[...document.querySelectorAll('{box} nav, {box} [role=tablist]')].some(x => x.getBoundingClientRect().height > 0)"))
            check("...it fits a small phone (nothing off the side)", a.js("document.documentElement.scrollWidth <= innerWidth + 1"))
            a.page.locator("#cards .np-lock .hl-link[data-open='sheet']").first.click(); a.wait(300)
            a.page.fill("#proBox form[data-proform] input[name=key]", "buyer@example.com"); a.page.locator("#proBox form[data-proform] button").first.click(); a.wait(900)
            a.js("render()"); a.wait(300)
            check("unlocking with the email bought with opens it again", "verify" in a.asked and not a.locked() and a.page.locator("#cards .np-lock").count() == 0, a.asked)
            check("...with no free-month line once paid", a.page.locator(f"{box} .np-trialbar").count() == 0)
            check("no page errors", not a.errors, a.errors); a.close()

            print(f"[{name}: the Google Play app]")
            a = Hub(b, base, app, seed, ago=60, play=True)
            check("no lock and no free-month line", a.js("STORE_MODE") is True and not a.locked() and a.page.locator(".np-trialbar").count() == 0 and a.shown(box))
            body = a.js("document.body.innerText")
            PRICE_WORDS = re.compile(r"Whop|free month|Free for \d|/month|/year|a month|a year|paid once|cancel any time|\$\d+\.99")   # the app's own price; a Hub's own money ($0 of tools, $0.00 saved) is the person's, not a price
            check("no price words on the page", not PRICE_WORDS.search(body), (re.search(r".{0,40}(" + PRICE_WORDS.pattern + r").{0,40}", body) or [""])[0])
            check("no page errors", not a.errors, a.errors); a.close()
        b.close()
    srv.shutdown()
    print(f"\n{OK} passed, {FAIL} failed"); sys.exit(1 if FAIL else 0)

if __name__ == "__main__":
    run()
