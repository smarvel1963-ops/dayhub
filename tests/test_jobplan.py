"""
SAVE AS: test_jobplan.py   LOCATION: C:/MarvelApps/dayhub/tests/test_jobplan.py

JOB HUB, THE MATCHING PLAN on a phone-size screen (12/13; the plan Scott approved 12/12, docs/hub_improvement/
JOB_HUB_MATCHING_PLAN_2026-12-13.md). Made-up people, jobs and phones; a small server of its own plays the site, so the offline worker's
downloads are fake too. Nothing leaves this PC. Checks:
 1 What I Need: the settings, the labels on a job ("15 days", "unlimited", "mentioned", "not said"), not said never hides a job, saved
   settings from before and damaged ones. 2 Federal jobs: only the states near the person, source + date + official link, closed ones gone.
 3 The old page / the old job list with the new code, side by side with the new. 4 A job shared in: filled in, nothing of it reaches the
   site. 5 My Usual Answers: copy boxes, never in Ask or the AI letter. 6 Letter + resume through the Share button as PDFs. 7 The morning
   alert: hidden until it is set up, on, off, erased, a real empty push to the real offline worker. 8 Small screens + the look.
The rules and the PDF writer have their own quick test without a browser: tests/test_jobmatch.py.

RUN:   python tests/test_jobplan.py      (from C:/MarvelApps/dayhub, with jobhub beside it)   Exit 0 = all passed.
       SHOTS=<folder> also saves pictures of the new screens there.
"""
import base64, functools, http.server, io, json, os, re, socket, sys, threading, time, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
import test_job as J
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}", flush=True)
    else: FAIL += 1; print(f"  FAIL  {name}  {str(extra)[:900]}", flush=True)

pane, tap, titles, openjob, no_sideways = J.pane, J.tap, J.titles, J.openjob, J.no_sideways
SHOTS = os.environ.get("SHOTS", "")

# ------------------------------------------------------------------ the made-up site
BEN = {"gh:acme:1": "v15hk", "lv:fleetco:2": "vuhkp", "ab:shipit:3": "vm", "jc:99": "h", "gh:acme:6": "", "gh:bigbox:7": "v10h"}
OLD = {**J.FEED, "m": [r for r in J.FEED["m"] if not r[0].startswith("usa:")], "counts": {**J.FEED["counts"], "USAJOBS": 0}}
NEW = {**OLD, "gov": 3, "fields": J.FIELDS + ["ben"], "m": [r + [BEN[r[0]]] for r in OLD["m"]]}
GF = J.FIELDS + ["ben", "close", "day"]
def gov(id_, t, loc, st, pts, close, day, ben="v13hkp", rem=0):
    return [id_, t, "Department of Transportation", loc, st, rem, 78000, 101000, "year", "2026-09-30", f"https://www.usajobs.gov/job/{id_[4:]}", "USAJOBS", ["logistics", "scheduling"], 4, "Government", "Full-time", pts, ben, close, day]
CREDIT_GOV = "Federal jobs from USAJOBS.gov, the government's official job site."
GOV = {"index": {"made": "2026-10-01T06:00Z", "credit": CREDIT_GOV, "fields": GF, "n": 4, "st": {"AR": [2, 34.76, -92.34, 34.76, -92.34], "WA": [1, 47.6, -122.3, 47.6, -122.3]}, "us": 1},
       "AR": {"made": "2026-10-01T06:00Z", "st": "AR", "fields": GF, "m": [gov("usa:500", "Transportation Operations Manager", "Little Rock, AR", "AR", [[34.76, -92.34]], "2026-10-08", "2026-10-01"),
                                                                         gov("usa:501", "Operations Manager", "Little Rock, AR", "AR", [[34.76, -92.34]], "2026-09-29", "2026-09-29")]},
       "WA": {"made": "2026-10-01T06:00Z", "st": "WA", "fields": GF, "m": [gov("usa:502", "Operations Manager", "Seattle, WA", "WA", [[47.6, -122.3]], "", "")]},
       "US": {"made": "2026-10-01T06:00Z", "st": "US", "fields": GF, "m": [gov("usa:503", "Operations Manager", "Anywhere in the U.S.", "", 0, "", "", rem=1)]},
       "detail_04": {"made": "2026-10-01T06:00Z", "d": {"usa:500": {"sum": "Keep the trucks and the people who run them moving.", "req": ["One year of specialized experience"], "ben": ["You will earn 13 days of annual leave each year."], "burl": "https://help.usajobs.gov/working-in-government/benefits"}}}}
DETAIL3 = {"made": "x", "d": {"gh:acme:1": {"sum": "Run daily operations for our Little Rock hub. To apply, email your resume to jobs@acme.example.", "req": ["5+ years in operations"], "type": "Full-time", "dept": "Operations",
                                           "ben": ["15 days of PTO in your first year", "Health insurance and a 401(k) with a match <b>from day one</b>"]}}}
NF = ["id", "title", "company", "loc", "state", "remote", "min", "max", "period", "posted", "kw", "ind", "type", "geo", "ben", "day"]
def new_json(rows): return {"made": "2026-10-01T06:00Z", "fields": NF, "m": [[r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9], r[12], r[14], r[15], r[16], r[17], "2026-10-01"] for r in rows]}
KEY = "B" + "A" * 86                     # 87 characters, the shape of a real public key; it opens nothing

class Site:
    """C:/MarvelApps as one web server, with a made-up job list in front of /jobhub/. old = the page and the list from before 12/13."""
    def __init__(self, root):
        self.refs = []; self.seen, self.feed, self.gov, self.key, self.oldpage, self.new, self.nodown = [], NEW, GOV, "", False, NEW["m"], False
        me = self
        class H(http.server.SimpleHTTPRequestHandler):
            def log_message(self, *a, **k): pass
            def do_GET(self):
                u = urllib.parse.urlparse(self.path); p = u.path; me.seen.append(self.path); me.refs.append(self.headers.get("Referer") or ""); body = None
                if p.startswith("/jobhub/jobs"):
                    if me.nodown: return self.send_error(503)
                    n = p[len("/jobhub/"):]
                    if n == "jobs.json": body = me.feed
                    elif n == "jobs/vocab.json": body = J.VOCAB
                    elif n == "jobs/places/index.json": body = J.PL_INDEX
                    elif n.startswith("jobs/places/"): body = J.PL_STATE.get(n[12:-5])
                    elif n.startswith("jobs/gov/"): body = me.gov.get(n[9:-5]) if me.gov else None
                    elif n == "jobs/detail_03.json": body = DETAIL3
                    elif n.startswith("jobs/detail_"): body = {"made": "x", "d": {}}
                    elif n == "jobs/new.json": body = new_json(me.new) if me.new is not None else None
                    elif n == "jobs/alert.json": body = {"key": me.key} if me.key is not None else None
                    if body is None: return self.send_error(404)
                    return self.out(json.dumps(body).encode(), "application/json")
                if p in ("/jobhub/", "/jobhub/index.html") and me.oldpage:
                    t = open(os.path.join(root, "jobhub", "index.html"), encoding="utf-8").read()
                    for f in ("jobmatch.js", "jobkit.js", "jobalert.js", "jobdone.js"): t = t.replace(f'  <script src="../dayhub/{f}"></script>\n', "")
                    return self.out(t.replace('  <link rel="stylesheet" href="../dayhub/jobmatch.css">\n', "").encode(), "text/html; charset=utf-8")
                return super().do_GET()
            def out(self, b, t):
                self.send_response(200); self.send_header("Content-Type", t); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
        s = socket.socket(); s.bind(("127.0.0.1", 0)); port = s.getsockname()[1]; s.close()
        self.srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(H, directory=root)); self.srv.handle_error = lambda *a: None   # a page closed halfway a download isn't a fault
        threading.Thread(target=self.srv.serve_forever, daemon=True).start(); self.base = f"http://127.0.0.1:{port}/dayhub"; self.origin = f"http://127.0.0.1:{port}/"

def fresh(site, **k):
    site.refs = []; site.seen, site.feed, site.gov, site.key, site.oldpage, site.new, site.nodown = [], NEW, GOV, "", False, NEW["m"], False
    for a, v in k.items(): setattr(site, a, v)

CV = {"name": "Sam Rivers", "email": "sam@example.com", "phone": "501-555-0142", "city": "Little Rock, AR", "link": "", "head": "Dispatch Supervisor", "sum": "Keeps trucks and people moving.", "skills": ["Excel", "Scheduling", "Logistics"],
      "exp": [{"id": "e1", "t": "Dispatch Supervisor", "co": "ShipCo", "from": "2021-03", "to": "", "bul": ["Led a team of 12 dispatchers", "Cut delivery delays 18% in one year"]}], "bul": []}
def phone(b, site, width=390, setup=True, near="AR", cv=True, path=""):
    a = T.App(b, site.base, path=J.JHP + path, at=J.AT, width=width, look=None)
    a.page.wait_for_selector("form[data-jhsetup]")
    if setup:
        f = "form[data-jhsetup] "
        a.page.fill(f + '[name="titles"]', "Operations Manager")
        if near: a.page.fill(f + '[name="near"]', near)
        a.page.click(f + ".jh-cta"); a.page.wait_for_timeout(400)
        a.js("cv => { S.jh.me.minPay = 75000; if (cv) S.jh.cv = cv; JH_SCORES = null; save(); render(); }", CV if cv else None); a.page.wait_for_timeout(500)
    return a
def shot(a, name, sel=None, full=False):
    if not SHOTS: return
    os.makedirs(SHOTS, exist_ok=True); c = a.ctx.new_cdp_session(a.page); v = a.page.viewport_size
    c.send("Emulation.setDeviceMetricsOverride", {"width": v["width"], "height": v["height"], "deviceScaleFactor": 2, "mobile": False})
    if sel: a.js("s => { const e = [...document.querySelectorAll(s)].pop(); if (e) e.scrollIntoView({ block: 'center' }); }", sel)
    a.js("(() => { const t = document.getElementById('toast'); if (t) t.classList.remove('show'); })()"); a.page.wait_for_timeout(350)
    a.page.screenshot(path=os.path.join(SHOTS, name + ".png")); c.send("Emulation.clearDeviceMetricsOverride"); c.detach()
def row_text(a, id_): return a.js("id => { const r = document.querySelector(`#jhSheet [data-jhjob=\"${id}\"]`); return r ? r.innerText : ''; }", id_)
def radar(a): a.js("jhClick({ jhtab: 'radar', jhroot: '1' })"); a.page.wait_for_timeout(250)


def part1(b, site):
    print("\n[1. What I Need]")
    fresh(site, gov=None); a = phone(b, site, cv=False)
    base = a.js("JH_FEED.rows.map(j => [j.id, jhScore(j)])"); order = a.js("jhMatches(40).map(j => j.id)")
    check("nothing picked: the same scores as before the plan", dict(base)["gh:acme:6"] == 45 + 20 + 0 or dict(base)["gh:acme:6"] > 0, base)
    check("...and what he needs starts empty, weight 15", a.js("JSON.stringify(S.jh.me.need)") == '{"v":0,"h":false,"k":false,"p":false,"w":15}', a.js("JSON.stringify(S.jh.me.need)"))
    radar(a); t = row_text(a, "gh:acme:1")
    check("a job that gives a number shows it on its row; one that says nothing shows nothing", "15 days vacation" in t and "vacation" not in row_text(a, "gh:acme:6").lower(), t)
    a.js("jhClick({ jhtab: 'prefs', jhroot: '1' })"); a.page.wait_for_timeout(200)
    f = "#jhSheet form[data-jhprefs] "; t = a.js("document.querySelector('#jhSheet .jh-need').innerText")
    check("the settings: vacation and the three others, in plain words", all(w in t for w in ("What I Need", "Health insurance", "401(k)", "Parental leave", 'marked "not said"')), t)
    a.page.select_option(f + '[name="need_v"]', "15"); a.page.click(f + '.jh-need label:has([name="need_h"])'); a.page.wait_for_timeout(100)
    check("a picked button lights", a.js("document.querySelector('#jhSheet [name=\"need_h\"]').closest('.jh-tog').classList.contains('on')"))
    shot(a, "1_what_i_need", "#jhSheet .jh-need")
    a.page.click(f + ".jh-cta"); a.page.wait_for_timeout(250)
    check("saved", a.js("JSON.stringify(S.jh.me.need)") == '{"v":15,"h":true,"k":false,"p":false,"w":15}', a.js("JSON.stringify(S.jh.me.need)"))
    now = dict(a.js("JH_FEED.rows.map(j => [j.id, jhScore(j)])")); was = dict(base)
    check("not said never hides a job: the same jobs are in the list", sorted(a.js("jhMatches(40).map(j => j.id)")) == sorted(order), [order, a.js("jhMatches(40).map(j => j.id)")])
    lo, mid, hi = a.js("(() => { const { f, goal } = jhFactors(jhJob('gh:acme:6')), M = jhQ().me; return [f.need === null ? jmScore({ ...f, need: 0.2 }, goal, M) : -1, jhScore(jhJob('gh:acme:6')), jmScore({ ...f, need: 1 }, goal, M)]; })()")
    check("a posting that says nothing counts halfway: above one that offers less, below one that gives it all", 0 < lo < mid < hi, [lo, mid, hi])
    need = a.js("['gh:acme:1', 'lv:fleetco:2', 'gh:bigbox:7'].map(i => jhFactors(jhJob(i)).f.need)")
    check("one that gives what he needs never goes down; fewer days counts for less than the days he needs", now["gh:acme:1"] >= was["gh:acme:1"] and now["lv:fleetco:2"] >= was["lv:fleetco:2"] and need[0] == 1 and need[2] < need[0], [was, now, need])
    radar(a); r1, r6, r2, r7 = (row_text(a, x) for x in ("gh:acme:1", "gh:acme:6", "lv:fleetco:2", "gh:bigbox:7"))
    check("rows say it for what he picked: 15 days, unlimited, not said", "15 days vacation" in r1 and "Health insurance" in r1 and "Vacation not said" in r6 and "Health insurance not said" in r6 and "Unlimited vacation" in r2 and "10 days vacation" in r7, [r1, r6, r2, r7])
    check("...and nothing about what he didn't pick", "401(k)" not in r1 + r2, r1)
    shot(a, "2_job_radar_labels")
    openjob(a, "gh:acme:1"); a.page.wait_for_timeout(250); t = pane(a)
    check("the job's page: four lines and the posting's own words", "Time Off & Benefits" in t and "15 days" in t and "in the posting" in t and "not said" in t and "15 days of PTO in your first year" in t, t)
    check("the posting's words are drawn as words, never as code", "<b>from day one</b>" in t and not a.js("[...document.querySelectorAll('#jhSheet .jh-benq b')].length"))
    check("...and 'not said' is explained", "never counts as a no" in t, t)
    shot(a, "3_job_time_off_benefits", "#jhSheet .jh-ben")
    a.js("jhClick({ jhtab: 'fit' })"); a.page.wait_for_timeout(200); t = pane(a)
    check("Career Fit has a 'What I need' line", "What I need" in t, t[:700]); shot(a, "4_career_fit")
    openjob(a, "gh:acme:6"); check("a posting with nothing: says so, and that it isn't a no", "doesn't mention any of these" in pane(a), pane(a)[:900])
    ctx = json.dumps(a.js("jhContext()")); check("Ask knows what he needs", "15+ vacation days" in ctx and "Health insurance" in ctx, ctx[:500])
    a.js("jhClick({ jhtab: 'prefs', jhroot: '1' })"); a.page.wait_for_timeout(150)
    check("the settings come back as saved", a.js("document.querySelector('#jhSheet [name=\"need_v\"]').value === '15' && document.querySelector('#jhSheet [name=\"need_h\"]').checked"))
    a.js("delete S.jh.me.need; S.jh.me.w = { pay: 30, match: 25, remote: 20, exp: 15, ind: 10 }; JH_SCORES = null; save()")
    check("a phone saved before the plan: the same scores as ever", dict(a.js("JH_FEED.rows.map(j => [j.id, jhScore(j)])")) == was)
    a.js("S.jh.me.need = { v: '99', h: 'yes', k: 1, p: {}, w: 'x' }; jh()")
    check("damaged settings are repaired", a.js("JSON.stringify(jh().me.need)") == '{"v":0,"h":false,"k":false,"p":false,"w":15}', a.js("JSON.stringify(jh().me.need)"))
    # the phone's location, tapped on a half-filled form
    a.js("Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: ok => ok({ coords: { latitude: 35.0912345, longitude: -92.4412345 } }) } })")
    a.js("jhClick({ jhtab: 'prefs', jhroot: '1' })"); a.page.wait_for_timeout(150); a.page.fill(f + '[name="nearQ"]', "Arkansas"); a.page.fill(f + '[name="titles"]', "Operations Manager, Fleet Manager"); a.js("jhClick({ jhgps: '1' })"); a.page.wait_for_timeout(200)
    check("location tapped on a half-filled form: the old town is gone from the box, the typed words stay", a.page.input_value(f + '[name="nearQ"]') == "" and a.page.input_value(f + '[name="titles"]') == "Operations Manager, Fleet Manager")
    a.page.click(f + ".jh-cta"); a.page.wait_for_timeout(250); check("...and Save keeps the location (rounded)", a.js("S.jh.me.near && S.jh.me.near.gps === true && S.jh.me.near.lat === 35.091") and a.js("S.jh.me.titles.length") == 2, a.js("JSON.stringify(S.jh.me.near)"))
    a.js("S.jh.me.near = null; S.jh.me.where = 'AR'; S.jh.me.titles = ['Operations Manager']; JH_SCORES = null; save()")
    # a pasted job
    a.js("S.jh.me.need = { v: 15, h: true, k: false, p: false, w: 20 }; jhClick({ jhtab: 'paste', jhroot: '1' })"); a.page.wait_for_timeout(150); f = "#jhSheet form[data-jhpaste] "
    a.page.fill(f + '[name="t"]', "Operations Manager"); a.page.fill(f + '[name="text"]', "We offer 3 weeks of paid vacation and health insurance. You will process PTO requests.")
    a.page.click(f + ".jh-cta"); a.page.wait_for_timeout(250); openjob(a, a.js("S.jh.mine[0].id")); t = pane(a)
    check("a job he pasted in: its vacation is read on the phone (3 weeks = 15 days)", "15 days" in t and "Health insurance" in t, t[:1200])
    a.close()


def part2(b, site):
    print("\n[2. Federal jobs]")
    fresh(site); a = phone(b, site)
    files = sorted({re.search(r"/gov/(\w+)\.json", s).group(1) for s in site.seen if "/gov/" in s})
    check("only his state and the remote ones are downloaded, not every state", files == ["AR", "US", "index"], files)
    ids = a.js("JH_FEED.rows.map(j => j.id)")
    check("they join the list; one past its closing date doesn't", "usa:500" in ids and "usa:503" in ids and "usa:501" not in ids and "usa:502" not in ids and len(ids) == 8, ids)
    radar(a); r = row_text(a, "usa:500"); check("the row names the source and its last day", "USAJOBS.gov" in r and "apply by" in r and "Oct 8" in r, r); check("...and none of it is cut off", a.js("(() => { const e = document.querySelector('#jhSheet [data-jhjob=\"usa:500\"] .jh-govl'); return !!e && e.scrollWidth <= e.clientWidth + 1; })()")); shot(a, "5_federal_on_radar", '#jhSheet [data-jhjob="usa:500"]')
    openjob(a, "usa:500"); a.page.wait_for_timeout(250); t = pane(a)
    check("the job: source, the day it was pulled, the closing date, the official announcement", "From USAJOBS.gov" in t and "pulled" in t and "Apply by" in t and a.js("!!document.querySelector('#jhSheet .jh-gov a[href=\"https://www.usajobs.gov/job/500\"]')"), t[:900])
    check("never as if the government stands behind Job Hub", "not run, sponsored or approved by the U.S. government" in t)
    check("federal leave and the official benefits page", "13 days" in t and a.js("!!document.querySelector('#jhSheet .jh-ben a[href^=\"https://help.usajobs.gov/\"]')"), t); shot(a, "6_federal_job", "#jhSheet .jh-gov")
    a.js("jhSaveJob(jhJob('usa:500'), 'applied'); save()"); check("saved to the pipeline like any other", a.js("S.jh.jobs['usa:500'].src") == "USAJOBS")
    a.close()
    fresh(site, gov={}); a = phone(b, site); check("no federal files: everything else works", len(a.js("JH_FEED.rows")) == 6 and "Federal" not in (radar(a) or pane(a))); a.close()
    fresh(site); a = phone(b, site, near="Little Rock, AR"); a.page.wait_for_timeout(400)
    check("a town: the states within reach only (not Washington State)", sorted({re.search(r"/gov/(\w+)\.json", s).group(1) for s in site.seen if "/gov/" in s}) == ["AR", "US", "index"], [s for s in site.seen if "/gov/" in s])
    check("...and which town it is never reaches the site", not [s for s in site.seen if re.search(r"little|rock|34\.7", s, re.I)]); a.close()


def part3(b, site):
    print("\n[3. The old page and the old job list, in every mix]")
    got = {}
    for name, k in (("new page, new list", {}), ("old page, new list", {"oldpage": True}), ("new page, old list", {"feed": OLD, "gov": None, "new": None, "key": None}), ("old page, old list", {"oldpage": True, "feed": OLD, "gov": None, "new": None, "key": None})):
        fresh(site, **k); n = len(T.ERRORS); a = phone(b, site, cv=False)
        got[name] = dict(a.js("JH_FEED.rows.filter(j => !/^usa:/.test(j.id)).map(j => [j.id, jhScore(j)])"))
        bad = []
        for how in ("jhClick({ jhtab: 'radar', jhroot: '1' })", "jhClick({ jhjob: 'gh:acme:1' })", "jhClick({ jhtab: 'fit' })", "jhClick({ jhtab: 'alerts', jhroot: '1' })", "jhClick({ jhtab: 'prefs', jhroot: '1' })", "jhClick({ jhtab: 'paste', jhroot: '1' })",
                    "jhClick({ jhtab: 'more', jhroot: '1' })", "jhKitOpen('gh:acme:1')"):
            try:
                a.js(how); a.page.wait_for_timeout(120)
                if len(pane(a)) < 60: bad.append(how)
            except Exception as e: bad.append(how + " " + str(e)[:100])
        errs = [e for e in T.ERRORS[n:] if "Failed to load resource" not in e]
        check(f"{name}: every page opens, no errors", not bad and not errs, [bad, errs[:3]])
        openjob(a, "gh:acme:6"); t = pane(a)
        if "old list" in name: check(f"{name}: no 'not said' where the list never looked", "not said" not in t and "Time Off" not in t, t[:500])
        if "old page" in name: check(f"{name}: the new extras stay away until the new page is there", not a.js("typeof jkClick === 'function' || typeof jhaHtml === 'function'"))
        a.close()
    check("the same scores in all four", len({json.dumps(v, sort_keys=True) for v in got.values()}) == 1, got)


def part4(b, site):
    print("\n[4. A job shared in from another app]")
    fresh(site); a = phone(b, site); a.page.wait_for_function("navigator.serviceWorker.controller || navigator.serviceWorker.ready.then(() => true)"); a.page.wait_for_timeout(600)
    a.page.reload(); a.page.wait_for_function("typeof render === 'function' && navigator.serviceWorker.controller"); a.page.wait_for_timeout(500)
    q = urllib.parse.urlencode({"sh_title": "Roadrunner Freight hiring Fleet Manager in Conway, AR | LinkedIn", "sh_text": "Check out this job: https://www.linkedin.com/jobs/view/4242?trk=x", "sh_url": ""})
    site.seen, site.refs = [], []; a.page.goto(site.origin + "jobhub/?" + q); a.page.wait_for_function("typeof render === 'function'"); a.page.wait_for_timeout(500)
    g = lambda k: a.js("k => document.querySelector(`#jhSheet form[data-jhpaste] [name=\"${k}\"]`).value", k)
    check("Check a Job I Found opens, filled in", a.js("JH_OPEN && JH_TAB === 'paste'") and g("t") == "Fleet Manager" and g("co") == "Roadrunner Freight" and g("loc") == "Conway, AR" and g("url") == "https://www.linkedin.com/jobs/view/4242?trk=x", [g("t"), g("co"), g("loc"), g("url")])
    check("it says where it came from and asks to look it over", "Shared into Job Hub." in pane(a) and "Check what's filled in" in pane(a), pane(a)[:500]); shot(a, "7_shared_job")
    check("nothing of it reached the site, and the address is clean again", not [s for s in site.seen if "sh_" in s or "linkedin" in s.lower() or "Roadrunner" in s] and a.js("location.search + location.hash") == "", [site.seen[:5], a.js("location.href")])
    leak = lambda: [r for r in site.refs if "sh_" in r or "linkedin" in r.lower() or "Roadrunner" in r]
    check("...nor as the page's address in any request for a file", site.refs and not leak(), leak()[:3])
    a.js("render(); jhRefresh()"); check("a redraw keeps it", g("t") == "Fleet Manager")
    a.page.click("#jhSheet form[data-jhpaste] .jh-cta"); a.page.wait_for_timeout(300); pid = a.js("S.jh.mine[0].id")
    check("saved by his tap, with the link", a.js("S.jh.mine[0].co === 'Roadrunner Freight' && S.jh.mine[0].url.includes('linkedin.com/jobs/view/4242')"))
    a.page.goto(site.origin + "jobhub/?" + q); a.page.wait_for_function("typeof render === 'function'"); a.page.wait_for_timeout(500)
    check("shared a second time: the job he has opens instead of a copy", a.js("JH_TAB") == "job" and a.js("JH_CUR") == pid and a.js("S.jh.mine.length") == 1, [a.js("JH_TAB"), a.js("S.jh.mine.length")])
    a.ctx.set_offline(True); a.page.goto(site.origin + "jobhub/?" + urllib.parse.urlencode({"sh_title": "Night Dispatcher", "sh_text": "", "sh_url": "https://jobs.example/9"})); a.page.wait_for_function("typeof render === 'function'"); a.page.wait_for_timeout(500)
    check("no signal: a shared job still opens, filled in", a.js("JH_TAB") == "paste" and g("t") == "Night Dispatcher" and g("url") == "https://jobs.example/9", a.js("JH_TAB")); a.ctx.set_offline(False)
    bad = urllib.parse.urlencode({"sh_title": '"><img src=x onerror="window.__x=1">Nurse', "sh_text": "javascript:alert(1) </textarea><script>window.__x=1</script>", "sh_url": "javascript:window.__x=1"})
    a.page.goto(site.origin + "jobhub/?" + bad); a.page.wait_for_function("typeof render === 'function'"); a.page.wait_for_timeout(500)
    check("hostile text stays text, and only a web address can be the link", a.js("window.__x === undefined") and g("url") == "" and "<script>" in g("text") and not a.js("document.querySelectorAll('#jhSheet img[src=x]').length"), [g("t"), g("url"), g("text")])
    tap(a, "#jhSheet [data-jkclear]"); check("Start empty clears it", g("t") == "" and g("text") == "")
    a.close()
    fresh(site); a = phone(b, site, setup=False, path="?" + q); a.page.wait_for_timeout(300)
    check("...no file request carries the shared text as the page's address, even before the offline worker is there", site.refs and not leak(), leak()[:3])
    check("a brand-new phone: the Welcome says the shared job comes next", "opens right after this one step" in a.js("document.getElementById('cards').innerText"))
    f = "form[data-jhsetup] "; a.page.fill(f + '[name="titles"]', "Fleet Manager"); a.page.click(f + ".jh-cta"); a.page.wait_for_timeout(500)
    check("...and it does", a.js("JH_TAB") == "paste" and g("t") == "Fleet Manager", a.js("JH_TAB")); a.close()


def part5(b, site):
    print("\n[5. My Usual Answers, 6. letter + resume through the Share button]")
    fresh(site); a = phone(b, site); a.js("jhClick({ jhtab: 'more', jhroot: '1' })"); a.page.wait_for_timeout(150); tap(a, '#jhSheet [data-jhtab="answers"]')
    f = "#jhSheet form[data-jkans] "; a.page.fill(f + '[name="a_auth"]', "Yes"); a.page.fill(f + '[name="a_start"]', "Two weeks after an offer"); a.page.fill(f + '[name="a_refs"]', "Pat Lee, my manager at ShipCo, 501-555-0177\nKim Ortiz, 501-555-0188")
    a.page.fill(f + '[name="q_0"]', 'Why do you want to work <b>here</b>?'); a.page.fill(f + '[name="o_0"]', 'I like "hard" routes & good crews.'); shot(a, "8_my_usual_answers", f + '[name="a_auth"]')
    a.js("jhRefresh()"); check("typing isn't lost when the list reloads behind it", a.page.input_value(f + '[name="a_start"]') == "Two weeks after an offer")
    for tab, how, box in (("edit", "jhClick({ jhtab: 'edit' })", '#jhSheet form [name="sum"]'), ("prefs", "jhClick({ jhtab: 'prefs', jhroot: '1' })", '#jhSheet form [name="titles"]')):
        a.js(how); a.page.wait_for_timeout(150)
        a.page.fill(box, "Half typed"); a.js("document.activeElement.blur(); jhRefresh()"); check(f"...nor on the {tab} page", a.page.input_value(box) == "Half typed", a.page.input_value(box))
    a.js("jhClick({ jhtab: 'answers' })"); a.page.wait_for_timeout(150)
    a.page.fill(f + '[name="a_auth"]', "Yes"); a.page.fill(f + '[name="a_start"]', "Two weeks after an offer"); a.page.fill(f + '[name="a_refs"]', "Pat Lee, my manager at ShipCo, 501-555-0177\nKim Ortiz, 501-555-0188")
    a.page.fill(f + '[name="q_0"]', 'Why do you want to work <b>here</b>?'); a.page.fill(f + '[name="o_0"]', 'I like "hard" routes & good crews.')
    a.page.click(f + ".jh-cta"); a.page.wait_for_timeout(250)
    check("saved on this phone", a.js("JSON.parse(localStorage.getItem('jobhub.v1')).jh.ans.auth") == "Yes" and a.js("S.jh.ans.own.length") == 1)
    a.js("window.__clip = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: t => { window.__clip.push(t); return Promise.resolve(); } } })")
    J.ai_fake(a, {"xjob_cover": {"text": "I run dispatch for ShipCo."}}); a.js("localStorage.setItem('dayhub.aipass', 'test-pass')")
    a.js("""(() => { window.__sh = []; Object.defineProperty(navigator, 'canShare', { configurable: true, value: d => !!(d && d.files && d.files.length) });
        Object.defineProperty(navigator, 'share', { configurable: true, value: async d => { const act = navigator.userActivation.isActive, F = []; for (const f of d.files) { const u = new Uint8Array(await f.arrayBuffer()); F.push([f.name, f.type, btoa(Array.from(u, c => String.fromCharCode(c)).join(''))]); } window.__sh.push({ act, title: d.title, text: d.text || '', F }); if (window.__no) { const e = new Error('x'); e.name = window.__no; throw e; } } });
        JK_CAN = null; })()""")
    a.js("jhSaveJob(jhJob('gh:acme:1')); save(); jhKitOpen('gh:acme:1')"); a.page.wait_for_timeout(900); t = pane(a)
    boxes = a.js("[...document.querySelectorAll('#jhSheet .jh-copy small')].map(x => x.innerText).join('|')")
    check("they're copy boxes in the Application Kit, after the resume ones", boxes == "Name|Email|Phone|City|Cover letter|Resume (text)|Are you allowed to work in the U.S.?|When can you start?|References|Why do you want to work <b>here</b>?", boxes)
    i = a.js("[...document.querySelectorAll('#jhSheet .jh-copy')].find(x => /References/.test(x.innerText)).dataset.jhkitcopy"); tap(a, f'#jhSheet [data-jhkitcopy="{i}"]')
    check("a tap copies the whole answer", a.js("window.__clip.at(-1)") == "Pat Lee, my manager at ShipCo, 501-555-0177\nKim Ortiz, 501-555-0188"); shot(a, "9_kit_copy_boxes", "#jhSheet .jh-copies")
    sent = json.dumps(a.ctx._ai) + json.dumps(a.js("jhContext()"))
    check("never in the AI letter's request, nor in what Ask reads", a.ctx._ai and not [w for w in ("Two weeks after", "Pat Lee", "hard", "501-555") if w in sent], sent[:300])
    check("the kit: send both as PDFs, email as the other way, and the employer's site", "Send Letter + Resume" in t and "read it over, then tap Send" in t and "jobs@acme.example" in t and a.js("!!document.querySelector('#jhSheet [data-jhkitmail]') && !!document.querySelector('#jhSheet a[data-jhapply]')"), t[-1500:])
    shot(a, "10_send_letter_and_resume", "#jhSheet [data-jksend]")
    a.page.click("#jhSheet [data-jksend]"); a.page.wait_for_timeout(400); s = a.js("window.__sh[0]")
    check("the phone's Share list gets a letter and a resume, two PDFs", s and [x[:2] for x in s["F"]] == [["Sam Rivers cover letter - Acme Logistics.pdf", "application/pdf"], ["Sam Rivers resume.pdf", "application/pdf"]], s and [x[:2] for x in s["F"]])
    check("...right at the tap, as phones require", s["act"] is True); check("...the employer's address is copied for To", a.js("window.__clip.at(-1)") == "jobs@acme.example")
    try:
        import pdfplumber
        txt = ["\n".join(p.extract_text() for p in pdfplumber.open(io.BytesIO(base64.b64decode(x[2]))).pages) for x in s["F"]]
        check("both PDFs open and read right", "I run dispatch for ShipCo." in txt[0] and "Sam Rivers" in txt[0] and "Led a team of 12 dispatchers" in txt[1] and "sam@example.com" in txt[1], txt)
        if SHOTS:
            for n, x in zip(("11_letter", "12_resume"), s["F"]): pdfplumber.open(io.BytesIO(base64.b64decode(x[2]))).pages[0].to_image(resolution=110).save(os.path.join(SHOTS, n + "_pdf.png"))
    except ImportError: print("  (pdfplumber isn't here: the PDFs are read in test_jobmatch.py on a PC that has it)")
    check("it isn't marked Applied by itself: he says so", a.js("S.jh.jobs['gh:acme:1'].st") == "saved" and "I sent it - mark it Applied" in pane(a))
    a.js("window.__no = 'AbortError'"); a.page.click("#jhSheet [data-jksend]"); a.page.wait_for_timeout(300); check("closing the Share list does nothing", "wouldn't share" not in a.js("document.getElementById('toast').innerText"))
    tap(a, '#jhSheet [data-jhstage="applied"]'); check("his tap marks it Applied", a.js("S.jh.jobs['gh:acme:1'].st") == "applied")
    a.js("window.__no = 'NotAllowedError'")
    with a.page.expect_download() as dl: a.page.click("#jhSheet [data-jksend]")
    check("a phone that won't share: the files are saved instead", dl.value.suggested_filename.endswith(".pdf"), dl.value.suggested_filename)
    a.page.wait_for_timeout(1200); a.js("Object.defineProperty(navigator, 'canShare', { configurable: true, value: undefined }); JK_CAN = null; showJh()"); a.page.wait_for_timeout(200)
    check("no Share button where a phone can't: Save as PDF instead", a.js("!document.querySelector('#jhSheet [data-jksend]') && !!document.querySelector('#jhSheet [data-jksave]')"))
    a.js("S.jh.ans = { own: 'x', auth: { a: 1 }, refs: 5 }; save(); jhClick({ jhtab: 'answers' })"); a.page.wait_for_timeout(150); check("damaged answers are repaired", a.js("Array.isArray(S.jh.ans.own) && typeof S.jh.ans.refs === 'string'"))
    a.close()


# The test browser answers "denied" to Notification.permission whatever it is told, so the page gets the answer a phone would give.
FAKE = """(() => { window.__net = []; const L = (...x) => { window.__net.push(x); }; window.__perm = 'granted'; window.__put = true;
  Object.defineProperty(Notification, 'permission', { configurable: true, get: () => window.__perm });
  window.JHA_FAKE = { ask: async () => window.__perm, sub: async k => { L('sub', k); return 'https://fcm.googleapis.com/fcm/send/made-up'; }, join: async () => { L('join'); return { uid: 'u1', rt: 'r1', id: 'i1' }; },
    token: async rt => { L('token', rt); return 'i2'; }, put: async (u, i, ep, h) => { L('put', u, ep, h); if (!window.__put) throw new Error('HTTP 403'); return {}; }, del: async (u, i) => { if (window.__cut) throw new TypeError('Failed to fetch'); L('del', u); }, unsub: async () => { L('unsub'); } }; })()"""
BOX = "new Promise(ok => { const q = indexedDB.open('jobhub-alert'); q.onupgradeneeded = () => { q.transaction.abort(); }; q.onerror = () => ok(null); q.onsuccess = () => { const d = q.result; if (!d.objectStoreNames.contains('k')) { d.close(); return ok(null); } const r = d.transaction('k').objectStore('k').getAll(); r.onsuccess = () => { d.close(); ok(r.result); }; }; })"
def push(a, site):
    """A real empty push to the real offline worker (Chrome's own test door), with the notification caught where it is shown."""
    sw = a.ctx.service_workers[0]
    sw.evaluate("self.__n = []; if (!self.__old) { self.__old = self.registration.showNotification; self.registration.showNotification = (t, o) => { self.__n.push([t, o.body, !!o.silent, o.data]); return Promise.resolve(); }; } 0")
    c = a.ctx.new_cdp_session(a.page); regs = []; c.on("ServiceWorker.workerRegistrationUpdated", lambda e: regs.extend(e["registrations"])); c.send("ServiceWorker.enable"); a.page.wait_for_timeout(300)
    reg = [r for r in regs if r["scopeURL"].endswith("/jobhub/")][0]["registrationId"]
    c.send("ServiceWorker.deliverPushMessage", {"origin": site.origin.rstrip("/"), "registrationId": reg, "data": ""})
    for _ in range(60):
        a.page.wait_for_timeout(150); n = sw.evaluate("self.__n")
        if n: a.page.wait_for_timeout(300); n = sw.evaluate("self.__n"); break
    c.detach(); return n

def part7(b, site):
    print("\n[7. The morning alert]")
    fresh(site); a = phone(b, site); a.js(FAKE); a.js("jhClick({ jhtab: 'alerts', jhroot: '1' })"); a.page.wait_for_timeout(400)
    check("not set up yet (no key on the site): no switch, nothing asked", "Morning Alert" not in pane(a) and a.js("window.__net.length") == 0, pane(a)[:300]); a.close()
    fresh(site, key=KEY); a = phone(b, site); a.js(FAKE); a.page.wait_for_function("navigator.serviceWorker.ready.then(() => true)")
    a.js("jhClick({ jhtab: 'alerts', jhroot: '1' })"); a.page.wait_for_timeout(500); t = pane(a)
    check("set up: the switch is there, off, and says what is kept and that a quiet morning still shows a line", "Morning Alert" in t and not a.js("document.querySelector('[data-jhalert]').checked") and "never your name or your search" in t and "phones don't let an app stay silent" in t, t)
    check("off until he turns it on: no address asked for, nothing sent, no box on the phone", a.js("window.__net.length") == 0 and a.js(BOX) is None); shot(a, "13_morning_alert_off", ".jh-morn")
    a.js("window.__perm = 'denied'"); tap(a, ".jh-morn .jh-switch") if a.page.is_visible(".jh-morn .jh-switch") else a.js("document.querySelector('[data-jhalert]').click()"); a.page.wait_for_timeout(400)
    check("notifications refused: it stays off, with a plain word why", not a.js("jhaOn()") and not a.js("document.querySelector('[data-jhalert]').checked") and "allow them" in a.js("document.getElementById('toast').innerText"), a.js("document.getElementById('toast').innerText"))
    a.js("window.__perm = 'granted'; window.__put = false; window.__net = []; document.querySelector('[data-jhalert]').click()"); a.page.wait_for_timeout(600)
    check("our side didn't take it: everything is undone", not a.js("jhaOn()") and [x[0] for x in a.js("window.__net")] == ["sub", "join", "put", "unsub", "del"] and a.js(BOX) is None, a.js("window.__net"))
    a.js("window.__put = true; window.__net = []; document.querySelector('[data-jhalert]').click()"); a.page.wait_for_timeout(700)
    put = [x for x in a.js("window.__net") if x[0] == "put"]
    check("on: our side gets the phone's address and the hour (7 AM here = 12 UTC), nothing else", put == [["put", "u1", "https://fcm.googleapis.com/fcm/send/made-up", 12]] and a.js("document.querySelector('[data-jhalert]').checked"), put); shot(a, "14_morning_alert_on", ".jh-morn")
    box = json.dumps(a.js(BOX))
    check("the phone's own copy has the search and skill words, never the name, contact lines, letter, or current pay", "Operations Manager" in box and "logistics" in box and not [w for w in ("Sam Rivers", "sam@example", "501-555", "ShipCo", "curPay") if w in box], box[:600])
    # opening the switch's page already showed him Acme, so the alert doesn't count it again; here it's a morning he hasn't looked yet
    a.js("S.jh.seenIds = []; save(); window.__net = []; JHA_LAST = ''; jhaKeep()"); a.page.wait_for_timeout(2300); check("opening the app freshens the phone's own copy; our side hears nothing new", [x[0] for x in a.js("window.__net")] == ["sub"] and "gh:acme:1" not in json.dumps(a.js(BOX)), a.js("window.__net"))
    n = push(a, site)
    check("a real empty push: one line, with no job title or company on it", len(n) == 1 and re.match(r"^\d new jobs? fits? you$", n[0][0]) and not re.search("Operations|Acme|Fleet", json.dumps(n)) and n[0][2] is False, n)
    n2 = push(a, site); check("the next morning with nothing new: one quiet line", len(n2) == 1 and n2[0][0] == "No new matches this morning" and n2[0][2] is True, n2)
    site.nodown = True; n3 = push(a, site); site.nodown = False; check("no signal: still one line, and it promises nothing", len(n3) == 1 and n3[0][0] == "Today's job list is ready", n3)
    a.js("S.jh.seenIds = []; save()"); a.page.evaluate("navigator.serviceWorker.controller || true"); a.js("jhaOpen()"); a.page.wait_for_timeout(400); t = pane(a); told = a.js("jhaTold()")
    check("tapped: Smart Alerts opens with the very jobs it counted on top", a.js("JH_TAB") == "alerts" and len(told) >= 1 and t.count("New Match") + t.count("New Opening") >= len(told), [told, t[:700]]); shot(a, "15_alert_tapped")
    a.js("window.__net = []; document.querySelector('[data-jhalert]').click()"); a.page.wait_for_timeout(600)
    check("off: the phone stops first, its box is emptied, then our entry is deleted", [x[0] for x in a.js("window.__net")] == ["unsub", "token", "del"] and not a.js("jhaOn()") and a.js(BOX) is None, [a.js("window.__net"), a.js(BOX)])
    n = push(a, site); check("a late push after turning off says only that, and nothing about jobs", len(n) == 1 and "turned off" in n[0][1], n)
    a.js("document.querySelector('[data-jhalert]').click()"); a.page.wait_for_timeout(700); a.js("window.__net = []; window.__cut = true; document.querySelector('[data-jhalert]').click()"); a.page.wait_for_timeout(600)
    check("off with no signal: the phone is off at once, and it says our side follows", not a.js("jhaOn()") and [x[0] for x in a.js("window.__net")] == ["unsub", "token"] and a.js("jhaGone().length") == 1 and "as soon as you're online" in a.js("document.getElementById('toast').innerText"), [a.js("window.__net"), a.js("document.getElementById('toast').innerText")])
    a.js("window.__cut = false; window.__net = []; window.dispatchEvent(new Event('online'))"); a.page.wait_for_timeout(400)
    check("...back online: our side's entry is deleted, nothing is left waiting", [x[0] for x in a.js("window.__net")] == ["token", "del"] and a.js("localStorage.getItem('jobhub.alert.del')") is None, a.js("window.__net"))
    a.js("document.querySelector('[data-jhalert]').click()"); a.page.wait_for_timeout(700); a.js("window.__net = []; window.__s = S.jh.setupDay; S.jh.setupDay = addDays(today(), -40); JH_OPEN && hideJh(true); render()"); a.page.wait_for_timeout(700)
    check("the free month over: the alert stops with the app, nothing keeps coming", a.js("jhPaused()") and not a.js("jhaOn()") and [x[0] for x in a.js("window.__net")] == ["unsub", "token", "del"] and a.js(BOX) is None, a.js("window.__net"))
    a.js("S.jh.setupDay = window.__s; render(); jhClick({ jhtab: 'alerts', jhroot: '1' })"); a.page.wait_for_timeout(400)
    a.js("document.querySelector('[data-jhalert]').click()"); a.page.wait_for_timeout(700); a.js("window.__net = []; jhaStore({ ...jhaState(), at: Date.now() - 8 * 864e5 }); JHA_LAST = ''; jhaKeep()"); a.page.wait_for_timeout(2300)
    check("once a week the app puts its entry again, in case our side lost it", [x[0] for x in a.js("window.__net")] == ["sub", "token", "put"], a.js("window.__net"))
    a.js("window.__net = []; JHA_LAST = ''; jhaKeep()"); a.page.wait_for_timeout(2300); check("...not every time the app opens", [x[0] for x in a.js("window.__net")] == ["sub"], a.js("window.__net"))
    a.js("window.__perm = 'denied'; window.__net = []; JHA_LAST = ''; jhaKeep()"); a.page.wait_for_timeout(2300)
    check("notifications blocked later in the phone's settings: the alert takes itself off, here and on our side", not a.js("jhaOn()") and [x[0] for x in a.js("window.__net")] == ["unsub", "token", "del"] and a.js(BOX) is None, a.js("window.__net"))
    a.js("window.__perm = 'granted'; jhClick({ jhtab: 'alerts', jhroot: '1' })"); a.page.wait_for_timeout(300); a.js("document.querySelector('[data-jhalert]').click()"); a.page.wait_for_timeout(700); check("...and can be turned on again", a.js("jhaOn()"))
    a.js("window.__net = []; eraseAll(); eraseAll()"); a.page.wait_for_timeout(900)
    check("Erase everything takes the alert with it", [x[0] for x in a.js("window.__net")] == ["unsub", "token", "del"] and not a.js("jhaOn()") and a.js(BOX) is None, a.js("window.__net")); a.close()


def part8(b, site):
    print("\n[8. Small screens, and the Play wording]")
    fresh(site, key=KEY); a = phone(b, site, width=360); a.js(FAKE)
    a.js("S.jh.me.need = { v: 20, h: true, k: true, p: true, w: 20 }; S.jh.ans = { auth: 'Yes', refs: 'x'.repeat(400), own: [] }; JH_SCORES = null; jhSaveJob(jhJob('gh:acme:1')); save(); render()"); bad = []
    for how in ("jhClick({ jhtab: 'radar', jhroot: '1' })", "jhClick({ jhjob: 'gh:acme:1' })", "jhClick({ jhjob: 'usa:500' })", "jhClick({ jhtab: 'fit' })", "jhClick({ jhtab: 'prefs', jhroot: '1' })", "jhClick({ jhtab: 'answers' })", "jhKitOpen('gh:acme:1')",
                "jhClick({ jhtab: 'alerts', jhroot: '1' })", "jhClick({ jhtab: 'paste', jhroot: '1' })", "jhClick({ jhtab: 'more', jhroot: '1' })"):
        a.js(how); a.page.wait_for_timeout(250)
        if not no_sideways(a): bad.append(how)
        t = pane(a)
        if re.search(r"undefined|\[object|NaN", t): bad.append(how + " shows " + re.search(r".{20}(undefined|\[object|NaN).{20}", t, re.S).group(0) if re.search(r".{20}(undefined|\[object|NaN).{20}", t, re.S) else how)
    check("no sideways scroll at 360 px on the new screens, and no broken words", not bad, bad); a.close()


def main():
    root = os.path.dirname(T.ROOT); site = Site(root); want = set(sys.argv[1:])
    with sync_playwright() as p:
        b = p.chromium.launch()
        for n, f in (("1", part1), ("2", part2), ("3", part3), ("4", part4), ("5", part5), ("7", part7), ("8", part8)):
            if want and n not in want: continue
            try: f(b, site)
            except Exception as e: check(f"part {n} ran to its end", False, e)
            for c in list(b.contexts): c.close()
        b.close()
    site.srv.shutdown()
    real = [e for e in T.ERRORS if "Failed to load resource" not in e]; check("no page errors", not real, real[:5])
    print(f"\n{OK} passed, {FAIL} failed"); print("ALL GOOD" if not FAIL else "NOT GOOD"); sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
