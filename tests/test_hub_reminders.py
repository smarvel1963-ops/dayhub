"""
SAVE AS: test_hub_reminders.py   LOCATION: C:/MarvelApps/dayhub/tests/test_hub_reminders.py

THE REMINDERS EACH HUB WAS MISSING, engine 2.00 (AI Projects cf4ba59b: the right notifications and reminders for each Hub).
Free and on the phone - they join reminderList, so they ring on screen and (Play apps) with the app closed (alarmItems).
What this proves:
- Day Hub: a to-do with a By day rings the evening before (7 PM) and the morning of (the reminder hour, Settings); a done or
  repeating one never does. A countdown rings a week before, the evening before and the morning of. A package rings the morning
  it's due (with its carrier), never once it's marked delivered. The reminder hour moves them.
- Money Hub: a subscription rings 2 days before it renews and the morning of; a cancelled one never. Not in Day Hub.
- Home Hub: a room task with a date rings the evening before and the morning of, with its room. Not in Day Hub.
- Family Hub: a to-do board job with a "by" day rings the morning of - only for people who may see it, never once it's done.
- The closed-app list carries them, and an all-day reminder (these, a bill) no longer says "· in 899 min"; a timed one
  (an event 15 minutes ahead) still says "· in 15 min".
- No page errors.
Drives the real app with the main suite's helpers (fake network, frozen clock: Thu 2026-10-01 6:30 AM Chicago;
Family Hub Thu 2026-11-12 2 PM).

RUN:   python tests/test_hub_reminders.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
import test_family_v2 as FV
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}", flush=True)
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}", flush=True)


def rems(a, prefix):
    return a.js("(p) => reminderList().filter(r => r.key.startsWith(p)).map(r => ({ k: r.key, day: ymd(new Date(r.at)), at: new Date(r.at).toTimeString().slice(0, 5), t: r.title, b: r.body }))", prefix)


def test_day_hub(b, base):
    print("\n-- Day Hub: to-dos with a By day, countdowns, packages, the reminder hour")
    a = T.App(b, base, at="2026-10-01T06:30:00"); T.setup(a)
    a.js("""S.remind.billHour = '09:00';
      S.todos.push({ id: 'cake', title: 'Pick up the cake', done: false, rep: 'none', day: today(), due: '2026-10-02' });
      S.todos.push({ id: 'gone', title: 'Mail the check', done: true, doneDay: today(), rep: 'none', day: today(), due: '2026-10-02' });
      S.todos.push({ id: 'meds', title: 'Take meds', done: false, rep: 'daily', day: today(), due: '2026-10-02' });
      S.todos.push({ id: 'none', title: 'Someday thing', done: false, rep: 'none', day: today() });
      S.countdowns.push({ id: 'beach', title: 'Beach trip', date: '2026-10-08' }, { id: 'party', title: "Mom's party", date: '2026-10-02' });
      S.packages.push({ id: 'p1', name: 'New shoes', num: '1Z999', carrier: 'ups', eta: '2026-10-01', delivered: false },
                      { id: 'p2', name: 'Old box', num: '9400', carrier: 'usps', eta: '2026-10-01', delivered: true });
      save(); render()""")
    R = rems(a, "bxtd:")
    check("the cake: 7 PM tonight + 9 AM tomorrow, nothing else", sorted((r["day"], r["at"]) for r in R) == [("2026-10-01", "19:00"), ("2026-10-02", "09:00")], R)
    check("the words: 'Tomorrow: Pick up the cake' / 'Today: Pick up the cake'", {r["t"] for r in R} == {"✅ Tomorrow: Pick up the cake", "✅ Today: Pick up the cake"}, R)
    check("a done to-do, a repeating one, one with no By day: no reminder", not any(x in r["k"] for r in R for x in ("gone", "meds", "none")))
    C = rems(a, "bxcd")
    check("the beach trip: one week before, this morning", any(r["k"].startswith("bxcdw:beach") and r["day"] == "2026-10-01" and r["at"] == "09:00" and r["t"] == "🎉 One week to Beach trip" for r in C), C)
    check("Mom's party: tonight 7 PM + tomorrow morning", sorted((r["day"], r["at"]) for r in C if "party" in r["k"]) == [("2026-10-01", "19:00"), ("2026-10-02", "09:00")], C)
    P = rems(a, "bxpkg:")
    check("the shoes arrive today: 9 AM, with the carrier", len(P) == 1 and P[0]["t"] == "📦 New shoes arriving today" and P[0]["at"] == "09:00" and "UPS" in P[0]["b"], P)
    a.js("S.remind.billHour = '07:30'; save()")
    check("the reminder hour moves them (7:30)", any(r["at"] == "07:30" and r["day"] == "2026-10-02" for r in rems(a, "bxtd:")) and rems(a, "bxpkg:")[0]["at"] == "07:30")
    check("Day Hub has no Money or Home reminders", not rems(a, "bxsub:") and not rems(a, "bxht:"))
    # the closed-app list, and the words
    a.js("""S.remind.billHour = '09:00'; S.remind.on = true; S.remind.billDays = 2;
      S.bills.push({ id: 'rent', name: 'Rent', amount: 1200, day: 3, paid: '' });
      S.events.push({ id: 'dent', day: '2026-10-01', time: '10:00', title: 'Dentist', where: 'Main St', rep: 'none' }); S.remind.lead = 15; save()""")
    if a.js("can('reminders')"):
        L = a.js("alarmItems()")
        check("the closed-app list carries the new ones", any(x["k"].startswith("bxtd:cake") for x in L) and any(x["k"].startswith("bxcd") for x in L), [x["k"] for x in L])
        check("an all-day reminder never says '· in 899 min' (the new ones, the rent)", not any(" · in " in x["b"] for x in L if x["k"].startswith(("bx", "bill:"))),
              [(x["k"], x["b"]) for x in L if " · in " in x["b"]])
        d = [x for x in L if x["k"].startswith("ev:dent")]
        check("a timed one still says '· in 15 min'", bool(d) and d[0]["b"].endswith("· in 15 min"), d)
    else:
        check("reminders are allowed on this test phone", False, "can('reminders') is false")
    a.close()


def test_money_home(b, base):
    print("\n-- Money Hub renewals, Home Hub room tasks")
    a = T.App(b, base, path=T.MONEYP, at="2026-10-01T06:30:00")
    a.js("""(() => { const M = mh(); S.remind.billHour = '09:00';
      M.subs.push({ id: 's1', name: 'StreamFlix', amt: 15.99, every: 'month', next: '2026-10-03' },
                  { id: 's2', name: 'Old Gym', amt: 30, every: 'month', next: '2026-10-01', off: '2026-09-01' },
                  { id: 's3', name: 'Cloud Photos', amt: 2.99, every: 'month', next: '2026-10-01' }); save(); })()""")
    S = rems(a, "bxsub:")
    s1 = sorted([r for r in S if ":s1:" in r["k"]], key=lambda r: r["day"])
    check("StreamFlix renews Sat: a heads-up 2 days before (this morning) and the morning of", len(s1) == 2 and (s1[0]["day"], s1[0]["at"], s1[1]["day"]) == ("2026-10-01", "09:00", "2026-10-03")
          and s1[0]["t"] == "🔁 StreamFlix renews in 2 days" and "$15.99" in s1[0]["b"] and "cancel" in s1[0]["b"] and s1[1]["t"] == "🔁 StreamFlix renews today", S)
    check("Cloud Photos renews today: the morning of", any(":s3:" in r["k"] and r["t"] == "🔁 Cloud Photos renews today" for r in S), S)
    check("a cancelled one (Old Gym) never", not any(":s2:" in r["k"] for r in S), S)
    a.close()

    h = T.App(b, base, path=T.HOMEP, at="2026-10-01T06:30:00")
    h.js("""(() => { const H = house(); S.remind.billHour = '09:00';
      H.spaces.push({ id: 'sp1', name: 'Basement', icon: '🏚️', key: 'basement', area: 'systems', floor: '', items: [], notes: '',
        tasks: [{ id: 'h1', title: 'Change HVAC filter', due: '2026-10-02', every: '', done: false }, { id: 'h2', title: 'Test sump pump', due: '2026-10-02', every: '', done: true }] });
      save(); })()""")
    Hm = rems(h, "bxht:")
    check("the HVAC filter: 7 PM tonight + 9 AM tomorrow, with its room", sorted((r["day"], r["at"]) for r in Hm) == [("2026-10-01", "19:00"), ("2026-10-02", "09:00")]
          and all(r["b"] == "Basement" for r in Hm) and any(r["t"] == "🧰 Tomorrow: Change HVAC filter" for r in Hm), Hm)
    check("a done room task never", not any("h2" in r["k"] for r in Hm))
    h.close()


def test_family(b, base):
    print("\n-- Family Hub: the to-do board")
    a = FV.fam(b, base)
    a.js("""(() => { const F = fh(), t = today(), me = fhMe().id; S.remind.billHour = '09:00';
      F.todos.push({ id: 'f1', title: 'Sign the field trip form', who: 'mia', due: t, st: 'todo', vis: '', by: me, at: Date.now() });
      F.todos.push({ id: 'f2', title: 'Plan the surprise party', who: '', due: addDays(t, 1), st: 'doing', vis: 'adults', by: me, at: Date.now() });
      F.todos.push({ id: 'f3', title: 'Return the library books', who: '', due: t, st: 'done', vis: '', by: me, at: Date.now() });
      save(); })()""")
    R = rems(a, "fhtd:")
    check("the field trip form: this morning, Mia's job", any(r["k"].startswith("fhtd:f1") and r["t"] == "📌 Today: Sign the field trip form" and r["b"] == "Mia · To-do board" for r in R), R)
    check("the adults-only party job, tomorrow morning", any(r["k"].startswith("fhtd:f2") and r["at"] == "09:00" for r in R), R)
    check("a done job never", not any(r["k"].startswith("fhtd:f3") for r in R))
    FV.use(a, "mia")
    R = rems(a, "fhtd:")
    check("Mia's phone: her job, never the adults-only one", any(r["k"].startswith("fhtd:f1") for r in R) and not any(r["k"].startswith("fhtd:f2") for r in R), R)
    a.close()


def main():
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for t in (test_day_hub, test_money_home, test_family):
            try: t(b, base)
            except Exception as e: check(f"{t.__name__} ran to the end", False, repr(e)[:400])
        b.close()
    srv.shutdown()
    real = [e for e in T.ERRORS if "ERR_INTERNET_DISCONNECTED" not in e and "Failed to load resource" not in e]
    check("no page / console errors", not real, "\n        " + "\n        ".join(real[:10]))
    print(f"\n{OK} passed, {FAIL} failed")
    return 1 if FAIL else 0


if __name__ == "__main__":
    sys.exit(main())
