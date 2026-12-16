"""
SAVE AS: test_sheet_hubs.py   LOCATION: C:/MarvelApps/dayhub/tests/test_sheet_hubs.py

v2.12 THE GOOGLE SHEET IN AUTO, TRIP, COLLECTION AND JOB HUB (sheets.js; Scott 11/25 "Link the apps to Google Sheets", 12/12 "Yes, start it"; step 4 of
the plan). Drives the real Hubs against test_google_sheet.py's STAND-IN for Google: nothing here talks to the real one. Made-up cars, trips, pieces and jobs.

Covers: nothing before Connect, drive.file only; every column of every tab and its Summary against the app's own numbers; what must never be sent (VIN, plate,
policy numbers, what a car cost, photos, journals; confirmation and phone numbers, who's going, who paid, diary; where a piece is kept, its certificate number,
notes, the buyer; every kind of pay, resume, letters, notes); seven Hubs in one sheet, each leaving the others alone; "which phone fills it in?" and "Tap to
sync" on Home; erased and set up again never blanks the sheet; a saved record that can't be read; empty Hubs; long lists; Play wording; the Pro lists; the
privacy pages; both looks and narrow phones.

RUN:   python tests/test_sheet_hubs.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.   SHOTS=<folder> also saves pictures.
"""
import copy, html, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
import test_google_sheet as G
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}", flush=True)
    else: FAIL += 1; print(f"  FAIL  {name}  {str(extra)[:1500]}", flush=True)

SHOTS = os.environ.get("SHOTS", "")
HUBS = {"auto": ("Auto Hub", T.AUTOP, {"summary": 4401, "cars": 4407, "records": 4408}, ["Auto Summary", "Auto Cars", "Auto Records"]),
        "trip": ("Trip Hub", T.TRIP, {"summary": 4501, "trips": 4509, "money": 4510}, ["Trip Summary", "Trips", "Trip Money"]),
        "collection": ("Collection Hub", "/../collectionhub/", {"summary": 4601, "items": 4611}, ["Collection Summary", "Collection Items"]),
        "job": ("Job Hub", "/../jobhub/", {"summary": 4701, "jobs": 4712}, ["Job Summary", "Jobs"])}
G.PATH.update({k: v[1] for k, v in HUBS.items()})
D = G.serial
# Anything starting with ZZ, and the numbers 987xx, must never reach a sheet.
G.SEED.update({
 "auto": r"""(() => { S.name = 'Sam'; S.seenVersion = VERSION; S.garage = { gas: 3.2, sold: [], cars: [
   { id: 'c1', vin: 'ZZVIN987650000001', plate: 'ZZPLATE', year: 2020, make: 'Sample', model: 'Sedan', trim: 'LX', body: 'Sedan', nick: 'Daily Driver', miles: 41200, added: '2023-05-01', odo: [{date:'2026-09-01',miles:40200},{date:'2026-11-05',miles:40840}],
     services: [{id:'sv1',kind:'oil',date:'2026-05-20',miles:38800,cost:76,note:'Corner shop'}, {id:'sv2',kind:'brakes',date:'2024-09-02',miles:22000,cost:432,note:''}, {id:'sv3',kind:'rotate',date:'2026-11-03',miles:40800,cost:24.5,note:'=1+1'}],
     fuel: [{id:'f0',date:'2026-09-01',miles:40200,gal:11,cost:35}, {id:'f1',date:'2026-10-01',miles:40520,gal:11,cost:35}, {id:'f2',date:'2026-11-05',miles:40840,gal:10,cost:33.5}],
     papers: [{id:'p1',kind:'insurance',name:'Sample Insurance',expires:'2026-11-18',cost:600,paid:'2026-06-01',ref:'ZZPOLICY',note:'ZZNOTE'}, {id:'p2',kind:'registration',name:'',expires:'2026-10-30',cost:80,paid:'',ref:'ZZREG',note:''}],
     extras: [{id:'e1',name:'Window tint',cat:'exterior',cost:300,status:'installed',date:'2025-03-01',miles:30000,note:''}, {id:'e2',name:'Roof rack',cat:'exterior',cost:350,status:'wish',date:'',miles:null,note:''}],
     notes: [{id:'n1',date:'2026-10-03',text:'ZZJOURNAL'}], photos: [], cover: '', thumb: '', mech: [], every: {}, recallDone: {}, tripCheck: {}, paid: 98761, boughtOn: '2023-05-01', price: 98762 }] };
   garage().cars.push(newCar({ vin: '', year: '2018', make: 'Sample', model: 'SUV', nick: 'Family Hauler', miles: 87615, body: 'SUV' })); save(); render(); })()""",
 "trip": r"""(() => { S.name = 'Sam'; S.seenVersion = VERSION; S.trips = [
   { id:'t1', type:'trip', name:'Beach week', port:'Destin (Okaloosa Island)', start:'2026-11-16', end:'2026-11-21', total:1800, finalDue:'2026-11-14', payments:[{id:'p1',amt:600,day:'2026-09-01',note:'Deposit'}],
     costs:[{id:'c1',cat:'hotel',what:'Extra night',amt:140,paid:true},{id:'c2',cat:'parking',what:'Airport lot',amt:60,paid:false}], spends:[{id:'s1',day:'2026-11-10',cat:'Food',note:'=1+1',amt:22.4}],
     refunds:[{id:'r1',what:'Canceled tour',from:'Tour shop',amt:75,asked:'2026-11-01',expect:'2026-11-17'}], bookings:[{id:'b1',kind:'hotel',name:'ZZHOTEL',conf:'ZZCONF98765',phone:'ZZPHONE'}],
     split:{people:['ZZPERSON','ZZOTHER'],by:{'p:p1':'ZZPERSON','s:s1':'ZZOTHER'},for:{}}, diary:{'2026-11-16':'ZZDIARY'}, notes:'ZZNOTE', crew:['ZZPERSON'] },
   { id:'t2', type:'trip', name:'Lake cabin', port:'', start:'2026-06-01', end:'2026-06-04', payments:[], costs:[], spends:[{id:'s2',day:'2026-06-02',cat:'Gas',note:'',amt:40}] },
   { id:'t3', type:'trip', name:'Someday: Japan', port:'Kyoto', start:'', end:'', payments:[], costs:[], spends:[] } ]; save(); render(); })()""",
 "collection": r"""(() => { S.name = 'Sam'; S.seenVersion = VERSION; S.cl = { setup: true, setupDay: '2026-11-01', cats: ['coins', 'comics'], items: {
   i1: { id:'i1', t:'Silver Dollar 1881', cat:'coins', year:'1881', maker:'San Francisco', ed:'', grade:'MS-63', cert:'ZZCERT98765', where:'ZZSELLER', keep:'ZZSAFE', notes:'ZZNOTE', cost:60, ins:120, bought:'2024-02-03', at:1,
     vals:[{d:'2025-01-01',lo:70,hi:80,src:'me',note:''},{d:'2026-10-05',lo:90,hi:110,src:'ai',note:'ZZVALNOTE'}], exp:[{d:'2024-03-01',what:'Grading',amt:25}] },
   i2: { id:'i2', t:'=1+1', cat:'comics', year:'', maker:'', ed:'#12', grade:'', cost:0, ins:0, bought:'', at:2, vals:[] },
   i3: { id:'i3', t:'Blue Vase', cat:'antiques', year:'', maker:'Sample Pottery', ed:'', grade:'Good', cost:20, ins:0, bought:'2023-05-05', at:3, vals:[{d:'2026-01-02',lo:50,hi:50,src:'sold',note:''}], sold:{d:'2026-08-09',price:55,fees:7.15,ship:6,to:'ZZBUYER'} } } }; save(); render(); })()""",
 "job": r"""(() => { S.name = 'Sam'; S.seenVersion = VERSION; S.jh = { setup: true, me: { titles:['Operations Manager'], where:'AR', minPay:98761, curPay:98762, yrs:5 }, cv: { name:'ZZNAME', sum:'ZZRESUME', phone:'ZZPHONE' }, letters:[{id:'l-1',t:'ZZLETTER',job:'x',text:'ZZLETTERTEXT',at:'2026-11-01'}], jobs: {
   j1: { id:'j1', t:'Operations Manager', co:'Sample Foods', loc:'Little Rock, AR', url:'https://example.com/jobs/1', min:98763, max:98764, st:'interview', add:'2026-11-01', appl:'2026-11-02', iv:'2026-11-16T10:30', fu:'', note:'ZZNOTE', fuNote:'ZZFU' },
   j2: { id:'j2', t:'=1+1', co:'', loc:'', url:'', st:'applied', add:'2026-11-03', appl:'2026-11-04', iv:'', fu:'', note:'' },
   j3: { id:'j3', t:'Shift Lead', co:'Corner Store', loc:'Remote', url:'javascript:alert(1)', st:'saved', add:'2026-11-10', appl:'', iv:'', fu:'' },
   j4: { id:'j4', t:'Buyer', co:'Old Co', loc:'', url:'', st:'applied', add:'2026-10-01', appl:'2026-10-02', iv:'', fu:'2026-10-20', fuDone:false },
   j5: { id:'j5', t:'Clerk', co:'Done Co', loc:'', url:'', st:'closed', add:'2026-09-01', appl:'2026-09-02', iv:'', fu:'2026-11-13', fuDone:true } } }; save(); render(); })()""",
})
NEVER = re.compile(r"ZZ\w+|9876\d")


def shot(a, name):
    if not SHOTS: return
    os.makedirs(SHOTS, exist_ok=True); a.page.wait_for_timeout(250); a.page.screenshot(path=os.path.join(SHOTS, name + ".png"))
# Job and Collection Hub count only their own unlock, never Day Hub's: write it to the Hub's own key.
PRO, ENDED = (x.replace("'dayhub.pro'", "PRO_KEY") for x in (G.PRO, G.ENDED)); assert "PRO_KEY" in PRO and "PRO_KEY" in ENDED
def phone(*a, **k): return G.phone(*a, **{"pro": PRO, **k})
def one(b, base, hub, g=None, **k): g = g or G.Google(); return g, phone(b, base, g, hub, **k)
def named(rows): return {r[0]: r for r in rows if r and r[0]}
def titles(g, f=None): return [(s["id"], s["title"]) for s in (f or g.book())["sheets"]]
def typed(g, sid, c): return (g.tab(sid)["fmt"].get(("col", c)) or {}).get("numberFormat", {}).get("type")


def t_start(b, base):
    print("\n[1. the box, and nothing before Connect]")
    for hub, (name, _, ids, want) in HUBS.items():
        g, a = one(b, base, hub); bx = G.box(a); order = a.js("[...document.querySelectorAll('#sheet .sheet-body > div')].map(d => d.id).filter(x => ['syncBox','sheetBox','alarmBox'].includes(x))")
        check(f"{name}: the box is in Settings, right after Backup, and says what goes in", order == ["syncBox", "sheetBox", "alarmBox"] and "Connect Google Sheet" in bx and a.js("SH_WHAT") in bx, (order, bx[:200]))
        check(f"{name}: a Settings tile jumps to it", a.js("!!document.querySelector('[data-setjump=sheetBox]')"))
        a.js("save()"); G.settle(a, 60000); check(f"{name}: nothing is asked or sent before Connect", not g.log and not a.js("window.__gis.asked.length") and a.js("localStorage.getItem(SHEET_KEY)") is None, g.log)
        said = G.connect(a); asked = a.js("window.__gis.asked"); check(f"{name}: Connect asks for drive.file and nothing else, then says where the sheet is", len(asked) == 1 and asked[0]["scope"] == G.FILE and "My Hubs" in said, (asked, said))
        check(f"{name}: its own tabs, the blank starter tab gone", titles(g) == list(zip(ids.values(), want)), titles(g))
        check(f"{name}: the first line says which Hub and where to change it", all(f"Updated by {name} on Nov 12, 2026" in g.grid(i)[0][0] and "Change it in the app, not here" in g.grid(i)[0][0] for i in ids.values()), g.grid(ids["summary"])[0])
        check(f"{name}: nothing private anywhere in the sheet", not NEVER.search(G.text_of(g)), NEVER.findall(G.text_of(g)))
        n = g.writes(); a.js("save()"); G.settle(a, 30000); check(f"{name}: a save that changes nothing sends nothing", g.writes() == n)
        a.close()


def t_auto(b, base):
    print("\n[2. Auto Hub]")
    g, a = one(b, base, "auto"); G.connect(a); I = HUBS["auto"][2]
    check("cars: headings", g.grid(I["cars"])[1] == ["Car", "Year", "Make", "Model", "Miles", "Service, 12 months", "Fuel, 12 months", "Papers, 12 months", "Total, 12 months", "Miles per gallon", "Next service", "Due by", "Miles left"], g.grid(I["cars"])[1])
    R = g.rows(I["cars"]); due = a.js("(d => [svc(d.key)[2], d.dueDate, d.leftMi])(carDue(garage().cars[0], today())[0])")
    check("a car: name, year, miles, a year's costs and miles per gallon, the app's own numbers", R[0][:10] == ["Daily Driver", "2020", "Sample", "Sedan", 41200, 100.5, 103.5, 600, 804, 30.5] and a.js("ownCost(garage().cars[0], today()).total") == 804, R[0])
    check("... and its next service, as the app has it", R[0][10] == due[0] and R[0][11] == (D(due[1]) if due[1] else "") and R[0][12] == (due[2] if due[2] is not None else ""), (R[0][10:], due))
    check("a car with nothing logged: no made-up numbers", R[1][:5] == ["Family Hauler", "2018", "Sample", "SUV", 87615] and R[1][5:9] == [0, 0, 0, 0] and not any(R[1][9:]), R[1])
    L = g.rows(I["records"]); check("records: headings", g.grid(I["records"])[1] == ["Date", "Car", "Type", "What", "Miles", "Gallons", "Cost", "Good until", "Note"], g.grid(I["records"])[1])
    check("records: newest first, real dates, a typed =1+1 stays words, the one with no day last", [r[0] for r in L] == [D(x) for x in ("2026-11-05", "2026-11-03", "2026-10-01", "2026-09-01", "2026-06-01", "2026-05-20", "2025-03-01", "2024-09-02")] + [""]
          and L[0] == [D("2026-11-05"), "Daily Driver", "Fill-up", "Fuel", 40840, 10, 33.5, "", ""] and L[1][2] == "Service" and L[1][6] == 24.5 and L[1][8] == "=1+1", L)
    check("records: a paper with how long it's good; an extra that's on the car; nothing for one only wished for", L[4][1:8] == ["Daily Driver", "Paper", "Sample Insurance", "", "", 600, D("2026-11-18")] and L[6][2:4] == ["Extra", "Window tint"] and "Roof rack" not in G.text_of(g), (L[4], L[6]))
    check("money, dates and miles look like it", typed(g, I["records"], 0) == "DATE" and typed(g, I["records"], 6) == "CURRENCY" and typed(g, I["cars"], 8) == "CURRENCY" and typed(g, I["cars"], 4) is None, g.tab(I["cars"])["fmt"])
    U = named(g.rows(I["summary"])); check("summary: cars, this month, the last 12 months", U["Cars"][1] == 2 and U["Cars"][3] == "" and U["Spent on your cars in November 2026"][1] == 58 and U["Spent on your cars in the last 12 months"][1] == 804 and all(U[k][3] == "Service, fuel and papers. Extras aren't counted" for k in U if k.startswith("Spent on your cars")), U)
    check("summary: papers that run out or ran out; service due soon as the app says", U["Sample Insurance: Daily Driver"][2:] == [D("2026-11-18"), "Paper runs out"] and [r for k, r in U.items() if r[3:] == ["Paper, ran out"]][0][2] == D("2026-10-30")
          and sorted(k.split(":")[0] for k, r in U.items() if str(r[3:]).startswith("['Service") and not k.startswith("Spent")) == sorted(a.js("carDue(garage().cars[0], today()).filter(d => d.late || d.days <= 7).map(d => svc(d.key)[2])")), U)
    a.js("garage().cars[0].fuel.push({ id: 'f9', date: '2026-11-12', miles: 41150, gal: 10.5, cost: 36 }); save()"); G.settle(a, 30000); check("a new fill-up goes to the sheet by itself", g.rows(I["records"])[0][4:7] == [41150, 10.5, 36])
    a.js("garage().cars[0].services[0].date = '2026-10-20'; garage().cars[0].miles = 47000; save()"); G.settle(a, 30000); d = a.js("(d => [svc(d.key)[2], dueWords(d), d.dueDate])(carDue(garage().cars[0], today()).find(d => d.key === 'oil'))")
    r = named(g.rows(I["summary"]))[d[0] + ": Daily Driver"]; check("late by miles, its day far off: the miles in words, no far-off day", "mi over" in d[1] and d[2] > "2026-11-19" and r[2:] == ["", "Service, late: " + d[1]], (r, d))
    a.js("garage().cars = garage().cars.filter(c => c.id !== 'c1'); S.garage.cars = garage().cars; save()"); G.settle(a, 30000); check("a car taken out takes its rows along", len(g.rows(I["cars"])) == 1 and g.rows(I["records"]) == [], (g.rows(I["cars"]), g.rows(I["records"])))
    a.close()


def t_trip(b, base):
    print("\n[3. Trip Hub]")
    g, a = one(b, base, "trip"); G.connect(a); I = HUBS["trip"][2]; R = g.rows(I["trips"])
    check("trips: headings", g.grid(I["trips"])[1] == ["Trip", "Where", "From", "To", "Nights", "Cost", "Paid", "Left to pay", "Spent on the trip", "Final payment due", "Status"], g.grid(I["trips"])[1])
    W = a.js("tripWallet(S.trips[0])"); beach = next(r for r in R if r[0] == "Beach week")
    check("a trip: the app's own cost, paid and left", beach == ["Beach week", "Destin", D("2026-11-16"), D("2026-11-21"), 5, 2000, 740, 1260, 22.4, D("2026-11-14"), "Coming up"] and [W["total"], W["paid"], W["left"]] == [2000, 740, 1260], (beach, W))
    check("the one without dates first, then newest to oldest; a finished one says Done", [r[0] for r in R] == ["Someday: Japan", "Beach week", "Lake cabin"] and R[0][2:5] == ["", "", ""] and R[0][10] == "No date yet" and R[2][4] == 3 and R[2][5:8] == ["", "", ""] and R[2][8] == 40 and R[2][10] == "Done", R)
    M = g.rows(I["money"]); check("trip money: headings", g.grid(I["money"])[1] == ["Date", "Trip", "Type", "Kind", "What", "Paid", "Not paid yet"], g.grid(I["money"])[1])
    by = {(r[2], r[4]): r for r in M}
    check("payments, costs, spending and refunds; what's paid and what isn't in their own columns", by[("Trip payment", "Deposit")] == [D("2026-09-01"), "Beach week", "Trip payment", "Fare", "Deposit", 600, ""] and by[("Cost", "Extra night")][3] == "Hotel" and by[("Cost", "Extra night")][5:] == [140, ""]
          and by[("Cost", "Airport lot")][5:] == ["", 60] and by[("Refund", "Canceled tour")][5:] == ["", -75] and by[("Spending", "=1+1")][5] == 22.4 and len(M) == 6, M)
    check("the Paid column adds up to what the app says was paid and spent", round(sum(r[5] for r in M if r[5] != ""), 2) == 600 + 140 + 22.4 + 40, M)
    check("newest first, the ones without a day last", [r[0] for r in M][:4] == [D("2026-11-10"), D("2026-11-01"), D("2026-09-01"), D("2026-06-02")] and [r[0] for r in M][4:] == ["", ""], [r[0] for r in M])
    U = named(g.rows(I["summary"]))
    check("summary: coming up, left to pay, this month's spending", U["Trips coming up"][1] == 1 and U["Left to pay on trips"][1] == 1260 and U["Logged spending on trips in November 2026"][1] == 22.4, U)
    check("summary: the next 7 days", U["Beach week"][2:] == [D("2026-11-16"), "Trip starts"] and U["Beach week: final payment"][1:] == [1200, D("2026-11-14"), "Payment"] and U["Canceled tour: Beach week"][1:] == [75, D("2026-11-17"), "Refund"], U)
    a.js("S.trips[0].refunds[0].got = '2026-11-12'; save()"); G.settle(a, 30000); by = {(r[2], r[4]): r for r in g.rows(I["money"])}; check("a refund that came back moves to Paid, as minus, on its day", by[("Refund", "Canceled tour")] == [D("2026-11-12"), "Beach week", "Refund", "Tour shop", "Canceled tour", -75, ""], by[("Refund", "Canceled tour")])
    a.js("Object.assign(S.trips[2], { total: 1500, finalDue: '2026-11-15' }); save()"); G.settle(a, 30000); U = named(g.rows(I["summary"])); check("a trip with no day yet: its final payment is there, and in what's left to pay", U["Someday: Japan: final payment"][1:] == [1500, D("2026-11-15"), "Payment"] and U["Left to pay on trips"][1] == 2760 and U["Trips coming up"][1] == 1, U)
    a.js("localStorage.setItem('dayhub.v1', JSON.stringify({ trips: [{ id: 'd1', type: 'trip', name: 'From Day Hub', start: '2026-12-01', end: '2026-12-03' }] })); save(); render()"); G.settle(a, 30000)
    check("a trip that lives in Day Hub shows here but isn't written as Trip Hub's", a.js("allTrips().some(t => t.id === 'd1')") and "From Day Hub" not in G.text_of(g), [r[0] for r in g.rows(I["trips"])]); a.close()


def t_collection(b, base):
    print("\n[4. Collection Hub]")
    g, a = one(b, base, "collection"); G.connect(a); I = HUBS["collection"][2]; R = named(g.rows(I["items"]))
    check("items: headings", g.grid(I["items"])[1] == ["Item", "Category", "Year", "Maker or brand", "Edition or issue", "Grade or condition", "Paid", "Other costs", "Bought", "Value, low", "Value, high", "Value from", "Valued on", "Insured for", "Sold on", "Sold for", "Fees and shipping"], g.grid(I["items"])[1])
    coin = R["Silver Dollar 1881"]; check("a piece: what it cost, its latest value, labeled with where it came from", coin == ["Silver Dollar 1881", a.js("clCat('coins')[1]"), "1881", "San Francisco", "", "MS-63", 60, 25, D("2024-02-03"), 90, 110, "AI estimate (not sold-price evidence)", D("2026-10-05"), 120], coin) if len(coin) == 14 else check(
        "a piece: what it cost, its latest value, labeled with where it came from", coin[:14] == ["Silver Dollar 1881", a.js("clCat('coins')[1]"), "1881", "San Francisco", "", "MS-63", 60, 25, D("2024-02-03"), 90, 110, "AI estimate (not sold-price evidence)", D("2026-10-05"), 120] and not any(coin[14:]), coin)
    check("a piece with only a name: empty cells, not zeros, and =1+1 stays words", [x for x in R["=1+1"] if x != ""] == ["=1+1", a.js("clCat('comics')[1]"), "#12"], R["=1+1"])
    check("a sold one: when, for how much, fees and shipping", R["Blue Vase"][11] == "Sale price found" and R["Blue Vase"][14:] == [D("2026-08-09"), 55, 13.15], R["Blue Vase"])
    check("money in whole cents: 5.1 + 0.2 is 5.3", a.js("shSum([5.1, 0.2], x => x)") == 5.3 and a.js("shCent(5.300000000000001)") == 5.3)
    check("by name, A to Z", [r[0] for r in g.rows(I["items"])] == ["=1+1", "Blue Vase", "Silver Dollar 1881"])
    U = named(g.rows(I["summary"])); TT = a.js("clTotals(clItems())")
    check("summary: the app's own totals, only what they still own", U["Pieces you own"][1:] == [2, "", ""] and U["What you paid, with costs"][1] == TT["invested"] == 85 and U["What they're worth (middle of your values)"][1] == TT["value"] == 100 and U["What they're worth (middle of your values)"][3] == "1 not valued yet" and U["Insured for"][1] == 120 and U["Sold in 2026"][1:] == [55, "", "1 sold"], (U, TT))
    check("no 'Next 7 days' where nothing is ever due", "Next 7 days" not in U, U)
    a.js("for (let i = 0; i < 5100; i++) cl().items['q' + i] = { id: 'q' + i, t: 'Piece ' + String(i).padStart(4, '0'), cat: 'coins', at: 100 + i, vals: [] }; save()"); G.settle(a, 30000)
    L = g.rows(I["items"]); check("5,103 pieces: the newest 5,000 and the tab says so", len(L) == 5000 and L[0][0] == "Piece 0100" and "The newest 5,000 are here" in g.grid(I["items"])[0][0], (len(L), L[0][0], g.grid(I["items"])[0][0])); a.close()


def t_job(b, base):
    print("\n[5. Job Hub]")
    g, a = one(b, base, "job"); G.connect(a); I = HUBS["job"][2]; L = g.rows(I["jobs"]); R = named([[r[1]] + r for r in L])
    check("jobs: headings", g.grid(I["jobs"])[1] == ["Saved on", "Job", "Company", "Place", "Stage", "Applied on", "Interview", "Follow up", "Link"], g.grid(I["jobs"])[1])
    st = a.js("Object.fromEntries(JH_STAGES5.map(s => [s[0], s[2]]))"); pad = lambda r: r + [""] * (10 - len(r))
    check("a job: company, place, stage, its dates and link", pad(R["Operations Manager"])[1:] == [D("2026-11-01"), "Operations Manager", "Sample Foods", "Little Rock, AR", st["interview"], D("2026-11-02"), D("2026-11-16"), "", "https://example.com/jobs/1"], R["Operations Manager"])
    check("applied with no day picked: follow up a week later, as the app reminds; done = nothing", pad(R["=1+1"])[8] == D("2026-11-11") and pad(R["Clerk"])[8] == "" and pad(R["Buyer"])[8] == D("2026-10-20"), (R["=1+1"], R["Clerk"]))
    check("newest first; a link that isn't a web page is left out", [r[1] for r in L] == ["Shift Lead", "=1+1", "Operations Manager", "Buyer", "Clerk"] and "javascript" not in G.text_of(g), L)
    U = named(g.rows(I["summary"])); check("summary: how many at each stage", [U[st[k]][1] for k in ("saved", "applied", "interview", "offer", "closed")] == [1, 2, 1, 0, 1] and all(g.tab(I["summary"])["fmt"][("cell", 2 + i, 1)]["numberFormat"]["type"] == "NUMBER" for i in range(5)) and g.grid(I["summary"])[1][:2] == ["What", "How many"], U)
    check("summary: interviews and follow-ups, late ones too", U["Operations Manager, Sample Foods"][2:] == [D("2026-11-16"), "Interview"] and U["=1+1"][2:] == [D("2026-11-11"), "Follow up, late"] and U["Buyer, Old Co"][3] == "Follow up, late" and "Clerk, Done Co" not in U, U)
    check("no pay of any kind: not a number, not a heading", not re.search(r"9876\d|[Pp]ay|[Ss]alary|\$", G.text_of(g)), G.text_of(g)[:600]); a.close()


def t_share(b, base):
    print("\n[6. one sheet, seven Hubs]")
    g = G.Google(); a = phone(b, base, g, "day"); G.connect(a); f = g.book(); f["sheets"].insert(0, {"id": 777, "title": "Trips", "rows": 50, "cols": 5, "cells": {(0, 0): "my own list"}, "fmt": {}, "frozen": 0})
    for hub in ("money", "home", "auto", "trip", "collection", "job"):
        before = copy.deepcopy({s["id"]: s for s in f["sheets"]}); phone(b, base, g, hub, keep=a); G.connect(a); diff = [i for i in before if g.tab(i, f) != before[i]]
        check(f"{hub}: the same sheet, its own tabs added, not one cell of anyone else's changed", len(g.files) == 1 and not diff and len(f["sheets"]) > len(before), (len(g.files), diff, titles(g)))
    T_ = titles(g); check("21 tabs of ours and the person's own one, every name once", len(T_) == 22 and len({t.lower() for _, t in T_}) == len(T_) and (4509, "Trips 2") in T_, (len(T_), T_))
    b4 = copy.deepcopy({s["id"]: s for s in f["sheets"]}); phone(b, base, g, "auto", keep=a, seed=False); a.js("garage().cars[0].miles = 41999; save()"); G.settle(a, 30000)
    check("a change in one Hub touches only its own tabs", [i for i in b4 if g.tab(i, f) != b4[i]] and all(4401 <= i < 4500 for i in b4 if g.tab(i, f) != b4[i]) and g.rows(4407, f)[0][4] == 41999, [i for i in b4 if g.tab(i, f) != b4[i]])
    G.tap(a, "off"); check("Turn off here: the other Hubs stay on", a.js("['dayhub','moneyhub','homehub','triphub','collectionhub','jobhub'].every(h => sheetRead(h).on === true)") and not a.js("sheetOn()") and (4407, "Auto Cars") in titles(g))
    f["sheets"] = [s for s in f["sheets"] if s["id"] != 4509]; phone(b, base, g, "trip", keep=a, seed=False); a.js("S.trips[1].name = 'Lake cabin 2'; save()"); G.settle(a, 30000); bx = G.box(a); check("a tab the person deleted stays out, and the box names it right", g.tab(4509, f) is None and "You deleted Trips," in bx, bx[:500])
    a.close()


def t_phones(b, base):
    print("\n[7. two phones, an empty phone, a record that can't be read]")
    for hub, (name, _, ids, _t) in HUBS.items():
        g, a = one(b, base, hub); G.connect(a); w = g.writes(); c = phone(b, base, g, hub, look=None); G.connect(c); bx = G.box(c); c.js("closeSettings(); render()"); c.page.wait_for_timeout(300)
        if hub in ("auto", "trip"):
            c.js("window.scrollTo(0, 0)"); m = c.page.query_selector('#hero [data-chipsmore="1"]')
            if m and m.is_visible(): m.click(); c.page.wait_for_timeout(100)
        vis = c.js("[...document.querySelectorAll('[data-cloudask=sheet]')].filter(e => e.offsetWidth > 0).map(e => e.innerText)")
        check(f"{name}: a second phone asks which one fills it in, writes nothing, and Home says so", g.writes() == w and G.st(c)["ask"] is True and "Which one should fill in the sheet?" in bx and len(vis) == 1 and "which phone fills it in" in vis[0], (vis, bx[:300]))
        shot(c, f"home_ask_{hub}"); c.page.click("[data-cloudask=sheet] >> visible=true"); c.page.wait_for_timeout(500); check(f"{name}: tapping it opens the question", c.js("(r => r.top < innerHeight && r.bottom > 0)(document.getElementById('sheetBox').getBoundingClientRect())"))
        G.tap(c, "there"); c.js("closeSettings(); render()"); c.page.wait_for_timeout(150); check(f"{name}: answered, the question is gone", not c.js("!!document.querySelector('[data-cloudask=sheet]')") and g.writes() == w); c.close()
        sample = g.rows(ids["summary"]); a.js("(() => { for (const k of ['garage', 'cl', 'jh']) delete S[k]; S.trips = []; S = normalize(JSON.parse(JSON.stringify(S))); save(); SH_CHECKED = false; sheetPush(); })()"); G.settle(a, 30000); bx = G.box(a)
        check(f"{name}: a phone with nothing on it never blanks the sheet", g.rows(ids["summary"]) == sample and "nothing for the sheet on this phone yet" in bx, bx[:300])
        a.close()
    again = {"auto": "S.todos.push({ id: 'n1', title: 'Wash it', done: false, rep: 'none', day: '2026-11-12' })", "trip": "S.todos.push({ id: 'n1', title: 'Pack', done: false, rep: 'none', day: '2026-11-12' })",
             "collection": "S.cl = { setup: true, setupDay: '2026-11-12', cats: ['coins'], items: {} }", "job": "S.jh = { setup: true, me: { titles: ['Cook'], where: 'AR' }, cv: { name: 'Sam', sum: 'Cook' }, letters: [], jobs: {} }",
             "money": "mh().setup = '2026-11-12'; S.todos.push({ id: 'n1', title: 'Call the bank', done: false, rep: 'none', day: '2026-11-12' })"}
    for hub, setup in again.items():
        g, a = one(b, base, hub); G.connect(a); full = G.text_of(g); me = a.js("deviceId()"); a.js("openSettings()"); a.page.click('[data-data="erase"]'); a.page.wait_for_timeout(100); a.page.click('[data-data="erase"]'); G.settle(a)
        a.js(f"S.name = 'Sam'; S.seenVersion = VERSION; {setup}; S = normalize(JSON.parse(JSON.stringify(S))); saveLocal(); render(); {PRO}"); has = a.js("backupHasData(S)"); said = G.connect(a); G.settle(a, 30000); bx = G.box(a)
        check(f"{hub}: erased, set up again, connected: the sheet keeps every row, and the box says why", has and a.js("deviceId()") == me and G.text_of(g) == full and "nothing for the sheet on this phone yet" in bx and "Update now would clear" in bx, (has, said, bx[:300], len(full), len(G.text_of(g))))
        add = {"auto": "garage().cars.push({ id: 'n9', nick: 'New car', year: 2020, make: '', model: '', miles: 10, services: [], fuel: [], papers: [], extras: [] })", "trip": "S.trips.push({ id: 'n9', type: 'trip', name: 'New trip', start: '2026-12-01', end: '2026-12-03', payments: [], costs: [], spends: [] })",
               "collection": "cl().items.n9 = { id: 'n9', t: 'New piece', cat: 'coins', cost: 5, at: 9, vals: [] }", "job": "jh().jobs.n9 = { id: 'n9', t: 'New job', co: 'Sample Diner', st: 'saved', add: today() }",
               "money": "S.bills.push({ id: 'n9', name: 'New bill', amount: 5, day: 8, paid: '', auto: false, cat: 'housing', url: '' })"}[hub]
        a.js(f"closeSettings(); {add}; S = normalize(JSON.parse(JSON.stringify(S))); save()"); G.settle(a, 60000); a.js("render()"); a.page.wait_for_timeout(150); home = a.js("(document.querySelector('#hero') || {}).innerHTML + document.getElementById('cards').innerHTML"); bx = G.box(a)
        check(f"{hub}: ... the first thing added there doesn't take the old list's place by itself; Home and the box say so", G.text_of(g) == full and "still holds an older list: tap to look" in home and "still hold an older list" in bx and a.js("needTap().includes('sheet')") is False, (bx[:300], G.text_of(g) == full, "still holds" in home)); a.js("document.getElementById('sheetBox').scrollIntoView({ block: 'start' }); 0"); shot(a, f"held_{hub}")
        G.tap(a, "now"); G.settle(a, 30000); a.js("closeSettings(); render()"); check(f"{hub}: ... Update now is the person's word for it, and the line on Home goes", G.text_of(g) != full and "New " in G.text_of(g) and not a.js("sheetAsks()"), G.text_of(g)[:300]); a.close()
    g, a = one(b, base, "collection"); G.connect(a); full = G.text_of(g); a.js("window.__fresh = 1; S = blank(); saveLocal(); sheetSet({ hold: 1, sent: '' })")   # what Start fresh does (ui.js bootReset)
    ui = open(os.path.join(T.ROOT, "ui.js"), encoding="utf-8").read(); check("Start fresh, when the saved data won't open, holds the sheet", re.search(r'"bootReset"\).onclick = [^\n]*hold: 1, sent: ""', ui)); a.js(again["collection"] + "; cl().items.n9 = { id: 'n9', t: 'New piece', cat: 'coins', cost: 5, at: 9, vals: [] }; save()"); G.settle(a, 60000)
    check("... and what is added after it waits for Update now", G.text_of(g) == full, G.text_of(g)[:300]); a.close()
    g, a = one(b, base, "collection"); G.connect(a); full = G.text_of(g); a.js("localStorage.setItem('collectionhub.v1', '{broken')"); a.page.reload(); a.page.wait_for_function("typeof sheetPush === 'function'"); G.settle(a, 60000)
    check("saved data that can't be read at all: the Hub starts empty and the sheet stays", a.js("clItems().length") == 0 and G.text_of(g) == full and G.st(a).get("hold") == 1, G.st(a)); a.close()
    g, a = one(b, base, "collection"); G.connect(a); full = G.text_of(g); me = a.js("deviceId()"); c = phone(b, base, g, "collection", seed=False); c.js("localStorage.setItem('dayhub.device', %s)" % json.dumps(me)); g.book()["trashed"] = True; G.connect(c); g.book()["trashed"] = False; G.tap(c, "check"); bx = G.box(c)
    check("Check again after the sheet was in the trash isn't Update now: it says first what would go", G.text_of(g) == full and "Update now would clear" in bx, bx[:300]); c.close()
    c = phone(b, base, g, "collection", seed=False); G.connect(c); G.tap(c, "here"); s = G.st(c); check("“This one” on a phone with nothing on it: the answer is kept and nothing is cleared", s.get("ask") is False and s.get("hold") == 1 and G.text_of(g) == full, s); c.close(); a.close()
    g, a = one(b, base, "collection"); G.connect(a); full = G.text_of(g); me = a.js("deviceId()"); new = "cl().setup = true; cl().items.n9 = { id: 'n9', t: 'New piece', cat: 'coins', cost: 5, at: 9, vals: [] }; save()"
    c = phone(b, base, g, "collection", seed=False); c.js("localStorage.setItem('dayhub.device', %s)" % json.dumps(me)); g.fail = [G.Bad(503, "backendError")]; G.connect(c); c.js(new); c.js("SH_NEXT = 0; sheetSoon(0)"); G.settle(c, 60000)
    check("Connect failed while there was nothing here, then a first piece: the try that goes by itself looks before it writes", not g.fail and G.text_of(g) == full and G.st(c).get("hold") == 2, (G.st(c), G.text_of(g)[:200])); c.close()
    c = phone(b, base, g, "collection", seed=False); c.js("localStorage.setItem('dayhub.device', %s)" % json.dumps(me)); G.connect(c); c.js("sheetSet({ hold: false }); drawSheetBox(); 0"); bx = G.box(c); G.tap(c, "now")
    check("Update now tapped before the box said what would go isn't the yes to it", "would clear" not in bx and G.text_of(g) == full and "would clear" in G.box(c), bx[:300]); c.js("STOKEN = null; drawSheetBox(); 0")
    check("signed out while held: one thing at a time, the box doesn't tell them to tap Update now to sign in", "Tap Update now to sign back in" not in c.page.inner_text("#sheetBox") and "would clear" in c.page.inner_text("#sheetBox")); c.close()
    g.book()["sheets"][1]["cells"] = {((r + 1) if r >= 2 else r, k): v for (r, k), v in g.book()["sheets"][1]["cells"].items()}; full = G.text_of(g); c = phone(b, base, g, "collection", seed=False); c.js("localStorage.setItem('dayhub.device', %s)" % json.dumps(me)); G.connect(c)
    check("an empty line the person put under the headings doesn't make the list look gone", G.text_of(g) == full, (G.text_of(g)[:200], G.st(c))); c.close(); a.close()
    g = G.Google(); c = phone(b, base, g, "home", seed=False); p = "{ id: 'p1', name: 'Paint hall', room: '', status: 'plan', budget: 100, spent: 0 }"; c.js(f"S.house = S.house || {{}}; S.house.projects = [{p}]; S.house.setup = true; S = normalize(JSON.parse(JSON.stringify(S))); save()"); G.connect(c)
    c.js("S.house.projects[0].budget = 250; save()"); G.settle(c, 60000); check("Home Hub with nothing but a project: the sheet keeps up by itself", "250" in G.text_of(g) and not G.st(c).get("hold"), (G.st(c), G.text_of(g)[:300])); c.close()
    g = G.Google(); c = phone(b, base, g, "collection", seed=False); G.connect(c); c.js("cl().setup = true; cl().items.n9 = { id: 'n9', t: 'New piece', cat: 'coins', cost: 5, at: 9, vals: [] }; save()"); G.settle(c, 60000)
    check("the very first connect with nothing to show yet holds nothing back", "New piece" in G.text_of(g) and not G.st(c).get("hold"), G.st(c)); c.close()
    g, a = one(b, base, "job"); G.connect(a); a.js("jh().jobs = {}; save()"); G.settle(a, 30000); check("the last job deleted on the phone that fills the sheet: its row goes too", g.rows(4712) == [], g.rows(4712)); a.close()
    for hub, broke in (("auto", "garage().cars[0].papers[0].expires = 5; garage().cars[0].papers.push(null)"), ("trip", "S.trips[0].spends.push(null)"), ("job", "JH_STAGES5[0] = null"), ("collection", "clTotals = () => { throw new Error('bad piece'); }")):
        g, a = one(b, base, hub); G.connect(a); w, before = g.writes(), G.text_of(g); r = a.js("async x => { try { (0, eval)(x); } catch (e) { return 'could not break it: ' + e; } SH_CHECKED = false; return await sheetPush('tap'); }", broke)
        check(f"{hub}: something that can't be read: the sheet is left as it was and the box says so", r == "data" and g.writes() == w and G.text_of(g) == before and "couldn't be read" in a.js("drawSheetBox(); document.getElementById('sheetBox') ? document.getElementById('sheetBox').innerText : (openSettings(), document.getElementById('sheetBox').innerText)"), r); a.close()


def t_rest(b, base):
    print("\n[8. Home's line when signed out, the Pro lists, the Play app, the privacy pages]")
    for hub in ("job", "collection"):
        g, a = one(b, base, hub, look=None); check(f"{hub}: no sheet, no line on Home", not a.js("sheetNote()")); G.connect(a); a.js("closeSettings(); render()"); check(f"{hub}: all well, no line on Home either", not a.js("sheetNote()") and not a.js("!!document.querySelector('#cards [data-syncall], #cards [data-cloudask]')"))
        a.js("STOKEN = null; STOKEN_EXP = 0; saveTokens(); render()"); a.js(("jh().jobs.j3.st = 'applied'" if hub == "job" else "cl().items.i2.cost = 5") + "; save()"); G.settle(a, 30000); a.js("render()"); a.page.wait_for_timeout(200)
        vis = a.js("[...document.querySelectorAll('#cards [data-syncall]')].filter(e => e.offsetWidth > 0).map(e => e.innerText)"); check(f"{hub}: signed out of Google with changes waiting: one tap on Home", len(vis) == 1 and "Tap to sync" in vis[0] and "changes waiting" in vis[0], vis); shot(a, f"home_sync_{hub}")
        w = g.writes(); a.page.click("#cards [data-syncall]"); a.page.wait_for_timeout(300); G.settle(a, 60000); check(f"{hub}: ... and that tap catches the sheet up", g.writes() == w + 1 and not a.js("sheetNote()"), (g.writes() - w, G.st(a))); a.close()
    for hub in ("trip", "home"):
        for look in (None, "classic"):
            g, a = one(b, base, hub, look=look); G.connect(a); a.js("closeSettings(); render()"); chip = "[...document.querySelectorAll('[data-syncall]')].filter(e => e.offsetWidth > 0).map(e => e.innerText)"; well = a.js(chip)
            a.js("STOKEN = null; STOKEN_EXP = 0; saveTokens(); " + ("S.trips[1].name = 'Cabin'" if hub == "trip" else "S.bills[0].amount = 901") + "; save()"); G.settle(a, 30000); a.js("render(); window.scrollTo(0, 0)"); a.page.wait_for_timeout(200); m = a.page.query_selector('#hero [data-chipsmore="1"]')
            if m and m.is_visible(): m.click(); a.page.wait_for_timeout(100)
            vis = a.js(chip); check(f"{hub}, {look or 'new look'}: signed out of Google: one 'Tap to sync' on Home, none while all is well", not well and len(vis) == 1 and "changes waiting" in vis[0], (well, vis))
            if look is None: shot(a, f"home_sync_{hub}")
            a.close()
    say = {"auto": "Your cars and their records", "trip": "Your trips and what they cost", "collection": "Your collection and what it's worth", "job": "Your saved jobs and their dates"}
    for hub, words in say.items():
        g, a = one(b, base, hub, pro=None); a.js("openSettings(); 0"); a.page.wait_for_timeout(120); p = html.unescape(a.js("(document.getElementById('proBox') || {}).innerHTML || ''")); check(f"{hub}: what Pro includes names the sheet", f"{words} in your own Google Sheet" in p, p[:700]); a.close()
        g, a = one(b, base, hub, pro=None, query="?src=play"); bx = G.box(a); G.connect(a); said = G.toast(a); a.js(PRO); G.connect(a); on = G.box(a); a.js(ENDED); a.js("drawSheetBox(); closeSettings(); render()"); a.page.wait_for_timeout(150)
        off, home = G.box(a), a.js("document.getElementById('cards').innerText"); bad = re.findall(r".{0,25}(?:\bPro\b|\$\d|Whop|trial|\bbuy\b|[Uu]pgrade).{0,25}", " ".join((bx, said, on, off)))
        check(f"{hub}, Play app: no plan, price, trial or Whop in anything about the sheet", a.js("STORE_MODE") and not bad and "Google Sheet" in said, (bad, said)); a.close()
    root = os.path.dirname(T.ROOT); pv = lambda h: open(os.path.join(root, h, "privacy.html"), encoding="utf-8").read(); row = lambda t: next((x for x in t.split("\n") if "If you connect a Google Sheet" in x), "")
    for h in ("dayhub", "moneyhub", "homehub", "autohub", "triphub", "collectionhub", "jobhub"):
        t = pv(h); r = row(t); check(f"{h}'s privacy page: what goes, where, that the Hubs share it, how to stop", all(x in r for x in ("<b>your own</b> Google Drive", "The Hub apps you connect share it, each with its own tabs.", "<b>Turn off</b>", "stays in your Drive until you delete it")) and "Google API Services User Data Policy" in t and "stays in your own Google Drive until you delete it" in t, r[:200])
    for h, no in (("autohub", ("VIN", "policy numbers", "what you paid for the car", "journal")), ("triphub", ("confirmation numbers", "who is going", "diary")), ("collectionhub", ("where a piece is kept", "certification numbers", "who bought it")), ("jobhub", ("pay of any kind", "resume", "cover letters"))):
        r = row(pv(h)); never = r[r.index("Never "):]; check(f"{h}'s privacy page: what never goes", all(x in never for x in no), never[:300])


def t_looks(b, base):
    print("\n[9. how it looks]")
    for hub, (name, _, _i, _t) in HUBS.items():
        for look, w in ((None, 360), (None, 390), ("classic", 360)):
            g = G.Google(); real = T.App
            try:
                T.App = lambda *p, **k: real(*p, **{**k, "width": w, "height": 740}); a = phone(b, base, g, hub, look=look)
            finally: T.App = real
            bad = []
            for step in ("off", "on"):
                if step == "on": G.connect(a)
                a.js("openSettings(); document.getElementById('sheetBox').scrollIntoView({ block: 'start' }); 0"); a.page.wait_for_timeout(250)
                if not a.js("(b => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().right <= innerWidth + 1)(document.getElementById('sheetBox'))"): bad.append(step)
                if look is None and w == 360: shot(a, f"settings_{hub}_{step}")
            check(f"{name}, {'new look' if look is None else 'classic'} {w}: the box fits", not bad, bad); a.close()
    if SHOTS:                                                                # the sheet itself, drawn from what the stand-in was given
        g = G.Google(); a = phone(b, base, g, "auto"); G.connect(a)
        for hub in ("trip", "collection", "job"): phone(b, base, g, hub, keep=a); G.connect(a)
        page = a.ctx.new_page(); page.set_viewport_size({"width": 1500, "height": 900})
        import datetime
        for s in g.book()["sheets"]:
            rows = g.grid(s["id"]); fm = s["fmt"]; kind = lambda c, r=-1: (fm.get(("cell", r, c)) or fm.get(("col", c)) or {}).get("numberFormat", {}).get("type")
            def cell(v, c, r): return "" if v == "" else html.escape((f"${v:,.2f}" if kind(c, r) == "CURRENCY" else (datetime.date(1899, 12, 30) + datetime.timedelta(days=v)).strftime("%b %-d, %Y" if os.name != "nt" else "%b %#d, %Y") if kind(c) == "DATE" else f"{v:,}") if isinstance(v, (int, float)) and r > 1 else str(v))
            page.set_content("<style>body{font:14px Arial;margin:14px;display:inline-block}table{border-collapse:collapse}td{border:1px solid #d5d5d5;padding:4px 8px;white-space:nowrap}tr:nth-child(2) td{font-weight:bold;background:#f1f3f4}p{margin:8px 0;color:#1a73e8;font-weight:bold}</style><table>"
                             + "".join("<tr>" + (f"<td colspan={len(rows[1])}>{html.escape(str(row[0]))}</td>" if r == 0 else "".join(f"<td>{cell(v, c, r)}</td>" for c, v in enumerate(row))) + "</tr>" for r, row in enumerate(rows)) + f"</table><p>{html.escape(s['title'])}</p>")
            page.locator("body").screenshot(path=os.path.join(SHOTS, f"sheet_{s['title'].replace(' ', '_').lower()}.png"))
        page.close(); a.close()


def main():
    only = sys.argv[1:]; srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for t in (t_start, t_auto, t_trip, t_collection, t_job, t_share, t_phones, t_rest, t_looks):
            if only and t.__name__[2:] not in only: continue
            try: t(b, base)
            except Exception as e: check(f"{t.__name__} ran to the end", False, f"{type(e).__name__}: {str(e)[:700]}")
        b.close()
    srv.shutdown(); noise = [e for e in T.ERRORS if not re.search(r"status of (4\d\d|5\d\d)|ERR_INTERNET_DISCONNECTED|ERR_FAILED", e)]; check("no page errors", not noise, noise[:5])
    print(f"\n{OK} passed, {FAIL} failed"); sys.exit(1 if FAIL else 0)

if __name__ == "__main__":
    main()
