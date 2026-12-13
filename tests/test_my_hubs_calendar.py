"""
SAVE AS: test_my_hubs_calendar.py   LOCATION: C:/MarvelApps/dayhub/tests/test_my_hubs_calendar.py

v2.08 THE "MY HUBS" CALENDAR (app.js; Scott 12/12 "Yes, build it"). Drives the real Hubs against a STAND-IN for Google Calendar (class Google below)
that several test phones share and that CHECKS PERMISSIONS the way the real one does: the main calendar is refused unless the sign-in carries a
permission that covers it, and "calendar.app.created" only opens calendars this app made. NOTHING here talks to the real Google.

Covers: a new person (two permissions, the main calendar never touched); a second Hub and a second phone; renamed, hidden, shared by someone else,
deleted, a different Google account, two at once; a phone connected before v2.08 (works as it did, then one tap moves it), stopped after EVERY single
call and finished later; the old permission gone; their own events here as a separate yes; the quiet renewal with every mix of links; a box left
unticked; Google saying "too fast"; Pro ended, Disconnect, Erase, Restore, the Play wording.

RUN:   python tests/test_my_hubs_calendar.py [group ...]     (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import copy, itertools, json, os, re, sys, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
from test_google_sheet import GIS, PRO, ENDED
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}", flush=True)
    else: FAIL += 1; print(f"  FAIL  {name}  {str(extra)[:900]}", flush=True)

A = "https://www.googleapis.com/auth/"
SEND, LIST, READ, OLD = A + "calendar.app.created", A + "calendar.calendarlist.readonly", A + "calendar.events.owned.readonly", A + "calendar.events"
DRIVE, FILE, MAIL = A + "drive.appdata", A + "drive.file", A + "gmail.readonly"
AT = "2026-10-01T14:00:00"                                                     # a Thursday
PATH = {"day": "/", "money": T.MONEYP, "home": T.HOMEP, "cruise": T.CRUISE, "universe": T.UNIP, "family": T.FAMILYP}
MARK = "my-hubs-calendar-1"


class Bad(Exception):
    def __init__(self, code, reason="badRequest"): self.code, self.reason = code, reason


class Google:
    """The pretend Google Calendar. cals: id -> {id, summary, description, owner, made (by this app), hidden, selected, shared, events}."""
    def __init__(self):
        self.me, self.n, self.log, self.bad = "sam@example.com", 0, [], []
        self.cals = {self.me: self.cal(self.me, "sam", "", made=False)}
        self.stop = None                                                       # (k, "dead" | "lost"): the k-th call from now never arrives / arrives but its answer is lost
        self.then = None                                                       # runs once, right before a calendar is made
        self.say = []                                                          # refusals to hand out first
        self.page = 100
        self.alias = ""                                                        # the address Google names as the owner, when it isn't the main calendar's
        self.late = 0                                                          # so many times a calendar just made can't be read yet
    def cal(self, i, name, desc, made=True, owner=None):
        return {"id": i, "summary": name, "description": desc, "owner": owner or self.me, "made": made, "hidden": False, "selected": False, "shared": {}, "events": {}}
    def make(self, name="My Hubs", when="2026-09-01T00:00:00.000Z", who="-", owner=None, desc=None):
        self.n += 1; i = f"hubs{self.n:03d}@group.calendar.google.com"
        self.cals[i] = self.cal(i, name, desc if desc is not None else f"Made by your Hub apps. {MARK} {when} {who}", owner=owner); return self.cals[i]
    # ---- what a test reads
    @property
    def main(self): return self.cals[self.me]
    def hubs(self): return [c for c in self.cals.values() if c["made"] and c["owner"] == self.me]
    def ours(self, c): return {e["extendedProperties"]["private"]["dayhubKey"]: e for e in c["events"].values() if (e.get("extendedProperties") or {}).get("private", {}).get("dayhubApp") == "1"}
    def names(self, c): return sorted(e["summary"] for e in c["events"].values())
    def hits(self, what): return [x for x in self.log if what in x]
    def put(self, c, summary, day="2026-10-05", key=None, owner=None, time=None, **more):
        self.n += 1; i = f"ev{self.n:04d}"
        s, e = ({"dateTime": f"{day}T{time}:00-05:00"}, {"dateTime": f"{day}T{time[:2]}:30:00-05:00"}) if time else ({"date": day}, {"date": day})
        ev = {"id": i, "summary": summary, "start": s, "end": e, "status": "confirmed", **more}
        if key: ev["extendedProperties"] = {"private": {"dayhubApp": "1", "dayhubKey": key, "dayhubHash": "old", **({"dayhubOwner": owner} if owner else {})}}
        c["events"][i] = ev; return ev

    def handle(self, r):
        req = r.request; u = urllib.parse.urlparse(req.url); q = {k: v[0] for k, v in urllib.parse.parse_qs(u.query).items()}; path, m = urllib.parse.unquote(u.path), req.method
        ok = {"Access-Control-Allow-Origin": "*"}
        if "/calendar/v3/" not in path: return r.fulfill(json={"files": []}, headers=ok)
        path = path.split("/calendar/v3")[1]; tok = (req.headers.get("authorization") or "").replace("Bearer ", ""); body = json.loads(req.post_data) if req.post_data else {}
        self.log.append(f"{m} {path}"); how = None
        if self.stop:
            k, kind = self.stop
            if k > 1: self.stop = (k - 1, kind)
            elif kind == "dead": return r.abort()                              # and it stays dead
            else: how = "lost"
        try:
            if self.say: raise self.say.pop(0)
            out = self.api(m, path, q, body, tok)
        except Bad as e:
            if e.reason == "insufficientPermissions": self.bad.append(f"{m} {path}")
            return r.fulfill(status=e.code, json={"error": {"code": e.code, "errors": [{"reason": e.reason}]}}, headers=ok)
        if how == "lost": self.stop = (1, "dead"); return r.abort()
        return r.fulfill(status=204, headers=ok) if out is None else r.fulfill(json=out, headers=ok)

    def paged(self, items, q):
        at = int(q.get("pageToken") or 0); more = at + self.page < len(items)
        return {"items": items[at:at + self.page], **({"nextPageToken": str(at + self.page)} if more else {})}

    def api(self, m, path, q, body, tok):
        if not tok.startswith("tok:"): raise Bad(401, "authError")
        has = set(tok[4:].split(" "))
        def need(*any_of):
            if not has & set(any_of): raise Bad(403, "insufficientPermissions")
        if path.startswith("/users/me/calendarList"):
            i = path[len("/users/me/calendarList"):].strip("/")
            if m == "GET":
                need(LIST); assert not i and q.get("showHidden") == "true", (path, q); L = []
                for c in self.cals.values():
                    role = "owner" if c["owner"] == self.me else c["shared"].get(self.me)
                    if role and not c.get("off"):
                        L.append({"id": c["id"], "summary": c["summary"], "description": c["description"], "accessRole": role, **({"hidden": True} if c["hidden"] else {}),
                                  **({"primary": True} if c["id"] == self.me else {"dataOwner": self.alias or c["owner"]} if c.get("says", True) else {})})
                return self.paged(L, q)
            need(SEND); assert m == "PATCH" and self.cals[i]["made"]; self.cals[i].update(body); return {}
        if path == "/calendars":
            assert m == "POST", m; need(SEND)
            if self.then: f, self.then = self.then, None; f()
            c = self.make(body["summary"], desc=body["description"]); c["timeZone"] = body["timeZone"]; return {"id": c["id"], "summary": c["summary"]}
        g = re.match(r"/calendars/([^/]+)/events(?:/([^/]+))?$", path); assert g, f"never called: {m} {path}"          # a whole calendar is never deleted
        c, i = self.cals.get(self.me if g.group(1) == "primary" else g.group(1)), g.group(2)
        mine = c and (c["owner"] == self.me or self.me in c["shared"]); app = [SEND] if not c or c["made"] else []
        need(OLD, READ, *app) if m == "GET" else need(OLD, *app)
        if not mine: raise Bad(404, "notFound")
        E = c["events"]
        if m == "GET" and self.late and c["made"]: self.late -= 1; raise Bad(404, "notFound")
        if m == "GET":
            L = list(E.values())
            if "privateExtendedProperty" in q:
                assert q["privateExtendedProperty"] == "dayhubApp=1"; L = [e for e in L if (e.get("extendedProperties") or {}).get("private", {}).get("dayhubApp") == "1"]
            return self.paged([{"organizer": {"email": c["id"], "self": True}, **copy.deepcopy(e)} for e in L], q)
        if m == "DELETE":
            if i not in E: raise Bad(410, "deleted")
            assert (E[i].get("extendedProperties") or {}).get("private", {}).get("dayhubApp") == "1", f"touched an event that isn't ours: {E[i]['summary']}"
            del E[i]; return None
        if m in ("POST", "PUT"):
            if "REFUSE" in body["summary"]: raise Bad(400)
            assert body["start"] and body["end"] and body["extendedProperties"]["private"]["dayhubOwner"], body
            if m == "PUT" and i not in E: raise Bad(404, "notFound")
            if m == "POST": self.n += 1; i = f"ev{self.n:04d}"
            E[i] = {**body, "id": i, "status": "confirmed"}; return copy.deepcopy(E[i])
        assert m == "PATCH" and set(body) == {"extendedProperties"}, body
        E[i]["extendedProperties"]["private"].update(body["extendedProperties"]["private"]); return copy.deepcopy(E[i])


SEED = """(() => { S.name = 'Sam'; S.seenVersion = VERSION; S.events = [{id:'e1',day:'2026-10-05',time:'10:00',title:'Vet',rep:'none'},{id:'e2',day:'2026-10-06',time:'',title:'Trash day',rep:'weekly'}];
  S.bills = [{id:'b1',name:'Rent',amount:900,day:15,paid:'2026-09'}]; S.work.shifts = [{id:'w1',day:'2026-10-07',start:'09:00',end:'17:00',brk:0}]; save(); render(); })()"""
WANT = ["bill:b1", "ev:e1", "ev:e2", "sh:w1"]
MBILL = "S.name = 'Sam'; S.seenVersion = VERSION; S.bills = [{id:'m1',name:'Power',amount:80,day:9,paid:'2026-09'}]; "


def phone(b, base, G, hub="day", pro=PRO, seed=True, keep=None, query="", at=AT, granted=None, look="classic"):
    """One test phone. keep = another App: open this Hub on the SAME phone (same storage)."""
    if keep:
        a = keep; a.page.goto(base + PATH[hub] + query); a.page.wait_for_function("typeof render === 'function' && document.querySelector('#hero .greet')")
    else:
        real, hops = T.route, []
        def both(ctx):
            real(ctx); ctx.add_init_script(GIS); ctx.route(re.compile(r"^https://(www|sheets)\.googleapis\.com/"), G.handle)
            ctx.route("https://accounts.google.com/**", lambda r: (hops.append(r.request.url), r.fulfill(body=""))[1])
        T.route = both
        try: a = T.App(b, base, path=PATH[hub] + query, at=at, look=look)
        finally: T.route = real
        a.hops = hops
    if granted is not None: a.js("g => { localStorage.setItem('test.granted', JSON.stringify(g)); window.__gis.granted = g; }", granted)
    if pro: a.js(pro)
    if seed: a.js(SEED)
    a.page.wait_for_timeout(120); return a

def reopen(a, b, base, G, hub="day"): return phone(b, base, G, hub, pro=None, seed=False, keep=a)
def settle(a, ms=0):
    if ms: a.page.clock.run_for(ms)
    quiet = 0                                                                 # a busy PC can be slow to start the sync: quiet means quiet for a while
    for _ in range(300):
        a.page.wait_for_timeout(25); quiet = 0 if a.js("gPushing") else quiet + 1
        if quiet >= 8: break
    a.page.wait_for_timeout(40)
def push(a): a.page.evaluate("async () => { await gcalPush(); }"); a.page.wait_for_timeout(40)
def box(a): a.js("openSettings(); 0"); a.page.wait_for_timeout(50); return a.page.inner_text("#gcalBox")
def html(a): a.js("openSettings(); 0"); return a.page.inner_html("#gcalBox")
def tap(a, sel): a.js("openSettings(); 0"); a.page.click(f"#gcalBox {sel}"); a.page.wait_for_timeout(60); settle(a)
def connect(a): tap(a, "[data-gconnect]"); a.page.wait_for_timeout(80); return toast(a)
def toast(a): return a.js("(document.getElementById('toast') || {}).innerText || ''")
def chips(a): a.js("if (!document.getElementById('sheet').classList.contains('hidden')) closeSettings(); render(); 0"); return T.hero(a)
def asked(a): return a.js("window.__gis.asked")
def hand(a, *scopes): a.js("s => { GTOKEN = 'tok:' + s.join(' '); GTOKEN_EXP = Date.now() + 3e6; GCANS = s; }", list(scopes))        # a sign-in in hand with just these
OLDPHONE = """([old, events]) => { S.gcal = { connected: true, scope: old, fetched: '2026-09-30T12:00:00Z', pushed: '2026-09-30T12:00:00Z', events };
  localStorage.setItem(STORE, JSON.stringify(S)); localStorage.setItem('dayhub.gtok', JSON.stringify({ g: ['tok:' + old, Date.now() + 3e6], d: [null, 0], m: [null, 0], s: [null, 0] })); }"""
def old_phone(b, base, G, hub="day", first="0"):
    """A phone that connected with v2.07 or earlier: the one old permission, a kept sign-in without a list, its items on the main calendar."""
    a = phone(b, base, G, hub, granted=[OLD]); a.js(first); a.js(OLDPHONE, [OLD, []]); reopen(a, b, base, G, hub); settle(a, 1500); return a


# ------------------------------------------------------------------ tests
def t_new(b, base):
    print("\n[1. Somebody new: two permissions, their own calendar, the main one never touched]")
    G = Google(); G.put(G.main, "Sam's own dinner"); a = phone(b, base, G); bx = box(a)
    check("before: what it does, both boxes, no 'hasn't verified' step", "called My Hubs" in bx and "both boxes" in bx and "verified" not in bx and "Connect Google Calendar" in bx, bx)
    check("...and nothing is asked or sent before the tap", not G.log and not asked(a), G.log)
    said = connect(a); q = asked(a)
    check("Connect asks for the two small permissions and nothing else", len(q) == 1 and q[0]["scope"] == f"{SEND} {LIST}" and q[0]["inc"] is True, q)
    c = G.hubs()
    check("one calendar, called My Hubs, in this phone's time zone, ticked so it shows", len(c) == 1 and c[0]["summary"] == "My Hubs" and c[0]["timeZone"] == "America/Chicago" and c[0]["selected"] is True, c)
    check("its description says who made it and keeps the line the Hubs look for", "Made by your Hub apps" in c[0]["description"] and re.search(MARK + r" 2026-10-01T\S+ \w+$", c[0]["description"]) and "sam" not in c[0]["description"], c[0]["description"])
    check("the event, the repeating one, the bill and the shift are on it", sorted(G.ours(c[0])) == WANT, G.ours(c[0]).keys())
    check("the main calendar was never called, and nothing was refused", not G.hits("primary") and not G.bad, (G.hits("primary"), G.bad))
    check("the toast says it's ready", "My Hubs calendar is ready" in said and "4 items" in said, said)
    bx = box(a)
    check("Settings: connected, where it goes, the checks for the phone, reading offered", "calendar called My Hubs" in bx and "Sync now" in bx and "Also show my Google events here" in bx, bx)
    H = html(a)
    check("the phone steps: My Hubs ticked, for Samsung Calendar, Google Calendar and iPhone", H.count("make sure <b>My Hubs</b> is ticked") == 3 and "Samsung Calendar" in H and "Google Calendar app" in H and "iPhone" in H)
    check("the Google warning is named on the reading button only", "Google hasn't verified this app" in bx and bx.index("verified this app") > bx.index("Also show"), bx)
    n = len(G.ours(c[0])); tap(a, "[data-gsync]")
    check("Sync now with nothing new: no copies, and it says so", len(G.ours(c[0])) == n and len(G.hubs()) == 1 and "up to date" in toast(a), toast(a))
    a.js("S.events[0].title = 'Vet (moved)'; S.bills = []; save(); 0"); settle(a, 3500)
    check("a change and a removal follow by themselves", G.ours(c[0])["ev:e1"]["summary"] == "Vet (moved)" and "bill:b1" not in G.ours(c[0]), G.names(c[0]))
    G.log.clear(); reopen(a, b, base, G); settle(a, 1500)
    check("opening the app again syncs with no tap, still never the main calendar", G.hits("GET /calendars/hubs") and not G.hits("primary") and not G.bad and not asked(a), G.log)
    check("nothing of their own calendar shows in the app", a.js("S.gcal.events.length") == 0 and a.js("gReads()") is False)
    G.page = 1; a.js("S.events.push({id:'e3',day:'2026-10-08',time:'',title:'Third',rep:'none'}); saveLocal()"); push(a)
    check("Google hands its lists out in pages: still one calendar, one of each", len(G.hubs()) == 1 and G.names(c[0]).count("Third") == 1 and len(c[0]["events"]) == 4, G.names(c[0]))
    a.close()


def t_hubs(b, base):
    print("\n[2. One calendar for every Hub and every phone]")
    G = Google(); a = phone(b, base, G); connect(a); c = G.hubs()[0]
    phone(b, base, G, "money", keep=a, seed=False); a.js(MBILL + "save(); 0"); said = connect(a)
    check("Money Hub on the same phone: the same calendar, both Hubs' items on it", len(G.hubs()) == 1 and {"bill:m1", *WANT} <= set(G.ours(c)) and G.ours(c)["bill:m1"]["extendedProperties"]["private"]["dayhubOwner"] == "moneyhub", (len(G.hubs()), G.ours(c).keys(), said))
    a.js("S.bills = []; save(); 0"); settle(a, 3500)
    check("Money Hub takes off only its own", set(G.ours(c)) == set(WANT), G.ours(c).keys())
    a2 = phone(b, base, G, "home", seed=False); a2.js("S.name = 'Sam'; S.seenVersion = VERSION; S.events = [{id:'h1',day:'2026-10-09',time:'',title:'Furnace',rep:'none'}]; save(); 0"); connect(a2)
    check("a second phone finds it", len(G.hubs()) == 1 and "ev:h1" in G.ours(c), (len(G.hubs()), G.ours(c).keys()))
    c["summary"] = "House stuff"; c["hidden"] = True; a2.js("S.events.push({id:'h2',day:'2026-10-10',time:'',title:'Gutters',rep:'none'}); saveLocal()"); push(a2)
    check("renamed and hidden: still that one", len(G.hubs()) == 1 and "ev:h2" in G.ours(c))
    check("...and Settings says it's hidden", "hidden in your Google Calendar" in box(a2), box(a2))
    c["hidden"] = False; push(a2); check("shown again: the note goes", "hidden in" not in box(a2))
    c["description"] = "my own words"; a2.js("S.events.push({id:'h3',day:'2026-10-11',time:'',title:'Porch',rep:'none'}); saveLocal()"); push(a2)
    check("somebody rewrote the description: a phone that knows it keeps using it", len(G.hubs()) == 1 and "ev:h3" in G.ours(c))
    a.close(); a2.close()
    G = Google(); other = G.make(when="2025-01-01T00:00:00.000Z", who="zzz", owner="pat@example.com"); other["shared"][G.me] = "owner"; G.put(other, "Pat's vet", key="ev:p1", owner="dayhub")
    a = phone(b, base, G); connect(a)
    check("a husband's or wife's My Hubs, shared with this person: left alone, they get their own", len(G.hubs()) == 1 and G.names(other) == ["Pat's vet"] and sorted(G.ours(G.hubs()[0])) == WANT, (len(G.hubs()), G.names(other)))
    other["says"] = False; push(a)
    check("...also when Google doesn't say whose it is", G.names(other) == ["Pat's vet"] and a.js("S.gcal.cal") == G.hubs()[0]["id"])
    a.close()
    G = Google(); a = phone(b, base, G); a.js(f"window.__gis.untick = '{LIST}'; 0"); connect(a)
    check("only the list box unticked: it still works, on one calendar", len(G.hubs()) == 1 and sorted(G.ours(G.hubs()[0])) == WANT and not G.hits("GET /users/me/calendarList"), (len(G.hubs()), G.log))
    reopen(a, b, base, G); settle(a, 1500)
    check("...opening again makes no second one", len(G.hubs()) == 1)
    phone(b, base, G, "money", keep=a, seed=False); a.js(f"window.__gis.untick = '{LIST}'; 0"); connect(a)
    check("...and another Hub on this phone uses the same one", len(G.hubs()) == 1 and a.js("S.gcal.cal") == G.hubs()[0]["id"], len(G.hubs()))
    bx = box(a); check("Settings says what that box is for", "second My Hubs" in bx and "tick every box" in bx, bx)
    a.js("window.__gis.untick = null; 0"); tap(a, '[data-gconnect="all"]')
    check("...and ticking it later fixes it", a.js("gGiven()") == [SEND, LIST] and "second My Hubs" not in box(a) and len(G.hubs()) == 1, a.js("gGiven()"))
    a.close()


def t_gone(b, base):
    print("\n[3. They deleted it, or it's another Google account]")
    G = Google(); a = phone(b, base, G); connect(a); first = G.hubs()[0]["id"]; a2 = phone(b, base, G, "home"); connect(a2)
    del G.cals[first]; made = len(G.hits("POST /calendars") ) ; reopen(a, b, base, G); settle(a, 1500); said = toast(a)
    for _ in range(3): reopen(a, b, base, G); settle(a, 1500)
    check("deleted: it isn't made again, however often the app opens", not G.hubs() and len(G.hits("POST /calendars")) == made, G.log[-8:])
    check("said once when it happens", "isn't in Google Calendar any more" in said and "isn't in Google" not in toast(a), (said, toast(a)))
    ch = chips(a); bx = box(a)
    check("the home screen has a note and Settings says what happened", "My Hubs calendar is missing" in ch and "It was deleted, or you're signed in to a different Google account" in bx and "Make it again" in bx and "Disconnect" in bx, (ch, bx))
    chips(a); a.page.click('#hero [data-cloudask="cal"]'); a.page.wait_for_timeout(200)
    check("the note opens Settings there", a.js("!document.getElementById('sheet').classList.contains('hidden')"))
    a.js("S.events.push({id:'e5',day:'2026-10-09',time:'',title:'While gone',rep:'none'}); save(); 0"); settle(a, 3500)
    check("a change meanwhile sends nothing anywhere", not G.hubs() and not G.hits("primary"), G.log[-6:])
    tap(a, "[data-gmake]")
    check("one tap makes it again with everything on it", len(G.hubs()) == 1 and sorted(G.ours(G.hubs()[0])) == sorted(WANT + ["ev:e5"]) and "Make it again" not in box(a) and "missing" not in chips(a), (G.hubs(), box(a)))
    reopen(a2, b, base, G, "home"); settle(a2, 1500)
    check("the other phone finds the new one by itself", len(G.hubs()) == 1 and "missing" not in chips(a2) and a2.js("S.gcal.cal") == G.hubs()[0]["id"])
    a2.close()
    keep = G.hubs()[0]["id"]; kept = len(G.cals[keep]["events"]); G.me = "work@example.com"; G.cals[G.me] = G.cal(G.me, "work", "", made=False); push(a)
    check("signed in to another account: nothing is made there by itself, and it asks", not G.hubs() and a.js("gcalAsks()") == "gone")
    tap(a, "[data-gmake]"); check("...their yes makes one there; the first one isn't touched", len(G.hubs()) == 1 and len(G.cals[keep]["events"]) == kept, (len(G.hubs()), len(G.cals[keep]["events"])))
    a.close()
    G = Google(); a = phone(b, base, G); connect(a); G.cals.pop(G.hubs()[0]["id"]); phone(b, base, G, "money", keep=a); connect(a)
    check("deleted, then another Hub taps Connect: that tap makes it", len(G.hubs()) == 1, len(G.hubs()))
    reopen(a, b, base, G, "day"); settle(a, 1500)
    check("...and the first Hub goes along", a.js("gcalAsks()") == "" and len(G.hubs()) == 1 and "ev:e1" in G.ours(G.hubs()[0]))
    a.close()
    G = Google(); a = phone(b, base, G); connect(a); G.hubs()[0]["off"] = True; push(a)
    check("taken off the list but still there (or Google's list is a moment behind): no false alarm, no second one", len(G.hubs()) == 1 and a.js("gcalAsks()") == "")
    a.close()


def t_two(b, base):
    print("\n[4. Two at once]")
    G = Google(); new = G.make(when="2026-09-20T00:00:00.000Z"); G.put(new, "Cruise thing", key="ev:z1", owner="cruisehub"); old = G.make("Renamed", when="2026-09-01T00:00:00.000Z")
    a = phone(b, base, G); a.js("i => { localStorage.setItem('dayhub.mycal', JSON.stringify({ id: i })); }", new["id"]); G.put(new, "Vet", key="ev:e1", owner="dayhub"); connect(a)
    check("two calendars: the older one wins, whatever this phone used before", a.js("S.gcal.cal") == old["id"] and sorted(G.ours(old)) == WANT and len(G.hubs()) == 2, G.ours(old).keys())
    check("this Hub's own item came off the other; another Hub's waits for that Hub; the calendar itself stays", list(G.ours(new)) == ["ev:z1"], G.names(new))
    a.close()
    for when, who in (("2026-09-30T00:00:00.000Z", "older"), ("2026-10-02T00:00:00.000Z", "newer")):
        G = Google(); a = phone(b, base, G); G.then = lambda: G.make(when=when); connect(a); L = {c["description"].split(" ")[-2]: c for c in G.hubs()}; win = L[min(L)]
        check(f"another phone makes one at the same moment ({who}): both end on the older", len(G.hubs()) == 2 and sorted(G.ours(win)) == WANT and sum(len(c["events"]) for c in G.hubs()) == 4 and a.js("S.gcal.cal") == win["id"], [G.names(c) for c in G.hubs()])
        a.close()
    G = Google(); a = phone(b, base, G); a.js("localStorage.setItem('dayhub.mycal', JSON.stringify({ busy: Date.now() - 3000 })); 0"); connect(a)
    check("another Hub on this phone is making it right now: this one waits", not G.hubs() and "Couldn't" not in toast(a), toast(a))
    G.make(); a.js("localStorage.setItem('dayhub.mycal', '{}'); 0"); settle(a, 5000)
    check("...and uses it a few seconds later", len(G.hubs()) == 1 and sorted(G.ours(G.hubs()[0])) == WANT, len(G.hubs()))
    a.close()
    G = Google(); a = phone(b, base, G); a.js("localStorage.setItem('dayhub.mycal', JSON.stringify({ busy: Date.now() - 60000 })); 0"); connect(a)
    check("a Hub that was closed while making it doesn't block the rest", len(G.hubs()) == 1 and a.js("mycal().busy === undefined"))
    c = G.hubs()[0]; G.put(c, "Vet", key="ev:e1", owner="dayhub"); G.put(c, "Trash day, a day moved by hand", key="ev:e2", owner="dayhub", recurringEventId="x"); push(a)
    check("the same item twice (two phones at once): one stays", sum(1 for e in c["events"].values() if e["extendedProperties"]["private"]["dayhubKey"] == "ev:e1") == 1, G.names(c))
    check("one day of a repeating event, moved by hand in Google, isn't taken for a copy", "Trash day, a day moved by hand" in G.names(c), G.names(c))
    a.close()


def main_like_v207(G):
    """The main calendar of somebody who used v2.07: their own events, this Hub's copies, another Hub's."""
    G.put(G.main, "Sam's own dinner", time="18:00"); G.put(G.main, "Vet", key="ev:e1", owner="dayhub"); G.put(G.main, "Rent", key="bill:b1", owner="dayhub")
    G.put(G.main, "Trash day", key="ev:e2"); G.put(G.main, "Power", key="bill:m1", owner="moneyhub"); G.put(G.main, "Summer trip", day="2026-08-01", key="ev:past", owner="dayhub", colorId="5")
PAST = "S.events.push({ id: 'past', day: '2026-08-01', time: '', title: 'Summer trip', rep: 'none' }); 0"

def t_old(b, base):
    print("\n[5. A phone connected before v2.08]")
    G = Google(); main_like_v207(G); a = old_phone(b, base, G, first=PAST)
    check("nothing changes by itself: it writes to the main calendar as it did", not G.hubs() and not G.bad and "sh:w1" in G.ours(G.main) and not G.hits("calendarList"), (G.bad, G.log))
    check("...their own events still show in the app", [e["title"] for e in a.js("S.gcal.events")] == ["Sam's own dinner"], a.js("S.gcal.events"))
    check("...and nothing was asked", not asked(a))
    check("the quiet renewal still names only what this phone has", a.js("GTOKEN_EXP = 0; autoScopes()") == [OLD], a.js("autoScopes()")); a.js("GTOKEN_EXP = Date.now() + 3e6; 0")
    ch = chips(a); bx = box(a)
    check("a note says there's a new calendar; Settings explains it", "a calendar just for your Hubs" in ch and "One tap moves your Day Hub items" in bx and "main Google calendar" in bx and "Move them to My Hubs" in bx, (ch, bx))
    check("the phone steps don't name a calendar it doesn't have yet", "<b>My Hubs</b> is ticked" not in html(a))
    tap(a, "[data-glater]"); check("Not now: the note goes, the offer stays in Settings", "just for your Hubs" not in chips(a) and "Move them to My Hubs" in box(a))
    tap(a, "[data-gconnect]"); c = G.hubs()[0]; q = asked(a)[-1]
    check("one tap: the two small permissions, never the old one again", q["scope"] == f"{SEND} {LIST}", q)
    check("everything is on My Hubs, the past one too, with its colour", sorted(G.ours(c)) == sorted(WANT + ["ev:past"]) and G.ours(c)["ev:past"].get("colorId") == "5", G.ours(c).keys())
    check("the main calendar: their own dinner and the other Hub's bill, nothing of this Hub", G.names(G.main) == ["Power", "Sam's own dinner"], G.names(G.main))
    check("it says so", "on their own calendar now, called My Hubs" in toast(a), toast(a))
    check("their own events still show: nothing was lost", [e["title"] for e in a.js("S.gcal.events")] == ["Sam's own dinner"] and "events show in Day Hub too" in box(a), box(a))
    G.log.clear(); reopen(a, b, base, G); settle(a, 1500)
    check("moved once: after that the main calendar is only read for their events", [x for x in G.log if "primary" in x and not x.startswith("GET")] == [] and len(G.hits("primary")) <= 2 and not G.bad, G.log)
    check("from here the quiet renewal asks for the new ones, not the old one", a.js("GTOKEN_EXP = 0; autoScopes()") == [SEND, LIST], a.js("autoScopes()")); a.js("GTOKEN_EXP = Date.now() + 3e6; 0")
    kept = a.js("localStorage.getItem('dayhub.gtok')"); phone(b, base, G, "money", keep=a, seed=False); a.js(MBILL + "0")
    a.js(OLDPHONE, [OLD, []]); a.js("k => localStorage.setItem('dayhub.gtok', k)", kept); reopen(a, b, base, G, "money"); settle(a, 1500)
    check("the other Hub on this phone moves with no tap: the Hubs share the sign-in", len(G.hubs()) == 1 and "bill:m1" in G.ours(c) and G.names(G.main) == ["Sam's own dinner"] and not asked(a), (G.names(G.main), G.ours(c).keys()))
    a.close()

    G = Google(); main_like_v207(G); a = old_phone(b, base, G, "cruise", first="S.events = [{id:'e2',day:'2026-10-06',time:'',title:'Trash day',rep:'weekly'}]; S.bills = []; S.work.shifts = []; 0")
    G.main["events"][next(i for i, e in G.main["events"].items() if e["summary"] == "Trash day")]["extendedProperties"]["private"].pop("dayhubOwner", None); hand(a, SEND, LIST, OLD); push(a)
    check("another Hub: one from before events had an owner goes along when it's on its list; Day Hub's stay put", sorted(G.ours(G.hubs()[0])) == ["ev:e2"] and "ev:e2" not in G.ours(G.main) and {"ev:e1", "bill:b1", "ev:past"} <= set(G.ours(G.main)), (G.names(G.main), G.ours(G.hubs()[0]).keys()))
    a.close()

    G = Google(); main_like_v207(G); G.put(G.main, "Fine before", key="ev:bad", owner="dayhub"); a = old_phone(b, base, G, first=PAST + "; S.events.push({id:'bad',day:'2026-10-09',time:'',title:'REFUSE',rep:'none'}); 0"); tap(a, "[data-gconnect]")
    check("Google refuses one item: the rest move, its old copy isn't lost", "ev:bad" in G.ours(G.main) and "ev:e1" not in G.ours(G.main) and "couldn't go on your calendar" in toast(a), (G.names(G.main), toast(a)))
    a.js("S.events.find(e => e.id === 'bad').title = 'Fixed'; saveLocal(); 0"); push(a)
    check("...fixed later: it moves too", "ev:bad" in G.ours(G.hubs()[0]) and "ev:bad" not in G.ours(G.main) and a.js("S.gcal.moved") is True)
    a.close()

    G = Google(); main_like_v207(G); a = old_phone(b, base, G, first=PAST); a.js("window.__gis.granted = []; 0"); n = G.names(G.main); tap(a, "[data-gconnect]"); c = G.hubs()[0]
    check("the old permission is gone: everything goes on My Hubs, the old copies stay", sorted(G.ours(c)) == WANT and G.names(G.main) == n, (G.ours(c).keys(), G.names(G.main)))
    check("...the person is told, both things", "can show twice" in box(a) and "stopped showing here" in box(a) and "Show them again" in box(a), box(a))
    check("...the home note too, and no stale events on the day", "Google events stopped showing" in chips(a) and a.js("S.gcal.events.length") == 0)
    G.log.clear(); reopen(a, b, base, G); settle(a, 1500)
    check("...it doesn't keep knocking on the main calendar, and never asked what it may not", not G.hits("primary") and not G.bad, (G.log, G.bad))
    tap(a, "[data-gleft]"); check("OK puts the 'twice' note away", "show twice" not in box(a))
    tap(a, '[data-gread="0"]'); check("Leave it off puts the other away", a.js("gcalAsks()") == "" and "Also show my Google events here" in box(a))
    a.close()


def t_stop(b, base):
    print("\n[6. The move, stopped after every single call]")
    G = Google(); main_like_v207(G); a = old_phone(b, base, G, first=PAST); start = a.js("JSON.stringify(S)")
    sign = lambda: hand(a, SEND, LIST, OLD)
    def again(): a.js("s => { S = JSON.parse(s); localStorage.removeItem('dayhub.mycal'); GMAKE = false; gAgain = false; clearTimeout(gPushTimer); }", start); sign()
    keep = copy.deepcopy(G.cals); all_ = set(WANT + ["ev:past"])
    again(); G.log.clear(); push(a); calls = len(G.log)
    check(f"a clean run: {calls} calls", set(G.ours(G.hubs()[0])) == all_ and G.names(G.main) == ["Power", "Sam's own dinner"], G.log)
    bad = []
    for how in ("dead", "lost"):
        for k in range(1, calls + 1):
            G.cals, G.stop = copy.deepcopy(keep), (k, how); again(); push(a); G.stop = None
            here = set().union(*[G.ours(c) for c in G.cals.values()])
            if not all_ <= here or "Sam's own dinner" not in G.names(G.main) or "bill:m1" not in G.ours(G.main): bad.append((how, k, "missing", all_ - here))
            for _ in range(2): sign(); push(a)
            H = G.hubs()
            if len(H) != 1 or set(G.ours(H[0])) != all_ or len(H[0]["events"]) != len(all_) or G.names(G.main) != ["Power", "Sam's own dinner"] or a.js("S.gcal.moved") is not True:
                bad.append((how, k, "unfinished", len(H), [G.names(c) for c in G.cals.values()]))
    check(f"stopped at each of the {calls} calls, before and after it lands: nothing missing then, one of each after the next sync, one calendar", not bad, bad)
    check("nothing was ever asked of Google that it would refuse", not G.bad, G.bad[:5])
    a.close()


def t_read(b, base):
    print("\n[7. Also show my Google events here: a separate yes]")
    G = Google(); G.put(G.main, "Dinner with Pat", time="18:00"); G.put(G.main, "Roxanne's birthday", day="2026-10-13"); a = phone(b, base, G); connect(a); n = len(asked(a))
    a.js(f"window.__gis.untick = '{READ}'; 0"); tap(a, "[data-gread]"); a.page.wait_for_timeout(100)
    check("the button asks for reading their own calendars, not the old permission", len(asked(a)) == n + 1 and asked(a)[-1]["scope"] == f"{SEND} {LIST} {READ}", asked(a)[-1])
    check("its box left unticked: says which one, sending goes on", "See the events on Google calendars you own" in toast(a) and not a.js("gReads()") and not G.bad and "Connected" in box(a), toast(a))
    a.js("window.__gis.untick = null; 0"); tap(a, "[data-gread]"); a.page.wait_for_timeout(150)
    check("ticked: their events show in the app, the Hubs' own don't show twice", sorted(e["title"] for e in a.js("S.gcal.events")) == ["Dinner with Pat", "Roxanne's birthday"], a.js("S.gcal.events"))
    check("...birthdays are found", [d["name"] for d in a.js("S.gcal.dates || []")] == ["Roxanne"], a.js("S.gcal.dates"))
    check("...and it is only ever read", not [x for x in G.log if "primary" in x and not x.startswith("GET")])
    check("Settings says so", "Your Google events show in Day Hub too" in box(a), box(a))
    check("the quiet renewal carries it", a.js("GTOKEN_EXP = 0; autoScopes()") == [SEND, LIST, READ], a.js("autoScopes()")); a.js("GTOKEN_EXP = Date.now() + 3e6; 0")
    tap(a, '[data-gread="0"]'); check("Stop showing them: gone from the app at once", a.js("S.gcal.events.length") == 0 and not a.js("gReads()"))
    q = len(asked(a)); tap(a, "[data-gread]"); a.page.wait_for_timeout(100); check("back on: no Google page, it's allowed already", len(asked(a)) == q and a.js("S.gcal.events.length") == 2, (len(asked(a)), q))
    phone(b, base, G, "money", keep=a); connect(a)
    check("another Hub on this phone doesn't start showing them by itself", a.js("S.gcal.events.length") == 0 and "Also show my Google events here" in box(a) and "verified" not in box(a), box(a))
    tap(a, "[data-gread]"); a.page.wait_for_timeout(200); bx = "bxItems(today(), addDays(today(), 60)).filter(i => i.kind === 'g').map(i => [i.title, i.time])"      # v2.10: "here" means here
    check("turned on in Money Hub: they are on Money Hub's own Calendar page", ["Dinner with Pat", "18:00"] in a.js(bx), (a.js(bx), a.js("S.gcal.events")))
    a.js("closeSettings(); bxOpen('cal'); 0"); a.page.wait_for_timeout(150); d = a.js("S.gcal.events.find(e => e.title === 'Dinner with Pat').day"); a.js(f"BX.day = '{d}'; bxDraw(); 0"); a.page.wait_for_timeout(100)
    check("...and that day lists it", "Dinner with Pat" in a.page.inner_text("#bxSheet"), a.page.inner_text("#bxSheet")[:300]); a.js("bxClose(); openSettings(); 0"); a.page.wait_for_timeout(100)
    tap(a, '[data-gread="0"]'); check("Stop showing them: off the Calendar page too", a.js(bx) == [], a.js(bx))
    phone(b, base, G, "universe", pro=PRO.replace("'dayhub.pro'", "PRO_KEY"), seed=False, keep=a); connect(a); tap(a, "[data-gread]"); a.page.wait_for_timeout(200)
    check("Hub Universe, with Day Hub showing them too: each Google event once", sorted(a.js(bx)) == sorted(a.js("S.gcal.events.filter(e => e.day >= today()).map(e => [e.title, e.time || ''])")) and len(a.js(bx)) > 0, (a.js(bx), a.js("S.gcal.events")))
    tap(a, '[data-gread="0"]'); phone(b, base, G, "family", seed=False, keep=a); a.js("openSettings(); 0"); a.page.wait_for_timeout(100)
    check("Family Hub says what it does with them: reminders, never the family calendar", "Also remind me about my Google events" in a.js("gReadHtml()") and "stay off the family calendar" in a.js("(() => { S.gcal.read = true; const h = gReadHtml(); S.gcal.read = false; return h; })()"))
    reopen(a, b, base, G, "day"); settle(a, 1500); hand(a, SEND, LIST); a.page.evaluate("async () => { await gcalFetch(true); await gcalPush(); }")
    check("Google stops allowing it: said once, nothing old left on the day, sending goes on", "Google events stopped showing" in chips(a) and a.js("S.gcal.events.length") == 0 and "Show them again" in box(a) and a.js("gReady()"), chips(a))
    tap(a, '[data-gread="1"]'); a.page.wait_for_timeout(100); check("Show them again brings them back", a.js("S.gcal.events.length") == 2 and a.js("gcalAsks()") == "", (a.js("S.gcal"), asked(a)))
    G.say = [Bad(403, "rateLimitExceeded")]; a.page.evaluate("async () => { await gcalFetch(true); }")
    check("'too fast' is not 'not allowed': nothing is taken away", a.js("gcalAsks()") == "" and a.js("S.gcal.events.length") == 2)
    a.close()


def t_renew(b, base):
    print("\n[8. Renewing: only what this phone has]")
    G = Google(); a = phone(b, base, G, "money"); settle(a)
    a.js("setOwnerSwitch('GMAIL', true); 0"); bad = []
    for cal, bak, sheet, mail in itertools.product((None, [OLD], [SEND], [SEND, LIST], [SEND, LIST, READ], [SEND, LIST, OLD], []), (0, 1), (0, 1), (0, 1)):
        got = a.js("""([cal, bak, sheet, mail]) => { GTOKEN = DTOKEN = MTOKEN = STOKEN = null; GCANS = null; S.gcal = { connected: !!cal, events: [], scopes: cal || [] }; S.sync.on = !!bak; S.mail.on = !!mail;
          if (sheet) localStorage.setItem(SHEET_KEY, JSON.stringify({ on: true, id: 'x' })); else localStorage.removeItem(SHEET_KEY); return [autoScopes(), needTap()]; }""", [cal, bak, sheet, mail])
        want = ([x for x in cal if x != OLD] if cal and SEND in cal else [OLD] if cal else []) + ([DRIVE] if bak else []) + ([MAIL] if mail else []) + ([FILE] if sheet else [])
        if got[0] != want or ("gcal" in got[1]) != (cal is not None): bad.append((cal, bak, sheet, mail, got))
    check("every mix of Calendar, Backup, Sheet and Mail: the quiet renewal names exactly what was given", not bad, bad[:3])
    bad = []
    for own, all_ in itertools.product(([OLD], [SEND, LIST], [SEND, LIST, READ], []), ([], [OLD], [SEND], [SEND, LIST], [SEND, LIST, OLD], [SEND, LIST, READ])):
        got = a.js("([own, all]) => { GTOKEN = null; GCANS = all; S.gcal = { connected: true, events: [], scopes: own }; S.sync.on = true; localStorage.removeItem(SHEET_KEY); S.mail.on = false; return autoScopes(); }", [own, all_])
        if got != ([x for x in all_ if x != OLD] if SEND in all_ else all_) + [DRIVE]: bad.append((own, all_, got))
    check("another Hub changed what Google allows since: the quiet renewal goes by what is allowed now", not bad, bad[:3])
    a.close()
    G = Google(); a = phone(b, base, G); connect(a)                             # the real trip to Google and back
    a.js("S.sync.on = true; saveLocal(); const k = JSON.parse(localStorage.getItem('dayhub.gtok')); k.g[1] = Date.now() - 1000; localStorage.setItem('dayhub.gtok', JSON.stringify(k)); localStorage.removeItem('dayhub.autoauth'); 0")
    try: a.page.goto(base + "/", wait_until="commit")
    except Exception: pass                                                     # it hops to Google while loading
    a.page.wait_for_timeout(900); u = a.hops[-1] if a.hops else ""
    q = {k: v[0] for k, v in urllib.parse.parse_qs(urllib.parse.urlparse(u).query).items()}
    check("sign-in ran out: off to Google with no screen, for exactly those", q.get("prompt") == "none" and q.get("scope") == f"{SEND} {LIST} {DRIVE}" and q.get("include_granted_scopes") == "true", u)
    got = f"{DRIVE} {SEND} {LIST} {OLD}"
    a.page.goto(base + "/#" + urllib.parse.urlencode({"access_token": "tok:" + got, "expires_in": "3599", "scope": got, "state": q.get("state", "")}))
    a.page.wait_for_function("typeof render === 'function' && document.querySelector('#hero .greet')"); a.page.wait_for_timeout(500)
    check("back with more than was asked for: each is noticed by itself", a.js("!!(gReady() && dReady())") and a.js("GCANS") == [SEND, LIST, OLD] and a.js("JSON.parse(localStorage.getItem('dayhub.gtok')).g[2]") == [SEND, LIST, OLD], a.js("GCANS"))
    a.close()
    G = Google(); a = phone(b, base, G); connect(a); a.js("GTOKEN = null; saveTokens(); S.sync.on = true; window.__gis.asked = []; 0")
    a.js("syncTap(); 0"); a.page.wait_for_timeout(80); settle(a); check("the one tap: the same", asked(a)[0]["scope"] == f"{SEND} {LIST} {DRIVE}", asked(a))
    a.js(f"GTOKEN = null; DTOKEN = null; window.__gis.granted = []; window.__gis.untick = '{SEND}'; window.__gis.asked = []; syncTap(); 0"); a.page.wait_for_timeout(80); settle(a); a.page.wait_for_timeout(200)
    check("the calendar box left unticked: says so, backup works, and the quiet renewal leaves Calendar out", "Google Calendar needs its box ticked" in toast(a) and a.js("!!dReady()") and not a.js("gReady()") and a.js("DTOKEN = null; autoScopes()") == [DRIVE] and "gcal" in a.js("needTap()"),
          (toast(a), a.js("autoScopes()"), a.js("needTap()")))
    a.js("window.__gis.untick = null; syncTap(); 0"); a.page.wait_for_timeout(80); settle(a); check("...ticked the next time: it picks up, on the same calendar", a.js("gReady()") and len(G.hubs()) == 1)
    a.close()
    G = Google(); a = phone(b, base, G); a.js(f"window.__gis.untick = '{SEND}'; 0"); said = connect(a)
    check("first Connect with the box unticked: names the box, stays off", "Make secondary Google calendars" in said and not a.js("S.gcal.connected") and not G.hubs(), said)
    a.js("window.__gis.untick = null; window.__gis.deny = true; 0"); connect(a); check("window closed: nothing changes", not a.js("S.gcal.connected"))
    a.close()
    G = Google(); main_like_v207(G); a = old_phone(b, base, G); a.js(f"window.__gis.untick = '{SEND}'; 0"); tap(a, "[data-gconnect]"); a.page.wait_for_timeout(100)
    check("an old phone that leaves the box unticked goes on as it was", not G.hubs() and a.js("gcalOld()") and "Nothing moved" in toast(a) and "sh:w1" in G.ours(G.main), toast(a))
    a.js("window.__gis.untick = null; GTOKEN = null; window.__gis.asked = []; syncTap(); 0"); a.page.wait_for_timeout(80); settle(a)
    check("...and the one tap moves it when they tick it", asked(a)[0]["scope"] == f"{SEND} {LIST}" and len(G.hubs()) == 1 and "ev:e1" not in G.ours(G.main), asked(a))
    a.close()


def t_rest(b, base):
    print("\n[9. Trouble, Pro, Disconnect, Erase, Restore, the Play app]")
    # v2.17 (Scott 12/13, one calendar for everything): a birthday rings ahead of time for the gift AND at 9 AM the day before
    G = Google(); a = phone(b, base, G); rings = "k => gcalWanted()[k].reminders.overrides.map(o => o.minutes)"
    a.js("S.people = [['p14', 14], ['p1', 1], ['p0', 0], ['p28', 60]].map(([id, lead]) => ({ id, name: id, kind: 'birthday', md: '11-20', lead, ideas: '', got: {} })); saveLocal(); 0"); connect(a); c = G.hubs()[0]
    check("a birthday rings two weeks ahead and the day before", a.js(rings, "pp:p14") == [14 * 1440 - 540, 900], a.js(rings, "pp:p14"))
    check("...a day ahead or no lead: one ring, not two", a.js(rings, "pp:p1") == [900] and a.js(rings, "pp:p0") == [900])
    check("...never more than 28 days ahead (Google's limit)", a.js(rings, "pp:p28") == [28 * 1440 - 540, 900])
    check("...and that is what Google was sent", [o["minutes"] for o in G.ours(c)["pp:p14"]["reminders"]["overrides"]] == [14 * 1440 - 540, 900], G.ours(c).get("pp:p14"))
    check("everything else keeps its one ring", all(a.js(f"({rings})('{k}').length") == 1 for k in WANT))
    n = len(G.log); push(a); check("nothing is sent again on the next sync", not [x for x in G.log[n:] if x.startswith(("POST", "PUT", "PATCH", "DELETE"))], G.log[n:]); a.close()
    G = Google(); a = phone(b, base, G); connect(a); c = G.hubs()[0]
    a.js("S.events.push({id:'r1',day:'2026-10-09',time:'',title:'Later',rep:'none'}); saveLocal(); 0"); G.say = [Bad(403, "rateLimitExceeded")]; push(a)
    check("'too fast' from Google: not taken for 'not allowed', and the sign-in stays", a.js("!S.gcal.needsWrite && gReady()") and "next sync" in toast(a), toast(a))
    push(a); check("...the next sync sends it", "ev:r1" in G.ours(c))
    G.say = [Bad(503, "backendError")]; push(a); check("Google down: the same", a.js("gReady() && gcalAsks() === ''") and len(G.hubs()) == 1)
    G.say = [Bad(401, "authError")]; push(a); check("signed out: the one-tap button, nothing lost", not a.js("gReady()") and "Tap to sync" in chips(a) and "gcal" in a.js("needTap()"))
    a.js("syncTap(); 0"); a.page.wait_for_timeout(80); settle(a)
    a.js(ENDED); n = len(G.log); a.js("S.events.push({id:'r2',day:'2026-10-09',time:'',title:'Paused one',rep:'none'}); save(); 0"); settle(a, 4000)
    check("Pro ended: paused, nothing sent, what's there stays", len(G.log) == n and "Paused" in box(a) and "stay there" in box(a) and len(G.ours(c)) == 5 and a.js("gcalAsks()") == "", box(a))
    a.js(PRO); push(a); check("Pro back: it picks up", "ev:r2" in G.ours(c))
    a.js("""restoreFrom({ savedAt: new Date().toISOString(), data: { ...JSON.parse(JSON.stringify(S)), gcal: undefined, events: [{id:'r9',day:'2026-10-09',time:'',title:'From backup',rep:'none'}] } }, false, true); 0"""); a.page.wait_for_timeout(300); settle(a); push(a)
    check("Restore keeps the link and the same calendar", a.js("S.gcal.connected && S.gcal.cal") == c["id"] and "ev:r9" in G.ours(c) and len(G.hubs()) == 1, a.js("S.gcal"))
    tap(a, "[data-gdisc]"); n = len(c["events"])
    check("Disconnect: says the calendar stays, and it does", "Your My Hubs calendar stays in Google Calendar" in toast(a) and len(G.hubs()) == 1 and n and not a.js("S.gcal.connected"), toast(a))
    connect(a); check("Connect again: the same calendar, no copies", len(G.hubs()) == 1 and len(c["events"]) == n, (len(G.hubs()), len(c["events"]), n))
    a.js("eraseAll(); eraseAll(); 0"); a.page.wait_for_timeout(500)
    check("Erase: this phone forgets it, the calendar stays", a.js("localStorage.getItem('dayhub.mycal')") is None and a.js("GTOKEN") is None and a.js("GCANS") is None and not a.js("S.gcal.connected") and len(G.hubs()) == 1 and len(c["events"]) == n)
    a.close()
    G = Google(); a = phone(b, base, G, query="?src=play"); seen = box(a)
    if a.js("STORE_MODE"):
        a.js("setOwnerSwitch('OWNER', true); 0"); connect(a); seen += box(a) + chips(a); a.js("S.gcal.gone = true; 0"); seen += box(a) + chips(a)
        a.js("S.gcal.gone = false; S.gcal.read = S.gcal.lost = true; S.gcal.left = true; 0"); seen += box(a) + chips(a)
        a.js(f"S.gcal.scopes = ['{OLD}']; S.gcal.cal = ''; S.gcal.read = S.gcal.lost = false; GCANS = null; 0"); seen += box(a) + chips(a); w = re.findall(r"\bPro\b|\$|price|trial|Whop", seen, re.I)
        check("the Play app: no Pro, price, trial or Whop word in any state of the box", not w and "Move them to My Hubs" in seen and "Make it again" in seen, w)
    else: check("the Play app could be tested", False, "STORE_MODE never came on")
    a.close()
    for w in (320, 390):
        G = Google(); a = phone(b, base, G); a.page.set_viewport_size({"width": w, "height": 800}); connect(a); wide = []
        for set_ in ("0", "S.gcal.gone = true", "S.gcal.gone = false; S.gcal.hid = true; S.gcal.left = true; S.gcal.read = S.gcal.lost = true; S.gcal.scopes = [GCAL_SEND]",
                     "S.gcal.hid = S.gcal.left = S.gcal.lost = false; S.gcal.scopes = [GCAL_OLD]; S.gcal.cal = ''; GCANS = null", "S.gcal.connected = false"):
            a.js(set_ + "; openSettings(); 0"); a.page.wait_for_timeout(40)
            if a.js("[...document.querySelectorAll('#gcalBox *')].some(e => e.getBoundingClientRect().right > innerWidth + 1)"): wide.append(set_)
        check(f"every state of the box fits {w} px", not wide, wide); a.close()


def expire(a): a.js("GTOKEN = null; GTOKEN_EXP = 0; saveTokens(); if (!document.getElementById('sheet').classList.contains('hidden')) closeSettings(); render(); 0")

def t_more(b, base):
    print("\n[10. What the review of 12/12 found]")
    # a new phone (or Connect after Erase) of somebody who used the Hubs before
    G = Google(); main_like_v207(G); a = phone(b, base, G, granted=[OLD]); a.js(PAST); connect(a)
    check("a new phone, the old permission still on the account: the old copies come off the main calendar there too", sorted(G.ours(G.hubs()[0])) == sorted(WANT + ["ev:past"]) and G.names(G.main) == ["Power", "Sam's own dinner"], G.names(G.main))
    G.log.clear(); push(a); check("...once", not G.hits("primary"), G.log); a.close()
    G = Google(); a = phone(b, base, G, granted=[OLD]); a.js(f"window.__gis.untick = '{SEND}'; 0"); said = connect(a)
    check("a first Connect with its box unticked: says which, and doesn't start on the main calendar", "Make secondary Google calendars" in said and not G.log and a.js("S.gcal.connected") is False, (said, G.log))
    a.js("window.__gis.untick = null; 0"); connect(a); check("...ticked: connected", len(G.hubs()) == 1 and not G.ours(G.main)); a.close()
    G = Google(); main_like_v207(G); a = phone(b, base, G); connect(a)
    check("disconnected in an older version: it can't see those old copies, so the checks say where doubles come from", "ev:e1" in G.ours(G.main) and not G.bad and "Something shows twice?" in html(a)); a.close()

    # what the person added in Google goes along
    G = Google(); a = old_phone(b, base, G); e = G.ours(G.main)["ev:e1"]
    e.update(description="Bring the shot record", colorId="11", attendees=[{"email": "sam@example.com", "self": True}, {"email": "pat@example.com", "responseStatus": "accepted"}]); G.ours(G.main)["bill:b1"]["description"] = "old note"
    a.js("S.bills[0].amount = 950; saveLocal(); 0"); tap(a, "[data-gconnect]"); H = G.ours(G.hubs()[0])
    check("a note, a color and a guest they added in Google come along", H["ev:e1"].get("description") == "Bring the shot record" and H["ev:e1"].get("colorId") == "11" and [x["email"] for x in H["ev:e1"].get("attendees", [])] == ["pat@example.com"], H["ev:e1"])
    check("an item changed in the app since goes as it is in the app", "950" in H["bill:b1"]["summary"] and not G.ours(G.main), H["bill:b1"])
    check("...and nothing is said about changed days when there were none", "Days you changed" not in toast(a), toast(a))
    push(a); check("...and the next sync leaves it all alone", G.ours(G.hubs()[0])["ev:e1"].get("description") == "Bring the shot record"); a.close()

    # "this and following events", changed in Google
    def split(c, key):
        e = G.ours(c)[key]; t = copy.deepcopy(e); t["id"] = f"{e['id']}_R20261020"; t["summary"] = "Trash day (Tuesdays now)"; c["events"][t["id"]] = t; e["recurrence"] = ["RRULE:FREQ=WEEKLY;UNTIL=20261019"]; return t["id"]
    G = Google(); a = phone(b, base, G); connect(a); c = G.hubs()[0]; part = split(c, "ev:e2"); push(a); push(a)
    check("the rest of a series, changed in Google, isn't taken for a copy", part in c["events"] and len(c["events"]) == 5, G.names(c))
    first = next(i for i, e in c["events"].items() if e["summary"] == "Trash day"); gone = c["events"].pop(first); push(a); check("...also when they deleted the first half: nothing is made again", part in c["events"] and len(c["events"]) == 4, G.names(c)); c["events"][first] = gone
    a.js("S.events[1].title = 'Recycling'; saveLocal(); 0"); push(a)
    check("...the item changed in the app: one whole series again", G.names(c).count("Recycling") == 1 and part not in c["events"], G.names(c))
    split(c, "ev:e2"); a.js("S.events.splice(1, 1); saveLocal(); 0"); push(a); check("...deleted in the app: both halves go", not [k for k in G.names(c) if "Trash" in k or "Recycling" in k], G.names(c)); a.close()
    G = Google(); a = old_phone(b, base, G); split(G.main, "ev:e2"); tap(a, "[data-gconnect]"); e = G.ours(G.hubs()[0])["ev:e2"]
    check("...and in the move: the whole series goes over, neither half stays behind", e["recurrence"] == ["RRULE:FREQ=WEEKLY"] and not G.ours(G.main), (e, G.names(G.main)))
    check("...and they're told to check it", "Days you changed in Google Calendar itself are back to what Day Hub has" in toast(a), toast(a)); a.close()
    G = Google(); a = old_phone(b, base, G); G.put(G.main, "Trash day, that week on Wednesday", key="ev:e2", owner="dayhub", recurringEventId="x"); bx = box(a); tap(a, "[data-gconnect]")
    check("one day they moved in Google: the box says so before, and the toast after", "Single days you changed in Google Calendar itself go back" in bx and "Days you changed in Google Calendar itself" in toast(a), (bx, toast(a))); a.close()

    # two Hubs, one sign-in
    G = Google(); main_like_v207(G); a = old_phone(b, base, G)
    phone(b, base, G, "money", keep=a, seed=False); a.js(MBILL + "0"); a.js(OLDPHONE, [OLD, []]); reopen(a, b, base, G, "money"); settle(a, 1500); a.js("S.sync.on = true; saveLocal(); 0")
    reopen(a, b, base, G, "day"); settle(a, 1500); a.page.evaluate("async () => { await loadGis(); }"); tap(a, "[data-gdisc]"); gone = a.js("window.__gis.granted.length")
    again = "const k = JSON.parse(localStorage.getItem('dayhub.gtok')); k.g[1] = Date.now() - 1000; localStorage.setItem('dayhub.gtok', JSON.stringify(k)); localStorage.setItem('dayhub.autoauth', JSON.stringify({ at: Date.now() })); 0"
    connect(a); a.js(again); phone(b, base, G, "money", keep=a, seed=False, pro=None); q = a.js("autoScopes()")
    check("one Hub signs out and in again: the other's quiet renewal asks for what Google allows now", gone == 0 and q == [SEND, LIST, DRIVE], (gone, q))
    a.close()

    # a Hub left open behind another one (its own window), an hour later
    G = Google(); main_like_v207(G); a = old_phone(b, base, G); a.js("window.__gis.granted = [GCAL_OLD, DRIVE_SCOPE]; 0")
    phone(b, base, G, "money", keep=a, seed=False); a.js(MBILL + "0"); a.js(OLDPHONE, [OLD, []]); reopen(a, b, base, G, "money"); settle(a, 1500); a.js("S.sync.on = true; saveLocal(); 0")
    behind = lambda g, tok=None, ago=-1000: a.js("([g, tok, ago]) => localStorage.setItem('dayhub.gtok', JSON.stringify({ g: [tok, Date.now() + ago, g], d: [null, 0], m: [null, 0], s: [null, 0] }))", [g, tok, ago])     # what the other Hub did meanwhile
    front = "(() => { localStorage.setItem('dayhub.autoauth', JSON.stringify({ at: Date.now() })); GTOKEN_EXP = DTOKEN_EXP = 0; document.dispatchEvent(new Event('visibilitychange')); return autoScopes(); })()"
    behind([SEND, LIST]); q = a.js(front)
    check("a Hub left open in the background: back in front it goes by what another Hub's sign-in allowed", q == [SEND, LIST, DRIVE], q)
    behind([]); q = a.js(front); check("...and asks for no calendar when that was taken away", q == [DRIVE], q)
    behind([SEND, LIST], f"tok:{SEND} {LIST}", 3000000); a.js("GTOKEN = 'tok:' + GCAL_OLD; GTOKEN_EXP = Date.now() + 3e6; GCANS = [GCAL_OLD]; 0")
    a.page.evaluate("async () => { await driveSignIn(''); }"); k = json.loads(a.js("localStorage.getItem('dayhub.gtok')"))
    check("...its own backup sign-in doesn't write an old calendar sign-in over the new one", k["g"][0] == f"tok:{SEND} {LIST}" and k["g"][2] == [SEND, LIST] and k["d"][0], k); a.close()
    G = Google(); a = phone(b, base, G); connect(a); a.js("S.sync.on = true; saveLocal(); 0"); G.say = [Bad(401, "authError")]; a.js("S.events.push({id:'e8',day:'2026-10-09',time:'',title:'Not yet',rep:'none'}); save(); 0"); settle(a, 3500)
    k = json.loads(a.js("localStorage.getItem('dayhub.gtok')")); a.js("loadTokens(); 0")
    check("Google refuses a sign-in: it isn't kept either, so it can't come back and the quiet renewal does its job", not k["g"][0] and k["g"][2] == [SEND, LIST] and not a.js("gReady()") and SEND in a.js("autoScopes()"), k)
    a.js("[DTOKEN, DTOKEN_EXP] = ['tok:old', Date.now() + 3e6]; localStorage.setItem('dayhub.gtok', JSON.stringify({ g: [null, 0, [GCAL_SEND]], d: ['tok:newer', Date.now() + 3e6], m: [null, 0], s: [null, 0] })); dropToken('d', 'tok:old'); 0")
    check("...and a newer one another Hub kept meanwhile stays", "tok:newer" in a.js("localStorage.getItem('dayhub.gtok')") and not a.js("DTOKEN")); a.close()
    G = Google(); main_like_v207(G); a = old_phone(b, base, G); tap(a, "[data-gconnect]"); n = G.names(G.main); hand(a, OLD); G.log.clear(); push(a); a.js("S.events.push({id:'e9',day:'2026-10-09',time:'',title:'Later',rep:'none'}); save(); 0"); settle(a, 3500)
    check("once on My Hubs, an old sign-in never brings it back to the main calendar", G.names(G.main) == n and not G.log and a.js("needTap()") == ["gcal"], (G.names(G.main), G.log)); a.close()

    G = Google(); a = phone(b, base, G); r = a.page.evaluate("""async () => { S.sync.on = true; DTOKEN = 'tok:old'; DTOKEN_EXP = Date.now() + 3e6; saveTokens(); const f = window.fetch; let go;
      window.fetch = () => new Promise(r => go = () => r(new Response('{}', { status: 401 }))); const p = dfetch('https://www.googleapis.com/drive/v3/files').catch(() => 0); window.fetch = f;
      await loadGis(); await driveSignIn(''); const mid = DTOKEN; go(); await p; return [mid, DTOKEN, JSON.parse(localStorage.getItem('dayhub.gtok')).d[0]]; }""")
    check("a slow no for an old sign-in doesn't take the new one away", r[0] != "tok:old" and r[0] == r[1] == r[2], r); a.close()

    # Google says this app may not (a school account, say): one tap's worth of asking, not a trip to Google at every open
    G = Google(); real = G.api
    def no(m, path, q, body, tok):
        if body and "Bad" in (body.get("summary") or ""): raise Bad(403, "forbidden")
        return real(m, path, q, body, tok)
    G.api = no; a = phone(b, base, G); connect(a); phone(b, base, G, "money", keep=a, seed=False); connect(a); a.js(MBILL.replace("Power", "Bad one") + "save(); 0"); settle(a, 3500)
    check("Google refuses one Hub (403): it says so and waits for a tap, with no quiet trips to Google", "One more tap" in toast(a) and a.js("needTap()") == ["gcal"] and a.js("autoScopes()") == [], (toast(a), a.js("autoScopes()")))
    reopen(a, b, base, G); settle(a, 1500); check("...and the other Hub on that phone stays signed in", a.js("gReady()") and a.js("needTap()") == [], a.js("needTap()"))
    reopen(a, b, base, G, "money"); settle(a, 1500); G.api = real; a.js("syncTap(); 0"); a.page.wait_for_timeout(120); settle(a)
    check("...the tap tries again, and it's all there", any("Bad one" in x for x in G.names(G.hubs()[0])) and a.js("gReady()"), G.names(G.hubs()[0])); a.close()
    G = Google(); main_like_v207(G); a = old_phone(b, base, G); tap(a, "[data-gconnect]"); settle(a); a.js("S.sync.on = true; GCANS = [GCAL_OLD]; GTOKEN_EXP = DTOKEN_EXP = 0; 0")
    check("on My Hubs with only the old permission left: the quiet sign-in is for the backup alone", a.js("autoScopes()") == [DRIVE] and "gcal" in a.js("needTap()"), a.js("autoScopes()")); a.close()

    # another Google account at the tap: what's on its main calendar may be another phone's
    def other_account(a):
        G.me = "right@example.com"; G.cals[G.me] = G.cal(G.me, "right", "", made=False); G.put(G.main, "Own dinner"); G.put(G.main, "Dentist (other phone)", key="ev:zz1", owner="dayhub", time="09:00")
        a.js("g => { localStorage.setItem('test.granted', JSON.stringify(g)); window.__gis.granted = g; }", [OLD])
    G = Google(); main_like_v207(G); a = old_phone(b, base, G); tap(a, "[data-gdisc]"); other_account(a); connect(a); settle(a)
    check("disconnected, then another Google account: its main calendar keeps what this phone doesn't know", G.names(G.main) == ["Dentist (other phone)", "Own dinner"] and len(G.ours(G.hubs()[0])) >= 4, G.names(G.main)); a.close()
    G = Google(); main_like_v207(G); a = old_phone(b, base, G); other_account(a); expire(a); a.js("syncTap(); 0"); a.page.wait_for_timeout(120); settle(a, 500)
    check("...the same when it's picked at the one tap", G.names(G.main) == ["Dentist (other phone)", "Own dinner"], G.names(G.main)); a.close()

    # a new phone connects before its backup is in
    G = Google(); main_like_v207(G); n = G.names(G.main); a = phone(b, base, G, granted=[OLD], seed=False); a.js("S.name = 'Sam'; S.seenVersion = VERSION; S.events = [{id:'n1',day:'2026-10-05',time:'',title:'New here',rep:'none'}]; save(); 0"); connect(a)
    check("a new phone connects before its backup is in: the old copies it doesn't know stay", G.names(G.main) == n and G.names(G.hubs()[0]) == ["New here"], G.names(G.main))
    a.js(SEED); a.js(PAST); a.js("saveLocal(); 0"); push(a)
    check("...and come over once it is", sorted(G.ours(G.hubs()[0])) == sorted(WANT + ["ev:past"]) and G.names(G.main) == ["Power", "Sam's own dinner"], (G.names(G.main), G.ours(G.hubs()[0]).keys())); a.close()

    # Google names another of their addresses as the owner
    G = Google(); G.alias = "sam.old@example.com"; a = phone(b, base, G); connect(a); push(a); reopen(a, b, base, G); settle(a, 1500); a2 = phone(b, base, G, "home"); connect(a2)
    check("an account with two addresses: its own My Hubs is still its own, also on another phone", len(G.hubs()) == 1 and a.js("gcalAsks()") == "" and a2.js("gcalAsks()") == "", (len(G.hubs()), a.js("gcalAsks()"))); a.close(); a2.close()

    # deleted, and not made again by anything but the two taps that say so
    for how, do in (("Tap to sync, the hour being up", lambda a: (expire(a), a.js("document.querySelector('button.sync[data-gsync]').click(); 0"))), ("the 🔄 note", lambda a: (expire(a), a.js("syncTap(); 0"))), ("Also show my Google events here", lambda a: tap(a, "[data-gread]"))):
        for known in (True, False):
            G = Google(); a = phone(b, base, G); connect(a); G.cals.pop(G.hubs()[0]["id"])
            if known: push(a)
            n = len(asked(a)); do(a); a.page.wait_for_timeout(120); settle(a)
            check(f"deleted{' (noticed)' if known else ''}, then {how}: not made again, it still asks", not G.hubs() and len(asked(a)) == n + 1 and a.js("gcalAsks()") == "gone", (len(G.hubs()), len(asked(a)) - n, a.js("gcalAsks()")))
            if known and how.startswith("Tap"): expire(a); tap(a, "[data-gmake]"); a.page.wait_for_timeout(80); check("...Make it again does, also after the hour", len(G.hubs()) == 1 and sorted(G.ours(G.hubs()[0])) == WANT)
            elif known: tap(a, "[data-gdisc]"); check("...and Disconnect doesn't say it stays", "disconnected" in toast(a) and "stays" not in toast(a), toast(a))
            a.close()
    G = Google(); a = phone(b, base, G); a.js(f"window.__gis.untick = '{LIST}'; 0"); connect(a)
    phone(b, base, G, "money", keep=a, seed=False); a.js(f"window.__gis.untick = '{LIST}'; 0"); a.js(MBILL + "save(); 0"); connect(a); G.cals.pop(G.hubs()[0]["id"]); push(a)
    reopen(a, b, base, G, "day"); settle(a, 1500); tap(a, "[data-gmake]"); reopen(a, b, base, G, "money"); settle(a, 1500)
    check("no list permission: the second Hub finds the new one by itself", len(G.hubs()) == 1 and a.js("gcalAsks()") == "" and {"bill:m1", "ev:e1"} <= set(G.ours(G.hubs()[0])), (a.js("gcalAsks()"), [G.names(c) for c in G.hubs()])); a.close()

    # a tablet two people use
    for has in (False, True):
        G = Google(); G.cals.clear(); G.me = "pat@example.com"; G.cals[G.me] = G.cal(G.me, "pat", "", made=False); a = phone(b, base, G); connect(a); pat = G.hubs()[0]; n = G.names(pat); tap(a, "[data-gdisc]")
        G.me = "sam@example.com"; G.cals[G.me] = G.cal(G.me, "sam", "", made=False); pat["shared"][G.me] = "writer"
        if has: G.make()
        a.js("S.events = [{id:'s1',day:'2026-10-05',time:'10:00',title:'Sam only',rep:'none'}]; S.bills = []; S.work.shifts = []; save(); 0"); connect(a)
        check(f"somebody else connects on the same tablet{', who has My Hubs already' if has else ''}: the first one's calendar isn't touched", G.names(pat) == n and [G.names(c) for c in G.hubs()] == [["Sam only"]], (G.names(pat), [G.names(c) for c in G.hubs()])); a.close()

    # a slow Google, a busy phone, an unticked box
    G = Google(); G.late = 1; a = phone(b, base, G); a.js(f"window.__gis.untick = '{LIST}'; 0"); said = connect(a); push(a); reopen(a, b, base, G); settle(a, 1500)
    check("the new calendar can't be read the first second: it isn't forgotten, no second one", len(G.hubs()) == 1 and sorted(G.ours(G.hubs()[0])) == WANT and "Couldn't" not in said, (len(G.hubs()), said)); a.close()
    G = Google(); main_like_v207(G); a = old_phone(b, base, G); a.js("S.events[0].title = 'Vet 2'; saveLocal(); 0")
    a.page.evaluate("async ([s, l]) => { const p = gcalPush(); GTOKEN = 'tok:' + s + ' ' + l; GCANS = [s, l]; S.gcal.scopes = [s, l]; await p; }", [SEND, LIST])
    check("they tap Move while it's still sending: the new sign-in is kept", a.js("!!GTOKEN && !S.gcal.needsWrite") and "One more tap" not in toast(a), toast(a))
    settle(a, 5000); check("...and it goes on with that one by itself", len(G.hubs()) == 1 and sorted(G.ours(G.hubs()[0])) == WANT, [G.names(c) for c in G.hubs()]); a.close()
    G = Google(); a = phone(b, base, G); connect(a); expire(a); a.js(f"S.sync.on = true; window.__gis.granted = []; window.__gis.untick = '{SEND}'; syncTap(); 0"); a.page.wait_for_timeout(120); settle(a)
    check("its box left unticked in the one tap: Reconnect, and still a way to turn it off", "Reconnect" in box(a) and "Disconnect" in box(a), box(a))
    tap(a, "[data-gdisc]"); check("...which works", a.js("!S.gcal.connected && !needTap().includes('gcal')")); a.close()


GROUPS = {"new": t_new, "hubs": t_hubs, "gone": t_gone, "two": t_two, "old": t_old, "stop": t_stop, "read": t_read, "renew": t_renew, "rest": t_rest, "more": t_more}
def main():
    srv, base = T.serve(); pick = [x for x in sys.argv[1:] if x in GROUPS] or list(GROUPS)
    with sync_playwright() as p:
        b = p.chromium.launch()
        for g in pick:
            try: GROUPS[g](b, base)
            except Exception as e: check(f"{g} ran to the end", False, repr(e))
        b.close()
    srv.shutdown()
    real = [e for e in T.ERRORS if not re.search(r"favicon|Failed to load resource|ERR_FAILED|ERR_INTERNET|blocked by CORS", e)]
    check("no page / console errors", not real, real[:5])
    print(f"\n{OK} passed, {FAIL} failed"); return 1 if FAIL else 0


if __name__ == "__main__":
    sys.exit(main())
