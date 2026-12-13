"""
SAVE AS: test_money_biz.py   LOCATION: C:/MarvelApps/dayhub/tests/test_money_biz.py

v2.11 BUSINESSES IN MONEY HUB (money.js; Scott 11/25 "bills, budgets, projects, businesses", 12/12 "Yes, start it"; step 3 of the Google Sheets plan).
Drives the real Money Hub with the main suite's helpers (fake network, frozen clock) and, for the sheet, test_google_sheet.py's stand-in for Google.
Made-up people, banks, stores and businesses only.

Covers: nobody without a business sees anything new on a form; adding, renaming, removing (with Undo) one; "Which business?" on a bill, an entry, money in, a
photo, a bank file; a paid bill's entry goes to the same business; each page's In, Out and Left for a month / a year / last year / all; no other number in Money
Hub moves; the Businesses tab in the Google Sheet and nothing in anybody else's; what the AI helper is told; the Marvel Bar; both looks, narrow phones, big
text; the Play app's words; the switch off; broken saved data; a name built to run script.

RUN:   python tests/test_money_biz.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.   SHOTS=<folder> also saves pictures.
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
import test_google_sheet as G
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}", flush=True)
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}", flush=True)

SHOTS = os.environ.get("SHOTS", "")
AT = "2026-11-12T14:00:00"
SEED = r"""(() => { S.name = 'Sam'; S.seenVersion = VERSION; const M = mh(); M.setup = '2026-10-01';
  M.accounts = [{id:'a1',kind:'checking',name:'Everyday Checking',bal:2140,at:'2026-11-10'}];
  S.payday = Object.assign({}, S.payday, {freq:'biweekly', next:'2026-11-20', amount:1450});
  S.bills = [{id:'b1',name:'Rent',amount:1150,day:1,paid:'2026-11',auto:false,cat:'housing',url:''}, {id:'b2',name:'Work phone',amount:65,day:15,paid:'2026-10',auto:true,cat:'utilities',url:''}, {id:'b3',name:'Storage unit',amount:80,day:26,paid:'2026-10',auto:false,cat:'housing',url:''}];
  M.tx = [['2026-11-12',-24.80,'Corner Market','groceries'],['2026-11-11',-32.10,'Mower blades','shopping'],['2026-11-06',1450,'Paycheck','pay'],['2026-11-04',240,'Lawn job, Elm St','side'],['2026-10-20',-55,'Gas for the mower','transport'],['2026-11-03',-200,'To savings','transfer'],['2025-07-10',500,'Summer job','side']]
    .map(([date,amt,what,cat],i) => ({id:'t'+i,date,amt,what,cat,acct:'a1'}));
  M.budgets = {groceries: 300}; save(); render(); })()"""
TWO = r"""(() => { const M = mh(); M.biz = [{id:'z1',name:'Sunny Lawn Care',icon:'🌱'}, {id:'z2',name:'Cupcake Corner',icon:'🧁'}];
  ['t1','t3','t4','t5','t6'].forEach(i => { M.tx.find(x => x.id === i).biz = 'z1'; }); S.bills.find(b => b.id === 'b2').biz = 'z1'; save(); render(); })()"""


def hub(b, base, look=None, width=390, height=844, seed=True, two=False, path=None, more=""):
    a = T.App(b, base, path=path or T.MONEYP, at=AT, width=width, height=height, look=look)
    if seed: a.js(SEED)
    if two: a.js(TWO)
    if more: a.js(more)
    if a.js("typeof briefOpen === 'function' && briefOpen()"): a.js("document.querySelector('[data-brief=\"go\"]').click()")
    a.page.wait_for_timeout(200)
    return a

def go(a, tab): a.js(f"showMh('{tab}')"); a.page.wait_for_timeout(120)
def text(a): return a.page.inner_text("#mhSheet")
def toast(a): return a.js("(document.getElementById('toast') || {}).innerText || ''")
def tap(a, sel, ms=160): a.page.click(sel); a.page.wait_for_timeout(ms)
def tx(a, what): return a.js("w => mh().tx.filter(x => x.what === w)", what)
def stats(a): return [x.replace("\n", " ") for x in a.js("[...document.querySelectorAll('#mhSheet .mv-tstats > div')].map(d => d.innerText)")]
def totals(a): return a.js("JSON.stringify([monthTotals('2026-11'), monthTotals('2026-10'), budgetRows('2026-11'), cashNow(), netWorth(), billsLeft('2026-11-12'), payForecast('2026-11-12', 1000, 500), mvForecast('2026-11-12', 60, {}).pts.map(p => p.bal)], (k, v) => k === 'biz' ? undefined : v)")   # the bills in it carry their business: that field aside
def shot(a, name, sel=None):
    if not SHOTS: return
    os.makedirs(SHOTS, exist_ok=True); a.page.wait_for_timeout(250)
    (a.page.locator(sel) if sel else a.page).screenshot(path=os.path.join(SHOTS, name + ".png"))
def wide(a): return a.js("""(() => { const r = document.querySelector('#mhSheet .sheet-body'); const w = innerWidth; const bad = [...r.querySelectorAll('*')].filter(e => { const b = e.getBoundingClientRect(); return b.width && b.right > w + 1 && !e.closest('.hos-chips'); });
    return [document.documentElement.scrollWidth > w + 1, r.scrollWidth > r.clientWidth + 1, bad.slice(0, 4).map(e => e.className || e.tagName)]; })()""")


def t_none(b, base):
    print("\n[1. without a business: nothing new on any form]")
    for look in (None, "classic"):
        a = hub(b, base, look); nm = "new look" if look is None else "classic"
        before = totals(a)
        a.js("MH_PADD = true"); go(a, "bills"); check(f"{nm}: no business question on a new bill", not a.js("!!document.querySelector('#mhSheet [name=biz]')"))
        tap(a, '#mhSheet [data-mhbilledit="b2"]'); check(f"{nm}: ... or on changing one", a.js("!!document.querySelector('#mhSheet [data-mhbillsave]')") and not a.js("!!document.querySelector('#mhSheet [name=biz]')"))
        a.js("MH_PEDIT = null"); go(a, "spend"); tap(a, '#mhSheet [data-mhedit="t0"]'); check(f"{nm}: ... or on an entry", a.js("!!document.querySelector('#mhSheet [data-mhtxcat]')") and not a.js("!!document.querySelector('#mhSheet [name=biz]')"))
        a.js("MV_ADD = 'manual'"); go(a, "add"); check(f"{nm}: the Add page has one small way in", "For a business?" in text(a) and not a.js("!!document.querySelector('#mhSheet [name=biz]')"))
        tap(a, '#mhSheet [data-mhtab="biz"]'); tt = text(a); check(f"{nm}: it opens Businesses, empty, and says what it is for", "Have a business or a side job?" in tt and "Your business" in tt and not a.js("document.querySelectorAll('#mhSheet .biz-row').length"), tt[:200])
        check(f"{nm}: nothing was saved and no number moved", not a.js("'biz' in S.mh") and totals(a) == before)
        a.js("hideMh(); render()")
        if look is None: a.js("document.querySelector('#mvNav [data-mtgo=more]').click()"); a.page.wait_for_timeout(150); tap(a, '.mt-more [data-mhtab="biz"]')
        else: go(a, "more"); tap(a, '#mhSheet [data-mhtab="biz"]')
        check(f"{nm}: More has Businesses", "Have a business" in text(a)); a.close()


def t_add(b, base):
    print("\n[2. adding one, changing it, removing it]")
    a = hub(b, base); go(a, "biz")
    a.page.click('#mhSheet label:has(input[value="🌱"])'); a.page.fill("#mhSheet [data-mhbizadd] [name=name]", "  Sunny   Lawn Care "); tap(a, "#mhSheet [data-mhbizadd] button")
    z = a.js("S.mh.biz"); check("a business is added with its picture, spaces tidied", len(z) == 1 and z[0]["name"] == "Sunny Lawn Care" and z[0]["icon"] == "🌱" and re.fullmatch(r"[A-Za-z0-9_.:-]+", z[0]["id"]), z)
    tt = text(a); check("... and its own page opens", "Sunny Lawn Care" in tt and "Its bills" in tt and "Nothing this year" in tt and a.js("MH_BIZ") == z[0]["id"], tt[:300]); check("... and it says what to do next", "Now you can pick it" in toast(a), toast(a))
    check("the page's title and back arrow are Money Hub's own", a.js("document.querySelector('#mhSheet .mt-head h2').textContent") == "Businesses" and a.js("!!document.querySelector('#mhSheet .mt-back')"))
    tap(a, '#mhSheet [data-mhbiz=""]'); check("All businesses goes back to the list", "This year so far" in text(a) and a.js("document.querySelectorAll('#mhSheet .biz-row').length") == 1)
    for nm, want in (("sunny lawn care", "You already have"), ("   ", "Type the name")):
        a.js("n => { document.querySelector('#mhSheet [data-mhbizadd] [name=name]').value = n; document.querySelector('#mhSheet [data-mhbizadd]').requestSubmit(); }", nm); a.page.wait_for_timeout(100)
        check(f"a name that is {'there already' if nm.strip() else 'empty'}: says so, adds nothing", want in a.page.inner_text("#mhMsg") and a.js("S.mh.biz.length") == 1, a.page.inner_text("#mhMsg"))
    a.js("document.querySelector('#mhSheet [data-mhbizadd] [name=name]').removeAttribute('maxlength')"); a.page.fill("#mhSheet [data-mhbizadd] [name=name]", "C" * 80); tap(a, "#mhSheet [data-mhbizadd] button")
    check("a very long name is cut at 40", a.js("S.mh.biz[1].name.length") == 40)
    a.js(TWO); go(a, "biz"); tap(a, '#mhSheet [data-mhbiz="z1"]'); tap(a, "#mhSheet [data-mhbized]")
    a.page.fill("#mhSheet [data-mhbizsave] [name=name]", "Sunny Lawns"); a.page.click('#mhSheet label:has(input[value="🚚"])'); tap(a, "#mhSheet [data-mhbizsave] .btn:not(.ghost)")
    check("a new name and picture: the same entries, still its page", a.js("bizById('z1')") == {"id": "z1", "name": "Sunny Lawns", "icon": "🚚"} and "Sunny Lawns" in text(a) and "Mower blades" in text(a) and not a.js("!!document.querySelector('#mhSheet [data-mhbizsave]')"))
    tap(a, "#mhSheet [data-mhbized]"); a.page.fill("#mhSheet [data-mhbizsave] [name=name]", "cupcake corner"); tap(a, "#mhSheet [data-mhbizsave] .btn:not(.ghost)"); check("... not the name of another one", "You already have" in a.page.inner_text("#mhMsg") and a.js("bizById('z1').name") == "Sunny Lawns")
    n = a.js("mh().tx.length"); before = totals(a); tap(a, "#mhSheet [data-mhbizdel]")
    check("Remove: the business goes, every bill and entry stays, as Personal", a.js("S.mh.biz.map(z => z.id)") == ["z2"] and a.js("mh().tx.length") == n and a.js("S.bills.length") == 3 and not a.js("mh().tx.some(x => 'biz' in x) || S.bills.some(x => 'biz' in x)") and totals(a) == before)
    check("... it says so, with Undo", "Personal now" in toast(a) and "Undo" in toast(a), toast(a)); tap(a, "#toast [data-undo]")
    check("Undo puts all of it back, on the open page too", a.js("mh().tx.filter(x => x.biz === 'z1').length") == 5 and a.js("S.bills.find(b => b.id === 'b2').biz") == "z1" and "Sunny Lawns" in text(a), text(a)[:200])
    a.js("(() => { mh().biz = Array.from({ length: 30 }, (_, i) => ({ id: 'q' + i, name: 'Shop ' + i, icon: '🏢' })); })()"); go(a, "biz"); check("30 is the most: no form for another", not a.js("!!document.querySelector('#mhSheet [data-mhbizadd]')"))
    a.close()


def t_pick(b, base):
    print("\n[3. 'Which business?' on bills and entries]")
    a = hub(b, base, two=True); go(a, "bills"); tap(a, "#mhSheet [data-mhpadd]")
    opts = a.js("[...document.querySelectorAll('#mhSheet [data-mhbill] [name=biz] option')].map(o => o.textContent)"); check("a new bill asks, Personal first", opts == ["Personal", "🌱 Sunny Lawn Care", "🧁 Cupcake Corner"] and "Which business?" in text(a), opts)
    a.page.fill("#mhSheet [data-mhbill] [name=name]", "Oven lease"); a.page.fill("#mhSheet [data-mhbill] [name=amount]", "99"); a.page.fill("#mhSheet [data-mhbill] [name=day]", "20"); a.page.select_option("#mhSheet [data-mhbill] [name=biz]", "z2"); tap(a, "#mhSheet [data-mhbill] button")
    check("the bill is that business's, and its line says so", a.js("S.bills.find(x => x.name === 'Oven lease').biz") == "z2" and "🧁 Cupcake Corner" in text(a))
    a.js("MH_PADD = true"); go(a, "bills"); a.page.fill("#mhSheet [data-mhbill] [name=name]", "Gym"); a.page.fill("#mhSheet [data-mhbill] [name=amount]", "30"); a.page.fill("#mhSheet [data-mhbill] [name=day]", "21"); tap(a, "#mhSheet [data-mhbill] button")
    check("left on Personal: nothing is written on the bill", a.js("'biz' in S.bills.find(x => x.name === 'Gym')") is False)
    tap(a, '#mhSheet [data-mhpaid="b2"]'); check("marking a business's bill paid: the entry goes to the same business", [x.get("biz") for x in tx(a, "Work phone")] == ["z1"])
    tap(a, '#mhSheet [data-mhbilledit="b2"]'); check("the bill's form shows its business", a.js("document.querySelector('#mhSheet [data-mhbillsave] [name=biz]').value") == "z1")
    a.page.select_option("#mhSheet [data-mhbillsave] [name=biz]", "z2"); tap(a, "#mhSheet [data-mhbillsave] .btn:not(.ghost)")
    check("another business for a bill already paid this month: this month's entry follows", a.js("S.bills.find(x => x.id === 'b2').biz") == "z2" and [x.get("biz") for x in tx(a, "Work phone")] == ["z2"])
    a.js("mh().tx.push({ id: 'old', date: '2026-10-15', amt: -65, what: 'Work phone', cat: 'utilities', src: 'bill 2026-10', bill: 'b2', biz: 'z1' })"); tap(a, '#mhSheet [data-mhbilledit="b2"]'); a.page.select_option("#mhSheet [data-mhbillsave] [name=biz]", ""); tap(a, "#mhSheet [data-mhbillsave] .btn:not(.ghost)")
    check("back to Personal: this month's entry too, last month's stays as it was", a.js("'biz' in S.bills.find(x => x.id === 'b2')") is False and {x["date"][:7]: x.get("biz") for x in tx(a, "Work phone")} == {"2026-11": None, "2026-10": "z1"}, tx(a, "Work phone"))
    a.js("bizPut(mh().tx.find(x => x.what === 'Work phone' && x.date.startsWith('2026-11')), 'z1'); save(); 0"); tap(a, '#mhSheet [data-mhbilledit="b2"]'); a.page.fill("#mhSheet [data-mhbillsave] [name=amount]", "66"); tap(a, "#mhSheet [data-mhbillsave] .btn:not(.ghost)")
    check("changing only a bill's amount leaves the business picked on its entry alone", a.js("S.bills.find(x => x.id === 'b2').amount") == 66 and [x.get("biz") for x in tx(a, "Work phone") if x["date"].startswith("2026-11")] == ["z1"], tx(a, "Work phone"))
    tap(a, '#mhSheet [data-mhunpaid="b2"]'); check("Undo paid still takes only this month's entry out", [x["id"] for x in tx(a, "Work phone")] == ["old"])
    a.js("S.bills.push({ id: 'i1', name: 'Insurance', amount: 120, day: 28, paid: '2026-10', cat: 'insurance', biz: 'z1' }, { id: 'i2', name: 'Insurance', amount: 120, day: 28, paid: '2026-10', cat: 'insurance', biz: 'z2' }); save(); 0"); go(a, "bills")
    tap(a, '#mhSheet [data-mhpaid="i1"]'); tap(a, '#mhSheet [data-mhpaid="i2"]'); check("two businesses with the same bill: each payment is logged", [(x["bill"], x["biz"]) for x in tx(a, "Insurance")] == [("i1", "z1"), ("i2", "z2")], tx(a, "Insurance"))
    a.js("bizClick({}); mhClick({ mhpaid: 'i2' }); 0"); check("... and marking one twice still logs it once", len(tx(a, "Insurance")) == 2, tx(a, "Insurance"))
    a.js("S.bills = S.bills.filter(b => b.id !== 'i2'); S.bills.push({ id: 'i3', name: 'Insurance', amount: 120, day: 28, paid: '2026-10', cat: 'insurance', biz: 'z2' }); mhClick({ mhpaid: 'i3' }); 0")
    check("... a bill taken out, put in again and marked paid the same day isn't logged twice", len(tx(a, "Insurance")) == 2, tx(a, "Insurance"))
    a.js("S.bills = S.bills.filter(b => b.name !== 'Insurance'); mh().tx = mh().tx.filter(x => x.what !== 'Insurance'); save(); 0")
    go(a, "spend"); check("Transactions: a business's entry says whose it is, a personal one doesn't", "🌱 Sunny Lawn Care" in text(a) and a.js("[...document.querySelectorAll('#mhSheet .mv-tx')].find(e => e.innerText.includes('Corner Market')).innerText").count("🌱") == 0)
    tap(a, '#mhSheet [data-mhedit="t0"]'); a.page.select_option("#mhSheet [data-mhtxcat] [name=biz]", "z2"); a.page.select_option("#mhSheet [data-mhtxcat] [name=cat]", "dining"); tap(a, "#mhSheet [data-mhtxcat] button")
    check("an entry: category and business in one go, still on Transactions", a.js("(x => [x.cat, x.biz])(mh().tx.find(x => x.id === 't0'))") == ["dining", "z2"] and a.js("MH_TAB") == "spend")
    tap(a, '#mhSheet [data-mhedit="t0"]'); a.page.select_option("#mhSheet [data-mhtxcat] [name=biz]", ""); tap(a, "#mhSheet [data-mhtxcat] button"); check("... and back to Personal", a.js("'biz' in mh().tx.find(x => x.id === 't0')") is False)
    a.page.fill("#mhSheet [data-mvq]", "sunny lawn"); a.page.wait_for_timeout(120); L = a.js("[...document.querySelectorAll('#mvTxList .mv-tx b')].map(e => e.textContent)"); check("searching Transactions by the business's name", set(L) == {"Mower blades", "Lawn job, Elm St", "Gas for the mower", "To savings", "Summer job", "Work phone"}, L); a.js("MV_Q = ''")
    a.page.fill("#mhSheet [data-mhtx] [name=amt]", "12"); a.page.fill("#mhSheet [data-mhtx] [name=what]", "Sprinkles"); a.page.select_option("#mhSheet [data-mhtx] [name=biz]", "z2"); tap(a, "#mhSheet [data-mhtx] .btn"); check("typed in on Transactions", [x.get("biz") for x in tx(a, "Sprinkles")] == ["z2"])
    a.js("MV_ADD = 'manual'"); go(a, "add"); a.js("document.querySelector('#mhSheet [name=dir][value=in]').checked = true"); a.page.fill("#mhSheet [data-mhtx] [name=amt]", "75"); a.page.fill("#mhSheet [data-mhtx] [name=what]", "Birthday order"); a.page.select_option("#mhSheet [data-mhtx] [name=biz]", "z2"); tap(a, "#mhSheet [data-mhtx] .btn")
    x = tx(a, "Birthday order"); check("money in, from the ＋ page", len(x) == 1 and x[0]["amt"] == 75 and x[0]["biz"] == "z2" and x[0]["cat"] == "income", x)
    a.js("(() => { MV_SCAN = { img: 'data:image/jpeg;base64,AAAA', read: true, f: mvFields({ kind: 'receipt', merchant: 'Baking Supply', amount: 41.2, date: '2026-11-10' }, 'receipt') }; showMh('add'); })()"); a.page.wait_for_timeout(100)
    a.page.select_option("#mhSheet [data-mvsave] [name=biz]", "z2"); a.page.select_option("#mhSheet [data-mvsave] [name=kind]", "bill"); a.page.wait_for_timeout(150); check("a photo: switching what it is keeps the business picked", a.js("document.querySelector('#mhSheet [data-mvsave] [name=biz]').value") == "z2")
    a.page.select_option("#mhSheet [data-mvsave] [name=kind]", "document"); a.page.wait_for_timeout(120); check("... a paper for the vault doesn't ask", not a.js("!!document.querySelector('#mhSheet [data-mvsave] [name=biz]')")); a.page.select_option("#mhSheet [data-mvsave] [name=kind]", "receipt"); a.page.wait_for_timeout(120)
    a.page.select_option("#mhSheet [data-mvsave] [name=biz]", "z2"); a.js("document.querySelector('#mhSheet [data-mvsave] [name=keep]').checked = false"); tap(a, "#mhSheet [data-mvsave] .mv-go", 300); check("... saved from the photo", [(x["amt"], x.get("biz")) for x in tx(a, "Baking Supply")] == [(-41.2, "z2")], tx(a, "Baking Supply"))
    for kind, find in (("bill", "S.bills.filter(x => x.name === 'Photo one')"), ("paystub", "mh().tx.filter(x => x.what === 'Photo one')")):
        a.js("k => { MV_SCAN = { img: 'data:image/jpeg;base64,AAAA', read: true, f: mvFields({ kind: k, company: 'Photo one', employer: 'Photo one', amount: 10, date: '2026-11-10' }, k) }; showMh('add'); }", kind); a.page.wait_for_timeout(100)
        a.page.select_option("#mhSheet [data-mvsave] [name=biz]", "z1"); a.js("document.querySelector('#mhSheet [data-mvsave] [name=keep]').checked = false"); tap(a, "#mhSheet [data-mvsave] .mv-go", 300); check(f"... a {kind} from a photo too", a.js(find + ".map(x => x.biz)") == ["z1"], a.js(find))
    a.js("(() => { MH_IMPORT = { name: 'shop.csv', rows: parseCsv('Date,Description,Amount\\n11/01/2026,Flour Mill,-30.00\\n11/02/2026,Farmers Market,210.00').rows, src: 'bank', bal: null, balDate: '', acct: '' }; showMh('spend'); })()"); a.page.wait_for_timeout(120)
    a.page.select_option("#mhSheet [data-mhimport] [name=biz]", "z2"); tap(a, "#mhSheet [data-mhimport] .btn:not(.ghost)", 250); check("a whole bank file for one business", a.js("mh().tx.filter(x => ['Flour Mill', 'Farmers Market'].includes(x.what)).map(x => x.biz)") == ["z2", "z2"] and a.js("MH_IMPORT") is None)
    n = a.js("mh().tx.filter(x => x.biz).length"); a.js("hideMh(); render()"); a.js("(() => { const f = document.querySelector('form[data-mhquick]'); f.amt.value = '5'; f.requestSubmit(); })()"); a.page.wait_for_timeout(150); check("Home's quick box stays the same three fields, and is Personal", a.js("document.querySelectorAll('form[data-mhquick] [name]').length") == 3 and a.js("mh().tx.filter(x => x.biz).length") == n)
    check("a business that isn't there (any more) is never written on anything", a.js("[bizPut({}, 'nope'), bizPut({ biz: 'z1' }, 'gone'), bizPut({}, undefined), bizPut({}, 'z1')]") == [{}, {}, {}, {"biz": "z1"}])
    a.close()


def t_page(b, base):
    print("\n[4. a business's page: the numbers]")
    for look in (None, "classic"):
        nm = "new look" if look is None else "classic"; a = hub(b, base, look); before = totals(a); a.js(TWO); check(f"{nm}: picking businesses moves no other number in Money Hub", totals(a) == before)
        go(a, "biz"); rows = [x.replace("\n", " ") for x in a.js("[...document.querySelectorAll('#mhSheet .biz-row')].map(e => e.innerText)")]
        check(f"{nm}: the list: in, out and left for the year", len(rows) == 2 and "$240 in" in rows[0] and "$87.10 out" in rows[0] and "$152.90" in rows[0] and "$0 in" in rows[1], rows)
        tap(a, '#mhSheet [data-mhbiz="z1"]'); check(f"{nm}: This year", stats(a) == ["In $240", "Out $87.10", "Left $152.90"], stats(a))
        want = {"month": ["In $240", "Out $32.10", "Left $207.90"], "last": ["In $500", "Out $0", "Left $500"], "all": ["In $740", "Out $87.10", "Left $652.90"]}
        for p, w in want.items(): tap(a, f'#mhSheet [data-mhbizp="{p}"]'); check(f"{nm}: {p}", stats(a) == w and a.js("document.querySelector('#mhSheet [data-mhbizp].on').dataset.mhbizp") == p, stats(a))
        tap(a, '#mhSheet [data-mhbizp="year"]'); L = a.js("[...document.querySelectorAll('#mhSheet .mv-tx .grow b')].map(e => e.textContent)"); check(f"{nm}: its entries, newest first; own-money moves are listed, not counted", L == ["Mower blades", "Lawn job, Elm St", "To savings", "Gas for the mower"], L)
        cats = [x.replace("\n", " ") for x in a.js("[...document.querySelectorAll('#mhSheet .biz-cat')].map(e => e.innerText)")]; check(f"{nm}: where it went, the biggest first", [c.split("$")[-1] for c in cats] == ["55", "32.10"] and "Transportation" in cats[0], cats)
        bl = [x.replace("\n", " ") for x in a.js("[...document.querySelectorAll('#mhSheet .biz-row')].map(e => e.innerText)")]; check(f"{nm}: its bills, with what's due", len(bl) == 1 and "Work phone" in bl[0] and "Not paid yet" in bl[0] and "$65" in bl[0], bl)
        a.close()
    a = hub(b, base, two=True); go(a, "biz"); tap(a, '#mhSheet [data-mhbiz="z1"]')
    a.page.fill("#mhSheet [data-mhtx] [name=amt]", "18.50"); a.page.fill("#mhSheet [data-mhtx] [name=what]", "Lawn bags"); tap(a, "#mhSheet [data-mhtx] .btn"); check("Add one by hand lands here and stays here", [x.get("biz") for x in tx(a, "Lawn bags")] == ["z1"] and a.js("[MH_TAB, MH_BIZ]") == ["biz", "z1"] and stats(a)[1] == "Out $105.60", stats(a))
    tap(a, '#mhSheet [data-mhedit="t1"]'); check("changing an entry opens right here", a.js("[MH_TAB, MH_BIZ]") == ["biz", "z1"] and a.js("!!document.querySelector('#mhSheet [data-mhtxcat=t1]')")); a.page.select_option("#mhSheet [data-mhtxcat] [name=biz]", "z2"); tap(a, "#mhSheet [data-mhtxcat] button")
    check("... moved to the other business: gone from this page, which stays open", "Mower blades" not in text(a) and a.js("[MH_TAB, MH_BIZ]") == ["biz", "z1"] and a.js("mh().tx.find(x => x.id === 't1').biz") == "z2")
    tap(a, '#mhSheet [data-mhdel="tx:t4"]'); check("✕ takes an entry out and the page stays", "Gas for the mower" not in text(a) and a.js("[MH_TAB, MH_BIZ]") == ["biz", "z1"])
    tap(a, '#mhSheet .biz-row[data-mhbilledit="b2"]'); check("a bill opens its form in Bills", a.js("MH_TAB") == "bills" and a.js("!!document.querySelector('#mhSheet [data-mhbillsave=b2]')"))
    for how, js in (("Bills on Unpaid", "S.bills.find(b => b.id === 'b2').paid = '2026-11'; MH_PF = 'unpaid'"), ("the calendar view", "MV_PVIEW = 'cal'"), ("another day picked", "MV_PDAY = '2026-11-26'")):
        a.js(f"MH_PEDIT = null; {js}; 0"); go(a, "biz"); a.js("MH_BIZ = 'z1'; 0"); go(a, "biz"); tap(a, '#mhSheet .biz-row[data-mhbilledit="b2"]'); check(f"... also with {how}", a.js("!!document.querySelector('#mhSheet [data-mhbillsave=b2]')"))
    a.js("hideMh(); render()"); go(a, "biz"); check("closing and coming back starts at the list", "This year so far" in text(a))
    check("broke even to the cent: no red minus zero", "−" not in a.js("bizNet(0.3 - 0.1 - 0.2)") and "neg" not in a.js("bizNet(0.3 - 0.1 - 0.2)") and "−$2" in a.js("bizNet(-2)"))
    a.js("for (let i = 0; i < 150; i++) mh().tx.push({ id: 'n' + i, date: '2026-09-01', amt: -1, what: 'Row ' + i, cat: 'fun', acct: '', biz: 'z2' })"); tap(a, '#mhSheet [data-mhbiz="z2"]'); n0 = a.js("document.querySelectorAll('#mhSheet .mv-tx').length"); tap(a, "#mhSheet [data-mhbizmore]"); check("a long list shows 60 at a time", n0 == 60 and a.js("document.querySelectorAll('#mhSheet .mv-tx').length") == 120)
    a.close()


def t_sheet(b, base):
    print("\n[5. the Google Sheet's Businesses tab (a stand-in for Google)]")
    g = G.Google(); a = G.phone(b, base, g, "money"); G.connect(a); check("no business: no tab", g.tab(4206) is None and [s["id"] for s in g.book()["sheets"]] == [4201, 4202, 4203, 4204])
    a.js("(() => { mh().biz = [{ id: 'z1', name: '=1+1', icon: '🏢' }, { id: 'z2', name: 'Cupcake Corner', icon: '🧁' }]; save(); })()"); G.settle(a, 30000); check("a business with nothing on it: still no empty tab", g.tab(4206) is None)
    a.js("(() => { const t = mh().tx; t[0].biz = 'z1'; t[1].biz = 'z2'; t[2].biz = 'z1'; t[3].biz = 'z1'; save(); })()"); G.settle(a, 30000)
    check("the first entries make it: Money Businesses, after Spending", [(s["id"], s["title"]) for s in g.book()["sheets"]][-2:] == [(4204, "Money Spending"), (4206, "Money Businesses")], [(s["id"], s["title"]) for s in g.book()["sheets"]])
    check("its columns", g.grid(4206)[1] == ["Date", "Business", "What", "Category", "In", "Out"], g.grid(4206)[1]); R = g.rows(4206)
    check("every entry with its business, newest first, real dates, typed =1+1 stays words; own-money moves left out", R == [[G.serial("2026-11-12"), "=1+1", "+Corner Market", "Groceries", "", 24.8], [G.serial("2026-11-11"), "Cupcake Corner", "Pizza Night", "Eating out", "", 32], [G.serial("2026-11-06"), "=1+1", "Paycheck", "Paycheck", 1450, ""]], R)
    check("money and dates look like money and dates", g.tab(4206)["fmt"][("col", 0)]["numberFormat"]["type"] == "DATE" and g.tab(4206)["fmt"][("col", 4)]["numberFormat"]["type"] == "CURRENCY")
    check("the Spending tab still has all of them, the same seven columns", len(g.rows(4204)) == 6 and len(g.grid(4204)[1]) == 7, len(g.rows(4204)))
    a.js("mh().biz[1].name = 'Cupcakes & Co'; save()"); G.settle(a, 30000); check("a new name follows", [r[1] for r in g.rows(4206)] == ["=1+1", "Cupcakes & Co", "=1+1"])
    n = g.writes(); a.js("mh().biz[0].icon = '🚚'; save()"); G.settle(a, 30000); check("a new picture alone sends nothing", g.writes() == n)
    G.phone(b, base, g, "day", keep=a); G.connect(a); check("Day Hub on the same sheet fills in its own tabs, has no such tab and leaves this one alone", g.tab(4101) is not None and g.tab(4106) is None and len(g.rows(4206)) == 3, [s["id"] for s in g.book()["sheets"]])
    G.phone(b, base, g, "home", keep=a); G.connect(a); check("... and so does Home Hub", g.tab(4301) is not None and g.tab(4306) is None and len(g.rows(4206)) == 3, [s["id"] for s in g.book()["sheets"]])
    G.phone(b, base, g, "money", keep=a, seed=False); G.settle(a, 3000)
    f = g.book(); f["sheets"] = [s for s in f["sheets"] if s["id"] != 4206]; a.js("mh().tx[4].biz = 'z2'; save(); SH_CHECKED = false"); G.settle(a, 30000); bx = G.box(a)
    check("a person who deletes the tab doesn't get it back by itself, and is told", g.tab(4206) is None and "Money Businesses" in bx, bx[:400])
    G.tap(a, "now"); check("Update now brings it back", g.tab(4206) is not None and len(g.rows(4206)) >= 3)
    a.js("closeSettings(); showMh('biz'); 0"); a.js("bizClick({ mhbizdel: 'z1' }); bizClick({ mhbizdel: 'z2' }); 0"); G.settle(a, 30000); check("no business left: the tab stays, empty", g.tab(4206) is not None and g.rows(4206) == [], g.rows(4206))
    a.js("hideMh(); 0"); G.tap(a, "off"); bx = G.box(a); check("the box says what goes in before you connect", "bills, subscriptions, budget, spending and businesses" in bx, bx[:200]); a.close()
    pv = open(os.path.join(T.ROOT, "..", "moneyhub", "privacy.html"), encoding="utf-8").read(); row = next(x for x in pv.split("<tr>") if "connect a Google Sheet" in x); ai = next(x for x in pv.split("<tr>") if "Ask Money Hub" in x)
    check("the privacy page says it, for the sheet and for the AI helper", "if you added businesses, which one each was for" in row and "the name of each business you added" in ai)


def t_rest(b, base):
    print("\n[6. the AI helper, the Marvel Bar, the Play app, the switch, broken data]")
    a = hub(b, base); c = a.js("JSON.stringify(mhContext())"); check("the AI helper is told nothing about businesses when there are none", "business" not in c)
    a.js(TWO); c = a.js("mhContext()"); check("... and by name with the totals when there are", c["businesses"][0] == {"name": "Sunny Lawn Care", "thisMonth": {"moneyIn": 240, "moneyOut": 32.1}, "thisYear": {"moneyIn": 240, "moneyOut": 87.1}} and [r.get("business") for r in c["recent"]][:2] == [None, "Sunny Lawn Care"], c["businesses"])
    a.page.wait_for_function("window.__marvelBar === true"); L = a.js("(() => { mbOpen(); const r = MB.list.map(c => [c.id, c.t, c.sub || '']); mbShut(); return r; })()") if a.js("typeof mbShut === 'function'") else a.js("(() => { mbOpen(); return MB.list.map(c => [c.id, c.t, c.sub || '']); })()")
    mine = [x for x in L if str(x[0]).endswith("biz:z1")]; check("the Marvel Bar finds a business by name, with no amounts", len(mine) == 1 and mine[0][1] == "Sunny Lawn Care" and "$" not in mine[0][2] and any(x[1] == "Businesses" for x in L), mine)
    for q, want in (("sunny lawn", "z1"), ("businesses", None), ("cupcake", "z2")):
        ok = a.js("""([q]) => { hideMh(); mbOpen(); const i = document.querySelector('#mbPanel .mb-in'); i.value = q; i.dispatchEvent(new Event('input', { bubbles: true })); MB.q = q; mbDrawList(); const n = MB.rows.findIndex(r => /Sunny Lawn Care|Cupcake Corner|^Businesses$/.test(r.t)); if (n < 0) return MB.rows.map(r => r.t); mbPick(n); return true; }""", [q]); a.page.wait_for_timeout(350)
        check(f"typing “{q}” opens {'its page' if want else 'Businesses'}", ok is True and a.js("[MH_TAB, MH_OPEN, MH_BIZ]") == ["biz", True, want or ""], (ok, a.js("[MH_TAB, MH_OPEN, MH_BIZ]")))
    a.close()
    a = hub(b, base, two=True, path=T.MONEYP + "?src=play"); go(a, "biz"); t1 = text(a); tap(a, '#mhSheet [data-mhbiz="z1"]'); t2 = text(a); bad = re.findall(r"\bPro\b|\$2\.99|trial|[Ww]hop|[Uu]pgrade|[Pp]rice", t1 + t2); check("the Play app: no price, plan or Whop words", a.js("STORE_MODE") and not bad, bad); a.close()
    a = T.App(b, base, path=T.MONEYP, at=AT, look=None); a.ctx.route("**/features.js*", lambda r: r.fulfill(body=open(os.path.join(T.ROOT, "features.js"), encoding="utf-8").read().replace("MONEY_BIZ: true", "MONEY_BIZ: false"), content_type="application/javascript"))
    a.js(SEED); a.js(TWO); a.page.evaluate("navigator.serviceWorker.getRegistrations().then(l => Promise.all(l.map(r => r.unregister())))"); a.page.goto(base + T.MONEYP + "?v=2"); a.page.wait_for_function("typeof render === 'function'"); a.page.wait_for_timeout(200)
    check("the switch off: no pick, no tag, no tile, nothing for the sheet; what was picked stays saved", a.js("switchOn('MONEY_BIZ')") is False and a.js("bizAll().length") == 0 and a.js("bizPick('') + bizTag(mh().tx[1])") == "" and a.js("mhContext().businesses === undefined") and a.js("sheetTabs().map(t => t.key).join()") == "summary,bills,budget,spending" and a.js("mh().tx[1].biz") == "z1")
    a.js("document.querySelector('#mvNav [data-mtgo=more]').click()"); a.page.wait_for_timeout(150); check("... not in More either", not a.js("!!document.querySelector('.mt-more [data-mhtab=biz]')")); go(a, "spend"); tap(a, '#mhSheet [data-mhedit="t1"]'); tap(a, "#mhSheet [data-mhtxcat] button"); check("... changing a category with it off keeps the pick", a.js("mh().tx[1].biz") == "z1"); a.close()
    a = hub(b, base); errs = a.js("""(() => { const bad = []; for (const v of ['x', 5, {}, { length: 2 }, null, [null], [{}], [{ id: 'q' }], [{ id: 'q', name: ['a'] }], [{ id: 'q', name: { a: 1 } }], [{ id: 5, name: 'Five' }], [{ id: 'q', name: 'Ok', icon: ['<b>'] }]]) {
        try { S = normalize({ ...JSON.parse(JSON.stringify(S)), mh: { ...mh(), biz: v } }); render(); for (const t of ['biz', 'bills', 'spend', 'add', 'more']) showMh(t); const z = bizAll()[0]; if (z) { MH_BIZ = z.id; showMh('biz'); MH_BIZED = true; showMh('biz'); bizSubmit({ dataset: { mhbizadd: '1' } }, { name: 'New one', icon: 'x' }); } mhContext(); hideMh(); } catch (e) { bad.push(JSON.stringify(v) + ': ' + e); } } return bad; })()"""); check("broken saved businesses never stop a page", not errs, errs)
    errs = a.js("""(() => { const bad = []; mh().biz = [{ id: 'q1', name: 'Shop', icon: '🏢' }]; const keep = mh().tx.slice();
        for (const d of [undefined, null, '', 'soon', 5, ['2026-11-01'], {}, '2026-13', '11/01/2026']) { mh().tx = [{ id: 'ok1', date: '2026-11-02', amt: -5, what: 'Good one', cat: 'fun', biz: 'q1' }, { id: 'bad1', date: d, amt: -9, what: 'Bad one', cat: 'fun', biz: 'q1' }];
          for (const p of ['month', 'year', 'last', 'all']) { try { MH_TAB = 'biz'; MH_BIZ = 'q1'; MH_BIZP = p; const h = mhBizHtml(); if (h.includes('Bad one')) bad.push('shown ' + d); if (p === 'all' && !h.includes('Good one')) bad.push('lost ' + d); bizFacts(); } catch (e) { bad.push(p + ' ' + JSON.stringify(d) + ': ' + e); } } }
        mh().tx = keep; MH_BIZ = ''; MH_BIZP = 'year'; return bad; })()"""); check("an entry with a broken date never stops a business's page", not errs, errs)
    check("backup: a phone that holds only a business isn't empty", a.js("backupHasData({ mh: { biz: [{ id: 'z1', name: 'Shop' }] } })") is True and a.js("backupHasData({ mh: { biz: [] } })") is False)
    a.js("""(() => { window.__pwn = 0; const P = "'\\"><img src=data:,x onerror=window.__pwn++>"; mh().biz = [{ id: 'q1', name: P, icon: P }]; mh().tx[0].biz = 'q1'; mh().tx[0].what = P; S.bills[0].biz = 'q1'; save(); render(); for (const t of ['biz', 'bills', 'spend', 'add', 'subs']) showMh(t); MH_BIZ = 'q1'; showMh('biz'); MH_BIZED = true; showMh('biz'); MH_PEDIT = 'b1'; showMh('bills'); MH_EDIT = 't0'; showMh('spend'); bizClick({ mhbizdel: 'q1' }); })()"""); a.page.wait_for_timeout(400); check("a name built to run script runs nowhere", a.js("window.__pwn") == 0 and not a.js("document.querySelectorAll('#mhSheet img[src=\"data:,x\"], #toast img').length"))
    a.close()


def t_look(b, base):
    print("\n[7. how it looks: both looks, narrow phones, big text, a tablet]")
    LONG = "(() => { mh().biz.push({ id: 'z3', name: 'The Wonderfully Long Named Little Company', icon: '🏠' }); ['t0','t2'].forEach(i => { mh().tx.find(x => x.id === i).biz = 'z3'; }); S.bills[0].biz = 'z3'; save(); render(); })()"
    for look in (None, "classic"):
        for w, h, big in ((360, 640, False), (390, 844, False), (390, 844, True), (820, 1180, False)):
            a = hub(b, base, look, w, h, two=True, more=LONG); nm = f"{'new look' if look is None else 'classic'} {w}{' big text' if big else ''}"
            if big: a.js("document.documentElement.classList.add('fh-big'); document.body.classList.add('fh-big'); document.documentElement.style.fontSize = '20px'; 0")
            bad = []
            go(a, "biz"); bad.append(("list", wide(a))); shot(a, f"list_{'new' if look is None else 'classic'}_{w}{'_big' if big else ''}")
            tap(a, '#mhSheet [data-mhbiz="z3"]'); bad.append(("page", wide(a))); tap(a, "#mhSheet [data-mhbized]"); bad.append(("edit", wide(a))); shot(a, f"edit_{'new' if look is None else 'classic'}_{w}{'_big' if big else ''}"); tap(a, "#mhSheet [data-mhbized]")
            tap(a, '#mhSheet [data-mhbiz=""]'); tap(a, '#mhSheet [data-mhbiz="z1"]'); bad.append(("page 2", wide(a))); shot(a, f"page_{'new' if look is None else 'classic'}_{w}{'_big' if big else ''}")
            tap(a, '#mhSheet [data-mhedit="t1"]'); bad.append(("entry", wide(a))); a.js("MH_EDIT = null; MH_PADD = true"); go(a, "bills"); bad.append(("bill", wide(a))); tap(a, '#mhSheet [data-mhbilledit="b1"]'); bad.append(("bill form", wide(a))); a.js("MH_PEDIT = null")
            go(a, "spend"); bad.append(("transactions", wide(a))); a.js("MV_ADD = 'manual'"); go(a, "add"); bad.append(("add", wide(a)))
            check(f"{nm}: nothing runs off the side", all(x[1] == [False, False, []] for x in bad), [x for x in bad if x[1] != [False, False, []]])
            a.js("hideMh(); 0"); go(a, "biz"); tap(a, '#mhSheet [data-mhbiz="z1"]'); small = a.js("[...document.querySelectorAll('#mhSheet .biz-row, #mhSheet .biz-top button, #mhSheet [data-mhbizp], #mhSheet .biz-ic')].filter(e => e.tagName === 'BUTTON' && e.getBoundingClientRect().height < 30).map(e => e.innerText)"); check(f"{nm}: every button is big enough to tap", not small, small); a.close()
    if SHOTS:
        a = hub(b, base, two=True); go(a, "bills"); tap(a, '#mhSheet [data-mhbilledit="b2"]'); a.js("document.querySelector('#mhSheet [data-mhbillsave]').scrollIntoView({ block: 'center' })"); shot(a, "bill_form")
        a.js("MH_PEDIT = null"); go(a, "spend"); tap(a, '#mhSheet [data-mhedit="t1"]'); a.js("document.querySelector('#mhSheet [data-mhtxcat]').scrollIntoView({ block: 'center' })"); shot(a, "entry_form"); a.close()
        a = hub(b, base); go(a, "biz"); shot(a, "first_time"); a.close()


def main():
    srv, base = T.serve(); parts = sys.argv[1:]; all_ = {"none": t_none, "add": t_add, "pick": t_pick, "page": t_page, "sheet": t_sheet, "rest": t_rest, "look": t_look}
    with sync_playwright() as p:
        b = p.chromium.launch()
        for k, f in all_.items():
            if not parts or k in parts: f(b, base)
        b.close()
    noise = [e for e in T.ERRORS if not re.search(r"status of (4\d\d|5\d\d)|ERR_INTERNET_DISCONNECTED|ERR_FAILED", e)]; check("no error in any page", not noise, noise[:5])
    print(f"\n{OK} passed, {FAIL} failed"); srv.shutdown(); sys.exit(1 if FAIL else 0)

if __name__ == "__main__":
    main()
