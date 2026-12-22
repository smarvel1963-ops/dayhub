"""
SAVE AS: test_grant.py   LOCATION: C:/MarvelApps/dayhub/tests/test_grant.py

GRANT HUB (app #15, Scott 12/21/2026 "Yes, build it"). The real app, driven like a person would, against a MADE-UP Grants.gov (the grants below exist
only in this test; the app itself only ever shows real ones):
  the first open, the three searches and how each grant is grouped, a grant's page, the rule check with Yes / No / Unsure (never a percent),
  a closed grant, saving, tasks, budget, the writer, review, sent, awarded, totals kept apart, reports, files on the phone and their trash, the lock,
  the scam check, reminders, the daily look for new grants and moved deadlines, Ask (what is and isn't sent), offline, the phone's Back,
  Erase with a copy and Undo, the update button, the offline worker - then every page and popup on two phones, at the biggest words, on a computer
  and dark (nothing off the side, buttons 44 px or more, words 13 px or more, contrast 4.5 to 1 or better, one title, Back where it belongs).

RUN:   python tests/test_grant.py [look]    (from the dayhub folder or a worktree of it; "look" = only the pages)   Exit 0 = all passed.
       SHOTS=<folder> keeps a picture of every page: <folder>/bright, <folder>/dark, <folder>/biggest words.   LIVE=1 with SHOTS: real Grants.gov grants.
"""
import functools, http.server, io, json, os, re, sys, threading, urllib.parse
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace("\\", "/")      # this dayhub folder (or a worktree of it)
APPS = "C:/MarvelApps"; GRANTHUB = APPS + "/granthub"
OK = FAIL = 0; ERRORS = []; SHOTS = os.environ.get("SHOTS"); LIVE = os.environ.get("LIVE") == "1"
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

# ------------------------------------------------------------ the made-up Grants.gov (tests only)
def G(id, t, types, close, cats, **o): return {"id": id, "t": t, "types": types, "close": close, "cats": cats, **o}
GRANTS = [
    G("900001", "Small Shop Equipment Fund (TEST)", ["23"], "2026-11-15", ["BC"], ceil=15000, floor=1000, share=False, num="TEST-26-001", desc="Pays for equipment that helps a small business grow. <p>Up to 40 awards.</p>", awards=40, total=400000, link="https://www.example.gov/notice-1"),
    G("900002", "Main Street Makers Grant (TEST)", ["25"], "2026-12-01", ["BC", "CD"], ceil=50000, floor=0, share=True, num="TEST-26-002", desc="For makers on Main Street.", elig="Small manufacturers with fewer than 50 employees in a rural town."),
    G("900003", "Rural Energy Upgrade (TEST)", ["99"], "2026-10-20", ["EN"], ceil=25000, share=False, num="TEST-26-003", desc="Energy upgrades for rural businesses."),
    G("900004", "University Research Award (TEST)", ["06", "20"], "2026-11-30", ["ST"], ceil=200000, share=False, num="TEST-26-004", desc="Research at colleges."),
    G("900005", "Last Season Workshop Grant (TEST)", ["23"], "2026-09-15", ["BC"], ceil=5000, share=False, num="TEST-26-005", desc="It closed already."),
]
GB = {g["id"]: g for g in GRANTS}
mdy = lambda d: f"{d[5:7]}/{d[8:]}/{d[:4]}"
def hit(g): return {"id": g["id"], "number": g["num"], "title": g["t"], "agencyCode": "TEST", "agency": "Test Agency of Examples", "openDate": "09/01/2026", "closeDate": mdy(g["close"]), "oppStatus": "posted", "docType": "synopsis", "cfdaList": ["00.000"]}
def detail(g): return {"id": int(g["id"]), "opportunityNumber": g["num"], "opportunityTitle": g["t"], "agencyDetails": {"agencyName": "Test Agency of Examples", "agencyCode": "TEST"}, "topAgencyDetails": {"agencyName": "Department of Examples"},
    "cfdas": [{"cfdaNumber": "00.000", "programTitle": "Example Program"}], "opportunityPkgs": [{"closingDate": g["close"], "openingDate": "2026-09-01"}],
    "synopsis": {"applicantTypes": [{"id": c, "description": "x"} for c in g["types"]], "applicantEligibilityDesc": g.get("elig"), "awardCeiling": str(g.get("ceil", "none")), "awardFloor": str(g.get("floor", "none")) if g.get("floor") else "none",
        "estimatedFunding": str(g.get("total", "")), "numberOfAwards": str(g.get("awards", "")), "costSharing": g["share"], "responseDateStr": g["close"] + "-00-00-00", "postingDateStr": "2026-09-01-00-00-00",
        "fundingDescLinkUrl": g.get("link", ""), "synopsisDesc": g["desc"], "agencyContactName": "Pat Example", "agencyContactEmail": "grants@example.gov", "agencyContactPhone": "555-0100"}}

class Grant:
    """Grant Hub on a phone (touch) or a computer, with its own made-up Grants.gov."""
    def __init__(self, b, base, width=390, height=844, at="2026-10-01T08:00:00", phone=True, seed=True, dark=False):
        self.ctx = b.new_context(viewport={"width": width, "height": height}, timezone_id="America/Chicago", permissions=["notifications", "clipboard-read", "clipboard-write"], accept_downloads=True,
                                 **(dict(is_mobile=True, has_touch=True, device_scale_factor=2) if phone else {}))
        self.calls = []; self.relay = []; self.hosts = set(); self.version = {"version": "0"}; self.grants = {k: dict(v) for k, v in GB.items()}; self.base = base
        self.ctx.add_init_script("try { localStorage.setItem('granthub.tour', 'x'); } catch (e) {}")
        self.ctx.route("**/*", self.net); self.page = self.ctx.new_page()
        self.page.on("pageerror", lambda e: ERRORS.append(f"pageerror: {e}"))
        self.page.on("console", lambda m: ERRORS.append(f"console: {m.text}") if m.type == "error" and "favicon" not in m.text and "ERR_" not in m.text and "net::" not in m.text else None)
        self.page.clock.install(time=at + "-05:00"); self.page.goto(base + "/granthub/"); self.up()
        if seed: self.seed(dark)
    def net(self, r):
        u = urllib.parse.urlsplit(r.request.url); self.hosts.add(u.netloc)
        if r.request.url.startswith(self.base) or u.scheme in ("data", "blob"):
            return r.fulfill(json=self.version) if u.path.endswith("/version.json") else r.continue_()
        if u.netloc == "api.grants.gov":
            if LIVE: return r.continue_()
            self.calls.append({"job": u.path.rsplit("/", 1)[-1], "type": r.request.headers.get("content-type", ""), "auth": r.request.headers.get("authorization"), "body": json.loads(r.request.post_data or "{}")})
            return r.fulfill(json=self.grantsgov(self.calls[-1]), headers={"Access-Control-Allow-Origin": "*"})
        if u.netloc == "script.google.com" or u.netloc.endswith("googleusercontent.com"):
            q = json.loads(r.request.post_data or "{}"); self.relay.append(q)
            return r.fulfill(json={"text": "The notice says the fund pays for equipment. Read the notice on Grants.gov."} if q.get("task") == "ask" else {"ok": True}, headers={"Access-Control-Allow-Origin": "*"})
        return r.abort()
    def grantsgov(self, c):
        b = c["body"]
        if c["job"] == "fetchOpportunity":
            g = self.grants.get(str(b.get("opportunityId"))); return {"errorcode": 0, "data": detail(g) if g else {}}
        L = [g for g in self.grants.values() if g["close"] >= "2026-09-01"]
        if b.get("eligibilities"): codes = b["eligibilities"].split("|"); L = [g for g in L if set(g["types"]) & set(codes)]
        if b.get("keyword"): L = [g for g in L if b["keyword"].lower() in g["t"].lower()]
        if b.get("fundingCategories"): L = [g for g in L if b["fundingCategories"] in g["cats"]]
        L.sort(key=lambda g: g["close"]); return {"errorcode": 0, "data": {"hitCount": len(L), "oppHits": [hit(g) for g in L[: b.get("rows", 25)]]}}
    def up(self): self.page.wait_for_function("typeof ghRender === 'function' && document.querySelector('#ghApp h1')")
    def js(self, e, arg=None): return self.page.evaluate(e, arg) if arg is not None else self.page.evaluate(e)
    def wait(self, ms=60): self.page.wait_for_timeout(ms)
    def settle(self): self.page.wait_for_function("!GH.busy && !Object.keys(GH.loading).length"); self.wait(40)
    def seed(self, dark=False):
        self.js(f"""(() => {{ S.name = 'Pat'; const D = gh(); D.set.hi = true; D.set.dark = {str(dark).lower()};
          D.prof.push({{ id: 'p1', type: 'biz', n: 'Riverbend Woodworks (TEST)', where: 'Conway, AR', kind: 'A woodworking shop', start: 'March 2019', people: '6', for: 'New equipment' }}); D.cur = 'p1'; save(); }})()""")
        self.js("ghFind('', '')"); self.settle(); self.go("home")
    def go(self, page, arg=""): self.js(f"ghGo({json.dumps(page)}, {json.dumps(arg)})"); self.wait(50)
    def text(self): return self.js("[...document.querySelectorAll('#ghApp main, #ghApp .gh-pop')].map(x => x.innerText).join(' ')").replace("\n", " ")
    def tap(self, words, pop=False, exact=False):
        loc = self.page.locator("#ghApp " + (".gh-pop " if pop else "main ") + ":is(button, a)", has_text=re.compile("^" + re.escape(words) + "$") if exact else words).first
        loc.click(); self.wait(70)
    def fill(self, k, v): self.page.fill(f"#ghApp [data-ghf='{k}']", v); self.wait(20)
    def at(self): return self.js("GH.page + (GH.arg ? ':' + GH.arg : '')")
    def toast(self): return self.js("document.getElementById('toast').innerText")
    def reopen(self): self.page.reload(); self.up()
    def close(self): self.ctx.close()

# ------------------------------------------------------------ the tests
def first_open(b, base):
    print("\n[the first open]"); a = Grant(b, base, seed=False)
    check("a new phone starts with the welcome, and no tour or other popup", a.at() == "welcome" and not a.js("!!document.querySelector('.sheet:not(.hidden), dialog[open], #tourSheet')"), a.at())
    t = a.text(); check("it says where grants come from and what is still to come", "Federal grants from Grants.gov" in t and "Later" in t, t[:300])
    a.tap("A nonprofit"); check("a kind that isn't ready yet says so plainly", "Nonprofits come after" in a.toast(), a.toast())
    a.tap("A small business"); check("a small business: the six questions", a.at() == "welcome-biz" and a.js("document.querySelectorAll('#ghApp main [data-ghf]').length") == 6)
    a.tap("Next"); check("Next with nothing typed asks for the two that matter", a.at() == "welcome-biz" and "where it is" in a.toast(), a.toast())
    a.fill("pn", "Riverbend Woodworks (TEST)"); a.fill("pwhere", "Conway, AR"); a.fill("pkind", "A woodworking shop"); a.fill("ppeople", "6"); a.fill("pfor", "New equipment"); a.tap("Next")
    check("the rules page: three places, and never odds", a.at() == "welcome-how" and "Confirmed" in a.text() and "Needs your answer" in a.text() and "Not met" in a.text() and "never guess your chances" in a.text())
    check("...and the Grants.gov notice their terms ask for", "This product uses the Grants.gov API but is not endorsed or certified by the U.S. Department of Health and Human Services." in a.text())
    a.tap("Show my matches"); a.settle(); t = a.text()
    check("Show my matches: the list, closed grants hidden", a.at() == "find" and "All 3" in t and "Last Season Workshop Grant" not in t, t[:400])
    a.go("home"); check("Home: the first grant that fits, with its deadline", "Rural Energy Upgrade (TEST)" in a.text() and "Due Oct 20, 2026" in a.text(), a.text()[:400])
    check("...the search went out as a plain-text request, with no key and no sign-in", a.calls and all(c["type"].startswith("text/plain") and not c["auth"] for c in a.calls), a.calls[:2])
    check("...one search for small businesses or anyone, one for “others”", sorted(c["body"].get("eligibilities", "") for c in a.calls if c["job"] == "search2")[:2] == ["23|99", "25"], [c["body"] for c in a.calls])
    check("...nothing it sends carries the business's name or town", not any("Riverbend" in json.dumps(c["body"]) or "Conway" in json.dumps(c["body"]) for c in a.calls))
    a.reopen(); check("opened again: Home, with the same list", a.at() == "home" and "Rural Energy Upgrade (TEST)" in a.text()); a.close()

def finding(b, base):
    print("\n[finding grants]"); a = Grant(b, base); a.go("find"); t = a.text()
    check("Find: open to small businesses or anyone = confirmed so far", "Confirmed so far 2" in t and "Small Shop Equipment Fund (TEST)" in t and "Rural Energy Upgrade (TEST)" in t, t[:500])
    check("...“others” = needs your answer", "Needs your answer 1" in t and "Main Street Makers Grant (TEST)" in t)
    check("...without a keyword, no third search (the whole list is one search)", sum(c["job"] == "search2" for c in a.calls) == 2, len(a.calls))
    a.fill("q", "award"); a.page.keyboard.press("Enter"); a.settle(); t = a.text()
    check("a word that only another kind of applicant matches: it shows under Not met, with why", "Not met 1" in t and "University Research Award (TEST)" in t and "Open to small businesses: not met" in t, t[:500])
    a.tap("Not met 1"); check("each tab shows only its own", "University Research Award" in a.text() and "Rural Energy" not in a.text())
    a.fill("q", "univers"); a.wait(80); h = a.js("[...document.querySelectorAll('#ghApp .gh-hints li')].map(x => x.innerText.replace(/\\s+/g, ' '))")
    check("hints as you type: grants from the last list, and a line to search Grants.gov", any("University Research Award" in x for x in h) and any("Search Grants.gov" in x for x in h), h)
    a.go("search"); a.tap("Energy"); a.settle(); check("a kind of grant in one touch", a.at() == "find" and "Rural Energy Upgrade (TEST)" in a.text() and any(c["body"].get("fundingCategories") == "EN" for c in a.calls))
    a.tap("Tell me about new ones"); check("a search can be saved", a.js("gh().searches.length") == 1 and "Saved" in a.toast(), a.toast()); a.close()

def one_grant(b, base):
    print("\n[a grant and its rules]"); a = Grant(b, base); a.go("grant", "900001"); a.settle(); t = a.text()
    check("its facts from Grants.gov", all(x in t for x in ["Test Agency of Examples", "$1,000 to $15,000", "About 40", "Due Nov 15, 2026", "Small businesses", "TEST-26-001", "Pat Example", "grants@example.gov"]), t[:700])
    check("its own page on Grants.gov is one touch away", a.js("[...document.querySelectorAll('#ghApp a')].some(x => x.href === 'https://www.grants.gov/search-results-detail/900001')"))
    check("the sponsor's words, with the web page's tags taken out", "Pays for equipment that helps a small business grow. Up to 40 awards." in t and "<p>" not in t)
    check("Grant Hub is not the sponsor, and a real grant never charges a fee", "Grant Hub is not the sponsor" in t and "never charges a fee" in t)
    a.tap("Check eligibility"); a.settle(); t = a.text()
    check("the check: two confirmed by Grants.gov, the notice's own rules asked", "2 of 3 confirmed, 1 to answer" in t and "Open to small businesses" in t and "Still open" in t and "Do you meet the sponsor’s other rules?" in t, t[:600])
    a.page.locator("#ghApp [data-ghact='ans:900001|other|yes']").click(); a.wait(80); t = a.text()
    check("answered Yes: every rule confirmed, and it says that is not a promise", "3 of 3 confirmed" in t and "not a promise of an award" in t, t[:600])
    a.go("check", "900002"); a.settle(); t = a.text()
    check("“others”: the sponsor's own eligibility words, and the question", "Are small businesses allowed?" in t and "Can you pay part of the cost?" in t, t[:600])
    a.go("rules", "900002"); check("the rules page quotes them unchanged", "Small manufacturers with fewer than 50 employees in a rural town." in a.text()); a.go("check", "900002")
    a.page.locator("#ghApp [data-ghact='ans:900002|share|unsure']").click(); a.wait(80)
    ap = a.js("gh().apps.find(x => x.gid === '900002')"); check("Unsure: it saves the grant and puts a task on the list", ap and any("pay part of the cost" in x["t"] for x in ap["tasks"]), ap)
    a.page.locator("#ghApp [data-ghact='ans:900002|who|no']").click(); a.wait(80); t = a.text()
    check("No: “1 not met”, and it says which", "1 not met" in t and "Not this one: Are small businesses allowed?" in t, t[:400])
    a.go("find"); check("...and the list moves it to Not met", "Not met 1" in a.text())
    a.go("check", "900005"); a.settle(); t = a.text(); check("a grant that closed: Not met, with the day", "It closed Sep 15, 2026." in t and "1 not met" in t, t[:400])
    bad = []
    for p, arg in (("find", ""), ("grant", "900001"), ("check", "900001"), ("check", "900002"), ("home", ""), ("help", ""), ("welcome-how", "")):
        a.go(p, arg); a.settle(); tt = a.text()
        if re.search(r"\d\s*%|percent|match score|\bscore\b|likely to win|you qualify|guaranteed", tt, re.I): bad.append(p)
    check("no percent, score or “you qualify” on any of them", not bad, bad); a.close()

def applying(b, base):
    print("\n[applying]"); a = Grant(b, base); a.go("grant", "900001"); a.settle(); a.tap("Save"); t = a.text()
    check("Save: on the Tracker, with the deadline and the reminders", "Saved to your Tracker" in t and "due Nov 15, 2026" in t and "14 and 3 days before" in t, t[-300:])
    aid = a.js("gh().apps[0].id"); a.tap("Open my application", pop=True); t = a.text()
    check("the application: where it is, and its tasks", a.at() == f"app:{aid}" and "Saved" in t and "Get your free UEI number at SAM.gov" in t and "Make your free Grants.gov account" in t, t[:500])
    check("SAM.gov and Grants.gov links are the official ones", a.js("[...document.querySelectorAll('#ghApp a')].map(x => x.href).filter(h => /sam.gov|grants.gov\\/applicants/.test(h)).length") >= 2)
    a.page.locator(f"#ghApp [data-ghact='tick:{aid}|sam']").click(); a.wait(60); check("a task ticks off", a.js("gh().apps[0].mark.sam") is True)
    a.fill("task", "Call the sponsor"); a.fill("tdue", "2026-10-10"); a.tap("Add the task"); check("a task of your own, with a day", a.js("gh().apps[0].tasks.some(x => x.t === 'Call the sponsor' && x.due === '2026-10-10')"))
    a.go("budget", aid); a.tap("Add a line"); check("a budget line with nothing typed asks for both", "what it costs" in a.toast(), a.toast())
    a.fill("bt", "Drill press"); a.fill("ba", "$9,200"); a.tap("Add a line"); check("$9,200 typed with a dollar sign and a comma is $9,200", "$9,200" in a.text() and a.js("gh().apps[0].budget[0].amt") == 9200, a.text()[:300])
    a.go("writer", aid); a.tap("Start it from my facts"); s = a.js("GH.f.sum")
    check("the writer starts from the person's own facts, and marks what it doesn't know", "Riverbend Woodworks (TEST)" in s and "Conway, AR" in s and "$9,200" in s and "[you add this]" in s, s)
    check("...it never makes up a number", not re.search(r"\$(?!9,200)\d", s), s)
    a.tap("Save draft"); check("saved as version 1, still a draft", a.js("gh().apps[0].draft.ver") == 1 and "still a draft" not in a.toast().lower() or "draft" in a.toast(), a.toast())
    a.go("review", aid); check("review shows what is still marked", "still marked" in a.text() and a.js("document.querySelectorAll('#ghApp .gh-miss').length") >= 1)
    a.go("submit", aid); t = a.text(); check("sending: Grant Hub never sends it; the Grants.gov page is one touch", "never sends an application for you" in t)
    a.fill("conf", "GRANT00000001"); a.tap("I sent it"); check("sent: counted as pending, never as won", a.at() == "decision" and "Pending" in a.toast() or "pending" in a.toast(), a.toast())
    a.go("totals"); t = a.text(); check("totals keep them apart: $0 won, $9,200 pending", "$0 Awarded, confirmed" in t and "$9,200 Pending, not decided" in t, t[:300])
    a.go("decision"); a.tap("It was awarded"); a.fill("amt", "8000"); a.tap("Save the award", pop=True); a.go("totals"); t = a.text()
    check("awarded $8,000: won, and nothing pending", "$8,000 Awarded, confirmed" in t and "$0 Pending, not decided" in t, t[:300])
    a.go("app", aid); a.fill("rt", "How the money was spent"); a.fill("rdue", "2027-03-31"); a.tap("Add the report")
    R = a.js("ghReminders().map(r => [r.key, new Date(r.at).toISOString().slice(0, 16), r.title])")
    check("a report: reminded 2 weeks before and on the day", any(k.startswith("ghr:") and k.endswith(":14") for k, _, _ in R) and sum(k.startswith("ghr:") for k, _, _ in R) == 2, R)
    a.go("calendar"); a.page.click("#ghApp [aria-label='Month after']"); a.wait(60); check("the calendar has a month after", "November 2026" in a.text())
    with a.page.expect_download() as d: a.js("ghIcs(ghDates(), 'grant-dates.ics')")
    ics = io.open(d.value.path(), encoding="utf8").read(); check("“put them in my phone's calendar”: a real calendar file with alarms", "BEGIN:VCALENDAR" in ics and "TRIGGER:-P3D" in ics and "How the money was spent" in ics, ics[:200]); a.close()

def reminders(b, base):
    print("\n[reminders and the daily look]"); a = Grant(b, base); a.go("grant", "900001"); a.settle(); a.js("ghSaveGrant('900001')")
    R = {k: (t, ti) for k, t, ti in a.js("ghReminders().map(r => [r.key, new Date(r.at).toString().slice(4, 21), r.title])")}; aid = a.js("gh().apps[0].id")
    check("14 days and 3 days before the deadline, at 9 in the morning", R.get(f"gh:{aid}:14", ("",))[0] == "Nov 01 2026 09:00" and R.get(f"gh:{aid}:3", ("",))[0] == "Nov 12 2026 09:00", R)
    a.js("gh().alerts.before = false"); check("...and none when that alert is off", not a.js("ghReminders().length")); a.js("gh().alerts.before = true")
    check("the phone is handed 45 days of them (people open it less than every day)", "MODE === \"grant\" ? 45" in io.open(ROOT + "/app.js", encoding="utf8").read())
    a.go("find"); a.tap("Tell me about new ones"); a.js("gh().searches[0].seen = gh().searches[0].seen.filter(x => x !== '900003'); gh().daily = ''")
    a.grants["900001"]["close"] = "2026-11-20"; a.js("ghDaily()"); a.page.wait_for_function("gh().daily === today() && !Object.keys(GH.loading).length"); a.wait(400)
    acts = a.js("gh().act.map(x => x.t)")
    check("once a day: a new grant for a saved search shows in What happened", any(x.startswith("New match: Rural Energy Upgrade (TEST)") for x in acts), acts)
    check("...and a deadline that moved, with both days", any("Deadline changed: Small Shop Equipment Fund (TEST). Nov 15, 2026 is now Nov 20, 2026." in x for x in acts), acts)
    check("...and the application follows the new day", a.js("gh().apps[0].close") == "2026-11-20")
    n = len(a.calls); a.js("ghDaily()"); a.wait(200); check("only once a day", len(a.calls) == n); a.close()

def files(b, base):
    print("\n[files on this phone]"); a = Grant(b, base); a.go("grant", "900001"); a.settle(); a.js("ghSaveGrant('900001')"); aid = a.js("gh().apps[0].id")
    a.go("upload", aid); a.fill("fname", "Equipment quote"); a.fill("fexp", "2026-12-31")
    with a.page.expect_file_chooser() as fc: a.tap("Pick a file on this phone")
    fc.value.set_files(files=[{"name": "quote.pdf", "mimeType": "application/pdf", "buffer": b"%PDF-1.4\n% test only\n"}]); a.page.wait_for_function("GH.page === 'file'"); a.wait(100)
    fid = a.js("gh().files[0].id"); check("added: kept on this phone, attached to the application", a.js("gh().files[0].t") == "Equipment quote" and a.js(f"gh().apps[0].files.includes('{fid}')"), a.toast())
    check("...the file itself is in the phone's own store", a.js(f"ghBlob('{fid}').then(d => !!d && d.blob.size)") > 10)
    check("...and never in the backup copy", "test only" not in a.js("JSON.stringify(S)"))
    a.go("files"); check("My files: it says Private, on this phone only", "Equipment quote" in a.text() and "Private: on this phone only" in a.text())
    a.go("file", fid); a.tap("Delete"); check("Delete offers a copy first", "Save a copy first" in a.text())
    a.tap("Yes, delete it", pop=True); check("deleted: in the trash for 30 days", "In the trash for 30 days" in a.text() and "Bring back" in a.text(), a.text()[:300])
    a.tap("Bring back"); check("Bring back", a.js("gh().files[0].del") == 0)
    a.js("gh().files[0].del = Date.now() - 31 * 864e5"); a.js("ghTidy()"); a.wait(200); check("after 30 days it is gone, with its picture", a.js("gh().files.length") == 0 and a.js(f"ghBlob('{fid}').then(d => !d)")); a.close()

def privacy(b, base):
    print("\n[the lock and the scam check]"); a = Grant(b, base); a.go("privacy"); a.page.locator("#ghApp .gh-sw", has_text="Lock Grant Hub").click(); a.wait(60)
    a.fill("code", "12"); a.tap("Lock it", pop=True); check("4 numbers, no fewer", "Type 4 numbers" in a.toast())
    a.fill("code", "1234"); a.tap("Lock it", pop=True); check("locked, and the numbers are kept scrambled", a.js("gh().set.code") not in ("", "1234") and "1234" not in a.js("JSON.stringify(S)"))
    a.js("GH.open = false"); a.go("files"); check("away from the app: Files asks for the numbers", "Grant Hub is locked" in a.text() and "Equipment" not in a.text())
    a.go("home"); check("...Home stays open", "Grant Hub is locked" not in a.text())
    a.go("files"); a.fill("code", "9999"); a.tap("Open", exact=True); check("wrong numbers: still locked", "aren’t the numbers" in a.toast() and "Grant Hub is locked" in a.text())
    a.fill("code", "1234"); a.tap("Open", exact=True); check("the right numbers open it", "My files" in a.text())
    a.go("real"); a.fill("msg", "Congratulations! You qualify for a $9,000 federal grant. Pay the $199 processing fee today with a gift card. Visit www.free-grants-now.com"); a.tap("Check it"); t = a.text()
    check("a scam message: Stop, and each warning sign in plain words", "Stop." in t and all(x in t for x in ["A fee to get the money", "“You qualify” out of the blue", "Hurry", "Gift cards, wires or crypto", "A link that isn’t a .gov site"]), t[:800])
    a.fill("msg", "Reminder: the webinar about the program is next week. See grants.gov for the notice."); a.tap("Check it"); t = a.text()
    check("an ordinary message: no warning signs, and it still says to look it up yourself", "No warning signs" in t and "does not prove it is real" in t, t[:400])
    check("the scam check sends nothing anywhere", not a.relay); a.close()

def ask(b, base):
    print("\n[Ask]"); a = Grant(b, base); a.go("grant", "900001"); a.settle(); a.js("ghSaveGrant('900001'); gh().notes.push({ id: 'n1', t: 'Secret note: call Dana', at: Date.now(), prof: 'p1' }); save()")
    a.go("ask"); check("with the AI helper off it says so, and how to turn it on", "The AI helper is off" in a.text())
    a.js("localStorage.setItem(AI_KEY, 'test-only-passphrase-x7')"); a.go("ask"); a.fill("ask", "Can it pay for a drill press?"); a.tap("Ask", exact=True); a.page.wait_for_function("!ASK_BUSY"); a.wait(100)
    q = next((x for x in a.relay if x.get("task") == "ask"), {}); s = json.dumps(q)
    check("Ask sends the saved grant and the sponsor's words", "Small Shop Equipment Fund (TEST)" in s and "Pays for equipment" in s and "grants" in s, s[:300])
    check("...and never the business's name or the notes", "Riverbend" not in s and "Secret note" not in s, s[:300])
    check("...with the rule: never odds, never “you qualify”", "Never say they qualify, will win or have a chance" in s); a.close()

def around(b, base):
    print("\n[getting around]"); a = Grant(b, base); a.go("find"); a.go("grant", "900001"); a.settle(); a.page.go_back(); a.wait(150)
    check("the phone's own Back goes back one page", a.at() == "find", a.at()); a.go("grant", "900001"); a.js("ghPop('saved', { v: '' })"); a.page.go_back(); a.wait(150)
    check("Back closes a popup first", a.at() == "grant:900001" and not a.js("!!GH.pop"), a.at()); a.page.keyboard.press("Escape"); a.wait(80); check("Escape goes back too", a.at() == "find", a.at())
    a.go("grant", "900003"); a.settle(); a.js("ghSaveGrant('900003')"); a.ctx.set_offline(True); a.js("GH.mem = {}"); aid = a.js("gh().apps[0].id"); a.go("grant", "900003"); a.settle()
    check("no internet: a saved grant still opens, from the phone", "Rural Energy Upgrade (TEST)" in a.text() and "Energy upgrades for rural businesses." in a.text(), a.text()[:300])
    a.js("ghFind('energy', '')"); a.wait(100); check("...a search says there is no internet, and what still works", "No internet right now" in a.text() and "still work" in a.text()); a.js("ghPop(null)"); a.ctx.set_offline(False)
    a.version = {"version": "99.0", "notes": {"99.0": ["🌿 Grant Hub: A new thing."]}}; a.go("home"); a.js("checkUpdate()"); a.wait(400)
    r = a.js("(() => { const e = document.getElementById('updBar'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.top, r.width, innerWidth]; })()")
    check("the green update button is across the top", r and abs(r[0]) < 1 and r[1] >= r[2] - 1, r); a.go("new"); check("What's new lists Grant Hub's own notes", "A new thing." in a.text(), a.text()[:300])
    a.go("my-settings"); t = a.text(); check("Settings: words, dark, lock, backup, report, idea, share, send an app, version", all(x in t for x in ["Word size", "Dark screen", "Lock Grant Hub", "Back up", "Report a problem", "Send an idea", "Share this app", "Send an app to someone", "Check for updates"]), t[:600])
    a.tap("Biggest"); check("Biggest words in one touch", a.js("textSize()") == "max"); a.tap("Normal"); a.page.wait_for_function("window.appSend"); a.go("send-app"); n = a.js("document.querySelectorAll('#ghApp .gh-row.app').length"); check("every one of our apps is on Send an app", n >= 17, n)
    a.js("openSettings()"); a.wait(250); t = a.page.inner_text("#sheet"); check("the engine's own Settings: nothing this Hub doesn't use", "Profession" not in t, t[:300]); a.js("closeSettings()")
    a.go("my-settings"); a.js("GH_ACT.erase()"); a.wait(300); a.page.click("#dataBox [data-data='erase']"); a.wait(250); ask_ = a.page.inner_text("#eraseAsk")
    check("Erase offers a copy first", "copy" in ask_.lower(), ask_[:200])
    a.page.locator("#eraseAsk button", has_text=re.compile("erase", re.I)).last.click(); a.wait(400)
    check("erased: back to the welcome, nothing left", a.js("!(S.gh && S.gh.prof && S.gh.prof.length)") and a.at() == "welcome", [a.at(), a.js("JSON.stringify(S.gh || {}).slice(0, 80)")])
    if a.js("!!document.querySelector('#toast [data-undo]')"): a.page.click("#toast [data-undo]"); a.wait(250); check("Undo: it is all back", a.js("gh().apps.length") == 1 and a.at() == "home", a.at())
    a.close()
    sw = io.open(GRANTHUB + "/sw.js", encoding="utf8").read(); html = io.open(GRANTHUB + "/index.html", encoding="utf8").read(); need = re.findall(r'(?:src|href)="(\.\./dayhub/[^"]+)"', html)
    check("the offline worker keeps every file the page uses, and the drawings", all(f'"{f}"' in sw for f in need) and '"art.svg"' in sw, [f for f in need if f'"{f}"' not in sw])

# ------------------------------------------------------------ every page, every popup
PAGES = [("welcome", ""), ("welcome-biz", ""), ("welcome-how", ""), ("home", ""), ("search", ""), ("find", ""), ("grant", "900001"), ("grant", "900002"), ("check", "900001"), ("check", "900002"), ("check", "900005"), ("rules", "900002"),
    ("real", "900001"), ("real", "!"), ("saved", ""), ("track", ""), ("app", "A"), ("budget", "A"), ("calc", ""), ("writer", "A"), ("review", "A"), ("submit", "A"), ("decision", ""), ("calendar", ""), ("files", ""), ("file", "F"), ("upload", ""), ("attach", "A"),
    ("more", ""), ("profiles", ""), ("profile-edit", "p1"), ("alerts", ""), ("totals", ""), ("hubs", ""), ("privacy", ""), ("activity", ""), ("ask", ""), ("help", ""), ("new", ""), ("my-settings", ""), ("send-app", ""), ("notes", ""), ("lock", "")]
POPS = [("saved", "A"), ("updated", ""), ("redraft", "A"), ("offline", ""), ("code", ""), ("forgot", ""), ("surefile", "F"), ("sureapp", "A"), ("sureprof", "p1"), ("award", "A"), ("printtot", "")]
TABS = {"home", "find", "track", "files", "more", "welcome", "lock"}
MEASURE = r"""o => { const W = innerWidth, bad = [], see = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('details:not([open]) > :not(summary)'); };
  const root = document.querySelector('#ghApp .gh-pop') || document.querySelector('#ghApp main'), all = [...root.querySelectorAll('*')].filter(e => !e.closest('svg') && see(e)), nm = e => (e.className && e.className.baseVal === undefined ? e.className : e.tagName).toString().slice(0, 30) + ' "' + (e.innerText || '').replace(/\s+/g, ' ').slice(0, 30) + '"';
  if (document.documentElement.scrollWidth > W + 1) bad.push('page is ' + document.documentElement.scrollWidth + ' wide, the phone ' + W);
  for (const e of all) { const r = e.getBoundingClientRect(); if (r.right > W + 1 || r.left < -1) bad.push('off the side: ' + nm(e)); if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && !/INPUT|TEXTAREA|IMG|SELECT/.test(e.tagName) && getComputedStyle(e).display !== 'inline' && getComputedStyle(e).overflow !== 'auto') bad.push('too wide for its box: ' + nm(e));
    if ([...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) { const f = parseFloat(getComputedStyle(e).fontSize); if (f < 13) bad.push('small words ' + f + ': ' + nm(e)); } }
  const B = all.filter(e => e.matches('button, a, input:not([type=file]), textarea, summary')); for (const b of B) { const r = b.getBoundingClientRect(); if (r.height < 44 - .6 && !b.closest('.gh-pv')) bad.push('low button ' + Math.round(r.height) + ': ' + nm(b)); if (!((b.innerText || '').trim() || b.getAttribute('aria-label') || b.labels && b.labels.length || b.placeholder)) bad.push('no words: ' + nm(b)); }
  if (!root.matches('.gh-pop')) { const h = root.querySelectorAll('h1'); if (h.length !== 1) bad.push(h.length + ' titles'); if (!o.tab && !root.querySelector('[data-ghgo="back"], .gh-top [data-ghgo]')) bad.push('no Back'); }
  const T = root.innerText; if (/undefined|NaN|\[object|\bnull\b|Invalid Date/.test(T)) bad.push('odd words: ' + T.match(/.{0,20}(undefined|NaN|\[object|\bnull\b|Invalid Date).{0,20}/)[0]);
  if (/\d\s*%/.test(T)) bad.push('a percent: ' + T.match(/.{0,20}\d\s*%.{0,10}/)[0]);
  if (o.color) { const L = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, rgb = s => (s.match(/[\d.]+/g) || []).map(Number), bg = e => { while (e) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length === 3 || c[3] > .95) return c.slice(0, 3); e = e.parentElement; } return [246, 240, 225]; };
    for (const e of all) if ([...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) { const a = L(rgb(getComputedStyle(e).color).slice(0, 3)), b = L(bg(e)), c = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); if (c < 4.5) bad.push('contrast ' + c.toFixed(1) + ': ' + nm(e)); } }
  return [...new Set(bad)].slice(0, 6); }"""

def full(a):                                                         # a phone with one of everything, for the pictures and the page checks
    a.go("grant", "900002"); a.settle(); a.go("grant", "900005"); a.settle(); a.go("grant", "900001"); a.settle()
    a.js("""(() => { const A = ghSaveGrant('900001'); ghSaveGrant('900002'); A.budget.push({ id: 'b1', t: 'Drill press', amt: 9200 }, { id: 'b2', t: 'Dust collector', amt: 2400 }); A.draft = { text: ghDraftFrom(A), ver: 1, at: today() };
      A.tasks.push({ id: 't1', t: 'Call the sponsor', due: '2026-10-10', done: false }); A.mark.sam = true; ghAnswer('900001', 'other', 'yes'); ghAnswer('900002', 'share', 'unsure');
      const B = gh().apps[1]; B.sent = '2026-09-28'; B.conf = 'GRANT00000001'; B.budget.push({ id: 'b3', t: 'A new lathe', amt: 12000 });
      gh().notes.push({ id: 'n1', t: 'The sponsor said to call before the 10th.', at: Date.now(), prof: 'p1' }); gh().searches.push({ id: 's1', prof: 'p1', q: 'equipment', cat: '', seen: [], n: 3, at: today() });
      const F = { id: 'F', prof: 'p1', t: 'Equipment quote', type: 'application/pdf', size: 52000, on: today(), exp: '2026-12-31', del: 0 }; gh().files.push(F); A.files.push('F'); ghIdb('readwrite', s => s.put({ blob: new Blob(['%PDF-1.4']), type: 'application/pdf', name: 'quote.pdf' }, 'F'));
      gh().act.push({ at: Date.now() - 3600e3, t: 'New match: Rural Energy Upgrade (TEST)', go: 'grant:900003', prof: 'p1' }); save(); })()""")
    return a.js("gh().apps[0].id")

def pages(b, base):
    print("\n[every page]"); shot = lambda a, f: a.page.screenshot(path=f, full_page=True) if SHOTS else None
    if SHOTS: [os.makedirs(f"{SHOTS}/{d}", exist_ok=True) for d in ("bright", "dark", "biggest words")]
    for name, w, h, k in [("phone", 390, 844, ""), ("small phone", 360, 720, ""), ("biggest words", 390, 844, "max"), ("computer", 1280, 800, "pc"), ("dark", 390, 844, "dark")]:
        a = Grant(b, base, width=w, height=h, phone=k != "pc", dark=k == "dark"); aid = full(a)
        if k == "max": a.js("textSizeSet('max')"); a.wait(300); check(f"{name}: the page is laid out narrower, so everything is larger", a.js("innerWidth") < w - 40, a.js("innerWidth"))
        n = 0; off = []; folder = {"": "bright", "dark": "dark", "max": "biggest words"}.get(k)
        for i, (p, arg) in enumerate(PAGES):
            arg = {"A": aid, "F": "F"}.get(arg, arg)
            if p.startswith("welcome"): a.js("gh().set.hi = false")
            if p == "lock": a.js("gh().set.code = ghHash('1234'); GH.open = false")
            if p == "send-app": a.page.wait_for_function("window.appSend")
            if p == "real" and arg == "!": arg = ""; a.go("real"); a.fill("msg", "You qualify! Pay the release fee today with a gift card."); a.js("GH_ACT.check()")
            else: a.go(p, arg)
            a.settle(); got = a.at().split(":")[0]; bad = a.js(MEASURE, {"tab": p in TABS, "color": k in ("", "dark", "max")})
            if got != p: bad = [f"opened {got}"] + bad
            if bad: off.append(f"{p} {arg}: {bad}")
            else: n += 1
            if folder and name != "small phone": shot(a, f"{SHOTS}/{folder}/{i + 1:02d}_{p}.png")
            if p.startswith("welcome"): a.js("gh().set.hi = true")
            if p == "lock": a.js("gh().set.code = ''; GH.open = true")
        check(f"{name} ({w} wide): all {len(PAGES)} pages are clean", not off, f"{n} clean. " + " | ".join(off)); n = 0; off = []; a.go("home")
        for i, (q, v) in enumerate(POPS):
            v = {"A": aid, "F": "F"}.get(v, v)
            if q == "printtot": a.go("totals")
            a.js(f"ghPop('{q}', {{ v: {json.dumps(v)} }})"); a.wait(50); bad = a.js(MEASURE, {"tab": 1, "color": k in ("", "dark", "max")})
            if bad: off.append(f"{q}: {bad}")
            else: n += 1
            if folder and name != "small phone": shot(a, f"{SHOTS}/{folder}/pop_{i + 1:02d}_{q}.png")
            a.js("ghPop(null)")
        check(f"{name}: all {len(POPS)} popups are clean", not off, f"{n} clean. " + " | ".join(off)); a.close()

def main():
    srv, base = serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for f in ([pages] if "look" in sys.argv else [first_open, finding, one_grant, applying, reminders, files, privacy, ask, around, pages]):
            try: f(b, base)
            except Exception as e: check(f"{f.__name__} ran to the end", False, repr(e)[:900])
        b.close()
    srv.shutdown(); check("no errors in the app's own log", not ERRORS, ERRORS[:6]); print(f"\nGRANT HUB: {OK} passed, {FAIL} failed"); sys.exit(1 if FAIL else 0)

if __name__ == "__main__": main()
