"""
SAVE AS: test_hubai.py   LOCATION: C:/MarvelApps/dayhub/tests/test_hubai.py

✨ AI PAGE HELPERS (hubai.js; Scott 11/27: "should be a staple of what we do better", "yup and just make pages use it in cool helpful
way"). For each paid Hub - Auto, Money, Cooking, Job, Trip, Cruise, Family - checks: the ✨ button sits on its page (and not where it
mustn't: a private recipe, a kid's phone); tapping it sends ONE fixed relay task with only that page's data (never the VIN, policy or
confirmation numbers, notes, the cabin, current pay, the resume name, private recipes or what a family event is); the answer card is
labeled as an AI suggestion; the one-tap "use" buttons change only what they say; a phone without the AI helper is told where it comes
from (the plan, web only); an old relay without the task says the helper is coming. Plus: Ask never gets booking confirmation numbers
or the cabin number. Reuses the other suites' sample data (test_auto_tiles, test_money_tiles, test_cooking, test_job, test_trip_tiles,
test_cruise_tiles, test_family_v2).

RUN:   python tests/test_hubai.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
import test_auto_tiles as TA, test_money_tiles as TM, test_cooking as TC, test_job as TJ, test_trip_tiles as TT, test_cruise_tiles as TCR, test_family_v2 as TF
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}")
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}")

def fake(a, answers, unknown=()):
    """The relay, for the x* tasks only (everything else goes to the suite's usual fake relay)."""
    a.ctx._hx = []
    def h(r):
        body = json.loads(r.request.post_data or "{}"); t = body.get("task")
        if t in unknown: a.ctx._hx.append(body); return r.fulfill(json={"error": "unknown task"})
        if t in answers: a.ctx._hx.append(body); return r.fulfill(json={"text": "Sure: " + json.dumps(answers[t])})
        return r.fallback()
    a.ctx.route("**/macros/s/**", h)
def ai_on(a): a.js("localStorage.setItem('dayhub.aipass', 'test-pass')")
def ready(a): a.js("hxLoad()"); a.page.wait_for_function("typeof hxRun === 'function' && typeof hxBlock === 'function'")
def run(a, hid, key, extra_js="''"):
    a.js(f"""(() => {{ let d = document.getElementById('hxTest'); if (!d) {{ d = document.createElement('div'); d.id = 'hxTest'; document.body.appendChild(d); }}
          d.innerHTML = hxBlock({json.dumps(hid)}, {json.dumps(key)}, {extra_js}); }})()""")
    return d_click(a, hid, key)
def d_click(a, hid, key):
    a.js(f"document.querySelector('#hxTest [data-hx=\"{hid}\"]').click()")
    a.page.wait_for_function("k => HX_ANS[k] && !HX_ANS[k].busy", arg=hid + "|" + key)
    a.page.wait_for_timeout(60)
    return a.js("(document.querySelector('#hxTest .hx-card') || {}).innerText || ''")
def use(a):
    a.js("document.querySelector('#hxTest .hx-use').click()"); a.page.wait_for_timeout(150)
    return a.js("(document.querySelector('#hxTest .hx-card') || {}).innerText || ''")
def sent(a, task): return [x for x in a.ctx._hx if x.get("task") == task]
LAB = "AI suggestion - check it before you rely on it"


def main():
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()

        print("\n[the loader: Day Hub never fetches hubai.js; a paid Hub does]")
        a = T.App(b, base, look=None); T.setup(a)
        check("Day Hub (not one of the paid Hubs) doesn't fetch the helpers", not a.js("typeof hxRun === 'function'") and a.js("HX_LOAD === null"))
        a.close()

        print("\n[Auto Hub: What to plan for next]")
        a = TA.app(b, base); ready(a); ai_on(a)
        fake(a, {"xauto_plan": {"items": [{"what": "Oil change", "when": "around 45,000 mi", "why": "About 5,000 miles since the last one", "cost": "$60-$90"},
                                          {"what": "Brake check", "when": "by March", "why": "Pads were done 800 days ago", "cost": "$0-$50"}], "note": "Tires look fine."}})
        check("the button is on the car's Service page (new look) and the classic Service tab", 'data-hx="auto.plan"' in a.js("atService(garage().cars[0])")
              and 'data-hx="auto.plan"' in a.js("(() => { const t = AUTO_TAB; AUTO_TAB = 'service'; const h = carPane(garage().cars[0]); AUTO_TAB = t; return h; })()"))
        t = run(a, "auto.plan", "c1")
        check("the answer card: each item with when + rough cost, the note, labeled, 'rough guesses'", "Oil change" in t and "around 45,000 mi · $60-$90" in t and "Tires look fine." in t
              and LAB in t and "rough guesses, not quotes" in t, t)
        r = sent(a, "xauto_plan")[0]; inp = r.get("input", "")
        check("one request: task xauto_plan, Auto Hub, the car's facts and service history", r.get("app") == "autohub" and r.get("pass") == "test-pass" and '"make":"Sample"' in inp and '"milesNow":42320' in inp and "serviceHistory" in inp, inp[:300])
        check("never the VIN, the policy number, journal notes or service notes", "1FA6P8CF0L5100001" not in inp and "SAMPLE-123" not in inp and "Rattle" not in inp and "Corner shop" not in inp, inp)
        a.close()
        a = TA.app(b, base); ready(a)
        t = run(a, "auto.plan", "c1")
        check("without the AI helper: where it comes from (Auto Hub's own plan) and a link to see it - nothing sent", "The AI helpers come with Auto Hub Pro" in t and "See what's included" in t, t)
        ai_on(a); fake(a, {}, unknown=("xauto_plan",))
        t = d_click(a, "auto.plan", "c1")
        check("a relay without the task yet: 'arrives with the next AI update'", "arrives with the next AI update" in t, t)
        a.close()

        print("\n[Money Hub: this month in 3 lines, limits from real spending]")
        a = TM.money(b, base); ready(a); ai_on(a)
        G = a.js("MH_CATS.find(c => c[0] === 'groceries') ? 'groceries' : MH_CATS[2][0]")
        a.js(f"""(() => {{ const M = mh(); ['2026-08-06', '2026-09-06', '2026-10-06'].forEach((d, i) => M.tx.push({{ id: 'hx' + i, date: d, amt: -(300 + i * 40), what: 'CARD 4111 STORE', cat: '{G}' }})); save(); }})()""")
        fake(a, {"xmoney_month": {"lines": ["You've brought in $2,900 and spent $1,800 so far.", "Dining is above your usual.", "Pause one subscription this week."]},
                 "xmoney_budget": {"cats": [{"cat": G, "limit": 420, "why": "About your usual"}, {"cat": "made-up", "limit": 5}], "note": "Start here and adjust."}})
        check("buttons on Reports and Budgets", 'data-hx="money.month"' in a.js("mvReportsHtml()") and 'data-hx="money.budget"' in a.js("mvBudgetHtml()"))
        t = run(a, "money.month", "2026-11")
        check("this month in 3 numbered lines, labeled, 'Not financial advice'", "You've brought in $2,900" in t and "Pause one subscription" in t and LAB in t and "Not financial advice" in t, t)
        inp = sent(a, "xmoney_month")[0]["input"]
        check("it gets the months' totals by category name - no accounts, no transaction text", '"thisMonth"' in inp and '"before"' in inp and "Everyday Checking" not in inp and "4111" not in inp and "STORE" not in inp, inp[:300])
        t = run(a, "money.budget", "2026-11")
        check("limits it suggests, only real categories (the made-up one is dropped), one 'use' button", "$420 a month" in t and "made-up" not in t and "Use this limit" in t, t)
        inp = sent(a, "xmoney_budget")[0]["input"]
        check("it gets each category's last 3 months", '"spent":[300,340,380]' in inp, inp)
        before = a.js(f"mh().budgets['{G}'] || 0")
        t = use(a)
        check("one tap sets that limit, nothing else", a.js(f"mh().budgets['{G}']") == 420 and before != 420 and "Set 1 monthly limit" in t and not a.js("'made-up' in mh().budgets"), t)
        a.close()

        print("\n[Cooking Hub: swap an ingredient, fill my empty days]")
        a = TC.phone(b, base); ready(a); ai_on(a)
        rid = a.js("ckAll().find(r => !r.mine && r.ing && r.ing.length > 2).id")
        a.js("""(() => { ck().mine.push({ id: 'pr1', t: 'Secret Family Sauce', ing: [['1 cup', 'sugar', '']], steps: ['Mix'], cat: ['dinner'], serves: 2, private: true }); save(); })()""")
        check("the swap button and its ingredient picker on a recipe page", (lambda h: 'data-hx="cook.swap"' in h and 'data-hxsel="cook.swap|' in h)(a.js(f"(() => {{ CK_CUR = '{rid}'; return ckRecHtml(); }})()")))
        check("never on a private recipe", 'data-hx="cook.swap"' not in a.js("(() => { CK_CUR = 'pr1'; return ckRecHtml(); })()"))
        check("the fill button on the week planner", 'data-hx="cook.week"' in a.js("ckWeekHtml()"))
        fake(a, {"xcook_swap": {"swaps": [{"use": "Greek yogurt", "amount": "the same amount", "note": "a little tangier"}], "note": ""},
                 "xcook_week": {"days": [{"day": "2026-10-01", "id": rid, "why": "Quick for a Thursday"}, {"day": "2026-10-02", "id": "pr1", "why": "x"}, {"day": "2026-10-03", "id": "nope"}]}})
        a.js(f"""(() => {{ let d = document.getElementById('hxTest'); if (!d) {{ d = document.createElement('div'); d.id = 'hxTest'; document.body.appendChild(d); }}
              d.innerHTML = hxBlock('cook.swap', '{rid}', hxSwapPick(ckRec('{rid}'))); const s = d.querySelector('select'); s.selectedIndex = 1; }})()""")
        pick = a.js("document.querySelector('#hxTest select').value")
        t = d_click(a, "cook.swap", rid)
        inp = sent(a, "xcook_swap")[0]["input"]
        check("swap: the picked ingredient, the recipe's list; the answer with amounts, labeled", json.loads(inp)["replace"] == pick and len(json.loads(inp)["ingredients"]) > 2 and "Greek yogurt" in t and "the same amount" in t and LAB in t, inp[:200])
        t = run(a, "cook.week", "w")
        inp = sent(a, "xcook_week")[0]["input"]
        check("fill: only the empty days from today, the person's recipes - never a private one", '"day":"2026-10-01"' in inp and "Secret Family Sauce" not in inp and '"id":"pr1"' not in inp, inp[:200])
        check("the card shows only real, non-private recipes", "Secret" not in t and "Thu, Oct 1" in t and "Add these to my week" in t, t)
        t = use(a)
        check("one tap puts them on the week (the private / unknown ones never)", a.js("ck().week['2026-10-01'] && ck().week['2026-10-01'].r") == rid and not a.js("ck().week['2026-10-02']") and "Added 1 dinner to your week" in t, t)
        a.close()

        print("\n[Job Hub: interview prep, a cover-letter opening]")
        a = TJ.phone(b, base); ready(a); ai_on(a)
        a.ctx.grant_permissions(["clipboard-read", "clipboard-write"])
        a.js("""(() => { const x = jhSaveJob(jhJob('gh:acme:1'), 'applied'); x.note = 'Talked to Dana on Tuesday'; x.fuNote = 'Email Dana';
              S.jh.cv.name = 'Sam Secretname'; S.jh.me.curPay = 55555; S.jh.cv.head = 'Operations lead';
              S.jh.cv.exp = [{ id: 'e1', t: 'Dispatch Supervisor', co: 'ShipCo', from: '2024-01', to: '', bul: ['Led a team of 12'] }]; save(); })()""")
        # 11/29: the tracker's letter button became the Application Kit (a whole letter, saved in Cover Letters); job.letter still runs below
        check("the tracker: interview prep + the Application Kit (the full letter lives there now)", (lambda h: 'data-hx="job.prep"' in h and 'data-jhkit="gh:acme:1"' in h and 'data-hx="job.letter"' not in h)(a.js("(() => { JH_CUR = 'gh:acme:1'; return jhTrackHtml(); })()")))
        fake(a, {"xjob_prep": {"qs": [{"q": "How do you keep schedules on track?", "use": "Leading a team of 12 at ShipCo"}], "ask": ["What does a great first 90 days look like?"]},
                 "xjob_letter": {"text": "Leading a dispatch team of 12 at ShipCo taught me to keep busy operations calm and on time."}})
        t = run(a, "job.prep", "gh:acme:1")
        inp = sent(a, "xjob_prep")[0]["input"]
        check("prep: the job and the resume's experience; the questions, what to use, what to ask them", '"title":"Operations Manager"' in inp and "Dispatch Supervisor" in inp
              and "How do you keep schedules on track?" in t and "Leading a team of 12" in t and "Ask them:" in t and LAB in t, t)
        check("never their name, current pay or their notes", "Secretname" not in inp and "55555" not in inp and "Dana" not in inp, inp)
        t = run(a, "job.letter", "gh:acme:1")
        check("the cover-letter opening, built only from the resume, with Copy", "Leading a dispatch team of 12" in t and "Copy it" in t and "Built only from your resume" in t, t)
        t = use(a)
        check("Copy puts it on the clipboard", a.js("navigator.clipboard.readText()").startswith("Leading a dispatch team") and "Copied" in t)
        a.js("S.jh.cv.exp = []; S.jh.cv.head = ''; S.jh.cv.sum = ''; S.jh.cv.skills = []; save()")
        t = run(a, "job.prep", "gh:acme:1"); n = len(sent(a, "xjob_prep"))
        check("an empty resume: says to fill Resume Studio first, nothing sent", "Resume Studio first" in t and n == 1, t)
        a.close()

        print("\n[Trip Hub: plan this day; Ask never gets confirmation numbers]")
        a = TT.trip(b, base); ready(a); ai_on(a)
        tid = a.js("curTrip().id")
        a.js("showDay('2026-10-15')"); a.page.wait_for_timeout(100)
        check("the button is on the day screen", 'data-hx="trip.day"' in a.js("document.getElementById('daySheet').innerHTML"))
        a.js("document.getElementById('daySheet').classList.add('hidden')")
        fake(a, {"xtrip_day": {"steps": [{"t": "9:00 AM", "what": "Breakfast near the lodge", "note": "check hours"}, {"t": "7:30 PM", "what": "Dinner at Trailside Grill", "note": "booked"}], "tip": "Carry water on the trail."}})
        t = run(a, "trip.day", f"{tid}|2026-10-15")
        inp = sent(a, "xtrip_day")[0]["input"]
        check("the plan: times, steps, the tip, labeled, 'Ideas, not bookings'", "9:00 AM" in t and "Breakfast near the lodge" in t and "Carry water" in t and LAB in t and "Ideas, not bookings" in t, t)
        check("it gets the day's bookings with times - never their confirmation numbers", "Trailside Grill" in inp and '"kind":"trip day"' in inp and "D-77" not in inp and "HTL-7731" not in inp, inp)
        ctx = a.js("JSON.stringify(aiContext())")
        check("Ask never gets booking confirmation numbers (fixed 11/27)", "HTL-7731" not in ctx and "CAR-552" not in ctx and "D-77" not in ctx and "Ridgeline Lodge" in ctx, ctx[:200])
        a.close()

        print("\n[Cruise Hub: plan this port day; Ask never gets the cabin number]")
        a = TCR.cruise(b, base); ready(a); ai_on(a)
        tid = a.js("curTrip().id"); a.js("curTrip().cabin = 'C412'; save()")
        a.js("showDay('2027-03-16')"); a.page.wait_for_timeout(100)
        check("the button is on the port day", 'data-hx="trip.day"' in a.js("document.getElementById('daySheet').innerHTML"))
        a.js("document.getElementById('daySheet').classList.add('hidden')")
        fake(a, {"xtrip_day": {"steps": [{"t": "8:30 AM", "what": "Walk to the straw market", "note": "check hours"}, {"t": "2:45 PM", "what": "Back toward the ship", "note": "before head-back"}], "tip": "Bring small bills."}})
        t = run(a, "trip.day", f"{tid}|2027-03-16")
        P = json.loads(sent(a, "xtrip_day")[0]["input"])
        check("a port day: Nassau, arrival, all aboard, the head-back time", P.get("kind") == "cruise port day" and P.get("where") == "Nassau" and P["portDay"]["allAboard"] == "4:30 PM"
              and P["portDay"].get("headBackBy") and "Walk to the straw market" in t, P)
        check("Ask never gets the cabin number (fixed 11/27)", "C412" not in a.js("JSON.stringify(aiContext())"))
        a.close()

        print("\n[Family Hub: a fair chore rotation, this week's dinners (adults only)]")
        a = TF.fam(b, base); ready(a); ai_on(a)
        a.js("(() => { const F = fh(); F.pin = '4321'; F.events.push({ id: 'ev9', title: 'Secret surprise party', day: fhlDays()[1], time: '18:00', who: [], where: '', rep: 'none', vis: 'adults' }); save(); })()")
        check("an adult sees the chore rotation button", 'data-hx="fam.chores"' in a.js("fhTasksHtml()"))
        check("and the dinners button on the meal plan", 'data-hx="fam.meals"' in a.js("(() => { FHL_MV = 'week'; return fhlMealsHtml(); })()"))
        kid = a.js("fhMembers().find(m => m.role === 'child').id"); me0 = a.js("S.fh.me")
        a.js(f"S.fh.me = '{kid}'")
        check("a kid's phone shows neither", 'data-hx="fam.chores"' not in a.js("fhTasksHtml()") and 'data-hx="fam.meals"' not in a.js("fhlMealsHtml()"))
        a.js(f"S.fh.me = '{me0}'")
        fake(a, {"xfam_chores": {"chores": [{"chore": "Take out trash", "who": "Mia", "why": "Her turn"}, {"chore": "Feed the fish", "who": "Ryan", "why": "Swap"}, {"chore": "Fly to Mars", "who": "Ryan"}], "note": "Fair split."},
                 "xfam_meals": {"days": [{"day": a.js("fhlDays()[0]"), "dish": "Taco night", "why": "Quick"}, {"day": a.js("fhlDays()[1]"), "dish": "Slow cooker chili", "why": "Busy evening"}]}})
        t = run(a, "fam.chores", "w")
        inp = sent(a, "xfam_chores")[0]["input"]
        check("rotation: names (adult / kid) and chores; the card shows only real chores and people", '"is":"kid"' in inp and "Take out trash" in inp and "Take out trash → Mia" in t and "Mars" not in t and LAB in t, t)
        check("never the family PIN", "4321" not in inp)
        t = use(a)
        check("one tap moves the chores", a.js("fh().chores.find(c => c.id === 'c1').who") == "mia" and a.js("fh().chores.find(c => c.id === 'c2').who") == "ryan" and "Moved 2 chores" in t, t)
        t = run(a, "fam.meals", "w")
        P = json.loads(sent(a, "xfam_meals")[0]["input"])
        check("dinners: the days with busy evenings marked - never what the event is", any(d["busyEvening"] for d in P["days"]) and "Secret surprise" not in json.dumps(P), P)
        t = use(a)
        check("one tap fills the empty days of the meal plan", a.js("fh().meals[fhlDays()[0]].d") == "Taco night" and "Added 2 dinners to the meal plan" in t, t)
        a.close()

        b.close()
    srv.shutdown()
    real = [e for e in T.ERRORS if "Failed to load resource" not in e]
    check("no page errors", not real, real[:5])
    print(f"\n{OK} passed, {FAIL} failed")
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
