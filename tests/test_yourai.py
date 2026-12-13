"""
SAVE AS: test_yourai.py   LOCATION: C:/MarvelApps/dayhub/tests/test_yourai.py

THE AI METER + YOUR AI, v2.10 (Scott 12/12: "Yes, build it"). What this proves:
- The AI buttons say what they cost and what's left (credits, the plan's daily answers, or nothing when this phone has no AI), without any
  Hub's own button changing. After an answer: one quiet line, once at 10 left a longer one, and an error uses and counts nothing.
- The little ✨ number in the Marvel Bar: right number, fits a 360 px phone, opens Your AI, gone when the AI is off.
- YOUR AI in all 13 Hubs: what's left, this month by kind and by Hub, the last uses, what AI can do in THIS Hub, and every Try it button opens
  something. It asks the relay once when it opens, not again for 10 minutes, and never without an email or a passphrase.
- The words people type and the answers are nowhere in the list, the saved records or the backup's copy of it.
- Web: the two packs that are on sale, here and on the locked ✨ card. Play build: no price, no buy link, no plan's name, no "web" talk.
- The owner's part: only with the passphrase, never in the Play build; a problem with the Claude account shows in red; the balance box sends what was typed.
- Back closes it and nothing else; Erase clears the meter; with no internet the last known number still shows.
Drives the real app with the main suite's helpers and a made-up relay (no real AI call, no network).

RUN:   python tests/test_yourai.py            (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
       python tests/test_yourai.py hubs pethub     one part, one Hub      SHOTS=<folder> keeps pictures
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
import test_marvelbar as M
from playwright.sync_api import sync_playwright

try: sys.stdout.reconfigure(encoding="utf-8")
except Exception: pass
OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}", flush=True)
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}", flush=True)

SHOTS, errors = os.environ.get("SHOTS", ""), []
BUY = re.compile(r"\$\s?\d|\bPro\b|\bPass\b|whop|\btrial\b|subscri|upgrade|\bprice|per month|\bbuy\b|bought|\bweb\b|website|free days", re.I)
OPT = "(() => { localStorage.setItem('dayhub.aipass', 'made-up-pass'); render(); })()"
CRED = "(() => { setCredits({ buyer: 'sam@example.com', left: %s, checked: Date.now() }); render(); })()"
PLANNED = "(() => { setProState({ buyer: 'sam@example.com', ok: true, checked: Date.now(), product: 'dayhub' }); render(); })()"


class Relay:
    """A made-up relay: keeps what it was asked, answers from `left`, `plan`, `fail`."""
    def __init__(s, a, credits=None, plan=None, cl=None, fail="", stats=None, text="Made-up answer SECRETANSWER"):
        s.a, s.credits, s.plan, s.cl, s.fail, s.stats, s.text, s.asked = a, credits, plan, cl, fail, stats, text, []
        a.page.unroute("https://script.google.com/**"); a.page.route("https://script.google.com/**", s.h)
    def h(s, r):
        b = json.loads(r.request.post_data or "{}"); t = b.get("task"); s.asked.append(b)
        if s.fail == "DOWN": return r.abort()
        if t in ("verify",): return r.fulfill(json={"valid": True, "status": "active"})
        if t == "clcredits": return r.fulfill(json={"left": s.cl[0], "total": s.cl[1]} if s.cl else {"left": 0, "total": 0})
        if t == "aiuse":
            if not b.get("buyer") and not b.get("pass"): return r.fulfill(json={"error": "nobody"})
            return r.fulfill(json={"plan_left": s.plan[0] if s.plan else None, "plan_cap": s.plan[1] if s.plan else None, "credits_left": s.credits, "credits_total": 100 if s.credits is not None else None,
              "cl_left": s.cl[0] if s.cl else None, "cl_total": s.cl[1] if s.cl else None, "status": ""})
        if t == "aistats": return r.fulfill(json=s.stats or {"error": "wrong passphrase"})
        if t == "aibudget": return r.fulfill(json={"ok": True, "budget": {"start": b.get("start"), "set": "2026-10-01", "spent": 0, "left": b.get("start"), "warn": b.get("warn")}})
        if s.fail: return r.fulfill(json={"error": s.fail})
        o = {"text": s.text, "used": 0}
        if s.cl and str(t).startswith("c"): s.cl[0] -= 1; o.update(cl_left=s.cl[0], cl_total=s.cl[1], cl_cost=1, used=1)
        elif s.plan and s.plan[0] > 0: s.plan[0] -= 1; o.update(plan_left=s.plan[0], plan_cap=s.plan[1], credits_left=None)
        elif s.credits: s.credits -= 1; o.update(credits_left=s.credits, used=1)
        return r.fulfill(json=o)
    def n(s, task): return sum(1 for b in s.asked if b.get("task") == task)


def app(b, base, hid, look=None, **k):
    a = M.app(b, base, hid, look, **k); M.ready(a); a.page.on("pageerror", lambda e: errors.append(f"{hid}: {e}")); return a
def ya(a, ms=500): a.js("yaGo()"); a.page.wait_for_function("window.__yourAi === true && yaIsOpen()"); a.page.wait_for_timeout(ms)
def text(a): return a.page.inner_text("#yaPage") if a.js("typeof yaIsOpen === 'function' && yaIsOpen()") else ""
def shut(a): a.js("yaIsOpen() && yaClose()"); a.page.wait_for_timeout(150)
def ask(a, q="Which day is the dentist SECRETQUESTION"): a.js("q => askDayHub(q)", q); a.page.wait_for_function("!ASK_BUSY"); a.page.wait_for_timeout(80)
def line(a): return a.js("(() => { const e = document.getElementById('aiLine'); return e && e.classList.contains('on') ? e.textContent : ''; })()")
def words(a): return a.js("(getComputedStyle(document.documentElement).getPropertyValue('--aic') || '').trim().replace(/^\"|\"$/g, '')")
def pill(a): return a.js("(() => { const e = document.querySelector('#mbBar .mb-ai'); return e ? e.textContent : null; })()")
def shot(a, name, sel=None):
    if not SHOTS: return
    os.makedirs(SHOTS, exist_ok=True); a.page.screenshot(path=os.path.join(SHOTS, name + ".png"))


def t_meter(b, base):
    print("\n-- the meter: credits")
    a = app(b, base, "dayhub"); check("no AI on this phone: no pill, no words on the buttons", pill(a) is None and words(a) == "", (pill(a), words(a)))
    R = Relay(a, credits=81); a.js(CRED % 81); check("81 credits: the pill says ✨81 and the buttons say what they cost", pill(a) == "✨81" and words(a) == "1 credit · 81 left", (pill(a), words(a)))
    check("nothing was asked of the relay just to show that", not R.asked, R.asked)
    a.js("showAsk()"); a.page.wait_for_timeout(100); check("the words really are drawn under the Ask box", "81 left" in a.js("getComputedStyle(document.querySelector('#askSheet .ask-form'), '::after').content"))
    shot(a, "meter_ask"); ask(a)
    check("after an answer: one quiet line with what it used and what's left", line(a) == "✨ Used 1 credit, 80 left", line(a)); check("the pill and the buttons follow", pill(a) == "✨80" and words(a) == "1 credit · 80 left", (pill(a), words(a)))
    shot(a, "meter_line"); u = a.js("S.aiu"); check("the list has it: the job, the time and the credit, nothing else", len(u["log"]) == 1 and u["log"][0][1] == "ask" and u["log"][0][2] == 1 and len(u["log"][0]) == 3 and u["m"]["2026-10"]["ask"] == [1, 1], u)
    every = a.js("JSON.stringify(Object.entries(localStorage)) + JSON.stringify(S)"); check("what was typed and what came back are saved nowhere", "SECRETQUESTION" not in every and "SECRETANSWER" not in every)
    R.fail = "the AI helper is resting right now - nothing was used, try again later"; ask(a); check("no answer: nothing used, nothing counted, no line about credits", a.js("S.aiu.log.length") == 1 and pill(a) == "✨80" and "79" not in line(a), (pill(a), line(a)))
    R.fail = "DOWN"; ask(a); check("no internet: the same", a.js("S.aiu.log.length") == 1 and pill(a) == "✨80"); R.fail = ""
    R.credits = 11; ask(a); first = line(a); ask(a); second = line(a)
    check("at 10 left: said once, and that the app keeps working", "10 left" in first and "works without them" in first and second == "✨ Used 1 credit, 9 left", (first, second))
    R.credits = 1; ask(a); check("at 0: the buttons say so; the page still draws", pill(a) == "✨0" and words(a) == "no credits left" and a.js("!!document.querySelector('#cards [data-card]')"), (pill(a), words(a)))
    R.credits = 200; a.js(CRED % 200); ask(a); R.credits = 11; ask(a); check("bought more, then down to 10 again: said again, once", "works without them" in line(a), line(a))
    for i in range(60): a.js("aiNote('ask', { credits_left: 5 })")
    check("the list keeps the last 50, the month keeps them all", a.js("S.aiu.log.length") == 50 and a.js("S.aiu.m['2026-10'].ask[0]") >= 60, a.js("[S.aiu.log.length, S.aiu.m['2026-10'].ask]"))
    a.js("(() => { const old = JSON.stringify(S.aiu); S.aiu = { log: 'x', m: [1], z: 1 }; try { aiNote('ask', {}); } finally { window.__u = JSON.stringify(S.aiu); S.aiu = JSON.parse(old); } })()"); check("a broken list never gets in the way of an answer", json.loads(a.js("window.__u"))["log"][0][1] == "ask")
    a.ctx.close()

    print("\n-- the meter: a plan, the owner, and where it's quiet")
    a = app(b, base, "dayhub"); R = Relay(a, plan=[19, 30]); a.js(PLANNED)
    check("a plan this phone knows nothing about yet: the pill is just ✨, no made-up number", pill(a) == "✨" and words(a) == "", (pill(a), words(a)))
    ask(a); check("after an answer: 18 of 30 left today, on the line, the pill and the buttons", line(a) == "✨ 18 of 30 AI answers left today" and pill(a) == "✨18" and words(a) == "18 of 30 left today", (line(a), pill(a), words(a)))
    a.js("(() => { const m = readMeter(); m.d = '2026-09-30'; localStorage.setItem('hub.aimeter', JSON.stringify(m)); render(); })()"); check("the next day yesterday's number is gone: 30 a day", pill(a) == "✨" and words(a) == "30 a day", (pill(a), words(a)))
    R.plan = [1, 30]; ask(a); check("the last one of the day", words(a) == "more tomorrow", words(a))
    a.js("(() => { setCredits({ buyer: 'sam@example.com', left: 40 }); render(); })()"); check("the plan's are used up but there are credits: the next one says 1 credit", words(a) == "1 credit · 40 left" and pill(a) == "✨40", (words(a), pill(a)))
    n = a.js("S.aiu.log.length"); a.js("(() => { document.getElementById('aiLine').classList.remove('on'); S.top3.day = null; return top3Pick(false); })()"); a.page.wait_for_timeout(500)
    check("the once-a-day top 3 nobody tapped for says nothing on screen (the list still has it)", line(a) == "" and a.js("S.aiu.log.length") >= n, line(a)); a.ctx.close()
    a = app(b, base, "dayhub"); R = Relay(a); a.js(OPT); check("the owner's phone: the pill is there, no cost on the buttons", pill(a) == "✨" and words(a) == "", (pill(a), words(a)))
    ask(a); check("the owner's answer shows no line", line(a) == "", line(a)); a.ctx.close()

    print("\n-- the pill on a small phone, big text, and switched off")
    for hid, w, simple in (("dayhub", 360, False), ("moneyhub", 360, False), ("familyhub", 360, False), ("dayhub", 375, True), ("familyhub", 390, True)):
        a = app(b, base, hid, width=w, height=800); Relay(a, credits=250); a.js(CRED % 250); a.js("on => { document.body.classList.toggle('simple', on); }", simple); a.page.wait_for_timeout(80)
        r = a.js("""(() => { const s = document.querySelector('#mbBar .mb-say span'), p = document.querySelector('#mbBar .mb-ai'); return p && { cut: s.scrollWidth > s.clientWidth + 1, t: p.textContent, w: p.getBoundingClientRect().width, page: document.documentElement.scrollWidth }; })()""")
        check(f"{hid} at {w} px{', Simple' if simple else ''}: the words and ✨250 both fit", bool(r) and not r["cut"] and r["t"] == "✨250" and r["w"] >= 40 and r["page"] <= w + 1, r); shot(a, f"pill_{hid}_{w}"); a.ctx.close()


def t_hubs(b, base, only=None):
    for hid, h in M.HUBS.items():
        if only and hid != only: continue
        print(f"\n-- Your AI in {h['name']}")
        a = app(b, base, hid); cl = [62, 100] if hid == "collectionhub" else None; R = Relay(a, credits=81, cl=cl); a.js(CRED % 81 if not cl else PLANNED.replace("'dayhub'", "'collectionhub'"))
        if a.page.query_selector("#mbBar .mb-ai"): a.page.click("#mbBar .mb-ai"); a.page.wait_for_function("window.__yourAi === true && yaIsOpen()"); a.page.wait_for_timeout(500)
        else: check(f"{h['name']}: the pill is there", False); ya(a)
        t = text(a); check(f"{h['name']}: a tap on the pill opens it, with what's left", ("62" in t and "this month" in t) if cl else ("81" in t and "credits left" in t), t[:200])
        check(f"{h['name']}: the relay was asked once", R.n("aiuse") == 1, [x["task"] for x in R.asked]); check(f"{h['name']}: asked with the email only, no words", set(R.asked[-1]) <= {"app", "task", "buyer", "device"}, R.asked[-1])
        fit = a.js("""(() => { const s = document.querySelector('.ya-sheet').getBoundingClientRect(); return { l: s.left, r: innerWidth - s.right, side: [...document.querySelectorAll('#yaPage button, #yaPage section')].every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1; }) }; })()""")
        check(f"{h['name']}: everything is inside the screen", fit["l"] >= 0 and fit["r"] >= 0 and fit["side"], fit); shot(a, f"yourai_{hid}")
        ids = a.js("[...document.querySelectorAll('#yaPage [data-yatry]')].map(b => b.dataset.yatry)"); check(f"{h['name']}: it says what AI can do here", len(ids) == len(set(ids)) and len(ids) >= 1 and len(ids) == a.js("(YA_DO[MODE] || []).length"), (ids, a.js("(YA_DO[MODE] || []).map(x => x[3])")))
        shut(a); check(f"{h['name']}: ← closes it and leaves the Hub as it was", not a.js("yaIsOpen()") and a.js("!document.querySelector('.sheet:not(.hidden)')"))
        ya(a, 200); check(f"{h['name']}: opened again within 10 minutes, the relay isn't asked again", R.n("aiuse") == 1, R.n("aiuse")); shut(a); a.ctx.close()
        for i in ids:
            a = app(b, base, hid); Relay(a, credits=81, cl=[62, 100] if cl else None); a.js(CRED % 81 if not cl else PLANNED.replace("'dayhub'", "'collectionhub'")); errs = len(errors); ya(a, 150)
            before = a.js("({ t: document.body.innerText.replace(/\\s+/g, ' ').slice(0, 6000), c: document.body.className, y: scrollY })"); a.page.click(f'#yaPage [data-yatry="{i}"]'); a.page.wait_for_timeout(700)
            after = a.js("({ t: document.body.innerText.replace(/\\s+/g, ' ').slice(0, 6000), c: document.body.className, y: scrollY })")
            check(f"{h['name']}: Try it “{i}” opens its page", not a.js("yaIsOpen()") and len(errors) == errs and (after["t"] != before["t"] or after["c"] != before["c"] or after["y"] != before["y"]), (a.js("yaIsOpen()"), errors[errs:])); a.ctx.close()


def t_page(b, base):
    print("\n-- the month, the list, and the other Hubs")
    a = app(b, base, "moneyhub"); R = Relay(a, credits=70); a.js(CRED % 70)
    a.js("""(() => { for (const [t, n] of [['ask', 4], ['mscan', 3], ['xmoney_budget', 1]]) for (let i = 0; i < n; i++) aiNote(t, { credits_left: 70, used: 1 });
      localStorage.setItem('cookinghub.v1', JSON.stringify({ aiu: { log: [[1, 'xcook_week', 1]], m: { '2026-10': { xcook_week: [6, 6] }, '2026-09': { ask: [40, 40] } } } })); localStorage.setItem('pethub.v1', '{broken'); localStorage.setItem('jobhub.v1', JSON.stringify({ aiu: { m: { '2026-10': { xjob_cover: 'x', ask: [null, 2] } } } })); })()""")
    ya(a); t = text(a); check("this month: 14 answers, by kind and by Hub, broken records skipped", "14 answers, 14 credits used" in t and "Questions" in t and "Photos" in t and "By Hub" in t and "Cooking Hub" in t and "Pet Hub" not in t and "Job Hub" not in t, t[:900])
    check("the last uses: what and when, newest first", "Last used in Money Hub" in t and "Suggested budget limits" in t and "Read a photo" in t and "Today," in t, t[:1200]); shot(a, "yourai_month")
    shut(a); a.js("(() => { S.family = false; save(); render(); })()"); ya(a); t = text(a); check("Hub family switched off: the other Hubs aren't read", "8 answers" in t and "Cooking Hub" not in t, t[:500]); shut(a)
    a.js("S.family = true; 0")
    print("\n-- Back, Settings, Erase")
    ya(a); a.page.go_back(); a.page.wait_for_timeout(200); check("Back closes Your AI and nothing else", not a.js("yaIsOpen()") and a.js("!!document.querySelector('#cards')") and a.js("APP_ID") == "moneyhub")
    ya(a); a.page.keyboard.press("Escape"); a.page.wait_for_timeout(200); check("Escape closes it too", not a.js("yaIsOpen()"))
    a.js("openSettings()"); a.page.wait_for_timeout(150); a.page.click("#aiBox [data-ya]"); a.page.wait_for_timeout(300); check("Settings → AI helper has a button for it", a.js("yaIsOpen()")); shut(a); a.js("closeSettings && closeSettings()")
    M.opn(a); r = M.typ(a, "credits"); check("“credits” in the Marvel Bar finds it", any(x["t"] == "Your AI" for x in r), r); M.pick(a, "Your AI"); check("…and opens it", a.js("typeof yaIsOpen === 'function' && yaIsOpen()"))
    shut(a); a.js("(() => { ERASE_ARMED = Date.now(); eraseAll(); })()"); a.page.wait_for_timeout(200); check("Erase clears the number and the list", a.js("localStorage.getItem('hub.aimeter')") is None and not a.js("S.aiu") and pill(a) is None, (a.js("localStorage.getItem('hub.aimeter')"), pill(a))); a.ctx.close()
    print("\n-- what the relay says, good and bad")
    a = app(b, base, "dayhub"); R = Relay(a, credits=64, plan=[12, 30]); a.js(PLANNED); ya(a); t = text(a); check("a plan and credits: the day's answers first, then the credits", "12" in t and "of 30 answers left today" in t and "Then your 64 credits" in t, t[:300]); check("…and the pill learned it", pill(a) == "✨12", pill(a)); shot(a, "yourai_plan"); a.ctx.close()
    a = app(b, base, "dayhub"); R = Relay(a, credits=5, fail="DOWN"); a.js(CRED % 33); ya(a); t = text(a); check("no internet: the last known number, and it says so", "33" in t and "last number this phone saw" in t, t[:300]); a.ctx.close()
    a = app(b, base, "dayhub"); R = Relay(a); ya(a); t = text(a); check("no AI on this phone: it opens, says so, and asks the relay nothing", "off on this phone" in t and R.n("aiuse") == 0, (t[:200], R.asked)); a.ctx.close()
    for w, hh in ((360, 740), (1280, 900)):
        a = app(b, base, "dayhub", width=w, height=hh); Relay(a, credits=81); a.js(CRED % 81); ya(a); check(f"{w} px wide: fits", a.js("document.documentElement.scrollWidth") <= w + 1 and a.js("document.querySelector('.ya-sheet').getBoundingClientRect().right") <= w); shot(a, f"yourai_{w}"); a.ctx.close()


def t_money(b, base):
    print("\n-- web: the two packs; the Play build: none of it")
    a = app(b, base, "cookinghub"); Relay(a, credits=81); a.js(CRED % 81); ya(a); t = text(a); L = a.js("[...document.querySelectorAll('#yaPage .ya-packs a')].map(x => [x.href, x.innerText.replace(/\\s+/g, ' ')])"); want = a.js("PLAN.AI_PACKS.map(p => [p.url, p.n + ' answers ' + p.price])")
    check("web: the packs on sale, the same links and prices as Settings", L == want and len(L) == 2, (L, want)); a.ctx.close()
    a = app(b, base, "cookinghub"); Relay(a); h = a.js("hxNeedHtml()"); check("web: the locked ✨ card offers the plan and the two packs", h.count("whop.com") == 2 and "$2.99" in h and "See what's included" in h, h[:400]); a.ctx.close()
    for hid in M.HUBS:
        a = app(b, base, hid, query="?src=play"); R = Relay(a, credits=81, cl=[62, 100] if hid == "collectionhub" else None); a.js("localStorage.setItem('x', '1')"); t0 = ""
        ya(a, 200); t0 = text(a); shut(a); a.js(CRED % 81); ya(a); t1 = text(a); need = a.js("typeof hxNeedHtml === 'function' ? hxNeedHtml() : ''")
        bad = [m.group(0) for m in BUY.finditer(re.sub(r"“[^”]*”", "", t0 + " " + t1))]; check(f"Play build, {hid}: what's left shows; no price, no link, no plan's name", not bad and a.js("document.querySelectorAll('#yaPage a').length") == 0 and ("81" in t1 or hid == "collectionhub"), (bad, t1[:200]))
        check(f"Play build, {hid}: the locked card has no price or link", "$" not in need and "href" not in need and "whop" not in need.lower(), need[:200]); a.ctx.close()


def t_review(b, base):
    print("\n-- what the independent review found (12/12)")
    a = app(b, base, "dayhub"); R = Relay(a, credits=81); a.js(CRED % 81); a.js("(() => { window.__up = 0; const f = window.scheduleBackup; if (f) window.scheduleBackup = (...x) => { window.__up++; return f(...x); }; })()")
    before = a.js("S.updatedAt || ''"); a.page.wait_for_timeout(30); ask(a); check("asking is no change to the person's things: no backup is started, the date of the last change stays", a.js("S.updatedAt || ''") == before and a.js("window.__up") == 0, (before, a.js("S.updatedAt || ''"), a.js("window.__up")))
    check("...and the count is kept on the phone all the same", a.js("JSON.parse(localStorage.getItem('dayhub.v1')).aiu.log.length") == 1); a.js("aiNote('ask', { credits_left: 70, used: 1 })"); n = a.js("S.aiu.log.length")
    R.text = None; a.js("aiCall('ask', 'x').catch(() => 0)"); a.page.wait_for_timeout(200); check("a reply with no answer in it isn't counted", a.js("S.aiu.log.length") == n, a.js("S.aiu.log.length")); R.text = "ok"
    R.fail = "no AI questions left \u2014 add Hub AI Credits"; ask(a); check("the relay says none are left: the buttons and the pill say so too, and Ask shows why", words(a) == "no credits left" and pill(a) == "✨0" and "No AI questions left" in a.page.inner_text("#askSheet"), (words(a), pill(a), a.page.inner_text("#askSheet")[:300])); a.ctx.close()

    a = app(b, base, "dayhub"); R = Relay(a, credits=79, plan=[5, 30]); a.js(PLANNED); ask(a); a.js("setCredits({ buyer: 'sam@example.com', left: 80 })"); R.plan = [0, 30]; R.credits = 80; ask(a)
    check("another phone used the plan's answers up: a credit paid, so the number is the credits'", line(a) == "✨ Used 1 credit, 79 left" and words(a) == "1 credit · 79 left" and pill(a) == "✨79", (line(a), words(a), pill(a)))
    a.js("(() => { const m = readMeter(); m.pl = 3; m.d = aiDay(); writeMeter(m); aiUseSet('sam@example.com', { plan_left: null, plan_cap: null, credits_left: 79 }); })()"); check("a Hub the plan doesn't cover asks: the number another Hub knew stays", a.js("readMeter().pl") == 3)
    R.credits = None; R.plan = None; R.fail = "your daily AI limit is used up \u2014 try again tomorrow"; ask(a); check("the day's answers are used up: no button goes on saying 3 left", "3" not in words(a), words(a)); a.ctx.close()

    a = app(b, base, "collectionhub"); R = Relay(a, credits=81, cl=[62, 100]); a.js(PLANNED.replace("'dayhub'", "'collectionhub'")); a.js("localStorage.setItem('hub.aimeter', JSON.stringify({ by: 'sam@example.com', at: Date.now() }))"); ya(a); t = text(a)
    check("Collection Hub: its own number is asked for even when another Hub just asked", "62" in t and "null" not in t and R.n("aiuse") == 1, t[:200]); check("Collection Hub: a member isn't sold credits its scans can't use", not a.js("!!document.querySelector('#yaPage .ya-packs')")); shut(a)
    a.js("(() => { clCredSet(8, 100); aiNote('ask', { text: 'x', used: 0, cl_left: undefined }); })()"); check("Collection Hub: a question that costs nothing there says nothing about running out", line(a) == "", line(a)); a.ctx.close()

    a = app(b, base, "familyhub"); R = Relay(a, credits=81); a.js(CRED % 81); check("a parent has the pill", pill(a) == "✨81"); ya(a, 200); a.js("yaTry('tasks')"); a.page.wait_for_timeout(700)
    open1 = a.js("!document.getElementById('fhSheet').classList.contains('hidden')"); a.page.go_back(); a.page.wait_for_timeout(400); check("Family Hub: Try it opens the chores, and Back closes just that", open1 and a.js("document.getElementById('fhSheet').classList.contains('hidden')") and a.js("APP_ID") == "familyhub", (open1, a.page.url))
    a.js("fh().me = 'mia'; save(); render()"); a.page.wait_for_timeout(150); check("a child has no pill", pill(a) is None); ya(a, 200); check("...and sees nothing to buy", not a.js("!!document.querySelector('#yaPage .ya-packs')")); shut(a)
    check("...no count on a button and no line after an answer", words(a) == "" and a.js("(() => { aiNote('ask', { credits_left: 70, used: 1 }); return (document.getElementById('aiLine') || { classList: { contains: () => false } }).classList.contains('on'); })()") is False, words(a))
    R.fail = "no AI questions left \u2014 add Hub AI Credits"; check("...none left is said without 'add credits'", a.js("aiCall('ask', 'x').then(() => '', e => aiSaid(e))") == "No AI answers left", a.js("aiCall('ask', 'x').then(() => '', e => aiSaid(e))")); R.fail = None
    a.js("openSettings(); 0"); a.page.wait_for_timeout(150); bx = a.page.inner_text("#aiBox"); check("...and Settings sells them no credits and has no Your AI button", not a.js("!!document.querySelector('#aiBox [data-ya], #aiBox a[href*=whop]')") and "Credits" not in bx, bx[:300])
    R.plan = [23, 30]; a.js(PLANNED); a.js("drawAiBox()"); bx = a.page.inner_text("#aiBox"); a.js("document.querySelector('#aiBox [data-ai=test]').click()"); a.page.wait_for_timeout(300); check("...with a plan on: no plan's name, nor a count after Test it", "On for this phone" in bx and "Hub Pro" not in bx and "working" in a.page.inner_text("#aiBox") and "left today" not in a.page.inner_text("#aiBox"), a.page.inner_text("#aiBox")[:200]); a.js("closeSettings()")
    R.text = "The dinner with Grandma is at six"; a.js("fh().me = fh().members.find(m => m.role === 'owner').id; save()"); ask(a, "grown-up question"); asked = "grown-up question" in a.page.inner_text("#askSheet"); a.js("fh().me = 'mia'; save(); showAsk()"); t = a.page.inner_text("#askSheet")
    check("the next person in Family Hub doesn't see the last one's question or answer", asked and "grown-up question" not in t and "Grandma" not in t, t[:300])
    a.js("(() => { setProState({}); setCredits({}); fh().me = 'mia'; save(); render(); showAsk(); })()"); t = a.page.inner_text("#askSheet"); a.js("openSettings()"); bx = a.page.inner_text("#aiBox")
    check("the AI off: a child is told to ask a grown-up, with no price and nothing to unlock", "Ask a grown-up" in t and "A grown-up can turn this on" in bx and not BUY.search(t + bx) and not re.search("unlock|Credits", t + bx), (t[:300], bx[:300])); a.ctx.close()
    a = app(b, base, "dayhub"); R = Relay(a, credits=12); a.js(PLANNED); a.js("setCredits({ buyer: 'sam@example.com', left: 12 })"); R.fail = "your daily AI limit is used up \u2014 try again tomorrow (or add Hub AI Credits)"; ask(a); check("the plan's and the credits' answers both used up elsewhere: no button goes on saying 12 left", "12" not in words(a) and a.js("readCredits().left") == 0, words(a)); a.ctx.close()
    a = app(b, base, "collectionhub"); R = Relay(a, credits=96, cl=[62, 100]); a.js(PLANNED.replace("'dayhub'", "'collectionhub'")); a.js("aiNote('ask', { text: 'x', used: 1, credits_left: 95 })"); check("Collection Hub, the day's questions used up: a Hub credit paid, so the line says what's left of those", line(a) == "✨ Used 1 credit, 95 left", line(a)); a.ctx.close()
    notes = json.load(open(os.path.join(T.ROOT, "version.json"), encoding="utf-8"))["notes"]["2.10"]; a = app(b, base, "familyhub"); seen = a.js("n => n.filter(noteForMe)", notes); a.ctx.close(); a = app(b, base, "pethub"); all_ = a.js("n => n.filter(noteForMe)", notes); a.ctx.close()
    check("What's New: the line about Google events isn't shown in Family Hub, whose button is another one", len(all_) == len(notes) and len(seen) == len(notes) - 1 and not any("Google events" in x for x in seen), seen)
    pv = lambda h: open(os.path.join(os.path.dirname(T.ROOT), h, "privacy.html"), encoding="utf-8").read()
    for h in ("jobhub", "cookinghub", "pethub", "familyhub"): check(f"{h}'s privacy page says the email you bought with is sent, and to whom", "The email you bought with and your phone's random id" in pv(h) and "Whop" in pv(h))
    for h, w in (("jobhub", ("save a job with ♥", "employer, place")), ("collectionhub", ("The email you bought with and your phone's random id", "a piece you don't own yet", "up to 3 of its photos", "Claude searches the web", "PCGS")), ("familyhub", ("fair chore rotation", "never what the event is")), ("cookinghub", ("Fill my empty days", "Swap an ingredient"))): check(f"{h}'s privacy page names every AI job it has", all(x in pv(h) for x in w))
    check("no page says the AI helper is the one thing that leaves the phone, now that Google Calendar is on it too", not any("The one thing that leaves" in pv(h) or "Two things leave your phone" in pv(h) for h in ("jobhub", "cookinghub", "collectionhub")))

    a = app(b, base, "homehub"); R = Relay(a, credits=81); a.js(CRED % 81); a.js("openSettings()"); a.page.wait_for_timeout(200); a.page.click("#aiBox [data-ya]"); a.page.wait_for_function("window.__yourAi === true && yaIsOpen()"); a.page.wait_for_timeout(300); a.js("yaTry('value')"); a.page.wait_for_timeout(700)
    check("Try it from Settings: Settings is out of the way", a.js("document.getElementById('sheet').classList.contains('hidden')")); a.ctx.close()
    a = app(b, base, "homehub", more="localStorage.setItem('homehub.mb', JSON.stringify({ off: 1 }));"); R = Relay(a, credits=81); a.js(CRED % 81); ya(a, 900); check("the Marvel Bar switched off: Your AI still has every Try it", not a.js("!!document.getElementById('mbBar')") and a.js("document.querySelectorAll('#yaPage [data-yatry]').length") == a.js("YA_DO.home.length"), text(a)[:400]); a.ctx.close()

    for hid in ("pethub", "cookinghub"):                                      # their page is dark on light, the shared sheets are light on dark
        a = app(b, base, hid); Relay(a, credits=81); a.js(CRED % 81); c = []
        for js, el in (("showAsk()", "#askSheet h2"), ("openSettings()", "#sheet h2"), ("openQA('dump')", "#qa h2")): c.append(a.js(f"(() => {{ {js}; return getComputedStyle(document.querySelector('{el}')).color; }})()"))
        check(f"{hid}: the titles of Ask, Settings and Quick add can be read", all(min(map(int, re.findall(r"\d+", x)[:3])) > 180 for x in c), c); a.ctx.close()
    for hid in ("autohub", "triphub", "cruisehub", "moneyhub", "cookinghub", "jobhub"):
        a = app(b, base, hid, query="?src=play"); a.js("hxLoad(); 0"); a.page.wait_for_function("typeof hxNeedHtml === 'function'"); t = a.js("hxNeedHtml().replace(/<[^>]+>/g, '')"); check(f"Play build, {hid}, AI off: the AI card names no plan", "AI helper" in t and not BUY.search(t), t); a.ctx.close()
    a = app(b, base, "dayhub"); R = Relay(a, credits=81); a.js(CRED % 81); R.fail = "confirm your email on this phone first (⚙ → AI helper)"; ask(a); check("Ask says what the relay needs, not 'try again in a minute'", "Confirm your email on this phone first" in a.page.inner_text("#askSheet"), a.page.inner_text("#askSheet")[:300]); a.ctx.close()
    for hid in ("dayhub", "healthhub", "jobhub", "moneyhub", "autohub"):
        a = app(b, base, hid, query="?src=play"); R = Relay(a, credits=81); a.js(CRED % 81); said = []
        for f in ("no AI questions left \u2014 add Hub AI Credits", "your daily AI limit is used up \u2014 try again tomorrow (or add Hub AI Credits)", "Day Hub Pro isn't active for this phone", "the AI helper for Pro isn't switched on yet"):
            R.fail = f; said.append(a.js("aiCall('ask', 'x').then(() => '', e => e.message)"))
        check(f"Play build, {hid}: no error names a plan or anything to buy", all(said) and not any(BUY.search(x) or "add Hub" in x for x in said), said); a.ctx.close()


STATS = {"model": "claude-haiku-5-5", "days": [{"d": "2026-10-01", "n": 14, "usd": 0.0061, "fails": 1, "tasks": {"ask": {"n": 9, "usd": 0.003}, "cresearch": {"n": 1, "usd": 0.031}}}, {"d": "2026-09-30", "n": 3, "usd": 0.001, "fails": 0, "tasks": {"ask": {"n": 3, "usd": 0.001}}}],
         "months": [{"m": "2026-10", "n": 14, "usd": 0.0361, "fails": 1}], "credits": {"sold": 200, "used": 12, "owed": 188, "taken": 0, "free": 2, "packs": [{"questions": 100, "sold": 2}, {"questions": 500, "sold": 0}]}, "account": {"state": "ok", "since": ""}, "budget": None}
def t_owner(b, base):
    print("\n-- the owner's part")
    a = app(b, base, "dayhub"); R = Relay(a, stats=STATS); a.js(OPT); ya(a); t = text(a)
    check("with the passphrase: today, this month, by job, credits sold / used / owed", all(x in t for x in ("Owner: every Hub together", "14", "answers today", "Researched a piece", "200", "188", "still owed", "2 of them free")), t[-900:]); check("no red when the account is fine", a.js("!document.querySelector('.ya-red')")); shot(a, "owner")
    a.page.fill("#yaPage [name=start]", "12.50"); a.page.click("#yaPage .ya-form button"); a.page.wait_for_timeout(300); s = [x for x in R.asked if x["task"] == "aibudget"]
    check("the balance box sends what was typed, and the countdown shows", len(s) == 1 and s[0]["start"] == 12.5 and s[0]["warn"] == 5 and "$12.50" in text(a), (s and {k: s[0][k] for k in ("start", "warn")}, text(a)[-500:])); shut(a)
    R.stats = {**STATS, "account": {"state": "empty", "since": "2026-10-01"}}; ya(a); check("an empty Claude account is red and plain", "EMPTY" in a.page.inner_text(".ya-red"), text(a)[:200]); shot(a, "owner_empty"); a.page.evaluate("document.querySelector('.ya-own').scrollIntoView()"); shot(a, "owner_numbers"); a.ctx.close()
    a = app(b, base, "dayhub"); R = Relay(a, credits=81, stats=STATS); a.js(CRED % 81); ya(a); check("a customer never sees it, and nothing asks for it", "Owner" not in text(a) and R.n("aistats") == 0, R.asked); a.ctx.close()
    a = app(b, base, "dayhub", query="?src=play"); R = Relay(a, stats=STATS); a.js(OPT); ya(a); check("the Play build never shows it, passphrase or not", "Owner" not in text(a) and R.n("aistats") == 0, text(a)[-200:]); a.ctx.close()


def main():
    args = sys.argv[1:]; only = next((x for x in args if x in M.HUBS), None); parts = [x for x in args if x not in M.HUBS]
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        try:
            for k, f in (("meter", t_meter), ("hubs", lambda b, s: t_hubs(b, s, only)), ("page", t_page), ("money", t_money), ("owner", t_owner), ("review", t_review)):
                if not parts or k in parts: f(b, base)
        finally: b.close()
    check("no script errors along the way", not errors, errors[:5])
    print(f"\n{OK} passed, {FAIL} failed"); sys.exit(1 if FAIL else 0)
if __name__ == "__main__": main()
