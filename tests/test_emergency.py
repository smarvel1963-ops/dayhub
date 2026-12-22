"""
SAVE AS: test_emergency.py   LOCATION: C:/MarvelApps/dayhub/tests/test_emergency.py

EMERGENCY HUB (Scott's 12/21/2026 ChatGPT design package "Rescue Red", sent to build). The real app, driven like a person would:
  the first open (starter list or empty), the checklist, contacts, check-in notes (never a day that hasn't come), meeting places, plans and their
  reviews, supplies against the person's own targets, documents, medical references (gone in the Google Play app), pets, vehicle kits, review
  alerts, reminders and the phone's calendar file, the offline copy (every private note left out), search, Ask (what is and isn't sent), the
  phone's Back, Erase with a copy and Undo, the update button, the offline worker - then every page and popup on two phones, at the biggest
  words, on a computer and dark (nothing off the side, buttons 44 px or more, words 13 px or more, contrast 4.5 to 1 or better, one title, Back
  where it belongs, never a percent, never a link that calls or texts).
The people and records below are made up for this test only; the app itself starts empty.

RUN:   python tests/test_emergency.py [look]    (from the dayhub folder or a worktree of it; "look" = only the pages)   Exit 0 = all passed.
       SHOTS=<folder> keeps a picture of every page: <folder>/bright, <folder>/dark, <folder>/biggest words, <folder>/computer.
"""
import http.server, io, json, os, re, sys, threading, urllib.parse
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace("\\", "/")      # this dayhub folder (or a worktree of it)
APPS = "C:/MarvelApps"; EMHUB = APPS + "/emergencyhub"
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
Site.extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".svg": "image/svg+xml", ".ttf": "font/ttf"}
def serve():
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Site); threading.Thread(target=s.serve_forever, daemon=True).start(); return s, f"http://127.0.0.1:{s.server_address[1]}"

# What a person might type that must never leave the phone, or reach the offline copy
PRIVATE = ["Aunt Rosa (TEST)", "blue address book", "Sam (TEST)", "home by 7 (TEST)", "Old oak by the school (TEST)", "the fire safe (TEST)", "insurance card (TEST)", "wallet, front pocket", "Plan secret words (TEST)"]

class Em:
    """Emergency Hub on a phone (touch) or a computer."""
    def __init__(self, b, base, width=390, height=844, at="2026-12-21T08:00:00", phone=True, seed=True, dark=False, play=False):
        self.ctx = b.new_context(viewport={"width": width, "height": height}, timezone_id="America/Chicago", permissions=["notifications", "clipboard-read", "clipboard-write"], accept_downloads=True,
                                 **(dict(is_mobile=True, has_touch=True, device_scale_factor=2) if phone else {}))
        self.relay = []; self.hosts = set(); self.version = {"version": "0"}; self.base = base
        self.ctx.route("**/*", self.net); self.page = self.ctx.new_page()
        self.page.on("pageerror", lambda e: ERRORS.append(f"pageerror: {e}"))
        self.page.on("console", lambda m: ERRORS.append(f"console: {m.text}") if m.type == "error" and "favicon" not in m.text and "ERR_" not in m.text and "net::" not in m.text else None)
        self.page.clock.install(time=at + "-06:00"); self.page.goto(base + "/emergencyhub/" + ("?src=play" if play else "")); self.up()
        if seed: self.seed(dark)
    def net(self, r):
        u = urllib.parse.urlsplit(r.request.url)
        if r.request.url.startswith(self.base) or u.scheme in ("data", "blob"):
            return r.fulfill(json=self.version) if u.path.endswith("/version.json") else r.continue_()
        self.hosts.add(u.netloc)
        if u.netloc == "script.google.com" or u.netloc.endswith("googleusercontent.com"):
            q = json.loads(r.request.post_data or "{}"); self.relay.append(q)
            return r.fulfill(json={"text": "Three tasks are still open on your checklist."} if q.get("task") == "ask" else {"ok": True}, headers={"Access-Control-Allow-Origin": "*"})
        return r.abort()
    def up(self): self.page.wait_for_function("typeof emRender === 'function' && document.querySelector('#emApp h1')")
    def js(self, e, arg=None): return self.page.evaluate(e, arg) if arg is not None else self.page.evaluate(e)
    def wait(self, ms=60): self.page.wait_for_timeout(ms)
    def seed(self, dark=False):
        self.js(f"(() => {{ const D = em(); D.set.hi = true; D.set.dark = {str(dark).lower()}; save(); }})()"); self.go("home")
    def go(self, page, arg=""): self.js(f"emGo({json.dumps(page)}, {json.dumps(arg)})"); self.wait(50)
    def text(self): return self.js("[...document.querySelectorAll('#emApp main, #emApp .em-pop')].map(x => x.innerText).join(' ')").replace("\n", " ")
    def tap(self, words, pop=False, exact=False):
        loc = self.page.locator("#emApp " + (".em-pop " if pop else "main ") + ":is(button, a)", has_text=re.compile("^" + re.escape(words) + "$") if exact else words).first
        loc.click(); self.wait(70)
    def fill(self, k, v): self.page.fill(f"#emApp [data-emf='{k}']", v); self.wait(20)
    def pick(self, k, v): self.page.select_option(f"#emApp [data-emf='{k}']", v); self.wait(20)
    def at(self): return self.js("EM.page + (EM.arg ? ':' + EM.arg : '')")
    def toast(self): return self.js("document.getElementById('toast').innerText")
    def reopen(self): self.page.reload(); self.up()
    def close(self): self.ctx.close()

def stock(a):                                                       # one of everything, made up for the test (the app itself starts empty)
    a.js("""(() => { const D = em(); EM_ACT.starter('quiet'); D.tasks[0].done = '2026-12-20'; D.tasks[2].done = today();
      D.people.push({ id: 'u1', n: 'Sam (TEST)' }, { id: 'u2', n: 'Lee (TEST)' });
      D.contacts.push({ id: 'c1', n: 'Aunt Rosa (TEST)', role: 'Out-of-area contact', ref: 'blue address book', rev: '' }, { id: 'c2', n: 'Water company (TEST)', role: 'Utility', ref: 'bill in the drawer', rev: today() });
      D.checkins.push({ id: 'k1', who: 'u1', st: 'msg', d: today(), note: 'home by 7 (TEST)', at: Date.now() }, { id: 'k2', who: 'u2', st: 'follow', d: '2026-12-19', note: '', at: Date.now() - 2 * 864e5 });
      D.places.push({ id: 'l1', n: 'Old oak by the school (TEST)', kind: 'Near home', ref: 'the big tree', rev: '' });
      D.plans.push({ id: 'p1', n: 'Household communication plan (TEST)', owner: 'Sam (TEST)', note: 'Plan secret words (TEST)', next: '2026-12-28', last: '2026-09-01' }, { id: 'p2', n: 'Winter storm plan (TEST)', owner: '', note: '', next: '', last: '' });
      D.supplies.push({ id: 's1', n: 'Water (TEST)', kit: 'Home', qty: 4, target: 12, unit: 'gallons', where: 'garage shelf', rev: '2026-12-30' }, { id: 's2', n: 'Flashlights (TEST)', kit: 'Go bag', qty: 2, target: 2, unit: 'items', where: 'hall closet', rev: '' },
        { id: 's3', n: 'Dog food (TEST)', kit: 'Pet', qty: 3, target: 5, unit: 'cans', where: '', rev: '' }, { id: 's4', n: 'Car blanket (TEST)', kit: 'Vehicle', qty: 1, target: 1, unit: 'items', where: 'trunk', rev: '' });
      D.docs.push({ id: 'd1', n: 'Home insurance policy (TEST)', cat: 'Insurance', where: 'the fire safe (TEST)', rev: '2026-12-24' });
      D.meds.push({ id: 'm1', who: 'Sam (TEST)', n: 'insurance card (TEST)', where: 'wallet, front pocket', rev: '' });
      D.pets.push({ id: 'pt1', n: 'Biscuit (TEST)', kind: 'Dog', care: 'vet card on the fridge', stay: 'blue carrier in the garage', rev: '' });
      D.cars.push({ id: 'v1', n: 'Family van (TEST)', items: EM_CAR_ITEMS.map((t, i) => ({ id: 'i' + i, t, done: i < 2 })) });
      D.rems.push({ id: 'r1', t: 'Check the go bag (TEST)', d: '2026-12-27', done: false }, { id: 'r2', t: 'Swap the water (TEST)', d: '2026-11-01', done: true }); save(); })()""")

# ------------------------------------------------------------ the tests
def first_open(b, base):
    print("\n[the first open]"); a = Em(b, base, seed=False)
    check("a new phone starts with the welcome, and no tour or other popup", a.at() == "welcome" and not a.js("!!document.querySelector('.sheet:not(.hidden), dialog[open], #tourSheet')"), a.at())
    t = a.text(); check("it says 911 first, and what the app never does", "Call 911 from your phone" in t and "never calls, texts or alerts anyone" in t and "never says anyone is safe" in t, t[:400])
    check("...and it starts empty: none of the design's made-up people or records", a.js("emCount(S)") == 0 and not re.search(r"\b(Alex|Jordan|Taylor)\b", t))
    a.tap("Start with 12 common planning tasks"); t = a.text()
    check("the starter list: Home, with 12 tasks and none done", a.at() == "home" and a.js("em().tasks.length") == 12 and "0 / 12" in t, t[:300])
    check("...the checklist count is never a percent or a score", not re.search(r"\d\s*%|score", t, re.I))
    a.reopen(); check("opened again: Home, the same 12", a.at() == "home" and a.js("em().tasks.length") == 12)
    check("nothing on the way went to any other website (its letters come with it)", not a.hosts, a.hosts); a.close()
    a = Em(b, base, seed=False); a.tap("Start with an empty checklist"); a.go("checklist")
    check("or an empty checklist: it says so, and offers both ways to start", a.js("em().tasks.length") == 0 and "Your checklist is empty" in a.text() and "Add my own task" in a.text(), a.text()[:300])
    a.tap("Add 12 common planning tasks"); check("...the 12 can be added later in one touch", a.js("em().tasks.length") == 12 and "12 planning tasks added" in a.toast(), a.toast())
    a.js("EM_ACT.starter()"); a.wait(60); check("...never twice", a.js("em().tasks.length") == 12 and "already" in a.toast(), [a.js("em().tasks.length"), a.toast()]); a.close()

def checklist(b, base):
    print("\n[the checklist]"); a = Em(b, base); a.go("checklist"); a.tap("Add task"); check("Add task opens the form", a.at() == "edit:task", a.at())
    a.tap("Add task"); check("an empty task is not saved", a.at() == "edit:task" and "Type the task first" in a.toast(), a.toast())
    a.fill("t", "Write the out-of-area number on the fridge (TEST)"); a.pick("cat", "Communications"); a.tap("Add task")
    check("saved: back on the checklist, kept on this phone", a.at() == "checklist" and "Write the out-of-area number" in a.text() and "stays on this phone" in a.toast(), a.toast())
    tid = a.js("em().tasks[0].id"); a.page.locator(f"#emApp [data-emact='tick:{tid}']").click(); a.wait(60)
    check("Mark done: done today, with words, not a safety check", a.js("em().tasks[0].done") == "2026-12-21" and "1 Completed" in a.text() and "not a safety check" in a.toast(), a.toast())
    a.tap("Open", exact=True); check("the Open filter hides it", "Write the out-of-area" not in a.text()); a.tap("Completed"); check("...Completed shows it", "Write the out-of-area" in a.text())
    a.tap("All", exact=True); a.page.locator(f"#emApp [data-emgo='edit:task:{tid}']").click(); a.wait(60); a.fill("t", "Write the out-of-area number down (TEST)"); a.tap("Save", exact=True)
    check("edit: saved over the same task", a.js("em().tasks.length") == 1 and a.js("em().tasks[0].t") == "Write the out-of-area number down (TEST)")
    a.go("edit", f"task:{tid}"); a.tap("Delete"); check("Delete asks first", "Delete this?" in a.text()); a.tap("Yes, delete it", pop=True)
    check("deleted, back on the checklist", a.js("em().tasks.length") == 0 and a.at() == "checklist", a.at()); a.close()

def people(b, base):
    print("\n[contacts, check-ins, meeting places]"); a = Em(b, base); a.go("contacts"); a.tap("Add contact"); a.fill("n", "Aunt Rosa (TEST)"); a.pick("role", "Out-of-area contact"); a.fill("ref", "blue address book"); a.tap("Save contact")
    t = a.text(); check("a contact: its name, role and where the number is kept", a.at() == "contacts" and "Aunt Rosa (TEST)" in t and "blue address book" in t and "Not reviewed yet" in t, t[:400])
    check("...and nothing on the page calls or texts", a.js("document.querySelectorAll('#emApp a[href^=\"tel:\"], #emApp a[href^=\"sms:\"]').length") == 0)
    a.tap("Mark reviewed"); check("Mark reviewed: today", "Reviewed today" in a.text()); a.tap("Undo review"); check("...and it can be undone", "Not reviewed yet" in a.text())
    a.go("checkins"); check("check-ins with no one yet: add a person first", "Add the people in your household first" in a.text())
    a.go("edit", "checkin"); a.fill("nwho", "Sam (TEST)"); a.fill("d", "2026-12-25"); a.tap("Save check-in note")
    check("a check-in can't be on a day that hasn't come", a.at() == "edit:checkin" and "hasn’t come yet" in a.toast() and not a.js("em().checkins.length"), a.toast())
    a.fill("d", "2026-12-21"); a.fill("note", "home by 7 (TEST)"); a.tap("Save check-in note")
    check("saved: a note, and nothing was sent", a.js("em().checkins.length") == 1 and "Nothing was sent" in a.toast() and not a.relay, a.toast())
    check("...the name became a person in the household", a.js("em().people.map(p => p.n)") == ["Sam (TEST)"])
    t = a.text(); check("the log: who, what, when, written as your note", "Sam (TEST)" in t and "Message received · Dec 21, 2026" in t and "Your note" in t and "doesn’t mean danger, or safety" in t, t[:600])
    pid = a.js("em().people[0].id"); a.page.locator(f"#emApp [data-emact='logfor:{pid}']").click(); a.wait(60)
    check("Log update: the form opens with that person picked", a.at() == "edit:checkin" and a.js("document.querySelector('#emApp [data-emf=who]').value") == pid)
    a.go("edit", f"person:{pid}"); a.tap("Delete"); a.tap("Yes, delete it", pop=True)
    check("deleting a person takes their check-in notes too", a.js("em().people.length + em().checkins.length") == 0)
    a.go("places"); a.tap("Add meeting place"); a.fill("n", "Old oak by the school (TEST)"); a.pick("kind", "Outside the neighborhood"); a.tap("Save meeting place")
    t = a.text(); check("a meeting place, with no map, route or tracking", "Old oak by the school (TEST)" in t and "Outside the neighborhood" in t and "No maps, routes or tracking" in t, t[:400]); a.close()

def plans_supplies(b, base):
    print("\n[plans, supplies, review alerts]"); a = Em(b, base); a.go("plans"); a.tap("Create plan"); a.fill("n", "Household communication plan (TEST)"); a.fill("note", "Plan secret words (TEST)"); a.fill("next", "2026-12-28"); a.tap("Save plan")
    pid = a.js("em().plans[0].id"); check("a plan, with its review day", "Review Dec 28, 2026" in a.text(), a.text()[:300])
    a.go("plan", pid); a.fill("next", "2026-12-01"); a.tap("Record review"); check("the next review must be after today", "after today" in a.toast() and not a.js("em().plans[0].last"), a.toast())
    a.fill("next", "2027-03-21"); a.tap("Record review"); check("recorded: reviewed today, next one set", a.js("[em().plans[0].last, em().plans[0].next]") == ["2026-12-21", "2027-03-21"] and "Mar 21, 2027" in a.text())
    a.go("supplies"); a.tap("Add supply"); a.fill("n", "Water (TEST)"); a.pick("kit", "Home"); a.fill("qty", "a few"); a.tap("Save supply")
    check("a count must be a whole number", a.at() == "edit:supply" and "whole number" in a.toast(), a.toast())
    a.fill("qty", "4"); a.fill("target", "0"); a.tap("Save supply"); check("...and the target 1 or more", "1 or more" in a.toast(), a.toast())
    a.fill("target", "12"); a.fill("unit", "gallons"); a.fill("rev", "2026-12-30"); a.tap("Save supply"); t = a.text()
    check("saved: 4 of 12, below YOUR target (words, not a score)", "4 of 12 gallons" in t and "Below your target" in t, t[:400])
    sid = a.js("em().supplies[0].id"); a.go("supply", sid); a.fill("qty", "12"); a.tap("Save", exact=True)
    a.go("supplies"); check("update the count: it meets your target now", a.js("em().supplies[0].qty") == 12 and "Meets your target" in a.text())
    a.js(f"em().supplies[0].qty = 3; em().docs.push({{ id: 'd1', n: 'Home insurance policy (TEST)', cat: 'Insurance', where: 'the fire safe (TEST)', rev: '2026-12-24' }}); save()"); a.go("review"); t = a.text()
    check("...plan, supply and document reviews are all listed", all(x in t for x in ["Water (TEST)", "Home insurance policy (TEST)", "Supply review", "Document review"]), t[:600])
    check("...and it says plainly these are not emergency alerts", "No live emergency alerts" in t and "Call 911" in t); a.close()

def kits(b, base):
    print("\n[pets, vehicle kits, documents]"); a = Em(b, base); a.go("cars"); a.tap("Add vehicle kit"); a.fill("n", "Family van (TEST)"); a.tap("Save vehicle kit")
    cid = a.js("em().cars[0].id"); check("a vehicle kit starts with 4 common checks", a.js("em().cars[0].items.length") == 4 and "0 of 4 checked" in a.text(), a.text()[:300])
    a.go("car", cid); iid = a.js("em().cars[0].items[0].id"); a.page.locator(f"#emApp [data-emact='citem:{cid}|{iid}']").click(); a.wait(60)
    check("tick a check", a.js("em().cars[0].items[0].done") is True); a.fill("citem", "Water bottles (TEST)"); a.tap("Add the check"); check("add one", a.js("em().cars[0].items.length") == 5)
    a.page.locator(f"#emApp [data-emact='cdel:{cid}|{iid}']").click(); a.wait(60); check("remove one", a.js("em().cars[0].items.length") == 4)
    a.go("pets"); a.tap("Add pet plan"); a.fill("n", "Biscuit (TEST)"); a.pick("kind", "Dog"); a.fill("care", "vet card on the fridge"); a.tap("Save pet plan"); ptid = a.js("em().pets[0].id")
    check("a pet plan: review needed until it is reviewed", "Biscuit (TEST)" in a.text() and "Review needed" in a.text()); a.go("pet", ptid); a.tap("Mark reviewed"); a.go("pets"); check("...reviewed", "Reviewed" in a.text())
    a.go("docs"); a.tap("Add reference"); a.fill("n", "Home insurance policy (TEST)"); a.fill("where", "the fire safe (TEST)"); a.tap("Save reference")
    check("a document reference: only its name and where it is kept, nothing uploaded", "the fire safe (TEST)" in a.text() and a.js("document.querySelectorAll('#emApp input[type=file]').length") == 0)
    a.go("meds"); a.tap("Add reference"); t = a.text(); check("medical references: labels only, it asks for no health details", "Don’t type conditions, medicines or doses" in t, t[:400])
    a.fill("n", "insurance card (TEST)"); a.fill("where", "wallet, front pocket"); a.tap("Save reference"); check("...saved", "insurance card (TEST)" in a.text()); a.close()

def reminders(b, base):
    print("\n[reminders and the phone's calendar]"); a = Em(b, base); stock(a); a.go("reminders")
    a.tap("Add reminder"); check("a reminder needs words", "Type what to review first" in a.toast(), a.toast())
    a.fill("t", "Test the flashlights (TEST)"); a.tap("Add reminder"); check("...and a day", "Pick the day" in a.toast())
    a.fill("d", "2027-01-05"); a.tap("Add reminder"); check("added, and it says the phone reminds you only with reminders on", a.js("em().rems.length") == 3 and "reminders" in a.toast().lower(), a.toast())
    R = a.js("reminderList().map(r => [r.key, new Date(r.at).getHours(), r.title])")
    check("the phone's reminders: each review day at 9 in the morning", R and all(k.startswith("em:") and h == 9 for k, h, _ in R) and any("Test the flashlights" in t for *_, t in R) and any("Water (TEST)" in t for *_, t in R), R[:5])
    check("...a finished reminder rings no more", not any("Swap the water" in t for *_, t in R))
    rid = a.js("em().rems.find(r => r.t.startsWith('Test the')).id"); a.page.locator(f"#emApp [data-emact='rdone:{rid}']").click(); a.wait(60); check("Mark done", a.js(f"em().rems.find(r => r.id === '{rid}').done") is True)
    check("Emergency Hub reminders are looked for 45 days ahead", "MODE === \"emergency\" ? 45" in io.open(ROOT + "/app.js", encoding="utf8").read())
    with a.page.expect_download() as dl: a.tap("Put review days in my phone’s calendar")
    s = io.open(dl.value.path(), encoding="utf8").read(); check("the calendar file: every review day, and nothing private", s.count("BEGIN:VEVENT") >= 4 and "Water (TEST)" in s and not any(p in s for p in PRIVATE if p != "Sam (TEST)"), s[:300])
    a.go("home"); check("the calendar on the More page lists review days", a.js("bxCollect('emergency', '2026-12-01', '2027-01-31').some(x => /Water/.test(x.title))")); a.close()

def summary(b, base):
    print("\n[the offline copy]"); a = Em(b, base); stock(a); s = a.js("emSummary()")
    check("the copy: every task, plan names, supply counts", all(x in s for x in ["Write down household contact numbers", "[x] Write down household contact numbers", "[ ] Pick an out-of-area contact", "Household communication plan (TEST): next review Dec 28, 2026", "Water (TEST) (Home): 4 of 12 gallons", "Family van (TEST): 2 of 4 checked"]), s[:600])
    check("...and never a private note: contacts, check-ins, names, places, documents, medical, plan notes", not [p for p in PRIVATE if p in s], [p for p in PRIVATE if p in s])
    check("...it says 911 and what it left out", "call 911 from your phone" in s and "LEFT OUT ON PURPOSE" in s and "not a safety rating" in s)
    a.go("offline"); a.tap("See it first"); check("See it first: the same words in a popup", "Your offline copy" in a.text() and "Water (TEST)" in a.text() and "Aunt Rosa" not in a.text()); a.js("emPop(null)")
    check("on the web it prints (print or save as PDF)", "Print or save as PDF" in a.text())
    with a.page.expect_download() as dl: a.tap("Save as a text file")
    check("Save as a text file: the same copy", io.open(dl.value.path(), encoding="utf8").read() == s)
    a.tap("Share it"); a.wait(150); clip = a.js("navigator.clipboard.readText()")
    check("Share it (no share sheet here): copied, with nothing private", "Copied" in a.toast() and "Water (TEST)" in clip and not [p for p in PRIVATE if p in clip], a.toast()); a.close()

def play(b, base):
    print("\n[the Google Play app]"); a = Em(b, base, play=True); stock(a); a.go("more"); t = a.text()
    check("no Medical references in More", "Medical" not in t, t[:400])
    check("...or in the menu", not a.js("[...document.querySelectorAll('#emApp nav button')].some(b => /Medical/.test(b.innerText))"))
    a.go("meds"); check("...and its page can't be opened", a.at() == "home", a.at()); a.go("edit", "med"); check("...nor its form", a.at() == "home", a.at())
    a.go("search", "insurance card"); check("...and search never shows one", "insurance card (TEST)" not in a.text() and "Medical" not in a.text(), a.text()[:300])
    a.go("home"); check("...not on the overview", "Medical" not in a.text())
    a.go("offline"); t = a.text(); check("no print screen in the Play app: Save as PDF instead", "Save as PDF" in t and "Print" not in t, t[:400])
    with a.page.expect_download() as dl: a.tap("Save as PDF", exact=True)
    check("...it makes the PDF itself", dl.value.suggested_filename.endswith(".pdf") and io.open(dl.value.path(), "rb").read(5) == b"%PDF-"); a.close()

def ask(b, base):
    print("\n[Ask]"); a = Em(b, base); stock(a); a.go("ask"); check("with the AI helper off it says so", "The AI helper is off" in a.text())
    a.js("localStorage.setItem(AI_KEY, 'test-only-passphrase-x7')"); a.go("ask"); a.fill("ask", "What is still open on my checklist?"); a.tap("Ask", exact=True); a.page.wait_for_function("!ASK_BUSY"); a.wait(100)
    q = next((x for x in a.relay if x.get("task") == "ask"), {}); s = json.dumps(q, ensure_ascii=False)
    check("Ask sends the checklist, supply counts and plan names", "Pick an out-of-area contact" in s and "Water (TEST)" in s and "Household communication plan (TEST)" in s, s[:400])
    check("...and never contacts, check-in notes, names, places, documents, medical references or plan notes", not [p for p in PRIVATE if p in s], [p for p in PRIVATE if p in s])
    check("...with the rule: never emergency advice, never “safe”, 911 if it sounds like one", "never give emergency, medical, evacuation or route instructions" in s and "call 911" in s); a.close()

def search(b, base):
    print("\n[search]"); a = Em(b, base); stock(a); a.go("search"); a.fill("q", "wat"); a.wait(80); h = a.js("[...document.querySelectorAll('#emApp main .em-hints li')].map(x => x.innerText.replace(/\\s+/g, ' '))")
    check("hints as you type: records and pages, and a line to see everything", any("Water (TEST)" in x for x in h) and any("See everything" in x for x in h), h)
    a.page.keyboard.press("Enter"); a.wait(80); check("Enter: every match", a.at() == "search:wat" and "Water (TEST)" in a.text() and "Swap the water" in a.text(), a.text()[:300])
    a.tap("Water (TEST)"); check("a match opens its own page", a.at() == "supply:s1", a.at()); a.close()

def around(b, base):
    print("\n[getting around]"); a = Em(b, base); stock(a); a.go("supplies"); a.go("supply", "s1"); a.page.go_back(); a.wait(150)
    check("the phone's own Back goes back one page", a.at() == "supplies", a.at()); a.go("offline"); a.js("emPop('summary', { v: '' })"); a.page.go_back(); a.wait(150)
    check("Back closes a popup first", a.at() == "offline" and not a.js("!!EM.pop"), a.at()); a.page.keyboard.press("Escape"); a.wait(80); check("Escape goes back too", a.at() == "supplies", a.at())
    a.ctx.set_offline(True); a.go("plans"); a.go("plan", "p1"); check("no internet: everything still opens from the phone", "Household communication plan (TEST)" in a.text()); a.ctx.set_offline(False)
    a.version = {"version": "99.0", "notes": {"99.0": ["🆘 Emergency Hub: A new thing.", "🏠 Home Hub: Not this one."]}}; a.go("home"); a.js("checkUpdate()"); a.wait(400)
    r = a.js("(() => { const e = document.getElementById('updBar'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.top, r.width, innerWidth]; })()")
    check("the green update button is across the top", r and abs(r[0]) < 1 and r[1] >= r[2] - 1, r); a.go("new"); check("What's new lists only Emergency Hub's own notes", "A new thing." in a.text() and "Not this one" not in a.text(), a.text()[:300])
    a.go("my-settings"); t = a.text(); check("Settings: words, dark, household, reminders, backup, report, idea, share, send an app, version, erase", all(x in t for x in ["Word size", "Dark screen", "Household", "Reminders on this phone", "Back up", "Report a problem", "Send an idea", "Share this app", "Send an app to someone", "Check for updates", "Erase everything"]), t[:600])
    a.tap("Biggest"); check("Biggest words in one touch", a.js("textSize()") == "max"); a.tap("Normal")
    a.page.locator("#emApp .em-sw", has_text="Dark screen").click(); a.wait(60); check("Dark screen in one touch", a.js("document.documentElement.hasAttribute('data-emdark')")); a.page.locator("#emApp .em-sw", has_text="Dark screen").click(); a.wait(40)
    a.page.wait_for_function("window.appSend"); a.go("send-app"); n = a.js("document.querySelectorAll('#emApp .em-row.app').length"); check("every one of our apps is on Send an app", n >= 17, n)
    a.js("openSettings()"); a.wait(250); t = a.page.inner_text("#sheet"); check("the engine's own Settings: no profession, no weather town", "Profession" not in t and "Weather: city" not in t, t[:300]); a.js("closeSettings()")
    check("...so no weather is ever looked up", not a.js("S.city") and not (a.hosts & {"geocoding-api.open-meteo.com", "api.open-meteo.com", "api.weather.gov"}), a.hosts)
    a.go("my-settings"); a.js("EM_ACT.erase()"); a.wait(300); a.page.click("#dataBox [data-data='erase']"); a.wait(250); ask_ = a.page.inner_text("#eraseAsk")
    check("Erase offers a copy first", "copy" in ask_.lower(), ask_[:200])
    a.page.locator("#eraseAsk button", has_text=re.compile("erase", re.I)).last.click(); a.wait(400)
    check("erased: back to the welcome, nothing left", a.js("emCount(S)") == 0 and a.at() == "welcome", [a.at(), a.js("emCount(S)")])
    if a.js("!!document.querySelector('#toast [data-undo]')"): a.page.click("#toast [data-undo]"); a.wait(250); check("Undo: it is all back", a.js("em().supplies.length") == 4 and a.at() == "home", a.at())
    a.close()
    sw = io.open(EMHUB + "/sw.js", encoding="utf8").read(); html = io.open(EMHUB + "/index.html", encoding="utf8").read(); need = re.findall(r'(?:src|href)="(\.\./dayhub/[^"]+|fonts/[^"]+)"', html)
    check("the offline worker keeps every file the page uses, its pictures and letters", all(f'"{f}"' in sw for f in need) and all(f'"{x}"' in sw for x in ("hero.jpg", "kit.jpg", "fonts/Inter-Regular.ttf", "fonts/Inter-Bold.ttf")), [f for f in need if f'"{f}"' not in sw])
    check("...and the page asks no font service or other website", "fonts.googleapis" not in html and not re.search(r'(?:src|href)="https?://', html))

# ------------------------------------------------------------ every page, every popup
PAGES = [("welcome", ""), ("home", ""), ("checklist", ""), ("contacts", ""), ("checkins", ""), ("places", ""), ("plans", ""), ("plan", "p1"), ("supplies", ""), ("supply", "s1"), ("docs", ""), ("meds", ""),
    ("weather", ""), ("pets", ""), ("pet", "pt1"), ("cars", ""), ("car", "v1"), ("offline", ""), ("reminders", ""), ("review", ""), ("my-settings", ""), ("search", "water"), ("more", ""), ("household", ""),
    ("help", ""), ("new", ""), ("send-app", ""), ("ask", ""), ("edit", "task"), ("edit", "task:T"), ("edit", "contact:c1"), ("edit", "checkin"), ("edit", "place"), ("edit", "plan:p1"), ("edit", "supply"),
    ("edit", "doc"), ("edit", "med:m1"), ("edit", "pet"), ("edit", "car:v1"), ("edit", "rem:r1"), ("edit", "person")]
POPS = [("sure", "task|T"), ("sure", "person|u1"), ("summary", "")]
TABS = {"home", "welcome"}
MEASURE = r"""o => { const W = innerWidth, bad = [], see = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('details:not([open]) > :not(summary)'); };
  const root = document.querySelector('#emApp .em-pop') || document.querySelector('#emApp main'), all = [...root.querySelectorAll('*')].filter(e => !e.closest('svg') && see(e)), nm = e => (e.className && e.className.baseVal === undefined ? e.className : e.tagName).toString().slice(0, 30) + ' "' + (e.innerText || '').replace(/\s+/g, ' ').slice(0, 30) + '"';
  if (document.documentElement.scrollWidth > W + 1) bad.push('page is ' + document.documentElement.scrollWidth + ' wide, the phone ' + W);
  for (const e of all) { const r = e.getBoundingClientRect(); if (r.right > W + 1 || r.left < -1) bad.push('off the side: ' + nm(e)); if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && !/INPUT|TEXTAREA|IMG|SELECT/.test(e.tagName) && getComputedStyle(e).display !== 'inline' && !/auto|scroll/.test(getComputedStyle(e).overflow)) bad.push('too wide for its box: ' + nm(e));
    if ([...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) { const f = parseFloat(getComputedStyle(e).fontSize); if (f < 13) bad.push('small words ' + f + ': ' + nm(e)); } }
  const B = all.filter(e => e.matches('button, a, input:not([type=file]), textarea, select, summary')); for (const b of B) { const r = b.getBoundingClientRect(); if (r.height < 44 - .6) bad.push('low button ' + Math.round(r.height) + ': ' + nm(b)); if (!((b.innerText || '').trim() || b.getAttribute('aria-label') || b.labels && b.labels.length || b.placeholder)) bad.push('no words: ' + nm(b)); }
  if (root.querySelector('a[href^="tel:"], a[href^="sms:"], a[href^="geo:"]')) bad.push('a link that calls, texts or maps');
  if (!root.matches('.em-pop')) { const h = root.querySelectorAll('h1'); if (h.length !== 1) bad.push(h.length + ' titles'); if (!o.tab && !document.querySelector('#emApp [data-emgo="back"]')) bad.push('no Back'); }
  const T = root.innerText; if (/undefined|NaN|\[object|\bnull\b|Invalid Date/.test(T)) bad.push('odd words: ' + T.match(/.{0,20}(undefined|NaN|\[object|\bnull\b|Invalid Date).{0,20}/)[0]);
  if (/\d\s*%/.test(T)) bad.push('a percent: ' + T.match(/.{0,20}\d\s*%.{0,10}/)[0]); if (/\bscore\b|\bsafety rating:/i.test(T)) bad.push('a score: ' + T.match(/.{0,20}(score|safety rating:).{0,10}/i)[0]);
  if (o.color) { const L = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, rgb = s => (s.match(/[\d.]+/g) || []).map(Number), bg = e => { while (e) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length === 3 || c[3] > .95) return c.slice(0, 3); e = e.parentElement; } return [245, 244, 242]; };
    for (const e of all) if ([...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) { const a = L(rgb(getComputedStyle(e).color).slice(0, 3)), b = L(bg(e)), c = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); if (c < 4.5) bad.push('contrast ' + c.toFixed(1) + ': ' + nm(e)); } }
  return [...new Set(bad)].slice(0, 6); }"""
SIDE = r"""() => { const s = document.querySelector('#emApp .em-side'); if (!s || getComputedStyle(s).display === 'none') return ['no side menu']; const bad = [];
  for (const b of s.querySelectorAll('button')) { const r = b.getBoundingClientRect(); if (r.height < 43.4) bad.push('low ' + b.innerText); }
  if (document.querySelector('#emApp nav.em-tabs') && getComputedStyle(document.querySelector('#emApp nav.em-tabs')).display !== 'none') bad.push('the phone bar shows too'); return bad; }"""

def pages(b, base):
    print("\n[every page]"); shot = lambda a, f: a.page.screenshot(path=f, full_page=True) if SHOTS else None
    if SHOTS: [os.makedirs(f"{SHOTS}/{d}", exist_ok=True) for d in ("bright", "dark", "biggest words", "computer")]
    for name, w, h, k in [("phone", 390, 844, ""), ("small phone", 360, 720, ""), ("biggest words", 390, 844, "max"), ("computer", 1280, 800, "pc"), ("dark", 390, 844, "dark")]:
        a = Em(b, base, width=w, height=h, phone=k != "pc", dark=k == "dark"); stock(a); tid = a.js("em().tasks[3].id")
        if k == "max": a.js("textSizeSet('max')"); a.wait(300); check(f"{name}: the page is laid out narrower, so everything is larger", a.js("innerWidth") < w - 40, a.js("innerWidth"))
        if k == "pc": check("computer: the side menu, and no phone bar", not a.js(SIDE), a.js(SIDE))
        else: check(f"{name}: the bottom bar, Home Checklist Supplies Plans More", a.js("[...document.querySelectorAll('#emApp nav.em-tabs button')].map(b => b.innerText.trim())") == ["Home", "Checklist", "Supplies", "Plans", "More"])
        n = 0; off = []; folder = {"": "bright", "dark": "dark", "max": "biggest words", "pc": "computer"}.get(k)
        for i, (p, arg) in enumerate(PAGES):
            arg = arg.replace(":T", ":" + tid)
            if p == "welcome": a.js("em().set.hi = false")
            if p == "send-app": a.page.wait_for_function("window.appSend")
            a.go(p, arg); a.wait(30); got = a.at().split(":")[0]; bad = a.js(MEASURE, {"tab": p in TABS, "color": k in ("", "dark", "max", "pc")})
            if got != p: bad = [f"opened {got}"] + bad
            if bad: off.append(f"{p} {arg}: {bad}")
            else: n += 1
            if folder and name != "small phone": shot(a, f"{SHOTS}/{folder}/{i + 1:02d}_{p}{('_' + arg.split(':')[0]) if p == 'edit' else ''}.png")
            if p == "welcome": a.js("em().set.hi = true")
        check(f"{name} ({w} wide): all {len(PAGES)} pages are clean", not off, f"{n} clean. " + " | ".join(off)); n = 0; off = []; a.go("home")
        for i, (q, v) in enumerate(POPS):
            v = v.replace("|T", "|" + tid)
            if q == "summary": a.go("offline")
            a.js(f"emPop('{q}', {{ v: {json.dumps(v)} }})"); a.wait(50); bad = a.js(MEASURE, {"tab": 1, "color": k in ("", "dark", "max", "pc")})
            if bad: off.append(f"{q}: {bad}")
            else: n += 1
            if folder and name != "small phone": shot(a, f"{SHOTS}/{folder}/pop_{i + 1:02d}_{q}.png")
            a.js("emPop(null)")
        check(f"{name}: all {len(POPS)} popups are clean", not off, f"{n} clean. " + " | ".join(off)); a.close()

def main():
    srv, base = serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for f in ([pages] if "look" in sys.argv else [first_open, checklist, people, plans_supplies, kits, reminders, summary, play, ask, search, around, pages]):
            try: f(b, base)
            except Exception as e: check(f"{f.__name__} ran to the end", False, repr(e)[:900])
        b.close()
    srv.shutdown(); check("no errors in the app's own log", not ERRORS, ERRORS[:6]); print(f"\nEMERGENCY HUB: {OK} passed, {FAIL} failed"); sys.exit(1 if FAIL else 0)

if __name__ == "__main__": main()
