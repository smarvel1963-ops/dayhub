"""
SAVE AS: test_ai_google_events.py   LOCATION: C:/MarvelApps/dayhub/tests/test_ai_google_events.py

v2.20 "LET THE AI HELPER SEE MY GOOGLE EVENTS" (Scott 12/15 "Yes, add it"): the AI helper gets a person's Google events only with their own tick, off until then.
Drives the real Hubs against the pretend Google of test_my_hubs_calendar.py and a pretend AI relay that keeps every word it is sent. NOTHING real is called.

Covers: Ask, Top 3 and Plan this day before and after the tick; the lines MADE from a Google event (overlaps, outdoor weather); the tick in Settings and Ask being one
and the same; gone with Stop showing them, Disconnect, Erase and another phone's backup; a child's phone; what the backup and the backup file hold; a Top 3 picked
while Google events showed; every Hub; only Day Hub looking a year ahead for birthdays; the 13 privacy pages saying the same.

RUN:   python tests/test_ai_google_events.py     (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import glob, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
import test_my_hubs_calendar as C
from playwright.sync_api import sync_playwright
check = C.check
SECRET, SPOT, HIKE, BDAY = "Oncology consult", "Room 12 Elm Clinic", "Hike at the lake with Pat", "Grandma Rose birthday"
WORDS = (SECRET, SPOT, HIKE)

RELAY = """() => { window.__ai = []; window.__f0 = window.__f0 || window.fetch; window.fetch = (u, o) => { if (!String(u).startsWith(AI_URL)) return window.__f0(u, o);
    const b = JSON.parse(o.body); window.__ai.push(b); const text = b.task === 'top3' ? JSON.stringify({ top: [{ title: 'Get ready for the 2:30', why: 'today' }] }) : b.task === 'xtrip_day' ? JSON.stringify({ steps: [{ t: '9 AM', what: 'Beach' }] }) : 'ok';
    return Promise.resolve(new Response(JSON.stringify({ text, left: 40 }), { status: 200 })); }; localStorage.setItem('dayhub.aipass', 'test-pass'); }"""
def sent(a): return a.js("JSON.stringify(window.__ai)")
def ask(a, q="What is tomorrow like?"): a.page.evaluate("async q => { window.__ai = []; await askDayHub(q); const x = document.querySelector('#askSheet [data-askclose]'); if (x) x.click(); }", q); return sent(a)
def top3(a): a.page.evaluate("async () => { window.__ai = []; await top3Pick(true); }"); return sent(a)
def has(s): return [w for w in WORDS if w in s]
def own(G, i, title, day, start=None, end=None, where=""):
    e = {"id": i, "status": "confirmed", "summary": title, "start": {"dateTime": f"{day}T{start}:00-05:00"} if start else {"date": day}, "end": {"dateTime": f"{day}T{end}:00-05:00"} if start else {"date": day}}
    if where: e["location"] = where
    G.main["events"][i] = e
def google():
    G = C.Google(); own(G, "g1", SECRET, "2026-10-01", "14:30", "15:30", SPOT); own(G, "g2", HIKE, "2026-10-02", "10:00", "11:00"); own(G, "g3", BDAY, "2027-03-03"); return G
def showing(b, base, hub="day", pro=C.PRO, first="0", G=None):
    """A phone with Google connected, its events showing here, the AI helper on and its own 3 PM today that overlaps the Google one."""
    G = G or google(); a = C.phone(b, base, G, hub, pro=pro); a.js(first); a.page.evaluate(RELAY); C.connect(a); C.tap(a, "[data-gread]"); a.page.wait_for_timeout(150)
    a.js("S.events.push({id:'e9',day:today(),time:'15:00',title:'Call the bank',rep:'none'}); save(); render(); 0"); return a, G
def tick(a, where="#aiCalBox"): a.js("openSettings(); 0"); a.page.click(f"{where} [data-aical]"); a.page.wait_for_timeout(80)
def data(a): return a.js("JSON.stringify(backupData())")


def t_off_on(b, base):
    print("\n[1. Off until ticked: Ask, Top 3, and the lines made from an event]")
    a, G = showing(b, base)
    check("their Google events show on the day", SECRET in a.js("JSON.stringify(dayItems(today()))") and HIKE in a.js("JSON.stringify(dayItems(addDays(today(), 1)))"))
    check("the screen still says the two overlap", a.js(f"pulseItems().some(x => x.text.includes('{SECRET}') && /overlaps/.test(x.text))"), a.js("pulseItems().map(x => x.text)"))
    s = ask(a); check("Ask sends their own plans", "Call the bank" in s and "Vet" in s, s[:400])
    check("...and not one word of a Google event, the overlap line included", not has(s) and "overlaps" not in s, (has(s), s[:900]))
    check("...but tells the AI the list isn't complete, so it can't say 'you're free'", "Google Calendar events show on the screen too, but they are not in this list" in s)
    check("...and the screen is as it was afterwards", SECRET in a.js("JSON.stringify(dayItems(today()))") and not a.js("G_QUIET"))
    s = top3(a); check("Top 3 sends none of it either", '"task":"top3"' in s and "Call the bank" in s and not has(s), (has(s), s[:500]))
    a.js("openSettings(); 0"); bx = a.page.inner_text("#aiCalBox")
    check("Settings offers the tick, off, and says what goes", "Let the AI helper see my Google events" in bx and "titles, times and places" in bx and "two weeks" in bx and not a.page.is_checked("#aiCalBox [data-aical]"), bx)
    tick(a); check("ticked: it is kept, and says so", a.js("S.aiCal") is True and "can see your Google events" in C.toast(a), C.toast(a))
    s = ask(a); check("Ask now gets title, time and place", set(has(s)) == set(WORDS) and "2:30" in s and "not in this list" not in s, (has(s), s[:900]))
    s = top3(a); check("so does Top 3", SECRET in s)
    C.reopen(a, b, base, G); a.page.evaluate(RELAY); check("still ticked after closing the app", SECRET in ask(a))
    tick(a); s = ask(a); check("unticked: none of it again", not has(s) and a.js("S.aiCal === undefined") and "stay off the AI" in C.toast(a), (has(s), C.toast(a)))
    a.js("closeSettings(); showAsk(); 0"); a.page.wait_for_timeout(80)
    check("Ask shows the same tick, off", a.page.locator("#askSheet [data-aical]").count() == 1 and not a.page.is_checked("#askSheet [data-aical]"))
    a.page.click("#askSheet [data-aical]"); a.page.wait_for_timeout(60); a.js("document.querySelector('[data-askclose]').click(); openSettings(); 0")
    check("ticking it there ticks it in Settings", a.js("S.aiCal") is True and a.page.is_checked("#aiCalBox [data-aical]"))
    a.close()

def t_gone(b, base):
    print("\n[2. The tick goes when the events go]")
    a, G = showing(b, base); tick(a); top3(a); check("a Top 3 was picked while they showed", a.js("S.top3.g") is True and a.js("S.top3.items.length") == 1)
    a.js("S.remind.fired['g:g1:2026-10-01'] = 5; S.remind.fired['ev:e9:2026-10-01'] = 5; 0")
    C.tap(a, '[data-gread="0"]'); check("Stop showing them: events, tick, that Top 3 and the alert mark are gone", a.js("S.gcal.events.length === 0 && S.aiCal === undefined && !S.top3.g && !('g:g1:2026-10-01' in S.remind.fired) && 'ev:e9:2026-10-01' in S.remind.fired"), a.js("[S.aiCal, S.top3, S.remind.fired]"))
    check("...and the tick isn't offered any more", a.page.inner_text("#aiCalBox").strip() == "", a.page.inner_text("#aiCalBox"))
    C.tap(a, '[data-gread="1"]'); a.page.wait_for_timeout(120); check("shown again: the tick is back, off", a.js("S.gcal.events.length") == 3 and not a.page.is_checked("#aiCalBox [data-aical]") and not has(ask(a)))
    tick(a); C.tap(a, "[data-gdisc]"); check("Disconnect takes it too", a.js("S.aiCal === undefined && S.gcal.events.length === 0") and not has(ask(a))); a.close()

def t_backup(b, base):
    print("\n[3. Nothing of Google's in the backup]")
    a, G = showing(b, base); a.page.evaluate("async () => { const f = window.fetch; window.fetch = () => Promise.reject(new Error('down')); await top3Pick(true); window.fetch = f; }")
    check("the quick Top 3 names the Google event on the screen", SECRET in a.js("JSON.stringify(S.top3)"), a.js("S.top3"))
    a.js("S.remind.fired['g:g1:2026-10-01'] = 5; S.remind.handed = { 'g:g1:2026-10-01': 9, 'ev:e9:2026-10-01': 9 }; S.todos.push({id:'t1',title:'Buy stamps'}); saveLocal(); 0")
    d = data(a); check("the backup has the person's own things and no Google event", "Buy stamps" in d and "Call the bank" in d and not has(d) and "g:g1" not in d and '"gcal"' not in d and "ev:e9:2026-10-01" in d, has(d))
    check("...and making it changed nothing on the phone", SECRET in a.js("JSON.stringify(S.top3)") and a.js("S.gcal.events.length") == 3 and a.js("'g:g1:2026-10-01' in S.remind.handed"))
    a.js("delete S.top3.g; 0"); check("a Top 3 picked before this version is left out too", not has(data(a)))
    with a.page.expect_download() as dl: a.js("exportData(); 0")
    f = open(dl.value.path(), encoding="utf8").read(); check("the backup file: the same", "Buy stamps" in f and not has(f), has(f))
    a.js("S.top3.g = true; S.aiCal = true; saveLocal(); 0"); cloud = json.loads(f); cloud["data"]["aiCal"] = False
    a.page.evaluate("c => { restoreFrom(c, true); }", cloud); a.page.wait_for_timeout(80)
    check("a backup coming in: this phone's own tick and today's Top 3 stay", a.js("S.aiCal") is True and SECRET in a.js("JSON.stringify(S.top3)"), a.js("[S.aiCal, S.top3]"))
    a.js("delete S.aiCal; 0"); cloud["data"]["aiCal"] = True; a.page.evaluate("c => { restoreFrom(c, true); }", cloud)
    check("another phone's tick is never taken over", a.js("S.aiCal === undefined") and not a.js("aiSeesCal()")); a.close()
    a = C.phone(b, base, C.Google()); a.js("S.top3 = { day: today(), ai: false, items: [{ id: 'x1', title: 'Pay rent', why: '', done: true }] }; saveLocal(); 0")
    check("someone who never connected Google keeps their Top 3 in the backup", "Pay rent" in data(a)); a.close()

def t_hubs(b, base):
    print("\n[4. Every Hub: the same gate]")
    P = {"home": T.HOMEP, "money": T.MONEYP, "cruise": T.CRUISE, "universe": T.UNIP, "family": T.FAMILYP}
    P.update({"trip": T.TRIP, "auto": T.AUTOP, "health": T.HEALTHP, "pet": "/../pethub/", "cooking": "/../cookinghub/", "job": "/../jobhub/", "collection": "/../collectionhub/"})
    print("   Hubs:", ", ".join(P)); C.PATH.update(P); pro = C.PRO.replace("'dayhub.pro'", "PRO_KEY")
    for hub in P:
        G = google(); a = C.phone(b, base, G, hub, pro=pro, seed=False); a.js(C.PRO); a.js("S.name = 'Sam'; S.seenVersion = VERSION; saveLocal(); 0"); a.page.evaluate(RELAY)
        hand = "async s => { S.gcal.connected = true; S.gcal.read = true; S.gcal.scopes = s; GTOKEN = 'tok:' + s.join(' '); GTOKEN_EXP = Date.now() + 3e6; GCANS = s; await gcalFetch(true); await gcalDates(true); }"
        a.page.evaluate(hand, [C.SEND, C.LIST, C.READ]); kid = a.js("typeof aiKid === 'function' && aiKid()"); s = ask(a)
        ok = a.js("S.gcal.events.length") == 3 and '"task":"ask"' in s and not has(s); a.js("S.aiCal = true; 0"); s2 = ask(a)
        check(f"{hub}: nothing without the tick, all of it with it" + (" (a child's phone: never)" if kid else ""), ok and (not has(s2) if kid else set(has(s2)) == set(WORDS)), (a.js("S.gcal.events.length"), has(s), has(s2), s[:200]))
        check(f"{hub}: doesn't look a year ahead for birthdays it can't show", a.js("(S.gcal.dates || []).length") == 0 and not [x for x in G.hits("primary") if "2027" in json.dumps(x)], a.js("S.gcal.dates")); a.close()
    a, G = showing(b, base); check("Day Hub still finds the birthday", "Grandma Rose" in a.js("JSON.stringify(S.gcal.dates)"), a.js("S.gcal.dates")); a.close()

def t_trip(b, base):
    print("\n[5. Plan this day, and a child in Family Hub]")
    G = google(); a = C.phone(b, base, G, "cruise", pro=C.PRO.replace("'dayhub.pro'", "PRO_KEY"), seed=False); a.page.evaluate(RELAY)
    a.js("S.trips = [{ id: 't1', type: 'cruise', name: 'Alaska', start: '2026-09-30', end: '2026-10-06', ports: [] }]; S.gcal.connected = true; S.gcal.read = true; 0")
    a.page.evaluate("async s => { S.gcal.scopes = s; GTOKEN = 'tok:' + s.join(' '); GTOKEN_EXP = Date.now() + 3e6; GCANS = s; await gcalFetch(true); await hxLoad(); }", [C.SEND, C.LIST, C.READ]); a.page.wait_for_function("typeof hxRun === 'function'")
    run = "async () => { window.__ai = []; await hxRun('trip.day', 't1|2026-10-01'); }"
    a.page.evaluate(run); s = sent(a); check("Plan this day: no Google event without the tick", "xtrip_day" in s and not has(s), s[:500])
    a.js("S.aiCal = true; 0"); a.page.evaluate(run); s = sent(a); check("...and planned around with it (the title, never the place)", SECRET in s and SPOT not in s, s[:500]); a.close()
    a = C.phone(b, base, google(), "family", seed=False); a.page.evaluate(RELAY)
    a.js("S.fh = { ...S.fh, setup: true, me: 'kid1', members: [{ id: 'own1', name: 'Sam', role: 'owner' }, { id: 'kid1', name: 'Mia', role: 'child' }] }; S.gcal = { ...S.gcal, connected: true, read: true, scopes: [READ], events: [{ id: 'q', title: 'Secret', day: today(), time: '10:00' }] }; S.aiCal = true; 0".replace("READ", json.dumps(C.READ)))
    kid = a.js("[aiKid(), aiOn(), aiSeesCal(), aiCalHtml(), aiContext().includes('Secret')]"); a.js("S.fh.me = 'own1'; 0"); grown = a.js("[aiKid(), aiSeesCal(), aiCalHtml().includes('data-aical'), aiContext().includes('Secret')]")
    check("a child's phone: no tick to find, and never sent", kid == [True, True, False, "", False], kid)
    check("...the grown-up on that phone: their own tick works", grown == [False, True, True, True], grown); a.close()

def t_pages(b, base):
    print("\n[6. The privacy pages say it]")
    root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); hubs = [h for h in ("dayhub autohub collectionhub cookinghub cruisehub familyhub healthhub homehub hubuniverse jobhub moneyhub pethub triphub").split() if os.path.exists(f"{root}/{h}/privacy.html")]
    for h in hubs:
        s = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", open(f"{root}/{h}/privacy.html", encoding="utf8").read()))
        check(f"{h}", s.count("Let the AI helper see my Google events (off unless you turn it on)") == 2 and "are sent too. " not in s and "never in your backup" in s and "Google Workspace APIs" in s and "two weeks ahead" in s and ("a year ahead" in s) == (h == "dayhub") and "updated December 15, 2026" in s and "Limited Use" in s)
    a = C.phone(b, base, C.Google()); n = a.page.evaluate("async () => (await (await fetch('version.json')).json())"); check("version and What's New", n["version"] == "2.20" == a.js("VERSION") and len(n["notes"]["2.20"]) == 2); a.close()


GROUPS = {"offon": t_off_on, "gone": t_gone, "backup": t_backup, "hubs": t_hubs, "trip": t_trip, "pages": t_pages}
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
    print(f"\n{C.OK} passed, {C.FAIL} failed"); return 1 if C.FAIL else 0


if __name__ == "__main__":
    sys.exit(main())
