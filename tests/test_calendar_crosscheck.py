"""
SAVE AS: test_calendar_crosscheck.py   LOCATION: C:/MarvelApps/dayhub/tests/test_calendar_crosscheck.py

TO-DOS x CALENDAR, engine 1.99 (AI Projects 821be377: tie the calendars into the apps and cross-check the to-do list against them).
A gentle note on the to-do list - never a block, never a change to a to-do or an event:
- a to-do that is already on the calendar ("Call the dentist" / "Dentist appointment Mon 3 PM");
- a to-do due on a day that is already full (5+ timed things or 7+ hours), with a lighter day before it when there is one;
- (Day Hub engine) today is full and 3+ to-dos are open.
What this proves:
- The matching rule: two shared words, or the one word that names it; "Mow the lawn" is not "Lawn party". How full a day is.
- Day Hub: a one-off to-do can have a "By" day (the + sheet); the row says "by Saturday"; a repeating one never keeps a By day.
- The notes show on the to-do card (classic look and the new look), at most 3; ✕ hides one on this phone and it stays hidden;
  the to-do and the event are never changed and the to-do can still be ticked. Repeating to-dos are not checked.
- Family Hub: the to-do board gets the same note against the family calendar - only events the person may see.
- 320 px fits; no page errors.
Drives the real app with the main suite's helpers (fake network, frozen clock: Thu 2026-10-01 6:30 AM Chicago for Day Hub,
Thu 2026-11-12 2 PM for Family Hub).

RUN:   python tests/test_calendar_crosscheck.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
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

NOTES = "() => [...document.querySelectorAll('.bx-calx-n')].map(n => n.innerText.replace('✕', '').trim())"


def test_units(b, base):
    print("\n-- The matching rule and how full a day is")
    a = T.App(b, base, at="2026-10-01T06:30:00"); T.setup(a)
    same = [("Call the dentist", "Dentist appointment", True), ("Buy milk", "Milk", True), ("Pick up dry cleaning", "Dry cleaning pickup", True),
            ("Mow the lawn", "Lawn party", False), ("Book flights to Denver", "Denver flights", True), ("Email Bob", "Lunch with Sara", False),
            ("", "Dentist", False), ("Renew car registration", "Car wash", False), ("Clean the garage", "Garage cleaning day", True), ("Renew passport", "Passport office", False), ("Get the kids' shoes", "Shoe shopping with kids", True)]
    for x, y, want in same:
        got = a.js("([x, y]) => bxSameThing(x, y)", [x, y])
        check(f"'{x}' vs '{y}' -> {want}", got == want, got)
    L = a.js("bxLoad([{t:'08:00'},{t:'09:00'},{t:'10:00'},{t:'11:00'},{t:'12:00'},{t:null}])")
    check("5 timed things = full (the untimed one doesn't count)", L["n"] == 5 and a.js("bxFull(bxLoad([{t:'08:00'},{t:'09:00'},{t:'10:00'},{t:'11:00'},{t:'12:00'}]))"), L)
    check("two 4-hour shifts = full", a.js("bxFull(bxLoad([{t:'06:00', end:'10:00'},{t:'13:00', end:'17:00'}]))"))
    check("two short things = not full", not a.js("bxFull(bxLoad([{t:'09:00'},{t:'15:00'}]))"))
    check("the words: a crude plural, stop words out", a.js("[...bxWords('Pick up the groceries for Mom')].join()") == "grocerie,mom", a.js("[...bxWords('Pick up the groceries for Mom')].join()"))
    a.close()


def test_day_hub(b, base):
    print("\n-- Day Hub: the By day, the notes, the X")
    a = T.App(b, base, at="2026-10-01T06:30:00"); T.setup(a)
    T.open_mini(a, "todos")
    a.qa("todo", {"title": "Wash the car", "rep": "none", "due": "2026-10-03"})
    t = a.js("S.todos.find(x => x.title === 'Wash the car')")
    check("a one-off to-do keeps its By day", t and t.get("due") == "2026-10-03", t)
    c = a.card("todos")
    check("the row says 'by Saturday'", "by Saturday" in c, c[:300])
    a.qa("todo", {"title": "Take vitamins", "rep": "daily", "due": "2026-10-03"})
    t2 = a.js("S.todos.find(x => x.title === 'Take vitamins')")
    check("a repeating to-do never keeps a By day", t2 and "due" not in t2, t2)
    check("no note yet: nothing on the calendar", not a.js(NOTES), a.js(NOTES))

    # the same thing on the calendar
    a.qa("todo", {"title": "Call the dentist", "rep": "none"})
    a.js("""S.events.push({ id: 'ev1', day: '2026-10-05', time: '15:00', title: 'Dentist appointment', where: '', rep: 'none' }); save(); render()""")
    n = a.js(NOTES)
    check("a note: the dentist is on the calendar too", any("Call the dentist" in x and "Dentist appointment" in x and "on your calendar too" in x for x in n), n)
    check("it says the day and time (Monday Oct 5 3:00 PM)", any("Monday" in x and "Oct 5" in x and "3:00" in x for x in n), n)
    # a full Saturday: 5 things with a time
    a.js("""for (let i = 0; i < 5; i++) S.events.push({ id: 'sat' + i, day: '2026-10-03', time: String(8 + 2 * i).padStart(2, '0') + ':00', title: ['Soccer', 'Brunch', 'Haircut', 'Party', 'Movie'][i], where: '', rep: 'none' });
      save(); render()""")
    n = a.js(NOTES)
    full = [x for x in n if "Wash the car" in x]
    check("a note: the car wash is due on a full day", bool(full) and "already full" in full[0] and "5 things" in full[0], n)
    check("it points to a lighter day before it", bool(full) and ("Today" in full[0] or "Tomorrow" in full[0] or "Friday" in full[0]) and "lighter" in full[0], full)
    check("the vitamins (repeating) are never checked", not any("vitamins" in x for x in n), n)
    check("nothing changed: to-dos and events as they were", a.js("S.todos.length") == 3 and a.js("S.events.length") == 6
          and a.js("S.todos.every(x => !x.done)") and a.js("S.events.find(e => e.id === 'ev1').day") == "2026-10-05")
    # ✕ hides it, on this phone, for good
    before = len(n)
    a.page.click('.bx-calx-n:has-text("Call the dentist") [data-calxno]'); a.page.wait_for_timeout(250)
    n2 = a.js(NOTES)
    check("✕ hides that note", len(n2) == before - 1 and not any("Call the dentist" in x for x in n2), n2)
    check("it's kept on this phone", "dup|" in (a.js("localStorage.getItem(APP_ID + '.calx')") or ""))
    a.js("render()")
    check("it stays hidden after a redraw", not any("Call the dentist" in x for x in a.js(NOTES)))
    check("the to-do is still there and not ticked", a.js("!!S.todos.find(x => x.title === 'Call the dentist' && !x.done)"))
    # never in the way: the to-do still ticks
    tid = a.js("S.todos.find(x => x.title === 'Wash the car').id")
    a.page.click(f'[data-card="todos"] [data-tick="{tid}"]'); a.page.wait_for_timeout(500)     # the card redraws after the tick animation (220 ms)
    check("the car wash still ticks off", a.js("S.todos.find(x => x.title === 'Wash the car').done") is True)
    check("its note goes once it's done", not any("Wash the car" in x for x in a.js(NOTES)), a.js(NOTES))

    # today full + 3 open
    a.js("""for (let i = 0; i < 5; i++) S.events.push({ id: 'td' + i, day: today(), time: String(9 + i).padStart(2, '0') + ':00', title: 'Block ' + 'ABCDE'[i], where: '', rep: 'none' });
      ['Fix the gate', 'Return library books', 'Order printer ink'].forEach(t => S.todos.push({ id: uid(), title: t, done: false, rep: 'none', day: today() })); save(); render()""")
    n = a.js(NOTES)
    check("today is full + 3 open to-dos -> one gentle note", any("Today is full" in x for x in n), n)
    check("at most 3 notes show", len(n) <= 3, n)
    a.close()


def test_new_look_and_small(b, base):
    print("\n-- The new look (Tasks) and a 320 px phone")
    a = T.App(b, base, at="2026-10-01T06:30:00", width=320, height=740); T.setup(a)
    a.js("""S.todos.push({ id: 'x1', title: 'Renew passport', done: false, rep: 'none', day: today(), due: '2026-10-09' });
      S.events.push({ id: 'p1', day: '2026-10-07', time: '10:00', title: 'Renew passport - post office', where: '', rep: 'none' }); save(); render()""")
    c = a.card("todos")
    check("the classic card shows the note", "on your calendar too" in c and "Renew passport - post office" in c, c[:300])
    check("the row says 'by Oct 9' (more than 6 days away)", "by Oct 9" in c, c[:300])
    fits = a.js("document.documentElement.scrollWidth <= innerWidth + 1 && [...document.querySelectorAll('.bx-calx')].every(e => e.scrollWidth <= e.clientWidth + 1)")
    check("fits 320 px", fits)
    if a.js("typeof shellGo === 'function'"):
        a.js("S.look = 'new'; save(); render()") if a.js("'look' in S") else None
        if a.js("typeof shellOn === 'function' && shellOn()"):
            a.js("shellGo('tasks')"); a.page.wait_for_timeout(250)
            check("the new look's Tasks shows it too", bool(a.js(NOTES)), a.js(NOTES))
    a.close()


def test_family(b, base):
    print("\n-- Family Hub: the to-do board against the family calendar")
    a = FV.fam(b, base)
    a.js("""(() => { const F = fh(), t = today(), add = d => addDays(t, d);
      F.todos.push({ id: 'ft1', title: 'Clean the garage', who: '', due: add(4), st: 'todo', vis: '', by: fhMe().id, at: Date.now() });
      F.todos.push({ id: 'ft2', title: 'Plan the bake sale', who: '', due: add(2), st: 'todo', vis: '', by: fhMe().id, at: Date.now() });
      F.events.push({ id: 'g1', title: 'Garage cleaning day', date: add(4), time: '09:00', kind: 'family', rep: 'none', until: '', where: '', note: '', vis: '', who: [], skip: [] });
      F.events.push({ id: 'g2', title: 'Bake sale meeting', date: add(1), time: '19:00', kind: 'family', rep: 'none', until: '', where: '', note: '', vis: 'adults', who: [], skip: [] });
      save(); render(); showFh('todo'); })()""")
    a.page.wait_for_timeout(250)
    n = a.js(NOTES)
    check("the board says the garage is on the calendar", any("Clean the garage" in x and "Garage cleaning day" in x for x in n), n)
    check("an adult sees the adults-only bake sale match", any("Plan the bake sale" in x and "Bake sale meeting" in x for x in n), n)
    FV.use(a, "mia"); a.js("showFh('todo')"); a.page.wait_for_timeout(200)
    n = a.js(NOTES)
    check("a kid never sees an adults-only event in a note", not any("Bake sale meeting" in x for x in n), n)
    FV.use(a, a.js("S.fh.members.find(m => m.role === 'owner').id")); a.js("showFh('todo')"); a.page.wait_for_timeout(200)
    a.page.click('.bx-calx-n:has-text("Clean the garage") [data-calxno]'); a.page.wait_for_timeout(250)
    check("✕ hides it on the board", not any("Clean the garage" in x for x in a.js(NOTES)), a.js(NOTES))
    check("the board still shows the job", "Clean the garage" in a.page.inner_text("#fhSheet"))
    check("nothing changed on the board", a.js("fh().todos.length") == 2 and a.js("fh().todos.every(x => x.st === 'todo')"))
    check("no sideways scroll", not FV.hscroll(a))
    a.close()


def main():
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for t in (test_units, test_day_hub, test_new_look_and_small, test_family):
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
