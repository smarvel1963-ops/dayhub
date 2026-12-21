"""
SAVE AS: test_jobdone.py   LOCATION: C:/MarvelApps/dayhub/tests/test_jobdone.py

JOB HUB, DONE FOR YOU: THE JOB SEARCH (12/21, jobdone.js) on a phone-size screen. Made-up people, jobs and AI answers; the site is the small
server of test_jobplan.py, so nothing leaves this PC and no real AI is asked. Checks:
 1 Off until it's turned on; what the switch says. 2 On: one card, one letter, what the AI is sent, Look, Not for me + Undo, Keep it.
 3 Without the AI, and when the AI fails: the letter from the resume, and honest words. 4 The limits: one a day, 30 a month, credits counted.
 5 The next days: a letter not opened waits, an old list is not news. 6 The morning alert tapped. 7 Two windows. 8 Odd cases: no resume,
 full Cover Letters, hidden, deleted, erased, damaged records, the free month over. 9 The old page, small screens, big letters.

RUN:   python tests/test_jobdone.py          (from C:/MarvelApps/dayhub, with jobhub beside it)   Exit 0 = all passed.
       python tests/test_jobdone.py 2 4      only those parts      SHOTS=<folder> also saves pictures of the new screens there.
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
import test_job as J
import test_jobplan as P
from playwright.sync_api import sync_playwright
try: sys.stdout.reconfigure(encoding="utf-8")
except Exception: pass

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}", flush=True)
    else: FAIL += 1; print(f"  FAIL  {name}  {str(extra)[:900]}", flush=True)

pane, no_sideways, phone, fresh, shot = J.pane, J.no_sideways, P.phone, P.fresh, P.shot
BODY = "I run dispatch for ShipCo and lead a team of 12.\n\nI cut delivery delays 18% in one year."
OWN = "localStorage.setItem('dayhub.aipass', 'made-up-pass')"
CRED = "setCredits({ buyer: 'sam@example.com', left: %s, checked: Date.now() })"
BUSY = "jh().dfy.card && JH_KITBUSY[jh().dfy.card.id]"

class Relay:
    """A made-up AI relay. fail: the error it answers; down: no connection; hold: the answer waits for release()."""
    def __init__(s, a, text=BODY, credits=None, fail="", down=False, hold=False, raw=None):
        s.a, s.text, s.credits, s.fail, s.down, s.hold, s.raw, s.asked, s.held = a, text, credits, fail, down, hold, raw, [], []
        a.ctx.unroute("**/macros/s/**"); a.ctx.route("**/macros/s/**", s.h)
    def h(s, r):
        b = json.loads(r.request.post_data or "{}"); t = str(b.get("task"))
        if not t.startswith("xjob_"): return r.fulfill(json={"valid": True, "status": "active"})
        s.asked.append(b)
        if s.hold: s.held.append(r); return
        s.answer(r)
    def answer(s, r):
        if s.down: return r.abort()
        if s.fail: return r.fulfill(json={"error": s.fail})
        o = {"text": s.raw if s.raw is not None else json.dumps({"text": s.text}), "used": 0}
        if s.credits is not None: s.credits -= 1; o.update(used=1, credits_left=s.credits)
        r.fulfill(json=o)
    def release(s):
        s.hold = False
        for r in s.held: s.answer(r)
        s.held = []

def D(a): return a.js("jh().dfy")
def home(a): return a.js("(() => { const l = [...document.querySelectorAll('[data-jdspot]')], e = l.filter(x => x.offsetParent !== null).pop() || l[0]; return e ? e.innerText : ''; })()")
def toast(a): return a.js("document.getElementById('toast').innerText")
def click(a, sel):
    a.js("s => { const e = [...document.querySelectorAll(s)].filter(x => x.offsetParent !== null).pop(); if (!e) throw new Error('not on the screen: ' + s); e.click(); }", sel)
    a.page.wait_for_timeout(200)
def on(a, ai=None, wait=True, **k):
    """Turns the switch on the way a person does, on Smart Alerts. ai: OWN, or CRED % n, or None (no AI on this phone)."""
    if ai: a.js(ai)
    R = Relay(a, **k); a.js("jhClick({ jhtab: 'alerts', jhroot: '1' })"); a.page.wait_for_timeout(250); click(a, "[data-jhdsw]")
    if wait: checked(a)
    return R
def checked(a, ms=20000):
    a.page.wait_for_function("jh().dfy.day === today() && !JD_RUN", timeout=ms); a.page.wait_for_timeout(200)
def writing(a): a.page.wait_for_function(BUSY, timeout=20000); a.page.wait_for_timeout(300)
def wide(a): return a.js("(() => { const c = [...document.querySelectorAll('.jd-card')].filter(e => e.offsetParent !== null).pop(); return !c || [...c.children].filter(e => e.tagName !== 'SMALL').every(e => e.getBoundingClientRect().width > c.getBoundingClientRect().width - 50); })()")   # the card's lines use its whole width
def shut(a): a.js("JH_OPEN && hideJh(true); render()"); a.page.wait_for_timeout(200)
def nextday(a, site, day, rows=None, made=True, hour="08"):
    """The app stays open, the phone's clock moves to another morning, and the site has that morning's list (made=False: still the old one)."""
    if made: site.feed = {**P.NEW, "made": f"{day}T10:00Z", "m": rows if rows is not None else P.NEW["m"]}
    a.page.clock.set_system_time(f"{day}T{hour}:00:00-05:00"); a.js("render()")
def job(id_, t, co, d, loc="Little Rock, AR", st="AR"):
    return J.row(id_, t, co, loc, st, 0, 80000, 95000, d, "Greenhouse", ["excel", "logistics", "scheduling"], 5, "Logistics", "Full-time") + ["v15hk"]


def part1(b, site):
    print("\n[1. Off until it's turned on]")
    fresh(site); a = phone(b, site); a.js(OWN); R = Relay(a); a.js("render()"); a.page.wait_for_timeout(1500)
    check("off to begin with: no card, no letter, nothing asked of the AI", D(a)["on"] is False and home(a) == "" and not a.js("S.jh.letters.length") and not R.asked, [D(a), home(a), R.asked])
    a.js("jhClick({ jhtab: 'alerts', jhroot: '1' })"); a.page.wait_for_timeout(300); t = pane(a)
    check("the switch is on Smart Alerts, off", "Done For You: Job Search" in t and not a.js("document.querySelector('[data-jhdsw]').checked"), t[:900])
    check("...and says what it reads, what the AI never gets, the most it can use, and that it never sends", all(w in t for w in ("It reads the new jobs and your resume", "never your name, contact lines or current pay", "1 AI credit a day, 30 in a month", "Then it stops and says so", "never sends anything and never applies for you")), t)
    shot(a, "1_switch_off", ".jd-sw")
    a.js("jhClick({ jhtab: 'more', jhroot: '1' })"); a.page.wait_for_timeout(200); check("it's in More, too", "Done For You" in pane(a) and "Off until you turn it on" in pane(a)); shot(a, "2_more", '#jhSheet [data-jhtab="done"]')
    click(a, '#jhSheet [data-jhtab="done"]'); t = pane(a); check("its own page has the same switch, and no letter yet", "Done For You: Job Search" in t and "Your letter for this job" not in t and "Nothing waiting" not in t, t)
    a.js("localStorage.removeItem('dayhub.aipass'); showJh()"); check("no AI on this phone: it says the letter comes from the resume and uses nothing", "nothing is used" in pane(a) and "credit" not in pane(a), pane(a))
    a.close()


def part2(b, site):
    print("\n[2. On: one card, one letter]")
    fresh(site); a = phone(b, site); a.js("S.jh.me.curPay = 81234; save()"); R = on(a, OWN, wait=False, hold=True); check("turned on: it says it's checking", "Checking today's jobs now" in toast(a), toast(a))
    writing(a); d, t = D(a), home(a)
    check("while it writes: the card says so, and a letter from the resume is already there", "is being written now" in t and a.js("S.jh.letters.length") == 1 and "Led a team of 12 dispatchers" in a.js("S.jh.letters[0].text") and not a.js("S.jh.letters[0].ai"), [t, a.js("S.jh.letters")])
    check("counted before the answer comes, so a closed app can't lose the count", d["c"] == 1 and d["m"] == "2026-10", d); shot(a, "3_alerts_writing", ".jd-card")
    R.release(); checked(a); d, t, C = D(a), home(a), D(a)["card"]
    check("one card: Done for you, this morning, how many fit, ready to read", re.search(r"Done for you\s+Job search, this morning\. \d new jobs? fits? you\. A letter for the best one is ready to read\.", t, re.I) and "Look" in t and "Not for me" in t, t)
    best = a.js("jhMatches(0, true)[0].id"); check("it's the best match, with its name and score", C["id"] == best and C["t"] in t and f"{C['s']}% match" in t, [best, C, t])
    check("the number is the number of new jobs at 75% or better", C["n"] == a.js("jhMatches(0, true).filter(j => jhScore(j) >= JM_STRONG && j.d >= addDays(today(), -7)).length"), C)
    check("it never says sent, applied or finished: it says ready", not re.search(r"\b(sent|applied|finished)\b", t, re.I), t)
    L = a.js("S.jh.letters[0]"); check("the letter: the AI's words, the greeting and the name added on the phone, marked as Done for you's", L["ai"] and L["dfy"] and L["text"].startswith("Dear Hiring Manager,\n\nI run dispatch for ShipCo") and "Sincerely,\nSam Rivers" in L["text"] and a.js("S.jh.letters.length") == 1, L)
    sent = json.dumps(R.asked); check("asked once, with the job and the resume", len(R.asked) == 1 and R.asked[0]["task"] == "xjob_cover" and "Dispatch Supervisor" in sent and C["t"] in sent, sent[:700])
    check("never the name, email, phone or current pay", not [w for w in ("Sam Rivers", "sam@example", "501-555", "81234", "curPay") if w in sent], sent)
    check("no job was saved by itself", not a.js("Object.keys(S.jh.jobs).length"))
    shut(a); check("the same card on Home", "ready to read" in home(a) and a.js("[...document.querySelectorAll('[data-jdspot]')].some(e => e.offsetParent !== null && e.innerText.length > 40)"), home(a)); shot(a, "4_home_card", ".jd-card"); shot(a, "4b_home_top", ".topbar, header, #hero")
    a.js("render(); render()"); a.page.wait_for_timeout(1500); check("drawn again and again: still one letter, one question", len(R.asked) == 1 and a.js("S.jh.letters.length") == 1)
    click(a, "[data-jhdlook]"); t = pane(a)
    check("Look: the letter in full, that it's from the resume only, and that nothing is sent", a.js("JH_TAB") == "done" and "I cut delivery delays 18% in one year." in t and "Written with AI from your resume only" in t and "Nothing is sent until you send it" in t, t[:900]); shot(a, "5_look_top"); shot(a, "6_look_buttons", "[data-jhdkeep]")
    check("...with the other new jobs under it, not that one again", C["n"] == 1 or ("Other New Jobs That Fit" in t and a.js("id => ![...document.querySelectorAll('#jhSheet .jh-row[data-jhjob]')].some(e => e.dataset.jhjob === id)", C["id"])), t[-900:])
    shut(a); check("seen: the card gets quiet", "is in Cover Letters" in home(a) and "Look" not in home(a), home(a)); shot(a, "7_home_seen", ".jd-card")
    click(a, "[data-jhdlook]"); click(a, "#jhSheet [data-jhlet]"); f = "#jhSheet form[data-jhletf] "
    check("Change it: the letter opens with its job already picked", a.js("JH_TAB") == "letter" and a.page.eval_on_selector(f + '[name="job"]', "e => e.value") == C["id"] and "I run dispatch" in a.page.input_value(f + '[name="text"]'), pane(a)[:400])
    a.page.fill(f + '[name="text"]', "Dear Pat,\n\nMy own words now.\n\nSam"); a.js("document.querySelector('#jhSheet form[data-jhletf]').requestSubmit()"); a.page.wait_for_timeout(300)
    L = a.js("S.jh.letters[0]"); check("...saved, still with its job", L["ed"] and L["job"] == C["id"] and "My own words now" in L["text"], L)
    a.js("jhClick({ jhtab: 'letters', jhroot: '1' })"); a.page.wait_for_timeout(200); check("Cover Letters says whose it is", "The job isn't saved yet" in pane(a) and "no longer in your pipeline" not in pane(a), pane(a)[:600])
    a.js("jhClick({ jhtab: 'done' })"); a.page.wait_for_timeout(150); n = a.js("jhMatches(0, true).length"); click(a, "#jhSheet [data-jhdno]")
    check("Not for me: hidden from the list; a letter they changed is kept, and it says so", a.js("jhMatches(0, true).length") == n - 1 and a.js("S.jh.letters.length") == 1 and "still in Cover Letters" in toast(a) and "That one is hidden" in pane(a), [toast(a), pane(a)[:500]])
    a.close()
    fresh(site); a = phone(b, site); R = on(a, OWN); C = D(a)["card"]; shut(a); click(a, "[data-jhdno]")
    check("Not for me on Home: the job is hidden and its letter is gone", C["id"] in a.js("S.jh.hide") and not a.js("S.jh.letters.length") and "its letter is gone" in toast(a) and "That one is hidden" in home(a), [toast(a), home(a)]); shot(a, "8_home_not_for_me", ".jd-card")
    a.js("undoNow()"); a.page.wait_for_timeout(300); check("Undo brings both back", C["id"] not in a.js("S.jh.hide") and a.js("S.jh.letters.length") == 1 and "ready to read" in home(a), home(a))
    click(a, "[data-jhdlook]"); click(a, "#jhSheet [data-jhdkeep]"); a.page.wait_for_timeout(700); t = pane(a)
    kit = a.js("document.querySelector('#jhSheet').innerText + [...document.querySelectorAll('#jhSheet textarea')].map(x => x.value).join()")
    check("Keep it: the job is saved, its kit opens with this very letter, and the AI isn't asked again", a.js("JH_TAB") == "apply" and a.js("id => (S.jh.jobs[id] || {}).st", C["id"]) == "saved" and "I run dispatch for ShipCo" in kit and len(R.asked) == 1 and a.js("S.jh.letters.length") == 1, [a.js("JH_TAB"), len(R.asked), t[:500]]); shot(a, "9_kit")
    shut(a); check("the card: saved, and sending is up to them", "is saved, with its letter. Sending it is up to you." in home(a), home(a)); click(a, ".jd-card [data-jhkit]"); check("...and opens the kit", a.js("JH_TAB") == "apply")
    a.js("jhClick({ jhtab: 'done', jhroot: '1' })"); a.page.wait_for_timeout(200); t = pane(a); check("its page now offers the kit, not 'Keep it'", "Open its kit" in t and "Keep it" not in t and "Not for me" not in t, t[:700])
    click(a, "[data-jhdsw]"); shut(a); check("turned off: the card is gone, the letter stays theirs", home(a) == "" and a.js("S.jh.letters.length") == 1 and D(a)["on"] is False)
    a.close()


def part3(b, site):
    print("\n[3. Without the AI, and when it fails]")
    fresh(site); a = phone(b, site); R = on(a); t, C, L = home(a), D(a)["card"], a.js("S.jh.letters[0].text")
    check("no AI on this phone: a letter started from the resume, nothing asked, nothing counted", "is started from your resume" in t and "Led a team of 12 dispatchers" in L and not R.asked and D(a)["c"] == 0, [t, D(a), R.asked])
    check("...with the job's own title and company in it", C["t"] in L and C["co"] in L, L)
    click(a, "[data-jhdlook]"); check("...and its page doesn't claim AI wrote it", "Written with AI" not in pane(a) and "Started from your own resume lines" in pane(a), pane(a)[:700]); a.close()
    for name, ai, k, asked, counted, says in (
            ("no connection: it can't know if a credit went, so the try counts", OWN, {"down": True}, 1, 1, "didn't come through"),
            ("the relay says no: nothing was used, so nothing is counted", OWN, {"fail": "The AI is busy - try again in a minute"}, 1, 0, "didn't come through"),
            ("an answer that can't be read: it may have cost a credit, so it counts, and it isn't asked twice", OWN, {"raw": "Sorry, I can't"}, 1, 1, "didn't come through"),
            ("a broken answer: the same", OWN, {"raw": "{\"text\": \"I run\" x}"}, 1, 1, "didn't come through"),
            ("no credits left on this phone: it isn't asked at all", CRED % 0, {}, 0, 0, "no AI answers left"),
            ("the relay says the credits are gone", CRED % 3, {"fail": "No AI questions left on this email"}, 1, 0, "no AI answers left")):
        fresh(site); a = phone(b, site); R = on(a, ai, **k); l, d = a.js("S.jh.letters[0]"), D(a); click(a, "[data-jhdlook]"); t = pane(a)
        check(name, d["c"] == counted and len(R.asked) == asked and not l["ai"] and "Led a team of 12 dispatchers" in l["text"], [d, len(R.asked), l["text"][:200]])
        check("...the letter from the resume stands, and its page says why", says in t and "Written with AI" not in t, t[:900]); a.close()
    fresh(site); a = phone(b, site); R = on(a, OWN, text="I led a team of 12 and saved $340,000 across 77 routes."); click(a, "[data-jhdlook]"); t = pane(a); w = re.findall(r"Check th[^.]*\.", t)
    check("numbers that are neither on the resume nor in the job are pointed out, the real ones aren't", w == ["Check these numbers: 340000, 77."], w or t[:900]); shot(a, "10_check_number", "#jhSheet .jh-warn"); a.close()
    fresh(site); a = phone(b, site); R = on(a, OWN, text="I run <img src=x onerror=window.__hacked=1> dispatch."); click(a, "[data-jhdlook]")
    check("the AI's words are drawn as words, never as code", "<img src=x" in pane(a) and not a.js("window.__hacked") and not a.js("document.querySelectorAll('#jhSheet .jd-text img').length")); a.close()


def part4(b, site):
    print("\n[4. The limits]")
    fresh(site); a = phone(b, site); R = on(a, CRED % 40, credits=40); d = D(a)
    check("on credits: one letter used one", R.credits == 39 and a.js("readCredits().left") == 39 and d["c"] == 1, [R.credits, d]); check("...and it says nothing on screen while they do something else", "credit" not in toast(a).lower(), toast(a))
    check("Your AI lists it", a.js("((S.aiu.m['2026-10'] || {}).xjob_cover || [])[0]") == 1, a.js("S.aiu"))
    check("the switch shows the month's count", "This month so far: 1 of 30" in pane(a), pane(a))
    a.js("(() => { const x = jh().dfy; x.day = x.list = x.since = '2026-09-30'; x.c = 30; x.card = null; x.ids = []; jh().letters = []; save(); render(); })()"); checked(a); t = home(a)
    check("30 used this month: it stops, says so, says when it goes on, and writes nothing", "This month's 30 letters are used, so no letter was written" in t and re.search(r"starts again on .*Nov", t) and len(R.asked) == 1 and not a.js("S.jh.letters.length") and D(a)["c"] == 30, t); shut(a); shot(a, "11_home_month_used", ".jd-card")
    click(a, '.jd-card [data-jhtab]'); check("...and still shows the new jobs", "New Jobs That Fit" in pane(a) and a.js("document.querySelectorAll('#jhSheet .jh-row[data-jhjob]').length") >= 1, pane(a)[:500]); shut(a)
    a.js("S.jh.setupDay = '2026-10-25'; save()"); nextday(a, site, "2026-11-02", [job("gh:new:1", "Operations Manager", "Newco", "2026-11-02")]); checked(a); d = D(a)
    check("a new month: it goes on, counting from 1", d["m"] == "2026-11" and d["c"] == 1 and len(R.asked) == 2 and d["card"]["id"] == "gh:new:1" and d["card"]["ai"], [d, len(R.asked)]); a.close()


def part5(b, site):
    print("\n[5. The next days]")
    fresh(site); a = phone(b, site); R = on(a, OWN); first = D(a)["card"]; shut(a)
    nextday(a, site, "2026-10-02", made=False); a.page.wait_for_timeout(2600)
    check("a new day but still yesterday's list: nothing new is said or written", len(R.asked) == 1 and D(a)["day"] == "2026-10-01" and "Job search, yesterday." in home(a), [D(a), home(a)])
    two = P.NEW["m"] + [job("gh:new:1", "Operations Manager", "Newco", "2026-10-02"), job("gh:new:2", "Operations Manager", "Othertown Freight", "2026-10-02")]
    a.js("JH_FEED.at = 0"); nextday(a, site, "2026-10-02", two, hour="09"); checked(a); d, t = D(a), home(a)
    check("today's list came in while the app was open: it is counted", d["day"] == "2026-10-02" and d["card"]["n"] == 2, d)
    check("the letter not opened yet waits: no second one, no second credit", len(R.asked) == 1 and a.js("S.jh.letters.length") == 1 and d["card"]["id"] == first["id"] and "The letter from yesterday is still waiting for you" in t and "Look" in t, t); shot(a, "12_home_waiting", ".jd-card")
    click(a, "[data-jhdlook]"); check("...Look shows it, with today's new jobs under it", first["t"] in pane(a) and "Newco" in pane(a) and "Othertown Freight" in pane(a), pane(a)[-700:]); shut(a)
    nextday(a, site, "2026-10-03", two); checked(a); d, t = D(a), home(a)
    check("nothing new the next day: it says so, no letter, no credit", d["card"]["st"] == "none" and "No new jobs that fit you. No letter was written." in t and len(R.asked) == 1, [d, t]); shot(a, "13_home_nothing_new", ".jd-card")
    three = two + [job("gh:new:3", "Operations Manager", "Thirdco", "2026-10-04")]
    nextday(a, site, "2026-10-04", three); checked(a); d = D(a)
    check("one new job after that: one letter for it", d["card"]["id"] == "gh:new:3" and d["card"]["n"] == 1 and len(R.asked) == 2 and "1 new job fits you." in home(a), [d["card"], home(a)])
    nextday(a, site, "2026-10-04", three, hour="15"); a.page.wait_for_timeout(2600); check("the second list of the same day: still one check a day", len(R.asked) == 2 and D(a)["card"]["id"] == "gh:new:3")
    nextday(a, site, "2026-10-05", [job("gh:new:4", "Operations Manager", "Fourthco", "2026-10-05")]); checked(a); d = D(a)
    check("the waiting letter's job closed: it doesn't hold up the next one", d["card"]["id"] == "gh:new:4" and len(R.asked) == 3, d["card"])
    a.js("(() => { S.jh.letters = []; const x = jh().dfy; x.card.st = 'looked'; save(); })()")
    nextday(a, site, "2026-10-06", [job("gh:new:5", "Operations Manager", "Fifthco", "2026-10-06")], hour="14"); checked(a); t = home(a); check("opened in the afternoon: it says today, not this morning", "Job search, today." in t, t); a.close()


def part6(b, site):
    print("\n[6. The morning alert, tapped]")
    fresh(site, key=P.KEY); a = phone(b, site); a.js(P.FAKE); a.page.wait_for_function("navigator.serviceWorker.ready.then(() => true)"); a.js(OWN); R = Relay(a)
    a.js("jhClick({ jhtab: 'alerts', jhroot: '1' })"); a.page.wait_for_timeout(500); a.js("document.querySelector('[data-jhalert]').click()"); a.page.wait_for_timeout(800)
    check("both switches on one page, and turning one on leaves the other off", a.js("jhaOn()") and D(a)["on"] is False and "Morning Alert" in pane(a) and "Done For You: Job Search" in pane(a)); shot(a, "14_both_switches", "#jhSheet .jd-sw")
    box = json.dumps(a.js(P.BOX)); check("the alert's own copy on the phone still holds no resume", "ShipCo" not in box and "Led a team" not in box, box[:400])
    a.js("S.jh.seenIds = []; save(); JHA_LAST = ''; jhaKeep()"); a.page.wait_for_timeout(2300); n = P.push(a, site); shut(a)
    a.js("jh().dfy.on = true; save(); jhaOpen()"); checked(a); t = pane(a); said = re.match(r"^(\d+) new", n[0][0] if n else "")
    check("tapped: Smart Alerts opens with the card on top, and it says the alert's own number", a.js("JH_TAB") == "alerts" and said and f"{said.group(1)} new job" in t and "ready to read" in t and t.lower().index("done for you") < t.index("Morning Alert"), [n, t[:600]])
    check("...and the letter was written on that tap", len(R.asked) == 1 and a.js("S.jh.letters[0].ai")); shot(a, "15_alert_tapped_card")
    a.js("jh().dfy.card.st = 'looked'; save()"); nextday(a, site, "2026-10-02", P.NEW["m"] + [job("gh:new:1", "Operations Manager", "Newco", "2026-10-02")]); a.js("JH_FEED.at = 0"); checked(a)
    check("left open overnight and the next alert not tapped: yesterday's jobs aren't counted again", D(a)["card"]["n"] == 1 and D(a)["card"]["id"] == "gh:new:1", D(a)["card"]); a.close()
    fresh(site); a = phone(b, site); a.js("jh().dfy.on = true; save()"); a.page.goto(a.page.url.split("#")[0].split("?")[0] + "?alerts=1"); a.page.wait_for_function("typeof jh === 'function' && S && S.jh"); checked(a)
    check("the same when the tap has to open the app", (D(a)["card"] or {}).get("st") == "ready", D(a)); a.close()


def part7(b, site):
    print("\n[7. Two windows]")
    fresh(site); a = phone(b, site); a.js(OWN); R = Relay(a); p = a.ctx.new_page(); p.on("pageerror", lambda e: T.ERRORS.append(f"second window: {e}")); p.clock.install(time=J.AT + "-05:00")
    p.goto(a.page.url.split("#")[0]); p.wait_for_function("typeof jh === 'function' && S && S.jh && JH_FEED && !JH_FEEDBUSY"); a.page.wait_for_timeout(600)
    a.js("jh().dfy.on = true; save()"); a.page.wait_for_timeout(200); p.evaluate("otherWindow()")
    a.js("render()"); p.evaluate("render()"); checked(a); p.wait_for_timeout(2500)
    ls = p.evaluate("(otherWindow(), S.jh.letters.length)"); check("both open, both turned on: one check, one letter, one question", len(R.asked) == 1 and a.js("(otherWindow(), S.jh.letters.length)") == 1 and ls == 1 and a.js("jh().dfy.c") == 1, [len(R.asked), ls, D(a)])
    t = p.evaluate("(render(), document.querySelector('[data-jdspot]').innerText)"); check("...and both show the same card", "ready to read" in t and "ready to read" in home(a), [t, home(a)]); a.close()


def part8(b, site):
    print("\n[8. Odd cases]")
    fresh(site); a = phone(b, site, cv=False); R = on(a, OWN); t = home(a)
    if D(a)["card"]["st"] == "none": print("     (with no resume none of the made-up jobs reaches 75%; one that does is added)")
    a.close()
    fresh(site, feed={**P.NEW, "m": P.NEW["m"] + [job("gh:near:9", "Operations Manager", "Nearco", "2026-10-01")]}); a = phone(b, site, cv=False); a.js("S.jh.me.minPay = 0; S.jh.me.titles = ['Operations Manager']; S.jh.me.w = { pay: 40, match: 0, remote: 40, exp: 10, ind: 10 }; JH_SCORES = null; save()"); R = on(a, OWN); t = home(a)
    check("no resume yet: it counts the jobs, asks for the resume, and writes nothing", "Add your resume and the letter for the best one gets written too" in t and not R.asked and not a.js("S.jh.letters.length"), [t, D(a)]); shut(a); shot(a, "16_home_no_resume", ".jd-card")
    a.js("cv => { S.jh.cv = cv; JH_SCORES = null; save(); render(); }", P.CV); a.page.wait_for_function("jh().dfy.card.st === 'ready' && !JD_RUN", timeout=20000); check("...the resume added the same day: the letter follows", len(R.asked) == 1 and a.js("S.jh.letters[0].ai")); a.close()
    fresh(site); a = phone(b, site); a.js("S.jh.letters = Array.from({ length: 40 }, (_, i) => ({ id: 'l-' + i, t: 'Letter ' + i, job: '', text: 'My letter ' + i, at: today(), ai: false, ed: true })); save()"); R = on(a, OWN); t = home(a)
    check("Cover Letters full: none of theirs drops off, and it says why nothing was written", a.js("S.jh.letters.length") == 40 and a.js("S.jh.letters.filter(l => /^My letter/.test(l.text)).length") == 40 and "the most Job Hub keeps" in t and not R.asked, t); a.close()
    fresh(site); a = phone(b, site); R = on(a, OWN); C = D(a)["card"]; a.js("id => jhClick({ jhhide: id })", C["id"]); a.page.wait_for_timeout(200); shut(a)
    check("hidden on the job's own page: the card doesn't go on offering it", "That one is hidden" in home(a) and "ready" not in home(a), home(a)); a.close()
    fresh(site); a = phone(b, site); R = on(a, OWN); a.js("S.jh.letters = []; save(); render()"); shut(a); check("they deleted the letter: no card with an empty Look", home(a) == "", home(a))
    a.js("jhClick({ jhtab: 'done', jhroot: '1' })"); a.page.wait_for_timeout(200); check("...and its page still opens", "Done For You: Job Search" in pane(a) and "undefined" not in pane(a), pane(a)[:400]); a.close()
    fresh(site); a = phone(b, site); a.js("jhMatches(0, true).filter(j => jhScore(j) >= JM_STRONG).forEach(j => jhLetterSave(j.id, 'Mine for ' + j.t, false)); save()"); n = a.js("S.jh.letters.length"); R = on(a, OWN); t = home(a)
    check("a letter for each new job already: none is written over it", a.js("S.jh.letters.length") == n and not R.asked and "You already have a letter for" in t, t); a.close()
    fresh(site); a = phone(b, site); R = on(a, OWN, wait=False, hold=True); writing(a); a.js("(() => { const l = S.jh.letters[0]; l.text = 'My words'; l.ed = true; save(); })()"); R.release(); checked(a)
    check("they changed the letter while the AI wrote: their words stay", a.js("S.jh.letters[0].text") == "My words" and not a.js("S.jh.letters[0].ai")); a.close()
    fresh(site); a = phone(b, site); R = on(a, OWN, wait=False, hold=True); writing(a); shut(a); click(a, "[data-jhdno]"); R.release(); checked(a)
    check("Not for me while the AI wrote: the letter doesn't come back", not a.js("S.jh.letters.length") and "That one is hidden" in home(a), home(a)); a.close()
    fresh(site); a = phone(b, site); R = on(a, OWN, wait=False, hold=True); writing(a); a.js("eraseAll(); eraseAll()"); a.page.wait_for_timeout(500); R.release(); a.page.wait_for_timeout(800)
    raw = a.js("localStorage.getItem(STORE) || ''"); check("Erase everything while the AI wrote: nothing of it comes back", "I run dispatch" not in raw and "Led a team" not in raw and not a.js("!!(S.jh && S.jh.dfy && S.jh.dfy.on)"), raw[:300]); a.close()
    fresh(site); a = phone(b, site); R = Relay(a)
    bad = a.js("""(() => { const out = []; for (const v of [null, 7, 'x', [], { on: 'yes', card: 5, ids: {} }, { on: 1, m: '9', c: 'NaN', day: 'soon', card: { st: 'ready' } }, { on: true, day: '2026-10-01', card: { st: 'sent', day: '2026-10-01' } },
      { on: true, card: { st: 'looked', day: '2026-10-01', n: -4, s: 999, t: '<b>x</b>', ids: [1, null, 'a'], odd: 'z', why: {} } }]) { S.jh.dfy = v; try { const D = jh().dfy; jdCardHtml(); jdPageHtml(); if (typeof D.on !== 'boolean' || !Array.isArray(D.ids) || !(D.c >= 0) || (D.on && v.on !== true)) out.push(v); } catch (e) { out.push([v, String(e)]); } } delete S.jh.dfy; jh(); return out; })()""")
    check("damaged records are repaired, and only a real yes counts as on", bad == [] and D(a)["on"] is False, bad)
    a.js("jh().dfy.on = true; S.jh.setupDay = addDays(today(), -40); save(); render()"); a.page.wait_for_timeout(1800); check("the free month over: nothing is checked or written", a.js("jhPaused()") and not R.asked and not a.js("S.jh.letters.length") and not D(a)["day"], [a.js("jhPaused()"), D(a)]); a.close()


def part9(b, site):
    print("\n[9. The old page, small screens, big letters]")
    jobhub = os.path.join(os.path.dirname(T.ROOT), "jobhub"); line = '  <script src="../dayhub/jobdone.js"></script>\n'
    src = open(os.path.join(jobhub, "index.html"), encoding="utf-8").read(); sw = open(os.path.join(jobhub, "sw.js"), encoding="utf-8").read()
    check("the page and its offline worker both have the new file", line in src and "../dayhub/jobdone.js" in sw)
    fresh(site); a = T.App(b, site.base, path=J.JHP, at=J.AT, look=None)
    a.ctx.route(re.compile(r"/jobhub/(index\.html)?(\?.*)?$"), lambda r: r.fulfill(body=src.replace(line, ""), content_type="text/html; charset=utf-8")); a.js("navigator.serviceWorker.getRegistrations().then(l => Promise.all(l.map(r => r.unregister())))"); a.page.reload(); a.page.wait_for_selector("form[data-jhsetup]")
    f = "form[data-jhsetup] "; a.page.fill(f + '[name="titles"]', "Operations Manager"); a.page.fill(f + '[name="near"]', "AR"); a.page.click(f + ".jh-cta"); a.page.wait_for_timeout(400); bad = []
    a.js("S.jh.dfy = { on: true, c: 4 }; save()")
    for tab in ("alerts", "more", "letters", "done", "radar"):
        a.js("t => jhClick({ jhtab: t, jhroot: '1' })", tab); a.page.wait_for_timeout(150)
        if "Done For You" in pane(a) or "undefined" in pane(a) or not pane(a): bad.append([tab, pane(a)[:200]])
    check("the page from before, with the new engine: works as ever, and leaves the setting alone", not bad and a.js("typeof jdKeep") == "undefined" and a.js("S.jh.dfy.c") == 4, bad); a.close()
    for w, big in ((360, False), (360, True), (820, False)):
        fresh(site); a = phone(b, site, width=w); bad = []
        if big: a.js("(() => { document.documentElement.style.zoom = '1.25'; render(); })()")
        on(a, OWN, text="I run dispatch. " + "W" * 90 + "\n\n" + BODY)
        for how in ("shut", "jhClick({ jhtab: 'alerts', jhroot: '1' })", "jhClick({ jhdlook: '1' })", "jhClick({ jhtab: 'letters', jhroot: '1' })", "jhClick({ jhtab: 'more', jhroot: '1' })"):
            if how == "shut": shut(a)
            else: a.js(how); a.page.wait_for_timeout(250)
            t = home(a) + pane(a)
            if not wide(a): bad.append(how + ": the card is squeezed")
            if not no_sideways(a) or re.search(r"undefined|\[object|NaN", t): bad.append(how)
            small = a.js("[...document.querySelectorAll('.jd-card button, [data-jhdkeep], [data-jhdno]')].filter(e => e.offsetParent !== null && e.getBoundingClientRect().height < 44).length")
            if small: bad.append(f"{how}: {small} buttons under 44 px")
            cut = a.js("[...document.querySelectorAll('.jd-card *, .jd-let *')].filter(e => e.offsetParent !== null && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline').length")
            if cut: bad.append(f"{how}: {cut} cut off")
        check(f"{w} px{' with big letters' if big else ''}: no sideways scroll, nothing cut off, buttons big enough", not bad, bad); a.js("jhClick({ jhdlook: '1' })"); a.page.wait_for_timeout(200); shot(a, f"17_{w}{'_big' if big else ''}", "#jhSheet [data-jhdkeep]"); a.close()
    fresh(site); a = phone(b, site); on(a, OWN)
    check("the card and the switch have names a screen reader can say", a.js("[...document.querySelectorAll('.jd-card, [data-jhdsw]')].length > 1 && [...document.querySelectorAll('.jd-card, [data-jhdsw]')].every(e => e.getAttribute('aria-label'))"))
    shut(a); go = a.js("(() => { const g = MB_TABLES.job.go.find(x => x[0] === 'done'); g[4](); return JH_TAB; })()"); check("Marvel Bar finds it", go == "done", go); a.close()


def main():
    root = os.path.dirname(T.ROOT); site = P.Site(root); want = set(sys.argv[1:])
    with sync_playwright() as p:
        b = p.chromium.launch()
        for n, f in (("1", part1), ("2", part2), ("3", part3), ("4", part4), ("5", part5), ("6", part6), ("7", part7), ("8", part8), ("9", part9)):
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
