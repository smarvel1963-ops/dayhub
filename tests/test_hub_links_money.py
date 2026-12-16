"""
SAVE AS: test_hub_links_money.py   LOCATION: C:/MarvelApps/dayhub/tests/test_hub_links_money.py

WHAT WAS PAID IN THE OTHER HUBS, SHOWN IN MONEY HUB (hublinks.js hlPaid, moneyviz.js mvFamily; v2.15, link 3 of Scott's 12/13 plan). Trip Hub,
Cruise Hub, Home Hub's projects and Collection Hub, each only after a Yes. Checks: a phone without them downloads nothing; one question per Hub; the
right amounts in the right month; nothing counted twice (a trip in two Hubs, an entry already in Money Hub, the same fill-up in Auto Hub); a cost with
no date is never in a month; none of it moves a Money Hub number, its AI or its Google Sheet; nothing written to the other Hubs; Hub family off and the
Play app; crafted records; small phones. Made-up people and prices only, no network, frozen clock (Tue 2026-10-20).

RUN:   python tests/test_hub_links_money.py [section ...]     (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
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

AT = "2026-10-20T14:00:00"
TRIPS = {"trips": [
    {"id": "t1", "type": "trip", "name": "Denver", "start": "2026-11-05", "end": "2026-11-09", "total": 900,
     "payments": [{"id": "p1", "day": "2026-10-03", "amt": 310.5, "note": "deposit"}, {"id": "p2", "day": "2026-09-12", "amt": 100}, {"id": "p3", "day": "2026-10-28", "amt": 77}],
     "costs": [{"id": "c1", "cat": "hotel", "what": "Sample Inn", "amt": 240, "paid": True}, {"id": "c2", "cat": "parking", "amt": 45, "paid": True}, {"id": "c3", "cat": "excursion", "amt": 500, "paid": False}], "spends": []},
    {"id": "t2", "type": "trip", "name": "Old road trip", "start": "2025-06-01", "end": "2025-06-05", "costs": [{"id": "c9", "amt": 999, "paid": True}]},
    {"id": "t3", "type": "trip", "name": "Sample Cruise", "start": "2026-10-10", "end": "2026-10-17", "payments": [{"id": "p9", "day": "2026-10-02", "amt": 50}]}]}
CRUISES = {"trips": [
    {"id": "k1", "type": "cruise", "name": "Sample Cruise", "start": "2026-10-10", "end": "2026-10-17", "total": 1000, "payments": [{"id": "q1", "day": "2026-10-02", "amt": 600}],
     "spends": [{"id": "s1", "day": "2026-10-12", "amt": 18.25, "cat": "Drinks"}, {"id": "s2", "day": "2026-10-13", "amt": 64, "cat": "Excursions"}], "costs": [{"id": "x1", "cat": "insurance", "amt": 89, "paid": True}]}]}
HOME = {"house": {"setup": True, "projects": [{"id": "pr1", "name": "Kitchen paint", "status": "doing", "budget": 900, "spent": 412.4}, {"id": "pr2", "name": "Deck", "status": "done", "doneOn": "2026-08-01", "spent": 150},
    {"id": "pr3", "name": "Old fence", "status": "done", "doneOn": "2025-01-01", "spent": 700}, {"id": "pr4", "name": "Patio idea", "status": "idea", "budget": 5000}]}, "bills": [{"name": "Water", "amount": 41, "day": 12}]}
COLL = {"cl": {"setup": True, "items": {
    "a1": {"t": "1921 Sample Dollar", "cat": "coins", "cost": 38, "bought": "2026-10-11", "keep": "KEEPSECRET", "notes": "NOTESECRET", "cert": "CERTSECRET", "exp": [{"d": "2026-10-15", "what": "Grading", "amt": 22}, {"d": "", "what": "Sleeves", "amt": 6}]},
    "a2": {"t": "Sample Comic #1", "cat": "comics", "cost": 120, "bought": "", "vals": [{"d": "2026-10-01", "lo": 7777, "hi": 8888}]},
    "a3": {"t": "No price yet", "cat": "cards", "cost": 0, "bought": "2026-10-11"}}}}
ALL = {"triphub.v1": TRIPS, "cruisehub.v1": CRUISES, "homehub.v1": HOME, "collectionhub.v1": COLL}
ON = {"mtrip": 1, "mcruise": 1, "mhome": 1, "mcoll": 1}
SEED = r"""(() => { S.name = 'Sam'; S.seenVersion = '99'; const M = mh(); M.setup = '2026-09-01'; M.accounts = [{ id: 'a1', kind: 'checking', name: 'Everyday Checking', bal: 2140, at: '2026-10-19' }];
  S.payday = { freq: 'biweekly', next: '2026-10-23', amount: 1000 }; S.bills = [{ id: 'b1', name: 'Rent', amount: 900, day: 1, paid: '2026-10', auto: false, cat: 'housing', url: '' }];
  M.tx = [{ id: 't1', date: '2026-10-19', amt: -24.8, what: 'Corner Market', cat: 'groceries', acct: 'a1' }]; return 0; })()"""
raw = lambda a, k: a.js(f"localStorage.getItem('{k}')")
loaded = lambda a: a.js("[...document.scripts].some(s => (s.src || '').split('?')[0].endsWith('/hublinks.js'))")
fam = lambda a, m="2026-10": a.js(f"mvFamily('{m}')")
costs = lambda a, m="2026-10": [(x["date"], x["what"], x["amt"], x["hub"]) for x in fam(a, m)["costs"]]
loose = lambda a: [(x["what"], x["sub"], x["amt"], x["hub"]) for x in fam(a)["loose"]]
totals = lambda a: a.js("JSON.stringify([monthTotals('2026-10'), monthTotals('2026-09'), budgetRows('2026-10'), cashNow(), netWorth(), billsLeft('2026-10-20'), mvForecast('2026-10-20', 60, {}).pts.map(p => p.bal)])")


def go(a, path=T.MONEYP, wait=True):
    a.page.goto(a.base + path); a.page.wait_for_function("typeof render === 'function' && document.querySelector('#hero .greet')")
    if wait: a.page.wait_for_function("typeof hlOn === 'function'", timeout=15000)
    a.js("try { if (briefOpen()) document.querySelector('[data-brief=go]').click(); } catch (e) {}; render(); 0"); a.page.wait_for_timeout(120)

def phone(b, base, recs, links=None, path=T.MONEYP, more="", wait=None, **kw):
    a = T.App(b, base, path=path, at=AT, **kw); a.base = base
    a.js(SEED); a.js("([r, l]) => { for (const k in r) localStorage.setItem(k, JSON.stringify(r[k])); if (l) S.links = l; 0; }", [recs, links])
    if more: a.js(more)
    a.js("save(); 0"); go(a, path, bool(recs) if wait is None else wait); return a

def spend(a): a.js("showMh('spend'); 0"); a.page.wait_for_timeout(150); return a.page.inner_text("#mhSheet .mv-fam") if a.js("!!document.querySelector('#mhSheet .mv-fam')") else ""


def t_none(b, base):
    print("\n-- None of those Hubs on this phone: nothing new")
    a = phone(b, base, {}); a.page.wait_for_timeout(400); check("hublinks.js isn't fetched, no question, no section", not loaded(a) and "Your other Hubs" not in a.page.inner_text("#cards") and spend(a) == ""); a.close()
    a = phone(b, base, {"triphub.v1": {"trips": [{"id": "z", "name": "Free trip", "start": "2026-11-01", "end": "2026-11-02", "total": 500}]}, "homehub.v1": {"house": {"projects": [{"id": "pr4", "name": "Patio idea", "budget": 5000}]}}})
    check("a trip with nothing paid, a project with nothing spent: nothing to ask", a.js("hlAskHtml()") == "" and a.js("hlSettingsHtml()") == ""); a.close()


def t_ask(b, base):
    print("\n-- One question for each Hub, and nothing shows before a Yes")
    a = phone(b, base, ALL); before = {k: raw(a, k) for k in ALL}; t = a.page.inner_text("#cards")
    check("asked by name, about money", all(x in t for x in ("Trip Hub is on this phone. Show what you've paid for trips here?", "Cruise Hub is on this phone.", "Home Hub is on this phone. Show what you've spent on home projects here?", "Collection Hub is on this phone. Show what you've paid for your pieces here?")), t[:700])
    check("nothing yet, only Home Hub's bill as before", costs(a) == [] and loose(a) == [] and [x["name"] for x in fam(a)["bills"]] == ["Water"], fam(a))
    a.page.click('[data-hlset="mcoll:1"]'); a.page.wait_for_timeout(120)
    check("Yes to Collection: its costs are in Transactions", "Your collection's costs are in Transactions now" in a.page.inner_text("#toast") and len(costs(a)) == 2 and "1921 Sample Dollar" in spend(a), costs(a))
    a.js("hideMh(); 0")
    a.page.click('[data-hlset="mtrip:0"]'); a.page.wait_for_timeout(120); go(a); t = a.page.inner_text("#cards")
    check("opened again: neither asked again, the others still are", "Trip Hub is on this phone" not in t and "Show what you've paid for your pieces here?" not in t and "Cruise Hub is on this phone" in t)
    check("the answers are Money Hub's own", json.loads(raw(a, "moneyhub.v1")).get("links") == {"mcoll": 1, "mtrip": 0}, json.loads(raw(a, "moneyhub.v1")).get("links"))
    a.js("openSettings(); 0"); check("Settings -> Hub family: Show here from, a switch each", "Show here from" in a.page.inner_text("#famBox") and a.js("[...document.querySelectorAll('#famBox [data-hllink]')].map(x => x.dataset.hllink + x.checked).join()").startswith("mtripfalse,mcruisefalse,mhomefalse,mcolltrue"), a.page.inner_text("#famBox")[:600])
    check("...says nothing about reminders or family events there", "reminders" not in a.js("hlSettingsHtml()") and "dults-only" not in a.js("hlSettingsHtml()"))
    a.page.click('#famBox [data-hllink="mtrip"]'); a.page.wait_for_timeout(120); check("a switch turned on there works", any("Denver" in x[1] for x in costs(a)))
    check("the other Hubs' records untouched", {k: raw(a, k) for k in ALL} == before); a.close()


def t_paid(b, base):
    print("\n-- The right amounts, in the right month")
    a = phone(b, base, ALL, {}); base_totals = totals(a); a.close()
    a = phone(b, base, ALL, ON); C = costs(a)
    check("October: trip payment, cruise fare and on-board spending, the coin and its grading", C == [("2026-10-15", "Grading · 1921 Sample Dollar", 22, "Collection Hub"), ("2026-10-13", "Excursions · Sample Cruise", 64, "Cruise Hub"), ("2026-10-12", "Drinks · Sample Cruise", 18.25, "Cruise Hub"),
        ("2026-10-11", "1921 Sample Dollar", 38, "Collection Hub"), ("2026-10-03", "Payment · Denver", 310.5, "Trip Hub"), ("2026-10-02", "Payment · Sample Cruise", 50, "Trip Hub"), ("2026-10-02", "Payment · Sample Cruise", 600, "Cruise Hub")], C)
    check("the cruise is in both Hubs: the $50 only Trip Hub has isn't lost", sum("Sample Cruise" in x[1] for x in C) == 4)
    check("a payment dated later this month isn't paid yet", not any(x[2] == 77 for x in C))
    check("September: just that month's payment", costs(a, "2026-09") == [("2026-09-12", "Payment · Denver", 100, "Trip Hub")], costs(a, "2026-09"))
    L = loose(a)
    check("no date: own lines, not in the month", sorted(L) == sorted([("Denver", "2 costs marked paid", 285, "Trip Hub"), ("Sample Cruise", "1 cost marked paid", 89, "Cruise Hub"), ("Kitchen paint", "project, spent so far", 412.4, "Home Hub"), ("Deck", "project done", 150, "Home Hub"), ("Your collection", "2 with no date", 126, "Collection Hub")]), L)
    check("not paid yet ($500) and what ended over a year ago ($999, $700) stay out", not any(x[2] in (500, 999, 700) for x in L + C))
    check("no Money Hub number moved", totals(a) == base_totals, (totals(a), base_totals))
    t = spend(a)
    check("in Transactions: the month's total is the dated ones only", "$1,102.75 this month" in t, t[:500])
    check("...and the others say they're in no month", "Paid, with no date" in t and "They aren't in any month's total. With no date, Money Hub can't tell if they're in your own entries too." in t and "$285" in t, t[-700:])
    check("...every Hub named, read not copied", "Read from Collection Hub, Cruise Hub, Trip Hub and Home Hub on this phone - not copied into your own entries" in t, t[-400:])
    check("a tap on a row opens that Hub", a.js("[...document.querySelectorAll('#mhSheet .mv-fam a.mv-tx')].every(x => x.dataset.famopen === '1' && /(triphub|cruisehub|homehub|collectionhub)\\/$/.test(new URL(x.href).pathname))") and a.js("document.querySelectorAll('#mhSheet .mv-fam a.mv-tx').length") == 12)
    everything = t + json.dumps(fam(a)) + a.page.content()
    for s in ("KEEPSECRET", "NOTESECRET", "CERTSECRET", "7777", "8888", "8,332", "Sample Inn"): check(f"never shown: {s}", s not in everything)
    check("what the collection is worth stays out of net worth", a.js("netWorth()") == 2140)
    print("\n-- What Money Hub sends or keeps")
    d = raw(a, "moneyhub.v1"); check("nothing copied into Money Hub's record", not any(w in d for w in ("Denver", "Sample Cruise", "Kitchen", "1921")))
    ctx = a.js("JSON.stringify(aiContext())"); check("its AI helper isn't told", not any(w in ctx for w in ("Denver", "Sample Cruise", "Kitchen", "1921")), ctx[:300])
    check("nothing in its reports' rows", not any(w in a.js("JSON.stringify(mh().tx)") for w in ("Denver", "Cruise")))
    a.close()


def t_twice(b, base):
    print("\n-- Already in Money Hub: not shown again")
    TX = lambda L: "mh().tx.push(...%s.map(([date, amt], i) => ({ id: 'n' + i, date, amt, what: 'Card purchase', cat: 'other', acct: 'a1' })))" % json.dumps(L)
    one = lambda a: [(x[0], x[2]) for x in costs(a) if "Denver" in x[1]]
    for day, amt, shown, why in (("2026-10-03", -310.5, False, "the same day"), ("2026-10-06", -310.5, False, "3 days later, when the bank posts it"), ("2026-10-12", -310.5, True, "9 days later = something else"), ("2026-10-03", 310.5, True, "money IN of the same amount"), ("2026-10-03", -310.51, True, "a cent off")):
        a = phone(b, base, {"triphub.v1": TRIPS}, {"mtrip": 1}, more=TX([[day, amt]])); check(f"{why}: {'shown' if shown else 'not shown again'}", bool(one(a)) is shown, one(a)); a.close()
    two = {"trips": [{"id": "t", "name": "Denver", "start": "2026-11-05", "end": "2026-11-09", "payments": [{"id": "a", "day": "2026-10-03", "amt": 50}, {"id": "b", "day": "2026-10-04", "amt": 50}]}]}
    a = phone(b, base, {"triphub.v1": two}, {"mtrip": 1}, more=TX([["2026-10-04", -50]])); check("two $50 payments, one already there: the other one shows, the same day goes first", one(a) == [("2026-10-03", 50)], one(a)); a.close()
    print("\n-- The same fill-up in Auto Hub and on the trip")
    auto = {"garage": {"cars": [{"year": 2020, "make": "Ford", "model": "F-150", "fuel": [{"date": "2026-10-08", "cost": 41.2}], "services": [], "papers": []}]}}
    trip = {"trips": [{"id": "t", "name": "Lake", "start": "2026-10-08", "end": "2026-10-09", "spends": [{"id": "g", "day": "2026-10-08", "amt": 41.2, "cat": "Other"}, {"id": "h", "day": "2026-10-08", "amt": 12, "cat": "Dining"}]}]}
    a = phone(b, base, {"autohub.v1": auto, "triphub.v1": trip}, {"mtrip": 1}); check("once, as Auto Hub's gas; lunch still shows", sorted((x[1], x[2]) for x in costs(a)) == [("Dining · Lake", 12), ("⛽ Gas · 2020 Ford F-150", 41.2)], costs(a)); a.close()
    trip["trips"][0]["spends"] += [{"id": "i", "day": "2026-10-08", "amt": 41.2, "cat": "Dining"}, {"id": "j", "day": "2026-10-08", "amt": 41.2, "cat": "Other", "note": "parking"}]
    a = phone(b, base, {"autohub.v1": auto, "triphub.v1": trip}, {"mtrip": 1}); C = [x for x in costs(a) if x[2] == 41.2]
    check("one fill-up hides one line: a dinner of the same price stays, and so does the second one", len(C) == 3 and sum("Dining" in x[1] for x in C) == 1 and sum("Gas" in x[1] for x in C) == 1, C); a.close()
    a = phone(b, base, {"autohub.v1": auto, "triphub.v1": trip}, {"mtrip": 1}, more=TX([["2026-10-08", -41.2]])); C = [x for x in costs(a) if x[2] == 41.2]
    check("that fill-up is in Money Hub too: its one entry covers the gas in both, not the dinner", sorted(x[1] for x in C) == ["Dining · Lake", "Other · Lake"], C); a.close()
    print("\n-- Near the 1st: one entry hides one line, whichever month you look at")
    two = {"trips": [{"id": "t", "name": "Denver", "start": "2026-11-05", "end": "2026-11-09", "payments": [{"id": "a", "day": "2026-09-30", "amt": 50}, {"id": "b", "day": "2026-10-02", "amt": 50}]}]}
    a = phone(b, base, {"triphub.v1": two}, {"mtrip": 1}, more=TX([["2026-10-01", -50]])); check("two $50 payments, one entry: one is left", len(costs(a, "2026-09")) + len(costs(a)) == 1, (costs(a, "2026-09"), costs(a))); a.close()
    fill = {"garage": {"cars": [{"year": 2020, "make": "Ford", "model": "F-150", "fuel": [{"date": "2026-09-30", "cost": 50}], "services": [], "papers": []}]}}
    a = phone(b, base, {"autohub.v1": fill, "triphub.v1": {"trips": [{"id": "t", "name": "Lake", "start": "2026-09-30", "end": "2026-10-02", "spends": [{"id": "h", "day": "2026-10-01", "amt": 50, "cat": "Dining"}]}]}}, {"mtrip": 1}, more=TX([["2026-09-30", -50]]))
    check("last month's fill-up, in Money Hub too, doesn't hide this month's dinner", [x[1] for x in costs(a)] == ["Dining · Lake"], costs(a)); a.close()
    print("\n-- The same trip in both Hubs: a cost both have shows once, the others stay")
    J = lambda more: {"trips": [{"id": "q" + more["k"], "name": "Alaska", "start": "2026-10-10", "end": "2026-10-17", **{k: v for k, v in more.items() if k != "k"}}]}
    tr = J({"k": "1", "payments": [{"id": "a", "day": "2026-10-01", "amt": 400}, {"id": "b", "day": "2026-10-05", "amt": 45}], "spends": [{"id": "s", "day": "2026-10-12", "amt": 180, "cat": "Excursions"}], "costs": [{"id": "c", "cat": "hotel", "amt": 830, "paid": True}, {"id": "d", "cat": "parking", "amt": 60, "paid": True}]})
    cr = J({"k": "2", "payments": [{"id": "a", "day": "2026-06-01", "amt": 2400}, {"id": "b", "day": "2026-10-02", "amt": 400}, {"id": "e", "day": "2026-10-06", "amt": 830}], "costs": [{"id": "d", "cat": "parking", "amt": 60, "paid": True}, {"id": "f", "cat": "insurance", "amt": 89, "paid": True}]})
    for order, recs in (("Trip Hub's copy first", {"triphub.v1": tr, "cruisehub.v1": cr}), ("the other way round", {"triphub.v1": cr, "cruisehub.v1": tr})):
        a = phone(b, base, recs, {"mtrip": 1, "mcruise": 1}); C, L = sorted(x[2] for x in costs(a)), sorted(x[2] for x in loose(a))
        check(f"{order}: $400 and $830 once, with a date; $45 and $180 not lost", C == [45, 180, 400, 830] and costs(a, "2026-06")[0][2] == 2400, C); check("...no date: parking once, insurance there", sum(L) == 149, L); a.close()
    tx, lu = J({"k": "1", "spends": [{"id": "s", "day": "2026-10-11", "amt": 20, "cat": "Dining"}, {"id": "t", "day": "2026-10-12", "amt": 100, "cat": "Dining"}, {"id": "v", "day": "2026-10-13", "amt": 12, "cat": "Drinks"}]}), J({"k": "2", "spends": [{"id": "s", "day": "2026-10-10", "amt": 20, "cat": "Other"}, {"id": "v", "day": "2026-10-13", "amt": 12, "cat": "Drinks"}], "costs": [{"id": "c", "cat": "excursion", "amt": 100, "paid": True}]})
    a = phone(b, base, {"triphub.v1": tx, "cruisehub.v1": lu}, {"mtrip": 1, "mcruise": 1}); check("a $20 taxi and a $20 lunch are two; a $100 tour with no date isn't the $100 dinner; the same drinks are one", sorted(x[2] for x in costs(a)) == [12, 20, 20, 100] and [x[2] for x in loose(a)] == [100], (costs(a), loose(a))); a.close()
    old = {"trips": [{"name": "Denver", "start": "2026-10-01", "end": "2026-10-03", "payments": [{"day": "2026-10-01", "amt": 100}]}]}
    a = phone(b, base, {"triphub.v1": old, "cruisehub.v1": {"trips": [{"name": "Alaska", "start": "2026-10-10", "end": "2026-10-17", "payments": [{"day": "2026-10-01", "amt": 100}]}]}}, {"mtrip": 1, "mcruise": 1}); check("two trips without an id are two trips", len(costs(a)) == 2, costs(a)); a.close()
    print("\n-- What somebody else paid, and money that came back")
    sp = lambda people, by: {"name": "Sam", "trips": [{"id": "t", "name": "Lake", "start": "2026-10-08", "end": "2026-10-09", "split": {"people": people, "by": by}, "spends": [{"id": "s1", "day": "2026-10-08", "amt": 300, "cat": "Dining"}, {"id": "s2", "day": "2026-10-08", "amt": 20, "cat": "Dining"}, {"id": "s3", "day": "2026-10-08", "amt": 7, "cat": "Dining"}]}]}
    for people, by, want, why in ((["Sam", "Kim"], {"s:s1": "Kim", "s:s2": "Sam"}, [7, 20], "Kim paid dinner: not your cost; what you paid and what nobody is picked for is"), (["Pat", "Kim"], {"s:s1": "Kim"}, [7, 20, 300], "your name isn't on the list: nothing is guessed"),
                                  (["Sam", "Sam B"], {"s:s1": "Sam B"}, [7, 20, 300], "two people it could be: nothing is guessed")):
        a = phone(b, base, {"triphub.v1": sp(people, by)}, {"mtrip": 1}); check(why, sorted(x[2] for x in costs(a)) == want, costs(a)); a.close()
    back = {"trips": [{"id": "t", "name": "Lake", "start": "2026-11-08", "end": "2026-11-09", "payments": [{"id": "a", "day": "2026-10-02", "amt": 500}], "costs": [{"id": "c", "amt": 240, "paid": True}, {"id": "d", "amt": 33, "paid": True}],
        "refunds": [{"id": "r1", "what": "Hotel", "amt": 240, "got": "2026-10-12"}, {"id": "r2", "what": "Deposit", "amt": 450, "got": "2026-10-15"}, {"id": "r3", "what": "Later", "amt": 10, "got": ""}]}]}
    a = phone(b, base, {"triphub.v1": back}, {"mtrip": 1}); t = spend(a); check("a hotel that came back whole is gone; $450 back is a line of its own; one still owed isn't counted", [(x[0], x[1], x[2]) for x in costs(a)] == [("2026-10-15", "Money back · Lake", -450), ("2026-10-02", "Payment · Lake", 500)] and [x[2] for x in loose(a)] == [33], (costs(a), loose(a)))
    check("...and the month's total takes it off", "$50 this month" in t and "−$450" in t, t[:400]); a.close()
    print("\n-- More than eight with no date")
    many = {"house": {"setup": True, "projects": [{"id": f"p{i}", "name": f"Project {i}", "status": "doing", "spent": 10 + i} for i in range(11)]}}
    a = phone(b, base, {"homehub.v1": many}, {"mhome": 1}); t = spend(a); check("eight lines, and how many more and how much", len(loose(a)) == 8 and "And 3 more, $" in t, t[-500:]); a.close()
    print("\n-- Two trips in ONE Hub stay two")
    two = {"trips": [{"id": "x", "name": "Denver with Kim", "start": "2026-10-01", "end": "2026-10-05", "payments": [{"id": "a", "day": "2026-10-01", "amt": 10}]}, {"id": "y", "name": "Denver with Pat", "start": "2026-10-01", "end": "2026-10-05", "payments": [{"id": "b", "day": "2026-10-01", "amt": 20}]}]}
    a = phone(b, base, {"triphub.v1": two}, {"mtrip": 1}); check("both counted", sorted(x[2] for x in costs(a)) == [10, 20], costs(a)); a.close()


def t_off(b, base):
    print("\n-- Hub family off, and the Play app")
    a = phone(b, base, ALL, ON); a.js("S.family = false; save(); 0"); F = fam(a); check("off: nothing at all", F["costs"] == [] and F["loose"] == [] and F["bills"] == [] and spend(a) == "", F); a.close()
    a = phone(b, base, ALL, ON, more="S.family = false;", wait=False); a.page.wait_for_timeout(300); check("off from the start: the file isn't fetched", not loaded(a)); a.close()
    a = phone(b, base, ALL, None, path=T.MONEYP + "?src=play", more="S.seenVersion = '2.14';"); a.page.wait_for_timeout(300); t = a.page.inner_text("#cards")
    check("Play: no question, no switch, no What's New line about it", a.js("STORE_MODE") is True and a.js("hlAskHtml() + hlSettingsHtml()") == "" and "on the same phone" not in t and "on this phone. Show" not in t, t[:300])
    check("Play: nothing shows, Home Hub's bill as before", costs(a) == [] and loose(a) == [] and len(fam(a)["bills"]) == 1); a.close()
    a = phone(b, base, {}, None, more="S.seenVersion = '2.14';"); a.page.wait_for_function("document.querySelector('.whatsnew')", timeout=10000); t = a.page.inner_text("#cards")
    check("the web app's What's New has its line, in Money Hub (it shows the newest 12)", a.js("NOTES['2.15'].filter(noteForMe).filter(playOk).some(x => x.includes('Use Trip Hub, Cruise Hub, Home Hub or Collection Hub on the same phone?'))"), t[:500]); a.close()


def t_crafted(b, base):
    print("\n-- Crafted records run nothing and break nothing")
    X = "<img src=x onerror=\"window.__pwn=1\">"
    evil = {"triphub.v1": {"trips": [None, 5, {"id": X, "name": X, "start": X, "payments": [{"day": "2026-10-02", "amt": "12"}, {"day": X, "amt": 3}, {"day": "2026-10-02", "amt": -9}, {"day": "2026-10-02", "amt": "lots"}, None], "spends": [{"day": "2026-10-03", "amt": 4, "cat": X}], "costs": "x"}]},
            "cruisehub.v1": {"trips": {"a": 1}}, "homehub.v1": {"house": {"projects": [None, {"name": X, "spent": 5}, {"name": "Big", "spent": 1e99}, {"spent": 8}]}},
            "collectionhub.v1": {"cl": {"items": {"a": None, "b": {"t": X, "cost": 7, "bought": "2026-10-04", "exp": [{"d": X, "amt": 2, "what": X}, 5]}, "c": {"cost": 9}}}}}
    a = phone(b, base, evil, ON); t = spend(a)
    check("the good amounts show, the bad ones don't", sorted(x[2] for x in costs(a)) == [4, 7, 12] and sorted(x[2] for x in loose(a)) == [2, 3, 5], (costs(a), loose(a)))
    check("nothing ran, names are plain words", a.js("window.__pwn") is None and a.js("document.querySelectorAll('img[src=x]').length") == 0 and "<img src=x" in t)
    for bad in ("{broken", "[]", "5", "null"):
        a.js("v => { ['triphub.v1', 'cruisehub.v1', 'homehub.v1', 'collectionhub.v1'].forEach(k => localStorage.setItem(k, v)); render(); 0; }", bad); check(f"records that read {bad}: nothing from them, the page draws", costs(a) == [] and loose(a) == [] and spend(a) == "")
    a.close()


def t_fit(b, base):
    print("\n-- It fits, 320 to 412 wide, both looks")
    for look in ("classic", "tiles"):
        for w in (320, 360, 412):
            a = phone(b, base, ALL, ON, width=w, look=look); spend(a)
            bad = a.js("[...document.querySelectorAll('#mhSheet .mv-fam *')].filter(x => { const r = x.getBoundingClientRect(); return r.width && r.right > innerWidth + .5; }).length"); low = a.js("[...document.querySelectorAll('#mhSheet .mv-fam a.mv-tx')].filter(x => x.getBoundingClientRect().height < 43.5).length")
            check(f"{look} {w}: the section", bad == 0 and low == 0 and a.js("document.querySelectorAll('#mhSheet .mv-fam a.mv-tx').length") == 12, (bad, low)); a.close()


SECTIONS = {"none": t_none, "ask": t_ask, "paid": t_paid, "twice": t_twice, "off": t_off, "crafted": t_crafted, "fit": t_fit}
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
