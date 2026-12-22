"""
SAVE AS: test_repair.py   LOCATION: C:/MarvelApps/dayhub/tests/test_repair.py

REPAIR HUB (built 12/21/2026 from Scott's design package "Design 1"). The real app, driven like a person would:
  the first open (empty, friendly, none of the design's sample jobs or money, no "Workshop" and no "Pro" plan words), Diagnose (the safety stop for
  gas, wiring, water heaters, garage-door springs, brakes and airbags, refrigerant; "unplug it first"; the maker's own manual; cars point to Auto Hub;
  nothing is sent anywhere), adding, changing and deleting every kind of record, progress and the timeline, photos kept on the phone, parts, expenses,
  the savings rule (only the person's own replace price against their own recorded costs, always "your estimate"), maintenance and its reminders,
  manuals (links to the maker's own pages, or the person's own file), repair or replace, service pros (their own list, no ratings), the AI assistant
  (only the one item the person picks), Save a copy, Load a copy, Erase (everything gone), the phone's Back, the update button - then every page and
  popup on two phones, at the biggest words and on a computer (nothing off the side, buttons 44 px or more, words 13 px or more, contrast 4.5 to 1,
  one title, a Back on every page but Home).

RUN:   python tests/test_repair.py [look]     (from the dayhub folder or a worktree of it; "look" = only the pages)   Exit 0 = all passed.
       SHOTS=<folder> keeps one picture of every page and popup on a phone (made-up test entries), and the empty first Home.
"""
import functools, http.server, io, json, os, re, sys, threading, urllib.parse
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace("\\", "/")      # this dayhub folder (or a worktree of it)
APPS = "C:/MarvelApps"; REPAIRHUB = APPS + "/repairhub"
OK = FAIL = 0; ERRORS = []; SHOTS = os.environ.get("SHOTS")
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}", flush=True)
    else: FAIL += 1; print(f"  FAIL  {name}  {str(extra)[:700]}", flush=True)

class Site(http.server.SimpleHTTPRequestHandler):                  # /dayhub/ is this folder; every other app sits beside it, as on the web
    def log_message(self, *a): pass
    def translate_path(self, path):
        p = urllib.parse.unquote(urllib.parse.urlsplit(path).path); top = p.strip("/").split("/")[0]
        return ROOT + p[len("/dayhub"):] if top == "dayhub" else APPS + p
Site.extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".svg": "image/svg+xml"}
def serve():
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Site); threading.Thread(target=s.serve_forever, daemon=True).start(); return s, f"http://127.0.0.1:{s.server_address[1]}"

def picture(kind=0, w=480, h=320):                                   # a simple drawn picture of a machine (never a photo of a person)
    from PIL import Image, ImageDraw
    bg = [(236, 236, 238), (244, 232, 220), (226, 234, 240)][kind % 3]; im = Image.new("RGB", (w, h), bg); d = ImageDraw.Draw(im)
    d.rounded_rectangle([w * .25, h * .12, w * .75, h * .9], 18, fill=(250, 250, 250), outline=(90, 94, 102), width=5)
    d.ellipse([w * .36, h * .36, w * .64, h * .78], outline=(90, 94, 102), width=8); d.rectangle([w * .3, h * .18, w * .7, h * .27], fill=(201, 80, 8))
    b = io.BytesIO(); im.save(b, "PNG"); return b.getvalue()
PDF = b"%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF"
DAY = lambda n: (__import__("datetime").date(2026, 12, 21) + __import__("datetime").timedelta(days=n)).isoformat()

class Repair:
    """Repair Hub on a phone (touch) or a computer."""
    def __init__(self, b, base, width=390, height=844, at="2026-12-21T09:00:00", phone=True, start=True):
        self.ctx = b.new_context(viewport={"width": width, "height": height}, timezone_id="America/Chicago", permissions=["notifications", "clipboard-read", "clipboard-write"], accept_downloads=True,
                                 **(dict(is_mobile=True, has_touch=True, device_scale_factor=2) if phone else {}))
        self.relay = []; self.hosts = set(); self.version = {"version": "0"}; self.base = base
        self.ctx.add_init_script("try { localStorage.setItem('repairhub.tour', 'x'); } catch (e) {} navigator.share = undefined;")
        self.ctx.route("**/*", self.net); self.page = self.ctx.new_page()
        self.page.on("pageerror", lambda e: ERRORS.append(f"pageerror: {e}"))
        self.page.on("console", lambda m: ERRORS.append(f"console: {m.text}") if m.type == "error" and "favicon" not in m.text and "ERR_" not in m.text and "net::" not in m.text else None)
        self.page.clock.install(time=at + "-06:00"); self.page.goto(base + "/repairhub/"); self.up()
        if start: self.js("RP.f.myname = 'Pat Rivers'; RP_ACT.start()"); self.wait(150)
    def net(self, r):
        u = urllib.parse.urlsplit(r.request.url); self.hosts.add(u.netloc)
        if r.request.url.startswith(self.base) or u.scheme in ("data", "blob"):
            return r.fulfill(json=self.version) if u.path.endswith("/version.json") else r.continue_()
        if u.netloc == "script.google.com" or u.netloc.endswith("googleusercontent.com"):
            q = json.loads(r.request.post_data or "{}"); self.relay.append(q)
            return r.fulfill(json={"text": "Check the drain filter first. Unplug it before you look. General help, not a guarantee."} if q.get("task") == "ask" else {"ok": True}, headers={"Access-Control-Allow-Origin": "*"})
        return r.abort()
    def up(self): self.page.wait_for_function("typeof rpRender === 'function' && RP.ok && document.querySelector('#rpApp h1')")
    def js(self, e, arg=None): return self.page.evaluate(e, arg) if arg is not None else self.page.evaluate(e)
    def wait(self, ms=60): self.page.wait_for_timeout(ms)
    def go(self, page, arg=""): self.js(f"rpGo({json.dumps(page)}, {json.dumps(arg)})"); self.wait(50)
    def text(self): return self.js("[...document.querySelectorAll('#rpApp main, #rpApp .rp-pop')].map(x => x.innerText).join(' ')").replace("\n", " ")
    def at(self): return self.js("RP.page + (RP.arg ? ':' + RP.arg : '')")
    def toast(self): return self.js("document.getElementById('toast').innerText")
    def tap(self, words, pop=False, exact=False):
        loc = self.page.locator("#rpApp " + (".rp-pop " if pop else "main ") + ":is(button, a, label.rp-btn)", has_text=re.compile("^\\s*" + re.escape(words) + "\\s*$") if exact else words).first
        loc.click(); self.wait(80)
    def act(self, v): self.page.locator(f"#rpApp [data-rpact={json.dumps(v)}]").first.click(); self.wait(100)
    def fill(self, k, v):
        sel = f"#rpApp [data-rpf='{k}']"; tag = self.js(f"(document.querySelector({json.dumps(sel)}) || {{}}).tagName || ''")
        if tag == "SELECT": self.page.select_option(sel, v)
        elif self.js(f"(document.querySelector({json.dumps(sel)}) || {{}}).type") == "checkbox": self.page.set_checked(sel, bool(v))
        else: self.page.fill(sel, v)
        self.wait(25)
    def attach(self, k, name, mime, data): self.page.set_input_files(f"#rpApp input[type=file][data-rpf='{k}']", files=[{"name": name, "mimeType": mime, "buffer": data}]); self.wait(200)
    def add(self, type, fields, files=None, rid="new", save=True, pre=""):
        """Open the one form for this kind of record, fill it like a person would, and Save. Returns what went wrong, or ""."""
        self.js(f"rpEdit({json.dumps(type)}, {json.dumps(rid)}, {json.dumps(pre)})"); self.wait(60)
        for k, v in fields.items(): self.fill(k, v)
        for k, (name, mime, data) in (files or {}).items(): self.attach(k, name, mime, data)
        if not save: return ""
        self.page.locator("#rpApp [data-rpact^='save:']").first.click()
        self.page.wait_for_function("RP.page !== 'edit' || !!document.querySelector('#rpApp .rp-err[role=alert]')"); self.wait(150)
        return self.js("(document.querySelector('#rpApp .rp-err[role=alert]') || {}).innerText || ''")
    def rec(self, list_, i=-1): return self.js(f"rpD().{list_}.slice({i})[0] || null")
    def idb(self): return self.js("""indexedDB.databases().then(L => !L.some(d => d.name === 'repairhub.vault') ? { rec: 0, files: 0 } : new Promise(ok => { const r = indexedDB.open('repairhub.vault'); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('rec')) { db.close(); return ok({ rec: 0, files: 0 }); }
        const t = db.transaction(['rec', 'files']), out = {}; t.objectStore('rec').count().onsuccess = e => out.rec = e.target.result; t.objectStore('files').count().onsuccess = e => out.files = e.target.result; t.oncomplete = () => { db.close(); ok(out); }; }; r.onerror = () => ok(null); }))""")
    def reopen(self): self.page.reload(); self.up()
    def close(self): self.ctx.close()

LIST_PAGES = ["repairs", "items", "parts", "docs", "maint", "pros", "history", "costs"]
ALL_PAGES = ["home", "diagnose", "repairs", "items", "parts", "docs", "maint", "compare", "pros", "history", "costs", "alerts", "search", "assistant", "settings", "more", "help"]
SAMPLE = ["Washer not draining", "Lawn mower will not start", "Leaky kitchen faucet", "$340", "$190", "R01", "Front-load washer", "DEMO", "Sample"]

# ------------------------------------------------------------ the tests
def first_open(b, base):
    print("\n[the first open]"); a = Repair(b, base, start=False)
    check("a new phone starts with the welcome, and no tour or other popup", a.at() == "welcome" and not a.js("!!document.querySelector('.sheet:not(.hidden), dialog[open], #tourSheet:not(.hidden), .rp-pop')"), a.at())
    t = a.text(); check("it says it stays on the phone, safety first, and your own numbers", all(x in t for x in ["It stays on this phone", "Safety first", "Your own numbers", "licensed pro"]), t[:400])
    check("the engine's own home screen is hidden", a.js("getComputedStyle(document.getElementById('cards')).display === 'none' && getComputedStyle(document.getElementById('hero')).display === 'none'"))
    if SHOTS: os.makedirs(SHOTS, exist_ok=True); shot(a, f"{SHOTS}/01_welcome.png")
    a.fill("myname", "Pat Rivers"); a.tap("Get started"); a.wait(150)
    check("Get started: Home, with the design's words", a.at() == "home" and "Fix it. Track it. Own it." in a.text(), [a.at(), a.text()[:200]])
    t = a.text(); bad = [x for x in SAMPLE if x in t]
    check("Home shows none of the design's sample jobs or money", not bad, bad)
    check("...friendly “add your first” boxes instead", "No repairs yet" in t and "Start your first repair" in t and "No maintenance reminders yet" in t, t[:600])
    check("...and the savings tile waits for the person's own numbers", "Savings: add a replace price and your costs" in t and a.js("rpStats().save.n") == 0, t[:600])
    check("...the bottom bar: Home, Diagnose, Repairs, Equipment, More", a.js("[...document.querySelectorAll('#rpApp .rp-tabs button')].map(b => b.innerText.trim())") == ["Home", "Diagnose", "Repairs", "Equipment", "More"])
    shot(a, f"{SHOTS}/02_overview_new_phone.png")
    empty = [p for p in LIST_PAGES if (a.go(p) or True) and not a.js("!!document.querySelector('#rpApp main .rp-empty')")]
    check("every list page starts with a friendly empty box", not empty, empty)
    plan_words = []
    for p in ALL_PAGES + ["welcome"]:
        if p == "welcome": a.js("rpD().set.hi = false")
        a.go(p); t = a.js("document.getElementById('rpApp').innerText")
        if re.search(r"Workshop|\bPro\b|\bDEMO\b|demo workspace|trial|upgrade|per month|\$\d+\s*/\s*mo", t): plan_words.append(p + ": " + re.search(r".{0,20}(Workshop|\bPro\b|\bDEMO\b|demo workspace|trial|upgrade|per month|\$\d+\s*/\s*mo).{0,20}", t, re.I).group(0))
        if p == "welcome": a.js("rpD().set.hi = true")
    check("no page says Workshop, Pro, demo, trial, upgrade or a price", not plan_words, plan_words)
    check("nothing was sent anywhere", not a.relay, a.relay[:2])
    a.close()

def diagnose(b, base):
    print("\n[Diagnose: safety first]"); a = Repair(b, base)
    a.go("diagnose"); a.fill("dg_what", "Dryer"); a.fill("dg_sym", "It smells like gas when it runs")
    check("typing a safety word shows the stop note right away", a.js("!document.getElementById('rpLiveStop').hidden") and "gas" in a.js("document.getElementById('rpLiveStop').innerText"))
    a.tap("Review symptom record"); t = a.text()
    check("Review: Stop, call a licensed pro, leave and call the gas company or 911", "Stop: call a licensed pro" in t and "Call a licensed pro: Gas" in t and "call the gas company or 911" in t, t[:900])
    check("...no Start repair button and no steps, only a record for the pro visit", "Open a record for the pro visit" in t and not a.js("[...document.querySelectorAll('#rpApp main button')].some(b => b.innerText.trim() === 'Start repair')"))
    a.tap("Open a record for the pro visit"); a.page.wait_for_function("RP.page === 'repair'"); a.wait(100); j = a.rec("jobs")
    check("the record opens marked Stop and seek help, Professional review", j["risk"] == "stop" and j["st"] == "pro" and j["eq"] == "Dryer" and "licensed pro" in j["log"][0]["t"], j)
    check("...and says call a licensed pro on the record", "Call a licensed pro: Gas" in a.text())
    for words, k in [("The breaker panel buzzes", "power"), ("Our water heater is leaking", "heater"), ("The garage door spring snapped", "spring"), ("The brake pedal is soft", "brakes"), ("The fridge needs a freon recharge", "cool"), ("The outlet sparked", "fire")]:
        check(f"“{words}” is a stop ({k})", a.js(f"rpSafety({json.dumps(words)}).map(h => h.k)") == [k], a.js(f"rpSafety({json.dumps(words)})"))
    check("...but a smoke detector battery or spark plugs are not", not a.js("rpSafety('Smoke detector chirps').length + rpSafety('Change the spark plugs on the mower').length"))
    a.add("item", {"n": "Washing machine", "make": "Acme", "model": "WM-200", "replace": "600"}); iid = a.rec("items")["id"]
    a.go("diagnose"); a.fill("dg_item", iid); a.fill("dg_sym", "Won't drain and shows code E21"); a.fill("dg_haz", "none"); a.attach("dg_pic", "washer.png", "image/png", picture(1))
    check("a photo can be added, shown on the phone only", a.js("!!document.querySelector('#rpApp img.rp-prev')"))
    a.tap("Review symptom record"); t = a.text()
    check("no safety word: it still says unplug it, turn off the breaker and the water, and stop if anything smells or sparks", "No safety item found in your words" in t and "unplug it or turn off its breaker" in t and "turn off the water" in t and "doesn't make it safe" in t, t[:900])
    href = a.js("[...document.querySelectorAll('#rpApp main a')].map(x => x.href).find(h => h.includes('google.com/search')) || ''")
    check("...and points to the maker's own manual for the exact model", "Acme" in href and "WM-200" in href and "manual" in href, href)
    a.tap("Start repair"); a.page.wait_for_function("RP.page === 'repair' && rpD().jobs.length === 2"); a.wait(150); j = a.rec("jobs")
    check("Start repair: a record linked to the washer, with the photo kept on the phone", j["item"] == iid and j["st"] == "diag" and j["risk"] == "review" and len(j["photos"]) == 1 and a.idb()["files"] == 1, [j, a.idb()])
    a.go("diagnose"); a.fill("dg_what", "Pickup truck"); a.fill("dg_sym", "The engine shakes at idle"); a.tap("Review symptom record")
    check("a car problem points to Auto Hub", "Car care lives in Auto Hub" in a.text())
    a.js("RP_ACT.rediag()"); a.fill("dg_what", "Lamp"); a.fill("dg_haz", "risk"); a.fill("dg_sym", "Something is odd"); a.tap("Review symptom record")
    check("ticking a hazard is a stop too", "A hazard you noticed" in a.text())
    check("Diagnose sent nothing anywhere (no AI looks at the photo)", not a.relay, a.relay[:2])
    a.close()

def repairs(b, base):
    print("\n[repairs, parts, photos, expenses, savings]"); a = Repair(b, base)
    err = a.add("item", {"n": "Washing machine", "cat": "appliance", "make": "Acme", "model": "WM-200", "loc": "Laundry room", "replace": "600"}, {"pic": ("washer.png", "image/png", picture(0))})
    it = a.rec("items"); check("Add equipment: saved with its photo, and its own page opens", not err and a.at() == f"item:{it['id']}" and it["replace"] == 600 and it["pic"] and it["th"].startswith("data:image"), [err, a.at()])
    check("an item needs a name", "Please fill in: Item name" in a.add("item", {"n": ""})); a.js("RP_ACT.cancel()")
    err = a.add("job", {"t": "Washer won't drain", "item": it["id"], "est": "85", "sym": "Water stays in the drum."}); j = a.rec("jobs")
    check("Start a repair: saved, linked, and its record opens", not err and a.at() == f"repair:{j['id']}" and j["log"][0]["t"] == "Repair record opened" and "Washing machine" in a.text(), [err, a.at()])
    a.add("job", {"t": "Water heater leaking", "eq": "Water heater"}); h = a.rec("jobs")
    check("a repair that involves a safety item is marked Stop and seek help", h["risk"] == "stop" and "Stop and seek help" in a.toast() and "Call a licensed pro: Water heaters" in a.text(), [h["risk"], a.toast()])
    a.go("repair", j["id"]); a.act(f"progress:{j['id']}"); a.fill("up_st", "parts"); a.fill("up_prog", "50"); a.fill("up_note", "Ordered the pump"); a.tap("Save", pop=True); j = a.rec("jobs", 0)
    check("Update progress: status, progress and a timeline note", j["st"] == "parts" and j["prog"] == 50 and any(x["t"] == "Ordered the pump" for x in j["log"]), j)
    check("...and the bell says it's waiting on parts", any(x["t"] == "Waiting on parts: Washer won't drain" for x in a.js("rpAlerts()")) and a.js("!!document.querySelector('#rpApp .rp-dot')"))
    err = a.add("part", {"n": "Drain pump", "job": j["id"], "num": "WP-1234", "est": "45"}); p = a.rec("parts")
    check("Add part: kept with the repair, with the part number the person typed", not err and p["job"] == j["id"] and p["num"] == "WP-1234" and any("Part added: Drain pump" == x["t"] for x in a.rec("jobs", 0)["log"]), err)
    check("...and a reminder to check it fits", any(x["t"] == "Check it fits: Drain pump" for x in a.js("rpAlerts()")))
    a.go("parts"); a.act(f"partok:{p['id']}"); check("Mark: checked it fits", a.rec("parts")["ok"] and not any(x["k"] == "verify" for x in a.js("rpAlerts()")))
    check("a price that isn't a number is refused", "type a number" in a.add("cost", {"t": "Pump", "amt": "about forty"})); a.js("RP_ACT.cancel()")
    err = a.add("cost", {"t": "Drain pump", "job": j["id"], "amt": "85.40"}, {"file": ("receipt.pdf", "application/pdf", PDF)})
    check("Record expense: with its receipt, on the repair", not err and a.rec("costs")["amt"] == 85.4 and a.rec("costs")["file"], err)
    a.go("repair", j["id"]); check("...the repair shows what was spent", "$85.40" in a.text())
    check("no savings until the repair is finished", a.js("rpSavings().n") == 0)
    a.act(f"progress:{j['id']}"); a.fill("up_st", "done"); a.tap("Save", pop=True); j = a.rec("jobs", 0)
    check("Completed: 100%, with today's date", j["st"] == "done" and j["prog"] == 100 and j["doneOn"] == "2026-12-21", j)
    s = a.js("rpSavings()"); a.go("home"); t = a.text()
    check("savings = the person's own replace price minus their own recorded cost, labeled their estimate", s == {"n": 1, "sum": 514.6} and "$514.60" in t and "Savings: your estimate" in t, [s, t[:500]])
    a.add("job", {"t": "Lamp flickers", "eq": "Desk lamp", "st": "done"}); a.add("cost", {"t": "Bulb", "job": a.rec("jobs")["id"], "amt": "6"})
    check("a finished repair with no replace price adds no savings", a.js("rpSavings().n") == 1)
    a.go("repair", j["id"]); a.attach(f"__photo:{j['id']}", "pump.png", "image/png", picture(2)); j = a.rec("jobs", 0)
    check("Add photo: kept on this phone, in the timeline", len(j["photos"]) == 1 and any(x["t"] == "Photo added" for x in j["log"]) and a.idb()["files"] == 3, [len(j["photos"]), a.idb()])
    a.act(f"pop:photo|{j['id']}|{j['photos'][0]['id']}"); a.wait(200); check("a photo opens big", a.js("RP.pop && RP.pop.k") == "photo" and a.js("!!document.querySelector('#rpApp .rp-big-photo')"))
    a.tap("Remove photo", pop=True); a.wait(200); check("...and can be removed, file and all", not a.rec("jobs", 0)["photos"] and a.idb()["files"] == 2, a.idb())
    a.go("plan", j["id"]); a.act(f"plan:{j['id']}|model"); check("Repair plan: a step can be ticked", a.rec("jobs", 0)["plan"]["model"])
    check("...and it says it isn't repair instructions", "Not repair instructions" in a.text())
    a.act("pop:safe"); check("Before you start: unplug it or turn off the breaker, and the water", a.js("RP.pop && RP.pop.k") == "safe" and "Unplug it or turn off the breaker" in a.text() and "turn off the water" in a.text()); a.js("rpPop(null)")
    a.go("plan", h["id"]); a.act(f"plan:{h['id']}|safety"); check("on a Stop repair the safety step says call a licensed pro", a.js("RP.pop && RP.pop.k") == "stop" and "licensed pro" in a.text()); a.js("rpPop(null)")
    a.go("repairs"); a.act("ftab:done"); t = a.text(); check("the filter chips work", "Washer won't drain" in t and "Water heater leaking" not in t, t[:400])
    a.go("repairs"); a.act("ftab:all")
    a.add("job", {"t": "Washer won't drain, take two"}, rid=j["id"], save=False); a.tap("Delete this repair"); check("Delete asks first", a.js("RP.pop && RP.pop.k") == "del" and "can't be undone" in a.text())
    a.tap("Delete", pop=True, exact=True); a.wait(200)
    check("deleted: its expense and part stay, not linked; its photos go", not any(x["id"] == j["id"] for x in a.js("rpD().jobs")) and a.js(f"rpD().costs.every(c => c.job !== {json.dumps(j['id'])}) && rpD().parts.every(p => p.job !== {json.dumps(j['id'])})"))
    a.reopen(); check("everything is still there after the app is opened again", a.js("rpD().items.length") == 1 and a.js("rpD().jobs.length") == 2 and a.js("rpD().costs.length") == 2)
    a.close()

def maint(b, base):
    print("\n[maintenance, reminders, warranties]"); a = Repair(b, base)
    a.add("item", {"n": "Dryer", "wend": DAY(20)}); iid = a.rec("items")["id"]
    err = a.add("task", {"t": "Clean the dryer vent", "item": iid, "due": DAY(3), "every": "90"}); x = a.rec("tasks")
    check("Add a maintenance reminder", not err and x["due"] == DAY(3) and x["every"] == "90", err)
    a.go("home"); t = a.text(); check("Home: Upcoming maintenance, 3 days, Mark done", "Clean the dryer vent" in t and "3 days · Mark done" in t, t[:600])
    R = a.js("reminderList().map(r => r.title + ' | ' + r.body)")
    check("the phone's reminders: 3 days before, the day, and the warranty", "🔧 Maintenance is due today | Clean the dryer vent" in R and "🔧 Maintenance in 3 days | Clean the dryer vent" in R and "🧾 A warranty ends in 30 days | Dryer" in R, R)
    check("...a warranty ending soon is on the bell", any(y["t"] == "Warranty ends: Dryer" for y in a.js("rpAlerts()")))
    c = a.js("(() => { const out = []; BX_OWN.repair(today(), addDays(today(), 400), (d, t) => out.push(d + ' ' + t)); return out; })()")
    check("...and on the Calendar tool", f"{DAY(3)} Clean the dryer vent" in c and f"{DAY(20)} Warranty ends: Dryer" in c, c)
    a.act(f"done:{x['id']}"); x = a.rec("tasks")
    check("Mark done: a service record, and the next one in 90 days", a.js("rpD().svc.length") == 1 and x["due"] == DAY(90) and "Next time" in a.toast(), [x, a.toast()])
    check("a reminder needs a real day", "Please fill in: Next due" in a.add("task", {"t": "Oil the hinges", "due": ""})); a.js("RP_ACT.cancel()")
    a.add("task", {"t": "Replace the filter", "due": DAY(1), "every": "0"}); a.act(f"done:{a.rec('tasks')['id']}")
    check("a one-time reminder goes once it's done", a.js("rpD().tasks.length") == 1 and a.js("rpD().svc.length") == 2)
    a.add("svc", {"t": "Cleaned the lint trap", "item": iid, "d": DAY(-30)}); a.go("item", iid); t = a.text()
    check("the item page: service history, maintenance and its record", "Cleaned the lint trap" in t and "Clean the dryer vent" in t and "Warranty ends" in t, t[:700])
    a.go("settings"); a.act("set:remind"); check("Reminders can be turned off", not a.js("reminderList().some(r => r.key.startsWith('rpt:'))"))
    a.act("set:monthly"); check("the monthly expense reminder can be turned on", a.js("reminderList().some(r => r.key.startsWith('rpm:2027-01-01'))"))
    a.close()

def docs_pros(b, base):
    print("\n[manuals, warranties, service pros, repair or replace]"); a = Repair(b, base)
    a.add("item", {"n": "Washing machine", "make": "Acme", "model": "WM-200"}); iid = a.rec("items")["id"]
    err = a.add("doc", {"t": "Washer manual", "item": iid, "url": "example.com/acme/wm-200-manual"}); d = a.rec("docs")
    check("Add document: a link to the maker's own page", not err and d["url"] == "https://example.com/acme/wm-200-manual", [err, d])
    check("a link that isn't a web address is refused", "doesn't look right" in a.add("doc", {"t": "Bad", "url": "javascript:alert(1)"})); a.js("RP_ACT.cancel()")
    a.add("doc", {"t": "Warranty card", "item": iid, "type": "warranty", "exp": DAY(40)}, {"file": ("warranty.pdf", "application/pdf", PDF)})
    a.go("docs"); t = a.text()
    check("Manuals & warranties: the link, your own copy, the end date, and Use official sources", "Maker's page" in t and "Open my copy" in t and "Ends" in t and "never copies or hosts" in t, t[:800])
    check("...the link opens the maker's page in a new tab", a.js("[...document.querySelectorAll('#rpApp main a[target=_blank]')].some(x => x.href.startsWith('https://example.com/acme'))"))
    err = a.add("pro", {"n": "River City Plumbing", "trade": "Plumber", "tel": "501-555-0101", "mail": "help@example.com", "web": "example.com"})
    check("a phone or email that isn't one is refused", "Phone: type the number" in a.add("pro", {"n": "Bob", "tel": "call me"}) and "Email: that address" in a.add("pro", {"n": "Bob", "mail": "not-an-email"})); a.js("RP_ACT.cancel()")
    a.go("pros"); t = a.text()
    check("Service pros: the person's own contact, Call / Email / Website, no ratings", not err and "River City Plumbing" in t and "Your contact" in t and a.js("!!document.querySelector('#rpApp a[href^=\"tel:5015550101\"]') && !!document.querySelector('#rpApp a[href^=\"mailto:\"]')") and not re.search(r"★|\d(\.\d)? ?stars?|\d+ reviews", t), [err, t[:500]])
    check("...and When to call a pro", "When to call a pro" in t and "licensed and insured" in t)
    a.go("compare"); a.fill("cp_diy", "45"); a.fill("cp_pro", "180"); a.fill("cp_new", "600"); a.tap("Compare costs"); c = a.js("RP.cmp"); t = a.text()
    check("Repair or replace: the lowest of the person's own numbers, with the half rule as a rule of thumb", c["cheap"] == "Repair it yourself" and c["half"] is False and c["save"] == 555 and "rule of thumb" in t and "Estimates are not actual savings" in t, [c, t[:500]])
    a.add("job", {"t": "Garage door spring snapped", "eq": "Garage door", "est": "40", "pro": "260"}); jid = a.rec("jobs")["id"]
    a.go("repair", jid); a.tap("Repair or replace?"); check("from a repair: its own estimates come along", a.at() == "compare" and a.js("RP.f.cp_diy") == "40" and a.js("RP.f.cp_pro") == "260")
    a.fill("cp_new", "900"); a.tap("Compare costs"); c = a.js("RP.cmp")
    check("...and for a Stop repair, doing it yourself isn't counted", c["cheap"] == "Have a pro repair it" and c["stop"] and "This repair is for a licensed pro" in a.text(), c)
    a.add("job", {"t": "Washer leaks", "item": iid, "est": "30"}); a.act(f"cpfrom:{a.rec('jobs')['id']}"); a.fill("cp_new", "650"); a.tap("Compare costs"); a.tap("Save $650 as the replace price")
    check("the new price can be kept as the item's replace price", a.rec("items")["replace"] == 650)
    a.close()

def ask(b, base):
    print("\n[the AI assistant: only the one item picked]"); a = Repair(b, base)
    a.add("item", {"n": "Washing machine", "make": "Acme", "model": "WM-200", "note": "Bought used from the neighbors"}); iid = a.rec("items")["id"]
    a.add("job", {"t": "Washer won't drain", "item": iid, "sym": "Water stays in the drum after the cycle."}); jid = a.rec("jobs")["id"]
    a.add("job", {"t": "Porch light out", "eq": "Porch light", "sym": "Bulb is new, still dark."}); a.add("pro", {"n": "River City Plumbing", "tel": "501-555-0101"})
    a.go("repair", jid); a.attach(f"__photo:{jid}", "pump.png", "image/png", picture(2))
    a.go("assistant"); a.fill("ask", "What should I check first?"); a.js("RP_ACT.ask()"); a.wait(100)
    check("with the AI helper off it says so", a.js("RP.pop && RP.pop.k") == "noai" and "isn't on yet" in a.text()); a.js("rpPop(null)")
    a.js("localStorage.setItem(AI_KEY, 'test-only-passphrase-x7')"); a.go("assistant"); a.fill("ask", "What should I check first?"); a.js("RP_ACT.ask()"); a.page.wait_for_function("RP.busy === ''"); a.wait(100)
    s = json.dumps(next((x for x in a.relay if x.get("task") == "ask"), {}))
    check("Ask with nothing picked: the safety rules go, and none of the repairs, items, contacts or name", "licensed pro" in s and "Never make up part numbers" in s and not re.search(r"Washer won|Porch light|Acme|neighbors|River City|501-555|\bPat\b", s), s[:700])
    check("the answer shows", "Check the drain filter first" in a.text())
    a.act("pop:pick"); a.act(f"pick:j:{jid}"); check("choosing one repair shows it before it goes", "Repair: Washer won't drain" in a.text() and "Don't send it" in a.text())
    a.relay.clear(); a.fill("ask", "Is this a pump problem?"); a.js("RP_ACT.ask()"); a.page.wait_for_function("RP.busy === ''"); a.wait(100); s = json.dumps(next((x for x in a.relay if x.get("task") == "ask"), {}))
    check("...that one repair goes (its words and model), and nothing else, never a photo", "Washer won't drain" in s and "WM-200" in s and "Water stays in the drum" in s and not re.search(r"Porch light|River City|data:image|neighbors", s), s[:900])
    a.relay.clear(); a.fill("ask", "How do I recharge the refrigerant in my fridge?"); a.js("RP_ACT.ask()"); a.page.wait_for_function("RP.busy === ''"); a.wait(100)
    check("a safety question shows Call a licensed pro above the answer", "Call a licensed pro: Refrigerant" in a.text())
    k = a.js("(x => Object.keys(typeof x === 'string' ? JSON.parse(x) : x))(aiPlanner())")
    check("the engine's own Ask gets only today and the one picked item, none of the planner", sorted(k) == ["repair", "today"], k)
    a.go("item", iid); a.tap("Ask the AI helper about it"); check("Ask about an item from its page", a.at() == "assistant" and "Equipment: Washing machine" in a.text())
    a.close()

def copy_and_erase(b, base):
    print("\n[Save a copy, Load a copy, Erase]"); a = Repair(b, base)
    a.add("item", {"n": "Washing machine", "replace": "600"}, {"pic": ("washer.png", "image/png", picture(0))}); a.add("doc", {"t": "Washer manual"}, {"file": ("manual.pdf", "application/pdf", PDF)})
    a.add("job", {"t": "Washer won't drain"}); jid = a.rec("jobs")["id"]; a.go("repair", jid); a.attach(f"__photo:{jid}", "pump.png", "image/png", picture(2))
    a.go("settings")
    with a.page.expect_download() as dl: a.tap("Save a copy", exact=True)
    f = dl.value; j = json.loads(io.open(f.path(), encoding="utf-8").read())
    check("Save a copy: one file with the records, the photos and the PDF", f.suggested_filename == "repair-hub-copy-2026-12-21.json" and j["app"] == "repairhub" and j["repair"]["items"][0]["n"] == "Washing machine" and len(j["files"]) == 3, [f.suggested_filename, len(j.get("files", {}))])
    a.go("settings"); a.tap("Erase everything", exact=True); check("Erase asks first, offers a copy, and says it can't be undone", a.js("RP.pop && RP.pop.k") == "erase" and "Save a copy first" in a.text() and "can't be undone" in a.text())
    a.tap("Erase now", pop=True); a.wait(700)
    check("erased: the welcome, and the phone's store is empty (records, photos and files)", a.at() == "welcome" and a.idb() in ({"rec": 0, "files": 0}, None), [a.at(), a.idb()])
    check("...no Undo that couldn't bring them back", not a.js("!!document.querySelector('#toast [data-undo], #toast button')"), a.toast())
    a.reopen(); check("opened again: still empty", a.at() == "welcome" and not a.js("rpD().items.length"))
    a.js("RP.f.myname = ''; RP_ACT.start()"); a.wait(100); a.go("settings")
    a.page.set_input_files("#rpImport", files=[{"name": "copy.json", "mimeType": "application/json", "buffer": json.dumps(j).encode()}]); a.page.wait_for_function("rpD().items.length === 1"); a.wait(300)
    check("Load a copy: the records, photos and PDF are back", a.rec("items")["n"] == "Washing machine" and len(a.rec("jobs")["photos"]) == 1 and a.idb()["files"] == 3 and a.at() == "home", [a.idb(), a.at()])
    a.go("settings"); a.page.set_input_files("#rpImport", files=[{"name": "x.json", "mimeType": "application/json", "buffer": b'{"app":"dayhub"}'}]); a.wait(200)
    check("a file that isn't a Repair Hub copy is refused", "isn't a Repair Hub copy" in a.toast() and a.rec("items")["n"] == "Washing machine")
    a.js("openSettings()"); a.wait(250); a.js("ERASE_ARMED = 0"); a.page.click("#dataBox [data-data='erase']"); a.wait(250); ask_ = a.page.inner_text("#eraseAsk")
    check("the engine's own Erase (in All settings) offers a copy first too", "copy" in ask_.lower() and "Photos and scanned papers" not in ask_, ask_[:200])
    a.page.locator("#eraseAsk button", has_text=re.compile("erase", re.I)).last.click(); a.wait(600)
    check("...and empties Repair Hub's store as well", a.idb() in ({"rec": 0, "files": 0}, None) and a.at() == "welcome", a.idb())
    a.close()

def around(b, base):
    print("\n[getting around]"); a = Repair(b, base); a.go("repairs"); a.go("items"); a.page.go_back(); a.wait(150)
    check("the phone's own Back goes back one page", a.at() == "repairs", a.at())
    a.go("items"); a.js("rpPop('erase')"); a.page.go_back(); a.wait(150); check("Back closes a popup first", a.at() == "items" and not a.js("!!RP.pop"), a.at())
    a.page.keyboard.press("Escape"); a.wait(150); check("Escape goes back too", a.at() == "repairs", a.at())
    a.page.locator("#rpApp [data-rpgo='back']").first.click(); a.wait(120); check("the Back button at the top goes back", a.at() == "home", a.at())
    a.js("rpEdit('item', 'new')"); a.fill("n", "Half typed"); a.js("rpRender()"); check("a half-typed box is never emptied", a.page.input_value("#rpApp [data-rpf='n']") == "Half typed")
    a.js("RP_ACT.cancel()"); a.page.locator("#rpApp .rp-menubtn").click(); a.wait(120)
    check("the menu button opens every page", a.js("RP.pop && RP.pop.k") == "menu" and a.js("document.querySelectorAll('#rpApp .rp-pop .rp-nav button').length") >= 13)
    a.page.locator("#rpApp .rp-pop .rp-nav button", has_text="Expenses").click(); a.wait(120); check("...and takes you there", a.at() == "costs" and not a.js("!!RP.pop"), a.at())
    a.add("item", {"n": "Washing machine", "model": "WM-200"}); a.go("search"); a.page.fill("#rp_q", "wash"); a.wait(120)
    h = a.js("[...document.querySelectorAll('#rpApp .rp-hints button')].map(b => b.innerText.replace(/\\s+/g, ' '))"); check("Search shows hints as you type", any("Washing machine" in x for x in h), h)
    a.page.locator("#rpApp .rp-hints button", has_text="Washing machine").first.click(); a.wait(120); check("...and a hint opens it", a.at().startswith("item:"), a.at())
    a.version = {"version": "99.0", "notes": {"99.0": ["🔧 Repair Hub: A new thing."]}}; a.go("home"); a.js("checkUpdate()"); a.wait(400)
    r = a.js("(() => { const e = document.getElementById('updBar'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.top, r.width, innerWidth, getComputedStyle(e).backgroundColor]; })()")
    check("the green update button is across the top", r and abs(r[0]) < 1 and r[1] >= r[2] - 1, r)
    a.go("more"); t = a.text(); check("More: share, tools, Report a problem, Send an idea", all(x in t for x in ["Share Repair Hub", "Calendar", "Notes", "Calculator", "Report a problem", "Send an idea"]), t[:800])
    a.page.wait_for_function("window.appSend"); a.js("rpRender(true)"); a.wait(250); check("...the Send an app list is there", a.js("!!document.querySelector('#rpApp [data-appsend] [data-asopen], #rpApp [data-appsend] button')"))
    a.go("settings"); t = a.text(); check("Settings: reminders, text size, privacy, copy, erase, updates", all(x in t for x in ["Maintenance reminders", "Text size", "It stays on this phone", "Save a copy", "Erase everything", "Check for updates", "Privacy policy"]), t[:800])
    a.page.locator("#rpApp [data-rpact='size:max']").click(); a.wait(200); check("Biggest words in one touch", a.js("textSize()") == "max"); a.page.locator("#rpApp [data-rpact='size:']").click(); a.wait(100)
    a.go("diagnose"); a.page.wait_for_function("window.voiceFill"); a.js("rpRender(true)"); a.wait(200)
    check("a microphone in every writing box", a.js("[...document.querySelectorAll('#rpApp input[type=text], #rpApp textarea')].every(e => e.classList.contains('vf-mic'))"), a.js("[...document.querySelectorAll('#rpApp input[type=text], #rpApp textarea')].filter(e => !e.classList.contains('vf-mic')).map(e => e.id)"))
    a.js("openSettings()"); a.wait(250); t = a.page.inner_text("#sheet"); check("the engine's own Settings: no Profession or card list", "Profession" not in t and "Cards —" not in t, t[:300]); a.js("closeSettings()")
    check("no other website was asked for anything (the fonts and our own relay aside)", not [h for h in a.hosts if h and "127.0.0.1" not in h and "fonts.g" not in h and h != "script.google.com"], a.hosts)
    sw = io.open(REPAIRHUB + "/sw.js", encoding="utf8").read(); html = io.open(REPAIRHUB + "/index.html", encoding="utf8").read(); need = re.findall(r'(?:src|href)="(\.\./dayhub/[^"]+)"', html)
    check("the offline worker keeps every file the page uses", all(f'"{f}"' in sw for f in need) and '"workshop.jpg"' in sw, [f for f in need if f'"{f}"' not in sw])
    a.close()

# ------------------------------------------------------------ every page, every popup
PAGES = [("welcome", ""), ("home", ""), ("diagnose", ""), ("diagnose", "STOP"), ("repairs", ""), ("repair", "J"), ("plan", "J"), ("items", ""), ("item", "I"), ("parts", ""), ("docs", ""), ("maint", ""), ("compare", "RUN"), ("pros", ""),
    ("history", ""), ("costs", ""), ("settings", ""), ("alerts", ""), ("search", ""), ("assistant", ""), ("more", ""), ("help", ""), ("repair", "H"), ("plan", "H"),
    ("edit", "job:new"), ("edit", "item:I"), ("edit", "part:new"), ("edit", "doc:new"), ("edit", "task:new"), ("edit", "pro:new"), ("edit", "cost:new"), ("edit", "svc:new"), ("edit", "tool:new"), ("edit", "me:me")]
NAMES = {("welcome", ""): "01_welcome", ("home", ""): "02_overview", ("diagnose", ""): "03_diagnose", ("diagnose", "STOP"): "04_diagnose_stop", ("repairs", ""): "05_my_repairs", ("repair", "J"): "06_repair_record",
    ("plan", "J"): "07_repair_plan", ("items", ""): "08_equipment", ("item", "I"): "09_equipment_record", ("parts", ""): "10_parts_and_tools", ("docs", ""): "11_manuals_and_warranties", ("maint", ""): "12_maintenance",
    ("compare", "RUN"): "13_repair_or_replace", ("pros", ""): "14_service_pros", ("history", ""): "15_repair_history", ("costs", ""): "16_expenses", ("settings", ""): "17_settings", ("alerts", ""): "18_maintenance_alerts",
    ("search", ""): "19_search_results", ("assistant", ""): "21_ai_assistant", ("more", ""): "22_more", ("help", ""): "23_help", ("repair", "H"): "24_repair_stop", ("plan", "H"): "25_plan_stop"}
POPS = [("del", "job:J"), ("noai", ""), ("update", "J"), ("stop", "H"), ("safe", ""), ("erase", ""), ("menu", ""), ("pick", ""), ("photo", "J|P")]
TABS = {"home", "welcome"}
MEASURE = r"""o => { const W = innerWidth, bad = [], see = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('details:not([open]) > :not(summary)'); };
  const root = document.querySelector('#rpApp .rp-pop') || document.querySelector('#rpApp main'), all = [...root.querySelectorAll('*')].filter(e => !e.closest('svg') && see(e)), nm = e => (e.className && e.className.baseVal === undefined ? e.className : e.tagName).toString().slice(0, 30) + ' "' + (e.innerText || '').replace(/\s+/g, ' ').slice(0, 30) + '"';
  if (document.documentElement.scrollWidth > W + 1) bad.push('page is ' + document.documentElement.scrollWidth + ' wide, the screen ' + W);
  for (const e of all) { const r = e.getBoundingClientRect(); if ((r.right > W + 1 || r.left < -1) && !e.closest('.rp-tablewrap')) bad.push('off the side: ' + nm(e)); if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && !/INPUT|TEXTAREA|IMG|SELECT|VIDEO/.test(e.tagName) && getComputedStyle(e).display !== 'inline' && !/auto|scroll/.test(getComputedStyle(e).overflowX)) bad.push('too wide for its box: ' + nm(e));
    if ([...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) { const f = parseFloat(getComputedStyle(e).fontSize); if (f < 13) bad.push('small words ' + f + ': ' + nm(e)); } }
  const B = all.filter(e => e.matches('button, a, input:not([type=file]):not([type=checkbox]), textarea, select, summary, label.rp-btn, label.rp-photo')); for (const b of B) { const r = b.getBoundingClientRect(); if (r.height < 44 - .6 && !b.closest('.rp-hints li.none')) bad.push('low button ' + Math.round(r.height) + ': ' + nm(b)); if (!((b.innerText || '').trim() || b.getAttribute('aria-label') || b.labels && b.labels.length || b.placeholder || b.closest('label'))) bad.push('no words: ' + nm(b)); }
  if (!root.matches('.rp-pop')) { const h = root.querySelectorAll('h1'); if (h.length !== 1) bad.push(h.length + ' titles'); if (!o.tab && !document.querySelector('#rpApp [data-rpgo="back"]')) bad.push('no Back'); }
  const T = root.innerText; if (/undefined|NaN|\[object|\bnull\b|Invalid Date/.test(T)) bad.push('odd words: ' + T.match(/.{0,20}(undefined|NaN|\[object|\bnull\b|Invalid Date).{0,20}/)[0]);
  if (o.color) { const L = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, rgb = s => (s.match(/[\d.]+/g) || []).map(Number), bg = e => { while (e) { const s = getComputedStyle(e), c = rgb(s.backgroundColor); if (s.backgroundImage && s.backgroundImage !== 'none' && !(c.length === 3 || c[3] > .95)) return null; if (c.length === 3 || c[3] > .95) return c.slice(0, 3); e = e.parentElement; } return [244, 244, 245]; };
    for (const e of all) if ([...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) { const k = bg(e); if (!k) continue; const a = L(rgb(getComputedStyle(e).color).slice(0, 3)), b = L(k), c = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); if (c < 4.5) bad.push('contrast ' + c.toFixed(1) + ': ' + nm(e)); } }
  return [...new Set(bad)].slice(0, 6); }"""

def full(a):                                                         # a phone with one of everything (made-up test entries), for the pictures and the page checks
    a.add("me", {"n": "Pat Rivers"}, rid="me")
    a.add("item", {"n": "Washing machine", "cat": "appliance", "make": "Acme", "model": "WM-200", "loc": "Laundry room", "cond": "review", "bought": "2019-05-04", "wend": DAY(25), "replace": "650"}, {"pic": ("washer.png", "image/png", picture(0))})
    a.add("item", {"n": "Push mower", "cat": "outdoor", "make": "Fieldline", "model": "PM-21", "loc": "Garage", "cond": "out", "replace": "320"}); a.add("item", {"n": "Furnace", "cat": "system", "loc": "Basement"})
    a.add("item", {"n": "Cordless drill", "cat": "tool", "loc": "Workbench"}); a.add("item", {"n": "Pickup truck", "cat": "vehicle"})
    I = a.js("Object.fromEntries(rpD().items.map(x => [x.n, x.id]))")
    a.add("job", {"t": "Washer won't drain", "item": I["Washing machine"], "est": "85", "pro": "220", "st": "parts", "prog": "50", "sym": "Water stays in the drum after the cycle, and it shows code E21.", "note": "Cleaned the filter already."}); J = a.rec("jobs")["id"]
    a.add("job", {"t": "Mower won't start", "item": I["Push mower"], "est": "35", "st": "diag", "prog": "25", "sym": "Pulls fine but never catches."})
    a.add("job", {"t": "Kitchen faucet drips", "eq": "Kitchen faucet", "est": "18", "st": "doing", "prog": "75"})
    a.add("job", {"t": "Furnace pilot light keeps going out", "item": I["Furnace"], "sym": "The pilot light goes out at night."}); H = a.rec("jobs")["id"]
    a.add("job", {"t": "Drill battery won't charge", "item": I["Cordless drill"], "est": "40", "st": "done"})
    a.go("repair", J); a.attach(f"__photo:{J}", "pump.png", "image/png", picture(2)); a.attach(f"__photo:{J}", "filter.png", "image/png", picture(1)); P = a.rec("jobs", 0)["photos"][0]["id"]
    a.add("part", {"n": "Drain pump", "job": J, "num": "WP-1234", "est": "45", "st": "ordered"}); a.add("part", {"n": "Spark plug", "job": a.js("rpD().jobs[1].id"), "est": "6", "ok": True, "st": "have"})
    a.add("tool", {"n": "Multimeter", "own": True}); a.add("tool", {"n": "Pipe wrench", "own": False})
    a.add("doc", {"t": "Washer owner's manual", "item": I["Washing machine"], "url": "example.com/acme/wm-200-manual"}); a.add("doc", {"t": "Washer warranty", "item": I["Washing machine"], "type": "warranty", "exp": DAY(25)}, {"file": ("warranty.pdf", "application/pdf", PDF)})
    a.add("doc", {"t": "Drill receipt", "item": I["Cordless drill"], "type": "receipt"})
    a.add("task", {"t": "Clean the washer filter", "item": I["Washing machine"], "due": DAY(4), "every": "90"}); a.add("task", {"t": "Change the furnace filter", "item": I["Furnace"], "due": DAY(-2), "every": "90"}); a.add("task", {"t": "Sharpen the mower blade", "item": I["Push mower"], "due": DAY(60), "every": "365"})
    a.add("svc", {"t": "Furnace checkup", "item": I["Furnace"], "d": DAY(-60)})
    a.add("pro", {"n": "River City Plumbing", "trade": "Plumber", "tel": "501-555-0101", "mail": "help@example.com", "web": "example.com", "note": "Licensed and insured; gave a written estimate."}); a.add("pro", {"n": "Conway Appliance Repair", "trade": "Appliance repair", "tel": "501-555-0144"})
    a.add("cost", {"t": "Drain pump", "job": J, "amt": "45.99"}, {"file": ("receipt.png", "image/png", picture(1))}); a.add("cost", {"t": "Drill battery", "job": a.js("rpD().jobs[4].id"), "amt": "39.50", "kind": "part"})
    a.go("assistant"); a.js(f"RP.send = rpItemsToSend().find(x => x.k === 'j:{J}'); RP.chat = [{{ q: 'What should I check first?', item: 'Repair: Washer won\\'t drain', a: 'Unplug it first. Then check the drain hose for a kink and the filter for a sock. If it still shows E21, the maker\\'s manual says what that code means for your model. General help, not a guarantee.', hit: [], at: Date.now() }}]")
    return {"J": J, "H": H, "I": I["Washing machine"], "P": P}

SHOT_CSS = "body.rp-shot #rpApp .rp-topbar, body.rp-shot #rpApp .rp-tabs, body.rp-shot #updBar { position: static !important; } body.rp-shot #rpApp .rp-side { position: static !important; height: auto !important; } body.rp-shot #toast, body.rp-shot .toast { display: none !important; transition: none !important; }"
def shot(a, f):                                                      # a whole-page picture that looks like the screen: bars where they sit at the top, no "Saved" note
    if not SHOTS: return
    a.page.add_style_tag(content=SHOT_CSS); a.js("document.body.classList.add('rp-shot'); scrollTo(0, 0)"); a.wait(60)
    a.page.screenshot(path=f, full_page=True); a.js("document.body.classList.remove('rp-shot')")

def pages(b, base):
    print("\n[every page]")
    if SHOTS: os.makedirs(SHOTS, exist_ok=True)
    for name, w, h, k in [("phone", 390, 844, ""), ("small phone", 360, 720, ""), ("biggest words", 390, 844, "max"), ("computer", 1280, 800, "pc")]:
        a = Repair(b, base, width=w, height=h, phone=k != "pc"); ids = full(a)
        if k == "max": a.js("textSizeSet('max')"); a.wait(300); check(f"{name}: the page is laid out narrower, so everything is larger", a.js("innerWidth") < w - 40, a.js("innerWidth"))
        n = 0; off = []; pic = SHOTS and name in ("phone", "computer"); pre = "" if name == "phone" else "pc_"
        for i, (p, arg) in enumerate(PAGES):
            real = ":".join(ids.get(x, x) for x in arg.split(":")) if arg not in ("STOP", "RUN") else ""
            if p == "welcome": a.js("rpD().set.hi = false")
            if p == "edit": t_, id_, *pr = real.split(":"); a.js(f"rpEdit({json.dumps(t_)}, {json.dumps(id_)}, {json.dumps(':'.join(pr))})"); a.wait(80)
            else: a.go(p, real)
            if arg == "STOP": a.js("RP.f.dg_what = 'Dryer'; RP.f.dg_sym = 'It smells like gas when it runs'; rpReview()")
            if p == "diagnose" and not arg: a.js("RP_ACT.rediag()")
            if arg == "RUN": a.js("RP.f.cp_diy = '45'; RP.f.cp_pro = '180'; RP.f.cp_new = '600'; RP.f.cp_age = '9'; rpCompare()")
            if p == "search": a.page.fill("#rp_q", "wash"); a.wait(60)
            a.wait(150); got = a.at().split(":")[0]; bad = a.js(MEASURE, {"tab": p in TABS, "color": k in ("", "max")})
            if got != p: bad = [f"opened {got}"] + bad
            if bad: off.append(f"{p} {arg}: {bad}")
            else: n += 1
            if pic and (name == "phone" or (p, arg) in NAMES): shot(a, f"{SHOTS}/{pre}{NAMES.get((p, arg), f'{30 + i:02d}_{p}' + ('_' + arg.split(':')[0] if p == 'edit' else ''))}.png")
            if p == "welcome": a.js("rpD().set.hi = true")
        check(f"{name} ({w} wide): all {len(PAGES)} pages are clean", not off, f"{n} clean. " + " | ".join(off)); n = 0; off = []; a.go("home")
        if pic and name == "phone": a.page.screenshot(path=f"{SHOTS}/20_mobile_overview.png")
        for i, (q, v) in enumerate(POPS):
            v = "|".join(":".join(ids.get(x, x) for x in part.split(":")) for part in v.split("|"))
            a.js(f"RP_ACT.progress({json.dumps(v)})" if q == "update" else f"rpPop('{q}', {{ v: {json.dumps(v)} }})"); a.wait(80); bad = a.js(MEASURE, {"tab": 1, "color": k in ("", "max")})
            if bad: off.append(f"{q}: {bad}")
            else: n += 1
            if pic and name == "phone": shot(a, f"{SHOTS}/pop_{i + 1:02d}_{q}.png")
            a.js("rpPop(null)")
        check(f"{name}: all {len(POPS)} popups are clean", not off, f"{n} clean. " + " | ".join(off)); a.close()

def main():
    srv, base = serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for f in ([pages] if "look" in sys.argv else [first_open, diagnose, repairs, maint, docs_pros, ask, copy_and_erase, around, pages]):
            try: f(b, base)
            except Exception as e: check(f"{f.__name__} ran to the end", False, repr(e)[:900])
        b.close()
    srv.shutdown(); check("no errors in the app's own log", not ERRORS, ERRORS[:6]); print(f"\nREPAIR HUB: {OK} passed, {FAIL} failed"); sys.exit(1 if FAIL else 0)

if __name__ == "__main__": main()
