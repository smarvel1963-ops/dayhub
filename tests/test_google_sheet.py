"""
SAVE AS: test_google_sheet.py   LOCATION: C:/MarvelApps/dayhub/tests/test_google_sheet.py

v2.07 THE GOOGLE SHEET (sheets.js; Scott 11/25 "Link the apps to Google Sheets", 12/12 "Yes, start it"). Drives the real Day, Money and Home
Hub against a STAND-IN for Google (class Google below): one pretend Drive that several test phones share, strict the way the real one is -
a call without the drive.file permission is refused, a batch lands whole or not at all, a cell outside the grid, a second tab with the same
name or id, or a formula is an error. NOTHING here talks to the real Google: the live check is in docs (GOOGLE_SHEETS_STEP2 notes).

Covers: nothing happens before Connect; drive.file is the only scope; what lands in every tab (real dates and numbers, typed "=1+1" stays words);
one tab = one Hub, and the person's own tabs, notes and renames survive; a shorter list leaves no rows behind; one update per burst; the trash,
a deleted sheet, a deleted tab, two sheets; two phones; offline, 429, signed out, a dead connection; Pro ended; the Play wording; Turn off, Erase
and the permission; the one tap and the silent renewal; an empty phone never blanks a sheet; what is never sent.

RUN:   python tests/test_google_sheet.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import copy, datetime, json, os, re, sys, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}")
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}")

FILE, CAL, DRIVE = "https://www.googleapis.com/auth/drive.file", "https://www.googleapis.com/auth/calendar.events", "https://www.googleapis.com/auth/drive.appdata"
DAY, MONEY, HOME = {"summary": 4101, "bills": 4102, "spending": 4104, "projects": 4105}, {"summary": 4201, "bills": 4202, "budget": 4203, "spending": 4204}, {"summary": 4301, "bills": 4302, "projects": 4305}
AT = "2026-11-12T14:00:00"


class Bad(Exception):
    def __init__(self, code, reason="badRequest", msg="bad"): self.code, self.reason, self.msg = code, reason, msg


class Google:
    """The pretend Google. files: id -> {name, trashed, createdTime, appProperties, sheets: [{id, title, rows, cols, cells, fmt, frozen}]}."""
    def __init__(self): self.files, self.n, self.log, self.fail, self.backups, self.tz = {}, 0, [], [], {}, None

    # ---- what a test reads
    def book(self): return next(iter(self.files.values()))
    def tab(self, sid, f=None): return next((s for s in (f or self.book())["sheets"] if s["id"] == sid), None)
    def grid(self, sid, f=None):
        t = self.tab(sid, f)
        if not t or not t["cells"]: return []
        rows = max(r for r, _ in t["cells"]) + 1; cols = max(c for _, c in t["cells"]) + 1
        return [[t["cells"].get((r, c), "") for c in range(cols)] for r in range(rows)]
    def rows(self, sid, f=None): return self.grid(sid, f)[2:]
    def calls(self, kind): return [x for x in self.log if x[0] == kind]
    def writes(self): return len(self.calls("batch"))

    # ---- the API
    def handle(self, r):
        req = r.request; u = urllib.parse.urlparse(req.url); q = {k: v[0] for k, v in urllib.parse.parse_qs(u.query).items()}
        path, m = urllib.parse.unquote(u.path), req.method
        body = json.loads(req.post_data) if req.post_data and "upload" not in path else {}
        if "/calendar/" in path: return r.fulfill(json={"items": []} if m == "GET" else {"id": "e1"}, headers={"Access-Control-Allow-Origin": "*"})
        try: out = self.api(u.netloc, path, m, q, body, req)
        except Bad as e:
            return r.fulfill(status=e.code, json={"error": {"code": e.code, "message": e.msg, "errors": [{"reason": e.reason}]}}, headers={"Access-Control-Allow-Origin": "*"})
        return r.fulfill(json=out, headers={"Access-Control-Allow-Origin": "*"})

    def api(self, host, path, m, q, body, req):
        tok = (req.headers.get("authorization") or "").replace("Bearer ", "")
        if q.get("spaces") == "appDataFolder" or path.startswith("/upload/") or path.endswith("/BK"):       # backup's hidden folder
            self.log.append(("backup", m)); return self.backup(path, m, q, req)
        kind = ("zone" if "updateSpreadsheetProperties" in json.dumps(body) else "batch" if path.endswith(":batchUpdate") else "book" if host.startswith("sheets") else "find" if path.endswith("/files") and m == "GET" else {"POST": "create", "PATCH": "patch"}.get(m, "meta"))
        self.log.append((kind, body if m != "GET" else q))
        if self.fail:
            f = self.fail.pop(0)
            if f: raise f
        if not tok.startswith("tok:"): raise Bad(401, "authError")
        if FILE not in tok.split(":", 1)[1].split(" "): raise Bad(403, "insufficientPermissions", "Request had insufficient authentication scopes.")
        if host == "sheets.googleapis.com":
            fid = re.match(r"/v4/spreadsheets/([^/:]+)", path).group(1); f = self.files.get(fid)
            if not f: raise Bad(404, "notFound")
            if "/values/" in path:
                assert m == "GET", path; rg = path.split("/values/")[1]
                if rg == "A1:Z500": c = f["sheets"][0]["cells"]; return {"values": [["x"]]} if c else {}      # Google leaves "values" out when the range is empty
                title, col, end = re.fullmatch(r"'(.*)'!A3:([A-Z])(\d+)", rg).groups(); end = int(end); s = next(x for x in f["sheets"] if x["title"] == title.replace("''", "'")); n = ord(col) - 64
                if n > s["cols"] or s["rows"] < end: raise Bad(400, msg="exceeds grid limits")
                v = [x for (row, k), x in s["cells"].items() if 2 <= row < end and k < n and x != ""]; return {"values": [v]} if v else {}
            if kind == "zone":
                (v,), = [list(x.values()) for x in body["requests"]]; assert v["fields"] == "timeZone", v
                if "/" not in v["properties"]["timeZone"]: raise Bad(400, msg="not a time zone")
                f["tz"] = v["properties"]["timeZone"]; return {"spreadsheetId": f["id"]}
            if kind == "batch": return self.batch(f, body["requests"])
            return {"properties": {"timeZone": f.get("tz", "Etc/GMT")}, "sheets": [{"properties": {"sheetId": s["id"], "title": s["title"], "gridProperties": {"rowCount": s["rows"], "columnCount": s["cols"]}}} for s in f["sheets"]]}
        if path == "/drive/v3/files" and m == "GET":
            mark = re.search(r"appProperties has \{ key='(\w+)' and value='(\w+)' \}", q["q"]); trash = "trashed = true" in q["q"]
            assert mark and "'me' in owners" in q["q"] and "mimeType = 'application/vnd.google-apps.spreadsheet'" in q["q"], q["q"]
            hits = [f for f in self.files.values() if f["appProperties"].get(mark.group(1)) == mark.group(2) and f["trashed"] == trash and not f.get("lag")]
            return {"files": [self.public(f) for f in reversed(hits)]}                                       # newest first on purpose
        if path == "/drive/v3/files" and m == "POST":
            assert body["mimeType"] == "application/vnd.google-apps.spreadsheet", body
            return self.public(self.make(body["name"], body.get("appProperties") or {}))
        f = self.files.get(path.split("/")[-1])
        if not f: raise Bad(404, "notFound")
        if m == "PATCH":
            for k, v in (body.get("appProperties") or {}).items():
                if v is None: f["appProperties"].pop(k, None)
                else:
                    assert len((k + v).encode()) <= 124, "a private mark holds 124 bytes"
                    f["appProperties"][k] = v
        return self.public(f)

    def make(self, name, props, when=None):
        self.n += 1; fid = f"sheetfile{self.n:04d}abcdef"
        self.files[fid] = {"id": fid, "name": name, "trashed": False, "createdTime": when or f"2026-11-12T20:{self.n:02d}:00.000Z", "appProperties": dict(props),
                           "sheets": [{"id": 0, "title": "Sheet1", "rows": 1000, "cols": 26, "cells": {}, "fmt": {}, "frozen": 0}]}
        return self.files[fid]
    def public(self, f): return {k: copy.deepcopy(f[k]) for k in ("id", "name", "trashed", "createdTime", "appProperties")}

    def backup(self, path, m, q, req):
        if m == "GET" and "alt" in q: return self.backups["copy"]
        if m == "GET": return {"files": [{"id": "BK", "modifiedTime": "x"}] if "copy" in self.backups else []}
        raw = req.post_data or ""; i = raw.index('{"app"'); self.backups["copy"] = json.loads(raw[i:raw.index("\r\n--", i)] if "\r\n--" in raw[i:] else raw[i:])
        return {"id": "BK"}

    def batch(self, f, reqs):
        sheets = copy.deepcopy(f["sheets"])                                                                   # all of it, or none of it
        by = lambda sid: next((s for s in sheets if s["id"] == sid), None)
        def need(sid):
            s = by(sid)
            if not s: raise Bad(400, msg=f"No grid with id: {sid}")
            return s
        for one in reqs:
            (kind, v), = one.items()
            if kind == "addSheet":
                p = v["properties"]; g = p["gridProperties"]
                if by(p["sheetId"]): raise Bad(400, msg="sheetId exists")
                if any(s["title"].lower() == p["title"].lower() for s in sheets): raise Bad(400, msg="title exists")
                sheets.append({"id": p["sheetId"], "title": p["title"], "rows": g["rowCount"], "cols": g["columnCount"], "cells": {}, "fmt": {}, "frozen": g.get("frozenRowCount", 0)})
            elif kind == "deleteSheet":
                s = need(v["sheetId"])
                if len(sheets) == 1: raise Bad(400, msg="can't delete the last sheet")
                sheets.remove(s)
            elif kind == "updateSheetProperties":
                s = need(v["properties"]["sheetId"]); assert v["fields"] == "gridProperties.rowCount,gridProperties.columnCount", v["fields"]
                s["rows"], s["cols"] = v["properties"]["gridProperties"]["rowCount"], v["properties"]["gridProperties"]["columnCount"]
            elif kind == "updateDimensionProperties":
                s = need(v["range"]["sheetId"])
                if v["range"]["endIndex"] > s["cols"]: raise Bad(400, msg="past the grid")
            elif kind == "repeatCell":
                s = need(v["range"]["sheetId"]); g = v["range"]
                if g["endColumnIndex"] > s["cols"]: raise Bad(400, msg="past the grid")
                assert v["fields"] in ("userEnteredFormat.textFormat.bold", "userEnteredFormat.numberFormat", "userEnteredFormat.wrapStrategy"), v["fields"]
                assert [*v["cell"]["userEnteredFormat"]] == [v["fields"].split(".")[1]], v                       # what it names is what it sets
                for c in range(g["startColumnIndex"], g["endColumnIndex"]):
                    if "endRowIndex" not in g: s["fmt"] = {k: ({a: b for a, b in x.items() if a not in v["cell"]["userEnteredFormat"]} if k[0] == "cell" and k[2] == c and k[1] >= g["startRowIndex"] else x) for k, x in s["fmt"].items()}   # a whole column goes over its cells
                    for k in ([("col", c)] if "endRowIndex" not in g else [("head", c)] if g["startRowIndex"] == 1 else [("cell", r, c) for r in range(g["startRowIndex"], g["endRowIndex"])]): s["fmt"][k] = {**s["fmt"].get(k, {}), **v["cell"]["userEnteredFormat"]}
            elif kind == "updateCells":
                s = need(v["range"]["sheetId"]); g = v["range"]; assert v["fields"] == "userEnteredValue" and "endRowIndex" not in g, v["fields"]
                if len(v["rows"]) > s["rows"] or g["endColumnIndex"] > s["cols"]: raise Bad(400, msg="past the grid")
                for k in [k for k in s["cells"] if k[1] < g["endColumnIndex"]]: del s["cells"][k]               # everything in the range it doesn't fill is cleared
                for r, row in enumerate(v["rows"]):
                    assert len(row["values"]) == g["endColumnIndex"], "every row fills the range"
                    for c, cell in enumerate(row["values"]):
                        uv = cell.get("userEnteredValue")
                        if not uv: continue
                        (t, x), = uv.items()
                        if t == "stringValue": assert isinstance(x, str) and len(x) <= 50000
                        elif t == "numberValue": assert isinstance(x, (int, float)) and not isinstance(x, bool)
                        else: raise Bad(400, msg=f"{t} is never sent")                                         # formulaValue would turn typed "=..." into a formula
                        s["cells"][(r, c)] = x
            else: raise Bad(400, msg=kind)
        f["sheets"] = sheets
        return {"spreadsheetId": f["id"]}


# Google's sign-in window, pretended. window.__gis says what it does: deny (closed), untick (a scope left unticked); everything is logged.
GIS = """window.__gis = { asked: [], revoked: [], granted: JSON.parse(localStorage.getItem('test.granted') || '[]') };
window.google = { accounts: { oauth2: {
  initTokenClient: o => ({ requestAccessToken: () => { const g = window.__gis; g.asked.push({ scope: o.scope, prompt: o.prompt, inc: o.include_granted_scopes });
    if (g.deny) { setTimeout(() => o.error_callback && o.error_callback({ type: 'popup_closed' }), 0); return; }
    const got = o.scope.split(' ').filter(s => s !== g.untick); g.granted = [...new Set([...g.granted, ...got])]; localStorage.setItem('test.granted', JSON.stringify(g.granted));
    const all = o.include_granted_scopes === false ? got : g.granted;
    setTimeout(() => o.callback({ access_token: 'tok:' + all.join(' '), expires_in: 3600, scope: all.join(' ') }), 0); } }),
  hasGrantedAllScopes: (r, ...s) => s.every(x => r.scope.split(' ').includes(x)),
  revoke: (t, cb) => { window.__gis.revoked.push(t); window.__gis.granted = []; localStorage.setItem('test.granted', '[]'); if (cb) cb(); } } } };"""
PRO = "localStorage.setItem('dayhub.pro', JSON.stringify({ buyer: 'buyer@example.com', ok: true, checked: Date.now(), status: 'active', until: null, product: 'dayhub' }))"
ENDED = "localStorage.setItem('dayhub.pro', JSON.stringify({ buyer: 'buyer@example.com', ok: false, checked: Date.now(), status: 'not found', until: null, product: 'dayhub' }))"

# Made-up people, banks and stores. Words that must never reach a sheet start with ZZ.
SEED = {
 "money": r"""(() => { S.name = 'Sam'; const M = mh(); M.setup = '2026-10-01'; S.seenVersion = VERSION;
  M.accounts = [{id:'a1',kind:'checking',name:'Everyday Checking',bal:98765.43,at:'2026-11-10'}, {id:'a2',kind:'credit',name:'Blue Card',bal:860,apr:22.9,min:35,at:'2026-10-20'}];
  S.bills = [{id:'b1',name:'Rent',amount:1150,day:1,paid:'2026-11',auto:false,cat:'housing',url:''}, {id:'b3',name:'=1+1',amount:65.5,day:15,paid:'2026-10',auto:true,cat:'utilities',url:'https://zzbank.example'}];
  M.tx = [['2026-11-12',-24.80,'+Corner Market','groceries','a2'],['2026-11-11',-32,'Pizza Night','dining','a1'],['2026-11-06',1450,'Paycheck','pay','a1'],['2026-11-05',-200,'To savings','transfer','a1'],['2026-10-20',-80.1,'Corner Market','groceries','a2'],['2026-10-02',-1150,'Rent','housing','a1']]
    .map(([date,amt,what,cat,acct],i) => ({id:'t'+i,date,amt,what,cat,acct}));
  M.subs = [{id:'s1',name:'Music App',amt:11,every:'month',next:'2026-11-14'}, {id:'s2',name:'Cloud Box',amt:120,every:'year',next:'2027-03-02'}, {id:'s3',name:'Old Gym',amt:30,every:'month',next:'2026-11-20',off:'2026-10-01'}];
  M.budgets = {groceries: 300, dining: 25}; S.notes = [{id:'n1',text:'ZZNOTE',updated:'2026-11-01T00:00:00Z'}]; S.events = [{id:'e1',day:'2026-11-13',title:'ZZDOCTOR',time:'09:00',rep:'none'}]; save(); render(); })()""",
 "day": r"""(() => { S.name = 'Sam'; S.seenVersion = VERSION; S.bills = [{id:'d1',name:'Car insurance',amount:142,day:20,paid:'2026-10'}, {id:'d2',name:'Water',amount:40,day:5,paid:'2026-10'}];
  S.money.spends = [{id:'x1',day:'2026-11-12',amt:12.5,what:'Lunch'}, {id:'x2',day:'2026-10-30',amt:60,what:''}]; S.money.salary = 77777; S.work.rate = 31.25; S.work.shifts = [{id:'w1',day:'2026-11-12',start:'09:00',end:'17:00',brk:0}];
  S.lists = [{id:'l1',name:'Garage clean-out',items:[{id:'i1',text:'Sort tools',done:true},{id:'i2',text:'Donate bikes',done:false},{id:'i3',text:'Sweep',done:false}]}, {id:'l2',name:'Empty list',items:[]}];
  S.todos = [{id:'t1',title:'Renew tags',done:false,rep:'none',day:'2026-11-01',due:'2026-11-16'}, {id:'t2',title:'Call plumber',done:true,doneDay:'2026-11-10',rep:'none',day:'2026-11-01'}, {id:'t3',title:'Water plants',done:false,rep:'daily',day:'2026-11-01'}];
  S.notes = [{id:'n1',text:'ZZNOTE',updated:'2026-11-01T00:00:00Z'}]; S.events = [{id:'e1',day:'2026-11-13',title:'ZZDOCTOR',time:'09:00',rep:'none'}]; save(); render(); })()""",
 "home": r"""(() => { S.name = 'Sam'; S.seenVersion = VERSION; S.bills = [{id:'h1',name:'Mortgage',amount:900,day:15,paid:'2026-10'}];
  const H = house(); H.type = 'house'; H.spaces = [{id:'r1',key:'kitchen',icon:'🍳',name:'Kitchen',area:'indoor',floor:'',items:[],tasks:[{id:'k1',title:'Change water filter',due:'2026-11-15',every:'',done:false},{id:'k2',title:'Paint trim',due:'2027-01-05',every:'',done:false}],notes:'ZZNOTE'}];
  H.projects = [{id:'p1',name:'New backsplash',status:'doing',room:'r1',budget:600,spent:150.25,note:'ZZPROJ',added:'2026-11-01'}, {id:'p2',name:'Deck stain',status:'done',budget:200,spent:180,added:'2026-09-01',doneOn:'2026-10-10'}]; save(); render(); })()""",
}
PATH = {"day": "/", "money": T.MONEYP, "home": T.HOMEP}


def phone(b, base, G, hub, pro=PRO, seed=True, query="", keep=None, look="classic"):
    """One test phone. keep = another App: open this Hub on the SAME phone (same storage)."""
    if keep:
        a = keep; a.page.goto(base + PATH[hub]); a.page.wait_for_function("typeof render === 'function' && document.querySelector('#hero .greet')")
    else:
        a = open_app(b, base, G, hub, query, look)
    a.page.wait_for_function("typeof sheetPush === 'function'")             # ui.js fetches sheets.js after the page is up
    if pro: a.js(pro)
    if seed: a.js(SEED[hub])
    a.page.wait_for_timeout(150)
    return a


def open_app(b, base, G, hub, query, look):
    real = T.route
    def both(ctx):
        real(ctx); ctx.add_init_script(GIS)
        ctx.route(re.compile(r"^https://(www|sheets)\.googleapis\.com/"), G.handle)
        ctx.route("https://accounts.google.com/**", lambda r: r.fulfill(body=""))
    T.route = both
    try: return T.App(b, base, path=PATH[hub] + query, at=AT, look=look)
    finally: T.route = real


def settle(a, ms=0):
    """Let `ms` of the page's clock pass, then let its Google calls finish."""
    busy = "typeof SH_BUSY !== 'undefined' && SH_BUSY"
    def done():
        for _ in range(100):
            if not a.js(busy): return
            a.page.wait_for_timeout(30)
    done()
    while ms > 0: a.page.clock.run_for(min(ms, 2500)); ms -= 2500; a.page.wait_for_timeout(15); done()
    a.page.wait_for_timeout(60); done()

def box(a): a.js("openSettings(); 0"); a.page.wait_for_timeout(60); return (a.page.inner_text("#sheetBox") if a.js("!!document.getElementById('sheetBox')") else "")
def toast(a): return a.js("(document.getElementById('toast') || {}).innerText || ''")
def tap(a, what): a.js("openSettings(); 0"); a.page.click(f'#sheetBox [data-gsheet="{what}"]'); a.page.wait_for_timeout(120); settle(a); a.page.wait_for_timeout(120)
def connect(a): tap(a, "on"); return toast(a)
def st(a): return a.js("sheetRead()")
def serial(day): return (datetime.date.fromisoformat(day) - datetime.date(1899, 12, 30)).days
def text_of(G): return json.dumps([[s["title"], sorted(map(str, s["cells"].values()))] for f in G.files.values() for s in f["sheets"]])


# ------------------------------------------------------------------ tests
def t_before(b, base):
    print("\n[1. Where it shows, and nothing before Connect]")
    for hub in PATH:
        G = Google(); a = phone(b, base, G, hub); bx = box(a)
        order = a.js("[...document.querySelectorAll('#sheet .sheet-body > div')].map(d => d.id).filter(x => ['syncBox','sheetBox','alarmBox'].includes(x))")
        check(f"{hub}: the box is in Settings, right after Backup", order == ["syncBox", "sheetBox", "alarmBox"] and "Connect Google Sheet" in bx, (order, bx[:80]))
        check(f"{hub}: a Settings tile jumps to it", a.js("!!document.querySelector('[data-setjump=sheetBox]')"))
        a.js("save()"); settle(a, 60000)
        check(f"{hub}: nothing is asked or sent before Connect", not G.log and not a.js("window.__gis.asked.length") and a.js("localStorage.getItem(SHEET_KEY)") is None, G.log)
        check(f"{hub}: Settings' fine print doesn't talk about a sheet that isn't there", "Google Sheet" not in a.page.inner_text("#dataBox"))
        a.close()
    a = T.App(b, base, path=T.HEALTHP, at=AT); a.page.wait_for_timeout(300); a.js("openSettings(); 0")       # Auto, Trip, Collection and Job Hub: test_sheet_hubs.py
    check("Health Hub (and the rest): no box, no file fetched", not a.js("!!document.getElementById('sheetBox')") and a.js("typeof sheetPush") == "undefined")
    a.close()
    G = Google(); a = phone(b, base, G, "money", seed=False)
    a.ctx.route("**/features.js*", lambda r: r.fulfill(body=open(os.path.join(T.ROOT, "features.js"), encoding="utf-8").read().replace("GOOGLE_SHEET: true", "GOOGLE_SHEET: false"), content_type="application/javascript"))
    a.js("localStorage.setItem('moneyhub.sheet', JSON.stringify({ on: true, id: 'sheetfile0001abcdef' })); navigator.serviceWorker.getRegistrations().then(l => l.forEach(r => r.unregister()))")
    a.page.goto(base + T.MONEYP + "?v=2"); a.page.wait_for_function("typeof render === 'function'"); a.js(SEED["money"]); settle(a, 60000); a.js("openSettings(); 0")
    check("the kill switch: no box, no file, nothing sent, even on a phone that had it on", a.js("switchOn('GOOGLE_SHEET')") is False and not a.js("(document.getElementById('sheetBox') || {}).innerHTML || ''")
          and a.js("typeof sheetPush") == "undefined" and not G.log and not a.js("needTap().includes('sheet')"), G.log)
    a.close()


def t_money(b, base):
    print("\n[2. Money Hub: what lands in the sheet]")
    G = Google(); a = phone(b, base, G, "money"); said = connect(a)
    asked = a.js("window.__gis.asked")
    check("Connect asks Google for drive.file and nothing else", len(asked) == 1 and asked[0]["scope"] == FILE and asked[0]["inc"] is True, asked)
    check("one spreadsheet called My Hubs, marked as ours", len(G.files) == 1 and G.book()["name"] == "My Hubs" and G.book()["appProperties"].get("hubsSheet") == "1", G.files.keys())
    check("the toast says where it is", "My Hubs" in said and "Google Drive" in said, said)
    check("Money Hub's four tabs, its own names, the blank starter tab gone", [(s["id"], s["title"]) for s in G.book()["sheets"]] == [(4201, "Money Summary"), (4202, "Money Bills"), (4203, "Money Budget"), (4204, "Money Spending")],
          [(s["id"], s["title"]) for s in G.book()["sheets"]])
    top = G.grid(4202)[0][0]
    check("the first line: which Hub, when, and where to change it", "Updated by Money Hub on Nov 12, 2026" in top and "Change it in the app, not here" in top, top)
    check("bills: headings", G.grid(4202)[1] == ["Bill", "Amount", "Day due", "Next due", "Paid this month", "Autopay", "Category", "Kind", "Repeats", "A month"], G.grid(4202)[1])
    R = G.rows(4202)
    check("a paid bill, its next due date a real date", R[0] == ["Rent", 1150, 1, serial("2026-12-01"), "Yes", "No", "Housing", "Bill", "Every month", 1150], R[0])
    check("a bill named =1+1 stays words; autopay and cents land", R[1][0] == "=1+1" and R[1][1] == 65.5 and R[1][3] == serial("2026-11-15") and R[1][4:6] == ["No", "Yes"], R[1])
    check("subscriptions under the bills, a yearly one counts 1/12 a month, a cancelled one is out", [r[0] for r in R] == ["Rent", "=1+1", "Music App", "Cloud Box"] and R[3][8:] == ["Every year", 10] and R[2][7] == "Subscription", R)
    fm = G.tab(4202)["fmt"]
    check("money and date columns are formatted as money and dates", fm[("col", 1)]["numberFormat"]["type"] == "CURRENCY" and fm[("col", 3)]["numberFormat"]["type"] == "DATE" and "numberFormat" not in fm[("col", 0)] and fm[("head", 0)]["textFormat"]["bold"], fm)
    S = G.rows(4204)
    check("spending: newest first, real dates, + stays words, the account's name", S[0] == [serial("2026-11-12"), "+Corner Market", "Groceries", "", 24.8, "", "Blue Card"], S[0])
    check("moving your own money is its own column, so In and Out add up to the app's numbers", S[3][3:6] == ["", "", -200] and sum(r[3] for r in S if r[3] != "") == 1450 and round(sum(r[4] for r in S if r[4] != ""), 2) == 1286.9, S)
    B = G.rows(4203); nov, oct_ = serial("2026-11-01"), serial("2026-10-01")
    check("budget: this month's limit, spent and left (over = minus)", [nov, "Eating out", 25, 32, -7] in B and [nov, "Groceries", 300, 24.8, 275.2] in B, B)
    check("budget: last month's spending, no limit made up for it", [r[2] for r in B if r[0] == oct_] == ["", ""] and sorted(r[3] for r in B if r[0] == oct_) == [80.1, 1150], B)
    U = {r[0]: r for r in G.rows(4201) if r and r[0]}
    check("summary: this month's numbers match the app", U["Bills in November 2026"][1] == 1215.5 and U["Bills still to pay"][1] == 65.5 and U["Spent in November 2026"][1] == a.js("Math.round(monthTotals('2026-11').out * 100) / 100")
          and U["Left in your budget"][1] == 268.2 and U["Subscriptions a month"][1] == 21, U)
    check("summary: the next 7 days", U["Music App"][2] == serial("2026-11-14") and U["Music App"][3] == "Subscription" and U["=1+1"][2] == serial("2026-11-15") and "Cloud Box" not in U and "Rent" not in U, U)
    everything = text_of(G)
    check("never sent: balances, notes, calendar plans, links", not re.search(r"98765|860|ZZNOTE|ZZDOCTOR|zzbank", everything), re.findall(r"98765|860|ZZ\w+|zzbank", everything))
    bx = box(a)
    check("the box: on, when, and the buttons", all(x in bx for x in ("On — last updated", "Open my sheet", "Update now", "Turn off")), bx)
    check("Open my sheet goes to that sheet", a.js("document.querySelector('#sheetBox a').href") == f"https://docs.google.com/spreadsheets/d/{G.book()['id']}/edit")
    a.js("closeSettings(); 0")
    n = G.writes(); [a.js(f"S.bills[0].amount = {1150 + i}; save()") for i in range(1, 8)]; settle(a, 3000)
    check("a burst of changes: nothing for a few seconds", G.writes() == n)
    settle(a, 30000)
    check("...then ONE update with the last number", G.writes() == n + 1 and G.rows(4202)[0][1] == 1157, (G.writes() - n, G.rows(4202)[0]))
    a.js("save()"); settle(a, 30000)
    check("a save that changes nothing in the sheet sends nothing", G.writes() == n + 1 and not st(a)["dirty"])
    a.js("for (let i = 0; i < 220; i++) mh().tx.push({ id: 'z' + i, date: '2026-09-01', amt: -1, what: 'Row ' + i, cat: 'fun', acct: '' }); save()"); settle(a, 30000)
    check("a long list makes the tab longer", len(G.rows(4204)) == 226 and G.tab(4204)["rows"] >= 228 and G.tab(4204)["cols"] == 7, (len(G.rows(4204)), G.tab(4204)["rows"]))
    a.js("S.bills.pop(); mh().subs = []; mh().tx = mh().tx.slice(0, 2); save()"); settle(a, 30000)
    check("a shorter list leaves no old rows behind", len(G.rows(4202)) == 1 and len(G.rows(4204)) == 2, (len(G.rows(4202)), len(G.rows(4204))))
    a.js("mh().tx = Array.from({ length: 5200 }, (_, i) => ({ id: 'q' + i, date: '2026-01-01', amt: -1, what: 'Q' + i, cat: 'fun', acct: '' })); save()"); settle(a, 30000)
    check("5,200 entries: the newest 5,000, and the tab says so", len(G.rows(4204)) == 5000 and "The newest 5,000 are here" in G.grid(4204)[0][0], (len(G.rows(4204)), G.grid(4204)[0][0]))
    a.close()


OLD_LOOK = "(() => { const s = JSON.parse(localStorage.getItem(APP_ID + '.sheet')); delete s.look; delete s.zone; s.sent = 'an older version sent this'; localStorage.setItem(APP_ID + '.sheet', JSON.stringify(s)); })()"
def t_tidy(b, base):
    """v2.22 (Scott 12/15, looking at his own sheet): long words wrap, the count of open to-dos is a number and not under Note, and the sheet's clock is his."""
    print("\n[2b. The sheet is easy to read]")
    G = Google(); a = phone(b, base, G, "day"); connect(a); f = G.book(); zone = a.js("GTZ")
    num = lambda s: s["fmt"].get(("cell", 5, 1), {}).get("numberFormat", {}).get("type")
    wraps = lambda sid: sorted(k[1] for k, x in G.tab(sid)["fmt"].items() if k[0] == "col" and x.get("wrapStrategy") == "WRAP")
    S = G.grid(4101); row = next(i for i, r in enumerate(S) if r[0] == "To-dos open")
    check("the open to-dos: a plain number next to the words, nothing under Note", S[row] == ["To-dos open", 2, "", ""] and row == 5 and num(G.tab(4101)) == "NUMBER", (row, S[row], G.tab(4101)["fmt"]))
    check("the rest of that column is still money", G.tab(4101)["fmt"][("col", 1)]["numberFormat"]["type"] == "CURRENCY" and [k for k in G.tab(4101)["fmt"] if k[0] == "cell"] == [("cell", 5, 1)], G.tab(4101)["fmt"])
    check("long words wrap in the first column, and where notes and steps are; numbers and dates don't", [wraps(x) for x in (4101, 4102, 4104, 4105)] == [[0, 3], [0], [1], [0, 6]], [wraps(x) for x in (4101, 4102, 4104, 4105)])
    check("the first line (Updated by...) isn't squeezed into one column", not any(x.get("wrapStrategy") for s in f["sheets"] for k, x in s["fmt"].items() if k[0] == "head"))
    check("the sheet's clock is the phone's, asked once", f.get("tz") == zone and "/" in zone and len(G.calls("zone")) == 1, (f.get("tz"), zone))
    a.js("S.bills[0].amount = 143; save()"); settle(a, 30000); a.js("S.bills[0].amount = 144; save()"); settle(a, 30000)
    check("later updates don't set the looks or the clock again", G.writes() == 3 and len(G.calls("zone")) == 1 and not any(k == "repeatCell" for x in G.calls("batch")[1:] for one in x[1]["requests"] for k in one), G.calls("batch")[-1])
    # A sheet an older version made: the count under Note, nothing wraps, Google's clock. The person made the Amount column their own color of number, and typed a note beside the list.
    f["tz"] = "Etc/GMT"; t = G.tab(4101); t["cells"][(5, 3)] = "2"; del t["cells"][(5, 1)]; n0 = G.writes()
    for s in f["sheets"]: s["fmt"] = {k: {a1: b1 for a1, b1 in x.items() if a1 != "wrapStrategy"} for k, x in s["fmt"].items() if k[0] != "cell"}
    G.tab(4102)["cols"] = 8; G.tab(4102)["cells"][(3, 6)] = "my own note"; G.tab(4102)["fmt"][("col", 1)] = {"numberFormat": {"type": "NUMBER", "pattern": "0"}}
    a.js(OLD_LOOK); b2 = phone(b, base, G, "day", keep=a, seed=False); settle(b2, 4000)
    S = G.grid(4101)
    check("a sheet from an older version is put right by itself, on the next open", G.writes() == n0 + 1 and S[5] == ["To-dos open", 2, "", ""] and num(G.tab(4101)) == "NUMBER" and wraps(4101) == [0, 3] and wraps(4105) == [0, 6] and f["tz"] == zone, (G.writes() - n0, S[5], wraps(4101), f["tz"]))
    check("... what the person restyled or typed beside it stays", G.tab(4102)["cells"].get((3, 6)) == "my own note" and G.tab(4102)["fmt"][("col", 1)]["numberFormat"]["pattern"] == "0", G.tab(4102)["fmt"])
    f["tz"] = "Europe/Paris"; n = len(G.calls("zone")); b2.js("S.bills[0].amount = 150; save()"); settle(b2, 30000)
    check("a time zone they picked is never changed", G.writes() == n0 + 2 and f["tz"] == "Europe/Paris" and len(G.calls("zone")) == n)
    b2.close()
    G = Google(); a = phone(b, base, G, "money"); a.js("window.__n = 0; 0")
    real = G.api
    def api(host, path, m, q, body, req):
        if "updateSpreadsheetProperties" in json.dumps(body): G.log.append(("zone", body)); raise Bad(400, msg="not a time zone")
        return real(host, path, m, q, body, req)
    G.api = api; said = connect(a)
    check("Google won't take the zone: the lists are in all the same, nothing said, not asked again", "My Hubs" in said and len(G.rows(4202)) == 4 and st(a).get("err") in ("", None) and not st(a)["dirty"], (said, st(a)))
    a.js("S.bills[0].amount = 1; save()"); settle(a, 30000)
    check("... not even on the next update", len(G.calls("zone")) == 1 and G.rows(4202)[0][1] == 1, len(G.calls("zone"))); a.close()


def t_share(b, base):
    print("\n[3. One sheet, one tab = one Hub, and the person's own things are safe]")
    G = Google(); a = phone(b, base, G, "money"); connect(a); f = G.book(); fid = f["id"]
    f["name"] = "Our money 2026"; G.tab(4202, f)["title"] = "Bills I pay"; G.tab(4202, f)["cells"][(3, 11)] = "my note"; G.tab(4202, f)["cols"] = 26
    f["sheets"].insert(0, {"id": 777, "title": "Day Bills", "rows": 50, "cols": 5, "cells": {(0, 0): "mine", (1, 0): "also mine"}, "fmt": {}, "frozen": 0})
    for s in f["sheets"]: s.setdefault("fmt", {})
    before = copy.deepcopy({s["id"]: s for s in f["sheets"]})
    phone(b, base, G, "day", keep=a); connect(a)
    check("Day Hub on the same phone finds the same sheet, renamed or not", len(G.files) == 1 and st(a)["id"] == fid, list(G.files))
    check("Day Hub's tabs are its own; a name the person already used gets a 2", [(s["id"], s["title"]) for s in f["sheets"]][-4:] == [(4101, "Day Summary"), (4102, "Day Bills 2"), (4104, "Day Spending"), (4105, "Day Projects")], [(s["id"], s["title"]) for s in f["sheets"]])
    check("Money Hub's tabs and the person's own tab: not one cell different", all(G.tab(i, f) == before[i] for i in before), [i for i in before if G.tab(i, f) != before[i]])
    P = G.rows(4105, f)
    check("Day projects: a list with its steps, to-dos open first, an empty list left out", P[0] == ["Garage clean-out", "List", "In progress", "", 1, 3, "Donate bikes, Sweep"] and [r[0] for r in P[1:]] == ["Renew tags", "Water plants", "Call plumber"]
          and P[1][1:4] == ["To-do", "Open", serial("2026-11-16")] and P[2][1] == "Repeating to-do" and P[3][2] == "Done", P)
    check("Day bills: a late one is due on its own day", G.rows(4102, f)[0] == ["Water", 40, 5, serial("2026-11-05"), "No"], G.rows(4102, f))
    check("Day spending", G.rows(4104, f) == [[serial("2026-11-12"), "Lunch", 12.5], [serial("2026-10-30"), "Spending", 60]], G.rows(4104, f))
    U = {r[0]: r for r in G.rows(4101, f) if r and r[0]}
    check("Day summary: late bill, the to-do with a date, no pay anywhere", U["Water"][3] == "Bill, late" and U["Renew tags"][3] == "To-do" and U["To-dos open"][1:] == [2, "", ""] and not re.search(r"77777|31\.25|ZZ", text_of(G)), U)
    day_before = copy.deepcopy({s["id"]: s for s in f["sheets"]})
    phone(b, base, G, "home", keep=a); connect(a)
    check("Home Hub joins too", len(G.files) == 1 and [s["id"] for s in f["sheets"]][-3:] == [4301, 4302, 4305])
    H = G.rows(4305, f)
    check("Home projects: room, status, budget, spent, left, finished", H == [["New backsplash", "Kitchen", "In progress", 600, 150.25, 449.75, ""], ["Deck stain", "", "Done", 200, 180, 20, serial("2026-10-10")]], H)
    U = {r[0]: r for r in G.rows(4301, f) if r and r[0]}
    check("Home summary: projects, the bill and the upkeep job due this week", U["Left on open projects"][1] == 449.75 and U["Change water filter"][2:] == [serial("2026-11-15"), "Kitchen"] and "Paint trim" not in U and "Mortgage" in U, U)
    check("...and Home Hub touched nobody else's tab", all(G.tab(i, f) == day_before[i] for i in day_before))
    check("no Health, notes or photos in any of it", not re.search(r"ZZ", text_of(G)), re.findall(r"ZZ\w+", text_of(G)))
    phone(b, base, G, "money", keep=a, seed=False, pro=None); a.js("S.bills.push({ id: 'nb', name: 'Trash', amount: 22, day: 9, paid: '', auto: false, cat: 'utilities', url: '' }); save()"); settle(a, 60000)
    check("the renamed tab is still Money Hub's, the note beside it stays", G.tab(4202, f)["title"] == "Bills I pay" and "Trash" in [r[0] for r in G.rows(4202, f)] and G.tab(4202, f)["cells"][(3, 11)] == "my note")
    ids = [{(v.get("range") or v.get("properties") or v)["sheetId"] for one in x[1]["requests"] for v in one.values()} for x in G.calls("batch")]
    check("every update names only its own Hub's tabs (plus the blank starter once)", all(len({i // 100 for i in s if i}) == 1 for s in ids) and sum(0 in s for s in ids) == 1, ids)
    a.close()


def t_gone(b, base):
    print("\n[4. The trash, a deleted sheet, a deleted tab, two sheets]")
    G = Google(); a = phone(b, base, G, "money"); connect(a); f = G.book(); fid = f["id"]
    f["trashed"] = True; w = G.writes()
    a.js("closeSettings(); S.bills[0].amount = 1200; save()"); settle(a, 30000)
    hero = T.hero(a)
    check("trashed: it isn't written, and no new one is made", G.writes() == w and len(G.files) == 1 and st(a)["gone"] == "trash")
    check("...and Home says so once, as a button", "Google Sheet is missing" in hero, hero[-200:])
    a.page.click('[data-cloudask="sheet"]'); a.page.wait_for_timeout(500); bx = a.page.inner_text("#sheetBox")
    check("the button opens the box: in the trash, make a new one or check again", "in your Google Drive trash" in bx and "Make a new one" in bx and "Check again" in bx, bx)
    f["trashed"] = False; tap(a, "check")
    check("restored: Check again picks it up where it was", st(a)["gone"] == "" and G.rows(4202, f)[0][1] == 1200 and "updated" in toast(a), toast(a))
    f["trashed"] = True; a.js("closeSettings(); S.bills[0].amount = 1300; save()"); settle(a, 30000); tap(a, "new")
    new = [x for x in G.files.values() if x["id"] != fid]
    check("Make a new one: one new sheet, filled in; the old one left alone in the trash", len(new) == 1 and G.rows(4202, new[0])[0][1] == 1300 and G.rows(4202, f)[0][1] == 1200 and st(a)["id"] == new[0]["id"], list(G.files))
    del G.files[new[0]["id"]]; a.js("closeSettings(); S.bills[0].amount = 1400; save()"); settle(a, 30000)
    check("deleted for good: said, not made again", st(a)["gone"] in ("gone", "trash") and len(G.files) == 1 and "Make a new one" in box(a), (st(a), box(a)))
    a.close()

    G = Google(); a = phone(b, base, G, "money"); connect(a); f = G.book()
    f["sheets"] = [s for s in f["sheets"] if s["id"] != 4203]; a.js("S.bills[0].amount = 5; save()"); settle(a, 30000)
    check("a tab the person deleted stays out; the others still update", not G.tab(4203) and G.rows(4202)[0][1] == 5 and "You deleted Money Budget" in box(a), box(a))
    a.js("S.bills[0].amount = 6; save()"); settle(a, 60000)
    check("...and stays out the next time too", not G.tab(4203) and G.rows(4202)[0][1] == 6 and "You deleted" in box(a))
    tap(a, "now")
    check("Update now brings it back", bool(G.tab(4203)) and "You deleted" not in box(a))
    a.close()

    G = Google(); older = G.make("My Hubs", {"hubsSheet": "1"}, "2026-01-01T00:00:00.000Z"); G.make("My Hubs", {"hubsSheet": "1"}, "2026-06-01T00:00:00.000Z"); other = G.make("My Hubs", {}, "2025-01-01T00:00:00.000Z")
    a = phone(b, base, G, "money"); connect(a)
    check("two of them: the oldest of ours is used, never a file that only has the name", st(a)["id"] == older["id"] and len(G.files) == 3 and not other["sheets"][0]["cells"] and len(older["sheets"]) == 5, (st(a), len(older["sheets"])))
    check("a sheet this phone didn't just make keeps its blank tab (it may hold something)", older["sheets"][0]["id"] == 0)
    a.close()

    for typed in (False, True):
        G = Google(); a = phone(b, base, G, "money"); G.fail = [None] * 5 + [Bad(500, "backendError")]; connect(a)          # find, find in trash, make, sign, read, write
        blank = len(G.files) == 1 and [s["id"] for s in G.book()["sheets"]] == [0]
        if typed: G.book()["sheets"][0]["cells"][(0, 0)] = "my own words"
        settle(a, 60000); ids = [s["id"] for s in G.book()["sheets"]]
        check("made, but the first fill failed: the next try fills it, and " + ("a starter tab somebody typed in stays" if typed else "the blank starter tab still goes"),
              blank and len(G.files) == 1 and ids == ([0] if typed else []) + list(MONEY.values()) and (not typed or G.grid(0)[0][0] == "my own words"), (blank, ids, [x[0] for x in G.log]))
        a.close()

    G = Google(); a = phone(b, base, G, "money"); connect(a); G.book()["lag"] = True; phone(b, base, G, "day", keep=a); connect(a)
    check("Google's search hasn't caught up with a new file: the other Hub on the phone still finds it", len(G.files) == 1 and bool(G.tab(4101)), len(G.files))
    a.close()


def t_phones(b, base):
    print("\n[5. Two phones]")
    G = Google(); a = phone(b, base, G, "money"); connect(a); c = phone(b, base, G, "money"); c.js("S.bills = [{ id: 'q', name: 'Phone B bill', amount: 9, day: 3, paid: '', auto: false, cat: 'housing', url: '' }]; save()")
    w = G.writes(); said = connect(c); bx = box(c)
    check("backup off, another phone filled it in last: asks, writes nothing", G.writes() == w and st(c)["ask"] is True and "Which one should fill in the sheet?" in bx and "Which phone" in said, (bx, said))
    check("...and Home asks too", "Google Sheet: which phone fills it in?" in T.hero(c) if not c.js("closeSettings() || 0") else False)
    tap(c, "there")
    check("The other one: this phone just follows", st(c)["follow"] is True and G.writes() == w and "fills in Money Hub's tabs" in box(c), box(c))
    c.js("closeSettings(); S.bills[0].amount = 10; save()"); settle(c, 60000); a.js("S.bills[0].amount = 1; save()"); settle(a, 60000)
    check("the first phone keeps going, the second stays quiet", G.rows(4202)[0][1] == 1 and "Phone B bill" not in text_of(G) and "Google Sheet" not in T.hero(c))
    tap(c, "here")
    check("Use this one: it takes over", "Phone B bill" in text_of(G) and st(c)["follow"] is False and G.book()["appProperties"]["w_moneyhub"].split("|")[2:] == ["1", "0"], G.book()["appProperties"])
    a.js("closeSettings(); S.bills[0].amount = 2; save()"); settle(a, 60000)
    check("the first phone sees that, says it once, and stops - no tug of war", "Phone B bill" in text_of(G) and st(a)["follow"] is True and "fills in the Google Sheet now" in toast(a), toast(a))
    a.js("S.bills[0].amount = 3; save(); syncOnOpen(true)"); settle(a, 60000)
    check("...and opening it again doesn't start one", "Phone B bill" in text_of(G) and not a.js("sheetAsks()"))
    tap(c, "off"); a.js("syncOnOpen(true)"); settle(a, 60000)
    check("the second phone turns it off: the first one takes it back by itself", "Phone B bill" not in text_of(G) and G.rows(4202)[0][1] == 3 and st(a)["follow"] is False, st(a))
    connect(c); tap(c, "here"); a.js("SH_CHECKED = false; sheetSoon(0)"); settle(a, 60000); theirs = "Phone B bill" in text_of(G) and st(a)["follow"] is True
    tap(c, "off"); a.js("syncOnOpen(true)"); settle(a, 60000)
    check("...also when nothing changed on the first one since: never 'On' over the other phone's rows", theirs and "Phone B bill" not in text_of(G) and G.rows(4202)[0][1] == 3, (theirs, G.rows(4202)))
    a.close(); c.close()

    G = Google(); a = phone(b, base, G, "money"); connect(a); rows = G.rows(4202)                                    # this phone has no backup
    c = phone(b, base, G, "money"); c.js(f"DTOKEN = 'tok:{DRIVE}'; DTOKEN_EXP = Date.now() + 3e6; S.sync.on = true; S.sync.last = new Date().toISOString(); S.bills[0].amount = 999; saveLocal()"); connect(c)
    check("backup on at only ONE of the two: still asks, because they can hold different things", st(c)["ask"] is True and G.rows(4202) == rows, st(c))
    a.close(); c.close()

    G = Google(); on = f"DTOKEN = 'tok:{DRIVE}'; DTOKEN_EXP = Date.now() + 3e6; S.sync.on = true; S.sync.last = new Date().toISOString(); saveLocal()"
    a = phone(b, base, G, "money"); a.js(on); connect(a); a.js("S.bills[0].amount = 77; save()"); settle(a, 60000)
    c = phone(b, base, G, "money"); c.js(on + "; S.sync.last = '2026-01-01'; S.sync.dirty = false; saveLocal()"); c.js("syncOnOpen(true)"); c.page.wait_for_timeout(500); connect(c)
    check("backup on: no question, the phone in use writes it (both hold the same)", not c.js("sheetAsks()") and G.rows(4202)[0][1] == 77 and c.js("S.bills[0].amount") == 77, st(c))
    c.js("S.bills[0].amount = 78; save()"); settle(c, 60000)
    check("...and its change lands", G.rows(4202)[0][1] == 78)
    c.js("syncOff()"); c.js("SH_CHECKED = false; sheetSoon(0)"); settle(c, 60000)
    check("backup turned off later: the file's mark says so, so the other phone will ask", G.book()["appProperties"]["w_moneyhub"].endswith("|0"), G.book()["appProperties"])
    c.js(on + "; SH_CHECKED = true"); c.js("sheetSet({ sent: '' }); window.__slow = []; gcalFetch = () => new Promise(r => window.__slow.push(r)); S.gcal.connected = true; GCANS = [GCAL_SEND]; GTOKEN = 'tok:x'; GTOKEN_EXP = Date.now() + 3e6; S.bills[0].amount = 79; LAST_SYNC = 0; window.__p = syncOnOpen(true); sheetSoon(0); 0")
    w = G.writes(); settle(c, 30000); held = G.writes() == w
    c.js("gcalPush = async () => {}; S.gcal.connected = false; window.__slow.forEach(f => f())"); settle(c, 30000)
    check("Calendar is slow on opening: the sheet still waits for the backup behind it", held and G.writes() > w and G.rows(4202)[0][1] == 79, (held, G.writes() - w, G.rows(4202)[0]))
    a.close(); c.close()

    G = Google(); a = phone(b, base, G, "money"); connect(a); two = a.ctx.new_page(); two.goto(base + T.MONEYP + "?w=2"); two.wait_for_function("typeof sheetPush === 'function'"); two.wait_for_timeout(200)
    a.page.clock.run_for(5000); a.js("S.bills.push({ id: 'w', name: 'Added in window one', amount: 5, day: 8, paid: '', auto: false, cat: 'housing', url: '' }); save()"); settle(a, 60000)
    two.evaluate("window.dispatchEvent(new Event('online')); 0"); two.clock.run_for(60000); two.wait_for_timeout(300)
    check("two windows of one Hub: the older one never puts its old rows back", "Added in window one" in text_of(G), G.rows(4202))
    said = two.evaluate("sheetPush('tap')"); check("...and a tap there sends the newest rows: it took in window one's changes (12/16)", said != "old" and "Added in window one" in text_of(G) and two.evaluate("S.bills.some(x => x.id === 'w')"), said)
    a.close()

    G = Google(); a = phone(b, base, G, "money"); connect(a); rows = G.rows(4202); w = G.writes()
    c = phone(b, base, G, "money", seed=False); c.js("localStorage.setItem('dayhub.device', %s)" % json.dumps(a.js("deviceId()"))); said = connect(c); settle(c, 60000)
    check("an empty phone (storage cleared, started over) never blanks the sheet", G.rows(4202) == rows and G.writes() == w and "nothing for the sheet on this phone yet" in said and "Update now would clear" in box(c), (said, box(c)))
    tap(c, "now")
    check("...unless Update now is tapped", G.rows(4202) == [])
    a.close(); c.close()


def t_trouble(b, base):
    print("\n[6. Offline, slow down, signed out: waits, never nags]")
    G = Google(); a = phone(b, base, G, "money"); connect(a); a.js("closeSettings(); toast('-')"); w = G.writes()
    a.ctx.set_offline(True); a.js("S.bills[0].amount = 1; save()"); settle(a, 60000)
    check("offline: stays waiting, says nothing", G.writes() == w and st(a)["dirty"] is True and toast(a) == "-", toast(a))
    a.ctx.set_offline(False); settle(a, 30000)
    check("back online: goes by itself", G.writes() == w + 1 and G.rows(4202)[0][1] == 1 and not st(a)["dirty"])
    n = len(G.log); G.fail = [Bad(429, "rateLimitExceeded")] * 3; a.js("S.bills[0].amount = 2; save()"); settle(a, 21000); first = len(G.log) - n
    settle(a, 14000); still = len(G.log) - n
    check("429: one try, then it waits at least 30 seconds", first == 1 and still == 1, (first, still))
    settle(a, 20000); settle(a, 70000); settle(a, 140000); settle(a, 30000)
    check("...longer each time, then it lands, all without a word", G.rows(4202)[0][1] == 2 and toast(a) == "-" and not st(a)["dirty"], (G.fail, toast(a)))
    G.fail = [None, None, Bad(500, "backendError")]; a.js("S.bills[0].amount = 3; save()"); settle(a, 22000); half = G.rows(4202)[0][1]; settle(a, 60000)
    check("the batch itself fails: nothing half-written, then it lands", half == 2 and G.rows(4202)[0][1] == 3, half)
    G.fail = [Bad(429, "rateLimitExceeded")]; tap(a, "now")
    check("a tap during a slow-down says so in plain words", "wait a moment" in toast(a), toast(a))
    settle(a, 60000); a.js("closeSettings(); toast('-')")
    G.fail = [Bad(401, "authError")]; a.js("S.bills[0].amount = 4; save()"); settle(a, 60000); hero = T.hero(a)
    check("signed out: waits for the one tap, no error", st(a)["dirty"] is True and "Tap to sync" in hero and "changes waiting" in hero and toast(a) == "-", hero[-200:])
    a.page.click("[data-syncall]"); settle(a, 5000)
    check("Tap to sync signs the sheet back in and it catches up", G.rows(4202)[0][1] == 4 and a.js("window.__gis.asked").pop()["scope"] == FILE, a.js("window.__gis.asked"))
    G.fail = [Bad(403, "storageQuotaExceeded")]; tap(a, "now")
    check("a full Drive is said after a tap", "Drive is full" in toast(a), toast(a))
    settle(a, 90000); w = G.writes(); a.js("S.sync.on = true; CLOUD_PENDING = { savedAt: '2026-11-12T00:00:00Z', data: S }; S.bills[0].amount = 5; save()"); settle(a, 60000)
    check("'which backup?' is still open: the phone that fills the sheet keeps going (v2.18)", G.writes() == w + 1 and G.rows(4202)[0][1] == 5, G.writes() - w)
    a.js("S.bills[0].amount = 6; saveLocal(); 0"); w = G.writes()
    a.js("CLOUD_PENDING = null; S.sync.on = false; SYNC_BUSY = true; sheetTouch()"); settle(a, 12000); waited = G.writes() == w; a.js("SYNC_BUSY = false"); settle(a, 12000)
    check("a backup coming in goes first, then the sheet", waited and G.writes() == w + 1 and G.rows(4202)[0][1] == 6, (waited, G.writes() - w))
    w = G.writes(); a.page.clock.set_system_time("2026-11-13T09:00:00-06:00"); a.js("STOKEN_EXP = Date.now() + 3e6; LAST_SYNC = 0; syncOnOpen(true)"); settle(a, 60000)
    check("opened again the same week with nothing new due: no needless update", G.writes() == w, G.writes() - w)
    a.page.clock.set_system_time("2026-12-01T09:00:00-06:00"); a.js("STOKEN_EXP = Date.now() + 3e6; LAST_SYNC = 0; syncOnOpen(true)"); settle(a, 60000)
    check("opened in a new month: 'paid this month' and the Summary move on by themselves", G.writes() == w + 1 and G.rows(4201)[0][0] == "Bills in December 2026" and G.rows(4202)[0][4] == "No", (G.writes() - w, G.rows(4201)[0], G.rows(4202)[0]))
    a.close()


def t_signin(b, base):
    print("\n[7. Signing in: its own permission, kept with the others]")
    G = Google(); a = phone(b, base, G, "money"); a.js("window.__gis.deny = true"); connect(a)
    check("the window closed: nothing turned on", not a.js("sheetOn()") and not G.log and "closed" in toast(a), toast(a))
    a.js("window.__gis.deny = false; window.__gis.untick = SHEET_SCOPE"); connect(a)
    check("the box left unticked: nothing turned on, says to tick it", not a.js("sheetOn()") and not G.log and "ticked" in toast(a), toast(a))
    a.js("window.__gis.untick = ''"); connect(a)
    check("then it works", a.js("sheetOn()") and G.writes() == 1)
    a.js(f"S.gcal.connected = true; S.gcal.scopes = [GCAL_OLD]; S.sync.on = true; saveLocal(); [GTOKEN_EXP, DTOKEN_EXP, STOKEN_EXP] = [0, 0, 0]")
    check("the hour is up: the silent renewal asks for Calendar, backup AND the sheet together", a.js("autoScopes()") == [CAL, DRIVE, FILE], a.js("autoScopes()"))
    check("...and never for the whole-spreadsheets permission", "auth/spreadsheets" not in "".join(open(os.path.join(T.ROOT, f), encoding="utf-8").read() for f in ("app.js", "ui.js", "sheets.js")))
    back = f"#access_token=tok:{CAL}%20{DRIVE}%20{FILE}&expires_in=3600&scope=" + urllib.parse.quote(f"{CAL} {DRIVE} {FILE}")
    a.js("window.__s = newAuthState(); 0"); a.js(f"location.hash = {json.dumps(back)} + '&state=' + window.__s; takeRedirectToken()")
    check("Google's answer signs all three back in", a.js("!!(gReady() && dReady() && sReady())"))
    a.page.reload(); a.page.wait_for_function("typeof render === 'function'"); a.page.wait_for_timeout(200)
    check("closing and reopening the app keeps the sign-in", a.js("!!sReady()"))
    a.js("[GTOKEN_EXP, DTOKEN_EXP, STOKEN_EXP] = [0, 0, 0]; saveTokens(); window.__gis.untick = SHEET_SCOPE; window.__gis.granted = []; syncTap()"); a.page.wait_for_timeout(300)
    check("the one tap with the sheet's box unticked: Calendar and backup come back, the sheet says what it needs", a.js("!!(gReady() && dReady()) && !sReady()") and "box ticked" in toast(a), toast(a))
    a.js("[GTOKEN_EXP, DTOKEN_EXP] = [0, 0]")
    check("...and the silent renewal leaves the sheet out, or it would fail for the other two", a.js("autoScopes()") == a.js("[GCAL_SEND, GCAL_LIST, DRIVE_SCOPE]"), a.js("autoScopes()"))
    a.js("window.__gis.untick = ''"); tap(a, "now")
    check("Update now asks again and it's back", a.js("!!sReady()") and not st(a).get("noscope"), st(a))
    a.close()


def t_off(b, base):
    print("\n[8. Turn off, Erase, and the other Google links]")
    G = Google(); a = phone(b, base, G, "money"); connect(a); cells = copy.deepcopy(G.book()["sheets"]); fid = G.book()["id"]
    a.js("S.sync.on = true; DTOKEN = STOKEN; DTOKEN_EXP = STOKEN_EXP; S.gcal.connected = true; S.gcal.scopes = [GCAL_OLD]; GTOKEN = STOKEN; GTOKEN_EXP = STOKEN_EXP; saveLocal()")
    a.js("syncOff(); gcalDisconnect()"); a.page.wait_for_timeout(100)
    check("turning off backup and Calendar doesn't cut the sheet's permission", a.js("window.__gis.revoked") == [] and a.js("sheetOn() && !!sReady()"), a.js("window.__gis.revoked"))
    tap(a, "off"); bx = box(a)
    check("Turn off: says the sheet stays in their Drive", "stays in your Drive" in toast(a) and "Connect Google Sheet" in bx, (toast(a), bx[:60]))
    left = a.js("Object.keys(localStorage).filter(k => /sheet/.test(k) || (localStorage.getItem(k) || '').includes(%s))" % json.dumps(fid))
    check("...this phone forgets it completely", left == [] and not a.js("sReady()"), left)
    check("...the sheet is untouched and lets another phone take over", G.book()["sheets"] == cells and "w_moneyhub" not in G.book()["appProperties"] and not G.book()["trashed"], G.book()["appProperties"])
    check("...and the permission isn't pulled from the person's other phones and Hubs", a.js("window.__gis.revoked") == [])
    w = G.writes(); a.js("closeSettings(); S.bills[0].amount = 1; save()"); settle(a, 60000)
    check("...nothing is sent any more", G.writes() == w)
    connect(a)
    check("Connect again: the same sheet, not a second one", len(G.files) == 1 and st(a)["id"] == fid and G.rows(4202)[0][1] == 1)
    phone(b, base, G, "day", keep=a); connect(a); phone(b, base, G, "money", keep=a, seed=False, pro=None); tap(a, "off")
    check("off in Money Hub only: Day Hub on the phone keeps its sheet and sign-in", a.js("sheetOnIn('dayhub') && !sheetOn() && !!sReady()") and a.js("localStorage.getItem('hub.sheet')") == fid)
    connect(a); a.js("openSettings(); 0"); fine = a.page.inner_text("#dataBox")
    check("Erase's fine print says the sheet stays in their Drive", "Your Google Sheet stays in your Drive" in fine, fine)
    cells = copy.deepcopy(G.book()["sheets"]); w = G.writes()
    a.page.click('[data-data="erase"]'); a.page.wait_for_timeout(100); a.page.click('[data-data="erase"]'); settle(a)
    check("Erase everything: this phone forgets the sheet and signs out of Google", a.js("localStorage.getItem('moneyhub.sheet')") is None and a.js("localStorage.getItem('hub.sheet')") is None and not a.js("sReady()") and a.js("window.__gis.revoked.length") > 0)
    a.page.click("#toast [data-undo]"); settle(a, 60000)
    check("...and the sheet itself is exactly as it was", G.book()["sheets"] == cells and G.writes() == w)
    check("Undo brings back the bills, not the sheet link", a.js("S.bills.length") == 2 and not a.js("sheetOn()") and G.writes() == w)
    a.close()

    G = Google(); a = phone(b, base, G, "money"); a.js(f"S.sync.on = true; DTOKEN = 'tok:{DRIVE}'; DTOKEN_EXP = Date.now() + 3e6; saveLocal(); syncOff()"); a.page.wait_for_timeout(100)
    check("no sheet, nothing else on: turning off backup still drops the permission, as before", a.js("window.__gis.revoked") == [f"tok:{DRIVE}"], a.js("window.__gis.revoked"))
    a.close()

    G = Google(); a = phone(b, base, G, "money"); connect(a); a.js("window.__gis.revoked = []; openSettings(); 0")
    a.page.click('[data-data="erase"]'); a.page.wait_for_timeout(100); a.page.click('[data-data="erase"]'); settle(a)
    check("Erase with the sheet as the only Google link: Google is told to drop the sign-in", a.js("window.__gis.revoked") == [f"tok:{FILE}"], a.js("window.__gis.revoked"))
    a.close()

    G = Google(); a = phone(b, base, G, "money"); connect(a); G.fail = []
    a.js("S.bills[0].amount = 9; save(); window.__p = sheetPush(); sheetForget(); 0"); settle(a, 60000)
    check("turned off while an update was on its way: nothing comes back on", a.js("localStorage.getItem('moneyhub.sheet')") is None and G.rows(4202)[0][1] != 9, a.js("localStorage.getItem('moneyhub.sheet')"))
    a.close()


def t_pro(b, base):
    print("\n[9. Part of Pro, like backup; the Play app's wording]")
    G = Google(); a = phone(b, base, G, "money", pro=None); connect(a)
    check("not Pro: says what it's part of, nothing asked", "Google Sheet is part of Money Hub Pro" in toast(a) and not G.log and not a.js("window.__gis.asked.length"), toast(a))
    a.js(PRO); connect(a); w = G.writes(); a.js(ENDED + "; closeSettings(); S.bills[0].amount = 1; save()"); settle(a, 60000); hero, bx = T.hero(a), box(a)
    check("Pro ended: it pauses, nothing is sent", G.writes() == w and "Paused" in bx and "stays in your Drive" in bx and "Update now" not in bx, bx)
    check("...one gentle line on Home, and no Tap to sync", "Your info is safe · Google Sheet paused" in hero and "Tap to sync" not in hero, hero[-200:])
    check("...and the ⭐ box says the sheet stays", "Google Sheet is paused" in a.page.inner_text("#proBox") and "the sheet stays in your Google Drive" in a.page.inner_text("#proBox"), a.page.inner_text("#proBox")[:260])
    a.js("window.__f0 = window.fetch; window.fetch = (f => (u, o) => String(u).includes('script.google.com') ? Promise.resolve(new Response(JSON.stringify({ valid: true, status: 'active', product: 'dayhub' }))) : f(u, o))(window.fetch); verifyPro('buyer@example.com').then(() => proWelcomeBack()); 0")
    a.page.wait_for_timeout(300); back = toast(a); settle(a, 60000)
    check("renewed: says welcome back and names the sheet", "Welcome back" in back and "Google Sheet is on again" in back, back)
    check("renewed: it catches up by itself", G.writes() == w + 1 and G.rows(4202)[0][1] == 1, (G.writes() - w, G.rows(4202)[0], st(a), G.log[-4:] and [x[0] for x in G.log[-6:]]))
    a.js("window.fetch = window.__f0; localStorage.removeItem(PRO_KEY); closeSettings(); S.sync.on = true; S.gcal.connected = true; " + ENDED + "; saveLocal()"); hero = T.hero(a) if not a.js("render() || 0") else ""
    check("with backup and Calendar on too, the line names all three", "Calendar sync, backup and Google Sheet paused" in hero, hero[-200:])
    a.close()
    for hub in PATH:
        G = Google(); a = phone(b, base, G, hub, pro=None, query="?src=play"); bx = box(a); connect(a); said = toast(a)
        a.js(PRO); connect(a); on = box(a); a.js(ENDED); a.js("drawSheetBox(); closeSettings(); render()"); hero, off = T.hero(a), box(a)
        words = " ".join((bx, said, on, off, hero, a.page.inner_text("#proBox")))
        sheet_words = " ".join((bx, said, on, off)) + " " + " ".join(x for x in hero.split("\n") if "Sheet" in x)
        check(f"Play app, {hub}: no Pro, price, trial or Whop in anything about the sheet", "not turned on for this phone" in said and "Paused" in off and not re.search(r"\bPro\b|\$|Whop|trial|price|\bbuy\b|subscri(be|ption) to|[Uu]pgrade", sheet_words), re.findall(r".{30}(?:\bPro\b|\$|Whop|trial|price|\bbuy\b|[Uu]pgrade).{20}", sheet_words))
        check(f"Play app, {hub}: no price or Whop in the ⭐ box or on Home either", not re.search(r"\$\d|Whop|trial", words), re.findall(r".{20}(?:\$\d|Whop|trial).{20}", words))
        a.close()


def t_looks(b, base):
    print("\n[10. The new looks, the Pro page, the privacy pages, the files]")
    for hub in PATH:
        G = Google(); a = phone(b, base, G, hub, look=None); connect(a); G.book()["trashed"] = True; a.js("closeSettings(); save()"); a.js("SH_CHECKED = false; sheetPush()"); settle(a)
        a.js("window.scrollTo(0, 0); render()"); a.page.wait_for_timeout(250); m = a.page.query_selector('#hero [data-chipsmore="1"]')
        if m and m.is_visible(): m.click(); a.page.wait_for_timeout(100)
        check(f"{hub}, new look: the question shows on Home", a.js("[...document.querySelectorAll('[data-cloudask=sheet]')].some(e => e.offsetWidth > 0)"))
        a.js("openSettings(); 0"); a.page.wait_for_timeout(150)
        check(f"{hub}, new look: the box fits a 390 px phone", a.js("(b => b.scrollWidth <= b.clientWidth + 1)(document.getElementById('sheetBox'))"))
        a.close()
    G = Google(); a = phone(b, base, G, "day", look=None); connect(a); h = a.js("dtProHtml()")
    check("Day Hub's Pro page: the sheet in Your sync and in What it includes", "Google Sheet</span><b class=\"on\">On · updated" in h and "in your own Google Sheet" in h, re.findall(r".{40}Google Sheet.{40}", h))
    a.close()
    for hub, d in (("Day Hub", "dayhub"), ("Money Hub", "moneyhub"), ("Home Hub", "homehub")):
        p = open(os.path.join(os.path.dirname(T.ROOT), d, "privacy.html"), encoding="utf-8").read(); r = next((x for x in p.split("\n") if "If you connect a Google Sheet" in x), "")
        check(f"{hub}'s privacy page: what goes, where, how to stop", all(x in r for x in ("My Hubs", "<b>your own</b> Google Drive", "<b>Turn off</b>", "stays in your Drive until you delete it")) and re.search(r"Last updated December \d+, 2026", p), r[:200])
    sw = open(os.path.join(T.ROOT, "sw.js"), encoding="utf-8").read()
    check("sheets.js is in the offline list", '"sheets.js"' in re.search(r"const SHELL = \[(.*?)\];", sw).group(1))
    doc = open(os.path.join(T.ROOT, "docs", "LAUNCH_SWITCHES.md"), encoding="utf-8").read()
    check("LAUNCH_SWITCHES no longer says Calendar and backup always worked for anyone", "work today for Scott and anyone" not in doc and "`GOOGLE_SHEET`" in doc and "In production" in doc)


def main():
    only = sys.argv[1:]
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for t in (t_before, t_money, t_tidy, t_share, t_gone, t_phones, t_trouble, t_signin, t_off, t_pro, t_looks):
            if only and t.__name__[2:] not in only: continue
            try: t(b, base)
            except Exception as e: check(f"{t.__name__} ran to the end", False, f"{type(e).__name__}: {str(e)[:600]}")
        b.close()
    srv.shutdown()
    noise = [e for e in T.ERRORS if not re.search(r"status of (4\d\d|5\d\d)|ERR_INTERNET_DISCONNECTED|ERR_FAILED", e)]     # the browser's own line for a call the stand-in refused on purpose
    check("no page errors", not noise, noise[:5])
    print(f"\n{OK} passed, {FAIL} failed"); sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
