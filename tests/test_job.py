"""
SAVE AS: test_job.py   LOCATION: C:/MarvelApps/dayhub/tests/test_job.py

JOB HUB (app #12, Scott 11/14 "ad job hunt hub to list of aps", 11/15 his board, 11/17 "Job Hub" + his 15 page looks). Drives the real
Job Hub page (/jobhub/, job.js + jobtiles.css) on a phone-size screen with a frozen clock and a fake job list (no network). Checks:
Welcome; Career Command Center (tiles, top matches, categories, the bottom bar); Job Radar (matches, the dropdowns, search, a category,
hide); the job (Overview / Pay / Company / Requirements, Save Role, a real tap on Apply marks it Applied); Career Fit (the ring, the
breakdown with "not known", missing keywords); the Employer page (openings, insights, follow, its own board); Resume Studio (Key Impact,
plain checks, download); Edit My Resume (experience entries, skills); Tailor To a Job (adds only the words tapped as true); the Saved
Role Tracker (stages, interview, follow-up, notes); the Opportunity Pipeline; Smart Alerts + reminders; Check a Job I Found; What I'm
Looking For (work style, industries, experience, weights); what Ask reads (never current pay); damaged backup data; a feed that fails;
the engine hooks and no sideways scroll on any page.

RUN:   python tests/test_job.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}")
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}")

JHP = "/../jobhub/"
AT = "2026-10-01T08:00:00"          # a Thursday morning
FIELDS = ["id", "title", "company", "loc", "state", "remote", "min", "max", "period", "posted", "url", "src", "kw", "shard", "ind", "type", "geo"]
# 11/29 "geo": the job's map points (the real ones from tools/places.py for these towns)
GEO = {"Little Rock, AR": [[34.76, -92.34]], "Conway, AR": [[35.09, -92.4]], "Dallas, TX": [[32.79, -96.79]], "Washington, DC": [[38.9, -77.02]], "Memphis, TN": [[35.12, -89.97]]}
def row(id_, t, co, loc, st, rem, mn, mx, d, src, kw, sh=3, ind="", ty=""):
    return [id_, t, co, loc, st, rem, mn, mx, "year", d, f"https://jobs.example.com/{id_.replace(':', '-')}", src, kw, sh, ind, ty, GEO.get(loc, 0)]
FEED = {"made": "2026-10-01T06:00Z", "credit": "Jobs from employers' own boards, Jobicy and USAJOBS.", "counts": {"Greenhouse": 3, "Lever": 1, "Ashby": 1, "Jobicy": 1, "USAJOBS": 1},
        "fields": FIELDS, "m": [
    row("gh:acme:1", "Operations Manager", "Acme Logistics", "Little Rock, AR", "AR", 0, 70000, 90000, "2026-10-01", "Greenhouse", ["excel", "logistics", "scheduling", "leadership", "years:5"], 3, "Logistics", "Full-time"),
    row("lv:fleetco:2", "Fleet Operations Manager", "FleetCo", "Remote", "", 1, 85000, 105000, "2026-09-30", "Lever", ["logistics", "dispatch", "sql"]),
    row("ab:shipit:3", "Dispatcher", "ShipIt", "Dallas, TX", "TX", 0, 45000, 52000, "2026-09-29", "Ashby", ["dispatch", "customer service"], 5, "", "Part-time"),
    row("jc:99", "Senior Software Engineer", "Webby", "Remote", "", 1, 150000, 180000, "2026-09-28", "Jobicy", ["python", "aws"], 5, "Tech"),
    row("usa:123", "Operations Manager", "Department of Transportation", "Washington, DC", "DC", 0, 0, 0, "2026-09-27", "USAJOBS", ["budgeting"], 7, "Government"),
    row("gh:acme:6", "Warehouse Operations Manager", "Acme Logistics", "Conway, AR", "AR", 0, 60000, 70000, "2026-09-25", "Greenhouse", ["forklift", "inventory"], 3, "Logistics"),
    row("gh:bigbox:7", "Regional Operations Manager", "BigBox", "Memphis, TN", "TN", 0, 80000, 100000, "2026-09-26", "Greenhouse", ["management"], 7, "Retail")]}
DETAIL3 = {"made": FEED["made"], "d": {"gh:acme:1": {"sum": "Run daily operations for our Little Rock hub.", "req": ["5+ years in operations", "Advanced Excel"], "type": "Full-time", "dept": "Operations"}}}
# the phone's town lists (jobs/places/): ZIP prefix -> state, then one state's towns + ZIPs
PL_INDEX = {"made": FEED["made"], "credit": "Places: GeoNames postal codes (geonames.org), CC BY 4.0", "z3": {"720": "AR", "722": "AR", "381": "TN", "752": "TX"}}
PL_STATE = {"AR": {"st": "AR", "c": [["Conway", 35.09, -92.4], ["Little Rock", 34.76, -92.34], ["North Little Rock", 34.79, -92.29]], "z": {"72032": [35.08, -92.42], "72201": [34.75, -92.27]}},
            "TN": {"st": "TN", "c": [["Memphis", 35.12, -89.97]], "z": {"38103": [35.15, -90.05]}}}
VOCAB = {"made": FEED["made"], "words": ["excel", "logistics", "scheduling", "leadership", "dispatch", "sql", "cdl", "forklift", "inventory", "budgeting", "management", "customer service"]}

def feed_routes(ctx, fail=False):
    ctx._jobs = []
    def jobs(r):
        ctx._jobs.append(r.request.url)
        return r.fulfill(status=500, body="down") if fail else r.fulfill(json=FEED)
    ctx.route(re.compile(r"/jobhub/jobs\.json"), jobs)
    ctx.route(re.compile(r"/jobhub/jobs/detail_03\.json"), lambda r: r.fulfill(json=DETAIL3))
    ctx.route(re.compile(r"/jobhub/jobs/detail_\d\d\.json"), lambda r: r.fulfill(json={"made": FEED["made"], "d": {}}) if "detail_03" not in r.request.url else r.fallback())
    ctx.route(re.compile(r"/jobhub/jobs/vocab\.json"), lambda r: r.fulfill(json=VOCAB))
    ctx._places = []
    def places(r):
        name = re.search(r"/places/(\w+)\.json", r.request.url).group(1); ctx._places.append(name)
        if name == "index": return r.fulfill(json=PL_INDEX)
        return r.fulfill(json=PL_STATE[name]) if name in PL_STATE else r.fulfill(status=404, body="no")
    ctx.route(re.compile(r"/jobhub/jobs/places/\w+\.json"), places)
    ctx.route(re.compile(r"jobs\.example\.com"), lambda r: r.fulfill(body="<title>posting</title>the employer's posting", content_type="text/html"))

def ai_fake(a, answers, unknown=()):
    """The AI relay for Job Hub's own tasks (11/29 kit + import); everything else goes to the suite's usual fake relay."""
    a.ctx._ai = []
    def h(r):
        body = json.loads(r.request.post_data or "{}"); t = body.get("task")
        if t in unknown: a.ctx._ai.append(body); return r.fulfill(json={"error": "unknown task"})
        if t in answers: a.ctx._ai.append(body); return r.fulfill(json={"text": json.dumps(answers[t])})
        return r.fallback()
    a.ctx.unroute("**/macros/s/**"); a.ctx.route("**/macros/s/**", h)
def pane(a): return a.js("(document.querySelector('#jhSheet .jh-pane') || {}).innerText || ''")
def tap(a, sel): a.page.click(sel); a.page.wait_for_timeout(150)
def titles(a): return a.js("[...document.querySelectorAll('#jhSheet .jh-row .grow > b')].map(x => x.innerText)")
def pick(a, sel, val): a.page.select_option(sel, str(val)); a.page.wait_for_timeout(150)
def set_field(a, sel, val):
    a.js("([s, v]) => { const el = document.querySelector(s); el.value = v; el.dispatchEvent(new Event('input', {bubbles: true})); el.dispatchEvent(new Event('change', {bubbles: true})); }", [sel, val])
    a.page.wait_for_timeout(150)
def no_sideways(a): return a.js("document.documentElement.scrollWidth <= innerWidth + 1 && (!document.querySelector('#jhSheet .sheet-body') || document.querySelector('#jhSheet .sheet-body').scrollWidth <= innerWidth + 1)")
def phone(b, base, width=390, fail=False, setup=True):
    a = T.App(b, base, path=JHP, at=AT, width=width, look=None)
    feed_routes(a.ctx, fail)
    a.page.wait_for_selector("form[data-jhsetup]")
    if setup:
        f = "form[data-jhsetup] "
        a.page.fill(f + '[name="titles"]', "Operations Manager"); a.page.fill(f + '[name="near"]', "AR")
        a.page.click(f + ".jh-cta"); a.page.wait_for_timeout(300)
        a.js("S.jh.me.minPay = 75000; JH_SCORES = null; save(); render()"); a.page.wait_for_timeout(150)
    return a
class Mobile:                                                                  # a phone, not a computer: Big / Biggest lay the page out narrower (12/21)
    def __init__(self, b): self.b = b; self.browser_type = b.browser_type
    def new_context(self, **k): return self.b.new_context(is_mobile=True, has_touch=True, device_scale_factor=2, **k)
def openjob(a, id_): a.js(f"jhClick({{ jhjob: '{id_}' }})"); a.page.wait_for_timeout(250)


def main():
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()

        print("\n[1. Welcome: Your Next Move Starts Here]")
        a = phone(b, base, setup=False)
        check("Job Hub runs in its own mode with its own name", a.js("MODE === 'job' && APP_NAME === 'Job Hub' && APP_ID === 'jobhub'"))
        hello = a.js("document.querySelector('.jh-hello').innerText")
        check("the welcome: the gold logo, the sunset city, 'Your Next Move Starts Here', Find Jobs and the three promises",
              a.js("!!document.querySelector('.jh-hello .jh-logo') && !!document.querySelector('.jh-hello .jh-sky')") and "Your Next Move" in hello and "Starts Here" in hello
              and "Find Jobs" in hello and all(w in hello.replace("\n", " ") for w in ("Smarter Matches", "Faster Interviews", "Higher Earnings")), hello[:200])
        check("no Day Hub top screen or + button in Job Hub", a.js("getComputedStyle(document.getElementById('hero')).display === 'none' && getComputedStyle(document.getElementById('fab')).display === 'none'"))
        check("nothing downloads before setup", a.ctx._jobs == [], a.ctx._jobs)
        a.page.click("form[data-jhsetup] .jh-cta"); a.page.wait_for_timeout(150)
        check("setup needs a job title", not a.js("jhSet()"))
        a.page.fill('form[data-jhsetup] [name="titles"]', "Nurse"); a.page.fill('form[data-jhsetup] [name="near"]', "Remote"); a.page.select_option('form[data-jhsetup] [name="type"]', "Part-time")
        a.page.click("form[data-jhsetup] .jh-cta"); a.page.wait_for_timeout(200)
        check("Location 'Remote' and Job type save as remote-only and Part-time", a.js("jhSet() && S.jh.me.work.join() === 'remote' && S.jh.me.where === '' && S.jh.me.type === 'Part-time'"))
        a.close()

        a = phone(b, base)
        check("Find Jobs saves what they want (a state alone = anywhere in it, no lookup)", a.js("jhSet() && S.jh.me.titles[0] === 'Operations Manager' && S.jh.me.where === 'AR' && S.jh.me.work.length === 0 && S.jh.me.type === '' && S.jh.me.near === null")
              and a.ctx._places == [], a.ctx._places)
        check("the weights start at Scott's: pay 30, skills 25, location & work style 20, experience 15, industry 10",
              a.js("JSON.stringify(S.jh.me.w)") == json.dumps({"pay": 30, "match": 25, "remote": 20, "exp": 15, "ind": 10}, separators=(",", ":")))

        print("\n[2. Career Command Center]")
        home = a.js("document.getElementById('cards').innerText")
        check("Home is the Career Command Center", "Career" in home and "Command Center" in home and "Your personalized hub" in home, home[:160])
        check("today's list downloaded once", len(a.ctx._jobs) == 1 and "v=2026-10-01" in a.ctx._jobs[0], a.ctx._jobs)
        tiles = a.js("[...document.querySelectorAll('.jh-tile')].map(t => t.innerText.replace(/\\s+/g, ' ').trim()).join(' | ')")
        check("tiles: 3 Matches (+2 new), 0 Interviews this week, Top Salary $105K", tiles == "3 Matches +2 new | 0 Interviews This week | $105K Top Salary Fleet Operations Manager", tiles)
        nofloor = a.js("(() => { S.jh.me.minPay = 0; JH_SCORES = null; const s = jhScore(jhJob('gh:acme:6')); S.jh.me.minPay = 75000; JH_SCORES = null; return s; })()")
        check("no pay floor set: any posted pay counts in full (75)", nofloor == 75, nofloor)
        check("an on-site job outside their state counts halfway on location (Memphis: 65)", a.js("jhScore(jhJob('gh:bigbox:7'))") == 65, a.js("jhScore(jhJob('gh:bigbox:7'))"))
        check("Top Job Matches for You: 3 rows with Match % and a heart each", a.js("document.querySelectorAll('.jh-home .jh-row').length === 3 && document.querySelectorAll('.jh-home .jh-heart').length === 3") and "75% Match" in home)
        check("Top Jobs in the Market: category buttons", a.js("[...document.querySelectorAll('.jh-cat')].slice(0, 4).map(x => x.innerText.trim()).join('|')") == "Product|Engineering|Data|Design")
        check("the feed line counts today's openings and names the sources", "7 openings today" in home and "Greenhouse" in home and "USAJOBS" in home, home[-200:])
        check("the bottom bar: Home, Radar, Resume, Pipeline, Alerts", a.js("[...document.querySelectorAll('#jhNav button')].map(b => b.innerText.trim()).join('|')") == "Home|Radar|Resume|Pipeline|Alerts")
        check("no sideways scroll on Home (390 px)", no_sideways(a))

        print("\n[3. Job Radar]")
        tap(a, ".jh-tile")
        t = pane(a)
        check("Job Radar opens with the radar, the 85%+ badge and the title", "Job" in t and "Radar" in t and "85%+" in t and a.js("!!document.querySelector('#jhSheet .jh-radar')"), t[:200])
        check("5 results (Dispatcher and Software Engineer left out)", "5 Results" in t and "Dispatcher" not in t and "Software Engineer" not in t, t[:500])
        order = titles(a)
        check("best fit first; no posted pay ranks last", order[-1] == "Operations Manager" and order.index("Warehouse Operations Manager") == 2, order)
        pick(a, '#jhSheet [data-jhsel="work"]', "remote")
        check("Remote keeps only remote jobs", titles(a) == ["Fleet Operations Manager"], titles(a))
        pick(a, '#jhSheet [data-jhsel="work"]', "near")
        check("Near me keeps Arkansas jobs on site", sorted(titles(a)) == ["Operations Manager", "Warehouse Operations Manager"], titles(a))
        pick(a, '#jhSheet [data-jhsel="work"]', "any"); pick(a, '#jhSheet [data-jhsel="pay"]', 75000)
        check("the pay dropdown keeps jobs paying $75K+", sorted(titles(a)) == ["Fleet Operations Manager", "Operations Manager", "Regional Operations Manager"], titles(a))
        pick(a, '#jhSheet [data-jhsel="pay"]', 0)
        a.page.fill("#jhSheet form[data-jhsearch] input", "fleet"); a.page.press("#jhSheet form[data-jhsearch] input", "Enter"); a.page.wait_for_timeout(150)
        check("search finds by title or company", titles(a) == ["Fleet Operations Manager"])
        a.page.fill("#jhSheet form[data-jhsearch] input", "dispatcher"); a.page.press("#jhSheet form[data-jhsearch] input", "Enter"); a.page.wait_for_timeout(150)
        check("search reaches past the saved titles (Dispatcher)", titles(a) == ["Dispatcher"])
        a.page.fill("#jhSheet form[data-jhsearch] input", ""); a.page.press("#jhSheet form[data-jhsearch] input", "Enter"); a.page.wait_for_timeout(150)
        a.js("hideJh(); render()"); a.js("jhClick({ jhcat: 'eng' })"); a.page.wait_for_timeout(150)
        check("a Top Jobs in the Market button opens Job Radar on that kind of job (Engineering)", titles(a) == ["Senior Software Engineer"] and a.js("document.querySelector('#jhSheet [data-jhsel=\"role\"]').value") == "c:eng", titles(a))
        pick(a, '#jhSheet [data-jhsel="role"]', "")
        check("no sideways scroll on Job Radar", no_sideways(a))

        print("\n[3b. Where I want to work: closest jobs first, then farther out (Scott 11/29)]")
        t = pane(a)
        check("with only a state picked, Radar offers to add a place", "Add where you want to work" in t and a.js("!document.querySelector('#jhSheet [data-jhsel=\"mi\"]')"), t[:600])
        a.js("jhClick({ jhtab: 'prefs', jhroot: '1' })"); a.page.wait_for_timeout(150)
        f = "#jhSheet form[data-jhprefs] "
        check("Preferences shows what they typed in the Where box (saving unchanged keeps it)", a.js("document.querySelector('#jhSheet [name=\"nearQ\"]').value") == "AR", a.js("document.querySelector('#jhSheet [name=\"nearQ\"]').value"))
        a.page.fill(f + '[name="nearQ"]', "Little Rock, AR"); a.page.select_option(f + '[name="miles"]', "50"); a.page.click(f + ".jh-cta"); a.page.wait_for_timeout(400)
        check("a town is looked up in its state's list only (one small file)", a.ctx._places == ["AR"], a.ctx._places)
        check("the place, its state and how far they'll go are saved", a.js("S.jh.me.near && S.jh.me.near.label === 'Little Rock, AR' && S.jh.me.where === 'AR' && S.jh.me.miles === 50 && !S.jh.me.near.gps"), a.js("JSON.stringify(S.jh.me.near)"))
        a.js("jhClick({ jhtab: 'radar', jhroot: '1' })"); a.page.wait_for_timeout(200)
        t = pane(a)
        check("Radar: 'From Little Rock, AR · up to 50 mi', Within + Sort, Closest first", "From Little Rock, AR" in t and "up to 50 mi" in t
              and a.js("document.querySelector('#jhSheet [data-jhsel=\"sort\"]').value") == "near" and a.js("!!document.querySelector('#jhSheet [data-jhsel=\"mi\"]')"), t[:700])
        order = titles(a)
        check("closest first, then farther out (Little Rock, Conway 23 mi, Memphis, Washington DC), remote last",
              order == ["Operations Manager", "Warehouse Operations Manager", "Regional Operations Manager", "Operations Manager", "Fleet Operations Manager"], order)
        locs = a.js("[...document.querySelectorAll('#jhSheet .jh-row .jh-loc')].map(x => x.innerText.trim())")
        check("each row says how far: under 1 mi, 23 mi, 137 mi, 893 mi (remote shows no miles)", "Little Rock, AR · under 1 mi" in locs[0] and "Conway, AR · 23 mi" in locs[1] and "Memphis, TN · 137 mi" in locs[2]
              and "Washington, DC · 893 mi" in locs[3] and locs[-1] == "Remote", locs)
        pick(a, '#jhSheet [data-jhsel="mi"]', 50)
        check("Within 50 mi keeps only Little Rock and Conway", titles(a) == ["Operations Manager", "Warehouse Operations Manager"], titles(a))
        pick(a, '#jhSheet [data-jhsel="mi"]', 0); pick(a, '#jhSheet [data-jhsel="sort"]', "match")
        check("Best match sorts by match again (the remote Fleet job back up to 2nd)", titles(a) == ["Operations Manager", "Fleet Operations Manager", "Warehouse Operations Manager", "Regional Operations Manager", "Operations Manager"], titles(a))
        check("Memphis is 137 mi, past twice their 50: location counts 0.2 there, not 0 (65 -> 67)", a.js("jhScore(jhJob('gh:bigbox:7'))") == 67, a.js("jhScore(jhJob('gh:bigbox:7'))"))
        pick(a, '#jhSheet [data-jhsel="sort"]', "near"); pick(a, '#jhSheet [data-jhsel="mi"]', 100)
        a.page.fill("#jhSheet form[data-jhsearch] input", "warehouse"); a.page.press("#jhSheet form[data-jhsearch] input", "Enter"); a.page.wait_for_timeout(150)
        check("Radar's choices are saved with their data (search, distance, sort)", a.js("JSON.stringify(S.jh.me.radar)") == json.dumps({"q": "warehouse", "role": "", "work": "any", "pay": 0, "mi": 100, "sort": "near"}, separators=(",", ":")), a.js("JSON.stringify(S.jh.me.radar)"))
        a.js("hideJh(); render()"); a.page.wait_for_timeout(250)
        a.js("JH_RLOAD = false; JH_Q = ''; JH_F = { work: 'any', pay: 0, mi: 0, sort: '' }; JH_SCORES = null; jhClick({ jhtab: 'radar', jhroot: '1' })"); a.page.wait_for_timeout(200)
        check("...and come back the next time the app opens", titles(a) == ["Warehouse Operations Manager"] and a.js("document.querySelector('#jhSheet [data-jhsel=\"mi\"]').value") == "100"
              and a.js("document.querySelector('#jhSheet form[data-jhsearch] input').value") == "warehouse", titles(a))
        a.page.fill("#jhSheet form[data-jhsearch] input", ""); a.page.press("#jhSheet form[data-jhsearch] input", "Enter"); a.page.wait_for_timeout(100); pick(a, '#jhSheet [data-jhsel="mi"]', 0)
        a.js("jhClick({ jhtab: 'prefs', jhroot: '1' })"); a.page.wait_for_timeout(150)
        a.page.fill(f + '[name="nearQ"]', "72032"); a.page.click(f + ".jh-cta"); a.page.wait_for_timeout(400)
        check("a ZIP finds its state from the ZIP list, then its point + the town's name", a.js("S.jh.me.near.label") == "Conway, AR 72032" and a.ctx._places == ["AR", "index"], [a.js("S.jh.me.near.label"), a.ctx._places])
        a.js("jhClick({ jhtab: 'prefs', jhroot: '1' })"); a.page.wait_for_timeout(150)
        a.page.fill(f + '[name="nearQ"]', "north little rock"); a.page.click(f + ".jh-cta"); a.page.wait_for_timeout(400)
        check("a town alone uses the state they picked before (any capitals)", a.js("S.jh.me.near.label") == "North Little Rock, AR", a.js("S.jh.me.near.label"))
        a.js("jhClick({ jhtab: 'prefs', jhroot: '1' })"); a.page.wait_for_timeout(150)
        a.page.fill(f + '[name="nearQ"]', "Zzyzx, AR"); a.page.click(f + ".jh-cta"); a.page.wait_for_timeout(400)
        check("a town that isn't there says so - and the old place stays", "Couldn't find" in a.js("document.getElementById('toast').innerText") and a.js("S.jh.me.near.label") == "North Little Rock, AR", a.js("document.getElementById('toast').innerText"))
        a.ctx.grant_permissions(["geolocation"]); a.ctx.set_geolocation({"latitude": 35.1171, "longitude": -89.9711})
        a.js("jhClick({ jhtab: 'prefs', jhroot: '1' })"); a.page.wait_for_timeout(150)
        tap(a, "#jhSheet [data-jhgps]"); a.page.wait_for_timeout(500)
        check("'Use my phone's location' sorts from where the phone is (rounded, kept on the phone)", a.js("S.jh.me.near.gps === true && S.jh.me.near.label === 'My location' && S.jh.me.near.lat === 35.117"), a.js("JSON.stringify(S.jh.me.near)"))
        a.js("jhClick({ jhtab: 'radar', jhroot: '1' })"); a.page.wait_for_timeout(200)
        check("...so from Memphis the Memphis job comes first", titles(a)[0] == "Regional Operations Manager", titles(a))
        check("Ask never gets the phone's location point", "35.117" not in json.dumps(a.js("jhContext()")) and "My location" not in json.dumps(a.js("jhContext()")))
        a.js("jhClick({ jhtab: 'prefs', jhroot: '1' })"); a.page.wait_for_timeout(150)
        a.page.click(f + ".jh-cta"); a.page.wait_for_timeout(200)
        check("saving Preferences with the Where box empty keeps the phone's location", a.js("S.jh.me.near && S.jh.me.near.gps === true"))
        a.js("jhClick({ jhtab: 'prefs', jhroot: '1' })"); a.page.wait_for_timeout(150)
        tap(a, "#jhSheet [data-jhnearclear]")
        check("Clear takes the place off (Best match again)", a.js("S.jh.me.near === null && jhSortNow(false) === 'match'"))
        a.js("jhClick({ jhtab: 'prefs', jhroot: '1' })"); a.page.wait_for_timeout(150)
        a.page.fill(f + '[name="nearQ"]', "Arkansas"); a.page.click(f + ".jh-cta"); a.page.wait_for_timeout(200)
        check("back to 'anywhere in Arkansas' for the rest of the checks", a.js("S.jh.me.near === null && S.jh.me.where === 'AR' && S.jh.me.miles === 50"))
        a.js("JH_F = { work: 'any', pay: 0, mi: 0, sort: '' }; jhRadarKeep(); hideJh(); render()"); a.page.wait_for_timeout(250)
        tap(a, ".jh-tile")   # Job Radar open again from Home, as section 3 left it

        print("\n[4. The job: Overview, Pay, Company, Requirements]")
        openjob(a, "gh:acme:1")
        t = pane(a)
        check("the job card: title, company, place, type", "Operations Manager" in t and "Acme Logistics" in t and "Little Rock, AR" in t and "Full-time" in t, t[:300])
        check("Fit Score and Apply Now", "Fit Score" in t and "75%" in t and "Apply Now" in t)
        check("Pay Comparison: this role and the market average of 3 similar posted jobs", "This role" in t and "$70K – $90K" in t and "Market average" in t and "3 similar openings" in t, t[:900])
        check("no current pay yet: offers to add it (private)", "Add your current pay to compare (private)" in t)
        check("About the Employer is built only from today's postings", "Acme Logistics has 2 openings in today's list" in t and "Openings today" in t, t)
        check("About the Role loads from the job's shard", "Run daily operations" in t, t)
        ap = a.js("(() => { const x = document.querySelector('#jhSheet a[data-jhapply]'); return x ? [x.getAttribute('href'), x.target, x.rel] : null; })()")
        check("Apply opens the employer's own posting in a new tab", ap == ["https://jobs.example.com/gh-acme-1", "_blank", "noopener"], ap)
        tap(a, '#jhSheet [data-jhjtab="pay"]')
        check("Pay tab: the posted pay and the pay floor", "Posted pay" in pane(a) and "Meets your $75K floor" in pane(a), pane(a)[:600])
        tap(a, '#jhSheet [data-jhjtab="req"]')
        t = pane(a)
        check("Requirements tab: what they ask for, years, and words from the resume", "Advanced Excel" in t and "5+ years" in t and "Add my resume" in t, t)
        tap(a, '#jhSheet [data-jhjtab="comp"]')
        t = pane(a)
        check("Company tab: the other Acme opening and the employer page", "Other Openings at Acme Logistics" in t and "Warehouse Operations Manager" in t and "aren't guessed" in t, t)
        tap(a, '#jhSheet [data-jhjtab="over"]')
        tap(a, "#jhSheet .jh-pane [data-jhheart]")
        check("Save Role puts it in the pipeline as Saved", a.js("S.jh.jobs['gh:acme:1'] && S.jh.jobs['gh:acme:1'].st === 'saved' && S.jh.jobs['gh:acme:1'].add === '2026-10-01'"))
        t = pane(a)
        check("the heart opens the job's Application Kit (Scott 11/29): resume, cover letter, send it - and asks for a resume first", a.js("JH_TAB") == "apply"
              and "Application" in t and "Your Resume" in t and "Add your resume first" in t and "Cover Letter" in t and "Apply on Acme Logistics" in t, t[:700])
        check("...no resume yet = no letter yet (letters are made from the resume)", a.js("S.jh.letters.length") == 0)
        a.js("jhBack()"); a.page.wait_for_timeout(150)
        check("the job page now says it's in the pipeline, and the top heart is gold", "In your pipeline · Saved" in pane(a) and a.js("document.querySelector('#jhSheet .jh-head [data-jhheart]').classList.contains('on')"))
        check("no sideways scroll on the job page", no_sideways(a))

        print("\n[5. Career Fit]")
        tap(a, '#jhSheet [data-jhtab="fit"]')
        t = pane(a)
        check("Career Fit: the ring with the score and its word", "Career Fit Score" in t and "75%" in t and "Good Match" in t and a.js("!!document.querySelector('#jhSheet .jh-ring')"), t[:400])
        check("Compatibility Breakdown: skills, experience, industry, career goals, location, pay", all(w in t for w in ("Skills match", "Experience level", "Industry fit", "Career goals", "Location & work style", "Pay")))
        check("what the posting or the profile doesn't say is 'not known' - never guessed", t.count("not known") >= 3 and "never a guess" in t, t)
        check("no resume yet: asks for one instead of guessing", "Add my resume" in t)
        a.page.go_back(); a.page.wait_for_timeout(200)
        check("the phone's back button goes back to the job", a.js("JH_OPEN && JH_TAB === 'job'"))
        a.page.go_back(); a.page.wait_for_timeout(200)
        check("and again to Job Radar", a.js("JH_OPEN && JH_TAB === 'radar'"))
        openjob(a, "gh:bigbox:7"); tap(a, "#jhSheet [data-jhhide]")
        check("Not for me hides a job from Job Radar", a.js("S.jh.hide.includes('gh:bigbox:7')") and "4 Results" in pane(a), pane(a)[:400])

        print("\n[6. Employer]")
        a.js("jhClick({ jhemp: 'Acme Logistics' })"); a.page.wait_for_timeout(150)
        t = pane(a)
        check("the Employer page: name, industry, openings, its own job board", "Employer" in t and "Acme Logistics" in t and "Logistics · 2 openings today" in t
              and a.js("!!document.querySelector('#jhSheet a[href=\"https://boards.greenhouse.io/acme\"]')"), t[:400])
        check("it never shows made-up size, culture or reviews", "doesn't guess size, culture or reviews" in t)
        tap(a, '#jhSheet [data-jhetab="open"]')
        check("Openings (2) lists both", "Openings (2)" in pane(a) and sorted(titles(a)) == ["Operations Manager", "Warehouse Operations Manager"], titles(a))
        tap(a, '#jhSheet [data-jhetab="ins"]')
        check("Insights: posted pay from today's openings", "From $65K to $80K, middle $80K" in pane(a), pane(a)[:500])
        tap(a, "#jhSheet [data-jhfollow]")
        check("the heart follows the employer", a.js("S.jh.follow.includes('Acme Logistics')"))

        print("\n[7. Resume Studio, Edit My Resume, Tailor]")
        a.js("jhClick({ jhtab: 'resume', jhroot: '1' })"); a.page.wait_for_timeout(150)
        t = pane(a)
        check("Resume Studio before a resume: asks for one, plain tips", "Resume" in t and "Studio" in t and "Your resume goes here" in t and "Add 3 to 6 short lines" in t)
        tap(a, '#jhSheet [data-jhtab="edit"]')
        a.page.fill('#jhcvform [name="name"]', "Sam Rivers"); a.page.fill('#jhcvform [name="head"]', "Operations & Logistics Leader")
        a.page.fill('#jhcvform [name="sum"]', "Ops leader who keeps trucks moving.")
        check("the summary counts its letters", a.js("document.querySelector('#jhcvform .jh-cnt').innerText") == "35 / 600")
        tap(a, '#jhSheet [data-jhexp="new"]')
        f = '#jhSheet form[data-jhexpf] '
        a.page.fill(f + '[name="t"]', "Dispatch Supervisor"); a.page.fill(f + '[name="co"]', "ShipCo"); a.page.fill(f + '[name="from"]', "2024-01")
        a.page.fill(f + '[name="bul"]', "Led a team of 12 dispatchers\n• Cut delivery delays 18% in one year\nresponsible for the schedule")
        a.page.click(f + ".jh-cta"); a.page.wait_for_timeout(200)
        check("a job saves with its lines (dots cleaned), and Edit My Resume keeps what was typed above", a.js("S.jh.cv.exp[0].t === 'Dispatch Supervisor' && S.jh.cv.exp[0].bul.join('|') === 'Led a team of 12 dispatchers|Cut delivery delays 18% in one year|responsible for the schedule'")
              and a.js("document.querySelector('#jhcvform [name=\"name\"]').value") == "Sam Rivers" and "Jan 2024 – Present" in pane(a), pane(a)[:600])
        for s in ("Excel", "scheduling", "logistics", "Typo"):
            a.page.fill('#jhSheet form[data-jhskill] [name="sk"]', s); a.page.press('#jhSheet form[data-jhskill] [name="sk"]', "Enter"); a.page.wait_for_timeout(120)
        a.js("jhClick({ jhskdel: String(S.jh.cv.skills.indexOf('Typo')) })"); a.page.wait_for_timeout(120)
        check("skills add as chips and come off with the ×", a.js("S.jh.cv.skills.join('|')") == "Excel|scheduling|logistics")
        a.page.click('#jhSheet button[form="jhcvform"]'); a.page.wait_for_timeout(200)
        t = pane(a)
        check("Save Changes goes back to Resume Studio with the resume on paper", a.js("JH_TAB") == "resume" and "Sam Rivers" in t and "Dispatch Supervisor" in t and a.js("S.jh.cv.head") == "Operations & Logistics Leader")
        check("Key Impact = the strongest line (a number and a strong verb)", "Key Impact" in t and "Led a team of 12 dispatchers" in t.split("Key Impact")[1][:80], t)
        check("the plain checks ask for 5+ skills and the words saved jobs ask for - nothing sent anywhere", "at least 5 skills" in t and "leadership" in t and "only if you have them" in t and "nothing is sent anywhere" in t, t)
        check("Resume Studio never says AI", re.search(r"\bAI\b", t) is None)
        with a.page.expect_download() as dl: a.page.click("#jhSheet [data-jhdl]")
        check("the download is a text file with the experience in it", dl.value.suggested_filename == "Sam Rivers resume.txt" and "Dispatch Supervisor - ShipCo (Jan 2024 – Present)" in a.js("jhResumeTxt()"), dl.value.suggested_filename)
        a.js("jhClick({ jhfitfor: 'gh:acme:1' })"); a.page.wait_for_timeout(200)
        check("Career Fit now shows the evidence: excel, logistics, scheduling on the resume; leadership not",
              a.js("[...document.querySelectorAll('#jhSheet .jh-kw .no')].map(x => x.innerText.trim()).join('|')") == "leadership"
              and a.js("[...document.querySelectorAll('#jhSheet .jh-kw .yes')].map(x => x.innerText.trim()).join('|')") == "excel|logistics|scheduling")
        check("the score moved with the evidence (75 -> 81)", a.js("jhScore(jhJob('gh:acme:1'))") == 81)
        a.js("jhClick({ jhtailorgo: 'gh:acme:1' })"); a.page.wait_for_timeout(200)
        t = pane(a)
        check("Tailor To a Job: the saved job, the fit ring and the gap analysis", "Tailor To a" in t and "Operations Manager" in t and "3 Matching Skills" in t and "1 Missing Keyword" in t, t[:700])
        check("nothing is added until a word is tapped as true", a.js("document.querySelector('#jhSheet [data-jhpickadd]').disabled"))
        tap(a, '#jhSheet [data-jhpick="leadership"]'); tap(a, "#jhSheet [data-jhpickadd]")
        check("the tapped word goes in Skills, and the score rises (81 -> 88)", a.js("S.jh.cv.skills.includes('leadership')") and a.js("jhScore(jhJob('gh:acme:1'))") == 88, a.js("jhScore(jhJob('gh:acme:1'))"))

        print("\n[8. Saved Role Tracker + the Pipeline]")
        a.js("jhClick({ jhtrack: 'gh:acme:1' })"); a.page.wait_for_timeout(150)
        check("the tracker: the five stages with counts, the job, dates, notes", all(w in pane(a) for w in ("Saved", "Applied", "Interview", "Offer", "Closed", "Interview Date & Time", "Follow-Up", "Notes", "Role Details")))
        tap(a, '#jhSheet [data-jhstage="applied"]')
        check("tapping Applied stamps the day", a.js("S.jh.jobs['gh:acme:1'].st === 'applied' && S.jh.jobs['gh:acme:1'].appl === '2026-10-01'"))
        set_field(a, '#jhSheet [data-jhtf="iv"]', "2026-10-02T14:00"); set_field(a, '#jhSheet [data-jhtf="note"]', "Talked to Dana")
        check("an interview date moves it to Interview; notes save", a.js("S.jh.jobs['gh:acme:1'].st === 'interview' && S.jh.jobs['gh:acme:1'].iv === '2026-10-02T14:00' && S.jh.jobs['gh:acme:1'].note === 'Talked to Dana'"))
        openjob(a, "lv:fleetco:2")
        with a.ctx.expect_page() as pg: a.page.click("#jhSheet a[data-jhapply]")
        pg.value.close(); a.page.wait_for_timeout(500)
        check("a real tap on Apply opens the posting and marks it Applied", a.js("S.jh.jobs['lv:fleetco:2'] && S.jh.jobs['lv:fleetco:2'].st === 'applied' && S.jh.jobs['lv:fleetco:2'].appl === '2026-10-01'"))
        a.js("jhClick({ jhtrack: 'lv:fleetco:2' })"); a.page.wait_for_timeout(150)
        set_field(a, '#jhSheet [data-jhtf="fu"]', "2026-10-01"); set_field(a, '#jhSheet [data-jhtf="fuNote"]', "Email the hiring manager")
        check("a follow-up date and what to do", a.js("S.jh.jobs['lv:fleetco:2'].fu === '2026-10-01' && S.jh.jobs['lv:fleetco:2'].fuNote === 'Email the hiring manager'"))
        a.js("jhClick({ jhtab: 'pipe', jhroot: '1' })"); a.page.wait_for_timeout(150)
        t = pane(a)
        check("Opportunity Pipeline tiles: Saved 0, Applied 1, Interview 1, Offer 0, with what's new this week",
              a.js("[...document.querySelectorAll('#jhSheet .jh-pt b')].map(x => x.innerText).join('|')") == "0|1|1|0" and "+1 new" in t, t[:400])
        tap(a, '#jhSheet [data-jhpf="applied"]')
        check("a tile shows just that stage", titles(a) == ["Fleet Operations Manager"], titles(a))
        tap(a, '#jhSheet [data-jhpf="applied"]')
        check("Pipeline Opportunities (2), interview first with its date", titles(a)[0] == "Operations Manager" and "Pipeline Opportunities (2)" in pane(a) and "Tomorrow" in pane(a), pane(a)[:700])
        check("no sideways scroll on the Pipeline", no_sideways(a))
        a.js("hideJh(); render()"); a.page.wait_for_timeout(150)
        check("Home's Interviews tile counts it, and Your Next Steps lists it", a.js("document.querySelectorAll('.jh-tile b')[1].innerText") == "1" and "Interview Reminder" in a.js("document.getElementById('cards').innerText"))

        print("\n[8b. The ♥ Application Kit, Cover Letters, a resume from a file (Scott 11/29)]")
        a.js("window.__clip = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: t => { window.__clip.push(t); return Promise.resolve(); } } })")
        a.js("window.__cv0 = JSON.parse(JSON.stringify(S.jh.cv)); S.jh.letters = []; save(); jhKitOpen('gh:acme:1')"); a.page.wait_for_timeout(250)
        t = pane(a); L = a.js("(S.jh.letters[0] || {}).text || ''")
        check("with a resume in, the kit has it (Word + text file) and a letter for this job is made at once", "Sam Rivers" in t and "Word File" in t and a.js("S.jh.letters.length") == 1
              and a.js("S.jh.letters[0].job") == "gh:acme:1" and a.js("S.jh.letters[0].ai") is False, t[:900])
        check("the letter from the resume: greeting, the role at the company, their own result lines, their name - nothing made up",
              L.startswith("Dear Hiring Manager,") and "Operations Manager role at Acme Logistics" in L and "Cut delivery delays 18% in one year" in L and L.rstrip().endswith("Sam Rivers"), L)
        check("no email or phone yet: the kit asks for them", "Add your email, phone" in t, t[:900])
        boxes = a.js("[...document.querySelectorAll('#jhSheet .jh-copy small')].map(x => x.innerText).join('|')")
        check("copy boxes for their form: name, the letter, the resume (empty ones left out)", boxes == "Name|Cover letter|Resume (text)", boxes)
        tap(a, '#jhSheet [data-jhkitcopy="5"]'); a.page.wait_for_timeout(150)
        check("a copy box puts that answer on the clipboard", a.js("window.__clip[window.__clip.length - 1]") == L and "Cover letter copied" in a.js("document.getElementById('toast').innerText"))
        check("no email address in the posting: apply on the employer's site (the link marks it Applied)", "takes applications by email" not in t and a.js("!!document.querySelector('#jhSheet .jh-kit a[data-jhapply]')"))
        with a.page.expect_download() as dl: a.page.click("#jhSheet [data-jhdlx]")
        check("the resume as a Word file", dl.value.suggested_filename == "Sam Rivers resume.docx", dl.value.suggested_filename)
        back = a.js("async () => await jhDocxText(await jhResumeDocx().arrayBuffer())")
        check("...a real Word file - Job Hub's own reader opens it again with the job and its lines", "Dispatch Supervisor · ShipCo" in back and "Led a team of 12 dispatchers" in back, back[:300])

        ai_fake(a, {"xjob_cover": {"text": "I run dispatch for ShipCo.\n\nI cut delivery delays 18% in one year."}})
        a.js("localStorage.setItem('dayhub.aipass', 'test-pass'); S.jh.letters = []; save(); jhKitOpen('gh:acme:1')"); a.page.wait_for_timeout(700)
        L = a.js("(S.jh.letters[0] || {}).text || ''"); sent = a.ctx._ai[-1] if a.ctx._ai else {}
        check("with the AI helper, the ♥ has AI write this job's letter - the phone adds the greeting and their name", a.js("S.jh.letters[0].ai") is True
              and L.startswith("Dear Hiring Manager,\n\nI run dispatch for ShipCo.") and L.rstrip().endswith("Sam Rivers"), L)
        check("...AI got the job + resume only - never their name, contact lines or current pay", sent.get("task") == "xjob_cover" and "Sam Rivers" not in sent.get("input", "")
              and "Dispatch Supervisor" in sent.get("input", "") and "Operations Manager" in sent.get("input", ""), sent)
        ai_fake(a, {"xjob_letter": {"text": "Acme's hub needs steady hands."}}, unknown=("xjob_cover",))
        a.js("S.jh.letters = []; save(); jhKitOpen('gh:acme:1')"); a.page.wait_for_timeout(700)
        L = a.js("(S.jh.letters[0] || {}).text || ''")
        check("an AI relay without the full-letter task yet: its opening + the rest from the resume", L.startswith("Dear Hiring Manager,\n\nAcme's hub needs steady hands.") and "Cut delivery delays 18%" in L, L)
        a.js("localStorage.removeItem('dayhub.aipass')")

        a.js("jhClick({ jhtab: 'letters', jhroot: '1' })"); a.page.wait_for_timeout(150)
        t = pane(a)
        check("Cover Letters lists every letter with the job it's for", "Cover" in t and "Letters" in t and "Operations Manager - Acme Logistics" in t and "Operations Manager · Acme Logistics" in t, t[:500])
        tap(a, '#jhSheet [data-jhletnew]')
        check("a new letter starts from the resume, for any job", "New" in pane(a) and a.js("document.querySelector('#jhSheet [name=\"job\"]').value") == ""
              and "Dear Hiring Manager" in a.js("document.querySelector('#jhSheet [name=\"text\"]').value"))
        a.page.fill('#jhSheet form[data-jhletf] [name="t"]', "My general letter"); a.page.fill('#jhSheet form[data-jhletf] [name="text"]', "Dear Hiring Manager,\n\nHello there.")
        a.page.click('#jhSheet form[data-jhletf] .jh-cta'); a.page.wait_for_timeout(200)
        check("Save Letter keeps it (marked edited, so AI never writes over it) and goes back to the list", a.js("S.jh.letters.length") == 2 and a.js("S.jh.letters[0].t") == "My general letter"
              and a.js("S.jh.letters[0].ed") is True and a.js("JH_TAB") == "letters", a.js("JSON.stringify(S.jh.letters.map(l => l.t))"))
        a.js("jhClick({ jhlet: S.jh.letters[0].id })"); a.page.wait_for_timeout(150)
        with a.page.expect_download() as dl: a.page.click('#jhSheet [data-jhletdlx="draft"]')
        check("a letter saves as a Word file", dl.value.suggested_filename == "Sam Rivers cover letter - My general letter.docx", dl.value.suggested_filename)
        tap(a, '#jhSheet [data-jhletdel]')
        check("Delete asks for a second tap", "Tap again to delete" in pane(a))
        tap(a, '#jhSheet [data-jhletdel]')
        check("...then it's gone", a.js("S.jh.letters.length") == 1)

        a.js("S.jh.mine.unshift({ id: 'p-mail1', t: 'Plant Manager', co: 'Mill Co', loc: 'Conway, AR', url: '', text: 'Great job. To apply, send your resume to hiring@millco.com today. Questions about access: accommodations@millco.com', min: 0, max: 0, rem: 0, add: today() }); jh(); jhSaveJob({ ...S.jh.mine[0], pasted: true }); save(); jhKitOpen('p-mail1')")
        a.page.wait_for_timeout(250); t = pane(a)
        check("a posting that says where to email: the kit offers to email it (the accommodations address is skipped)", "hiring@millco.com" in t and "accommodations@" not in t
              and a.js("!!document.querySelector('#jhSheet [data-jhkitmail]')"), t[:900])

        a.js("jhClick({ jhtab: 'edit', jhroot: '1' })"); a.page.wait_for_timeout(150)
        a.page.fill('#jhcvform [name="email"]', "sam@example.com"); a.page.fill('#jhcvform [name="phone"]', "(501) 555-0100"); a.page.fill('#jhcvform [name="city"]', "Conway, AR")
        a.page.click('#jhSheet button[form="jhcvform"]'); a.page.wait_for_timeout(200)
        check("Edit My Resume keeps email, phone and city - on the resume and its text", a.js("S.jh.cv.email") == "sam@example.com" and "Conway, AR · (501) 555-0100 · sam@example.com" in a.js("jhResumeTxt()")
              and "sam@example.com" in pane(a), a.js("jhResumeTxt()")[:200])
        ctxs = json.dumps(a.js("jhContext()"))
        check("...and they never go to Ask", "sam@example.com" not in ctxs and "555-0100" not in ctxs)

        a.js("jhClick({ jhtab: 'cvin', jhroot: '1' })"); a.page.wait_for_timeout(150)
        pat = {"jobhub": "resume", "v": 1, "cv": {"name": "Pat Lee", "head": "Plant Manager", "email": "pat@example.com", "exp": [{"t": "Plant Manager", "co": "Mill Co", "from": "2020-03", "to": "", "bul": ["Ran 2 shifts"]}], "skills": ["Lean"]},
               "letters": [{"t": "General", "text": "Dear Hiring Manager,\n\nPat's letter."}]}
        a.page.set_input_files('#jhSheet input[data-jhimport]', files=[{"name": "Pat resume.json", "mimeType": "application/json", "buffer": json.dumps(pat).encode()}]); a.page.wait_for_timeout(300)
        t = pane(a)
        check("a Job Hub resume file shows what's in it before anything changes", "Found in Pat resume.json" in t and "Pat Lee" in t and "1 job" in t and "1 cover letter" in t and a.js("S.jh.cv.name") == "Sam Rivers", t[:600])
        tap(a, '#jhSheet [data-jhimportgo]')
        check("Use This Resume asks again before replacing one", "Tap again" in pane(a) and a.js("S.jh.cv.name") == "Sam Rivers")
        tap(a, '#jhSheet [data-jhimportgo]'); a.page.wait_for_timeout(200)
        check("...then the resume is replaced and its letter added; saved jobs and other letters stay (2 + Pat's)", a.js("S.jh.cv.name") == "Pat Lee" and a.js("S.jh.cv.exp[0].bul[0]") == "Ran 2 shifts"
              and a.js("S.jh.letters.length") == 3 and a.js("!!S.jh.jobs['gh:acme:1']") and a.js("JH_TAB") == "resume")
        a.js("jhClick({ jhtab: 'cvin', jhroot: '1' })"); a.page.wait_for_timeout(150)
        docx = a.js("""async () => Array.from(new Uint8Array(await jhDocx([{ t: 'JORDAN KIM' }, { t: 'Warehouse Lead' }, { t: 'Little Rock, AR · jordan@example.com' }, { t: 'EXPERIENCE' },
          { t: 'ACME LOGISTICS · Little Rock, AR    Mar 2021 – Present' }, { t: 'Shift Lead' }, { t: '•  Ran a 20-person shift' }, { t: 'SKILLS' }, { t: 'Forklift · Inventory' }]).arrayBuffer()))""")
        a.page.set_input_files('#jhSheet input[data-jhimport]', files=[{"name": "Jordan.docx", "mimeType": "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "buffer": bytes(docx)}]); a.page.wait_for_timeout(400)
        cv = a.js("JH_IMPORT && JH_IMPORT.cv")
        check("a Word file is read on the phone: name, contact, the company line + its job, the lines, the skills", cv and cv["name"] == "Jordan Kim" and cv["city"] == "Little Rock, AR" and cv["email"] == "jordan@example.com"
              and cv["exp"][0]["t"] == "Shift Lead" and cv["exp"][0]["co"] == "Acme Logistics, Little Rock, AR" and cv["exp"][0]["from"] == "2021-03" and cv["exp"][0]["bul"] == ["Ran a 20-person shift"] and cv["skills"] == ["Forklift", "Inventory"], cv)
        tap(a, '#jhSheet [data-jhimportno]')
        a.page.set_input_files('#jhSheet input[data-jhimport]', files=[{"name": "resume.pdf", "mimeType": "application/pdf", "buffer": b"%PDF-1.4"}]); a.page.wait_for_timeout(250)
        check("a PDF says to copy its text and paste it", "A PDF can't be read here" in a.js("document.getElementById('toast').innerText") and a.js("JH_IMPORT") is None)
        a.page.fill('#jhSheet form[data-jhcvpaste] textarea', "Robin Diaz\nrobin@example.com · (501) 555-0199\nEXPERIENCE\nDispatcher at RoadCo  Jan 2019 – Dec 2022\n- Booked 40 loads a day\nSKILLS\nTMS, Excel")
        a.page.click('#jhSheet form[data-jhcvpaste] .jh-cta'); a.page.wait_for_timeout(200)
        cv = a.js("JH_IMPORT && JH_IMPORT.cv")
        check("pasted text is read too ('Title at Company' + dates)", cv and cv["name"] == "Robin Diaz" and cv["exp"][0]["t"] == "Dispatcher" and cv["exp"][0]["co"] == "RoadCo" and cv["exp"][0]["to"] == "2022-12", cv)
        ai_fake(a, {"xjob_resume": {"head": "Dispatcher", "sum": "", "exp": [{"t": "Dispatcher", "co": "RoadCo", "from": "2019-01", "to": "2022-12", "bul": ["Booked 40 loads a day"]}], "skills": ["TMS", "Excel"]}})
        a.js("localStorage.setItem('dayhub.aipass', 'test-pass')"); a.js("jhClick({ jhtab: 'cvin', jhroot: '1' })"); a.page.wait_for_timeout(100)
        tap(a, '#jhSheet [data-jhimportai]'); a.page.wait_for_timeout(500)
        sent = a.ctx._ai[-1] if a.ctx._ai else {}
        check("Tidy it with AI: the name, email and phone lines are taken out before it's sent", sent.get("task") == "xjob_resume" and "Robin" not in sent.get("input", "") and "robin@" not in sent.get("input", "")
              and "555-0199" not in sent.get("input", "") and "Booked 40 loads" in sent.get("input", ""), sent)
        check("...and its tidy fields come back for the same preview (the name kept from the phone's read)", a.js("JH_IMPORT.ai === true && JH_IMPORT.cv.name === 'Robin Diaz' && JH_IMPORT.cv.exp[0].from === '2019-01'"))
        a.js("localStorage.removeItem('dayhub.aipass')")
        a.js("JH_CUR = 'gh:acme:1'; jhClick({ jhtab: 'track', jhroot: '1' })"); a.page.wait_for_timeout(150)
        mail = a.js("(document.querySelector('#jhSheet a.jh-inpipe') || {}).href || ''")
        check("the tracker: the Application Kit + 'Check my email from Acme Logistics' (Gmail searched for the employer)", a.js("!!document.querySelector('#jhSheet [data-jhkit=\"gh:acme:1\"]')")
              and mail.startswith("https://mail.google.com/") and mail.endswith("#search/%22Acme%20Logistics%22") and "Check my email from Acme Logistics" in pane(a), mail)
        check("no sideways scroll on the kit, letters or import pages", all(a.js(f"(() => {{ jhClick({{ jhtab: '{p}', jhroot: '1' }}); return true; }})()") and no_sideways(a) for p in ("apply", "letters", "cvin")))
        a.js("S.jh.cv = window.__cv0; S.jh.mine = S.jh.mine.filter(x => x.id !== 'p-mail1'); delete S.jh.jobs['p-mail1']; S.jh.letters = []; JH_IMPORT = null; JH_SCORES = null; save()")
        a.js("hideJh(); render()"); a.page.wait_for_timeout(250)

        print("\n[9. Smart Alerts]")
        a.js("jhClick({ jhtab: 'alerts', jhroot: '1' })"); a.page.wait_for_timeout(150)
        t = pane(a)
        check("Smart Alerts: monitoring, new match, interview reminder, follow-up cue", "Monitoring for Opportunities" in t and "New Match" in t and "Interview Reminder" in t and "Follow-up Cue" in t and "Email the hiring manager" in t, t)
        check("opening Alerts marks what it showed as seen", a.js("S.jh.seen") == FEED["made"] and a.js("S.jh.seenIds.includes('gh:acme:1')"))
        a.js("jhClick({ jhtab: 'alerts', jhroot: '1' })"); a.page.wait_for_timeout(100)
        check("a seen match doesn't alert again", "New Match" not in pane(a))
        a.page.click('#jhSheet [data-jhmon]'); a.page.wait_for_timeout(100)
        check("Monitoring can be turned off", a.js("S.jh.mon === false"))
        rem = a.js("(() => { const out = []; jhReminders((k, end, at, t, b) => out.push([k, new Date(at).toISOString(), t]), () => true); return out; })()")
        check("monitoring off = no reminders", rem == [], rem)
        a.page.click('#jhSheet [data-jhmon]'); a.page.wait_for_timeout(100)
        rem = a.js("(() => { const out = []; jhReminders((k, end, at, t, b) => out.push([k, new Date(at).toISOString(), t]), () => true); return out; })()")
        check("reminders: interview the evening before (6 PM) and 2 hours before; follow-up at 10 AM",
              [r[0].split(":")[0] for r in rem] == ["jhi1", "jhi2", "jhf"] and rem[0][1] == "2026-10-01T23:00:00.000Z" and rem[1][1] == "2026-10-02T17:00:00.000Z" and rem[2][1] == "2026-10-01T15:00:00.000Z", rem)
        pulse = a.js("(() => { const out = []; jhPulse((p, i, t) => out.push(t)); return out; })()")
        check("the Life pulse lists the interview and the follow-up", any("Interview:" in x for x in pulse) and any("Follow up:" in x for x in pulse), pulse)
        a.js("jhClick({ jhtrack: 'lv:fleetco:2' })"); a.page.wait_for_timeout(150); tap(a, "#jhSheet [data-jhfudone]")
        check("ticking the follow-up done takes it off the alerts and reminders", a.js("S.jh.jobs['lv:fleetco:2'].fuDone === true && !jhNextSteps().some(s => s.k === 'fu')"))

        print("\n[10. Check a Job I Found]")
        a.js("jhClick({ jhtab: 'more', jhroot: '1' })"); a.page.wait_for_timeout(100); tap(a, '#jhSheet [data-jhtab="paste"]')
        f = "#jhSheet form[data-jhpaste] "
        a.page.fill(f + '[name="t"]', "Fleet Manager"); a.page.fill(f + '[name="co"]', "RoadRunner"); a.page.fill(f + '[name="loc"]', "Remote")
        a.page.fill(f + '[name="url"]', "https://www.linkedin.com/jobs/view/123"); a.page.fill(f + '[name="pay"]', "$70k - $85k")
        desc = "We need excel skills, a cdl and 5 years running a fleet."
        a.page.fill(f + '[name="text"]', desc)
        check("the description counts its letters", a.js("document.querySelector('#jhSheet form[data-jhpaste] .jh-cnt').innerText") == f"{len(desc)} / 6,000")
        a.page.click(f + ".jh-cta"); a.page.wait_for_timeout(200)
        pid = a.js("S.jh.mine[0].id")
        check("a pasted job is checked and saved to the pipeline", pid.startswith("p-") and a.js(f"S.jh.jobs['{pid}'].st === 'saved' && S.jh.jobs['{pid}'].src === 'You'"))
        check("its pay is read ($70K - $85K) and it's marked remote", a.js("S.jh.mine[0].min === 70000 && S.jh.mine[0].max === 85000 && S.jh.mine[0].rem === 1"))
        t = pane(a)
        check("it opens on Career Fit with the words it found (excel yes, cdl missing, 5 years)", a.js("JH_TAB") == "fit" and "excel" in t and "cdl" in t and "5+ years" in t, t)
        openjob(a, pid); tap(a, "#jhSheet [data-jhpdel]"); check("Remove asks for a second tap", "Tap again to remove" in pane(a))
        tap(a, "#jhSheet [data-jhpdel]")
        check("the second tap removes it everywhere", a.js(f"!S.jh.mine.length && !S.jh.jobs['{pid}']"))

        print("\n[11. What I'm Looking For + what Ask reads]")
        a.js("jhClick({ jhtab: 'prefs', jhroot: '1' })"); a.page.wait_for_timeout(150)
        f = "#jhSheet form[data-jhprefs] "
        a.page.fill(f + '[name="curPay"]', "68000"); a.page.fill(f + '[name="yrs"]', "5")
        check("current pay is hidden as it's typed", a.js("document.querySelector('#jhSheet [name=\"curPay\"]').classList.contains('hid')"))
        a.js("(() => { const r = document.querySelector('#jhSheet [name=\"wt_pay\"]'); r.value = '0'; r.dispatchEvent(new Event('input', { bubbles: true })); })()")
        check("the slider shows its number as it moves", a.js("document.querySelector('#jhSheet [name=\"wt_pay\"]').parentElement.querySelector('b').innerText") == "0%")
        a.page.click(f + ".jh-togs.sm label:has(input[value=\"Logistics\"])"); a.page.wait_for_timeout(80)
        check("an industry button lights when picked", a.js("document.querySelector('#jhSheet .jh-togs.sm input[value=\"Logistics\"]').closest('.jh-tog').classList.contains('on')"))
        a.page.click(f + ".jh-cta"); a.page.wait_for_timeout(200)
        check("pay, experience, industries and weights save", a.js("S.jh.me.curPay === 68000 && S.jh.me.yrs === 5 && S.jh.me.inds.join() === 'Logistics' && S.jh.me.w.pay === 0 && S.jh.me.work.length === 0"))
        check("experience and industry now count (Acme: 88 -> 99 with pay weighted 0)", a.js("JH_TAB === 'radar'") and a.js("jhScore(jhJob('gh:acme:1'))") == 99, a.js("jhScore(jhJob('gh:acme:1'))"))
        a.js("jhClick({ jhtab: 'prefs', jhroot: '1' })"); a.page.wait_for_timeout(100)
        a.page.click(f + '.jh-togs:not(.sm) label:has(input[name="work_remote"])'); a.page.click(f + ".jh-cta"); a.page.wait_for_timeout(200)
        check("Remote Options save, and an on-site job counts halfway on location (99 -> 86)", a.js("S.jh.me.work.join()") == "remote" and a.js("jhScore(jhJob('gh:acme:1'))") == 86, a.js("jhScore(jhJob('gh:acme:1'))"))
        ctx = json.dumps(a.js("jhContext()"))
        check("Ask reads the search, resume and pipeline", "Operations Manager" in ctx and "Led a team of 12" in ctx and "interview" in ctx and "Dispatch Supervisor" in ctx)
        check("Ask never gets the current pay", "68000" not in ctx and "68K" not in ctx and "curPay" not in ctx, ctx[:300])
        openjob(a, "gh:acme:1")
        check("the pay comparison now shows your current pay", "Your current pay" in pane(a) and "$68K" in pane(a))
        a.close()

        print("\n[12. damaged backup data + a feed that fails]")
        a = phone(b, base, setup=False)
        a.js("S.jh = { setup: true, me: { titles: 'x', where: 'ZZ', remote: 'moon', work: 'x', type: 'Forever', minPay: -5, w: { pay: 999 }, inds: 'x', yrs: 'lots' }, cv: [], jobs: { a: 5, b: { st: 'weird', url: 'javascript:alert(1)', iv: 'soon', fuDone: 'yes', stAt: 'never' } }, mine: [{ id: 'evil', url: 'ftp://x' }], hide: 'x', follow: 'x' }; save(); render()")
        a.page.wait_for_timeout(200)
        check("damaged data is repaired, never trusted",
              a.js("(() => { const J = S.jh; return !J.jobs.a && J.jobs.b.st === 'saved' && J.jobs.b.url === '' && J.jobs.b.iv === '' && J.jobs.b.fuDone === false && J.me.where === '' && J.me.work.length === 0 && J.me.type === '' && J.me.minPay === 0 && J.me.w.pay === 100 && J.me.w.exp === 15 && Array.isArray(J.me.titles) && Array.isArray(J.me.inds) && J.me.yrs === 0 && J.mine[0].id.startsWith('p-') && J.mine[0].url === '' && Array.isArray(J.hide) && Array.isArray(J.follow) && Array.isArray(J.cv.exp); })()"))
        a.js("S.jh.cv = { head: 'Driver', bul: ['Led 3 people'] }; jh(); save()")
        check("a resume from the first build (loose lines) moves into one experience entry", a.js("S.jh.cv.exp.length === 1 && S.jh.cv.exp[0].bul[0] === 'Led 3 people' && S.jh.cv.bul.length === 0"))
        a.close()
        a = phone(b, base, fail=True)
        a.js("jhClick({ jhtab: 'radar', jhroot: '1' })"); a.page.wait_for_timeout(200)
        check("a feed that fails says so with Try again - no blank screen", "Couldn't load today's jobs" in pane(a) and a.js("!!document.querySelector('#jhSheet [data-jhreload]')"))
        a.page.wait_for_timeout(600)
        check("a failed download is asked for once - it never loops", len(a.ctx._jobs) == 1, len(a.ctx._jobs))
        tap(a, "#jhSheet [data-jhreload]"); a.page.wait_for_timeout(300)
        check("Try again asks once more", len(a.ctx._jobs) == 2, len(a.ctx._jobs))
        a.close()

        print("\n[13. the engine hooks]")
        a = T.App(b, base, look=None); T.setup(a)
        check("every Hub's family list has Job Hub", a.js("HUBS.some(h => h.id === 'jobhub' && /jobhub\\/$/.test(h.url))"))
        notes = a.js("fetch('version.json').then(r => r.json())")
        check("one engine version everywhere (app, offline worker, update notes)", a.js("VERSION") == notes["version"] and
              f'const CACHE = "dayhub-v{notes["version"]}";' in open(os.path.join(T.ROOT, "sw.js"), encoding="utf-8").read())
        check("1.66.3's note is Job Hub's, with no price words", notes["notes"]["1.66.3"][0].startswith("💼 Job Hub:") and "$" not in notes["notes"]["1.66.3"][0])
        check("1.66.1's note is Hub Universe's (Job Hub joins the planets)", notes["notes"]["1.66.1"][0].startswith("🪐 Hub Universe:") and "Job Hub" in notes["notes"]["1.66.1"][0])
        check("1.66.2's note is Job Hub's, with no price words (the same notes reach the Play apps' engine)", notes["notes"]["1.66.2"][0].startswith("💼 Job Hub:") and "$" not in notes["notes"]["1.66.2"][0])
        check("the update note for Job Hub goes only to Job Hub", any(x.startswith("💼 Job Hub:") for x in notes["notes"]["1.66"]) and not a.js("noteForMe('💼 Job Hub: hello')"))
        a.close()

        print("\n[15. the price: 30 days free, then $4.99/month - then only the lock screen]")
        a = phone(b, base)
        check("the plan: Job Hub, $4.99/month, 30 free days, its own Whop link", a.js("[PLAN.JOB_NAME, PLAN.JOB_MONTHLY, PLAN.JOB_TRIAL_DAYS, PLAN.JOB_CHECKOUT_URL]") == ["Job Hub", "$4.99/month", 30, "https://whop.com/commander-marvel-por-picks/job-hub-marvel"])
        bar = a.js("(document.querySelector('.jh-trialbar') || {}).innerText || ''")
        check("a new phone: Home says 30 free days are left and where to enter a subscription", "Free for 30 more days" in bar and "$4.99/month" in bar and "Already subscribed?" in bar, bar)
        a.js("jhClick({ jhtab: 'more', jhroot: '1' })"); a.page.wait_for_timeout(100); a.js("hideJh(); openSettings()"); a.page.wait_for_timeout(150)
        box = a.js("document.getElementById('proBox').innerText")
        check("⚙ shows Job Hub's own plan: what it gives, $4.99/month after the free month, the Buy link", "Your whole job search" in box and "$4.99/month after your free month" in box
              and a.js("!!document.querySelector('#proBox a[href=\"https://whop.com/commander-marvel-por-picks/job-hub-marvel\"]')"), box[:400])
        a.js("closeSettings()"); a.js("S.jh.setupDay = addDays(today(), -29); save(); render()")
        check("day 30: one free day left, still open", "Free for 1 more day" in a.js("(document.querySelector('.jh-trialbar') || {}).innerText || ''") and not a.js("jhPaused()"))
        a.js("S.jh.setupDay = addDays(today(), -30); save(); render()"); a.page.wait_for_timeout(150)
        t = a.js("document.getElementById('cards').innerText")
        check("after 30 days: only Scott's lock screen - Keep your career momentum, the price, one buy button, restore, export", a.js("jhPaused()") and "Keep your career" in t and "momentum." in t
              and "Your free month has ended." in t and "Keep Job Hub working for me" in t and "Cancel anytime" in t and "Already subscribed? Restore access" in t and "Save or export my information" in t
              and "Your saved jobs and resume stay on this device." in t and "Command Center" not in t and a.js("document.body.classList.contains('hub-locked')")
              and a.js("document.querySelector('.jh-lock .hl-buy').getAttribute('href')") == "https://whop.com/commander-marvel-por-picks/job-hub-marvel", t[:400])
        a.js("jhSaveJob(jhJob('gh:acme:1'), 'applied'); jhSaveJob(jhJob('lv:fleetco:2')); save(); render()"); a.page.wait_for_timeout(200)
        t = a.js("document.getElementById('cards').innerText")
        check("the first-month numbers are this phone's real ones (3 strong matches today, 2 roles saved, 1 application) with the 'started making moves' pitch",
              "YOUR FIRST MONTH WITH JOB HUB" in t and "3\nStrong matches today" in t and "2\nRoles saved" in t and "1\nApplication tracked" in t and "already started making moves" in t, t[:700])
        check("the bottom bar is hidden, and no page opens while locked", a.js("getComputedStyle(document.getElementById('jhNav')).display") == "none" and (a.js("jhClick({ jhtab: 'radar', jhroot: '1' }), JH_OPEN") is False))
        check("nothing was deleted", a.js("S.jh.me.titles[0]") == "Operations Manager")
        a.js("localStorage.setItem('jobhub.pro', JSON.stringify({ buyer: 'sam@example.com', ok: true, checked: Date.now() })); render()"); a.page.wait_for_timeout(150)
        check("bought: the lock lifts and everything is back, with no free-days line", not a.js("jhPaused()") and "Command Center" in a.js("document.getElementById('cards').innerText") and not a.js("!!document.querySelector('.jh-trialbar')"))
        a.close()
        print("\n[14. Hub Universe: Job Hub is a planet]")
        a = phone(b, base)
        a.js("(() => { const x = jhSaveJob(jhJob('gh:acme:1'), 'interview'); x.iv = '2026-10-02T14:00'; const y = jhSaveJob(jhJob('lv:fleetco:2'), 'applied'); y.fu = '2026-10-01'; y.fuNote = 'Email Dana'; save(); })()")
        before = a.js("localStorage.getItem('jobhub.v1')")
        a.page.goto(base + "/../hubuniverse/"); a.page.wait_for_function("typeof uniHomeHtml === 'function'"); a.page.wait_for_timeout(300)
        P = a.js("(() => { const h = UNI_CACHE.find(h => h.id === 'job'); return h && { set: h.set, val: String(h.val), items: h.items.map(i => i.text + ' | ' + i.sub), br: h.branches.map(x => x[1] + ' ' + x[2]) }; })()")
        check("Job Hub is a planet in the Everyday orbit, in use: 1 interview", P and P["set"] and P["val"] == "1 interview" and a.js("UNI_HUBS.find(h => h[0] === 'job')[6]") == "Everyday", P)
        check("its interview and follow-up show in Needs You", P and any(x.startswith("Interview: Operations Manager | tomorrow") for x in P["items"]) and any(x == "Follow up: Fleet Operations Manager | Email Dana" for x in P["items"]), P)
        check("its branches: Saved, Applied, Interviews, Offers, Resume", P and P["br"] == ["Saved 0", "Applied 1", "Interviews 1", "Offers 0", "Resume add"], P)
        check("no longer 'coming soon', and Universe never changes Job Hub's data", "Job Hub" not in a.js("UNI_SOON.join()") and a.js("localStorage.getItem('jobhub.v1')") == before)
        a.close()
        jhdir = os.path.join(os.path.dirname(T.ROOT), "jobhub")
        sw = open(os.path.join(jhdir, "sw.js"), encoding="utf-8").read()
        shell = re.search(r"const SHELL = \[(.*?)\];", sw, re.S).group(1)
        missing = [f for f in re.findall(r'"([^"]+)"', shell) if f != "./" and not os.path.exists(os.path.normpath(os.path.join(jhdir, f)))]
        check("every file Job Hub's offline worker keeps exists", not missing, missing)
        man = json.load(open(os.path.join(jhdir, "manifest.json"), encoding="utf-8"))
        check("its install file: own id, own icons", man["id"] == "/jobhub/" and all(os.path.exists(os.path.join(jhdir, i["src"])) for i in man["icons"]))
        a = phone(b, base, width=360)
        a.js("(() => { jhSaveJob(jhJob('gh:acme:1'), 'interview'); S.jh.cv.exp = [{ id: 'e1', t: 'Dispatch Supervisor', co: 'ShipCo', from: '2024-01', to: '', bul: ['Led a team of 12'] }]; save(); })()")
        bad = [] if no_sideways(a) else ["home"]
        for how in ("jhClick({ jhtab: 'radar', jhroot: '1' })", "jhClick({ jhjob: 'gh:acme:1' })", "jhClick({ jhjtab: 'pay' })", "jhClick({ jhjtab: 'comp' })", "jhClick({ jhjtab: 'req' })",
                    "jhClick({ jhtab: 'fit' })", "jhClick({ jhemp: 'Acme Logistics' })", "jhClick({ jhetab: 'ins' })", "jhClick({ jhtrack: 'gh:acme:1' })", "jhClick({ jhtab: 'pipe', jhroot: '1' })",
                    "jhClick({ jhtab: 'alerts', jhroot: '1' })", "jhClick({ jhtab: 'resume', jhroot: '1' })", "jhClick({ jhtab: 'edit' })", "jhClick({ jhexp: 'e1' })", "jhClick({ jhtailorgo: '' })",
                    "jhClick({ jhtab: 'prefs', jhroot: '1' })", "jhClick({ jhtab: 'paste', jhroot: '1' })", "jhClick({ jhtab: 'more', jhroot: '1' })"):
            a.js(how); a.page.wait_for_timeout(80)
            if not no_sideways(a): bad.append(how)
        check("no sideways scroll at 360 px on any Job Hub page", not bad, bad)
        a.close()

        print("\n[Big and Biggest text: a long pay never covers the job (12/21, Together AI on that day's real list)]")
        ROWFIT = """(() => { const r = document.querySelector('#cards .jh-row'); if (!r) return 'no job row';
          r.querySelector('.grow > b').textContent = 'Staff Product Manager, AI Infrastructure (Fleet Management)'; r.querySelector('.grow > small').textContent = 'Together AI';
          r.querySelector('.jh-pay').textContent = '$260K \u2013 $300K'; const o = [], R = e => e.getBoundingClientRect();
          const t = R(r.querySelector('.grow > b')), p = R(r.querySelector('.jh-pay')), m = R(r.querySelector('.jh-pill')), co = r.querySelector('.grow > small');
          for (const [n, q] of [['pay', p], ['match', m]]) if (q.left < t.right - 1 && q.right > t.left + 1 && q.top < t.bottom - 1 && q.bottom > t.top + 1) o.push(n + ' covers the title');
          if (co.scrollWidth > co.clientWidth + 1) o.push('company cut short'); const lo = r.querySelector('.jh-loc'); lo.lastChild.textContent = 'Little Rock, AR · 12 mi · Full-time'; if (lo.scrollWidth > lo.clientWidth + 1) o.push('town line cut short'); if (p.right > R(r).right + 1 || p.left < R(r).left) o.push('pay outside the row');
          if (document.documentElement.scrollWidth > innerWidth + 1) o.push('sideways'); return o; })()"""
        for w in (360, 412):
            for size in ("big", "max"):
                a = phone(Mobile(b), base, width=w); a.js(f"textSizeSet('{size}')"); a.page.wait_for_timeout(350)
                check(f"{w} px, {'Big' if size == 'big' else 'Biggest'}: the pay and the match sit clear of the title, the company shows whole", a.js(ROWFIT) == [], a.js(ROWFIT)); a.close()
        b.close()
    srv.shutdown()
    real = [e for e in T.ERRORS if "Failed to load resource" not in e]
    check("no page errors", not real, real[:5])
    print(f"\n{OK} passed, {FAIL} failed")
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
