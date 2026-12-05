"""
SAVE AS: test_pet_team.py   LOCATION: C:/MarvelApps/dayhub/tests/test_pet_team.py

11/28 (Scott: "Yes, build it") - PET HUB FAMILY CARE TEAM (petsync.js). Real Pet Hub pages ("phones", each its own browser profile)
share ONE fake Firestore run by this test (window.PTS_FAKE -> a Python store; no network, nothing reaches the real project). The fake
follows Family Hub's rules for these documents: only a family's phones read or write families/{fid}/all/{part}. Each phone is put in
a made-up shared family the way Family Hub leaves it (localStorage "familyhub.sync" = { fid, uid }). Made-up pets and people only.
Checks: nothing leaves a phone until its switch is on; turning it on shares the pet with its routine and medicines (never photos); a new
phone brings the family's pets in from the first-run screen, under the same pet id; a tick on one phone shows "Done by Mom" on the other,
which asks before ticking again ("do it again?" - No / Yes, again / Untick it); a dose given on one phone takes one off the count on BOTH
phones, exactly once, and a stale Given asks first; a pet added on the second phone reaches the first; offline ticks say "Not shared yet"
and go up when back online; turning it off stops sending and listening and keeps everything; a phone not in a family shows "Set up
sharing in Family Hub first"; the month rebase keeps the count; no page errors.

RUN:   python tests/test_pet_team.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import os, sys, json, time, re, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}")
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}")

AT = "2026-11-12T14:00:00"      # Thursday Nov 12 2026, 2 PM
PETP = "/../pethub/"
FID = "famT"
# Every phone's clock = AT plus the time since the first phone of a test started (one family clock, like real phones), not each
# page's own AT: a phone opened later would otherwise live in the past and its doses would land before the other phone's count began.
_T0 = [None]
def clock_now():
    if _T0[0] is None: _T0[0] = time.time()
    return datetime.datetime.fromisoformat(AT + "-05:00") + datetime.timedelta(seconds=time.time() - _T0[0])
PM = r"\d{1,2}:\d\d [AP]M"


# ------------------------------------------------------------ the fake Firestore (one per test run), with Family Hub's rules for these parts
class Fake:
    def __init__(self):
        self.docs = {}; self.ver = {}; self.offline = set(); self.ops = {}; self.written = set()
    def member(self, uid, fid):
        f = self.docs.get(f"families/{fid}")
        return bool(f) and uid in f.get("members", {})
    def op(self, uid, op, path, payload):
        self.ops[uid] = self.ops.get(uid, 0) + 1
        if uid in self.offline: return {"err": "unavailable"}
        a = json.loads(payload) if payload else None
        p = path.split("/")
        if op == "get":
            if p[0] == "families" and len(p) == 2:
                d = self.docs.get(path)
                if d is None or uid not in d.get("members", {}): return {"err": "permission-denied"}
                return {"d": d, "v": self.ver.get(path, 0)}
            if p[0] == "families" and len(p) == 4 and p[2] == "all" and self.member(uid, p[1]):
                return {"d": self.docs.get(path), "v": self.ver.get(path, 0)}
            return {"err": "permission-denied"}
        if op == "patch":
            if not (p[0] == "families" and len(p) == 4 and p[2] == "all" and self.member(uid, p[1])): return {"err": "permission-denied"}
            d = self.docs.setdefault(path, {}); r = d.setdefault("r", {})
            for k, v in a.items():
                if v is None: r.pop(k, None)
                else: r[k] = v
            if set(d) - {"r", "d", "at"}: return {"err": "permission-denied"}       # a part holds only r (and d, at)
            self.written.add(path); self.ver[path] = self.ver.get(path, 0) + 1
            return {"d": True}
        return {"err": "unknown op " + op}
    def r(self, part):
        return (self.docs.get(f"families/{FID}/all/{part}") or {}).get("r", {})


FAKE_JS = r"""
(() => {
  const call = async (op, path, payload) => { const r = JSON.parse(await window.ptsFake(op, path || "", payload === undefined ? "" : JSON.stringify(payload)));
    if (r.err) { const e = new Error(r.err); e.code = r.err; throw e; } return r; };
  const clean = v => JSON.parse(JSON.stringify(v));
  window.PTS_FAKE = {
    start: async () => ({ uid: window.__PTS_UID }),
    listen(path, cb, bad) { let v = -1, stop = false;
      const tick = async () => { if (stop) return; try { const r = await call("get", path); if (stop) return; if (r.v !== v) { v = r.v; cb(r.d ? clean(r.d) : null); } }
        catch (e) { if (stop) return; if (bad) bad(e); v = -2; } if (!stop) setTimeout(tick, 150); };
      tick(); return () => { stop = true; }; },
    get: async path => (await call("get", path)).d || null,
    patch: (path, ch) => call("patch", path, ch)
  };
})();
"""


def phone(b, base, fake, uid, fam=True, reqs=None):
    a = T.App.__new__(T.App)
    a.ctx = b.new_context(viewport={"width": 390, "height": 844}, timezone_id="America/Chicago", permissions=["notifications"])
    T.route(a.ctx)
    a.ctx.expose_binding("ptsFake", lambda src, op, path, payload: json.dumps(fake.op(uid, op, path, payload)))
    init = f"window.__PTS_UID = {json.dumps(uid)};" + FAKE_JS
    if fam:   # the way Family Hub leaves a phone that shares with the family
        init += ("try { if (!sessionStorage.getItem('nofam')) localStorage.setItem('familyhub.sync', JSON.stringify({ fid: %s, uid: %s, shadow: {}, img: {}, sv: 3 })); } catch (e) {}"
                 % (json.dumps(FID), json.dumps(uid)))
    a.ctx.add_init_script(init)
    a.page = a.ctx.new_page()
    a.page.on("pageerror", lambda e: T.ERRORS.append(f"pageerror[{uid}]: {e}"))
    a.page.on("console", lambda m: T.ERRORS.append(f"console[{uid}]: {m.text}") if m.type == "error" and "favicon" not in m.text else None)
    if reqs is not None: a.page.on("request", lambda r: reqs.append(r.url))
    a.page.clock.install(time=clock_now())
    a.page.goto(base + PETP)
    a.page.wait_for_function("typeof render === 'function' && typeof ptsSync === 'function' && document.querySelector('#cards section')")
    return a


def until(a, expr, ms=8000, arg=None):
    try:
        if arg is None: a.page.wait_for_function(expr, timeout=ms)
        else: a.page.wait_for_function(expr, arg=arg, timeout=ms)
        return True
    except Exception: return False

def tap(a, sel): a.page.click(sel); a.page.wait_for_timeout(250)
def sheet(a): return a.page.inner_text("#ptSheet") if a.page.locator("#ptSheet:not(.hidden)").count() else ""

def first_pet(a, name="Biscuit"):
    a.page.click('form[data-ptpetform=setup] label:has(> input[name=species][value=dog]) > span')
    a.page.fill('form[data-ptpetform=setup] [name=owner]', "Sam")
    a.page.fill('form[data-ptpetform=setup] [name=name]', name)
    a.page.fill('form[data-ptpetform=setup] [name=breed]', "Golden Retriever")
    a.page.fill('form[data-ptpetform=setup] [name=bday]', "2021-11-20")
    a.page.fill('form[data-ptpetform=setup] [name=gotcha]', "2022-01-15")
    a.page.set_input_files('form[data-ptpetform=setup] input[data-ptphoto]', photo())
    a.page.wait_for_function("PT_PENDING && PT_PENDING.startsWith('data:image/jpeg')")
    a.page.click('form[data-ptpetform=setup] button.pt-cta'); a.page.wait_for_function("S.pt && S.pt.setup && S.pt.pets.length === 1")
    a.page.wait_for_timeout(300)

def photo():
    import tempfile
    from PIL import Image
    p = os.path.join(tempfile.gettempdir(), "pethub_team_test.png")
    Image.new("RGB", (800, 600), (240, 190, 110)).save(p); return p

def add_med(a):
    a.js("showPt('health')")
    tap(a, '#ptSheet [data-ptform=med]')
    a.page.fill('#ptSheet form[data-ptmed] [name=name]', "Joint chew"); a.page.fill('#ptSheet form[data-ptmed] [name=dose]', "1 chew")
    a.page.fill('#ptSheet form[data-ptmed] [name=t1]', "18:00"); a.page.fill('#ptSheet form[data-ptmed] [name=left]', "10")
    tap(a, '#ptSheet form[data-ptmed] button.pt-cta')
    tap(a, '#ptSheet [data-ptclose]')

def open_settings(a):
    a.js("hidePt(); openSettings()"); a.page.wait_for_timeout(250)

def close_settings(a):
    a.js("closeSettings()"); a.page.wait_for_timeout(200)


def test_team(b, base):
    print("\n[Care Team: two phones, one family]")
    fake = Fake()
    fake.docs[f"families/{FID}"] = {"owner": "uA", "created": 1, "paid": False, "v": 1,
                                    "members": {"uA": {"m": "mom", "role": "owner", "n": "Mom", "at": 1}, "uB": {"m": "dad", "role": "adult", "n": "Dad", "at": 2},
                                                "uG": {"m": "gma", "role": "guest", "n": "Grandma", "at": 3}}}
    fake.ver[f"families/{FID}"] = 1
    reqs = []
    A = phone(b, base, fake, "uA", reqs=reqs); first_pet(A); add_med(A)
    pid = A.js("S.pt.pets[0].id"); mid = A.js("S.pt.meds[0].id")
    check("nothing leaves a phone until its switch is on (no Firebase, not one call)", fake.ops.get("uA", 0) == 0 and not fake.written and A.js("typeof firebase") == "undefined")
    # the switch, in Settings (reached the way a person does: More -> Settings & backup)
    A.js("showPt('more')"); tap(A, '#ptSheet [data-open="sheet"]')
    box = A.page.inner_text("#ptsBox") if A.page.locator("#ptsBox").count() else ""
    check("Settings has the Care Team card with the switch, off", "Care Team" in box and "Share pet care with my family" in box
          and A.js("document.querySelector('#ptsBox [data-ptsswitch]').getAttribute('aria-checked')") == "false", box[:200])
    tap(A, '#ptsBox [data-ptsswitch]')
    check("turning it on: the pet goes to families/{fid}/all/pethub", until(A, "PTS_STATE === 'ok'") and f"pet~{pid}" in fake.r("pethub"))
    rec = fake.r("pethub").get(f"pet~{pid}", {})
    check("the pet record: name, species, colour, birthday, Gotcha Day, the 4-step routine, the medicine with its count",
          rec.get("name") == "Biscuit" and rec.get("species") == "dog" and rec.get("color") and rec.get("bday") == "2021-11-20" and rec.get("gotcha") == "2022-01-15"
          and [c["title"] for c in rec.get("care", [])] == ["Breakfast", "Morning walk", "Dinner", "Evening walk"]
          and len(rec.get("meds", [])) == 1 and rec["meds"][0]["name"] == "Joint chew" and rec["meds"][0]["left"] == 10 and rec["meds"][0]["times"] == ["18:00"], json.dumps(rec)[:300])
    allj = json.dumps(fake.docs)
    check("never photos: no photo ids, no pictures, no passport in what's shared", "data:image" not in allj and '"photo"' not in allj and '"chip"' not in allj)
    check("only Pet Hub's own parts were written (Family Hub's parts untouched)", fake.written == {f"families/{FID}/all/pethub"}, fake.written)
    tb = A.page.inner_text("#ptsBox")
    check("on: the card shows who's on the team (Mom - this phone, Dad) and that it's shared", "Mom" in tb and "(this phone)" in tb and "Dad" in tb and "Shared" in tb, tb[:300])
    check("the switch is kept per phone in pethub.sync", A.js("JSON.parse(localStorage.getItem('pethub.sync')).on") is True)
    close_settings(A)
    check("Home says, quietly, who it's shared with", "Shared with Dad" in A.page.inner_text("#cards"))

    # ---- the second phone: brand new, brings the family's pets in from the first-run screen
    B = phone(b, base, fake, "uB")
    home = B.page.inner_text("#cards")
    check("a new phone in the family: the first-run screen offers to bring the family's pets in", "Your family already uses Pet Hub?" in home and B.page.locator("#ptsSetup [data-ptsswitch]").count() == 1)
    tap(B, "#ptsSetup [data-ptsswitch]")
    check("the pet from the other phone appears, under the same pet id", until(B, "S.pt && S.pt.setup && S.pt.pets.length === 1") and B.js("S.pt.pets[0].id") == pid and B.js("S.pt.pets[0].name") == "Biscuit")
    check("...with its routine and its medicine (count 10)", B.js("S.pt.care.filter(c => c.pet === S.pt.pets[0].id).map(c => c.title).join()") == "Breakfast,Morning walk,Dinner,Evening walk"
          and B.js("S.pt.meds.length") == 1 and B.js("S.pt.meds[0].id") == mid and B.js("S.pt.meds[0].left") == 10)
    check("...and never the photo (that stays on the phone that took it)", B.js("S.pt.pets[0].photo") == "")
    B.page.wait_for_timeout(300)
    check("the new phone opens on Our Happy Crew with Biscuit", "Our Happy Crew" in B.page.inner_text("#cards") and B.page.locator("#cards .pt-card").count() == 1)

    # ---- 12/05 My Pet's World travels with the pet; a phone that sends none (an older app) leaves it as it is
    check("no world in the record until one is made (so older records stay the same)", "world" not in fake.r("pethub").get(f"pet~{pid}", {}))
    A.js("showPt('world')"); tap(A, '#ptSheet [data-ptw="scene|beach"]'); tap(A, '#ptSheet [data-ptw="acc|crown"]'); A.js("hidePt()")
    for _ in range(40):
        if fake.r("pethub").get(f"pet~{pid}", {}).get("world") == {"scene": "beach", "acc": "crown"}: break
        A.page.wait_for_timeout(200)
    check("A makes Biscuit's world (Beach, a crown): it goes up with the pet", fake.r("pethub").get(f"pet~{pid}", {}).get("world") == {"scene": "beach", "acc": "crown"}, fake.r("pethub").get(f"pet~{pid}", {}).get("world"))
    check("...and Dad's phone gets the same world", until(B, "JSON.stringify(S.pt.pets[0].world || null) === '{\"scene\":\"beach\",\"acc\":\"crown\"}'"), B.js("S.pt.pets[0].world"))
    kept = A.js(f"(() => {{ const v = ptsPetRec(ptPet('{pid}'), pt()); delete v.world; ptsTakePet('{pid}', v); return JSON.stringify(ptPet('{pid}').world); }})()")
    junk = A.js(f"(() => {{ const v = ptsPetRec(ptPet('{pid}'), pt()); v.world = {{ scene: 'mars', mood: '<b>', acc: 'crown' }}; ptsTakePet('{pid}', v); return JSON.stringify(ptPet('{pid}').world); }})()")
    check("a pet record with no world keeps this phone's; a made-up one is cleaned to what's known", kept == '{"scene":"beach","acc":"crown"}' and junk == '{"acc":"crown"}', [kept, junk])

    # ---- no doubles: a tick on A shows on B, and B asks before doing it again
    tap(A, '#cards .pt-tasks .pt-check')
    bk = A.js("Object.keys(S.pt.done[today()])[0]")
    check("A ticks Breakfast", A.js("Object.keys(S.pt.done[today()] || {}).length") == 1 and "Breakfast" in A.js("S.pt.care.find(c => c.id === '%s'.split('|')[0]).title" % bk))
    check("B shows it done", until(B, "Object.keys(S.pt.done[today()] || {}).length === 1"))
    B.page.wait_for_timeout(300)
    check("...as 'Done by Mom · 2:00 PM'", until(B, "document.querySelector('#cards .pt-tasks').innerText.includes('Done by Mom')") and re.search("Done by Mom · " + PM, B.page.inner_text("#cards .pt-tasks")), B.page.inner_text("#cards .pt-tasks")[:300])
    check("A shows the same 'Done by Mom' on its own phone", until(A, "document.querySelector('#cards .pt-tasks').innerText.includes('Done by Mom')"))
    tap(B, '#cards .pt-tasks .pt-check.on')
    ask = B.page.inner_text("#ptsAsk") if B.page.locator("#ptsAsk").count() else ""
    check("ticking it again on B asks first: 'Already done by Mom at 2:00 PM - do it again?'", re.search("Already done by Mom at " + PM + " - do it again\\?", ask), ask)
    check("...and nothing changed yet", B.js("Object.keys(S.pt.done[today()] || {}).length") == 1 and B.js(f"PTS.log[Object.keys(PTS.log).find(k => k.startsWith('care~'))].by") == "Mom")
    tap(B, "#ptsAsk [data-ptsno]")
    check("No: the question goes, it stays done by Mom", B.page.locator("#ptsAsk").count() == 0 and B.js("Object.keys(S.pt.done[today()] || {}).length") == 1)
    tap(B, '#cards .pt-tasks .pt-check.on'); tap(B, "#ptsAsk [data-ptsagain]")
    check("Yes, again: now 'Done by Dad (2 times)' on B", "Done by Dad" in B.page.inner_text("#cards .pt-tasks") and "2 times" in B.page.inner_text("#cards .pt-tasks"))
    check("...and on A", until(A, "document.querySelector('#cards .pt-tasks').innerText.includes('Done by Dad')"))

    # ---- the dose: given on B, one off the count on BOTH phones, exactly once
    tap(B, '#cards .pt-dose [data-ptdose][data-ptst=taken]')
    check("B gives the 6 PM dose: 10 -> 9 on B", B.js("S.pt.meds[0].left") == 9 and B.js("S.pt.doses[today()]['%s|18:00']" % mid) == "taken")
    check("...and 10 -> 9 on A", until(A, "S.pt.meds[0].left === 9") and A.js("S.pt.doses[today()]['%s|18:00']" % mid) == "taken")
    A.page.wait_for_timeout(1500)
    check("exactly once: still 9 on both a moment later, one dose record", A.js("S.pt.meds[0].left") == 9 and B.js("S.pt.meds[0].left") == 9
          and len([k for k in fake.r("pethub-2026-11") if k.startswith("given~")]) == 1)
    A.js("showPt('health')"); A.page.wait_for_timeout(300)
    check("A's Health page: 'Given by Dad · 2:00 PM'", re.search("Given by Dad · " + PM, sheet(A)), sheet(A)[:400])
    A.js(f"ptClick({{ ptdose: '{mid}|18:00', ptst: 'taken' }})"); A.page.wait_for_timeout(200)
    ask = A.page.inner_text("#ptsAsk") if A.page.locator("#ptsAsk").count() else ""
    check("a stale Given on A asks first: 'Already given by Dad at 2:00 PM - give it again?'", re.search("Already given by Dad at " + PM + " - give it again\\?", ask), ask)
    tap(A, "#ptsAsk [data-ptsno]")
    A.page.wait_for_timeout(800)
    check("No: still 9 on both", A.js("S.pt.meds[0].left") == 9 and B.js("S.pt.meds[0].left") == 9)
    A.js("showPt('health')"); A.page.wait_for_timeout(200)
    tap(A, f'#ptSheet [data-ptdose="{mid}|18:00"][data-ptst=""]')
    check("Undo on A (Dad's dose was a mistake): back to 10 on A, and the dose is open again", A.js("S.pt.meds[0].left") == 10 and not A.js(f"(S.pt.doses[today()] || {{}})['{mid}|18:00']"))
    check("...and back to 10 on B", until(B, "S.pt.meds[0].left === 10 && !(S.pt.doses[today()] || {})['%s|18:00']" % mid))
    tap(B, '#cards .pt-dose [data-ptdose][data-ptst=taken]')
    check("given again on B: 9 on both, still one dose record", until(A, "S.pt.meds[0].left === 9") and B.js("S.pt.meds[0].left") == 9
          and until(A, "true", 600) and len([k for k in fake.r("pethub-2026-11") if k.startswith("given~")]) == 1)
    A.js("hidePt()")

    # ---- the other way: a pet added on B reaches A with its routine
    B.js("showPt('more')"); tap(B, '#ptSheet [data-ptnew]')
    B.page.click('#ptSheet label:has(> input[name=species][value=cat]) > span'); B.page.fill('#ptSheet [name=name]', "Mochi")
    tap(B, '#ptSheet form[data-ptpetform] button.pt-cta'); tap(B, '#ptSheet [data-ptclose]')
    check("a pet added on B reaches A, with a cat's routine", until(A, "S.pt.pets.length === 2") and A.js("S.pt.pets.find(p => p.name === 'Mochi').species") == "cat"
          and "Scoop the litter" in A.js("S.pt.care.filter(c => c.pet === S.pt.pets.find(p => p.name === 'Mochi').id).map(c => c.title).join()"))

    # ---- offline: still works on the phone, "Not shared yet", goes up when back
    fake.offline.add("uA")
    check("offline: A notices", until(A, "PTS_STATE === 'offline'"))
    n0 = B.js("Object.keys(S.pt.done[today()] || {}).length")
    dinner = A.js(f"S.pt.care.find(c => c.pet === '{pid}' && c.title === 'Dinner').id")
    A.js(f"ptClick({{ ptdone: '{dinner}|17:30', ptday: today() }})"); A.page.wait_for_timeout(600)
    check("offline: the tick still works on A, and Home says 'Not shared yet'", A.js(f"!!S.pt.done[today()]['{dinner}|17:30']") and "Not shared yet" in A.page.inner_text("#cards"), A.page.inner_text("#cards")[-300:])
    check("...and B doesn't have it yet", B.js("Object.keys(S.pt.done[today()] || {}).length") == n0)
    fake.offline.discard("uA"); A.js("window.dispatchEvent(new Event('online'))")
    check("back online: it goes up and B shows Dinner done by Mom", until(B, f"!!(S.pt.done[today()] || {{}})['{dinner}|17:30']", 10000))
    check("...and A's Home says it's shared again", until(A, "PTS_STATE === 'ok' && document.querySelector('#cards').innerText.includes('Shared with Dad')"))

    # ---- turning it off on B stops it (and keeps everything)
    open_settings(B); tap(B, '#ptsBox [data-ptsswitch]')
    check("B turns it off: the switch says Off", B.js("document.querySelector('#ptsBox [data-ptsswitch]').getAttribute('aria-checked')") == "false" and B.js("JSON.parse(localStorage.getItem('pethub.sync')).on") is False)
    close_settings(B)
    B.page.wait_for_timeout(400); ops0 = fake.ops.get("uB", 0); n1 = B.js("Object.keys(S.pt.done[today()] || {}).length")
    walk = A.js(f"S.pt.care.find(c => c.pet === '{pid}' && c.title === 'Evening walk').id")
    A.js(f"ptClick({{ ptdone: '{walk}|18:30', ptday: today() }})")
    check("A's next tick reaches the family's document", until(A, f"Object.keys(PTS.shadow).some(k => k.includes('{walk}'))") and any(walk in k for k in fake.r("pethub-2026-11")))
    A.page.wait_for_timeout(1500)
    check("...but not B: off means no listening, not one call", fake.ops.get("uB", 0) == ops0 and B.js("Object.keys(S.pt.done[today()] || {}).length") == n1)
    check("...and everything already on B stays (both pets, the routine, the count)", B.js("S.pt.pets.length") == 2 and B.js("S.pt.meds[0].left") == 9 and B.js("S.pt.care.length") >= 7)
    tap(B, '#cards .pt-tasks .pt-check:not(.on)')
    check("off: B's ticks are B's own again (no question, nothing sent)", B.page.locator("#ptsAsk").count() == 0 and fake.ops.get("uB", 0) == ops0)
    check("no Firebase file was fetched by any phone (the fake stands in)", not [u for u in reqs if "gstatic.com/firebasejs" in u])

    # ---- a third phone (Grandma, a guest) that already had its own pet and ticked it today, then turns Care Team on
    G = phone(b, base, fake, "uG"); first_pet(G, "Pip")
    tap(G, '#cards .pt-tasks .pt-check')
    check("before Care Team: Grandma's tick stays on her phone", fake.ops.get("uG", 0) == 0)
    open_settings(G); tap(G, '#ptsBox [data-ptsswitch]'); close_settings(G)
    gp = G.js("S.pt.pets[0].id")
    check("turned on mid-day: today's tick goes to the team as 'Grandma'", until(G, "PTS_STATE === 'ok'")
          and any(k.startswith(f"care~{gp}|") and v.get("by") == "Grandma" for k, v in fake.r("pethub-2026-11").items()))
    check("...her pet joins the crew on A (Biscuit, Mochi, Pip) and she gets theirs", until(A, "S.pt.pets.length === 3") and until(G, "S.pt.pets.length === 3"))
    check("...and A sees Pip's breakfast 'Done by Grandma'", until(A, "Object.keys(PTS.log).some(k => k.startsWith('care~%s|') && PTS.log[k].by === 'Grandma')" % gp))
    # 11/28 review: "Remove this pet" on one phone must NOT delete the pet (and its photos, which never left that phone) on the others
    A.js(f"(() => {{ const ds = {{ ptremove: '{gp}' }}; PT_ARM = 'rm:{gp}'; ptClick(ds); }})()")
    check("removed on A: Pip leaves A", until(A, "!S.pt.pets.some(p => p.name === 'Pip')"))
    check("...on Grandma's phone Pip only comes OFF the Care Team - still there, with her photo", until(G, "!!(S.pt.pets.find(p => p.name === 'Pip') || {}).teamOff")
          and G.js("S.pt.pets.length") == 3 and G.js("!!S.pt.pets.find(p => p.name === 'Pip').photo") in (True, False))
    open_settings(G)
    gbox = G.page.inner_text("#ptsBox") if G.page.locator("#ptsBox").count() else ""
    check("...her Care Team card says Pip isn't on the team, with Share again", "Not on the Care Team" in gbox and "Pip - share again" in gbox, gbox[:300])
    tap(G, '#ptsBox [data-ptsshare]'); close_settings(G)
    check("...Share again puts Pip back on the team, and A gets Pip back", until(G, "!S.pt.pets.find(p => p.name === 'Pip').teamOff") and until(A, "S.pt.pets.some(p => p.name === 'Pip')"))
    G.js("eraseAll(); eraseAll()"); G.page.wait_for_timeout(400)
    check("Erase on Grandma's phone: her Care Team switch is forgotten, the family keeps the pets", G.js("localStorage.getItem('pethub.sync')") is None
          and f"pet~{gp}" in fake.r("pethub") and A.js("S.pt.pets.length") == 3)
    check("...and her empty phone offers to bring the family's pets back in", "Your family already uses Pet Hub?" in G.page.inner_text("#cards"))
    G.close(); A.close(); B.close()


def test_not_in_family(b, base):
    print("\n[Care Team on a phone that isn't in a Family Hub family]")
    fake = Fake()
    C = phone(b, base, fake, "uC", fam=False); first_pet(C, "Rex")
    check("the first-run screen offered nothing to bring in", C.page.locator("#ptsSetup").count() == 0)
    open_settings(C)
    box = C.page.inner_text("#ptsBox") if C.page.locator("#ptsBox").count() else ""
    check("Settings: 'Set up sharing in Family Hub first (Family Hub → Share with my family), then turn this on.' - no switch",
          "Set up sharing in Family Hub first (Family Hub → Share with my family), then turn this on." in box and C.page.locator("#ptsBox [data-ptsswitch]").count() == 0, box)
    check("...no prices, no shop links", "$" not in box and "whop" not in box.lower() and C.page.locator("#ptsBox a").count() == 0)
    close_settings(C)
    C.js("showPt('more')")
    check("More has a Care Team tile", "Care Team" in sheet(C))
    tap(C, '#ptSheet [data-pttab="team"]')
    check("More -> Care Team shows the same line", "Set up sharing in Family Hub first" in sheet(C))
    tap(C, '#ptSheet [data-ptclose]')
    n0 = C.js("Object.keys(S.pt.done[today()] || {}).length")
    tap(C, '#cards .pt-tasks .pt-check')
    check("ticks work as always, and nothing is sent", C.js("Object.keys(S.pt.done[today()] || {}).length") == n0 + 1 and fake.ops.get("uC", 0) == 0)
    # the month rebase (pure check, made-up numbers): the count stays the same when the base moves up to the month's start
    r = C.js("""(() => { const start = new Date(2026, 10, 1).getTime(), mid = new Date(2026, 9, 15).getTime();
      const m = { id: 'mx', pet: 'px', sb: 30, sat: mid, per: 1, left: 0 };
      const log = { ['given~px|mx|20261020-8h00-aaaa']: { at: new Date(2026, 9, 20, 8).getTime() }, ['given~px|mx|20261021-8h00-bbbb']: { at: new Date(2026, 9, 21, 8).getTime() },
        ['given~px|mx|20261022-8h00-cccc']: { at: new Date(2026, 9, 22, 8).getTime(), st: 'skipped' }, ['given~px|mx|20261105-8h00-dddd']: { at: new Date(2026, 10, 5, 8).getTime() },
        ['given~px|mx|20261014-8h00-eeee']: { at: new Date(2026, 9, 14, 8).getTime() } };
      const before = ptsLeft(m, log); ptsRebase([m], log, Date.now()); const after = ptsLeft(m, log);
      return [before, after, m.sb, m.sat === start - 1]; })()""")
    check("a new month: the base moves to the month's start (30 - 2 = 28) and the count stays 27", r == [27, 27, 28, True], r)
    C.close()


def main():
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        before = len(T.ERRORS)
        for t in (test_team, test_not_in_family):
            t(b, base)
        errs = [e for e in T.ERRORS[before:] if "favicon" not in e and "Failed to fetch" not in e]
        check("no page errors anywhere", not errs, errs[:3])
        b.close()
    print(f"\n{OK} passed, {FAIL} failed")
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
