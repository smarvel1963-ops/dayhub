"""
SAVE AS: test_hub_links.py   LOCATION: C:/MarvelApps/dayhub/tests/test_hub_links.py

LINKS BETWEEN THE HUBS (hublinks.js, v2.14; Scott 12/13 "build both of those plans too"). Day Hub shows Trip Hub's trips, Job Hub's interviews, the
family calendar and Pet Hub's visits and shots, each only after a Yes. Checks: a phone without those Hubs downloads nothing; one question per Hub, asked
once; nothing shows before the Yes; every date is right and names its Hub; a thing typed in both shows once; adults-only family events never show,
whoever holds the phone; the dates agree with those Hubs' own calendars; nothing is written to the other Hub or copied into this one; nothing from Job,
Family or Pet Hub goes to the AI, the Google Calendar, the Google Sheet, the reminders or the saved Top 3; Hub family off and the Play apps; crafted
records; Hub Universe counts nothing twice; it fits small phones. Made-up people only, no network, frozen clock (Thu 2026-10-01).

RUN:   python tests/test_hub_links.py [section ...]     (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}")
    else: FAIL += 1; print(f"  FAIL  {name}  {str(extra)[:700]}")

PETP, JOBP = "/../pethub/", "/../jobhub/"
TRIPS = {"name": "Sam", "trips": [
    {"id": "t1", "type": "trip", "name": "Orlando", "start": "2026-10-01", "end": "2026-10-05", "total": 900, "payments": [{"id": "pa", "amt": 300, "day": "2026-09-01"}], "finalDue": "2026-10-03",
     "bookings": [{"id": "b1", "kind": "flight", "num": "AA 1234", "a": "DFW", "b": "MCO", "day": "2026-10-01", "t": "13:00", "endT": "17:10"},
                  {"id": "b2", "kind": "hotel", "a": "Sample Inn", "b": "1 Main St", "day": "2026-10-01", "t": "18:00", "endDay": "2026-10-05", "endT": "11:00", "num": "CONF-98765"}],
     "drives": [{"id": "dv1", "day": "2026-10-03", "from": "Orlando", "to": "Tampa", "t": "09:00", "miles": 85, "mins": 90}],
     "fun": [{"id": "fn1", "day": "2026-10-04", "title": "Sample Show", "t": "19:00", "pick": "must"}]},
    {"id": "t2", "type": "trip", "name": "Denver", "start": "2026-10-20", "end": "2026-10-23"},
    {"id": "t3", "type": "trip", "name": "Someday", "start": None, "end": None},
    {"id": "t4", "type": "trip", "name": "Old Vegas", "start": "2026-08-01", "end": "2026-08-03"}]}
JOBS = {"name": "Sam", "jh": {"setup": True, "me": {"titles": ["Driver"], "minPay": 98765, "need": ["NEEDSECRET"]}, "ans": {"x": "ANSWERSECRET"}, "jobs": {
    "j1": {"id": "j1", "t": "Warehouse Lead", "co": "Acme Co", "st": "interview", "iv": "2026-10-01T14:00", "pay": "$98,765"},
    "j2": {"id": "j2", "t": "Driver", "co": "Beta LLC", "st": "applied", "fu": "2026-10-06", "fuNote": "NOTESECRET"},
    "j3": {"id": "j3", "t": "Closed One", "co": "Gone Inc", "st": "closed", "fu": "2026-10-06"},
    "j4": {"id": "j4", "t": "Done One", "co": "Done Inc", "st": "applied", "fu": "2026-10-06", "fuDone": True}}}}
FAMILY = {"name": "Sam", "fh": {"setup": True, "me": "m1", "name": "Sample", "members": [
    {"id": "m1", "name": "Sam", "role": "owner", "face": "🧑", "color": "#ff6b6b"}, {"id": "m2", "name": "Kim", "role": "adult", "face": "👩", "color": "#ff9f43", "bday": "1984-10-07"},
    {"id": "m3", "name": "Emma", "role": "child", "face": "👧", "color": "#feca57", "bday": "2016-10-08"}, {"id": "m4", "name": "Leo", "role": "child", "face": "👦", "color": "#1dd1a1", "bday": "2014-10-12"},
    {"id": "m5", "name": "Pat", "role": "guest", "face": "🙂", "color": "#c8d6e5", "bday": "1990-10-13"}],
    "share": {"m4": {"bday": {"to": "parents"}}, "m5": {"bday": {"to": "some", "ids": ["m1"]}}}, "events": [
    {"id": "e1", "title": "Family dinner", "kind": "family", "date": "2026-10-01", "time": "18:30", "where": "Grandma's", "who": [], "skip": [], "rep": "none"},
    {"id": "e2", "title": "Soccer practice", "kind": "sports", "date": "2026-09-03", "time": "17:00", "where": "Field 3", "who": ["m3"], "skip": ["2026-10-08"], "rep": "weekly", "until": "2026-10-29"},
    {"id": "e3", "title": "SURPRISE PARTY", "kind": "party", "date": "2026-10-01", "time": "20:00", "vis": "adults", "who": [], "skip": [], "rep": "none"},
    {"id": "e4", "title": "Lawyer visit", "kind": "appt", "date": "2026-10-02", "time": "09:00", "vis": "adults", "who": ["m1"], "skip": [], "rep": "monthly"},
    {"id": "e5", "title": "School break", "kind": "school", "date": "2026-10-05", "time": "", "who": ["m3", "m4"], "skip": [], "rep": "none"},
    {"id": "e6", "title": "Trash night", "kind": "other", "date": "2026-01-31", "time": "", "who": ["m1"], "skip": [], "rep": "monthly"},
    {"id": "e7", "title": "Piano", "kind": "lesson", "date": "2026-09-24", "time": "16:00", "who": ["m4"], "skip": [], "rep": "2weeks"}],
    "chores": [{"id": "c1", "title": "CHORESECRET", "who": "m3", "every": "once", "date": "2026-10-02", "log": {}}], "todos": [], "lists": [], "payouts": [], "card": {"sitter": "CARDSECRET"}}}
PETS = {"name": "Sam", "pt": {"setup": True, "cur": "p1", "pets": [
    {"id": "p1", "name": "Rex", "species": "dog", "bday": "2020-10-10", "gotcha": "2021-10-11", "color": "#f97316", "chip": "CHIPSECRET"},
    {"id": "p2", "name": "Old Tom", "species": "cat", "bday": "2005-10-10", "passed": "2024-01-01", "color": "#f97316"}],
    "shots": [{"id": "s1", "pet": "p1", "name": "Rabies", "date": "2025-10-09", "due": "2026-10-09"}], "meds": [{"id": "md", "pet": "p1", "name": "MEDSECRET", "times": [], "end": "2026-10-03"}],
    "visits": [{"id": "v1", "pet": "p1", "date": "2026-10-02", "time": "10:30", "reason": "Checkup", "vet": "Dr. Sample"}]}}
ALL = {"triphub.v1": TRIPS, "jobhub.v1": JOBS, "familyhub.v1": FAMILY, "pethub.v1": PETS}
SECRETS = ["SURPRISE", "Lawyer", "CHORESECRET", "CARDSECRET", "NOTESECRET", "NEEDSECRET", "ANSWERSECRET", "98765", "98,765", "CONF-", "CHIPSECRET", "MEDSECRET", "Leo's birthday", "Pat's birthday", "Old Tom"]
DAY = {"name": "Sam", "city": "", "seenVersion": "99", "todos": [{"id": "td", "title": "Water the plants"}]}
ON = {"trip": 1, "job": 1, "family": 1, "pet": 1}
HLN = {"job": "Job Hub", "family": "Family Hub", "pet": "Pet Hub"}

loaded = lambda a, f="hublinks.js": a.js(f"[...document.scripts].some(s => (s.src || '').split('?')[0].endsWith('/{f}'))")
raw = lambda a, k: a.js(f"localStorage.getItem('{k}')")
items = lambda a, d: a.js(f"dayItems('{d}')")
titles = lambda a, d: [i["title"] for i in items(a, d)]
span = lambda a, n=45: a.js(f"[...Array({n})].flatMap((_, i) => dayItems(addDays(today(), i)).map(x => x.title + ' | ' + (x.sub || ''))).join('\\n')")


def go(a, path="/", fn=None):
    a.page.goto(a.base + path); a.page.wait_for_function("typeof render === 'function' && document.querySelector('#hero .greet')")
    if fn: a.page.wait_for_function(f"typeof {fn} === 'function'", timeout=15000)
    a.js("try { if (briefOpen()) document.querySelector('[data-brief=go]').click(); } catch (e) {}; render(); 0"); a.page.wait_for_timeout(100)

def phone(b, base, recs, links=None, path="/", day=None, **kw):
    """A phone that already has these Hubs' records, then opens Day Hub."""
    a = T.App(b, base, path=path, **kw); a.base = base; d = {**DAY, **(day or {})}
    if links is not None: d["links"] = links
    a.js("([r, d]) => { for (const k in r) localStorage.setItem(k, JSON.stringify(r[k])); localStorage.setItem('dayhub.v1', JSON.stringify(d)); S = normalize(d); 0; }", [recs, d])
    go(a, path, "hlOn" if recs and d.get("family") is not False else None); return a


def t_none(b, base):
    print("\n-- No other Hub on this phone: nothing new is downloaded, nothing is asked")
    a = phone(b, base, {}); a.page.wait_for_timeout(400)
    check("hublinks.js isn't fetched", not loaded(a) and a.js("typeof hlOn") == "undefined")
    check("no question on Home", "Your other Hubs" not in a.page.inner_text("#cards"))
    a.js("openSettings(); 0"); check("no switches in Settings", not a.js("!!document.querySelector('#famBox [data-hllink]')")); a.close()
    print("\n-- Other Hubs that were only opened, never used: still nothing to ask")
    a = phone(b, base, {"triphub.v1": {"trips": []}, "jobhub.v1": {"jh": {"jobs": {}}}, "familyhub.v1": {"fh": {"members": [], "events": []}}, "pethub.v1": {"pt": {"pets": []}}})
    check("no question", "Your other Hubs" not in a.page.inner_text("#cards") and a.js("hlAskHtml()") == "")
    check("no switches", a.js("hlSettingsHtml()") == ""); a.close()
    print("\n-- A Hub with nothing coming up: no question, but the switch is there")
    a = phone(b, base, {"jobhub.v1": {"jh": {"jobs": {"x": {"t": "Saved one", "co": "Acme Co", "st": "saved"}}}}, "triphub.v1": {"trips": [TRIPS["trips"][3]]}})
    check("nothing to ask about", a.js("hlAskHtml()") == "")
    a.js("openSettings(); 0"); check("Trip Hub and Job Hub in Settings", a.js("[...document.querySelectorAll('#famBox [data-hllink]')].map(x => x.dataset.hllink).join()") == "trip,job"); a.close()


def t_ask(b, base):
    print("\n-- The question: once for each Hub, and nothing shows before a Yes")
    a = phone(b, base, ALL); before = {k: raw(a, k) for k in ALL}
    t = a.page.inner_text("#cards")
    check("Home asks about all four, each by name", all(f"{n} is on this phone." in t for n in ("Trip Hub", "Job Hub", "Family Hub", "Pet Hub")), t[:500])
    check("...and says it only reads, and where the switches are", "only reads them" in t and "Hub family" in t)
    check("Family's question says adults-only stays there", "Adults-only events stay in Family Hub" in t)
    check("nothing from them shows yet", not any(i.get("hub") for d in ("2026-10-01", "2026-10-02", "2026-10-06") for i in items(a, d)) and "Orlando" not in span(a), span(a)[:300])
    check("no list of what's coming yet", "From your other Hubs" not in t)
    a.js("openSettings(); 0")
    check("Settings has a switch for each, all off", a.js("[...document.querySelectorAll('#famBox [data-hllink]')].map(x => x.dataset.hllink + x.checked).join()") == "tripfalse,jobfalse,familyfalse,petfalse")
    a.js("closeSettings(); 0")
    a.page.click('[data-hlset="job:1"]'); a.page.wait_for_timeout(120)
    check("Yes to Job Hub: its interview is on today", "Interview: Warehouse Lead" in titles(a, "2026-10-01"))
    check("...a word about it", "Job Hub's interviews show here now" in a.page.inner_text("#toast"))
    t = a.page.inner_text("#cards"); check("...that question is gone, the others stay", "Job Hub is on this phone" not in t and "Pet Hub is on this phone" in t)
    a.page.click('[data-hlset="pet:0"]'); a.page.wait_for_timeout(120)
    check("Not now to Pet Hub: nothing of it shows", "Rex: vet visit" not in titles(a, "2026-10-02") and "Pet Hub stays on its own" in a.page.inner_text("#toast"))
    go(a, "/", "hlOn"); t = a.page.inner_text("#cards")
    check("opened again: neither is asked again", "Job Hub is on this phone" not in t and "Pet Hub is on this phone" not in t and "Trip Hub is on this phone" in t)
    check("the answers are Day Hub's own", json.loads(raw(a, "dayhub.v1")).get("links") == {"job": 1, "pet": 0}, json.loads(raw(a, "dayhub.v1")).get("links"))
    a.js("openSettings(); 0"); a.page.click('#famBox [data-hllink="pet"]'); a.page.wait_for_timeout(120)
    check("the switch in Settings turns Pet Hub on later", "Rex: vet visit" in titles(a, "2026-10-02") and a.js("document.querySelector('#famBox [data-hllink=pet]').checked"))
    a.page.click('#famBox [data-hllink="job"]'); a.page.wait_for_timeout(120)
    check("...and Job Hub off again", "Interview: Warehouse Lead" not in titles(a, "2026-10-01")); a.js("closeSettings(); 0")
    check("nothing was written to the other Hubs", {k: raw(a, k) for k in ALL} == before)
    print("\n-- What's New first, then the question")
    a.js("S.links = {}; S.seenVersion = '2.13'; saveLocal(); 0"); go(a, "/", "hlOn"); a.page.wait_for_function("document.querySelector('.whatsnew')", timeout=10000)
    t = a.page.inner_text("#cards"); check("What's New shows alone", "What's new in Day Hub" in t and "is on this phone." not in t)
    check("the line about the links is there for this Hub (What's New shows the newest 12)", a.js("NOTES['2.14'].filter(noteForMe).filter(playOk).some(x => x.includes('Use Trip Hub, Job Hub, Family Hub or Pet Hub on the same phone?'))"), t[:400])
    a.page.click("[data-seen]"); a.page.wait_for_timeout(120); check("put away: the question comes", "Trip Hub is on this phone." in a.page.inner_text("#cards"))
    a.close()


def t_trip(b, base):
    print("\n-- Link 1: Trip Hub's trips in Day Hub")
    a = phone(b, base, {"triphub.v1": TRIPS}, {"trip": 1}); before = raw(a, "triphub.v1")
    I = items(a, "2026-10-01"); T1 = [i["title"] for i in I]
    check("the trip's first day, the flight and the hotel", "Trip starts — Orlando" in T1 and any("AA 1234 · DFW → MCO" in x for x in T1) and any("Check-in — Sample Inn" in x for x in T1), T1)
    check("the flight at 1 PM, in its place", [i["t"] for i in I if "Departs" in i["title"]] == ["13:00"], I)
    check("each says Trip Hub", all((i.get("hub") or {}).get("name") == "Trip Hub" for i in I if i["kind"] in ("trip", "book", "fun")) and len([i for i in I if i.get("hub")]) >= 3, I)
    check("a drive, a must-see and the last morning", any("Drive Orlando → Tampa" in x for x in titles(a, "2026-10-03")) and "Sample Show" in titles(a, "2026-10-04") and any("Check-out — Sample Inn" in x for x in titles(a, "2026-10-05")), (titles(a, "2026-10-03"), titles(a, "2026-10-04"), titles(a, "2026-10-05")))
    check("the confirmation number stays in Trip Hub", "CONF-" not in span(a) and "CONF-" not in a.page.content())
    a.js("VIEW = today(); render(); 0"); card = a.card("schedule")
    check("the Schedule card shows them with a Trip Hub tag", "AA 1234" in card and "Trip Hub ›" in card, card[:400])
    check("...a tap on the tag opens Trip Hub", a.js("document.querySelector('[data-card=schedule] .gbadge.hl').href").endswith("/triphub/"))
    tr = a.card("trips"); check("the Trips card lists them under From Trip Hub, with the days to go", "From Trip Hub" in tr and "Denver" in tr and "in 19 days" in tr and "Open Trip Hub" in tr, tr)
    check("...a trip with no dates yet too, one from August not", "Someday" in tr and "Old Vegas" not in tr)
    check("the countdowns know it", a.js("briefCountdowns().some(c => c.title === 'Denver' && c.n === 19)"), a.js("briefCountdowns()"))
    check("the final payment is on its day", "Final payment — Orlando" in titles(a, "2026-10-03"), titles(a, "2026-10-03"))
    check("reminders stay Trip Hub's: the same trip never rings twice", not a.js("(S.remind.on = true, reminderList().some(r => /^(tf|ts|pk|aa|rg|ex|lc):/.test(r.key)))"))
    check("your own trip still reminds you here", a.js("""(() => { S.trips.push({ id: 'own', type: 'trip', name: 'Own trip', start: addDays(today(), 12), end: addDays(today(), 14), finalDue: addDays(today(), 3), total: 100, payments: [] }); S.remind.on = true; const r = reminderList().some(x => /:own\\b/.test(x.key)); S.trips = []; return r; })()"""))
    print("\n-- A trip typed in both Hubs shows once")
    a.js("S.trips = [{ id: 'mine', type: 'trip', name: 'Orlando trip', start: '2026-10-01', end: '2026-10-05' }]; saveLocal(); render(); 0"); T1 = titles(a, "2026-10-01")
    check("one trip day, Day Hub's own", sum("Orlando" in x and x.startswith("Trip starts") for x in T1) == 1 and "Trip starts — Orlando trip" in T1, T1)
    check("...with the flight only Trip Hub knows", sum("AA 1234" in x and "Departs" in x for x in T1) == 1 and [i for i in items(a, "2026-10-01") if "Departs" in i["title"]][0]["hub"]["name"] == "Trip Hub")
    check("...and once in the Trips card", a.js("allTrips().filter(t => /Orlando/.test(t.name)).length") == 1 and "Orlando" not in "".join(a.js("[...document.querySelectorAll('.fam-trips')].map(x => x.innerText)")))
    for nm, st, en, same in (("Orlando", "2026-10-02", "2026-10-04", True), ("ORLANDO!", "2026-10-01", "2026-10-05", True), ("Orlando", "2027-03-01", "2027-03-05", False), ("Girls weekend", "2026-10-01", "2026-10-05", False), ("Orlando", None, None, False)):
        n = a.js("([n, s, e]) => { S.trips = [{ id: 'mine', type: 'trip', name: n, start: s, end: e }]; return allTrips().some(t => t.id === 't1'); }", [nm, st, en])
        check(f"'{nm}' {st} to {en}: {'the same trip' if same else 'a different trip, both show'}", n is (not same))
    a.js("S.trips = []; saveLocal(); render(); 0")
    print("\n-- Cruise Hub and Trip Hub together")
    a.js("""localStorage.setItem('cruisehub.v1', JSON.stringify({ trips: [{ id: 'c1', type: 'cruise', name: 'Sample Cruise', start: '2026-11-01', end: '2026-11-08' }, { id: 't2', type: 'trip', name: 'Denver', start: '2026-10-20', end: '2026-10-23' }] })); render(); 0""")
    tr = a.card("trips"); check("each in its own group, a shared one once", "From Cruise Hub" in tr and "From Trip Hub" in tr and tr.count("Denver") == 1, tr)
    a.js("localStorage.removeItem('cruisehub.v1'); render(); 0")
    print("\n-- Fixed in Trip Hub = fixed here; nothing written, nothing copied")
    a.js("""(() => { const d = JSON.parse(localStorage.getItem('triphub.v1')); d.trips[1].name = 'Boulder'; d.trips = d.trips.filter(t => t.id !== 't1'); localStorage.setItem('triphub.v1', JSON.stringify(d)); render(); return 0; })()""")
    tr = a.card("trips"); check("a new name and a deleted trip show at once", "Boulder" in tr and "Denver" not in tr and "AA 1234" not in span(a, 6), tr)
    a.js("v => { localStorage.setItem('triphub.v1', v); save(); render(); 0; }", before)
    check("Trip Hub's record untouched", raw(a, "triphub.v1") == before)
    check("nothing of it in Day Hub's own record", "Orlando" not in raw(a, "dayhub.v1") and "AA 1234" not in raw(a, "dayhub.v1"))
    check("the Trips card isn't the one-line card while Trip Hub has trips", a.js("!!document.querySelector('[data-card=trips]') && !document.querySelector('[data-card=trips] .mini-info')"))
    print("\n-- Trip Hub doesn't get its own trips back")
    go(a, T.TRIP); check("Trip Hub: 4 trips, none twice, and it doesn't fetch the links file", a.js("allTrips().length") == 4 and not loaded(a), a.js("allTrips().map(t => t.name)")); a.close()


def t_dates(b, base):
    print("\n-- Link 2: Job, Family and Pet Hub's dates in Day Hub")
    a = phone(b, base, ALL, {"job": 1, "family": 1, "pet": 1, "trip": 0}); before = {k: raw(a, k) for k in ALL}
    I = {i["title"]: i for i in items(a, "2026-10-01")}
    check("the interview: 2 PM, with Acme Co, from Job Hub", "Interview: Warehouse Lead" in I and I["Interview: Warehouse Lead"]["t"] == "14:00" and I["Interview: Warehouse Lead"]["sub"] == "Acme Co" and I["Interview: Warehouse Lead"]["hub"]["name"] == "Job Hub", I)
    check("family dinner at 6:30 PM, at Grandma's", I.get("Family dinner", {}).get("t") == "18:30" and I["Family dinner"]["sub"] == "Grandma's" and I["Family dinner"]["hub"]["name"] == "Family Hub")
    check("Emma's soccer names her and the field", I.get("Soccer practice", {}).get("sub") == "Emma · Field 3", I.get("Soccer practice"))
    hub = lambda d: [i["title"] for i in items(a, d) if i.get("hub")]
    check("the follow-up on Oct 6, not a closed or finished one", hub("2026-10-06") == ["Follow up: Driver"], hub("2026-10-06"))
    v = [(i["title"], i["t"], i["sub"]) for i in items(a, "2026-10-02") if i.get("hub")]; check("Rex's vet visit, with the reason and the vet", v == [("Rex: vet visit", "10:30", "Checkup · Dr. Sample")], v)
    check("the shot's due day, Rex's birthday and Gotcha Day", "Rex: Rabies due" in hub("2026-10-09") and "Rex's birthday" in hub("2026-10-10") and "Rex's Gotcha Day" in hub("2026-10-11"))
    check("birthdays the whole family sees: Kim and Emma", "Kim's birthday" in hub("2026-10-07") and "Emma's birthday" in hub("2026-10-08"))
    check("soccer: not on the skipped day, back the week after, gone after its last day", "Soccer practice" not in hub("2026-10-08") and "Soccer practice" in hub("2026-10-15") and "Soccer practice" not in hub("2026-11-05"))
    check("every two weeks, and a 31st of the month", "Piano" in hub("2026-10-08") and "Piano" not in hub("2026-10-15") and "Trash night" in hub("2026-10-31") and "Trash night" not in hub("2026-11-30"))
    everything = span(a, 60) + a.page.content()
    for s in SECRETS: check(f"never shown: {s}", s not in everything)
    print("\n-- What counts as YOUR plan")
    P = {i["title"]: a.js("x => isPlan(x)", i) for d in ("2026-10-01", "2026-10-02", "2026-10-05", "2026-10-06", "2026-10-07", "2026-10-09") for i in items(a, d)}
    check("yes: the interview, the family dinner, the vet", all(P.get(x) for x in ("Interview: Warehouse Lead", "Family dinner", "Rex: vet visit")), P)
    check("no: a kid's practice, a school break, a birthday, a follow-up, a shot that's due", not any(P.get(x, True) for x in ("Soccer practice", "School break", "Kim's birthday", "Follow up: Driver", "Rex: Rabies due")), P)
    print("\n-- On the page")
    a.js("VIEW = today(); render(); 0"); card = a.card("schedule")
    check("the Schedule card names the Hub on each", "💼 Job Hub ›" in card and "Family Hub ›" in card, card[:600])
    check("...each tag opens its Hub", a.js("[...document.querySelectorAll('[data-card=schedule] .gbadge.hl')].map(x => new URL(x.href).pathname.split('/').filter(Boolean).pop()).sort().join()") == "familyhub,familyhub,jobhub")
    check("under it: From your other Hubs, the next 2 weeks", "From your other Hubs" in card and "Tomorrow 10:30 AM · Checkup · Dr. Sample · Pet Hub" in card, card[-700:])
    check("...6 rows at most, today's not repeated, soccer once", a.js("document.querySelectorAll('.hl-row').length") == 6 and a.js("[...document.querySelectorAll('.hl-row b')].filter(x => x.textContent === 'Soccer practice').length") <= 1 and "Family dinner" not in a.js("document.querySelector('.hl-ahead').innerText"))
    a.js("VIEW = addDays(today(), 1); render(); 0"); check("another day: just that day's rows", "Rex: vet visit" in a.card("schedule") and "From your other Hubs" not in a.card("schedule")); a.js("VIEW = today(); render(); 0")
    a2 = phone(b, base, ALL, {"job": 1, "family": 1, "pet": 1, "trip": 0}, look="tiles"); home = a2.page.inner_text("#cards")
    check("the new look: the interview is next, and What's going on says which Hub", "2:00 PM · Interview: Warehouse Lead" in home and "6:30 PM · Family Hub" in home, home[:900]); a2.close()
    print("\n-- Typed in both places: once")
    a.js("""S.events = [{ id: 'x1', title: 'Family dinner', day: '2026-10-01', time: '18:30', rep: 'none' }, { id: 'x2', title: 'Vet for Rex', day: '2026-10-02', time: '10:30', rep: 'none' }, { id: 'x3', title: 'Interview', day: '2026-10-01', time: '14:00', rep: 'none' },
      { id: 'x4', title: 'Dentist', day: '2026-10-02', time: '10:30', rep: 'none' }]; S.people = [{ id: 'pp', name: 'Kim', md: '10-07', kind: 'birthday', year: 1984, lead: 0, got: {} }]; S = normalize(S); saveLocal(); render(); 0""")
    check("the same dinner, the same interview", titles(a, "2026-10-01").count("Family dinner") == 1 and sum("nterview" in x for x in titles(a, "2026-10-01")) == 1, titles(a, "2026-10-01"))
    check("'Vet for Rex' at 10:30 is Rex's vet visit; the dentist at 10:30 is not", sum("Rex" in x for x in titles(a, "2026-10-02")) == 1 and "Dentist" in titles(a, "2026-10-02"), titles(a, "2026-10-02"))
    check("Kim's birthday from My people, not twice", sum("Kim's birthday" in x for x in titles(a, "2026-10-07")) == 1, titles(a, "2026-10-07"))
    a.js("S.events = []; S.people = []; save(); render(); 0")
    print("\n-- Changed there = changed here; nothing written, nothing copied")
    check("the other Hubs' records untouched", {k: raw(a, k) for k in ALL} == before)
    d = raw(a, "dayhub.v1"); check("nothing of theirs in Day Hub's own record", not any(x in d for x in ("Warehouse", "Family dinner", "Soccer", "Rex", "Kim")), d[:300])
    a.js("""(() => { const d = JSON.parse(localStorage.getItem('jobhub.v1')); d.jh.jobs.j1.iv = '2026-10-02T09:15'; localStorage.setItem('jobhub.v1', JSON.stringify(d)); render(); return 0; })()""")
    check("the interview moved in Job Hub: moved here", "Interview: Warehouse Lead" not in titles(a, "2026-10-01") and "Interview: Warehouse Lead" in titles(a, "2026-10-02"))
    a.js("localStorage.removeItem('jobhub.v1'); render(); 0"); check("Job Hub erased: gone here, and no error", "Interview" not in span(a))
    a.close()


def t_private(b, base):
    print("\n-- Adults-only family events stay in Family Hub, whoever holds the phone")
    for me, who in (("m1", "the owner"), ("m2", "the other parent"), ("m3", "a child"), ("m5", "a guest"), ("nobody", "no one picked")):
        fam = json.loads(json.dumps(FAMILY)); fam["fh"]["me"] = me
        a = phone(b, base, {"familyhub.v1": fam}, {"family": 1}); s = span(a, 60) + a.page.content()
        check(f"{who}: no surprise party, no lawyer, the dinner is there", "SURPRISE" not in s and "Lawyer" not in s and "Family dinner" in s)
        check(f"{who}: a birthday kept to parents or picked people doesn't show", "Leo's birthday" not in s and "Pat's birthday" not in s and "Emma's birthday" in s); a.close()
    print("\n-- What leaves the phone or is kept here")
    a = phone(b, base, ALL, ON)
    ctx = a.js("aiContext()"); ctx = ctx if isinstance(ctx, str) else json.dumps(ctx, ensure_ascii=False)
    words = ["Warehouse", "Acme", "Beta LLC", "Family dinner", "Soccer", "Emma", "Kim", "Rex", "Rabies", "Field 3"] + SECRETS
    check("the AI helper gets none of Job, Family or Pet Hub's dates", not any(w in ctx for w in words), [w for w in words if w in ctx])
    check("...it's told there is more on the screen, not from which Hubs", "Dates from other Hub apps" in ctx and "not in this list" in ctx and not any(x in ctx for x in ("Job Hub", "Family Hub", "Pet Hub")), ctx[:600])
    check("...your trips it does get, like Cruise Hub's", "Orlando" in ctx)
    check("after that the day is whole again", "Interview: Warehouse Lead" in titles(a, "2026-10-01"))
    a.js("S.events = [{ id: 'ov', title: 'Dentist', day: today(), time: '14:15', rep: 'none' }]; S = normalize(S); render(); 0")
    pulse = a.js("pulseItems()")
    check("two things at once: Life Pulse says so", any("Warehouse" in json.dumps(x) for x in pulse), pulse)
    ctx = a.js("aiContext()"); check("...the AI isn't told, and the quick Top 3 doesn't keep it", "Warehouse" not in str(ctx) and "Warehouse" not in json.dumps(a.js("top3Quick()")), a.js("top3Quick()"))
    a.js("S.events = []; render(); 0")
    check("not in the lists the Hubs share or send to Google", not any(w in json.dumps(a.js("bxItems(today(), addDays(today(), 60))")) for w in ("Warehouse", "Family dinner", "Rex", "Orlando")))
    R = a.js("(S.remind.on = true, reminderList())")
    check("no reminders of their own from here", not any(any(w in r["title"] for w in ("Warehouse", "Soccer", "Rex", "Orlando", "Family dinner")) for r in R if r["key"][:3] not in ("tm:", "mb:")), [r["key"] + " " + r["title"] for r in R])
    check("an error while the AI list is made never leaves the dates off", a.js("(() => { try { hlWithout(() => { throw new Error('x'); }); } catch (e) {} return dayItems(today()).some(i => /Warehouse/.test(i.title)); })()"))
    a.close()


def t_parity(b, base):
    print("\n-- The same dates those Hubs' own calendars show (one set of rules)")
    for hub, path, key, rec, kinds in (("job", JOBP, "jobhub.v1", JOBS, "iv,fu"), ("pet", PETP, "pethub.v1", PETS, "pbday,shot,visit"), ("family", T.FAMILYP, "familyhub.v1", FAMILY, "fevent,fbday")):
        a = phone(b, base, {key: rec}, {hub: 1})
        here = a.js("id => { const out = []; for (let d = addDays(today(), -60); d <= addDays(today(), 400); d = addDays(d, 1)) (hlMonth(id, d.slice(0, 7))[d] || []).forEach(x => out.push(d + '|' + (x.t || '') + '|' + x.title)); return out.sort(); }", hub)
        a.ctx.route("**/jobs/gov/**", lambda r: r.fulfill(status=200, content_type="application/json", body='{"n": 0, "us": 0, "st": {}}'))   # Job Hub's list of government jobs isn't part of this test
        go(a, path)
        there = a.js("([h, k]) => { const out = [], add = (d, title, ic, kind, x) => { if (k.split(',').includes(kind) && d >= addDays(today(), -60) && d <= addDays(today(), 400)) out.push(d + '|' + (x && x.time ? x.time.padStart(5, '0') : '') + '|' + title); }; BX_OWN[h](addDays(today(), -60), addDays(today(), 400), add); return out.sort(); }", [hub, kinds])
        if hub == "family": there = [x for x in there if not any(s in x for s in ("SURPRISE", "Lawyer", "Leo's birthday", "Pat's birthday"))]
        check(f"{hub}: {len(here)} dates over 15 months, the same list", here == there and len(here) > 1, (sorted(set(here) ^ set(there))[:6], len(there)))
        if hub == "family":
            ic = a.js("FH_KINDS.map(k => k[0] + k[1]).join()"); go(a, "/", "hlOn"); check("the family icons match", a.js("Object.entries(HL_FAMIC).map(([k, v]) => k + v).join()") == ic, ic)
        a.close()
    print("\n-- Hub Universe counts nothing twice")
    seen = []
    for on in ({}, ON):
        a = phone(b, base, ALL, on); go(a, T.UNIP); t = a.page.inner_text("#cards"); seen.append([t.count(w) for w in ("Warehouse Lead", "Family dinner", "Orlando", "vet visit")])
        if on != ON: a.close()
    check("its page is the same with Day Hub's links on or off", seen[0] == seen[1] and seen[0][0] > 0, seen)
    check("none of Day Hub's links is on there (it loads the links file for its own planets, v2.16)", a.js("Object.keys(HL_LINKS).filter(hlOn)") == [], a.js("Object.keys(HL_LINKS).filter(hlOn)")); a.close()


def t_off(b, base):
    print("\n-- Hub family off: every link is off")
    a = phone(b, base, ALL, ON, day={"family": False}); a.page.wait_for_timeout(300)
    check("off from the start: the links file isn't even fetched", not loaded(a) and "Orlando" not in span(a)); a.close()
    a = phone(b, base, ALL, ON)
    a.js("openSettings(); 0"); a.page.click('#famBox [data-fam]'); a.page.wait_for_timeout(150)
    check("nothing from any of them", not any(w in span(a) for w in ("Orlando", "Warehouse", "Family dinner", "Rex")) and "From Trip Hub" not in a.page.inner_text("#cards"))
    check("the switches wait, and say why", a.js("[...document.querySelectorAll('#famBox [data-hllink]')].every(x => x.disabled && x.checked)") and "Turn on the switch above first" in a.page.inner_text("#famBox"))
    a.page.click('#famBox [data-fam]'); a.page.wait_for_timeout(150); check("on again: all back, the answers kept", all(w in span(a) for w in ("Orlando", "Warehouse", "Family dinner", "Rex")))
    a.close()
    print("\n-- The Play app: no offers yet")
    a = phone(b, base, ALL, path="/?src=play", day={"seenVersion": "2.13"}); a.page.wait_for_timeout(300); t = a.page.inner_text("#cards")
    check("it is the Play version", a.js("STORE_MODE") is True)
    check("no question, no What's New lines about it", "is on this phone." not in t and "on the same phone" not in t and a.js("hlAskHtml()") == "", t[:300])
    a.js("openSettings(); 0"); check("no switches", not a.js("!!document.querySelector('#famBox [data-hllink]')")); a.js("closeSettings(); 0")
    a.js("S.links = { trip: 1 }; S.seenVersion = VERSION; save(); render(); openSettings(); 0")
    check("one that was already on can be turned off there", a.js("[...document.querySelectorAll('#famBox [data-hllink]')].map(x => x.dataset.hllink).join()") == "trip")
    check("...and its links keep the Play version", all("src=play" in h for h in a.js("[...document.querySelectorAll('.gbadge.hl, .fam-trips a')].map(x => x.href)")) and a.js("document.querySelectorAll('.gbadge.hl').length") > 0)
    a.close()
    print("\n-- Backups: the answers come along, odd ones don't")
    a = phone(b, base, {})
    check("known shapes only", a.js("normalize({ links: { trip: 1, job: 0, pet: 'yes', '<img>': 1, family: 2 } }).links") == {"trip": 1, "job": 0} and a.js("normalize({ links: 'x' }).links") == {} and a.js("normalize({}).links") == {})
    a.close()


def t_crafted(b, base):
    print("\n-- Old, half-filled or crafted records run nothing and break nothing")
    X = "<img src=x onerror=\"window.__pwn=1\">"
    evil = {"triphub.v1": {"trips": [None, "x", 5, {"id": "\"><script>window.__pwn=2</script>", "type": X, "name": X, "start": "2026-10-01", "end": "2026-09-01", "ports": "nope", "bookings": [{"id": X, "kind": X, "a": X, "b": X, "num": X, "day": "2026-10-01", "t": "99"}, None, {"day": 5}], "drives": [{"day": "2026-10-01", "from": X, "miles": "x", "mins": X, "t": X}], "fun": {"a": 1}, "payments": 7, "total": X, "finalDue": X},
                 {"id": "ok", "name": "Fine trip", "start": "2026-10-01", "end": None, "bookings": "x", "ports": [{"day": "2026-10-01", "name": X, "allAboard": X, "shipOffset": X}]}]},
            "jobhub.v1": {"jh": {"setup": True, "jobs": {"a": 5, "b": None, "c": {"t": X, "co": X, "iv": "2026-10-01T09:00", "fu": X}, "d": {"t": "No date", "iv": "soon"}, "e": {"t": "Fine job", "iv": "2026-10-01T10:00", "co": {"x": 1}}}}},
            "familyhub.v1": {"fh": {"setup": True, "me": X, "share": "x", "members": [None, {"id": X, "name": X, "bday": "2000-10-01", "role": X}], "events": [5, {"title": X, "date": "2026-10-01", "time": X, "who": "all", "skip": 3, "where": X, "kind": "constructor"}, {"title": "Loose", "date": "2026-10-01", "rep": "weekly", "who": [X, 7], "kind": "__proto__"}, {"date": "x", "title": "y"}]}},
            "pethub.v1": {"pt": {"pets": [None, {"id": "p", "name": X, "bday": "2020-10-01"}, {"id": "q"}], "shots": [{"pet": "p", "name": X, "due": "2026-10-01"}], "visits": "x", "meds": [4]}}}
    a = phone(b, base, evil, ON); a.js("openSettings(); closeSettings(); showBrief(); 0"); a.page.wait_for_timeout(200)
    check("nothing ran", a.js("window.__pwn") is None and a.js("document.querySelectorAll('img[src=x]').length") == 0)
    T1 = titles(a, "2026-10-01"); check("the good ones still show", any(x.endswith("— port day") for x in T1) and "Interview: Fine job" in T1 and "Loose" in T1, T1)
    check("names are shown as plain words", any("<img src=x" in x for x in T1) and "<img src=x" in a.page.inner_text("#cards"))
    for bad in ("{broken", "[]", "5", "null", "\"x\""):
        a.js("v => { ['triphub.v1', 'jobhub.v1', 'familyhub.v1', 'pethub.v1'].forEach(k => localStorage.setItem(k, v)); render(); 0; }", bad)
        check(f"a record that reads {bad}: Day Hub draws, nothing from it", a.js("dayItems(today()).filter(i => i.hub).length") == 0 and len(a.page.inner_text("#cards")) > 100)
    a.close()
    print("\n-- A big record doesn't break the day")
    big = json.loads(json.dumps(FAMILY)); big["fh"]["events"] += [{"id": f"z{i}", "title": f"Thing {i}", "kind": "school", "date": "2026-01-05", "time": "08:00", "who": [], "skip": [], "rep": ["daily", "weekly", "monthly", "weekdays"][i % 4], "note": "n" * 300} for i in range(300)]
    a = phone(b, base, {**ALL, "familyhub.v1": big}, ON)
    n = a.js("(() => { let n = 0; for (let i = 0; i < 60; i++) n += dayItems(addDays(today(), i)).length; return n; })()")
    check("300 repeating events, two months of days: all there", n > 3000, n); a.close()


def t_careful(b, base):
    print("\n-- A Yes belongs to this phone: a backup never brings one, or takes one away")
    back = lambda links: "{ savedAt: new Date().toISOString(), data: { ...JSON.parse(JSON.stringify(S)), links: %s } }" % json.dumps(links)
    for how, tail in (("a Drive backup", ""), ("a backup file", ", true"), ("the background sync", ", false, true")):
        a = phone(b, base, ALL); a.js(f"restoreFrom({back(ON)}{tail}); 0"); a.page.wait_for_timeout(150)
        check(f"never asked, then {how} with four Yeses: none of them here", a.js("JSON.stringify(S.links)") == "{}" and "Interview: Warehouse Lead" not in titles(a, "2026-10-01") and "SURPRISE" not in a.page.content(), a.js("S.links"))
        check("...and it still asks", "Job Hub is on this phone" in a.page.inner_text("#cards")); a.close()
    a = phone(b, base, ALL, {"job": 1, "pet": 0}); a.js(f"restoreFrom({back({})}); 0"); check("an older backup doesn't wipe this phone's answers", a.js("S.links") == {"job": 1, "pet": 0} and "Interview: Warehouse Lead" in titles(a, "2026-10-01")); a.close()
    print("\n-- Looks the same, isn't the same")
    fam = json.loads(json.dumps(FAMILY)); fam["fh"]["events"] = [
        {"id": "r", "title": "Family reunion", "kind": "reunion", "date": "2026-10-09", "time": "17:00", "where": "The Park", "who": [], "skip": [], "rep": "none"}, {"id": "s", "title": "⚽", "kind": "sports", "date": "2026-10-09", "time": "18:00", "who": [], "skip": [], "rep": "none"},
        {"id": "p", "title": "Emma soccer practice", "kind": "sports", "date": "2026-10-09", "time": "19:00", "who": [], "skip": [], "rep": "none"}, {"id": "d", "title": "Dinner at Grandma's", "kind": "family", "date": "2026-10-09", "time": "20:00", "who": [], "skip": [], "rep": "none"}]
    mine = {"events": [{"id": "m1", "title": "🎂", "day": "2026-10-09", "time": "18:00", "rep": "none"}, {"id": "m2", "title": "Practice", "day": "2026-10-09", "time": "19:00", "rep": "none"}, {"id": "m3", "title": "Grandma's dinner", "day": "2026-10-09", "time": "20:00", "rep": "none"}],
            "countdowns": [{"id": "c1", "title": "Family reunion", "date": "2026-10-09"}]}
    a = phone(b, base, {"familyhub.v1": fam}, {"family": 1}, day=mine); L = items(a, "2026-10-09"); T1 = [(i["title"], i["t"]) for i in L if i["kind"] == "hub"]
    check("(the countdown is really on that day)", any("Family reunion" in i["title"] and i["kind"] != "hub" for i in L), L)
    check("a countdown with the same words doesn't hide the 5:00 PM one, with its place", ("Family reunion", "17:00") in T1 and any("The Park" in str(i.get("sub")) for i in L), T1)
    check("two pictures for names aren't the same thing; one word in common isn't either", ("⚽", "18:00") in T1 and ("Emma soccer practice", "19:00") in T1, T1)
    check("the same dinner, words turned round, shows once", not any("Dinner at" in x[0] for x in T1), T1); a.close()
    jobs = {"jh": {"setup": True, "jobs": {"a": {"id": "a", "t": "Driver", "co": "Acme Co", "st": "interview", "iv": "2026-10-05T10:00"}, "b": {"id": "b", "t": "Driver", "co": "Beta LLC", "st": "interview", "iv": "2026-10-07T10:00"},
        "c": {"id": "c", "t": "Registered Nurse", "co": "Mercy Hospital", "st": "interview", "iv": "2026-10-01T15:00"}, "d": {"id": "d", "t": "Gym Manager", "co": "Sample Gym", "st": "interview", "iv": "2026-10-01T16:00"}}}}
    a = phone(b, base, {"jobhub.v1": jobs}, {"job": 1}); t = a.page.inner_text(".hl-ahead")
    check("two interviews for the same kind of job: both listed", "Acme Co" in t and "Beta LLC" in t, t)
    check("an interview at a hospital or a gym isn't a doctor's day or a gym day", not any(x["id"] in ("x-ins", "x-gym") for x in a.js("leaveExtras()")), a.js("leaveExtras()"))
    a.js("S.todos = [{ id: 'q', title: 'Interview for the Gym Manager job', done: false }]; S = normalize(S); save(); render(); 0"); n = a.js("document.querySelectorAll('.bx-calx-n [data-calxno]').length")
    if n: a.page.click(".bx-calx-n [data-calxno]"); a.page.wait_for_timeout(250)
    k = a.js("localStorage.getItem('dayhub.calx')") or ""
    check("a to-do note about it can be closed, and none of Job Hub's words are saved by it", n >= 1 and "dup|q|" in k and "manager" not in k.lower() and "gym" not in k.lower(), (n, k))
    a.js("render(); 0"); check("...it stays closed", a.js("document.querySelectorAll('.bx-calx-n').length") == n - 1)
    a.js("eraseAll(); eraseAll(); 0"); check("Erase everything takes the closed notes too", a.js("localStorage.getItem('dayhub.calx')") is None); a.close()
    print("\n-- At the same time: the same one, or somebody else's")
    for mine, rec, key, link, there in [
        ("Jake soccer practice", {"fh": {**FAMILY["fh"], "events": [{"id": "s", "title": "Emma soccer practice", "kind": "sports", "date": "2026-10-09", "time": "15:00", "who": [], "skip": [], "rep": "none"}]}}, "familyhub.v1", "family", True),
        ("Emma soccer", {"fh": {**FAMILY["fh"], "events": [{"id": "s", "title": "Emma soccer practice", "kind": "sports", "date": "2026-10-09", "time": "15:00", "who": [], "skip": [], "rep": "none"}]}}, "familyhub.v1", "family", False),
        ("Luna vet visit", None, "pethub.v1", "pet", True), ("Vet visit", None, "pethub.v1", "pet", False), ("Rex vet", None, "pethub.v1", "pet", False), ("Rex checkup, Dr. Sample", None, "pethub.v1", "pet", False),
        ("Interview a babysitter", 1, "jobhub.v1", "job", True), ("Interview", 1, "jobhub.v1", "job", False), ("Job interview at Acme", 1, "jobhub.v1", "job", False)]:
        if rec is None: rec = {"pt": {"setup": True, "cur": "p1", "pets": PETS["pt"]["pets"][:1], "shots": [], "meds": [], "visits": [{"id": "v", "pet": "p1", "date": "2026-10-09", "time": "15:00", "reason": "Checkup", "vet": "Dr. Sample"}]}}
        if rec == 1: rec = {"jh": {"setup": True, "jobs": {"a": {"id": "a", "t": "Driver", "co": "Acme Co", "st": "interview", "iv": "2026-10-09T15:00"}}}}
        a = phone(b, base, {key: rec}, {link: 1}, day={"events": [{"id": "m", "title": mine, "day": "2026-10-09", "time": "15:00", "rep": "none"}]}); L = [i["title"] for i in items(a, "2026-10-09") if i["kind"] == "hub"]
        check(f"yours is {mine!r}: {HLN[link]}'s {'shows too' if there else 'is the same one'}", bool(L) == there and mine in titles(a, "2026-10-09"), L); a.close()
    print("\n-- The same trip in both Hubs, longer in Trip Hub")
    tr = {"trips": [{"id": "z1", "name": "Denver", "start": "2026-10-20", "end": "2026-10-26", "total": 500, "finalDue": "2026-10-15"}]}
    a = phone(b, base, {"triphub.v1": tr}, {"trip": 1}, day={"trips": [{"id": "d1", "type": "trip", "name": "Denver", "start": "2026-10-20", "end": "2026-10-23", "total": 500}]})
    days = {d: titles(a, d) for d in ("2026-10-15", "2026-10-22", "2026-10-23", "2026-10-25")}
    check("its extra days and its final payment show, the shared days show once", days["2026-10-25"] == ["Denver — day 6"] and days["2026-10-22"] == ["Denver — day 3"] and any("Final payment" in x for x in days["2026-10-15"]), days); a.close()
    print("\n-- A record in Trip Hub that breaks the trip code hides that trip, not the day")
    for kind in ("constructor", "__proto__", "toString", 7, None):
        bad = {"trips": [{"id": "ok", "name": "Orlando", "start": "2026-10-01", "end": "2026-10-03"}, {"id": "bad", "name": "Broken", "start": "2026-10-01", "end": "2026-10-04", "bookings": [{"id": "x", "kind": kind, "a": "Sample Tour", "day": "2026-10-01", "t": "15:00", "leave": {"drive": 20}}]}]}
        a = phone(b, base, {"triphub.v1": bad}, {"trip": 1}); tt = titles(a, "2026-10-01"); R = a.js("(S.remind.on = true, reminderList().length)")
        check(f"booking kind {kind!r}: the day draws, with the trips and the booking on it", any("Orlando" in x for x in tt) and any("Sample Tour" in x for x in tt) and isinstance(R, int), tt); a.close()
    a = phone(b, base, {"triphub.v1": TRIPS}, {"trip": 1}); a.js("(() => { const f = driveItems; driveItems = () => { throw new Error('odd'); }; window._it = dayItems(today()); driveItems = f; return 0; })()")
    check("the trip code failing: the rest of the day is still there", isinstance(a.js("window._it"), list) and not any(i.get("kind") == "book" for i in a.js("window._it"))); a.close()
    print("\n-- What the automatic Top 3 really sends")
    a = phone(b, base, ALL, ON); a.js("localStorage.setItem('dayhub.aipass', 'test-only-passphrase-x7'); window._ai = []; aiCall = async (task, text) => { window._ai.push([task, String(text)]); return { text: '{\"top\":[{\"title\":\"Water the plants\",\"why\":\"due\"}]}' }; }; 0")
    a.js("S.top3 = { day: null, items: [], ai: false }; (async () => { try { await top3Pick(); } catch (e) { window._e = String(e); } })()"); a.page.wait_for_timeout(400); sent = a.js("window._ai")
    words = ["Warehouse", "Acme", "Beta LLC", "Family dinner", "Soccer", "Emma", "Rex", "Rabies", "Job Hub", "Family Hub", "Pet Hub"] + SECRETS
    check("it sends the planner, none of the three Hubs' words or names", len(sent) == 1 and sent[0][0] == "top3" and "Water the plants" in sent[0][1] and not any(w in sent[0][1] for w in words), (a.js("window._e || ''"), [w for w in words if sent and w in sent[0][1]], len(sent)))
    a.close()
    print("\n-- Typing while the file arrives")
    a = phone(b, base, {}, day={"pack": "everyday"}); a.js("localStorage.setItem('pethub.v1', %s); const f = document.createElement('form'); f.innerHTML = '<input id=\"half\">'; document.getElementById('cards').prepend(f); 0" % json.dumps(json.dumps(PETS)))
    a.page.fill("#half", "half a thought"); a.js("hlLoad(); 0"); a.page.wait_for_function("typeof hlOn === 'function'"); a.page.wait_for_timeout(200)
    check("a half-filled box isn't emptied", a.js("(document.getElementById('half') || {}).value") == "half a thought"); a.close()


def t_fit(b, base):
    print("\n-- It fits, in both looks, 320 to 412 wide")
    for look in ("classic", "tiles"):
        for w in (320, 360, 412):
            a = phone(b, base, ALL, {"job": 1, "family": 1, "pet": 1}, width=w, look=look)
            wide = a.js("document.documentElement.scrollWidth - innerWidth")
            small = a.js("[...document.querySelectorAll('.hl-ask .btn, .hl-row')].filter(x => x.getBoundingClientRect().height < 43.5).length")
            check(f"{look} {w}: Home with the question", wide <= 0 and small == 0 and "Trip Hub is on this phone." in a.page.inner_text("#cards"), (wide, small))
            a.js("if (typeof dtOn === 'function' && dtOn()) { TAB = 'today'; render(); } 0"); a.page.wait_for_timeout(80)
            over = a.js("[...document.querySelectorAll('.ti .gbadge.hl, .hl-row, .hl-row .sub')].filter(x => { const r = x.getBoundingClientRect(); return r.right > innerWidth + .5 || r.left < 0; }).length")
            check(f"{look} {w}: the day with their rows", a.js("document.querySelectorAll('.ti .gbadge.hl').length") >= 3 and over == 0 and a.js("document.documentElement.scrollWidth - innerWidth") <= 0, (over, a.js("document.querySelectorAll('.ti .gbadge.hl').length")))
            a.close()


SECTIONS = {"none": t_none, "ask": t_ask, "trip": t_trip, "dates": t_dates, "private": t_private, "parity": t_parity, "off": t_off, "crafted": t_crafted, "careful": t_careful, "fit": t_fit}
def main():
    srv, base = T.serve(); want = sys.argv[1:] or list(SECTIONS)
    with sync_playwright() as p:
        b = p.chromium.launch()
        for s in want:
            try: SECTIONS[s](b, base)
            except Exception as e: check(f"section {s} ran to its end", False, e)
        b.close()
    srv.shutdown()
    errs = [e for e in T.ERRORS if "ERR_FAILED" not in e]
    check("no page errors anywhere", not errs, errs[:5])
    print(f"\n{OK} passed, {FAIL} failed"); sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
