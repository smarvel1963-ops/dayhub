"""
SAVE AS: test_legacy.py   LOCATION: C:/MarvelApps/dayhub/tests/test_legacy.py

LEGACY HUB (built 12/21/2026 from Scott's design package "Green & Gold"). The real app, driven like a person would:
  the first open (empty, friendly, no made-up people or money), adding, changing and deleting every kind of record, the money rules (a life insurance
  death benefit is never counted; beneficiary shares add up per asset or policy, never as one percent), the never-a-password rules, files kept on the
  phone, the lock, the packet (printed or sent by the person; nothing is ever sent by the app), reminders, Ask (what is and isn't sent), Save a copy,
  Load a copy, Erase (everything gone, no Undo that can't bring it back), the phone's Back, the update button - then every page and popup on two
  phones, at the biggest words and on a computer (nothing off the side, buttons 44 px or more, words 13 px or more, contrast 4.5 to 1, one title).

RUN:   python tests/test_legacy.py [look]     (from the dayhub folder or a worktree of it; "look" = only the pages)   Exit 0 = all passed.
       SHOTS=<folder> keeps one picture of every page and popup on a phone (made-up test entries), and the empty first Home.
"""
import base64, functools, http.server, io, json, os, re, sys, threading, urllib.parse
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace("\\", "/")      # this dayhub folder (or a worktree of it)
APPS = "C:/MarvelApps"; LEGACYHUB = APPS + "/legacyhub"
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

def picture(kind=0, w=480, h=320):                                   # a simple drawn scene (never a photo of a person): sky, hills, a lake
    from PIL import Image, ImageDraw
    sky = [(233, 220, 179), (200, 220, 230), (240, 214, 170)][kind % 3]; im = Image.new("RGB", (w, h), sky); d = ImageDraw.Draw(im)
    d.ellipse([w * .62, h * .18, w * .78, h * .42], fill=(242, 200, 112)); d.polygon([(0, h * .62), (w * .3, h * .35), (w * .55, h * .6), (w * .8, h * .4), (w, h * .6), (w, h), (0, h)], fill=(127, 159, 113))
    d.rectangle([0, h * .72, w, h], fill=(157, 180, 155)); b = io.BytesIO(); im.save(b, "PNG"); return b.getvalue()
PDF = b"%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF"

class Legacy:
    """Legacy Hub on a phone (touch) or a computer."""
    def __init__(self, b, base, width=390, height=844, at="2026-12-21T09:00:00", phone=True, start=True):
        self.ctx = b.new_context(viewport={"width": width, "height": height}, timezone_id="America/Chicago", permissions=["notifications", "clipboard-read", "clipboard-write"], accept_downloads=True,
                                 **(dict(is_mobile=True, has_touch=True, device_scale_factor=2) if phone else {}))
        self.relay = []; self.hosts = set(); self.version = {"version": "0"}; self.base = base
        self.ctx.add_init_script("try { localStorage.setItem('legacyhub.tour', 'x'); } catch (e) {} navigator.share = undefined;")
        self.ctx.route("**/*", self.net); self.page = self.ctx.new_page()
        self.page.on("pageerror", lambda e: ERRORS.append(f"pageerror: {e}"))
        self.page.on("console", lambda m: ERRORS.append(f"console: {m.text}") if m.type == "error" and "favicon" not in m.text and "ERR_" not in m.text and "net::" not in m.text else None)
        self.page.clock.install(time=at + "-06:00"); self.page.goto(base + "/legacyhub/"); self.up()
        if start: self.js("LG.f.myname = 'Pat Rivers'; LG_ACT.start()"); self.wait(150)
    def net(self, r):
        u = urllib.parse.urlsplit(r.request.url); self.hosts.add(u.netloc)
        if r.request.url.startswith(self.base) or u.scheme in ("data", "blob"):
            return r.fulfill(json=self.version) if u.path.endswith("/version.json") else r.continue_()
        if u.netloc == "script.google.com" or u.netloc.endswith("googleusercontent.com"):
            q = json.loads(r.request.post_data or "{}"); self.relay.append(q)
            return r.fulfill(json={"text": "Start with your will and where it is kept. Not legal advice."} if q.get("task") == "ask" else {"ok": True}, headers={"Access-Control-Allow-Origin": "*"})
        return r.abort()
    def up(self): self.page.wait_for_function("typeof lgRender === 'function' && LG.ok && document.querySelector('#lgApp h1')")
    def js(self, e, arg=None): return self.page.evaluate(e, arg) if arg is not None else self.page.evaluate(e)
    def wait(self, ms=60): self.page.wait_for_timeout(ms)
    def go(self, page, arg=""): self.js(f"lgGo({json.dumps(page)}, {json.dumps(arg)})"); self.wait(50)
    def text(self): return self.js("[...document.querySelectorAll('#lgApp main, #lgApp .lg-pop')].map(x => x.innerText).join(' ')").replace("\n", " ")
    def at(self): return self.js("LG.page + (LG.arg ? ':' + LG.arg : '')")
    def toast(self): return self.js("document.getElementById('toast').innerText")
    def tap(self, words, pop=False, exact=False):
        loc = self.page.locator("#lgApp " + (".lg-pop " if pop else "main ") + ":is(button, a, label.lg-btn)", has_text=re.compile("^\\s*" + re.escape(words) + "\\s*$") if exact else words).first
        loc.click(); self.wait(80)
    def fill(self, k, v):
        sel = f"#lgApp [data-lgf='{k}']"; tag = self.js(f"(document.querySelector({json.dumps(sel)}) || {{}}).tagName || ''")
        if tag == "SELECT": self.page.select_option(sel, v)
        elif self.js(f"(document.querySelector({json.dumps(sel)}) || {{}}).type") == "checkbox": self.page.set_checked(sel, bool(v))
        else: self.page.fill(sel, v)
        self.wait(25)
    def attach(self, k, name, mime, data): self.page.set_input_files(f"#lgApp input[type=file][data-lgf='{k}']", files=[{"name": name, "mimeType": mime, "buffer": data}]); self.wait(150)
    def add(self, type, fields, files=None, rid="new", save=True):
        """Open the one form for this kind of record, fill it like a person would, and Save. Returns what went wrong, or ""."""
        self.js(f"lgEdit({json.dumps(type)}, {json.dumps(rid)})"); self.wait(60)
        for k, v in fields.items(): self.fill(k, v)
        for k, (name, mime, data) in (files or {}).items(): self.attach(k, name, mime, data)
        if not save: return ""
        self.page.locator("#lgApp [data-lgact^='save:']").first.click()
        self.page.wait_for_function("LG.page !== 'edit' || !!document.querySelector('#lgApp .lg-err[role=alert]')"); self.wait(120)
        return self.js("(document.querySelector('#lgApp .lg-err[role=alert]') || {}).innerText || ''")
    def rec(self, list_, i=-1): return self.js(f"lgD().{list_}.slice({i})[0] || null")
    def idb(self): return self.js("""indexedDB.databases().then(L => !L.some(d => d.name === 'legacyhub.vault') ? { rec: 0, files: 0 } : new Promise(ok => { const r = indexedDB.open('legacyhub.vault'); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('rec')) { db.close(); return ok({ rec: 0, files: 0 }); }
        const t = db.transaction(['rec', 'files']), out = {}; t.objectStore('rec').count().onsuccess = e => out.rec = e.target.result; t.objectStore('files').count().onsuccess = e => out.files = e.target.result; t.oncomplete = () => { db.close(); ok(out); }; }; r.onerror = () => ok(null); }))""")
    def stored(self): return self.js("new Promise(ok => { lgIdb('rec', 'readonly', s => s.get('main')).then(ok, () => ok(null)); })")
    def reopen(self): self.page.reload(); self.up()
    def close(self): self.ctx.close()

# ------------------------------------------------------------ the tests
def first_open(b, base):
    print("\n[the first open]"); a = Legacy(b, base, start=False)
    check("a new phone starts with the welcome, and no tour or other popup", a.at() == "welcome" and not a.js("!!document.querySelector('.sheet:not(.hidden), dialog[open], #tourSheet, .lg-pop')"), a.at())
    t = a.text(); check("it says the records stay on the phone, never a password, and not legal advice", "It stays on this phone" in t and "Never a password" in t and "isn't legal or financial advice" in t, t[:400])
    if SHOTS: os.makedirs(SHOTS, exist_ok=True); tall_shot(a, f"{SHOTS}/01_welcome.png")
    a.fill("myname", "Pat Rivers"); a.tap("Start my legacy"); a.wait(150)
    check("Start: Home, with a hello", a.at() == "home" and "Hello, Pat" in a.text(), [a.at(), a.text()[:200]])
    t = a.text(); bad = [x for x in ["2,480,000", "2.48", "Eleanor", "Michael", "Sophia", "Ethan", "Robert", "68%"] if x in t]
    check("Home shows none of the design's sample people or money", not bad, bad)
    check("...and friendly “add your first” boxes instead", "No assets recorded yet" in t and "Add your first asset" in t and "No documents yet" in t, t[:600])
    check("...the readiness ring starts at 0%, from the person's own checklist of 14 steps", "0%" in t and a.js("lgD().checks.length") == 14 and a.js("lgChecklist().p") == 0)
    check("...the four Quick Actions from the design", all(x in t for x in ["Add Beneficiaries", "Upload Document", "Confirm Access", "Add a Wish"]))
    check("...and the four tabs: Home, Family, Records, More", a.js("[...document.querySelectorAll('#lgApp .lg-tabs button')].map(b => b.innerText.trim())") == ["Home", "Family", "Records", "More"])
    tall_shot(a, f"{SHOTS}/02_home_new_phone.png")
    for p in ["family", "story", "memories", "assets", "bens", "docs", "digital", "letters", "trusted"]:
        a.go(p); t = a.text()
        if not re.search(r"(Add|Write|Start|Choose) (your|a) ", t): check(f"{p}: an empty page tells you how to start", False, t[:300])
    check("every empty page says how to start", True)
    a.reopen(); check("opened again: Home, not the welcome", a.at() == "home" and a.js("lgD().me.n") == "Pat Rivers")
    check("the records are only in this phone's own store (not the app's saved settings, not the backup)", "Pat Rivers" not in a.js("JSON.stringify(backupData())") and a.js("!!localStorage.getItem('legacyhub.v1') ? !localStorage.getItem('legacyhub.v1').includes('Pat Rivers') : true"))
    a.close()

def family(b, base):
    print("\n[family, story and memories]"); a = Legacy(b, base)
    check("a family member: saved", a.add("person", {"n": "June Rivers", "rel": "Mother", "gen": "3", "born": "1950-04-02", "tel": "501-555-0101"}, {"pic": ("june.png", "image/png", picture(1))}) == "" and a.rec("people")["n"] == "June Rivers")
    p = a.rec("people"); check("...its picture is on the phone, with a small copy for the tree", p["pic"] and p["th"].startswith("data:image/jpeg") and a.idb()["files"] == 1, p)
    a.go("family"); t = a.text(); check("the tree shows her in the Parents row", "June Rivers" in t and "Parents" in t, t[:400])
    a.go("person", p["id"]); check("her page: call, email and message buttons only for what was typed", a.js("!!document.querySelector('#lgApp a[href^=\"tel:\"]')") and not a.js("!!document.querySelector('#lgApp a[href^=\"mailto:\"]')"))
    check("a milestone about her", a.add("event", {"t": "Moved to Conway", "d": "1975-06-01", "who": p["id"]}) == "" and a.rec("events")["who"] == p["id"])
    a.add("person", {"n": "June Rivers"}, rid=p["id"]); check("editing keeps her picture", a.rec("people")["pic"] == p["pic"])
    a.js(f"lgDelete('person', '{p['id']}')"); a.wait(200)
    check("deleting her takes her picture off the phone and leaves the milestone, with nobody named", not a.js("lgD().people.length") and a.idb()["files"] == 0 and a.rec("events")["who"] == "", a.idb())
    check("a life story chapter, typed", a.add("chapter", {"t": "Childhood", "from": "1960", "to": "1972", "text": "We grew up by the river."}) == "")
    c = a.rec("chapters"); a.go("chapter", c["id"]); check("...it reads back on its own page", "We grew up by the river." in a.text())
    a.go("story"); check("...the chapter ideas leave out the one already written", "Childhood" not in a.js("[...document.querySelectorAll('#lgApp .lg-chips button')].map(b => b.innerText).join('|')"))
    why = a.add("chapter", {"t": "School", "text": "My locker combination was 12-34-56 and the password is Tiger123!"})
    check("a chapter with a password in it is refused, and says why", "password" in why.lower() and a.js("lgD().chapters.length") == 1, why)
    a.js("LG_ACT.cancel()"); a.go("memories")
    a.page.set_input_files("#lgApp input[data-lgmulti]", files=[{"name": "lake_trip.png", "mimeType": "image/png", "buffer": picture(0)}, {"name": "garden.png", "mimeType": "image/png", "buffer": picture(2)}])
    a.page.wait_for_function("lgD().mems.length === 2"); a.wait(200)
    check("two photos at once: both added, named from their files", sorted(m["t"] for m in a.js("lgD().mems")) == ["garden", "lake trip"], a.js("lgD().mems.map(m => m.t)"))
    m = a.rec("mems", 0); a.go("mem", m["id"]); a.tap("Make a favorite"); a.tap("Show on Home")
    check("favorite and Show on Home", a.js(f"lgD().mems.find(x => x.id === '{m['id']}').fav") and a.js("lgD().set.hero") == m["id"])
    a.go("home"); check("Home shows that photo", a.js("!!document.querySelector('#lgApp .lg-hero img')"))
    check("a new album from the memory's form", a.add("mem", {"album": "new", "newalbum": "Summers", "t": "lake trip"}, rid=m["id"]) == "" and a.js("lgD().albums.map(a => a.t)") == ["Summers"])
    a.go("memories"); a.js(f"LG_ACT.ftab('al:{a.js('lgD().albums[0].id')}')"); check("the album chip shows only its memories", a.js("document.querySelectorAll('#lgApp .lg-grid button').length") == 1)
    a.js(f"lgDelete('mem', '{m['id']}')"); a.wait(200); check("deleting a memory takes its file and takes it off Home", a.js("lgD().mems.length") == 1 and a.js("lgD().set.hero") == "" and a.idb()["files"] == 1)
    a.close()

def money(b, base):
    print("\n[assets, debts and beneficiaries]"); a = Legacy(b, base)
    check("an asset: the home, $350,000", a.add("asset", {"n": "Our home", "type": "home", "value": "350,000", "where": "12 Oak St"}) == "")
    a.add("asset", {"n": "Retirement account", "type": "retire", "value": "$120,000.50", "ref": "4417"})
    why = a.add("asset", {"n": "Savings", "type": "bank", "value": "8000", "ref": "123456789012"})
    check("a full account number is refused: only the last 4", "last 4" in why or "long number" in why.lower(), why); a.fill("ref", "9012"); a.page.locator("#lgApp [data-lgact^='save:']").click(); a.wait(250)
    check("...with only the last 4 it saves, and keeps only those", a.rec("assets")["ref"] == "9012")
    a.add("asset", {"n": "Life insurance", "type": "insurance"}, save=False)
    check("life insurance asks for the death benefit and the cash value apart", a.js("document.querySelectorAll('#lgApp [data-lgf=value], #lgApp [data-lgf=cash]').length") == 2 and "never counted as an asset today" in a.text())
    a.fill("value", "500000"); a.fill("cash", "10000"); a.page.locator("#lgApp [data-lgact^='save:']").click(); a.wait(250)
    T = a.js("lgTotals()"); check("the total counts the insurance cash value, never the $500,000 death benefit", T["assets"] == 488000.5 and T["dead"] == 500000, T)
    a.add("debt", {"n": "Mortgage", "type": "mortgage", "value": "100000"}); T = a.js("lgTotals()")
    check("a debt: the estimated net is assets less debts", T["debts"] == 100000 and T["net"] == 388000.5, T)
    a.go("assets"); t = a.text(); check("Assets shows $488,001, the debt, and that the death benefit isn't counted", "$488,001" in t and "$100,000" in t and "not counted" in t, t[:800])
    a.go("home"); t = a.text(); check("Home: Total Assets from the person's own entries", "$488,001" in t and "death benefits aren't counted" in t, t[:600])
    a.go("assets"); a.js("LG_ACT.hide()"); t = a.text(); check("Hide money amounts", "$488,001" not in t and "• • •" in t); a.js("LG_ACT.hide()")
    ids = a.js("Object.fromEntries(lgD().assets.map(x => [x.n, x.id]))")
    a.add("ben", {"asset": ids["Our home"], "who": "Sam Rivers", "role": "prim", "share": "50"}); a.add("ben", {"asset": ids["Our home"], "who": "Lee Rivers", "role": "prim", "share": "50"})
    a.add("ben", {"asset": ids["Retirement account"], "who": "Sam Rivers", "role": "prim", "share": "60"})
    G = {g["name"]: g for g in a.js("lgBenGroups()")}
    check("beneficiary shares are added up per asset: the home 100%, the retirement account 60%", G["Our home"]["prim"] == 100 and G["Our home"]["okP"] and G["Retirement account"]["prim"] == 60 and not G["Retirement account"]["okP"], {k: v["prim"] for k, v in G.items()})
    a.go("bens"); t = a.text()
    check("...the page says so for each one, and never shows one combined percent", "Primary shares add to 100%" in t and "add to 60%, not 100%" in t and "160%" not in t and "210%" not in t, t[:900])
    check("...and says the company's own form decides", "beneficiary form you signed with each company decides" in t)
    why = a.add("ben", {"asset": ids["Our home"], "who": "Kim", "share": "150"}); check("a share over 100 is refused", "0 to 100" in why, why); a.js("LG_ACT.cancel()")
    a.go("bens"); a.page.locator("#lgApp [data-lgact^='benok:']").first.click(); a.wait(100)
    check("I confirmed these with the company: marked", any(x["ok"] for x in a.js("lgD().bens")))
    a.js(f"lgDelete('asset', '{ids['Retirement account']}')"); a.wait(100)
    check("deleting an asset keeps its beneficiary records, under the asset's name", any(g["name"] == "Retirement account" and g["key"].startswith("l:") for g in a.js("lgBenGroups()")), a.js("lgBenGroups().map(g => g.key)"))
    s = json.dumps(a.stored()); check("the amounts are kept on this phone", "350000" in s and "Sam Rivers" in s)
    check("...and never in the app's backup", not re.search(r"350000|Sam Rivers|Our home", json.dumps(a.js("backupData()"))))
    a.close()

def secrets(b, base):
    print("\n[never a password]"); a = Legacy(b, base)
    for txt in ["password is Tiger123!", "my PIN: 4821", "recovery code: 7731-4402-9921", "Sunflower!2024x", "SSN 123-45-6789", "backup codes 88291044"]:
        why = a.add("digital", {"s": "Email", "how": txt})
        check(f"Digital Legacy refuses “{txt}”", why and a.js("lgD().digital.length") == 0, why); a.js("LG_ACT.cancel()")
    a.js("lgEdit('digital', 'new')"); a.page.fill("#lgApp [data-lgf='how']", "the password is Hunter2!"); a.wait(80)
    check("...it warns while you type, before Save", a.js("!document.getElementById('lgLive').hidden") and "password" in a.js("document.getElementById('lgLive').innerText").lower())
    a.js("LG_ACT.cancel()")
    why = a.add("digital", {"s": "Mail service", "kind": "email", "hint": "alex.rivers@mailplus.com", "todo": "close", "how": "Download the photos first, then close it.", "rec": "The password is in my password manager; Sam knows how to open it."})
    d = a.rec("digital"); check("allowed: where the password is kept, and instructions", why == "" and d, why)
    check("the account name is kept masked: only the start", d and d["hint"] == "ale*****@mailplus.com", d and d["hint"])
    check("...the full name is nowhere on the phone", "alex.rivers" not in json.dumps(a.stored()))
    a.js("lgEdit('digital', 'new')"); a.page.fill("#lgApp [data-lgf='hint']", "carlos.r@web.net"); a.wait(60)
    check("...it shows what will be kept as you type", "car*****@web.net" in a.js("document.getElementById('lgMaskSay').innerText")); a.js("LG_ACT.cancel()")
    why = a.add("note", {"t": "For the lawyer", "text": "PIN 5512"}); check("private notes refuse a PIN too", why != "", why); a.js("LG_ACT.cancel()")
    why = a.add("doc", {"t": "Passport", "note": "number 912345678"}); check("documents refuse ID numbers", why != "", why); a.js("LG_ACT.cancel()")
    check("a phone number with dashes and a date are fine", a.add("trusted", {"n": "Sam Rivers", "tel": "501-555-0199"}) == "" and a.add("check", {"t": "Call the bank on 2027-01-04"}) == "")
    a.go("wish", "funeral"); a.page.fill("#lg_wish", "Small service. Safe combination 4829105 is with Sam."); a.js("LG_ACT.wish('funeral')"); a.wait(100)
    check("final wishes refuse a long number too", a.js("lgD().wishes.funeral.text") == "" and a.at() == "wish:funeral")
    a.close()

def papers(b, base):
    print("\n[documents, wishes, letters, trusted access, checklist]"); a = Legacy(b, base)
    why = a.add("doc", {"t": "My will", "cat": "wills", "where": "Fireproof box, hall closet", "due": "2026-12-25", "exp": ""}, {"file": ("will.pdf", "application/pdf", PDF)})
    d = a.rec("docs"); check("a document with its PDF: saved, the file on the phone", why == "" and d["file"] and a.idb()["files"] == 1, why)
    a.go("home"); t = a.text(); check("Home's Document Review shows it (its review is in 4 days)", "My will" in t and "Review by" in t, t[:700])
    check("the bell has a dot, and What needs a look lists it", a.js("!!document.querySelector('#lgApp .lg-dot')") and any("My will" in x["t"] for x in a.js("lgAlerts()")))
    a.go("doc", d["id"]); a.tap("I reviewed it today"); check("I reviewed it today: next review a year out", a.rec("docs")["due"] == "2027-12-21" and a.rec("docs")["rev"] == "2026-12-21", a.rec("docs"))
    a.add("doc", {"t": "Passport", "cat": "id", "exp": "2027-01-10"}); A = [x["t"] for x in a.js("lgAlerts()")]
    check("a document that expires within 60 days shows as Expires", any(x.startswith("Expires: Passport") for x in A), A)
    a.go("docs"); a.js("LG_ACT.ftab('dc:id')"); check("the category chips filter", a.js("document.querySelectorAll('#lgApp main .lg-rows li').length") == 1)
    a.js(f"lgDelete('doc', '{d['id']}')"); a.wait(200); check("deleting a document deletes its file", a.idb()["files"] == 0)
    a.go("wishes"); t = a.text(); check("Final Wishes says plainly: not legally binding", "not legally binding" in t and "doesn't create legal directives" in t, t[:600])
    a.go("wish", "music"); a.page.fill("#lg_wish", "Play Amazing Grace."); a.page.set_checked("#lgApp [data-lgf='wdone']", True); a.wait(30); a.js("LG_ACT.wish('music')"); a.wait(150)
    check("a wish: saved, finished, and the ring moves", a.js("lgD().wishes.music.done") and a.js("lgD().wishes.music.text") == "Play Amazing Grace.")
    a.go("wishes"); check("...17% of the 6 parts", "17%" in a.text())
    a.add("letter", {"t": "To my grandchildren", "to": "Ethan and Mia", "text": "Be kind.", "when": "after", "st": "done"})
    l = a.rec("letters"); check("a letter: saved as finished, with the day", l["kind"] == "letter" and l["st"] == "done" and l["stored"] == "2026-12-21", l)
    a.go("letters"); t = a.text(); check("Letters says it never sends them, and automatic giving isn't built", "never sends these on its own" in t and "isn't part of Legacy Hub yet" in t)
    a.js("lgEdit('letter', 'new', 'kind=video')"); a.wait(60); a.fill("t", "Birthday message"); a.fill("to", "Mia")
    a.page.locator("#lgApp [data-lgact^='save:']").click(); a.wait(200); check("a video letter needs its video first", "video first" in a.text().lower()); a.js("LG_ACT.cancel()")
    a.add("trusted", {"n": "Sam Rivers", "rel": "Son", "mail": "sam@example.com"}); t0 = a.rec("trusted")
    check("a trusted contact: what they'd see starts as Family and Wishes", t0["secs"] == ["family", "wishes"], t0)
    a.go("trusted"); t = a.text(); check("Trusted Access: “Listed: nothing shared”, and listing shares nothing", "Listed: nothing shared" in t and "Listing someone here shares nothing" in t, t[:500])
    a.page.locator(f"#lgApp [data-lgact='rmsec:{t0['id']}|docs']").click(); a.wait(80)
    check("touching a section adds it, and the change is logged", "docs" in a.rec("trusted")["secs"] and "Added" in a.js("lgD().log.slice(-1)[0].t"))
    a.page.locator(f"#lgApp [data-lgact='revoke:{t0['id']}']").click(); a.wait(80)
    check("Take away everything: nothing ticked, still listed, logged", a.rec("trusted")["secs"] == [] and "took away everything" in a.js("lgD().log.slice(-1)[0].t"))
    a.go("checklist"); n0 = a.js("lgChecklist().done"); a.page.locator("#lgApp .lg-tick").first.click(); a.wait(80)
    check("ticking a checklist step", a.js("lgChecklist().done") == n0 + 1)
    a.add("check", {"t": "Meet the lawyer", "g": "people", "due": "2026-12-28"}); check("a step of my own with a date", a.rec("checks")["t"] == "Meet the lawyer")
    R = a.js("reminderList()"); keys = [r["key"] for r in R]
    check("reminders come from the phone at 9 AM for my own dates", any(k.startswith("lgc:") for k in keys) and any(k.startswith("lge:") for k in keys), keys)
    a.js("LG_ACT.remind()"); check("...and stop when Review reminders is off", a.js("reminderList()") == [])
    a.close()

def packet(b, base):
    print("\n[the packet: printed or sent by the person]"); a = Legacy(b, base)
    a.add("asset", {"n": "Our home", "value": "350000"}); a.add("asset", {"n": "Life insurance", "type": "insurance", "value": "500000"}); a.go("wish", "funeral"); a.page.fill("#lg_wish", "A small service."); a.js("LG_ACT.wish('funeral')"); a.wait(120)
    a.add("trusted", {"n": "Sam Rivers"}); a.go("packet")
    check("the packet starts with no money in it", not a.js("LG.f.pk_assets") and not a.js("LG.f.pk_bens") and a.js("LG.f.pk_wishes"))
    a.page.set_checked("#lgApp [data-lgf='pk_assets']", True); a.wait(80); a.js("LG_ACT.pkt()"); a.wait(80)
    check("ticking Assets asks first: anyone who sees it can read the money", a.js("LG.pop && LG.pop.k") == "pktmoney")
    a.js("LG_ACT.pktok()"); a.js("window.print = () => { window.__printed = document.getElementById('lgPrint').innerText; }; 0"); a.js("LG_ACT.pkt()"); a.wait(200)
    p = a.js("window.__printed || ''"); check("Print or save as PDF: the packet, with the wish, the home, and the death benefit not counted", "A small service." in p and "Our home" in p and "not counted as an asset today" in p and "not a legal document" in p, p[:600])
    check("...the estimated assets leave the death benefit out", "Estimated assets $350,000" in p, p[-300:])
    sent = [x for x in a.relay if re.search(r"small service|Our home|500000", json.dumps(x))]; check("nothing of the packet was sent anywhere", not sent, sent[:1])
    a.js(f"LG_ACT.pktfor('{a.rec('trusted')['id']}')"); a.wait(80); check("Make a packet for Sam: ticks what Sam would see", a.js("LG.f.pk_wishes && LG.f.pk_family && !LG.f.pk_assets") and a.js("LG.f.pkfor") == "Sam Rivers")
    a.close()

def lock(b, base):
    print("\n[the lock]"); a = Legacy(b, base); a.add("asset", {"n": "Our home", "value": "350000"}); a.add("letter", {"t": "To Sam", "to": "Sam", "text": "Hi"})
    a.go("settings"); a.page.locator("#lgApp [data-lgact='pop:code']").click(); a.wait(80); a.fill("code1", "2468"); a.fill("code2", "2468"); a.js("LG_ACT.setcode()"); a.wait(100)
    check("a lock code: on, kept scrambled", a.js("lgD().set.code").startswith("h") and "2468" not in json.dumps(a.stored()))
    a.js("LG_ACT.lock()"); a.go("assets"); check("locked: Assets asks for the code", a.js("!!document.querySelector('#lgApp .lg-p-lock')") and "$350,000" not in a.text())
    a.go("home"); check("...Home's Total Assets says Locked", "Locked" in a.text() and "$350,000" not in a.text())
    a.go("search"); a.page.fill("#lg_q", "our"); a.wait(80); check("...search hints hide private records", "Our home" not in a.text())
    a.page.fill("#lg_q", "to sam"); a.wait(80); check("...and letters", "To Sam" not in a.text())
    a.js("lgExport()"); a.wait(100); check("...Save a copy asks for the code first", a.at() == "lock")
    a.go("settings"); a.js("LG_ACT.setcode()"); check("...a new code can't be set while locked", a.at() == "lock")
    a.go("assets"); a.fill("code", "1111"); a.js("LG_ACT.unlock()"); check("the wrong code: still locked", "That code isn't right" in a.text())
    a.fill("code", "2468"); a.js("LG_ACT.unlock()"); a.wait(60); check("the right code: open", "$350,000" in a.text())
    a.js("LG_ACT.nocode()"); check("the lock can be turned off once open", a.js("lgD().set.code") == "")
    a.close()

def ask(b, base):
    print("\n[Ask: what is and isn't sent]"); a = Legacy(b, base)
    a.add("asset", {"n": "Our home", "value": "350000"}); ids = a.js("lgD().assets[0].id"); a.add("ben", {"asset": ids, "who": "Sam Rivers", "share": "100"})
    a.add("digital", {"s": "Mail service", "hint": "alex.rivers@mailplus.com"}); a.add("note", {"t": "Lawyer", "text": "Ask about the trust for Mia"}); a.add("chapter", {"t": "Childhood", "text": "We grew up by the river."})
    a.go("assistant"); a.page.fill("#lg_ask", "What should I add next?"); a.js("LG_ACT.ask()"); a.wait(100)
    check("with the AI helper off it says so", a.js("LG.pop && LG.pop.k") == "noai" and "isn't on yet" in a.text()); a.js("lgPop(null)")
    a.js("localStorage.setItem(AI_KEY, 'test-only-passphrase-x7')"); a.page.fill("#lg_ask", "What should I add next?"); a.js("LG_ACT.ask()"); a.page.wait_for_function("LG.busy === ''"); a.wait(100)
    q = next((x for x in a.relay if x.get("task") == "ask"), {}); s = json.dumps(q)
    check("Ask sends the counts and the checklist", "assetsRecorded" in s and "checklistDone" in s, s[:300])
    check("...never the money, the beneficiary, the account, the notes or the story", not re.search(r"350000|350,000|Sam Rivers|alex|mailplus|trust for Mia|grew up by the river", s), s[:600])
    check("...with the rule: not a lawyer, never passwords", "not a lawyer" in s and "Never ask for, repeat or store passwords" in s)
    check("the answer shows", "Start with your will" in a.text())
    a.relay.clear(); a.page.locator("#lgApp [data-lgact='pop:pick']").click(); a.wait(80); a.page.locator(f"#lgApp .lg-pop [data-lgact='pick:a:{ids}']").click(); a.wait(80)
    check("choosing one item shows it before it goes", "Sending with your next question" in a.text() and "Asset: Our home" in a.text())
    a.page.fill("#lg_ask", "Is this listed right?"); a.js("LG_ACT.ask()"); a.page.wait_for_function("LG.busy === ''"); a.wait(100); s = json.dumps(next((x for x in a.relay if x.get("task") == "ask"), {}))
    check("...that one item goes, and nothing else", "Our home" in s and "Sam Rivers" not in s and "mailplus" not in s, s[:500])
    check("...only once: the next question goes without it", a.js("LG.send") is None)
    a.page.fill("#lg_ask", "my password is Tiger123!"); a.js("LG_ACT.ask()"); a.wait(80); check("a question with a password in it isn't sent", "password" in a.text().lower() and len([x for x in a.relay if x.get("task") == "ask"]) == 1)
    a.close()

def copy_and_erase(b, base):
    print("\n[Save a copy, Load a copy, Erase]"); a = Legacy(b, base)
    a.add("asset", {"n": "Our home", "value": "350000"}); a.add("doc", {"t": "My will"}, {"file": ("will.pdf", "application/pdf", PDF)}); a.go("privacy")
    with a.page.expect_download() as dl: a.tap("Save a copy", exact=True)
    f = dl.value; path = f.path(); j = json.loads(io.open(path, encoding="utf-8").read())
    check("Save a copy: one file with the records and the PDF", f.suggested_filename == "legacy-hub-copy-2026-12-21.json" and j["app"] == "legacyhub" and j["legacy"]["assets"][0]["n"] == "Our home" and len(j["files"]) == 1, f.suggested_filename)
    a.go("privacy"); a.tap("Erase everything", exact=True); check("Erase asks first, offers a copy, and says it can't be undone", a.js("LG.pop && LG.pop.k") == "erase" and "Save a copy first" in a.text() and "can't be undone" in a.text())
    a.tap("Erase now", pop=True); a.wait(600)
    check("erased: the welcome, and the phone's store is empty (records and files)", a.at() == "welcome" and a.idb() in ({"rec": 0, "files": 0}, None), [a.at(), a.idb()])
    check("...no Undo that couldn't bring them back", not a.js("!!document.querySelector('#toast [data-undo], #toast button')"), a.toast())
    a.reopen(); check("opened again: still empty", a.at() == "welcome" and not a.js("lgD().assets.length"))
    a.js("LG.f.myname = ''; LG_ACT.start()"); a.wait(100); a.go("privacy")
    a.page.set_input_files("#lgImport", files=[{"name": "copy.json", "mimeType": "application/json", "buffer": json.dumps(j).encode()}]); a.page.wait_for_function("lgD().assets.length === 1"); a.wait(200)
    check("Load a copy: the records and the PDF are back", a.rec("assets")["n"] == "Our home" and a.idb()["files"] == 1 and a.at() == "home")
    a.go("privacy"); a.page.set_input_files("#lgImport", files=[{"name": "x.json", "mimeType": "application/json", "buffer": b'{"app":"dayhub"}'}]); a.wait(150)
    check("a file that isn't a Legacy Hub copy is refused", "isn't a Legacy Hub copy" in a.toast() and a.rec("assets")["n"] == "Our home")
    a.js("openSettings()"); a.wait(250); a.js("ERASE_ARMED = 0"); a.page.click("#dataBox [data-data='erase']"); a.wait(250); ask_ = a.page.inner_text("#eraseAsk")
    check("the engine's own Erase (in All settings) offers a copy first too", "copy" in ask_.lower(), ask_[:200])
    a.page.locator("#eraseAsk button", has_text=re.compile("erase", re.I)).last.click(); a.wait(500)
    check("...and empties Legacy Hub's store as well", a.idb() in ({"rec": 0, "files": 0}, None) and a.at() == "welcome", a.idb())
    a.close()

def around(b, base):
    print("\n[getting around]"); a = Legacy(b, base); a.go("records"); a.go("assets"); a.page.go_back(); a.wait(150)
    check("the phone's own Back goes back one page", a.at() == "records", a.at())
    a.go("assets"); a.js("lgPop('erase')"); a.page.go_back(); a.wait(150); check("Back closes a popup first", a.at() == "assets" and not a.js("!!LG.pop"), a.at())
    a.page.keyboard.press("Escape"); a.wait(120); check("Escape goes back too", a.at() == "records", a.at())
    a.js("lgEdit('asset', 'new')"); a.fill("n", "Half typed"); a.js("lgRender()"); check("a half-typed box is never emptied", a.page.input_value("#lgApp [data-lgf='n']") == "Half typed")
    a.js("LG_ACT.cancel()"); a.version = {"version": "99.0", "notes": {"99.0": ["🌿 Legacy Hub: A new thing."]}}; a.go("home"); a.js("checkUpdate()"); a.wait(400)
    r = a.js("(() => { const e = document.getElementById('updBar'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.top, r.width, innerWidth]; })()")
    check("the green update button is across the top", r and abs(r[0]) < 1 and r[1] >= r[2] - 1, r)
    a.go("more"); t = a.text(); check("More: share, the list of our apps, version, Check for updates, Report a problem, Send an idea", all(x in t for x in ["Share Legacy Hub", "Version", "Check for updates", "Report a problem", "Send an idea", "Calendar", "Notes", "Calculator"]), t[:800])
    a.page.wait_for_function("window.appSend"); a.wait(200); check("...the Send an app list is there", a.js("!!document.querySelector('#lgApp [data-appsend] [data-asopen], #lgApp [data-appsend] button')"))
    a.go("settings"); a.page.locator("#lgApp [data-lgact='size:max']").click(); a.wait(200); check("Biggest words in one touch", a.js("textSize()") == "max"); a.page.locator("#lgApp [data-lgact='size:']").click(); a.wait(100)
    a.page.locator("#lgApp [data-lgact^='contrast:']").click(); check("Stronger contrast", a.js("'lghi' in document.documentElement.dataset")); a.page.locator("#lgApp [data-lgact^='contrast:']").click()
    a.go("membership"); t = a.text(); check("Membership: no prices, no trial, no Pro", not re.search(r"\$\s*\d|trial|\bpro\b|per month|/mo\b|subscribe", t, re.I) and "aren't set yet" in t, t[:300])
    a.js("openSettings()"); a.wait(250); t = a.page.inner_text("#sheet"); check("the engine's own Settings: no Profession or card list", "Profession" not in t and "Cards —" not in t, t[:300]); a.js("closeSettings()")
    check("no other website was asked for anything (the fonts and our own relay aside)", not [h for h in a.hosts if h and "127.0.0.1" not in h and "fonts.g" not in h and h != "script.google.com"], a.hosts)
    sw = io.open(LEGACYHUB + "/sw.js", encoding="utf8").read(); html = io.open(LEGACYHUB + "/index.html", encoding="utf8").read(); need = re.findall(r'(?:src|href)="(\.\./dayhub/[^"]+)"', html)
    check("the offline worker keeps every file the page uses", all(f'"{f}"' in sw for f in need), [f for f in need if f'"{f}"' not in sw])
    a.close()

# ------------------------------------------------------------ every page, every popup
PAGES = [("home", ""), ("family", ""), ("story", ""), ("memories", ""), ("assets", ""), ("bens", ""), ("docs", ""), ("digital", ""), ("wishes", ""), ("letters", ""), ("trusted", ""), ("checklist", ""), ("assistant", ""), ("membership", ""), ("settings", ""),
    ("records", ""), ("person", "P"), ("chapter", "C"), ("mem", "M"), ("doc", "D"), ("wish", "funeral"), ("letter", "L"), ("packet", ""), ("alerts", ""), ("search", ""), ("more", ""), ("privacy", ""), ("help", ""), ("lock", ""), ("welcome", ""),
    ("edit", "asset:new"), ("edit", "ben:new"), ("edit", "digital:new"), ("edit", "letter:new:kind=video"), ("edit", "trusted:new"), ("edit", "mem:M"), ("edit", "chapter:C")]
NAMES = {"home": "02_overview", "family": "03_family_tree", "story": "04_my_life_story", "memories": "05_family_memories", "assets": "06_assets_and_property", "bens": "07_beneficiary_records", "docs": "08_document_vault", "digital": "09_digital_legacy",
    "wishes": "10_final_wishes", "letters": "11_letters_and_videos", "trusted": "12_trusted_access", "checklist": "13_estate_checklist", "assistant": "14_legacy_assistant", "membership": "15_membership", "settings": "16_settings"}
POPS = [("del", "asset:A"), ("noai", ""), ("pktmoney", ""), ("pick", ""), ("code", ""), ("nocode", ""), ("erase", "")]
TABS = {"home", "welcome"}
MEASURE = r"""o => { const W = innerWidth, bad = [], see = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('details:not([open]) > :not(summary)'); };
  const root = document.querySelector('#lgApp .lg-pop') || document.querySelector('#lgApp main'), all = [...root.querySelectorAll('*')].filter(e => !e.closest('svg') && see(e)), nm = e => (e.className && e.className.baseVal === undefined ? e.className : e.tagName).toString().slice(0, 30) + ' "' + (e.innerText || '').replace(/\s+/g, ' ').slice(0, 30) + '"';
  if (document.documentElement.scrollWidth > W + 1) bad.push('page is ' + document.documentElement.scrollWidth + ' wide, the phone ' + W);
  for (const e of all) { const r = e.getBoundingClientRect(); if ((r.right > W + 1 || r.left < -1) && !e.closest('.lg-chips, .lg-band, .lg-view, .lg-tl')) bad.push('off the side: ' + nm(e)); if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && !/INPUT|TEXTAREA|IMG|SELECT|VIDEO/.test(e.tagName) && getComputedStyle(e).display !== 'inline' && !/auto|scroll/.test(getComputedStyle(e).overflowX)) bad.push('too wide for its box: ' + nm(e));
    if ([...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) { const f = parseFloat(getComputedStyle(e).fontSize); if (f < 13) bad.push('small words ' + f + ': ' + nm(e)); } }
  const B = all.filter(e => e.matches('button, a, input:not([type=file]):not([type=checkbox]), textarea, select, summary, label.lg-btn')); for (const b of B) { const r = b.getBoundingClientRect(); if (r.height < 44 - .6 && !b.closest('.lg-hints li.none')) bad.push('low button ' + Math.round(r.height) + ': ' + nm(b)); if (!((b.innerText || '').trim() || b.getAttribute('aria-label') || b.labels && b.labels.length || b.placeholder || b.closest('label'))) bad.push('no words: ' + nm(b)); }
  if (!root.matches('.lg-pop')) { const h = root.querySelectorAll('h1'); if (h.length !== 1) bad.push(h.length + ' titles'); if (!o.tab && !root.querySelector('[data-lggo="back"]')) bad.push('no Back'); }
  const T = root.innerText; if (/undefined|NaN|\[object|\bnull\b|Invalid Date/.test(T)) bad.push('odd words: ' + T.match(/.{0,20}(undefined|NaN|\[object|\bnull\b|Invalid Date).{0,20}/)[0]);
  if (o.color) { const L = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, rgb = s => (s.match(/[\d.]+/g) || []).map(Number), bg = e => { while (e) { const s = getComputedStyle(e), c = rgb(s.backgroundColor); if (s.backgroundImage && s.backgroundImage !== 'none' && !(c.length === 3 || c[3] > .95)) return null; if (c.length === 3 || c[3] > .95) return c.slice(0, 3); e = e.parentElement; } return [248, 244, 234]; };
    for (const e of all) if ([...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && !e.closest('.lg-band')) { const k = bg(e); if (!k) continue; const a = L(rgb(getComputedStyle(e).color).slice(0, 3)), b = L(k), c = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); if (c < 4.5) bad.push('contrast ' + c.toFixed(1) + ': ' + nm(e)); } }
  return [...new Set(bad)].slice(0, 6); }"""

def full(a):                                                         # a phone with one of everything (made-up test entries), for the pictures and the page checks
    a.add("me", {"n": "Pat Rivers", "born": "1952-03-14", "place": "Conway, Arkansas"}, rid="me")
    for n, rel, g, f in [("Pat Rivers", "Me", "4", 0), ("June Rivers", "Mother", "3", 1), ("Sam Rivers", "Son", "5", 2), ("Mia Rivers", "Granddaughter", "6", 0)]:
        a.add("person", {"n": n, "rel": rel, "gen": g, "tel": "501-555-0101" if n == "Sam Rivers" else ""}, {"pic": (f"{n}.png", "image/png", picture(f))} if f else None)
    a.add("event", {"t": "Our wedding", "d": "1976-06-12"}); a.add("event", {"t": "Moved to Conway", "d": "1981-08-01"})
    a.add("chapter", {"t": "Childhood", "from": "1952", "to": "1970", "text": "We grew up by the river, and every summer we fished from the old dock.\nThose were good years."}); a.add("chapter", {"t": "Career", "from": "1974", "to": "2012", "text": "Thirty-eight years at the mill."})
    a.go("memories"); a.page.set_input_files("#lgApp input[data-lgmulti]", files=[{"name": f"{t}.png", "mimeType": "image/png", "buffer": picture(i)} for i, t in enumerate(["Lake trip", "Garden", "Fishing dock", "Snow day"])]); a.page.wait_for_function("lgD().mems.length === 4"); a.wait(150)
    a.js("lgD().set.hero = lgD().mems[0].id; lgD().mems[1].fav = true; lgSave()")
    a.add("asset", {"n": "Our home", "type": "home", "value": "350000", "where": "Conway, Arkansas"}); a.add("asset", {"n": "Retirement account", "type": "retire", "value": "120000", "ref": "4417"})
    a.add("asset", {"n": "Savings", "type": "bank", "value": "18000", "ref": "9012", "st": "review"}); a.add("asset", {"n": "Life insurance", "type": "insurance", "value": "250000", "cash": "12000"}); a.add("asset", {"n": "Pickup truck", "type": "vehicle", "value": "21000"})
    a.add("debt", {"n": "Home mortgage", "type": "mortgage", "value": "64000"})
    ids = a.js("Object.fromEntries(lgD().assets.map(x => [x.n, x.id]))")
    a.add("ben", {"asset": ids["Our home"], "who": "Sam Rivers", "rel": "Son", "share": "100", "ok": True}); a.add("ben", {"asset": ids["Life insurance"], "who": "Sam Rivers", "rel": "Son", "share": "60"}); a.add("ben", {"asset": ids["Life insurance"], "who": "Mia Rivers", "rel": "Granddaughter", "share": "40"})
    a.add("ben", {"asset": ids["Retirement account"], "who": "Sam Rivers", "rel": "Son", "share": "50"})
    a.add("doc", {"t": "My will", "cat": "wills", "where": "Fireproof box, hall closet", "due": "2026-12-30"}, {"file": ("will.pdf", "application/pdf", PDF)}); a.add("doc", {"t": "Home deed", "cat": "deeds", "where": "Safe deposit box"}); a.add("doc", {"t": "Driver's license", "cat": "id", "exp": "2027-01-20"})
    a.add("digital", {"s": "Mail service", "kind": "email", "hint": "pat.rivers@mailplus.com", "todo": "close", "how": "Download the photos first, then close it.", "rec": "In my password manager; Sam knows how to open it."}); a.add("digital", {"s": "Photo cloud", "kind": "cloud", "todo": "keep"})
    for k, t in [("funeral", "A small service at the lake chapel."), ("music", "Amazing Grace.")]: a.js(f"lgD().wishes.{k}.text = {json.dumps(t)}; lgD().wishes.{k}.rev = today(); lgD().wishes.{k}.done = true")
    a.add("letter", {"t": "To my grandchildren", "to": "Mia", "text": "Be kind, and keep fishing.", "when": "after", "st": "done"})
    a.add("trusted", {"n": "Sam Rivers", "rel": "Son", "tel": "501-555-0101", "mail": "sam@example.com", "lvl": "help"})
    a.add("note", {"t": "For the lawyer", "text": "Ask about the house title."}); a.js("lgD().checks.slice(0, 5).forEach(c => c.st = 'done'); lgSave()")
    a.go("assistant"); a.js("LG.chat = [{ q: 'What should I add next?', a: 'You have no trusted contacts with Documents ticked yet. Your checklist says to record beneficiaries for each account next.', at: Date.now() }]")
    return {"P": a.js("lgD().people[1].id"), "C": a.js("lgD().chapters[0].id"), "M": a.js("lgD().mems[0].id"), "D": a.js("lgD().docs[0].id"), "L": a.js("lgD().letters[0].id"), "A": ids["Our home"]}

def tall_shot(a, f, whole=True):
    """One picture of a screen as a phone shows it. whole: the page from top to bottom, taken in a window as tall as the page, so the bottom bar sits at
    the bottom (the camera's own whole-page picture leaves anything pinned to the screen in the middle of the page). The "Saved" note is hidden."""
    if not SHOTS: return
    vw = dict(a.page.viewport_size); a.js("(t => { if (t) t.style.visibility = 'hidden'; })(document.getElementById('toast'))")
    if whole:
        h = a.js("Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)")
        a.page.set_viewport_size({"width": vw["width"], "height": min(max(int(h), vw["height"]), 8000)}); a.wait(150)
    a.page.screenshot(path=f)
    if whole: a.page.set_viewport_size(vw); a.wait(80)
    a.js("(t => { if (t) t.style.visibility = ''; })(document.getElementById('toast'))")

def pages(b, base):
    print("\n[every page]"); shot = tall_shot
    if SHOTS: os.makedirs(SHOTS, exist_ok=True)
    for name, w, h, k in [("phone", 390, 844, ""), ("small phone", 360, 720, ""), ("biggest words", 390, 844, "max"), ("computer", 1280, 800, "pc")]:
        a = Legacy(b, base, width=w, height=h, phone=k != "pc"); ids = full(a)
        if k == "max": a.js("textSizeSet('max')"); a.wait(300); check(f"{name}: the page is laid out narrower, so everything is larger", a.js("innerWidth") < w - 40, a.js("innerWidth"))
        n = 0; off = []; pic = SHOTS and name == "phone"
        for i, (p, arg) in enumerate(PAGES):
            arg = ":".join(ids.get(x, x) for x in arg.split(":"))
            if p == "welcome": a.js("lgD().set.hi = false")
            if p == "lock": a.js("lgD().set.code = lgCode('2468'); LG.open = false")
            if p == "edit": t_, id_, *pre = arg.split(":"); a.js(f"lgEdit({json.dumps(t_)}, {json.dumps(id_)}, {json.dumps(':'.join(pre))})"); a.wait(80)
            else: a.go(p, arg)
            if p == "search": a.page.fill("#lg_q", "riv"); a.wait(60)
            a.wait(120); got = a.at().split(":")[0]; bad = a.js(MEASURE, {"tab": p in TABS, "color": k in ("", "max")})
            if got != p: bad = [f"opened {got}"] + bad
            if bad: off.append(f"{p} {arg}: {bad}")
            else: n += 1
            if pic: shot(a, f"{SHOTS}/{NAMES.get(p, f'{20 + i:02d}_{p}' + ('_' + arg.split(':')[0] if p == 'edit' else ''))}.png")
            if p == "welcome": a.js("lgD().set.hi = true")
            if p == "lock": a.js("lgD().set.code = ''; LG.open = true")
        check(f"{name} ({w} wide): all {len(PAGES)} pages are clean", not off, f"{n} clean. " + " | ".join(off)); n = 0; off = []; a.go("home")
        if pic: a.page.set_viewport_size({"width": 390, "height": 844}); a.js("scrollTo(0, 0)"); a.wait(80); tall_shot(a, f"{SHOTS}/17_mobile_overview.png", whole=False)
        for i, (q, v) in enumerate(POPS):
            v = ":".join(ids.get(x, x) for x in v.split(":"))
            a.js(f"lgPop('{q}', {{ v: {json.dumps(v)} }})"); a.wait(60); bad = a.js(MEASURE, {"tab": 1, "color": k in ("", "max")})
            if bad: off.append(f"{q}: {bad}")
            else: n += 1
            if pic: shot(a, f"{SHOTS}/pop_{i + 1:02d}_{q}.png", whole=False)
            a.js("lgPop(null)")
        check(f"{name}: all {len(POPS)} popups are clean", not off, f"{n} clean. " + " | ".join(off)); a.close()

def main():
    srv, base = serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for f in ([pages] if "look" in sys.argv else [first_open, family, money, secrets, papers, packet, lock, ask, copy_and_erase, around, pages]):
            try: f(b, base)
            except Exception as e: check(f"{f.__name__} ran to the end", False, repr(e)[:900])
        b.close()
    srv.shutdown(); check("no errors in the app's own log", not ERRORS, ERRORS[:6]); print(f"\nLEGACY HUB: {OK} passed, {FAIL} failed"); sys.exit(1 if FAIL else 0)

if __name__ == "__main__": main()
