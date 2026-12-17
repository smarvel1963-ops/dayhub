"""
SAVE AS: test_downloads.py   LOCATION: C:/MarvelApps/dayhub/tests/test_downloads.py

THE DOWNLOAD COUNT, v2.26 (Scott 11/20: "every app should at very bottom with update vol number say how many downloads", "Play + website").
What it proves, on a frozen clock and a fake relay:
- All 13 Hubs, new look and classic: the last line of Home and the line in Settings say "Version 2.26 · downloads: --" with no number, and the number
  with the day it was counted once there is one. It can be read and tapped past (nothing covers it), and no page goes sideways at 360 px.
- The sum: Play + website, one = "1 download", nothing or junk = "--", the bigger website number, the oldest day.
- The real site: the relay is asked once a day for all the Hubs; an install goes out once, with the app's id and nothing else; never twice (reload,
  Erase, a second "installed", a lost answer); an older relay gets no install; a relay that says no gets it the next day; offline shows the last number.
- A Google Play app and a copy on a computer ask the relay nothing and send nothing. The switch off = the old line.
- downloads.json has the 13 Hubs, and the 13 privacy pages say it.

RUN:   python tests/test_downloads.py            (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
       python tests/test_downloads.py site       only that part (hubs, sums, site, play, pages)
       SHOTS=<folder>                            also keeps pictures there
"""
import json, mimetypes, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T, test_marvelbar as M
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

OK = FAIL = 0; SHOTS = os.environ.get("SHOTS"); ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
VER = json.load(open(os.path.join(ROOT, "dayhub", "version.json"), encoding="utf-8"))["version"]
LIVE = "https://smarvel1963-ops.github.io"
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}", flush=True)
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}", flush=True)
flat = lambda s: re.sub(r"\s+", " ", s or "").strip()
class Plain:
    """The browser without offline workers: a worker's own requests would go past the fake network to the real site."""
    def __init__(s, b): s.b = b; s.browser_type = b.browser_type
    def new_context(s, **k): return s.b.new_context(**{**k, "service_workers": "block"})
def fake(files=None, relay="v35", live=False):
    """files = downloads.json's answer (None = the real file). relay: v35, v34 (doesn't know the count), busy, lost (the answer never comes), down."""
    R = dict(files=files, relay=relay, web={}, gets=0, posts=[], other=[], reads=0); keep = T.route
    def add(ctx):
        keep(ctx)
        def site(r):
            p = urlparse(r.request.url).path; f = os.path.join(ROOT, *p.strip("/").split("/")); f = os.path.join(f, "index.html") if os.path.isdir(f) else f
            if p.endswith("/downloads.json"): return count(r)
            return r.fulfill(path=f, content_type=mimetypes.guess_type(f)[0] or "text/plain") if os.path.isfile(f) else r.fulfill(status=404, body="")
        def count(r):
            R["reads"] += 1
            if R["files"] is None: return r.fulfill(path=os.path.join(ROOT, "dayhub", "downloads.json"), content_type="application/json")
            return r.fulfill(body=R["files"] if isinstance(R["files"], str) else json.dumps(R["files"]), content_type="application/json")
        def script(r):
            H = {"Access-Control-Allow-Origin": "*"}
            if r.request.method == "GET":
                R["gets"] += 1; R["url"] = r.request.url
                return r.abort() if R["relay"] == "down" else r.fulfill(headers=H, json={"ok": True, "app": "dayhub-ai-relay"} if R["relay"] == "v34" else {"ok": True, "web": R["web"]})
            b = json.loads(r.request.post_data or "{}")
            if b.get("task") != "installed": R["other"].append(b); return r.fallback()
            R["posts"].append(b)
            if R["relay"] == "busy": return r.fulfill(headers=H, json={"ok": False, "error": "busy"})
            R["web"][b["app"]] = R["web"].get(b["app"], 0) + 1
            return r.abort() if R["relay"] == "lost" else r.fulfill(headers=H, json={"ok": True})
        if live: ctx.route(LIVE + "/**", site); ctx.route("https://usemart.net/**", lambda r: r.fulfill(status=204, body=""))
        else: ctx.route("**/downloads.json*", count)
        ctx.route("https://script.google.com/**", script)
    R["route"] = add; return R
def phone(b, base, R, path="/", **kw):
    keep = T.route; T.route = R["route"]
    try: a = T.App(b, base, path=path, **kw)
    finally: T.route = keep
    a.page.wait_for_function("window.__downloads === true", timeout=10000); return a
def later(a, t="00:00:06"): a.page.clock.run_for(t); a.page.wait_for_function("!DL_BUSY", timeout=8000); a.page.wait_for_timeout(120)   # the few seconds before it asks
def again(a): a.page.reload(); a.page.wait_for_function("window.__downloads === true && document.querySelector('#hero .greet')", timeout=10000); later(a)
def install(a): a.js("window.dispatchEvent(new Event('appinstalled')); 0"); a.page.wait_for_timeout(250); a.page.wait_for_function("!DL_BUSY", timeout=8000); a.page.wait_for_timeout(80)
foot = lambda a: flat(a.js("(document.getElementById('verFoot') || {}).innerText || ''"))
def line(a): a.js("document.getElementById('sheet').classList.contains('hidden') && openSettings(); 0"); t = flat(a.page.inner_text("#ver")); a.js("document.getElementById('sheet').classList.add('hidden'); 0"); return t
SEEN = """(() => { const c = document.getElementById('cards'), f = document.getElementById('verFoot'); if (!f) return null; window.scrollTo(0, document.documentElement.scrollHeight);
  const r = f.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + 9), low = document.elementFromPoint(r.left + r.width / 2, r.bottom - 5);
  const under = [...c.children].every(x => x === f || !x.getClientRects().length || x.getBoundingClientRect().bottom <= r.top + 1);
  return { last: c.lastElementChild === f && under, seen: !!hit && !!low && f.contains(hit) && f.contains(low), in: r.left >= 0 && r.right <= innerWidth, wide: document.documentElement.scrollWidth <= innerWidth && f.scrollWidth <= f.clientWidth + 1, size: parseFloat(getComputedStyle(f).fontSize) }; })()"""


AWAY = dict(dayhub="DT_SCREEN = 'weather'", moneyhub="MT_TAB = 'more'", healthhub="HW_TAB = 'more'", cruisehub="TAB = 'plan'", triphub="TAB = 'plan'", homehub="HT_SCREEN = 'projects'", autohub="TAB = 'more'", pethub="PT_OPEN = true")
BACK = dict(dayhub="DT_SCREEN = null", moneyhub="MT_TAB = 'home'", healthhub="HW_TAB = 'home'", cruisehub="TAB = 'home'", triphub="TAB = 'home'", homehub="HT_SCREEN = null", autohub="TAB = 'home'", pethub="PT_OPEN = false")


def hubs(b, base):
    for hid, H in M.HUBS.items():
        for look in (None, "classic"):
            R = fake(); tag = f"{hid}{' classic' if look else ''}"
            a = phone(b, base, R, path=H["path"], look=look, width=360); first = a.js("!!document.querySelector(HUB_HELLO)"); early = foot(a)
            a.js(M.BASE_SEED + H["seed"] + "; save(); render(); 0"); later(a)
            if hid == "cruisehub": a.js("shellGo('home'); 0"); a.page.wait_for_timeout(100)   # it opens on My Cruise when there's a cruise
            s = a.js(SEEN); t, l = foot(a), line(a)
            check(f"{tag}: no number yet, so two dashes, on Home's last line and in Settings", t == f"Version {VER} · downloads: --" and l.startswith(f"Version {VER} · downloads: --. ") and "Check for updates" in l, (t, l))
            if first: check(f"{tag}: not on the first-run page", early == "", early)
            check(f"{tag}: under everything on Home, nothing covers it, nothing goes sideways at 360 px", s and s["last"] and s["seen"] and s["in"] and s["wide"] and s["size"] >= 12, s)
            R["files"] = {"asOf": "2026-09-28", "apps": {hid: {"play": 1200, "web": 34}}}; a.js("localStorage.removeItem('hub.downloads'); dlAsk(); 0"); a.page.wait_for_timeout(50); a.page.wait_for_function("!DL_BUSY", timeout=8000); a.page.wait_for_timeout(80); s = a.js(SEEN); t, l = foot(a), line(a)
            check(f"{tag}: the number, with the day it was counted", t == f"Version {VER} · 1,234 downloads counted Sep 28" and l.startswith(f"Version {VER} · 1,234 downloads, counted Sep 28. "), (t, l))
            check(f"{tag}: ...still under everything, still not sideways", s and s["last"] and s["seen"] and s["in"] and s["wide"], s)
            a.js("render(); render(); 0"); check(f"{tag}: one line after it draws again", a.js("document.querySelectorAll('#verFoot').length === 1 && document.getElementById('cards').lastElementChild.id === 'verFoot'"))
            if SHOTS: os.makedirs(SHOTS, exist_ok=True); a.js("window.scrollTo(0, document.documentElement.scrollHeight); 0"); a.page.wait_for_timeout(350); a.page.screenshot(path=os.path.join(SHOTS, f"{hid}_{look or 'new'}.png"))
            if not look and hid in AWAY:
                a.js(AWAY[hid] + "; render(); 0"); gone = a.js("!document.getElementById('verFoot')"); a.js(BACK[hid] + "; render(); 0")
                check(f"{tag}: only on Home, not on another page", gone and a.js("!!document.getElementById('verFoot')"), gone)
            check(f"{tag}: a copy on a computer asks the relay nothing", R["gets"] == 0 and not R["posts"], R); a.ctx.close()


def sums(b, base):
    R = fake(); a = phone(b, base, R); a.js("S.name = 'Sam'; S.city = '83702'; S.seenVersion = VERSION; save(); render(); 0")
    def say(apps, web=None, asOf="2026-09-28", day="2026-10-01"):
        a.js(f"localStorage.setItem('hub.downloads', JSON.stringify({json.dumps(dict(asOf=asOf, apps=dict(dayhub=apps) if apps is not None else {}, web=dict(dayhub=web) if web is not None else {}, webDay=day, day='2026-10-01'))})); dlPaint(); 0"); return foot(a).replace(f"Version {VER} · ", "")
    for what, got, want in (("one", say(dict(play=1, web=None)), "1 download counted Sep 28"), ("Play + website from the relay, the older day", say(dict(play=40, web=None), 2), "42 downloads counted Sep 28"),
                            ("the website alone, its own day", say(dict(play=None, web=None), 7), "7 downloads counted Oct 1"), ("Play alone", say(dict(play=12, web=None)), "12 downloads counted Sep 28"),
                            ("the bigger website number, never both", say(dict(play=10, web=30), 25), "40 downloads counted Sep 28"), ("...the relay's when it's bigger", say(dict(play=10, web=30), 35), "45 downloads counted Sep 28"),
                            ("nothing known", say(None), "downloads: --"), ("zero is nothing yet", say(dict(play=0, web=0), 0), "downloads: --"), ("another year shows it", say(dict(play=3), asOf="2025-12-30"), "3 downloads counted Dec 30, 2025"),
                            ("no day known: just the number", say(dict(play=3), asOf="soon"), "3 downloads"), ("words, half numbers and minus are no number", say(dict(play="1200", web=2.5), -4), "downloads: --")):
        check(f"the sum: {what}", got == want, (got, want))
    for what, body in (("a broken file", "<html>not found</html>"), ("a file that isn't a list", "[1, 2]"), ("an empty file", "{}")):
        R["files"] = body; a.js("localStorage.removeItem('hub.downloads'); dlAsk(); 0"); a.page.wait_for_timeout(250); check(f"{what}: two dashes, nothing breaks", foot(a).endswith("downloads: --"), foot(a))
    a.js("localStorage.setItem('hub.downloads', '[\"x\"]'); dlPaint(); 0"); check("a broken note on the phone: two dashes", foot(a).endswith("downloads: --"), foot(a))
    for hl, name in ((True, "locked page"),): a.js("document.body.classList.add('hub-locked'); verFoot(); 0"); check(f"not on a {name}", foot(a) == ""); a.js("document.body.classList.remove('hub-locked'); verFoot(); 0")
    a.ctx.close()
    for look in (None, "classic"):
        R = fake(); a = phone(b, base, R, look=look, width=1024, height=768); a.js(M.BASE_SEED + M.HUBS["dayhub"]["seed"] + "; save(); render(); 0"); later(a); s = a.js(SEEN); mid = a.js("(r => Math.abs((r.left + r.right) / 2 - document.documentElement.clientWidth / 2))(document.getElementById('verFoot').getBoundingClientRect())")
        check(f"a tablet, {look or 'new look'}: one line across the bottom, in the middle", s and s["last"] and s["seen"] and s["wide"] and mid < 12, (s, mid)); a.ctx.close()
    keep = T.route
    R = fake(); r0 = R["route"]
    def off(ctx):
        r0(ctx); f = open(os.path.join(ROOT, "dayhub", "features.js"), encoding="utf-8").read(); assert f.count("DOWNLOAD_COUNT: true") == 1
        ctx.route("**/features.js*", lambda r: r.fulfill(body=f.replace("DOWNLOAD_COUNT: true", "DOWNLOAD_COUNT: false"), content_type="application/javascript"))
    T.route = off
    try: a = T.App(b, base)
    finally: T.route = keep
    a.js("S.name = 'Sam'; save(); render(); 0"); a.page.clock.run_for("00:00:08"); a.page.wait_for_timeout(200)
    check("switched off: the old line, nothing on Home, nothing asked", line(a).startswith(f"Version {VER}. ") and foot(a) == "" and R["reads"] == 0 and a.js("typeof dlAsk") == "undefined", (line(a), foot(a), R["reads"])); a.ctx.close()


def site(b, base):
    b = Plain(b); L = LIVE + "/dayhub"; go = lambda R, path="/", **k: phone(b, L, R, path=path, **k); mine = lambda a, h="dayhub": a.js(f"localStorage.getItem('{h}.installed')")
    R = fake({"asOf": "2026-09-28", "apps": {"dayhub": {"play": 40, "web": None}}}, live=True); R["web"] = {"dayhub": 4, "pethub": 1}; a = go(R); a.js("S.name = 'Sam'; S.seenVersion = VERSION; save(); render(); 0")
    check("the real site: the relay isn't asked while the app opens", R["gets"] == 0); later(a)
    check("...then once, with nothing about the phone in it", R["gets"] == 1 and R["url"].endswith("/exec?task=downloads") and not R["posts"] and foot(a).endswith("44 downloads counted Sep 28"), (R, foot(a)))
    again(a); a.js("dlAsk(); 0"); a.page.wait_for_timeout(200); a.page.goto(LIVE + "/pethub/"); a.page.wait_for_function("window.__downloads === true", timeout=10000); later(a)
    check("not again the same day, in this Hub or another one", R["gets"] == 1 and a.js("dlWords()") == "1 download", (R["gets"], a.js("dlWords()")))
    a.page.goto(L + "/"); a.page.wait_for_function("window.__downloads === true", timeout=10000); install(a)
    check("installed: one request, the app's id and nothing else", R["posts"] == [{"task": "installed", "app": "dayhub"}], R["posts"])
    check("...and this phone's own count goes up with it", foot(a).endswith("45 downloads counted Sep 28") and mine(a) == "sent", foot(a))
    install(a); again(a); install(a); check("a second \"installed\" or a reload doesn't count again", len(R["posts"]) == 1, R["posts"])
    a.js("eraseAll(); eraseAll(); 0"); a.page.wait_for_timeout(200); install(a); check("nor after Erase everything", len(R["posts"]) == 1 and mine(a) == "sent" and not a.js("S.name"), R["posts"])
    a.page.goto(LIVE + "/pethub/"); a.page.wait_for_function("window.__downloads === true", timeout=10000); install(a); check("another Hub on the same phone is its own install", [x["app"] for x in R["posts"]] == ["dayhub", "pethub"], R["posts"])
    n = R["gets"]; a.page.clock.fast_forward("26:00:00"); again(a); check("the next day: asked again, once, and nothing sent", R["gets"] == n + 1 and len(R["posts"]) == 2, (n, R["gets"], R["posts"]))
    g = R["gets"]; R["relay"] = "down"; a.page.clock.fast_forward("26:00:00"); a.ctx.set_offline(False); a.js("Object.defineProperty(navigator, 'onLine', { value: false, configurable: true }); 0"); w = a.js("dlWords()"); a.js("dlAsk(); 0"); a.page.wait_for_timeout(200)
    check("offline: the last number it had, and it doesn't try", R["gets"] == g and a.js("dlWords()") == w == "2 downloads", (g, R["gets"], w)); a.ctx.close()
    R = fake(relay="v34", live=True); a = go(R); later(a); install(a); again(a); install(a)
    check("an older relay: no install is sent (it would take it for a wrong passphrase), the phone remembers", not R["posts"] and not R["other"] and mine(a) == "wait", (R["posts"], R["other"], mine(a)))
    n = R["gets"]; again(a); check("...and it isn't asked again and again", R["gets"] == n, (n, R["gets"]))
    R["relay"] = "v35"; a.page.clock.fast_forward("26:00:00"); again(a); check("once the new relay is up, that install is counted, once", R["posts"] == [{"task": "installed", "app": "dayhub"}] and mine(a) == "sent" and a.js("dlWords()") == "1 download", (R["posts"], a.js("dlWords()")))
    again(a); check("...and only once", len(R["posts"]) == 1); a.ctx.close()
    R = fake(live=True); a = go(R); a.js("localStorage.setItem('dayhub.installed', 'wait'); 0"); a.page.goto(LIVE + "/pethub/"); a.page.wait_for_function("window.__downloads === true", timeout=10000); later(a); n = len(R["posts"])
    a.page.goto(L + "/"); a.page.wait_for_function("window.__downloads === true", timeout=10000); later(a); check("an install that had to wait goes out even when another Hub was opened first that day", n == 0 and R["posts"] == [{"task": "installed", "app": "dayhub"}] and R["gets"] == 1 and mine(a) == "sent", R); a.ctx.close()
    R = fake(relay="busy", live=True); a = go(R); install(a); check("the relay says not now: this phone keeps it", len(R["posts"]) == 1 and mine(a).startswith("wait:") and a.js("dlWords()") == "downloads: --", R["posts"]); again(a); check("...no second try the same day", len(R["posts"]) == 1)
    R["relay"] = "v35"; a.page.clock.fast_forward("26:00:00"); again(a); check("...and sends it the next day", len(R["posts"]) == 2 and R["web"] == {"dayhub": 1} and mine(a) == "sent", R); a.ctx.close()
    R = fake(relay="lost", live=True); a = go(R); install(a); a.page.clock.fast_forward("26:00:00"); R["relay"] = "v35"; again(a); check("the answer got lost on the way back: never sent twice", len(R["posts"]) == 1 and R["web"] == {"dayhub": 1}, R); a.ctx.close()
    R = fake(relay="down", live=True); a = go(R); later(a); g = R["gets"]; again(a); check("no answer: not again for an hour", g == 1 and R["gets"] == 1, (g, R["gets"])); a.page.clock.fast_forward("01:05:00"); R["relay"] = "v35"; R["web"] = {"dayhub": 3}; again(a)
    check("...then it has the number", R["gets"] == 2 and a.js("dlWords()") == "3 downloads", (R["gets"], a.js("dlWords()"))); a.ctx.close()


def play(b, base):
    P = Plain(b); F = {"asOf": "2026-09-28", "apps": {"pethub": {"play": 52, "web": None}}}
    for hid, H in M.HUBS.items():
        R = fake(F, live=True); a = phone(P, LIVE + "/dayhub", R, path=f"/../{hid}/?src=play"); later(a); install(a); again(a)
        check(f"{hid}, the Google Play app: the relay is asked nothing and told nothing", R["gets"] == 0 and not R["posts"] and a.js(f"localStorage.getItem('{hid}.installed')") is None and R["reads"] >= 1, R)
        if hid == "pethub":
            R["web"] = {"pethub": 4}; a.js("sessionStorage.clear(); 0"); a.page.goto(LIVE + "/pethub/"); a.page.wait_for_function("window.__downloads === true", timeout=10000); later(a)
            check("the website on the same phone, the same day, still asks for itself", R["gets"] == 1 and a.js("dlWords()") == "56 downloads", (R["gets"], a.js("dlWords()"))); R["gets"] = 0; a.js("localStorage.removeItem('hub.downloads'); 0")
            a.page.goto(LIVE + "/pethub/?src=play"); a.page.wait_for_function("window.__downloads === true", timeout=10000); later(a)
            check("...and the Play app still shows Google's number", R["gets"] == 0 and a.js("dlWords() + ', ' + dlWhen()") == "52 downloads, counted Sep 28", a.js("dlWords()"))
        a.ctx.close()
    note = [x for x in json.load(open(os.path.join(ROOT, "dayhub", "version.json"), encoding="utf-8"))["notes"]["2.26"]]
    R = fake(F, live=True); a = phone(P, LIVE + "/dayhub", R, path="/?src=play"); check("What's New shows it there too, with no price or plan in it", a.js("L => L.every(playOk) && L.every(noteForMe)", note) and not M.PRICE.search(" ".join(note)), note); a.ctx.close()


def pages():
    J = json.load(open(os.path.join(ROOT, "dayhub", "downloads.json"), encoding="utf-8")); ok = lambda v: v is None or (isinstance(v, int) and not isinstance(v, bool) and v >= 0)
    check("downloads.json: the 14 Hubs, whole numbers or null, and a real day", sorted(J["apps"]) == sorted([*M.HUBS, "seniorhub"]) and all(ok(x["play"]) and ok(x["web"]) and set(x) == {"play", "web"} for x in J["apps"].values()) and re.match(r"^\d{4}-\d\d-\d\d$", J["asOf"]), J)
    for hid in M.HUBS:
        p = open(os.path.join(ROOT, hid, "privacy.html"), encoding="utf-8").read()
        check(f"{hid}: the privacy page says it", p.count("<td>The download count (website version, from version 2.26)</td>") == 1 and p.count("The app's name is all we get, nothing about you or your phone.") == 1 and "The Google Play app sends nothing for this." in p)


def main():
    pick = sys.argv[1:]; run = lambda n: not pick or n in pick
    if run("pages"): pages()
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for n, f in (("hubs", hubs), ("sums", sums), ("site", site), ("play", play)):
            if run(n): print(f"\n[{n}]"); f(b, base)
        b.close()
    srv.shutdown(); errs = [e for e in T.ERRORS if not re.search(r"status of (404|503)|Failed to (?:fetch|load)|favicon|ERR_FAILED|net::", e)]; check("no page or console errors", not errs, errs[:4])
    print(f"\n{OK} passed, {FAIL} failed"); sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
