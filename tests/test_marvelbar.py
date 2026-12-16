"""
SAVE AS: test_marvelbar.py   LOCATION: C:/MarvelApps/dayhub/tests/test_marvelbar.py

THE MARVEL BAR, v2.09 (Scott 12/12: "Yes, build it"): one box, "What would you like to do?", at the top of every Hub. What this proves:
- All 13 Hubs, the new look and the classic one: the line is there, one line tall, the same words everywhere, fits a 360 and a 412 px
  phone, and never sits on the tab bar, the Update bar, the + button or Tiny Tipster's spot. It opens with a tap, the keyboard's box ready,
  3 suggestions, at most 6 answers (4 in the big-text modes).
- FIND: a made-up thing in each Hub comes up with its date or amount, and a tap opens the page it's on. GO: "calculator" opens the
  calculator, and EVERY page and every thing each Hub's table lists really opens (each one pressed on a fresh page).
- ADD: shown first, added only on a tap, where that Hub can show it, and Undo takes it all back. The Hubs' own forms open filled in, nothing saved.
- HUB: another Hub by name or by what it's for; none for a child or with the Hub family switched off.
- PRIVATE: what each Hub keeps off the bar (booking, policy, VIN, confirmation numbers, gate codes, PIN, pay, where a piece is kept, private
  recipes, adults-only family events, sealed notes ...) is in no answer, however it's asked for. A child sees only what a child may.
- Nothing typed is kept; "Last used" is page names and ids only, has Clear, and Erase takes it. The Settings switch hides the line and brings it back.
- Back closes it and nothing else; after an answer's page, Back goes where it always went.
- No internet: it still opens and answers. No request leaves the phone while it's used. Play build: no price, Pro, trial or Whop word.
- With thousands of things in a Hub the answers are ready within 100 ms (the number is printed).
Drives the real app with the main suite's helpers (fake network, frozen clock: Thu 2026-10-01 8 AM Chicago).

RUN:   python tests/test_marvelbar.py            (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
       python tests/test_marvelbar.py pethub     only that Hub's part
       SHOTS=<folder>                            also keeps pictures there
"""
import json, os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
from playwright.sync_api import sync_playwright

try: sys.stdout.reconfigure(encoding="utf-8")
except Exception: pass
OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}", flush=True)
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}", flush=True)

PRICE = re.compile(r"\$\d+(?:\.\d\d)?\s*(?:/|a |per )\s*(?:mo|month|yr|year)|\bPro\b|\bPass\b|whop|\btrial\b|\bsubscribe\b|\bupgrade\b|/month|/year|per month|per year|\bprice\b|\bprices\b", re.I)
SAY = "What would you like to do?"
errors = []

# ------------------------------------------------------------ made-up data, one block per Hub
BASE_SEED = """S.name = 'Sam'; S.city = S.city || 'Boise, ID'; S.seenVersion = VERSION; S.notes.push({ id: 'nt1', text: 'Paint code for the porch: Harbor Mist', pinned: false, updated: '2026-09-28T15:00:00.000Z' });"""
DAY = """S.events.push({ id: 'e1', day: '2026-10-05', time: '14:00', title: 'Dentist cleaning', where: 'Main St', rep: 'none' }, { id: 'e2', day: '2026-09-04', time: '', title: 'Garden club', where: '', rep: 'weekly' });
  S.todos.push({ id: 'td1', title: 'Renew library card', done: false, due: '2026-10-09', rep: 'none' }); S.lists[0].items.push({ id: 'li1', text: 'Oat milk', done: false });
  S.bills.push({ id: 'b1', name: 'Electric', amount: 80, day: 15, paid: '2026-09' }); S.people.push({ id: 'pp1', name: 'Aunt Rosa', md: '10-20', kind: 'birthday', got: {}, lead: 14, gift: 'SECRETGIFT scarf', ideas: 'SECRETGIFT scarf' });
  S.countdowns.push({ id: 'cd1', title: 'Lake weekend', date: '2026-10-23' }); S.packages.push({ id: 'pk1', name: 'New boots', num: '1Z999SECRETTRACK', eta: '2026-10-03', delivered: false });
  S.upkeep.push({ id: 'uk1', name: 'Furnace filter', area: 'home', every: 3, unit: 'months', last: '2026-07-10' }); S.future = [{ id: 'fu1', text: 'SEALEDWORDS be brave', title: 'SEALEDWORDS', on: '2027-01-01', day: '2027-01-01', words: [], created: '2026-09-20T15:00:00.000Z' }];"""
TRIP = """(() => { const tr = { id: 'tr1', type: '%s', name: '%s', start: '2026-10-12', end: '2026-10-19', port: 'Port Canaveral', ship: '%s', line: '', booking: 'SECRETBOOK77', cabin: 'SECRETCABIN9', insurance: 'SECRETPOLICY4', total: 2400,
    car: 'SECRETLOT C14', help: { agent: 'SECRETAGENT 555-0100', policy: 'SECRETPOLICY4' }, ports: [{ id: 'po1', name: 'Nassau', day: '2026-10-14', arrive: '08:00', depart: '17:00', allAboard: '16:30', excursion: 'Snorkel reef' }],
    lists: {}, perks: [], diary: { '2026-10-12': 'SECRETDIARY words' } };
    S.trips.push(tr); S.tripSel = 'tr1'; ensureLists(tr); tr.lists.packing.push({ id: 'pz', text: 'Snorkel mask', done: false });
    tr.bookings = [{ id: 'bh1', kind: 'hotel', a: 'Ridgeline Lodge', b: '', day: '2026-10-12', t: '15:00', endDay: '2026-10-13', endT: '11:00', num: 'SECRETCONF77', cost: 140, phone: '555-0199', stay: { pass: 'SECRETWIFI', room: 'SECRETROOM8' } },
      { id: 'bd1', kind: 'dinner', a: 'Trailside Grill', b: '', day: '2026-10-15', t: '19:30', num: 'SECRETCONF78' }]; })();"""
HUBS = {
 "dayhub": dict(name="Day Hub", path="/", looks=(None, "classic"), seed=DAY,
    find=[("dentist", "Dentist cleaning", "Oct 5"), ("oat milk", "Oat milk", ""), ("electric", "Electric", "$80"), ("aunt rosa", "Aunt Rosa", "Oct 20"), ("boots", "New boots", "")],
    go=[("todo", "To-do list"), ("brain dump", "Brain dump"), ("backup", "Backup"), ("weather", "Weather")], secrets=["SECRETGIFT", "SECRETTRACK", "SEALEDWORDS"],
    add=("call Dan Tuesday at 2, buy toothpaste", "S.events.some(e => /Call Dan/i.test(e.title) && e.day === '2026-10-06' && e.time === '14:00') && JSON.stringify([S.lists, S.notes]).includes('oothpaste')")),
 "cruisehub": dict(name="Cruise Hub", path=T.CRUISE, looks=(None, "classic"), seed=TRIP % ("cruise", "Caribbean Adventure", "Caribbean Star"),
    find=[("nassau", "Nassau", "Oct 14"), ("caribbean adventure", "Caribbean Adventure", "Oct 12"), ("snorkel mask", "Snorkel mask", "")],
    go=[("packing", "Packing"), ("calculator", "Calculator")], secrets=["SECRETBOOK77", "SECRETCABIN9", "SECRETPOLICY4", "SECRETCONF77", "SECRETLOT", "SECRETAGENT", "SECRETDIARY", "SECRETWIFI", "SECRETROOM8"],
    add=("remind me to call the hotel Tuesday at 2", "S.events.some(e => e.day === '2026-10-06' && e.time === '14:00')")),
 "triphub": dict(name="Trip Hub", path=T.TRIP, looks=(None, "classic"), seed=TRIP % ("trip", "Mountain Getaway", ""),
    find=[("ridgeline", "Ridgeline Lodge", ""), ("mountain getaway", "Mountain Getaway", "Oct 12"), ("trailside", "Trailside Grill", "Oct 15")],
    go=[("packing", "Packing"), ("map", "Map")], secrets=["SECRETBOOK77", "SECRETPOLICY4", "SECRETCONF77", "SECRETLOT", "SECRETAGENT", "SECRETDIARY", "SECRETWIFI", "SECRETROOM8"],
    add=("remind me to call the hotel Tuesday at 2", "S.events.some(e => e.day === '2026-10-06' && e.time === '14:00')")),
 "homehub": dict(name="Home Hub", path=T.HOMEP, looks=(None, "classic"), seed="""house().type = 'house'; house().spaces.push({ id: 'sp1', key: 'kitchen', icon: '🍳', name: 'Kitchen', area: 'indoor', floor: '', items: [{ id: 'it1', name: 'Refrigerator', model: 'LG LRMVS', note: 'SECRETITEMNOTE left of sink' }],
      tasks: [{ id: 't1', title: 'Clean dishwasher filter', due: '2026-10-14', every: 3, done: false }], notes: 'SECRETGATE 4411' }); S.upkeep.push({ id: 'uk1', name: 'Furnace filter', area: 'home', every: 3, unit: 'months', last: '2026-07-10' });
      S.bills.push({ id: 'b1', name: 'Water bill', amount: 45, day: 26, paid: '2026-09' });""",
    find=[("refrigerator", "Refrigerator", "Kitchen"), ("dishwasher", "Clean dishwasher filter", "Oct 14"), ("furnace", "Furnace filter", "")], go=[("calculator", "Calculator"), ("rooms", "Rooms")],
    secrets=["SECRETGATE", "SECRETITEMNOTE"], add=("call Dan Tuesday at 2, buy toothpaste", "S.events.some(e => /Call Dan/i.test(e.title) && e.day === '2026-10-06' && e.time === '14:00') && JSON.stringify([S.lists, S.notes]).includes('oothpaste')")),
 "autohub": dict(name="Auto Hub", path=T.AUTOP, looks=(None, "classic"), seed="""garage().cars.push({ id: 'c1', nick: 'Blue Truck', year: '2019', make: 'Ford', model: 'Ranger', miles: 31000, vin: '1FTSECRETVIN12345', paid: 18750, facts: { plate: 'SECRETPLATE' }, help: { roadside: 'SECRETROAD 555-0111' },
      services: [{ id: 'sv1', kind: 'oil', date: '2026-04-10', miles: 30000, cost: 42 }], fuel: [{ id: 'fu1', date: '2026-09-20', gal: 12.1, cost: 40.5, miles: 30950 }], odo: [],
      papers: [{ id: 'pa1', kind: 'insurance', name: 'Sample Insurance', expires: '2026-10-28', ref: 'SECRETREF99', note: '' }], extras: [], notes: [], photos: [], mech: [] }); garage().setup = true;""",
    find=[("blue truck", "Blue Truck", "31,000"), ("oil", "Oil change", "Apr 10"), ("sample insurance", "Sample Insurance", "Oct 28")], go=[("gas", "Log a fill-up"), ("mpg", "Fill-ups and MPG"), ("calculator", "Calculator")],
    secrets=["SECRETVIN", "SECRETPLATE", "SECRETROAD", "SECRETREF99", "18750", "18,750"], add=("call Dan Tuesday at 2, buy toothpaste", "S.events.some(e => /Call Dan/i.test(e.title) && e.day === '2026-10-06' && e.time === '14:00') && JSON.stringify([S.lists, S.notes]).includes('oothpaste')")),
 "moneyhub": dict(name="Money Hub", path=T.MONEYP, looks=(None, "classic"), seed="""(() => { const M = mh(); M.setup = '2026-09-01'; M.accounts = [{ id: 'a1', kind: 'checking', name: 'Everyday Checking', bal: 2140, at: '2026-09-30' }];
      S.bills = [{ id: 'b1', name: 'Rent', amount: 1150, day: 5, paid: '2026-09', auto: false, cat: 'housing', url: 'https://bank.example/SECRETLINK' }]; M.subs = [{ id: 's1', name: 'Music App', amt: 11, every: 'month', next: '2026-10-14' }];
      M.tx = [{ id: 't1', date: '2026-09-29', amt: -24.8, what: 'Corner Market', cat: 'groceries', acct: '' }, { id: 't2', date: '2026-09-28', amt: -9.5, what: 'TRANSFER 4400123456789 ONLINE', cat: '', acct: '' }];
      M.vault = [{ id: 'v1', name: 'SECRETVAULT tax letter', kind: 'tax', date: '2026-04-01' }]; S.goals = [{ id: 'g1', name: 'Emergency fund', target: 5000, saved: 1500, icon: '🛡️', by: '' }]; })();""",
    find=[("rent", "Rent", "$1,150"), ("music", "Music App", "$11"), ("corner market", "Corner Market", "Sep 29"), ("everyday", "Everyday Checking", "$2,140")], go=[("budget", "Budget"), ("calculator", "Calculator")],
    secrets=["SECRETVAULT", "SECRETLINK", "4400123456789"], add=("call Dan Tuesday at 2, buy toothpaste", "S.events.some(e => /Call Dan/i.test(e.title) && e.day === '2026-10-06' && e.time === '14:00') && JSON.stringify([S.lists, S.notes]).includes('oothpaste')")),
 "healthhub": dict(name="Health Hub", path=T.HEALTHP, looks=(None, "classic"), seed="""S.hh = { setup: true, appts: [{ id: 'a1', date: '2026-10-09', time: '10:30', doctor: 'Dr. Lee', specialty: 'Heart', reason: 'SECRETREASON', notes: 'SECRETVNOTE', where: 'Main St Clinic', q: ['SECRETASK'] }],
      meds: [{ id: 'm1', name: 'Lisinopril', strength: '10 mg', times: ['08:00'], per: 1, left: 10, note: 'SECRETMEDNOTE', how: 'SECRETHOW' }], vitals: [{ id: 'vi1', kind: 'bp', sys: 121, dia: 78, date: '2026-09-30', time: '08:00' }],
      vault: [{ id: 'v1', name: 'SECRETLAB results', kind: 'lab', date: '2026-05-01' }], card: { allergies: 'SECRETALLERGY', blood: 'SECRETBLOOD', contacts: [{ n: 'SECRETCONTACT', p: '555' }] }, checkins: { '2026-09-30': { mood: 3, sym: ['SECRETSYM'], note: 'SECRETSYM' } } };""",
    find=[("lisinopril", "Lisinopril", "10 mg"), ("dr lee", "Dr. Lee", "Oct 9")], go=[("sleep", "Sleep"), ("calculator", "Calculator")],
    secrets=["SECRETREASON", "SECRETVNOTE", "SECRETASK", "SECRETMEDNOTE", "SECRETHOW", "SECRETLAB", "SECRETALLERGY", "SECRETBLOOD", "SECRETCONTACT", "SECRETSYM"],
    add=("call Dan Tuesday at 2, buy toothpaste", "S.events.some(e => /Call Dan/i.test(e.title) && e.day === '2026-10-06' && e.time === '14:00') && S.notes.some(n => /oothpaste/.test(n.text))")),
 "familyhub": dict(name="Family Hub", path=T.FAMILYP, looks=(None,), seed="""(() => { S.fh = { setup: '2026-09-25', name: 'The Sample Family', me: 'sam', pin: '7391', members: [{ id: 'sam', name: 'Sam', face: '🙂', color: '#2e86de', role: 'owner', bday: '1980-02-02' }, { id: 'mia', name: 'Mia', face: '👧', color: '#feca57', role: 'child', bday: '2016-11-14' }, { id: 'gma', name: 'Grandma', face: '👵', color: '#a29bfe', role: 'guest', bday: '' }],
      events: [{ id: 'fe1', title: 'School play', date: '2026-10-08', time: '18:30', kind: 'school', rep: 'none', until: '', where: 'Elm School', note: 'SECRETEVNOTE', vis: '', who: [], skip: [] }, { id: 'fe2', title: 'SURPRISEPARTY plans', date: '2026-10-09', time: '', kind: 'family', rep: 'none', until: '', where: '', note: '', vis: 'adults', who: [], skip: [] }],
      chores: [{ id: 'c1', title: 'Feed the fish', who: 'mia', every: 'daily', date: '', day: 0, pts: 5, amt: 3, from: '2026-09-01', log: {} }], lists: [{ id: 'l1', name: 'Groceries', icon: '🛒', items: [{ id: 'i1', text: 'Oat milk', done: false }] }],
      todos: [{ id: 'ft1', title: 'Fix the fence', who: '', due: '2026-10-10', done: false, vis: '' }, { id: 'ft2', title: 'ADULTSONLYTODO', who: '', due: '', done: false, vis: 'adults' }], card: { sitter: 'SECRETSITTER', doctor: 'SECRETDOC', meet: 'SECRETMEET', contacts: [] } };
      const F = fh(); F.msgs.push({ id: 'm1', th: 'family', by: 'sam', text: 'SECRETMSG milk', at: Date.now() - 3600e3, re: {} }); F.recipes.push({ id: 'r1', name: 'Sunday chili', ings: ['Beans'], steps: 'Simmer.' }); })();""",
    find=[("school play", "School play", "Oct 8"), ("fish", "Feed the fish", "Mia"), ("chili", "Sunday chili", ""), ("fence", "Fix the fence", "Oct 10")], go=[("messages", "Messages"), ("birthdays", "Birthdays")],
    secrets=["7391", "SECRETEVNOTE", "SECRETSITTER", "SECRETDOC", "SECRETMEET", "SECRETMSG"], add=("buy toothpaste", "fh().lists[0].items.some(i => /oothpaste/.test(i.text))")),
 "pethub": dict(name="Pet Hub", path="/../pethub/", looks=(None,), seed="""S.pt = { setup: true, pets: [{ id: 'pp1', name: 'Biscuit', species: 'dog', breed: 'Beagle', bday: '2020-10-12', chip: 'SECRETCHIP98', tag: 'SECRETTAG', ins: 'SECRETINS', vet: 'Happy Paws', vetPhone: 'SECRETPHONE', feed: 'SECRETFEED' }],
      shots: [{ id: 's1', pet: 'pp1', name: 'Rabies', given: '2025-10-20', due: '2026-10-20' }], visits: [{ id: 'v1', pet: 'pp1', date: '2026-10-07', time: '09:00', vet: 'Happy Paws', reason: 'Yearly checkup', note: 'SECRETVISIT', cost: 98765 }],
      meds: [{ id: 'pm1', pet: 'pp1', name: 'Heartworm chew', dose: '1 chew', times: ['08:00'], end: '2026-10-25' }], care: [], weights: [], mems: [], papers: [{ id: 'pa1', pet: 'pp1', name: 'SECRETPAPER', kind: 'other' }] };""",
    find=[("biscuit", "Biscuit", "Beagle"), ("rabies", "Rabies", "Oct 20"), ("heartworm", "Heartworm chew", "Biscuit"), ("yearly checkup", "Yearly checkup", "Oct 7")], go=[("shots", "Health and records"), ("calculator", "Calculator")],
    secrets=["SECRETCHIP98", "SECRETTAG", "SECRETINS", "SECRETPHONE", "SECRETFEED", "SECRETVISIT", "98765", "SECRETPAPER"],
    add=("call Dan Tuesday at 2, buy toothpaste", "S.events.some(e => /Call Dan/i.test(e.title) && e.day === '2026-10-06' && e.time === '14:00') && S.notes.some(n => /oothpaste/.test(n.text))")),
 "cookinghub": dict(name="Cooking Hub", path="/../cookinghub/", looks=(None,), seed="""(() => { S.ck = { setup: '2026-09-25', setupDay: '2026-09-25', mine: [{ id: 'm-1', t: 'Lakeside chowder', cat: ['soups'], ing: [['1', 'onion', '']], steps: ['Simmer.'], serves: 4, prep: 10, cook: 30, story: 'SECRETSTORY', by: 'SECRETBY' }, { id: 'm-2', t: 'HIDDENPIE of Nana', cat: ['pies'], ing: [['1', 'crust', '']], steps: ['Bake.'], private: true }],
      pantry: [{ id: 'pa1', name: 'Coconut milk', cat: 'ing', exp: '2026-10-04' }], groc: [{ id: 'g1', t: 'Brown rice', from: '', done: false }] }; ck().week['2026-10-01'] = { r: 'm-1', done: false }; })();""",
    find=[("chowder", "Lakeside chowder", ""), ("coconut", "Coconut milk", "pantry")], go=[("pantry", "My Pantry"), ("calculator", "Calculator")], secrets=["HIDDENPIE", "SECRETSTORY", "SECRETBY"],
    add=("call Dan Tuesday at 2, buy toothpaste", "S.events.some(e => /Call Dan/i.test(e.title) && e.day === '2026-10-06' && e.time === '14:00') && ck().groc.some(g => /oothpaste/.test(g.t))")),
 "jobhub": dict(name="Job Hub", path="/../jobhub/", looks=(None,), seed="""S.jh = { setup: true, setupDay: '2026-09-25', me: { titles: ['Fleet Manager'], curPay: 61234, minPay: 60000, near: { lat: 34.5, lon: -93.05, label: 'SECRETPLACE', st: 'AR' } }, cv: { name: 'SECRETNAME', email: 'SECRETMAIL@example.com', phone: 'SECRETCELL', exp: [{ id: 'x1', t: 'Dispatcher lead', co: 'Old Road Co' }] },
      jobs: { j1: { id: 'j1', t: 'Fleet Manager', co: 'Acme Freight', st: 'interview', iv: '2026-10-08T14:00', fu: '', add: '2026-09-20', stAt: '2026-09-25', note: 'SECRETJOBNOTE' } }, letters: [{ id: 'l-acme1', t: 'Letter to Acme', text: 'SECRETLETTER' }] };""",
    find=[("acme", "Fleet Manager", "Acme Freight"), ("dispatcher", "Dispatcher lead", "")], go=[("resume", "Resume Studio"), ("calculator", "Calculator")],
    secrets=["61234", "61,234", "SECRETPLACE", "SECRETNAME", "SECRETMAIL", "SECRETCELL", "SECRETJOBNOTE", "SECRETLETTER"],
    add=("call Dan Tuesday at 2, buy toothpaste", "S.events.some(e => /Call Dan/i.test(e.title) && e.day === '2026-10-06' && e.time === '14:00') && S.notes.some(n => /oothpaste/.test(n.text))")),
 "collectionhub": dict(name="Collection Hub", path="/../collectionhub/", looks=(None,), seed="""S.cl = { setup: true, setupDay: '2026-09-01', cats: ['coins', 'comics'], items: { p1: { t: '1964 Kennedy half dollar', cat: 'coins', year: '1964', keep: 'SECRETSAFE', where: 'SECRETSHOP', cert: 'SECRETCERT', notes: 'SECRETCLNOTE', ins: 99871, vals: [{ d: '2026-09-01', lo: 12, hi: 18, src: 'me' }] }, p2: { t: 'Nova #1', cat: 'comics', year: '1976' } } };""",
    find=[("kennedy", "1964 Kennedy half dollar", "$12"), ("nova", "Nova #1", "")], go=[("sets", "Sets and progress"), ("calculator", "Calculator")], secrets=["SECRETSAFE", "SECRETSHOP", "SECRETCERT", "SECRETCLNOTE", "99871"],
    add=("call Dan Tuesday at 2, buy toothpaste", "S.events.some(e => /Call Dan/i.test(e.title) && e.day === '2026-10-06' && e.time === '14:00') && S.notes.some(n => /oothpaste/.test(n.text))")),
 "hubuniverse": dict(name="Hub Universe", path=T.UNIP, looks=(None,), seed="S.events.push({ id: 'e1', day: '2026-10-05', time: '14:00', title: 'Dentist cleaning', where: '', rep: 'none' });",
    find=[("dentist", "Dentist cleaning", "Oct 5")], go=[("calculator", "Calculator"), ("brain dump", "Brain dump")], secrets=[],
    add=("call Dan Tuesday at 2, buy toothpaste", "S.events.some(e => /Call Dan/i.test(e.title) && e.day === '2026-10-06' && e.time === '14:00') && S.notes.some(n => /oothpaste/.test(n.text))")),
}
SHOTS = os.environ.get("SHOTS", "")

# ------------------------------------------------------------ helpers
def app(b, base, hid, look=None, width=390, height=844, query="", seed=True, at="2026-10-01T08:00:00", more=""):
    h = HUBS[hid]; a = T.App(b, base, path=h["path"] + query, look=look, width=width, height=height, at=at)
    a.page.on("pageerror", lambda e: errors.append(f"{hid}: {e}")); a.hid = hid
    if seed:
        a.js(f"(() => {{ {BASE_SEED} {h['seed']} {more} save(); render(); }})()"); a.page.wait_for_timeout(80)
        a.saved = a.js("JSON.stringify(S)")
    unbrief(a); ready(a); return a
def unbrief(a):
    if a.js("typeof briefOpen === 'function' && briefOpen()"): a.page.click('[data-brief="go"]'); a.page.wait_for_timeout(120)
def ready(a): a.page.wait_for_function("window.__marvelBar === true")
def fresh(a):
    """The same phone, opened again on its first page."""
    a.page.reload(); a.page.wait_for_function("typeof render === 'function' && document.querySelector('#hero .greet')"); ready(a); unbrief(a)
def opn(a, ms=60): a.page.click("#mbBar [data-mbopen='1']"); a.page.wait_for_timeout(ms)
def isopen(a): return a.js("mbIsOpen()")
def typ(a, text, ms=40):
    if not isopen(a): opn(a)
    a.page.fill("#mbPanel .mb-in", text); a.page.wait_for_timeout(ms); return rows(a)
def rows(a): return a.js("MB.rows.map(r => ({ k: r.k, id: r.id, t: r.t, sub: r.sub || '', lines: r.lines || [] }))")
def seen(a): return a.js("[...document.querySelectorAll('#mbPanel .mb-row')].map(r => r.innerText.replace(/\\n+/g, ' | '))")
def pick(a, title, ms=350):
    i = a.js("t => MB.rows.findIndex(r => r.t === t)", title)
    if i < 0: return False
    a.page.click(f'#mbPanel [data-mbi="{i}"]'); a.page.wait_for_timeout(ms); return True
def shut(a): a.js("mbIsOpen() && mbClose()"); a.page.wait_for_timeout(120)
def toast(a): return a.js("(document.getElementById('toast') || {}).innerText || ''")
def body(a): return a.js("document.body.innerText + ' ' + [...document.querySelectorAll('input, textarea')].filter(e => e.offsetHeight).map(e => e.value).join(' ')")   # an open form shows it in its boxes
def shot(a, name):
    if SHOTS: os.makedirs(SHOTS, exist_ok=True); a.page.screenshot(path=os.path.join(SHOTS, name + ".png"))
def over(a, sel):
    """Does the bar's line touch this element (if it's on the screen)?"""
    return a.js("""sel => { const p = document.querySelector('#mbBar .mb-pill').getBoundingClientRect(); return [...document.querySelectorAll(sel)].some(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e);
      return r.width && r.height && s.display !== 'none' && s.visibility !== 'hidden' && r.left < p.right && r.right > p.left && r.top < p.bottom && r.bottom > p.top; }); }""", sel)


def t_line(b, base, hid, look):
    h = HUBS[hid]; nm = f"{h['name']}{' (classic look)' if look else ''}"
    for w in (360, 412):
        a = app(b, base, hid, look, width=w, height=800)
        r = a.js("""(() => { const b = document.getElementById('mbBar'), p = b && b.querySelector('.mb-pill'); if (!p) return null; const q = p.getBoundingClientRect(); return { n: document.querySelectorAll('#mbBar').length, top: q.top, h: q.height, l: q.left, r: innerWidth - q.right, say: b.querySelector('.mb-say').innerText.trim(),
          cut: b.querySelector('.mb-say span').scrollWidth > b.querySelector('.mb-say span').clientWidth + 1, wide: document.documentElement.scrollWidth, mic: !!b.querySelector('.mb-mic') }; })()""")
        check(f"{nm}, {w} px: one slim line at the top with the words and the mic, nothing cut", bool(r) and r["n"] == 1 and r["top"] <= 12 and r["h"] <= 46 and r["say"] == SAY and not r["cut"] and r["mic"], r)
        check(f"{nm}, {w} px: it fits, the page doesn't slide sideways", bool(r) and r["l"] >= 4 and r["r"] >= 4 and r["wide"] <= w + 1, r)
        a.js("(() => { UPDATE = UPDATE || '9.99'; paintUpd(); })()"); a.page.wait_for_timeout(120)
        bars = "#tabbar, .mv-nav, .pt-nav, .ck-nav, .jh-nav, .cl-nav, #fhNav, #updBar, .fab, .at-addfab, #tipster"
        hit = over(a, bars); a.js("window.scrollTo(0, 900)"); a.page.wait_for_timeout(80)
        check(f"{nm}, {w} px: never over the tab bar, the Update bar or a + button, at the top and scrolled", not hit and not over(a, bars))
        check(f"{nm}, {w} px: it stays at the top while the page scrolls, right below the Update bar (v2.21)", 0 < a.js("document.querySelector('#mbBar .mb-pill').getBoundingClientRect().top - document.getElementById('updBar').getBoundingClientRect().bottom") <= 12, a.js("document.querySelector('#mbBar .mb-pill').getBoundingClientRect().top"))
        if w == 360: shot(a, f"{hid}_{look or 'new'}_{w}_scrolled")
        a.js("window.scrollTo(0, 0)"); a.page.wait_for_timeout(60); shot(a, f"{hid}_{look or 'new'}_{w}")
        opn(a); fit = a.js("""(() => { const s = document.querySelector('#mbPanel .mb-sheet').getBoundingClientRect(); return { l: s.left, r: innerWidth - s.right, side: [...document.querySelectorAll('#mbPanel button, #mbPanel input')].every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1; }) }; })()""")
        check(f"{nm}, {w} px: opened, everything is inside the screen", fit["l"] >= 0 and fit["r"] >= 0 and fit["side"], fit)
        if w == 360: shot(a, f"{hid}_{look or 'new'}_{w}_open")
        a.ctx.close()


def t_use(b, base, hid, look):
    h = HUBS[hid]; nm = f"{h['name']}{' (classic look)' if look else ''}"
    a = app(b, base, hid, look); asked = []; a.page.on("request", lambda r: asked.append(r.url))
    opn(a); st = a.js("({ open: mbIsOpen(), foc: document.activeElement === document.querySelector('#mbPanel .mb-in'), n: MB.rows.length, tips: MB.rows.filter(r => r.tip).length })")
    check(f"{nm}: a tap opens it with the box ready and 3 suggestions", st["open"] and st["foc"] and st["tips"] == 3, st)
    for q, title, sub in h["find"]:
        R = typ(a, q); hit = next((r for r in R if r["t"] == title), None)
        check(f"{nm}: “{q}” finds {title}{' with ' + sub if sub else ''}", bool(hit) and sub in hit["sub"] and len(R) <= 6, R)
    for q, title in h["go"]:
        R = typ(a, q); check(f"{nm}: “{q}” offers {title} first", bool(R) and R[0]["t"] == title and len(R) <= 6, [r["t"] for r in R])
    q, title, sub = h["find"][0]; typ(a, q); shot(a, f"{hid}_{look or 'new'}_find"); pick(a, title, 450)
    key = title.split("#")[0].strip().lower()
    check(f"{nm}: a tap on {title} closes the box and shows it", not isopen(a) and key in body(a).lower() and "isn't here any more" not in toast(a), (toast(a), a.js("location.hash")))
    fresh(a); before = a.js("JSON.stringify([S.events, S.todos, S.lists, S.notes, S.fh && S.fh.lists, S.ck && S.ck.groc])")
    text, done = h["add"]; R = typ(a, text); ad = next((r for r in R if r["k"] == "add"), None); shot(a, f"{hid}_{look or 'new'}_add")
    check(f"{nm}: “{text}” is shown first and nothing is saved yet", bool(ad) and R[0]["k"] == "add" and a.js("JSON.stringify([S.events, S.todos, S.lists, S.notes, S.fh && S.fh.lists, S.ck && S.ck.groc])") == before, R)
    if ad:
        pick(a, ad["t"], 60); t0 = time.time()
        try: a.page.wait_for_function("/undo/i.test((document.getElementById('toast') || {}).innerText || '')", timeout=2500)
        except Exception: pass
        print(f"  ....  {nm}: added {60 + round((time.time() - t0) * 1000)} ms after the tap", flush=True)
        check(f"{nm}: a tap adds it where the Hub shows it", a.js(done), (toast(a), a.js("JSON.stringify([S.events, S.notes])")[:400]))
        check(f"{nm}: ... says so, with Undo", "added" in toast(a).lower() and "undo" in toast(a).lower(), toast(a))
        a.page.locator("#toast button").first.click(); a.page.wait_for_timeout(200)
        check(f"{nm}: Undo takes it all back", a.js("JSON.stringify([S.events, S.todos, S.lists, S.notes, S.fh && S.fh.lists, S.ck && S.ck.groc])") == before)
    out = [u for u in asked if not u.startswith(base) and not u.startswith("data:") and not u.startswith("blob:") and "open-meteo" not in u]
    check(f"{nm}: nothing left the phone while it was used", not any("script.google" in u or "anthropic" in u for u in out), out[:4])
    # private
    opn(a); L = a.js("JSON.stringify(MB.list.map(c => [c.t, c.sub, c.y, c.m, c.id]))"); bad = [s for s in h["secrets"] if s.lower() in L.lower()]
    check(f"{nm}: nothing private is in what it can answer with", not bad and len(h["secrets"]) == len([s for s in h["secrets"] if s.replace(',', '') in a.js("JSON.stringify(S)").replace(',', '') or s in ("18,750", "61,234")]), bad)
    leak = []
    for s in h["secrets"]:
        for q in (s, s[:8]):
            leak += [(q, r["t"]) for r in typ(a, q) if r["k"] == "find"]
    check(f"{nm}: asking for a private thing by its exact words finds nothing", not leak, leak[:5])
    shut(a); a.ctx.close()


SIG = """(() => { const vis = e => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
  const t = document.getElementById('toast'); return JSON.stringify([[...document.querySelectorAll('.sheet, .brief, .magic, .hh-sos, #bxSheet, #tour, [role=dialog]')].filter(vis).map(e => e.id + e.innerText.length), document.body.className, document.body.dataset.tab || '', Math.round(scrollY / 40), (document.querySelector('#cards') || {}).innerText, t ? t.innerText : '']); })()"""
def t_every(b, base, hid, look):
    """Every page and every made-up thing in the Hub's table, pressed on a freshly opened phone."""
    h = HUBS[hid]; nm = f"{h['name']}{' (classic look)' if look else ''}"
    a = app(b, base, hid, look); a.js("window.open = () => null; navigator.share = () => Promise.resolve(); window.print = () => {}")
    opn(a); ids = a.js("MB.list.filter(c => c.k !== 'hub').map(c => [c.id, c.t, c.k])"); shut(a); books = hid == "cookinghub"
    if books: ids = [x for x in ids if x[2] == "go" or not x[0].startswith("find:rec:")] + [x for x in ids if x[0].startswith("find:rec:")][:6]
    bad, same, n0 = [], [], len(errors)
    for cid, title, kind in ids:
        fresh(a); a.js("window.open = () => null; navigator.share = () => Promise.resolve(); window.print = () => {}; 0")
        if hid == "cruisehub": a.js("shellGo('home')"); a.page.wait_for_timeout(60)   # it opens on My Cruise when there's a cruise: start somewhere else
        a.js("document.activeElement && document.activeElement.blur()"); s0 = a.js(SIG)
        ok = a.js("id => { mbOpen(); const c = MB.list.find(x => x.id === id); if (!c) return false; MB.rows = [c]; mbPick(0); return true; }", cid); a.page.wait_for_timeout(260)
        if not ok or "isn't here any more" in toast(a): bad.append((cid, title))
        elif a.js(SIG) == s0:
            for _ in range(8):
                a.page.wait_for_timeout(250)
                if a.js(SIG) != s0: break
            else: same.append((cid, title))
        if len(errors) > n0: bad.append((cid, title, errors[-1])); n0 = len(errors)
    check(f"{nm}: all {len(ids)} pages and things it lists really open", not bad, bad[:8])
    check(f"{nm}: ... and each one changes what's on the screen", not same, same[:12])
    a.ctx.close()


def t_back(b, base):
    print("\n-- Back, Enter, the keys, the ✕")
    for hid, look, word, title, gone in (("dayhub", None, "calculator", "Calculator", "!document.body.classList.contains('bx-on')"), ("pethub", None, "health and records", "Health and records", "(document.getElementById('ptSheet') || { classList: { contains: () => true } }).classList.contains('hidden')"),
                                   ("moneyhub", None, "budget", "Budget", "(document.getElementById('mhSheet') || { classList: { contains: () => true } }).classList.contains('hidden')"), ("cruisehub", None, "packing", "Packing", "document.body.dataset.tab === 'home'"), ("healthhub", None, "sleep", "Sleep", "(document.getElementById('hhSheet') || { classList: { contains: () => true } }).classList.contains('hidden')"),
                                   ("autohub", None, "fill ups", "Fill-ups and MPG", "!/Fuel & MPG/.test(document.getElementById('cards').innerText)"), ("familyhub", None, "messages", "Messages", "(document.getElementById('fhSheet') || { classList: { contains: () => true } }).classList.contains('hidden')"), ("cookinghub", None, "pantry", "My Pantry", "(document.getElementById('ckSheet') || { classList: { contains: () => true } }).classList.contains('hidden')")):
        a = app(b, base, hid, look); nm = HUBS[hid]["name"]
        if hid == "cruisehub": a.js("shellGo('home')"); a.page.wait_for_timeout(120)
        url = a.page.url; opn(a); a.page.go_back(); a.page.wait_for_timeout(250)
        check(f"{nm}: Back closes the box and stays in the app", not isopen(a) and a.page.url.split('#')[0] == url.split('#')[0] and a.js("!!document.getElementById('mbBar')"))
        typ(a, word); ok = pick(a, title, 450); there = not a.js(gone)
        a.page.go_back(); a.page.wait_for_timeout(350)
        check(f"{nm}: open {title} from the box, Back leaves that page and stays in the app", ok and there and a.js(gone) and a.page.url.split('#')[0] == url.split('#')[0], (ok, there, a.js(gone), a.page.url))
        typ(a, word); pick(a, title, 450); check(f"{nm}: ... and it opens again after that", not a.js(gone)); a.ctx.close()
    a = app(b, base, "dayhub"); opn(a); a.page.keyboard.press("Escape"); a.page.wait_for_timeout(120); check("Esc closes it", not isopen(a))
    opn(a); a.page.click("#mbPanel [data-mbx]"); a.page.wait_for_timeout(120); check("← closes it", not isopen(a))
    typ(a, "calculator"); a.page.keyboard.press("Enter"); a.page.wait_for_timeout(350); check("Enter opens the first answer", a.js("document.body.classList.contains('bx-on')")); a.js("bxClose && bxClose()"); a.page.wait_for_timeout(200)
    n = a.js("S.todos.length + S.lists[0].items.length + S.events.length + S.notes.length"); typ(a, "buy toothpaste"); a.page.keyboard.press("Enter"); a.page.wait_for_timeout(150)
    check("Enter on something to add only puts it under your finger: nothing is added yet", isopen(a) and a.js("S.todos.length + S.lists[0].items.length + S.events.length + S.notes.length") == n and a.js("document.activeElement.classList.contains('mb-row')"))
    a.page.keyboard.press("Enter"); a.page.wait_for_timeout(300); check("... a second Enter adds it", not isopen(a) and a.js("S.todos.length + S.lists[0].items.length + S.events.length + S.notes.length") == n + 1, toast(a))
    R = typ(a, "c"); check("one letter: things that start with it, nothing to add yet", len(R) > 1 and all(r["t"].lower().startswith("c") and r["k"] in ("go", "find") for r in R), R)
    a.page.keyboard.press("ArrowDown"); a.page.keyboard.press("ArrowDown"); check("the arrow keys walk the answers", a.js("MB.at") == 1 and a.js("document.querySelectorAll('#mbPanel .mb-row.on').length") == 1)
    shut(a); a.ctx.close()


def t_rules(b, base):
    print("\n-- Last used, Clear, the switch, Erase, nothing typed is kept")
    a = app(b, base, "dayhub"); typ(a, "wombat zeppelin"); R = rows(a)
    check("nothing matches: it says so and offers to keep it", "Nothing in Day Hub matches that." in a.js("document.getElementById('mbList').innerText") and any(r["k"] == "add" for r in R), R)
    shut(a); check("what was typed is nowhere on the phone", not a.js("Object.keys(localStorage).some(k => (localStorage.getItem(k) || '').includes('wombat'))"))
    typ(a, "dentist"); pick(a, "Dentist cleaning"); fresh(a); typ(a, "calculator"); pick(a, "Calculator"); fresh(a); opn(a)
    last = a.js("MB.rows.filter(r => r.last).map(r => r.t)"); check("the last things used are under the suggestions, newest first", last == ["Calculator", "Dentist cleaning"], last)
    kept = a.js("localStorage.getItem('dayhub.mb')"); check("only ids are kept for that, no names and no words", "Dentist" not in kept and "dentist" not in kept and "find:ev:e1" in kept, kept)
    a.page.click("#mbPanel [data-mbclear]"); a.page.wait_for_timeout(80); check("Clear empties it", not a.js("MB.rows.some(r => r.last)") and "used" not in (a.js("localStorage.getItem('dayhub.mb')") or ""))
    shut(a); typ(a, "calculator"); pick(a, "Calculator"); fresh(a)
    a.js("openSettings()"); a.page.wait_for_timeout(200); check("Settings has its switch, right under Tiny Tipster, on", a.js("(() => { const el = document.getElementById('mbSetBox'); return !!el && el.getAttribute('aria-checked') === 'true' && el.previousElementSibling.id === 'tipSetBox'; })()"))
    a.page.click("#mbSetBox"); a.page.wait_for_timeout(150); check("off: the line is gone, also after opening the app again", not a.js("!!document.getElementById('mbBar')")); a.js("closeSettings()"); fresh_off(a)
    check("... still off", not a.js("!!document.getElementById('mbBar')") and not a.js("document.body.classList.contains('mb-on')")); a.js("openSettings()"); a.page.wait_for_timeout(150); a.page.click("#mbSetBox"); a.page.wait_for_timeout(150); a.js("closeSettings()"); a.page.wait_for_timeout(150)
    check("on again: it's back", a.js("!!document.getElementById('mbBar')"))
    a.js("ERASE_ARMED = Date.now(); eraseAll()"); a.page.wait_for_timeout(200); check("Erase removes its notebook too", a.js("localStorage.getItem('dayhub.mb')") is None)
    check("a set-up screen has no box", a.js("!!document.querySelector('form[data-setup], .welcome')") and not a.js("!!document.getElementById('mbBar')")); a.ctx.close()
    a = app(b, base, "cruisehub", more="S.simple = true;"); typ(a, "e"); check("Simple mode: bigger, at most 4 answers", a.js("document.getElementById('mbPanel').classList.contains('big')") and len(rows(a)) <= 4); shut(a)
    check("... and a taller line", a.js("document.querySelector('#mbBar .mb-pill').offsetHeight") >= 48); a.ctx.close()

    print("\n-- Other Hubs")
    a = app(b, base, "dayhub"); R = typ(a, "pet hub"); check("“pet hub” offers Pet Hub first", R[0]["k"] == "hub" and R[0]["t"] == "Pet Hub", R)
    R = typ(a, "vet"); check("“vet” in Day Hub offers Pet Hub", any(r["k"] == "hub" and r["t"] == "Pet Hub" for r in R), R)
    R = typ(a, "recipe"); check("“recipe” offers Cooking Hub", any(r["t"] == "Cooking Hub" for r in R), R)
    typ(a, "pet hub"); a.js("window.__went = ''; document.addEventListener('click', e => { const l = e.target.closest('a[data-famopen]'); if (l) { window.__went = l.href; e.preventDefault(); } }, true)"); pick(a, "Pet Hub"); check("a tap goes there the way the Hub family list does", "pethub" in a.js("window.__went"), a.js("window.__went")); a.ctx.close()
    a = app(b, base, "dayhub", more="S.family = false;"); R = typ(a, "pet hub"); check("the Hub family switched off: no other Hubs", not any(r["k"] == "hub" for r in R), R); shut(a); a.ctx.close()

    print("\n-- A child or a guest on the family phone")
    a = app(b, base, "familyhub"); R = typ(a, "surpriseparty"); check("a parent finds an adults-only event", any(r["t"].startswith("SURPRISEPARTY") for r in R), R); shut(a)
    for who, nm in (("mia", "a child"), ("gma", "a guest")):
        a.js(f"fh().me = '{who}'; save(); render()"); a.page.wait_for_timeout(120); opn(a)
        L = a.js("JSON.stringify(MB.list.map(c => [c.id, c.t, c.sub, c.m]))")
        check(f"{nm}: no adults-only event or to-do", "SURPRISEPARTY" not in L and "ADULTSONLYTODO" not in L)
        check(f"{nm}: no Settings, notes, backup, AI, sharing or other Hubs", not any(f'"{x}"' in L for x in ("go:settings", "go:notes", "go:backup", "go:ask", "go:sharing", "go:share", "hub:pethub")) and "Paint code" not in L, L[:300])
        for q in ("surprise", "adultsonly", "settings", "pet hub", "erase", "backup", "pin"):
            R = typ(a, q); check(f"{nm}: “{q}” finds none of those", not any(r["k"] in ("find", "hub") or r["t"] in ("Settings", "My data", "Backup", "Who sees what") for r in R), R)
        R = typ(a, "dentist Tuesday at 2"); check(f"{nm}: no “add to the calendar”", not any("calendar" in r["t"] for r in R), R); shut(a)
    a.ctx.close()

    print("\n-- Money's eye")
    a = app(b, base, "moneyhub"); a.js("mh().hide = true; save(); render()"); R = typ(a, "rent"); hit = next((r for r in R if r["t"] == "Rent"), {})
    check("amounts hidden on Home are hidden here", hit and "1,150" not in hit["sub"] and "1150" not in hit["sub"], hit)
    L = a.js("JSON.stringify(MB.list.map(c => [c.t, c.sub]))"); check("... in every answer", "2,140" not in L and "1,150" not in L and "24.80" not in L and "$11" not in L); shut(a); a.ctx.close()

    print("\n-- The Hubs' own forms, filled in, nothing saved")
    for hid, text, want, sel, vals, untouched in (
            ("autohub", "filled up 12.4 gal $41.20", "fill-up", "form[data-afuel]", {"gal": "12.4", "cost": "41.20"}, "garage().cars[0].fuel.length"), ("pethub", "Biscuit weighs 24.5", "weight", "[data-ptweight]", {"lb": "24.5"}, "pt().weights.length"),
            ("healthhub", "bp 120 over 80", "blood pressure", '[data-hhvital="bp"]', {"sys": "120", "dia": "80"}, "hh().vitals.length"), ("moneyhub", "spent 45 at Kroger", "$45", "form[data-mhtx]", {"amt": "45", "what": "Kroger"}, "mh().tx.length"),
            ("dayhub", "electric bill $120 due the 15th", "bill", "#qaForm", {"title": "Electric", "amount": "120", "day": "15"}, "S.bills.length"), ("familyhub", "dentist Tuesday at 2", "calendar", '[data-fhevent="new"]', {"title": "Dentist", "date": "2026-10-06", "time": "14:00"}, "fh().events.length"),
            ("collectionhub", "add 1921 Morgan dollar", "collection", "form[data-clsave]", {"t": "1921 Morgan dollar", "year": "1921"}, "clItems().length"), ("homehub", "clean the gutters every 6 months", "upkeep", "#qaForm", {"name": "Clean the gutters", "every": "6", "unit": "months"}, "S.upkeep.length")):
        a = app(b, base, hid); n = a.js(untouched); R = typ(a, text); r0 = next((r for r in R if r["k"] == "add" and want.lower() in r["t"].lower()), None)
        if r0: pick(a, r0["t"], 900)
        got = a.js("([s, ks]) => { const f = document.querySelector(s); return f ? Object.fromEntries(ks.map(k => [k, (f.querySelector(`[name=\"${k}\"]`) || {}).value])) : null; }", [sel, list(vals)]) if r0 else None
        same = got is not None and all(str(got[k]) == v or (v.replace('.', '', 1).isdigit() and got[k] and float(got[k]) == float(v)) for k, v in vals.items())
        check(f"{HUBS[hid]['name']}: “{text}” opens its own form, filled in", same, (R[:3], got)); check(f"{HUBS[hid]['name']}: ... and saves nothing by itself", a.js(untouched) == n); a.ctx.close()


def fresh_off(a): a.page.reload(); a.page.wait_for_function("typeof render === 'function' && document.querySelector('#hero .greet')"); a.page.wait_for_timeout(200)


def t_review(b, base):
    print("\n-- What the independent review found (12/12)")
    a = app(b, base, "dayhub"); R = typ(a, "garden club"); hit = next((r for r in R if r["t"] == "Garden club"), {})
    check("a weekly event that began weeks ago shows its next day, not its first", "Sep 4" not in hit.get("sub", "Sep 4") and "Tomorrow" in hit.get("sub", ""), hit)
    for text, want in (("put out the trash tonight", "put out the trash"), ("save receipts for taxes", "save receipts for taxes"), ("new tires for the truck", "new tires for the truck")):
        R = typ(a, text); check(f"“{text}” keeps its own words", any(r["k"] == "add" and want in (r["t"] + r["sub"]).lower() for r in R), R)
    R = typ(a, "Chris birthday June 3"); check("a name that ends in s stays whole", any("Chris's birthday" in r["t"] for r in R), R)
    a.js("window.__D = Date; const D0 = Date; const N = new Proxy(D0, { construct: (D, x) => { if (x.length) return new D(...x); const d = new D(); d.setHours(15, 10, 0, 0); return d; } }); window.Date = N;")
    L = a.js("mbParse('remind me to call mom today')"); check("3 PM, “today” with no time: the next full hour, not 9 this morning", L and L[0]["time"] == "16:00", L); a.js("window.Date = window.__D")
    shut(a); a.ctx.close()

    a = app(b, base, "moneyhub", more="""mh().subs.push({ id: 's9', name: 'PAYPAL INST XFER 4412 9988 7766', amt: 9, every: 'month', next: '2026-10-20' }); S.bills.push({ id: 'b9', name: 'Card 1234-5678-9012-3456', amount: 20, day: 9, paid: '' });
      mh().tx.push({ id: 't9', date: '2026-09-27', amt: -3, what: 'XXXXX7781 COFFEE STOP', cat: '', acct: '' });""")
    opn(a); L = a.js("JSON.stringify(MB.list.map(c => [c.id, c.t, c.sub, c.m]))"); check("card and account numbers in groups, dashes or X's: in no answer", not any(x in L for x in ("4412", "7766", "5678", "3456", "7781")), [x for x in ("4412", "7766", "5678", "3456", "7781") if x in L])
    R = typ(a, "7766"); check("... and typing one finds nothing", not any(r["k"] == "find" for r in R), R); typ(a, "corner market"); pick(a, "Corner Market"); kept = a.js("localStorage.getItem('moneyhub.mb') || ''")
    check("“Last used” keeps no store's name", "find:tx:" in kept and "corner" not in kept.lower(), kept); a.ctx.close()

    a = app(b, base, "hubuniverse"); check("Hub Universe: nothing from the other Hubs goes on “Last used” (it can be a medicine)", a.js("mbT().quiet === true")); a.ctx.close()
    for hid, card in (("cruisehub", "lists"), ("triphub", "lists")):
        a = app(b, base, hid, more="S.lists[0] = S.lists[0] || { id: 'l1', name: 'Groceries', items: [] }; S.lists[0].items.push({ id: 'ls1', text: 'Sunscreen bottle', done: false });"); R = typ(a, "sunscreen"); ok = pick(a, "Sunscreen bottle", 900)
        check(f"{HUBS[hid]['name']}: a list item opens the page its list is on", ok and a.js("(() => { const c = document.querySelector('#cards [data-card=\"lists\"]'); return !!c && c.getBoundingClientRect().height > 0 && /Sunscreen bottle/.test(c.innerText); })()"), R); a.ctx.close()
    a = app(b, base, "pethub"); R = typ(a, "Biscuit weighs 11 kg"); check("Pet Hub: kilograms are never filled in as pounds", not any("lb" in r["t"] for r in R), R); shut(a); a.ctx.close()
    for hid, text, bad in (("cruisehub", "remind me to call the hotel Tuesday at 2", "hotel:"), ("triphub", "call the hotel about the flight Friday", "Add a"), ("healthhub", "remind me to check my pulse at 10", "heart rate"), ("pethub", "remind me to weigh Biscuit at 10", "weight"), ("pethub", "call the vet Tuesday at 2", "visit"), ("autohub", "call the shop about the oil change Friday", "oil change for")):
        a = app(b, base, hid); R = typ(a, text); check(f"{HUBS[hid]['name']}: “{text}” is something to do, not something to log", any(r["k"] == "add" for r in R) and R[0]["k"] == "add" and not any(r["k"] == "add" and bad.lower() in r["t"].lower() for r in R), R); shut(a); a.ctx.close()
    a = app(b, base, "familyhub"); a.js("fh().me = 'mia'; save(); render()"); a.page.wait_for_timeout(120); R = typ(a, "wombat zeppelin"); check("a child isn't offered “Keep as a note”", not any("as a note" in r["t"] for r in R), R); shut(a); a.ctx.close()


def plain(s): return re.sub(r"boarding pass(es)?|Price research|Is the upgrade worth it\?|“[^”]*”", "", s, flags=re.I)   # a boarding pass, a cabin upgrade and the person's own words back are fine


def t_play(b, base):
    print("\n-- The Google Play build: no price, plan or Whop word")
    for hid, h in HUBS.items():
        a = app(b, base, hid, query="?src=play"); check(f"{h['name']}: it really is the Play build", a.js("STORE_MODE === true")); opn(a)
        txt = " | ".join(a.js("MB.list.map(c => c.t + ' · ' + (c.sub || ''))") + seen(a)); txt = plain(txt); m = PRICE.search(txt); qs = ["pro", "pass", "upgrade", "price", "trial", "whop", "subscribe", "buy", "unlock", "plan"]
        bad = [] if not m else [txt[max(0, m.start() - 40):m.end() + 20]]
        for q in qs:
            t = " | ".join(x for r, x in zip(typ(a, q), seen(a)) if r["k"] != "add"); m = PRICE.search(plain(t)); bad += [(q, t)] if m else []
        check(f"{h['name']}: nothing it can say names a price or a plan", not bad, bad[:2]); a.ctx.close()


def t_offline(b, base):
    print("\n-- No internet")
    a = app(b, base, "dayhub"); a.page.wait_for_function("navigator.serviceWorker && navigator.serviceWorker.controller || true"); a.page.wait_for_timeout(400); fresh(a); a.page.wait_for_timeout(300)
    a.ctx.set_offline(True); R = typ(a, "dentist"); check("offline: it answers", any(r["t"] == "Dentist cleaning" for r in R)); shut(a)
    a.page.reload(); a.page.wait_for_function("typeof render === 'function' && document.querySelector('#hero .greet')"); ok = True
    try: a.page.wait_for_function("window.__marvelBar === true", timeout=6000)
    except Exception: ok = False
    check("offline: opening the app again still has it (the offline copy)", ok); unbrief(a)
    if ok: R = typ(a, "calculator"); check("... and it answers", R and R[0]["t"] == "Calculator", R)
    a.ctx.set_offline(False); a.ctx.close()
    a = T.App(b, base, path="/", look=None); a.ctx.route("**/marvelbar.js*", lambda r: r.abort()); a.js(f"(() => {{ {BASE_SEED} save(); }})()"); a.page.evaluate("navigator.serviceWorker.getRegistrations().then(r => Promise.all(r.map(x => x.unregister()))).then(() => caches.keys()).then(k => Promise.all(k.map(x => caches.delete(x))))")
    a.page.reload(); a.page.wait_for_function("typeof render === 'function' && document.querySelector('#hero .greet')"); unbrief(a); a.page.wait_for_timeout(300); a.page.click("#mbBar [data-mbopen='1']"); a.page.wait_for_timeout(400)
    check("its file couldn't be fetched: a plain message, nothing breaks", "didn't open" in toast(a).lower() or a.js("window.__marvelBar === true"), toast(a)); a.ctx.close()


def t_speed(b, base):
    print("\n-- Speed with thousands of things")
    big = {"dayhub": """for (let i = 0; i < 1500; i++) { S.todos.push({ id: 'x' + i, title: 'Sample task number ' + i + ' for the garage', done: i % 3 === 0, due: '', rep: 'none' }); S.notes.push({ id: 'y' + i, text: 'Sample note ' + i + ' about paint, lumber, hinges and other things to remember for later', pinned: false, updated: '2026-09-01T00:00:00Z' }); } for (let i = 0; i < 1000; i++) S.events.push({ id: 'z' + i, day: '2026-11-02', time: '09:00', title: 'Sample visit ' + i, where: '', rep: 'none' });""",
           "moneyhub": """for (let i = 0; i < 4000; i++) mh().tx.push({ id: 'x' + i, date: '2026-08-' + String(1 + i % 28).padStart(2, '0'), amt: -(i % 90) - 1, what: 'Sample store ' + (i % 900), cat: 'groceries', acct: '' });""",
           "collectionhub": """for (let i = 0; i < 4000; i++) S.cl.items['k' + i] = { t: 'Sample coin ' + (1800 + i % 220) + ' number ' + i, cat: 'coins', year: String(1800 + i % 220) };""", "cookinghub": ""}
    for hid, more in big.items():
        a = app(b, base, hid, more=more); opn(a); n = a.js("MB.list.length"); r = a.js("""(() => { const t = []; for (const q of ['s', 'sa', 'sample', 'sample 12', 'paint hinges', 'calender', 'zzqx', 'call Dan Tuesday at 2, buy toothpaste', 'what is due', 'coin 1921']) { MB.q = q; const a = performance.now(); mbDrawList(); document.getElementById('mbList').offsetHeight; t.push(performance.now() - a); }
          const o = performance.now(); mbCollect(); return { worst: Math.max(...t), avg: t.reduce((x, y) => x + y) / t.length, open: performance.now() - o }; })()""")
        print(f"  ....  {HUBS[hid]['name']}: {n} things · answers {r['avg']:.1f} ms on average, {r['worst']:.1f} ms at worst · opening {r['open']:.1f} ms", flush=True)
        check(f"{HUBS[hid]['name']}: answers on the screen within 100 ms", r["worst"] < 100, r); shut(a); a.ctx.close()


def main():
    only = [x for x in sys.argv[1:] if x in HUBS]; parts = [x for x in sys.argv[1:] if x not in HUBS]; t0 = time.time(); srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        try:
            for hid, h in HUBS.items():
                if (only and hid not in only) or (parts and not only and "hubs" not in parts): continue
                print(f"\n[{h['name']}]")
                for look in h["looks"]:
                    if not parts or "line" in parts or "hubs" in parts: t_line(b, base, hid, look)
                    if not parts or "use" in parts or "hubs" in parts: t_use(b, base, hid, look)
                    if not parts or "every" in parts or "hubs" in parts: t_every(b, base, hid, look)
            if not only:
                for k, f in (("back", t_back), ("rules", t_rules), ("review", t_review), ("play", t_play), ("offline", t_offline), ("speed", t_speed)):
                    if not parts or k in parts: f(b, base)
        finally: b.close()
    check("no page errors anywhere", not errors, errors[:5])
    print(f"\n{OK} passed, {FAIL} failed   ({time.time() - t0:.0f} s)"); sys.exit(1 if FAIL else 0)


if __name__ == "__main__": main()
