"""
SAVE AS: test_tool.py   LOCATION: C:/MarvelApps/dayhub/tests/test_tool.py

TOOL HUB (built 12/21/2026 from Scott's design package). The real app, driven like a person would: the first open (empty, friendly, none of the
design's sample tools or numbers, never the look's name "Forge Red"), adding, changing and deleting every kind of record (tools with photos,
storage locations, project kits, service tasks, loans both ways, warranties with receipts and manuals, the wish list, crew names), the rules
(values are the person's own; a loan sends nothing - Remind opens a message on the phone; warranties say "check with the maker"; kit readiness
from recorded condition and loans), reminders, Ask (only the one tool or kit chosen goes), Export CSV, Save a copy, Load a copy, Erase (everything
gone, no Undo that can't bring it back), the phone's Back, the update button - then every page and popup on two phones, at the biggest words and on
a computer (nothing off the side, buttons 44 px or more, words 13 px or more, contrast 4.5 to 1, one title).

RUN:   python tests/test_tool.py [look]     (from the dayhub folder or a worktree of it; "look" = only the pages)   Exit 0 = all passed.
       SHOTS=<folder> keeps one picture of every page and popup (made-up test entries) on a phone (SHOTS/phone) and a computer (SHOTS/computer).
"""
import functools, http.server, io, json, os, re, sys, threading, urllib.parse
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace("\\", "/")      # this dayhub folder (or a worktree of it)
APPS = "C:/MarvelApps"; TOOLHUB = APPS + "/toolhub"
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

def picture(kind=0, w=480, h=320):                                   # a simple drawn tool on a bench (never a product photo, never a brand)
    from PIL import Image, ImageDraw
    bg = [(214, 218, 224), (236, 228, 214), (222, 230, 222)][kind % 3]; im = Image.new("RGB", (w, h), bg); d = ImageDraw.Draw(im)
    d.rectangle([0, h * .72, w, h], fill=(150, 112, 78)); d.rounded_rectangle([w * .25, h * .3, w * .65, h * .5], radius=12, fill=(200, 24, 48))
    d.rectangle([w * .65, h * .37, w * .8, h * .43], fill=(90, 90, 96)); d.rounded_rectangle([w * .32, h * .48, w * .44, h * .72], radius=8, fill=(40, 40, 46))
    b = io.BytesIO(); im.save(b, "PNG"); return b.getvalue()
PDF = b"%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF"

class Tool:
    """Tool Hub on a phone (touch) or a computer."""
    def __init__(self, b, base, width=390, height=844, at="2026-12-21T09:00:00", phone=True):
        self.ctx = b.new_context(viewport={"width": width, "height": height}, timezone_id="America/Chicago", permissions=["notifications", "clipboard-read", "clipboard-write"], accept_downloads=True,
                                 **(dict(is_mobile=True, has_touch=True, device_scale_factor=2) if phone else {}))
        self.relay = []; self.hosts = set(); self.version = {"version": "0"}; self.base = base
        self.ctx.add_init_script("try { localStorage.setItem('toolhub.tour', 'x'); } catch (e) {} navigator.share = undefined;")
        self.ctx.route("**/*", self.net); self.page = self.ctx.new_page()
        self.page.on("pageerror", lambda e: ERRORS.append(f"pageerror: {e}"))
        self.page.on("console", lambda m: ERRORS.append(f"console: {m.text}") if m.type == "error" and "favicon" not in m.text and "ERR_" not in m.text and "net::" not in m.text else None)
        self.page.clock.install(time=at + "-06:00"); self.page.goto(base + "/toolhub/"); self.up()
    def net(self, r):
        u = urllib.parse.urlsplit(r.request.url); self.hosts.add(u.netloc)
        if r.request.url.startswith(self.base) or u.scheme in ("data", "blob"):
            return r.fulfill(json=self.version) if u.path.endswith("/version.json") else r.continue_()
        if u.netloc == "script.google.com" or u.netloc.endswith("googleusercontent.com"):
            q = json.loads(r.request.post_data or "{}"); self.relay.append(q)
            return r.fulfill(json={"text": "Wipe it clean and keep it dry. Follow the maker's manual."} if q.get("task") == "ask" else {"ok": True}, headers={"Access-Control-Allow-Origin": "*"})
        return r.abort()
    def up(self): self.page.wait_for_function("typeof tkRender === 'function' && TK.ok && document.querySelector('#tkApp h1')")
    def js(self, e, arg=None): return self.page.evaluate(e, arg) if arg is not None else self.page.evaluate(e)
    def wait(self, ms=60): self.page.wait_for_timeout(ms)
    def go(self, page, arg=""): self.js(f"tkGo({json.dumps(page)}, {json.dumps(arg)})"); self.wait(50)
    def text(self): return self.js("[...document.querySelectorAll('#tkApp main, #tkApp .tk-pop')].map(x => x.innerText).join(' ')").replace("\n", " ")
    def at(self): return self.js("TK.page + (TK.arg ? ':' + TK.arg : '')")
    def toast(self): return self.js("document.getElementById('toast').innerText")
    def tap(self, words, pop=False, exact=False):
        loc = self.page.locator("#tkApp " + (".tk-pop " if pop else "main ") + ":is(button, a, label.tk-btn)", has_text=re.compile("^\\s*" + re.escape(words) + "\\s*$") if exact else words).first
        loc.click(); self.wait(80)
    def act(self, a): self.page.locator(f"#tkApp [data-tkact={json.dumps(a)}]").first.click(); self.wait(80)
    def fill(self, k, v):
        sel = f"#tkApp main [data-tkf='{k}']:not([data-tkv])" if not self.js("!!TK.pop") else f"#tkApp .tk-pop [data-tkf='{k}']"
        tag = self.js(f"(document.querySelector({json.dumps(sel)}) || {{}}).tagName || ''")
        if tag == "SELECT": self.page.select_option(sel, v)
        else: self.page.fill(sel, v)
        self.wait(25)
    def tick(self, k, ids):
        for i in ids: self.page.set_checked(f"#tkApp [data-tkf='{k}'][data-tkv='{i}']", True); self.wait(20)
    def attach(self, k, name, mime, data): self.page.set_input_files(f"#tkApp input[type=file][data-tkf='{k}']", files=[{"name": name, "mimeType": mime, "buffer": data}]); self.wait(250)
    def add(self, type, fields, files=None, rid="new", save=True, preset="", ticks=None):
        """Open the one form for this kind of record, fill it like a person would, and Save. Returns what went wrong, or ""."""
        self.js(f"tkEdit({json.dumps(type)}, {json.dumps(rid)}, {json.dumps(preset)})"); self.wait(60)
        for k, v in fields.items(): self.fill(k, v)
        for k, ids in (ticks or {}).items(): self.tick(k, ids)
        for k, (name, mime, data) in (files or {}).items(): self.attach(k, name, mime, data)
        if not save: return ""
        self.page.locator("#tkApp [data-tkact^='save:']").first.click()
        self.page.wait_for_function("TK.page !== 'edit' || !!document.querySelector('#tkApp .tk-err[role=alert]')"); self.wait(150)
        return self.js("(document.querySelector('#tkApp .tk-err[role=alert]') || {}).innerText || ''")
    def rec(self, list_, i=-1): return self.js(f"tkD().{list_}.slice({i})[0] || null")
    def tool(self, n): return self.js(f"tkD().tools.find(t => t.n === {json.dumps(n)}) || null")
    def idb(self): return self.js("""indexedDB.databases().then(L => !L.some(d => d.name === 'toolhub.vault') ? { rec: 0, files: 0 } : new Promise(ok => { const r = indexedDB.open('toolhub.vault'); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('rec')) { db.close(); return ok({ rec: 0, files: 0 }); }
        const t = db.transaction(['rec', 'files']), out = {}; t.objectStore('rec').count().onsuccess = e => out.rec = e.target.result; t.objectStore('files').count().onsuccess = e => out.files = e.target.result; t.oncomplete = () => { db.close(); ok(out); }; }; r.onerror = () => ok(null); }))""")
    def stored(self): return self.js("new Promise(ok => { tkIdb('rec', 'readonly', s => s.get('main')).then(ok, () => ok(null)); })")
    def reopen(self): self.page.reload(); self.up()
    def close(self): self.ctx.close()

# ------------------------------------------------------------ the tests
def first_open(b, base):
    print("\n[the first open]"); a = Tool(b, base)
    check("a new phone opens on Overview, with no tour or other popup", a.at() == "home" and not a.js("!!document.querySelector('.sheet:not(.hidden), dialog[open], #tourSheet, .tk-pop')"), a.at())
    t = a.text(); check("Overview: the design's words", "Every tool. Every location." in t and "Manage your tool inventory, project kits, service and lending in one place." in t, t[:300])
    bad = [x for x in ["124", "8,460", "T001", "DEMO", "Cordless drill", "Garage / Cabinet A", "Deck build", "Marcus", "Jordan"] if x in t]
    check("none of the design's sample tools, people or numbers", not bad, bad)
    check("...four number cards that start at 0", a.js("[...document.querySelectorAll('#tkApp .tk-stat strong')].map(e => e.innerText)") == ["0", "$0", "0", "0"], a.js("[...document.querySelectorAll('#tkApp .tk-stat strong')].map(e => e.innerText)"))
    check("...and a friendly “Add your first tool” box", "Add your first tool" in t and a.js("!!document.querySelector('#tkApp .tk-empty')"))
    check("the look's name never shows (the app is Tool Hub)", "forge red" not in a.js("(document.title + ' ' + document.body.innerText).toLowerCase()") and a.js("document.title") == "Tool Hub")
    check("the five tabs from the design: Home, Tools, Locator, Kits, More", a.js("[...document.querySelectorAll('#tkApp .tk-tabs button')].map(b => b.innerText.trim())") == ["Home", "Tools", "Locator", "Kits", "More"])
    check("the drawn workshop picture is there (no photo of a product)", a.js("!!document.querySelector('#tkApp .tk-hero svg.tk-hero-art') && !document.querySelector('#tkApp .tk-hero img')"))
    if SHOTS: os.makedirs(SHOTS, exist_ok=True); tall_shot(a, f"{SHOTS}/00_overview_new_phone.png")
    for p in ["tools", "locator", "kits", "maint", "loans", "wars", "wish", "reports", "biz", "alerts"]:
        a.go(p); t = a.text()
        if not re.search(r"\bNo |yet|Nothing|Add ", t): check(f"{p}: an empty page tells you how to start", False, t[:300])
    check("every empty page says how to start", True)
    a.add("tool", {"n": "Cordless drill", "value": "125"}); a.reopen()
    check("opened again: the tool is still there", a.js("tkD().tools.length") == 1 and a.at() == "home")
    check("the tools are only in this phone's own store (not the app's saved settings, not the backup)", "Cordless drill" not in a.js("JSON.stringify(backupData())") and "Cordless drill" not in a.js("JSON.stringify(Object.assign({}, localStorage))"))
    a.close()

def tools(b, base):
    print("\n[tools, photos and locations]"); a = Tool(b, base)
    check("a tool with no name is refused, and says why", "Tool name" in a.add("tool", {"n": "", "model": "X1"})); a.js("TK_ACT.cancel()")
    check("a value that isn't a number is refused", "number" in a.add("tool", {"n": "Drill", "value": "lots"})); a.js("TK_ACT.cancel()")
    why = a.add("tool", {"n": "Cordless drill", "cat": "power", "mfr": "Maker Co", "model": "CD-20", "serial": "SN-55", "loc": "Garage / Cabinet A / Drawer 2", "cond": "good", "value": "125", "bought": "2025-06-01"}, {"pic": ("drill.png", "image/png", picture(0))})
    t = a.tool("Cordless drill"); check("a tool: saved, with its own ID T001, its photo on the phone and a small copy for lists", why == "" and t and t["code"] == "T001" and len(t["pics"]) == 1 and t["pics"][0]["th"].startswith("data:image/jpeg") and a.idb()["files"] == 1, [why, t and t.get("code"), a.idb()])
    check("...opens on its own page, with the entered value", a.at() == "tool:" + t["id"] and "Entered value" in a.text() and "$125" in a.text(), a.at())
    check("...its storage location is now on the Locator list", a.js("tkD().locs.map(l => l.n)") == ["Garage / Cabinet A / Drawer 2"])
    a.add("tool", {"n": "Impact driver", "loc": "Garage / Shelf B"}); check("the next tool is T002", a.tool("Impact driver")["code"] == "T002")
    a.add("tool", {"n": "Cordless drill", "value": "130"}, rid=t["id"]); t2 = a.tool("Cordless drill")
    check("editing keeps the photo and the ID", t2["code"] == "T001" and len(t2["pics"]) == 1 and t2["value"] == 130)
    a.go("tool", t["id"]); a.act(f"pop:cond|{t['id']}"); a.act(f"cond:{t['id']}|repair")
    check("Update condition: Needs repair, and it shows as unavailable", a.tool("Cordless drill")["cond"] == "repair" and "Needs repair" in a.text())
    a.act(f"pop:loc|{t['id']}"); a.fill("newloc", "Work truck / Bin 3"); a.act(f"setloc:{t['id']}")
    check("Edit location: moved, and the new place joins the list", a.tool("Cordless drill")["loc"] == "Work truck / Bin 3" and "Work truck / Bin 3" in a.js("tkD().locs.map(l => l.n)"))
    a.attach("addpic", "label.png", "image/png", picture(1)); a.page.wait_for_function("tkD().tools[0].pics.length === 2")
    check("Add photo reference: a second photo", len(a.tool("Cordless drill")["pics"]) == 2 and a.idb()["files"] == 2)
    f = a.tool("Cordless drill")["pics"][1]["f"]; a.act(f"pop:pic|{t['id']}|{f}"); a.tap("Remove photo", pop=True); a.wait(200)
    check("...and a photo can be taken off again (gone from the phone too)", len(a.tool("Cordless drill")["pics"]) == 1 and a.idb()["files"] == 1)
    a.add("loc", {"n": "Garage / Shelf B"}); check("a location that is already there is refused", "already" in a.text()); a.js("TK_ACT.cancel()")
    lid = a.js("tkD().locs.find(l => l.n === 'Garage / Shelf B').id"); a.add("loc", {"n": "Garage / Shelf C"}, rid=lid)
    check("renaming a location moves its tools with it", a.tool("Impact driver")["loc"] == "Garage / Shelf C")
    a.go("locator", urllib.parse.quote("Garage / Shelf C")); check("Locator: a location shows its tools", "Impact driver" in a.text() and "Cordless drill" not in a.text().split("Storage locations")[0])
    a.go("locator"); a.fill("fq", "CD-20"); a.act("locfind"); check("Find tools by model", "Cordless drill" in a.text().split("Storage locations")[0] and "Impact driver" not in a.text().split("Storage locations")[0])
    a.go("tools"); a.act("cat:hand"); check("My Tools: the category chips filter", "No hand tools yet" in a.text()); a.act("cat:all")
    check("...the register lists both with their IDs", "T001" in a.text() and "T002" in a.text())
    a.go("search"); a.page.fill("#tk_q2", "dri"); a.wait(120); hints = a.js("[...document.querySelectorAll('#tkApp .tk-bigsearch .tk-hints button')].map(b => b.innerText)")
    check("search hints as you type: the tool, with its kind", any("Cordless drill" in h and "Tool" in h for h in hints), hints)
    a.page.locator("#tkApp .tk-bigsearch .tk-all").click(); a.wait(120); check("“See every match”: the results page", a.at() == "search:dri" and "Matching tools (2)" in a.text() and "Impact driver" in a.text(), [a.at(), a.text()[:200]])
    a.go("scan"); a.fill("scanq", "SN-55"); a.act("scanfind"); check("Scan label: typing the serial finds the tool", "1 match in your tools" in a.text() and "Cordless drill" in a.text())
    a.fill("scanq", "ZZ-9"); a.act("scanfind"); a.act("scanadd"); check("...no match: Add a new tool, with the model filled in", a.at().startswith("edit:tool:new") and a.js("TK.f.model") == "ZZ-9"); a.js("TK_ACT.cancel()")
    a.js(f"tkPop('del', {{ v: 'tool:{t['id']}' }})"); a.tap("Delete", pop=True, exact=True); a.wait(250)
    check("deleting a tool takes its photos off the phone", not a.tool("Cordless drill") and a.idb()["files"] == 0, a.idb())
    a.close()

def kits_and_loans(b, base):
    print("\n[kits, loans, reminders]"); a = Tool(b, base)
    for n in ["Circular saw", "Tape measure", "Safety glasses"]: a.add("tool", {"n": n, "value": "40"})
    ids = a.js("Object.fromEntries(tkD().tools.map(t => [t.n, t.id]))")
    why = a.add("kit", {"n": "Deck build kit", "where": "Weekend project"}, ticks={"tools": [ids["Circular saw"], ids["Tape measure"]]})
    k = a.rec("kits"); check("a project kit with two tools: saved, opens on its page, 2 of 2 ready", why == "" and len(k["tools"]) == 2 and a.js("tkKitState(tkD().kits[0]).p") == 100 and a.at() == "kit:" + k["id"] and "Recorded available" in a.text(), [why, k, a.at()])
    a.go("kit", k["id"]); a.act(f"pop:kitadd|{k['id']}"); a.page.set_checked(f"#tkApp .tk-pop [data-tkv='{ids['Safety glasses']}']", True); a.act(f"kitadd:{k['id']}")
    check("Add tool to the kit", len(a.rec("kits")["tools"]) == 3)
    a.act(f"kitrm:{k['id']}|{ids['Safety glasses']}"); check("...and take one out", len(a.rec("kits")["tools"]) == 2)
    why = a.add("loan", {"tool": ids["Circular saw"], "who": "Sam Lee", "tel": "501-555-0123", "out": "2026-12-21", "due": "2026-12-24"})
    l = a.rec("loans"); check("Loan a tool: checked out, due back in 3 days", why == "" and l["who"] == "Sam Lee" and l["dir"] == "out" and not l.get("back"), [why, l])
    check("...the tool shows On loan, and the kit drops to 1 of 2", a.js(f"tkAvail(tkTool('{ids['Circular saw']}'))[1]") == "On loan" and a.js("tkKitState(tkD().kits[0]).ok") == 1)
    a.go("kit", k["id"]); check("...the kit says to review missing tools and who has it", "Sam Lee" in a.text())
    a.go("kits"); check("...Project Kits: Review missing tools", "Review missing tools" in a.text())
    why = a.add("loan", {"tool": ids["Tape measure"], "who": "Lee", "out": "2026-12-21", "due": "2026-12-01"}); check("a return date before the handover is refused", "before" in why, why); a.js("TK_ACT.cancel()")
    a.js("tkEdit('loan', 'new')"); opts = a.js("[...document.querySelectorAll('#tkApp main [data-tkf=tool] option')].map(o => o.value)")
    check("the tool on loan isn't offered for a second loan", ids["Circular saw"] not in opts and ids["Tape measure"] in opts, opts); a.js("TK_ACT.cancel()")
    a.go("loans"); check("Borrowed & Loaned: the open loan with Remind and Return", "Circular saw" in a.text() and "Remind" in a.text() and "Return" in a.text())
    a.js("window.__opened = []; window.tkOpenLink = h => window.__opened.push(h); 0")
    a.act(f"pop:remind|{l['id']}"); t = a.text(); check("Remind shows the message first and says Tool Hub sends nothing", "Hi Sam" in t and "sends nothing" in t, t[:300])
    a.tap("Open a text", pop=True); op = a.js("window.__opened")
    check("...“Open a text” opens a text on THIS phone for the person to send", len(op) == 1 and op[0].startswith("sms:5015550123") and "Circular%20saw" not in op[0].split("body=")[0], op)
    check("...and nothing went to any server", not a.relay, a.relay)
    a.js("tkPop(null)"); a.act(f"pop:ret|{l['id']}"); a.fill("retcond", "fair"); a.act(f"ret:{l['id']}")
    check("Return: marked returned today, with the condition you saw", a.rec("loans")["back"] == "2026-12-21" and a.js(f"tkTool('{ids['Circular saw']}').cond") == "fair" and "Returned" in a.text())
    why = a.add("loan", {"dir": "in", "what": "Tile saw", "who": "Pat Green", "due": "2026-12-23"})
    check("I borrowed one: recorded the other way, no tool of mine tied to it", why == "" and a.rec("loans")["dir"] == "in" and "tool" not in a.rec("loans"), [why, a.rec("loans")])
    a.go("loans"); check("...it shows under Borrowed from others", "Borrowed from others" in a.text() and "Tile saw" in a.text())
    a.go("alerts"); check("Alerts: the borrowed tool due back soon", "Tile saw" in a.text() and "Due back soon" in a.text(), a.text()[:300])
    r = a.js("tkReminders().map(x => x.key + '|' + x.title)"); check("a phone reminder on the day it goes back", any(x.startswith("tkl:") for x in r), r)
    check("its date is on the shared calendar too", any("Give back Tile saw" in x["t"] for x in a.js("tkDates()")))
    a.close()

def service_war_wish(b, base):
    print("\n[maintenance, warranties, wish list, crew]"); a = Tool(b, base)
    a.add("tool", {"n": "Torque wrench", "value": "90"}); tid = a.tool("Torque wrench")["id"]
    why = a.add("task", {"tool": tid, "kind": "Calibration review", "due": "2026-12-24", "every": "90"})
    x = a.rec("tasks"); check("a service task that repeats every 3 months", why == "" and x["every"] == "90" and x["due"] == "2026-12-24", [why, x])
    a.go("maint"); check("Maintenance: it shows as due in 3 days", "3 days" in a.text() and "Torque wrench" in a.text())
    a.act(f"done:{x['id']}"); D = a.js("tkD().tasks")
    check("Complete: it's done today, and the next one is planned 90 days out", D[0]["done"] == "2026-12-21" and len(D) == 2 and D[1]["due"] == "2027-03-21", D)
    check("...it shows in the history", "Maintenance history" in a.text() and "done Dec 21, 2026" in a.text())
    a.add("task", {"tool": tid, "kind": "Condition inspection", "due": "2026-12-19"}); a.go("maint"); check("an overdue task says so", "Overdue 2 days" in a.text())
    check("a reminder the day before and on the day", len([k for k in a.js("tkReminders().map(x => x.key)") if k.startswith("tks:")]) >= 3)
    why = a.add("war", {"tool": tid, "n": "Torque wrench warranty", "bought": "2026-06-01", "exp": "2026-01-01"}); check("a warranty ending before it was bought is refused", "before" in why, why); a.js("TK_ACT.cancel()")
    why = a.add("war", {"tool": tid, "n": "Torque wrench warranty", "bought": "2025-06-01", "exp": "2027-01-15", "where": "Receipts folder"})
    w = a.rec("wars"); check("a warranty: saved, opens on its own page", why == "" and a.at() == "war:" + w["id"], [why, a.at()])
    a.page.set_input_files(f"#tkApp input[data-tkf='warfile'][data-tkkind='receipt']", files=[{"name": "receipt.pdf", "mimeType": "application/pdf", "buffer": PDF}]); a.page.wait_for_function("tkD().wars[0].files.length === 1")
    a.page.set_input_files(f"#tkApp input[data-tkf='warfile'][data-tkkind='manual']", files=[{"name": "manual.png", "mimeType": "image/png", "buffer": picture(2)}]); a.page.wait_for_function("tkD().wars[0].files.length === 2"); a.wait(150)
    check("...a receipt and a manual, kept on the phone", [f["kind"] for f in a.rec("wars")["files"]] == ["receipt", "manual"] and a.idb()["files"] == 2)
    t = a.text(); check("...it says to check with the maker, and never what's covered", "Check with the maker" in t and not re.search(r"\b(is|are) covered\b|covers (the|parts|labor)", t), t[:400])
    a.go("alerts"); check("Alerts: the warranty ending within 60 days", "Torque wrench warranty" in a.text() and "Expiring" in a.text())
    a.js(f"TK_ACT.delyes('war:{w['id']}')"); a.wait(200); check("deleting the warranty takes its papers off the phone", a.idb()["files"] == 0)
    a.add("wish", {"n": "Inspection camera", "target": "100", "seen": "120", "src": "the hardware store on Main"})
    a.go("wish"); check("Wish list: above target, from the price you typed", "Above target" in a.text() and "Manual" in a.text() and "No live prices" in a.text())
    wid = a.rec("wish")["id"]; a.add("wish", {"seen": "90"}, rid=wid); a.go("alerts"); check("...a price at your target shows in Alerts", "Inspection camera" in a.text() and "At target" in a.text())
    a.go("wish"); a.act(f"got:{wid}"); check("Got it: asks to add it to your tools", a.js("TK.pop && TK.pop.k") == "gotadd")
    a.tap("Add to my tools", pop=True); check("...the Add tool form, filled in with the name and the price you typed", a.at().startswith("edit:tool:new") and a.js("TK.f.n") == "Inspection camera" and a.js("TK.f.value") == "90", [a.at(), a.js("TK.f")])
    a.page.locator("#tkApp [data-tkact^='save:']").first.click(); a.wait(250); check("...saved as a tool with an entered value of $90", a.tool("Inspection camera")["value"] == 90)
    why = a.add("crew", {"n": "Jo Park", "role": "Lead", "area": "Work truck"}); check("Business Mode: a member reference", why == "" and a.rec("crew")["n"] == "Jo Park")
    a.go("biz"); t = a.text(); check("...tracking only: invites nobody, no payroll, tax or accounting, no prices or Pro", "doesn't invite anyone" in t and "payroll" in t and not re.search(r"\bpro\b|per month|subscribe|trial", t, re.I), t[:400])
    a.tap("Check out"); check("...Check out opens Loan a tool with the name filled in", a.at().startswith("edit:loan:new") and a.js("TK.f.who") == "Jo Park")
    a.js("TK_ACT.cancel()"); a.go("reports")
    with a.page.expect_download() as dl: a.tap("Export CSV")
    f = dl.value; csv = io.open(f.path(), encoding="utf-8-sig").read()
    check("Reports → Export CSV: the person's own list, with “Entered value”", f.suggested_filename == "tool-hub-inventory-2026-12-21.csv" and "Entered value" in csv.splitlines()[0] and "Torque wrench" in csv and "90.00" in csv, csv[:300])
    check("...and the report says values aren't appraisals", "aren't appraisals" in a.text())
    a.close()

def ask(b, base):
    print("\n[Ask: only the one tool or kit goes]"); a = Tool(b, base)
    a.add("tool", {"n": "Cordless drill", "mfr": "Maker Co", "model": "CD-20", "value": "125", "loc": "Garage / Drawer 2", "serial": "SN-55"}); a.add("tool", {"n": "Secret saw", "value": "999"})
    tid = a.tool("Cordless drill")["id"]; a.add("loan", {"tool": a.tool("Secret saw")["id"], "who": "Sam Lee", "tel": "501-555-0123"}); a.go("tool", tid)
    a.tap("Ask the helper about this tool"); t = a.text()
    check("Ask shows exactly what goes before it is sent", a.js("TK.pop && TK.pop.k") == "ask" and "Cordless drill" in t and "Only this goes" in t, t[:300])
    a.fill("ask", "How should I store it?"); a.act("ask"); check("with the AI helper off it says so", a.js("TK.pop && TK.pop.k") == "noai"); a.js("tkPop(null)")
    a.js("localStorage.setItem(AI_KEY, 'test-only-passphrase-x7')"); a.js(f"TK_ACT.askpick('tool|{tid}')"); a.fill("ask", "How should I store it?"); a.act("ask"); a.page.wait_for_function("TK.busy === ''"); a.wait(100)
    q = next((x for x in a.relay if x.get("task") == "ask"), {}); s = json.dumps(q); words = " ".join(v for v in q.values() if isinstance(v, str))
    check("the question goes with that one tool", "Cordless drill" in s and "CD-20" in s, s[:300])
    check("...never its value, place or serial, nor any other tool, loan or person", not re.search(r"\b125\b|Garage|Drawer|SN-55|Secret saw|\b999\b|Sam Lee|501-555", words) and not re.search(r"Garage|Drawer|SN-55|Secret saw|Sam Lee|501-555", s), words[:600])
    check("...with the rules: the maker's manual, never a price, never what a warranty covers", "maker's manual" in s and "Never give or guess a price" in s and "Never say what a warranty covers" in s)
    check("the answer shows", "Wipe it clean" in a.text())
    check("the engine's general Ask gets only the chosen item too", not re.search(r"Secret saw|999|Sam Lee|Garage", json.dumps(a.js("aiPlanner()"))), json.dumps(a.js("aiPlanner()"))[:300])
    a.close()

def copy_and_erase(b, base):
    print("\n[Save a copy, Load a copy, Erase]"); a = Tool(b, base)
    a.add("tool", {"n": "Cordless drill", "value": "125"}, {"pic": ("drill.png", "image/png", picture(0))}); a.go("settings")
    with a.page.expect_download() as dl: a.tap("Save a copy", exact=True)
    f = dl.value; j = json.loads(io.open(f.path(), encoding="utf-8").read())
    check("Save a copy: one file with the records and the photo", f.suggested_filename == "tool-hub-copy-2026-12-21.json" and j["app"] == "toolhub" and j["tools"]["tools"][0]["n"] == "Cordless drill" and len(j["files"]) == 1, f.suggested_filename)
    a.go("settings"); a.tap("Erase everything", exact=True); check("Erase asks first, offers a copy, and says it can't be undone", a.js("TK.pop && TK.pop.k") == "erase" and "Save a copy first" in a.text() and "can't be undone" in a.text())
    a.tap("Erase now", pop=True); a.wait(700)
    check("erased: Overview is empty, and the phone's store is empty (records and photos)", a.at() == "home" and not a.js("tkD().tools.length") and a.idb() in ({"rec": 0, "files": 0}, None), [a.at(), a.idb()])
    check("...no Undo that couldn't bring them back", not a.js("!!document.querySelector('#toast [data-undo], #toast button')"), a.toast())
    a.reopen(); check("opened again: still empty", not a.js("tkD().tools.length"))
    a.go("settings"); a.page.set_input_files("#tkImport", files=[{"name": "copy.json", "mimeType": "application/json", "buffer": json.dumps(j).encode()}]); a.page.wait_for_function("tkD().tools.length === 1"); a.wait(250)
    check("Load a copy: the tool and its photo are back", a.tool("Cordless drill")["value"] == 125 and a.idb()["files"] == 1 and a.at() == "home")
    a.go("settings"); a.page.set_input_files("#tkImport", files=[{"name": "x.json", "mimeType": "application/json", "buffer": b'{"app":"dayhub"}'}]); a.wait(200)
    check("a file that isn't a Tool Hub copy is refused", "isn't a Tool Hub copy" in a.toast() and a.tool("Cordless drill"))
    a.js("openSettings()"); a.wait(250); a.js("ERASE_ARMED = 0"); a.page.click("#dataBox [data-data='erase']"); a.wait(250); ask_ = a.page.inner_text("#eraseAsk")
    check("the engine's own Erase (in All settings) offers a copy first too", "copy" in ask_.lower(), ask_[:200])
    a.page.locator("#eraseAsk button", has_text=re.compile("erase", re.I)).last.click(); a.wait(600)
    check("...and empties Tool Hub's store as well", a.idb() in ({"rec": 0, "files": 0}, None) and not a.js("tkD().tools.length"), a.idb())
    a.close()

def around(b, base):
    print("\n[getting around, the update button, settings]"); a = Tool(b, base)
    a.add("tool", {"n": "Cordless drill"}); tid = a.tool("Cordless drill")["id"]
    a.go("tools"); a.go("tool", tid); a.page.go_back(); a.wait(150)
    check("the phone's own Back goes back one page", a.at() == "tools", a.at())
    a.go("tool", tid); a.js(f"tkPop('cond', {{ v: '{tid}' }})"); a.page.go_back(); a.wait(150); check("Back closes a popup first", a.at() == "tool:" + tid and not a.js("!!TK.pop"), a.at())
    a.page.keyboard.press("Escape"); a.wait(120); check("Escape goes back too", a.at() == "tools", a.at())
    a.js("tkEdit('tool', 'new')"); a.page.fill("#tkApp main [data-tkf='n']", "Half typed"); a.page.focus("#tkApp main [data-tkf='n']"); a.js("tkRender()")
    check("a half-typed box is never emptied", a.page.input_value("#tkApp main [data-tkf='n']") == "Half typed")
    a.fill("cat", "hand"); check("...not even when a choice redraws the form", a.page.input_value("#tkApp main [data-tkf='n']") == "Half typed")
    a.js("TK_ACT.cancel()"); a.version = {"version": "99.0", "notes": {"99.0": ["🔧 Tool Hub: A new thing."]}}; a.go("home"); a.js("checkUpdate()"); a.wait(400)
    r = a.js("(() => { const e = document.getElementById('updBar'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.top, r.width, innerWidth]; })()")
    check("the green update button is across the top", r and abs(r[0]) < 1 and r[1] >= r[2] - 1, r)
    a.go("settings"); t = a.text(); check("Settings: share, version, Check for updates, Report a problem, Send an idea, the handy tools", all(x in t for x in ["Share Tool Hub", "Version", "Check for updates", "Report a problem", "Send an idea", "Calendar", "Notes", "Calculator"]), t[:800])
    a.page.wait_for_function("window.appSend"); a.js("TK.html = ''; tkRender(true)"); a.wait(250); check("...the Send an app list is there", a.js("!!document.querySelector('#tkApp [data-appsend] [data-asopen], #tkApp [data-appsend] button')"))
    a.page.locator("#tkApp [data-tkact='size:max']").click(); a.wait(250); check("Biggest words in one touch", a.js("textSize()") == "max"); a.page.locator("#tkApp [data-tkact='size:']").click(); a.wait(150)
    a.act("contrast"); check("Stronger contrast", a.js("'tkhi' in document.documentElement.dataset")); a.act("contrast")
    a.act("sw:loan"); check("a reminder kind can be turned off", a.js("tkD().set.loan") is False); a.act("sw:loan")
    a.go("more"); check("More lists every part of Tool Hub", all(x in a.text() for x in ["My Tools", "Tool Locator", "Project Kits", "Maintenance", "Borrowed & Loaned", "Warranties", "Wish List", "Reports", "Business Mode", "Settings", "Alerts"]))
    a.js("openSettings()"); a.wait(250); t = a.page.inner_text("#sheet"); check("the engine's own Settings: no Profession or card list", "Profession" not in t and "Cards —" not in t, t[:300]); a.js("closeSettings()")
    check("no other website was asked for anything (the fonts and our own relay aside)", not [h for h in a.hosts if h and "127.0.0.1" not in h and "fonts.g" not in h and h != "script.google.com"], a.hosts)
    sw = io.open(TOOLHUB + "/sw.js", encoding="utf8").read(); html = io.open(TOOLHUB + "/index.html", encoding="utf8").read(); need = re.findall(r'(?:src|href)="(\.\./dayhub/[^"]+)"', html)
    check("the offline worker keeps every file the page uses", all(f'"{f}"' in sw for f in need), [f for f in need if f'"{f}"' not in sw])
    src = " ".join(io.open(f"{ROOT}/{f}", encoding="utf8").read() for f in ["tool.js", "toolpages.js", "tooltiles.css"]) + html + io.open(TOOLHUB + "/manifest.json", encoding="utf8").read()
    brands = re.findall(r"\b(DeWalt|Milwaukee|Makita|Bosch|Ryobi|Craftsman|Snap-on|Stanley|Husky|Klein|Kobalt|Festool|Hilti|Black ?\+ ?Decker|Ridgid|Metabo|Hart|Fluke|Irwin|Channellock)\b", src, re.I)
    check("no real tool brand anywhere in the app's own words or pictures", not brands, brands)
    check("“Forge Red” only in the code's notes, never on a screen or in the store words", "forge red" not in io.open(TOOLHUB + "/manifest.json", encoding="utf8").read().lower() and "forge red" not in re.sub(r"/\*.*?\*/|<!--.*?-->|//[^\n]*", "", src, flags=re.S).lower())
    a.close()

# ------------------------------------------------------------ every page, every popup
PAGES = [("home", ""), ("tools", ""), ("tool", "T"), ("edit", "tool:new"), ("scan", ""), ("locator", ""), ("kits", ""), ("kit", "K"), ("edit", "kit:new"), ("maint", ""), ("loans", ""), ("edit", "loan:new"),
    ("wars", ""), ("wish", ""), ("reports", ""), ("biz", ""), ("settings", ""), ("alerts", ""), ("search", ""), ("war", "W"), ("more", ""), ("help", ""), ("edit", "tool:T"), ("edit", "task:new"),
    ("edit", "war:new"), ("edit", "wish:new"), ("edit", "loc:new"), ("edit", "crew:new"), ("edit", "loan:new:dir=in"), ("locator", "LOC")]
NAMES = {"home": "01_overview", "tools": "02_my_tools", "tool T": "03_tool_detail", "edit tool:new": "04_add_tool", "scan": "05_scan_tool_label", "locator": "06_tool_locator", "kits": "07_project_kits",
    "kit K": "08_kit_detail", "edit kit:new": "09_create_project_kit", "maint": "10_maintenance", "loans": "11_borrowed_and_loaned", "edit loan:new": "12_loan_a_tool", "wars": "13_warranties", "wish": "14_wish_list",
    "reports": "15_reports", "biz": "16_business_mode", "settings": "17_settings", "alerts": "18_alerts", "search": "19_search_results"}
POPS = [("del", "tool:T"), ("cond", "T"), ("loc", "T"), ("ret", "L"), ("remind", "L"), ("kitadd", "K"), ("ask", "T"), ("noai", ""), ("erase", ""), ("pic", "T|F"), ("gotadd", "WI")]
TABS = {"home"}
MEASURE = r"""o => { const W = innerWidth, bad = [], see = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('details:not([open]) > :not(summary)'); };
  const root = document.querySelector('#tkApp .tk-pop') || document.querySelector('#tkApp main'), all = [...root.querySelectorAll('*')].filter(e => !e.closest('svg') && see(e)), nm = e => (e.className && e.className.baseVal === undefined ? e.className : e.tagName).toString().slice(0, 30) + ' "' + (e.innerText || '').replace(/\s+/g, ' ').slice(0, 30) + '"';
  if (document.documentElement.scrollWidth > W + 1) bad.push('page is ' + document.documentElement.scrollWidth + ' wide, the phone ' + W);
  for (const e of all) { const r = e.getBoundingClientRect(); if ((r.right > W + 1 || r.left < -1) && !e.closest('.tk-tablewrap')) bad.push('off the side: ' + nm(e)); if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && !/INPUT|TEXTAREA|IMG|SELECT|VIDEO/.test(e.tagName) && getComputedStyle(e).display !== 'inline' && !/auto|scroll/.test(getComputedStyle(e).overflowX)) bad.push('too wide for its box: ' + nm(e));
    if ([...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) { const f = parseFloat(getComputedStyle(e).fontSize); if (f < 13) bad.push('small words ' + f + ': ' + nm(e)); } }
  const B = all.filter(e => e.matches('button, a, input:not([type=file]):not([type=checkbox]), textarea, select, summary, label.tk-btn')); for (const b of B) { const r = b.getBoundingClientRect(); if (r.height < 44 - .6 && !b.closest('.tk-hints li.none')) bad.push('low button ' + Math.round(r.height) + ': ' + nm(b)); if (!((b.innerText || '').trim() || b.getAttribute('aria-label') || b.labels && b.labels.length || b.placeholder || b.closest('label'))) bad.push('no words: ' + nm(b)); }
  if (!root.matches('.tk-pop')) { const h = root.querySelectorAll('h1'); if (h.length !== 1) bad.push(h.length + ' titles'); if (!o.tab && !document.querySelector('#tkApp [data-tkgo="back"]')) bad.push('no Back'); }
  const T = root.innerText; if (/undefined|NaN|\[object|\bnull\b|Invalid Date/.test(T)) bad.push('odd words: ' + T.match(/.{0,20}(undefined|NaN|\[object|\bnull\b|Invalid Date).{0,20}/)[0]);
  if (o.color) { const L = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, rgb = s => (s.match(/[\d.]+/g) || []).map(Number), bg = e => { while (e) { const s = getComputedStyle(e), c = rgb(s.backgroundColor); if (s.backgroundImage && s.backgroundImage !== 'none' && !(c.length === 3 || c[3] > .95)) return null; if (c.length === 3 || c[3] > .95) return c.slice(0, 3); e = e.parentElement; } return [244, 244, 245]; };
    for (const e of all) if ([...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) { const k = bg(e); if (!k) continue; const a = L(rgb(getComputedStyle(e).color).slice(0, 3)), b = L(k), c = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); if (c < 4.5) bad.push('contrast ' + c.toFixed(1) + ': ' + nm(e)); } }
  return [...new Set(bad)].slice(0, 6); }"""

def full(a):                                                         # a phone with one of everything (made-up test entries), for the pictures and the page checks
    for n in ["Garage / Cabinet A / Drawer 2", "Garage / Shelf B / Level 2", "Workshop / Wall rack 1", "Work truck / Bin 3"]: a.add("loc", {"n": n})
    T = [("Cordless drill", "power", "CD-20", "Garage / Cabinet A / Drawer 2", "good", "129", 0), ("Impact driver", "power", "ID-18", "Garage / Shelf B / Level 2", "good", "149", None), ("Circular saw", "power", "CS-7", "Workshop / Wall rack 1", "good", "119", None),
         ("Socket set, 40 piece", "hand", "SK-40", "Garage / Cabinet A / Drawer 2", "good", "65", None), ("Laser level", "measure", "LL-3", "Work truck / Bin 3", "fair", "89", None), ("Safety glasses", "safety", "", "Work truck / Bin 3", "good", "12", None),
         ("Orbital sander", "power", "OS-5", "Workshop / Wall rack 1", "repair", "79", None)]
    for n, cat, model, loc, cond, value, pic in T:
        a.add("tool", {"n": n, "cat": cat, "model": model, "loc": loc, "cond": cond, "value": value, "bought": "2025-05-10"}, {"pic": (f"{n}.png", "image/png", picture(pic))} if pic is not None else None)
    ids = a.js("Object.fromEntries(tkD().tools.map(t => [t.n, t.id]))")
    a.add("kit", {"n": "Deck build kit", "where": "Weekend project", "note": "Boards arrive Saturday."}, ticks={"tools": [ids["Cordless drill"], ids["Circular saw"], ids["Impact driver"], ids["Safety glasses"]]})
    a.add("kit", {"n": "Cabinet install", "where": "Kitchen"}, ticks={"tools": [ids["Laser level"], ids["Orbital sander"]]})
    a.add("loan", {"tool": ids["Impact driver"], "who": "Sam Lee", "tel": "501-555-0123", "due": "2026-12-26"}); L = a.rec("loans")["id"]
    a.add("loan", {"tool": ids["Socket set, 40 piece"], "who": "Jo Park", "out": "2026-12-01", "due": "2026-12-05"}); a.js(f"TK_ACT.ret('{a.rec('loans')['id']}')")
    a.add("loan", {"dir": "in", "what": "Tile saw", "who": "Pat Green", "due": "2026-12-23"})
    a.add("task", {"tool": ids["Laser level"], "kind": "Calibration review", "due": "2026-12-28", "every": "365"}); a.add("task", {"tool": ids["Circular saw"], "kind": "Blade or bit check", "due": "2026-12-19"})
    a.add("task", {"tool": ids["Cordless drill"], "kind": "Battery check", "due": "2026-12-10"}); a.js("TK_ACT.done(tkD().tasks[2].id)")
    a.add("war", {"tool": ids["Cordless drill"], "n": "Cordless drill warranty", "bought": "2025-05-10", "exp": "2027-02-01", "where": "Receipts folder in the office"})
    W = a.rec("wars")["id"]; a.page.set_input_files("#tkApp input[data-tkf='warfile'][data-tkkind='receipt']", files=[{"name": "receipt.pdf", "mimeType": "application/pdf", "buffer": PDF}]); a.page.wait_for_function("tkD().wars[0].files.length === 1")
    a.add("wish", {"n": "Compact inspection camera", "target": "100", "seen": "95", "src": "the hardware store on Main"}); WI = a.rec("wish")["id"]; a.add("wish", {"n": "Cordless brad nailer", "target": "150", "seen": "189"})
    a.add("crew", {"n": "Jo Park", "role": "Lead", "area": "Work truck"}); a.add("crew", {"n": "Sam Lee", "role": "Member", "area": "Workshop"})
    a.js("tkD().set.tipHid = today(); tkSave()")
    return {"T": ids["Cordless drill"], "K": a.js("tkD().kits[0].id"), "L": L, "W": W, "WI": WI, "F": a.js(f"tkTool('{ids['Cordless drill']}').pics[0].f"), "LOC": urllib.parse.quote("Work truck / Bin 3")}

def tall_shot(a, f, whole=True):
    """One picture of a screen. whole: the page from top to bottom, taken in a window as tall as the page, so the bottom bar sits at the bottom.
    The "Saved" note is hidden."""
    if not SHOTS: return
    vw = dict(a.page.viewport_size); a.js("(() => { const s = document.createElement('style'); s.id = 'shotNoToast'; s.textContent = '#toast { display: none !important; }'; document.head.appendChild(s); })()")
    if whole:
        h = a.js("Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)")
        a.page.set_viewport_size({"width": vw["width"], "height": min(max(int(h), vw["height"]), 8000)}); a.wait(200)
    a.page.screenshot(path=f)
    if whole: a.page.set_viewport_size(vw); a.wait(100)
    a.js("(s => { if (s) s.remove(); })(document.getElementById('shotNoToast'))")

def pages(b, base):
    print("\n[every page]")
    for name, w, h, k in [("phone", 390, 844, ""), ("small phone", 360, 720, ""), ("biggest words", 390, 844, "max"), ("computer", 1280, 800, "pc")]:
        a = Tool(b, base, width=w, height=h, phone=k != "pc"); ids = full(a)
        if k == "max": a.js("textSizeSet('max')"); a.wait(300); check(f"{name}: the page is laid out narrower, so everything is larger", a.js("innerWidth") < w - 40, a.js("innerWidth"))
        n = 0; off = []; pic = SHOTS and name in ("phone", "computer"); folder = f"{SHOTS}/{'computer' if k == 'pc' else 'phone'}" if pic else ""
        if pic: os.makedirs(folder, exist_ok=True)
        for i, (p, arg) in enumerate(PAGES):
            arg = ":".join(ids.get(x, x) for x in arg.split(":"))
            if p == "edit": t_, id_, *pre = arg.split(":"); a.js(f"tkEdit({json.dumps(t_)}, {json.dumps(id_)}, {json.dumps(':'.join(pre))})"); a.wait(80)
            else: a.go(p, arg)
            if p == "search": a.page.fill("#tk_q2", "dri"); a.wait(80)
            a.wait(120); got = a.at().split(":")[0]; bad = a.js(MEASURE, {"tab": p in TABS, "color": k in ("", "max")})
            if got != p: bad = [f"opened {got}"] + bad
            if bad: off.append(f"{p} {arg[:20]}: {bad}")
            else: n += 1
            if pic:
                key = (p + " " + PAGES[i][1]).strip(); other = re.sub(r"[^a-z0-9]+", "_", key.lower()).strip("_")
                a.js("scrollTo(0, 0)"); tall_shot(a, f"{folder}/{NAMES.get(key, f'{20 + i:02d}_{other}')}.png")
        check(f"{name} ({w} wide): all {len(PAGES)} pages are clean", not off, f"{n} clean. " + " | ".join(off)); n = 0; off = []; a.go("home")
        if pic and k != "pc": a.js("scrollTo(0, 0)"); a.wait(80); tall_shot(a, f"{folder}/20_mobile_overview_screen.png", whole=False)
        for i, (q, v) in enumerate(POPS):
            v = "|".join(":".join(ids.get(y, y) for y in x.split(":")) for x in v.split("|"))
            if q == "ask": a.js(f"TK_ACT.askpick('tool|{v}')")
            else: a.js(f"tkPop('{q}', {{ v: {json.dumps(v)} }})")
            a.wait(150); bad = a.js(MEASURE, {"tab": 1, "color": k in ("", "max")})
            if bad: off.append(f"{q}: {bad}")
            else: n += 1
            if pic: tall_shot(a, f"{folder}/pop_{i + 1:02d}_{q}.png", whole=False)
            a.js("tkPop(null)")
        check(f"{name}: all {len(POPS)} popups are clean", not off, f"{n} clean. " + " | ".join(off)); a.close()

def main():
    srv, base = serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for f in ([pages] if "look" in sys.argv else [first_open, tools, kits_and_loans, service_war_wish, ask, copy_and_erase, around, pages]):
            try: f(b, base)
            except Exception as e: check(f"{f.__name__} ran to the end", False, repr(e)[:900])
        b.close()
    srv.shutdown(); check("no errors in the app's own log", not ERRORS, ERRORS[:6]); print(f"\nTOOL HUB: {OK} passed, {FAIL} failed"); sys.exit(1 if FAIL else 0)

if __name__ == "__main__": main()
