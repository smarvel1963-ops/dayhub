"""
SAVE AS: test_petbook.py   LOCATION: C:/MarvelApps/dayhub/tests/test_petbook.py

PET HUB - petbook.js (Day Hub 2.24; Scott 12/15 "run projects thru the nite", the free ideas of his Pet Hub list that keep everything on the phone):
the Memory Book (pages, looks, what goes in, the saved PDF itself), the lost-pet poster, the health journal, the walk log, costs, supplies, tricks,
the shot record, the party invitation and the holiday card; a Play app; petbook.js missing; a junk backup; narrow phones; no page errors.

RUN:   python tests/test_petbook.py [part ...]        Exit 0 = all passed.
       python tests/test_petbook.py pics <folder>     saves pictures instead.
"""
import base64, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}")
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}")

AT, PETP = "2026-12-16T10:00:00", "/../pethub/"
TABS = ("book", "poster", "journal", "walks", "costs", "supplies", "tricks", "pack")
SEED = """async () => {
  const pic = (emo, a, b, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, a); g.addColorStop(.62, '#eaf6ff'); g.addColorStop(.63, b); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.font = Math.min(w, h) * .62 + 'px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(emo, w / 2, h * .55); return c.toDataURL('image/jpeg', .85); };
  const put = (...a) => ptPhotoPut(pic(...a));
  const face = await put('🐶', '#8ecbff', '#7cc576', 700, 700), m1 = await put('🐶', '#bfe3ff', '#8fd08a', 900, 600), m2 = await put('🏖️', '#ffd9a0', '#f2d7a0', 900, 675),
    m3 = await put('🐕', '#a9d8ff', '#79bd72', 600, 900), m4 = await put('🎂', '#ffd6e8', '#f7b7cf', 800, 800), m5 = await put('🐕‍🦺', '#cfe8ff', '#e8eef4', 900, 600), old = await put('🐈', '#d9c8ff', '#bda6e8', 800, 800);
  S.name = 'Sam'; S.pt = { setup: true, cur: 'bd', pets: [
    { id: 'bd', name: 'Biscuit', species: 'dog', breed: 'Golden Retriever', bday: '2022-06-01', gotcha: '2022-08-20', sex: 'm', color: '#ffb27d', photo: face, look: 'Golden coat, white chest', size: 'l',
      chip: '985112003456789', chipCo: 'HomeAgain', vet: 'Oak Vet', vetPh: '(555) 010-0142', favs: { toy: 'Blue ball', treat: 'Peanut butter', walk: 'River trail' }, lost: { who: 'Sam', ph: '(555) 010-0199', note: '' }, added: '2026-01-01' },
    { id: 'mo', name: 'Mochi', species: 'cat', color: '#c3a8f5', photo: '', added: '2026-01-01' },
    { id: 'rx', name: 'Rex', species: 'dog', bday: '2010-03-01', passed: '2024-02-10', color: '#86bdf5', photo: old, added: '2026-01-01' }],
    care: [{ id: 'cw', pet: 'bd', kind: 'walk', title: 'Evening walk', times: ['18:00'], every: 'daily' }, { id: 'cf', pet: 'bd', kind: 'feed', title: 'Dinner', times: ['17:00'], every: 'daily' }],
    weights: [{ id: 'w1', pet: 'bd', lb: 18, date: '2022-09-01' }, { id: 'w2', pet: 'bd', lb: 71, date: '2026-11-20' }],
    visits: [{ id: 'v1', pet: 'bd', date: '2026-05-01', reason: 'Yearly checkup', cost: '84.50' }, { id: 'v2', pet: 'bd', date: '2027-01-12', reason: 'Teeth', cost: '200' }, { id: 'v3', pet: 'mo', date: '2025-12-30', reason: 'Checkup', cost: 60 }],
    shots: [{ id: 's1', pet: 'bd', name: 'Rabies', given: '2026-05-01', due: '2029-05-01' }, { id: 's2', pet: 'bd', name: 'DHPP', given: '2026-05-01', due: '2027-05-01' }],
    meds: [{ id: 'md', pet: 'bd', name: 'Heartworm chew', dose: '1 chew', times: [], start: '2026-01-01' }],
    mems: [{ id: 'm1', pet: 'bd', kind: 'home', title: 'The day you came home', date: '2022-08-20', note: 'You slept the whole way in the car with your nose in my sleeve, and then you would not go to bed without the yellow blanket.', photo: m1 },
      { id: 'm2', pet: 'bd', kind: 'adv', title: 'First time at the lake', date: '2023-07-04', note: 'You ran in, ran out, and shook on everyone.', photo: m2 },
      { id: 'm3', pet: 'bd', kind: 'trick', title: 'Learned to shake hands', date: '2023-10-10', note: 'It took two bags of treats and one very patient kid.', photo: '' },
      { id: 'm4', pet: 'bd', kind: 'adv', title: 'Up the mountain', date: '2024-05-18', note: 'Six miles. You carried your own water bowl, met two other dogs, and fell asleep in the truck before we had the doors shut. ' + 'Best day of the spring for all of us. '.repeat(4), photo: m3 },
      { id: 'm5', pet: 'bd', kind: 'bday', title: 'Three candles', date: '2025-06-01', note: 'Pumpkin cake. Gone in four seconds.', photo: m4 },
      { id: 'm6', pet: 'bd', kind: 'photo', title: 'First snow day', date: '2026-01-12', note: 'Nobody could get you back inside.', photo: m5 },
      { id: 'r1', pet: 'rx', kind: 'photo', title: 'The old chair', date: '2023-01-05', note: '', photo: old }] };
  saveLocal(); render(); return 0; }"""

T_B = None
class WithUA:
    """The same browser, saying it is the Play app."""
    def __init__(self, ua): self.ua, self.browser_type = ua, T_B.browser_type
    def new_context(self, **k): return T_B.new_context(user_agent=self.ua, **k)
PLAY_UA = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36 MarvelHubApp/1"

def start(b, base, width=390, query="", height=844):
    a = T.App(b, base, path=PETP + query, at=AT, width=width, height=height, look=None)
    a.js(SEED); a.page.wait_for_function("typeof ptbClick === 'function'"); a.js("render(); 0"); a.page.wait_for_timeout(200)
    return a
def go(a, tab, pet="bd"): a.js(f"pt().cur = {json.dumps(pet)}; ptReset(); showPt({json.dumps(tab)}); 0"); a.page.wait_for_timeout(150)
def tap(a, sel, ms=180): a.page.click("#ptSheet " + sel); a.page.wait_for_timeout(ms)
def put(a, sel, v): a.page.fill("#ptSheet " + sel, v)
def txt(a): return a.page.inner_text("#ptSheet")
def drawn(a, pid="ptbImg"):
    a.page.wait_for_function(f"(i => i && i.src.startsWith('data:image/jpeg') && i.naturalWidth > 100)(document.getElementById('{pid}'))")
    return a.js(f"document.getElementById('{pid}').src")
def pages(a):
    m = re.search(r"Page (\d+) of (\d+)", txt(a)); return (int(m[1]), int(m[2])) if m else (0, 0)
def saved(a, sel, ms=90000):
    with a.page.expect_download(timeout=ms) as d: a.page.click("#ptSheet " + sel)
    return d.value.suggested_filename, open(d.value.path(), "rb").read()
SHARE = ("window.__sh = []; navigator.share = async o => { window.__sh.push({ title: o.title, text: o.text || '', n: (o.files || []).length, type: o.files ? o.files[0].type : '' }); };"
         " navigator.canShare = o => !!(window.__files && o.files); 0")
JUDGE = re.compile(r"\b(normal|abnormal|healthy|unhealthy|diagnos\w*|concerning|serious|symptom of|could be|may mean|infection|disease)\b", re.I)


def test_book(b, base):
    print("\n-- The Memory Book")
    import pypdfium2 as pdfium
    a = start(b, base); go(a, "mem")
    check("Memories has the way in", "Make Biscuit's Memory Book" in txt(a)); tap(a, "[data-pttab=book]"); first = drawn(a)
    n = pages(a); check("it opens on page 1 and counts the pages", n[0] == 1 and n[1] >= 7, n)
    kinds = a.js("ptbPages(ptCur()).map(p => p.k).join(' ')")
    check("cover, all about, the memories, Then & Now, the numbers, your own words", kinds.startswith("cover about mem") and kinds.endswith("then nums end"), kinds)
    check("all 6 memories are in it, oldest first", a.js("ptbPages(ptCur()).flatMap(p => p.items || []).filter(i => i.m).map(i => i.m.id).join()") == "m1,m2,m3,m4,m5,m6")
    yrs = a.js("ptbPages(ptCur()).flatMap(p => p.items || []).filter(i => i.t === 'year').map(i => i.text + ':' + i.sub).join('|')")
    check("a year heading once per year, with the birthday of that year", yrs == "2022:|2023:Biscuit turned 1|2024:Biscuit turned 2|2025:Biscuit turned 3|2026:Biscuit turned 4", yrs)
    check("a birthday that hasn't come yet isn't claimed", a.js("ptbTurned({ name: 'X', bday: '2020-12-25' }, '2026')") == "" and a.js("ptbTurned({ name: 'X', bday: '2010-06-01', passed: '2024-02-10' }, '2024')") == "")
    check("nothing runs off a page", a.js("ptbPages(ptCur()).flatMap(p => p.items || []).filter(i => i.m).every(i => i.y + i.h <= 1650 - 120)"), a.js("ptbPages(ptCur()).flatMap(p => p.items || []).map(i => [i.y, i.h])"))
    tap(a, "[data-ptbpage='1']", 500); check("next page draws another page", pages(a)[0] == 2 and drawn(a) != first)
    check("the first page has no way back, the last no way on", a.js("(PTB.page = 0, showPt(), document.querySelector('[data-ptbpage=\"-1\"]').disabled)") and a.js("(PTB.page = 999, showPt(), document.querySelector('[data-ptbpage=\"1\"]').disabled)"))
    a.js("PTB.page = 0; showPt(); 0"); a.page.wait_for_timeout(400); story = drawn(a); tap(a, "[data-ptblook=night]", 600)
    check("a look changes the page and is kept", drawn(a) != story and a.js("ptPet('bd').book.look") == "night"); tap(a, "[data-ptblook=story]", 400)
    put(a, "[data-ptbbook] [name=t]", "Our Biscuit"); put(a, "[data-ptbbook] [name=line]", "For the kids, with love"); tap(a, "[data-ptbbook] button", 400)
    check("your own title and line", a.js("ptbTitle(ptCur()) + '|' + ptbBook(ptCur()).line") == "Our Biscuit|For the kids, with love")
    a.page.click("#ptSheet .pt-bklist summary"); a.page.uncheck("#ptSheet [data-ptbmem=m2]"); a.page.wait_for_timeout(250)
    check("leave one out: 5 of 6, and the list stays open", "5 of 6" in txt(a) and a.js("!!document.querySelector('.pt-bklist').open") and a.js("!ptbUsed(ptCur()).some(m => m.id === 'm2')"))
    a.page.check("#ptSheet [data-ptbpics]"); a.page.wait_for_timeout(250); check("only memories with a photo", "4 of 6" in txt(a))
    a.page.uncheck("#ptSheet [data-ptbpics]"); a.page.wait_for_timeout(200); a.page.check("#ptSheet [data-ptbmem=m2]"); a.page.wait_for_timeout(250)
    want = pages(a)[1]; a.js(SHARE); a.js("window.__files = true; 0")
    name, raw = saved(a, "[data-ptbsave]"); check("saved as one PDF named for the pet", name == "Biscuit-memory-book.pdf" and raw[:8] == b"%PDF-1.4", name)
    pdf = pdfium.PdfDocument(raw); check(f"it opens, with all {want} pages at letter size", len(pdf) == want and [round(v) for v in pdf[0].get_size()] == [612, 792], (len(pdf), pdf[0].get_size()))
    ims = [pdf[i].render(scale=.4).to_pil().convert("RGB") for i in range(len(pdf))]
    check("every page has a picture on it", all(len(im.getcolors(1 << 20) or [0] * 999) > 60 for im in ims))
    check("the title is in the file", pdf.get_metadata_dict().get("Title") == "Our Biscuit", pdf.get_metadata_dict()); check("not huge", len(raw) < 12_000_000, len(raw))
    a.page.wait_for_selector("#ptSheet [data-ptbsend]"); tap(a, "[data-ptbsend]"); s = a.js("window.__sh")
    check("then it can be shared as a file", s and s[-1]["n"] == 1 and s[-1]["type"] == "application/pdf" and s[-1]["title"] == "Our Biscuit", s)
    check("saving again gives the same file at once", saved(a, "[data-ptbsave]", 5000)[1] == raw)
    a.js("pt().mems[0].title = 'Home at last'; save(); showPt(); 0"); check("change a memory and it will be made again", a.page.locator("#ptSheet [data-ptbsend]").count() == 0 and a.js("!ptbMade(ptCur())"))
    go(a, "book", "mo"); k = a.js("ptbPages(ptCur()).map(p => p.k).join()"); check("no memories yet: says so, still a small book", "The book fills up" in txt(a) and k == "cover,about,nums,end", k); drawn(a)
    go(a, "bridge", "rx"); check("a pet that passed: the bridge page offers the book", "Make Rex's Memory Book" in txt(a), txt(a)[:200]); go(a, "book", "rx"); drawn(a)
    check("...in the Night sky look, with gentler words", a.js("ptbBook(ptCur()).look") == "night" and "Forever in our hearts" in a.page.get_attribute("#ptSheet [data-ptbbook] [name=line]", "placeholder"))
    a.js("for (let i = 0; i < 400; i++) pt().mems.push({ id: 'z' + i, pet: 'bd', kind: 'photo', title: 'Day ' + i, date: '2024-06-01', note: 'x', photo: i % 2 ? 'nope' : '' }); 0"); go(a, "book")
    check("too many for one book: says how many it holds", "One book holds 80" in txt(a) and not a.page.locator("#ptSheet [data-ptbsave]").count()); a.close()


def test_poster(b, base):
    print("\n-- Lost-pet poster")
    a = start(b, base); a.js(SHARE); go(a, "pass"); check("the passport has the way in", "Lost-pet poster" in txt(a)); tap(a, "[data-pttab=poster]"); one = drawn(a, "ptbPost")
    check("the tag's number is already in the box", a.page.input_value("#ptSheet [data-ptbposter] [name=ph]") == "(555) 010-0199"); check("nothing to clear yet", "is home - clear" not in txt(a))
    for k, v in (("where", "Oak St by the park"), ("when", "2026-12-15"), ("say", "Shy - please don't chase, just call"), ("rew", "$100")): put(a, f"[data-ptbposter] [name={k}]", v)
    tap(a, "[data-ptbposter] .pt-cta", 600); check("what you type goes on the poster", drawn(a, "ptbPost") != one and a.js("ptPet('bd').poster.where") == "Oak St by the park")
    tap(a, "[data-ptbpost=words]"); s = a.js("window.__sh[0].text")
    check("the words to paste say it all", all(w in s for w in ("LOST DOG: Biscuit", "Golden Retriever", "Oak St by the park", "December 15, 2026", "Reward: $100", "(555) 010-0199", "Please share")), s)
    check("the chip number never goes out", "985112003456789" not in s and "never goes on it" in txt(a)); check("no chip number in the drawing either", a.js("!/chip/.test(ptbPosterDraw.toString() + ptbPosterText.toString())"))
    check("no file sharing here: it saves the picture", saved(a, "[data-ptbpost=pic]", 15000)[0] == "lost-Biscuit.png")
    a.js("window.__files = true; 0"); tap(a, "[data-ptbpost=pic]", 1200); check("with file sharing: the picture is shared", a.js("window.__sh.at(-1).type") == "image/png")
    tap(a, "[data-ptbpost=found]"); check("home again: the poster is cleared", a.js("ptPet('bd').poster === undefined") and "So glad Biscuit is home" in a.page.inner_text("body"))
    a.js("delete ptPet('bd').lost; S.pt.pets[0].poster = { ph: '', where: 5 }; 0"); go(a, "poster")
    check("a cleared number stays cleared, junk is dropped", a.page.input_value("#ptSheet [data-ptbposter] [name=ph]") == "" and a.page.input_value("#ptSheet [data-ptbposter] [name=where]") == "")
    go(a, "poster", "rx"); check("no poster for a pet that passed", "for the pets with you now" in txt(a)); a.close()


def test_journal(b, base):
    print("\n-- Health journal (records only)")
    a = start(b, base); a.js(SHARE); go(a, "health"); check("the health page has the way in", "Health journal" in txt(a)); tap(a, "[data-pttab=journal]")
    tap(a, "[data-ptbjournal] .pt-cta"); check("an empty day isn't saved", "Tap something you noticed" in txt(a) and a.js("pt().journal.length") == 0)
    for s in ("[name=eat][value=less] + span", "[name=en][value=low] + span", "[name=saw][value='Threw up'] + span", "[name=saw][value=Scratching] + span"): a.page.click("#ptSheet [data-ptbjournal] " + s, force=True)
    put(a, "[data-ptbjournal] [name=note]", "Twice after breakfast, then fine."); put(a, "[data-ptbjournal] [name=date]", "2026-12-15"); tap(a, "[data-ptbjournal] .pt-cta")
    j = a.js("(({ date, eat, en, saw, note }) => ({ date, eat, en, saw, note }))(pt().journal[0] || {})")
    check("saved as you tapped it", j == {"date": "2026-12-15", "eat": "less", "en": "low", "saw": ["Threw up", "Scratching"], "note": "Twice after breakfast, then fine."}, j)
    check("shown in plain words", "Eating: less · Energy: low · Threw up, Scratching" in txt(a)); check("the vet is one tap away", a.page.get_attribute("#ptSheet a.pt-call", "href") == "tel:5550100142")
    check("it never says what it means", not JUDGE.search(txt(a)) and "doesn't read them or say what they mean" in txt(a), JUDGE.search(txt(a)))
    tap(a, "[data-ptbjshare]"); s = a.js("window.__sh[0].text")
    check("shared with the vet: the pet, its medicines, the days", all(w in s for w in ("Biscuit - health journal", "71 lb", "Heartworm chew (1 chew)", "December 15, 2026: Eating: less", "Twice after breakfast", "The owner's own notes")) and not JUDGE.search(s), s)
    go(a, "journal", "mo"); check("each pet has its own days", "Nothing yet" in txt(a)); go(a, "journal"); tap(a, "[data-ptdel^='journal:']")
    if a.js("pt().journal.length"): tap(a, "[data-ptdel^='journal:']")
    check("a day can be deleted", a.js("pt().journal.length") == 0); a.close()


def test_walks(b, base):
    print("\n-- Walk log")
    sums = "[...document.querySelectorAll('.pt-bkcounts b')].map(b => b.textContent).join('|')"
    a = start(b, base); go(a, "care"); check("the care page has the ways in", all(w in txt(a) for w in ("Walk log", "Supplies", "Tricks", "Costs"))); tap(a, "[data-pttab=walks]"); tap(a, "[data-ptbwalk=start]")
    check("the timer runs", "Biscuit is on a walk" in txt(a) and a.js("pt().walkOn.pet") == "bd"); check("today's list says a walk is on", a.js("ptNeeds().some(n => /on a walk/.test(n.text) && n.tab === 'walks')"))
    a.page.clock.fast_forward(25 * 60 * 1000); go(a, "walks"); a.page.wait_for_timeout(1200); ck = a.js("document.getElementById('ptbClock').textContent"); check("it keeps time", ck.startswith("25:"), ck)
    tap(a, "[data-ptbwalk=stop]"); w = a.js("pt().walks.map(w => [w.pet, w.date, w.min, w.time])")
    check("finish: saved with its minutes and start time", len(w) == 1 and w[0][0] == "bd" and w[0][2] == 25 and w[0][3] == "09:00", w); check("the timer is gone", a.js("pt().walkOn === undefined"))
    for k, v in (("min", "40"), ("mi", "1.8"), ("where", "River trail")): put(a, f"[data-ptbwalkf] [name={k}]", v)
    check("it offers to tick tonight's walk too", "Also tick “Evening walk” for today" in txt(a)); tap(a, "[data-ptbwalkf] .pt-cta")
    check("typed walk: minutes, miles, where", "40 min · 1.8 mi" in txt(a) and "River trail" in txt(a)); check("and the care task is ticked once", a.js("pt().done['2026-12-16']['cw|18:00']") == 1)
    check("the week adds up", a.js(sums) == "2|1 h 5 min|1.8 mi", a.js(sums))
    put(a, "[data-ptbwalkf] [name=min]", "abc"); tap(a, "[data-ptbwalkf] .pt-cta"); check("no minutes: it asks", "How many minutes" in txt(a) and a.js("pt().walks.length") == 2)
    tap(a, "[data-ptbwalk=start]"); tap(a, "[data-ptbwalk=drop]"); check("a walk can be thrown away", a.js("pt().walks.length") == 2 and a.js("pt().walkOn === undefined"))
    check("no map, no location", "No map and no location" in txt(a) and a.js("!/geolocation/.test(ptbWalk.toString() + ptbWalksHtml.toString() + ptbTick.toString())")); a.close()


def test_costs(b, base):
    print("\n-- Costs")
    sums = "[...document.querySelectorAll('.pt-bkcounts b')].map(b => b.textContent).join('|')"
    a = start(b, base); go(a, "costs"); check("a vet visit's cost is there once, a future one isn't", "$84.50" in txt(a) and "$200" not in txt(a) and a.js("ptbCosts().length") == 2)
    put(a, "[data-ptbcost] [name=amt]", "$62.25"); a.page.select_option("#ptSheet [data-ptbcost] [name=cat]", "food"); put(a, "[data-ptbcost] [name=what]", "30 lb bag"); tap(a, "[data-ptbcost] .pt-cta")
    c = a.js("pt().costs.map(c => [c.pet, c.amt, c.cat, c.what].join()).join()"); check("typed cost saved", c == "bd,62.25,food,30 lb bag", c); check("this month and this year add up", a.js(sums) == "$62.25|$146.75", a.js(sums))
    bars = a.js("[...document.querySelectorAll('.pt-box > .pt-bkbar')].map(b => b.textContent.trim()).join('|')"); check("where it went, biggest first", re.match(r"🩺 Vet\$84\.50\|🍖 Food & treats\$62\.25$", bars), bars); check("last year's cost is listed but not in this year", "$60.00" in txt(a))
    tap(a, "[data-ptbcf=mo]"); check("one pet at a time", "$60.00" in txt(a) and "$62.25" not in txt(a)); tap(a, "[data-ptbcf='']"); check("a visit's cost is changed on the visit, not here", a.page.locator("#ptSheet [data-ptdel^='costs:']").count() == 1)
    put(a, "[data-ptbcost] [name=amt]", "free"); tap(a, "[data-ptbcost] .pt-cta"); check("no number: it asks", "Type how much it cost" in txt(a)); a.close()


def test_supplies(b, base):
    print("\n-- Supplies")
    a = start(b, base); go(a, "supplies"); f = "[data-ptbsup] "
    put(a, f + "[name=name]", "Dry food, 30 lb"); put(a, f + "[name=from]", "2026-11-20"); put(a, f + "[name=days]", "30"); tap(a, f + ".pt-cta"); check("counts down from the day it was opened", "about 4 days left" in txt(a), txt(a)[:200])
    put(a, f + "[name=name]", "Litter"); put(a, f + "[name=days]", "40"); a.page.select_option("#ptSheet " + f + "[name=pet]", "mo"); tap(a, f + ".pt-cta"); check("the one running out first is on top", txt(a).index("Dry food") < txt(a).index("Litter") and "Mochi" in txt(a))
    N = a.js("ptNeeds().filter(n => n.tab === 'supplies').map(n => n.text + '|' + n.sub)"); check("only the low one is on today's list", N == ["Dry food, 30 lb is running low|about 4 days left"], N)
    R = a.js("(() => { const R = []; ptReminders((id, end, at, t, b) => R.push([id.split(':')[0], t]), () => true); return R.filter(r => r[0] === 'ptsup').map(r => r[1]); })()")
    check("a heads-up 3 days before and on the day", len(R) == 4 and "📦 Dry food, 30 lb is running low" in R and "📦 Dry food, 30 lb runs out about today" in R, R)
    tap(a, "[data-ptbnew]"); check("New one: counts again from today", a.js("pt().supplies[0].from") == "2026-12-16" and "about 30 days left" in txt(a)); check("the old bag lasted 26 days: it asks first", "lasted 26 days" in txt(a) and a.js("pt().supplies[0].days") == 30)
    tap(a, "[data-ptblearn=yes]"); check("yes: counts on 26 from now on", a.js("pt().supplies[0].days") == 26 and "lasted 26" not in txt(a)); check("no shop, no prices", not re.search(r"\$|\bbuy\b|\bshop\b|\bdeal", txt(a), re.I)); a.close()


def test_tricks(b, base):
    print("\n-- Tricks and the shot record")
    import pypdfium2 as pdfium
    a = start(b, base); go(a, "tricks"); check("a dog's list, nothing known yet", "0 of 9" in txt(a) and "Leave it" in txt(a)); tap(a, "[data-ptbtrick='sit|l']"); check("learning it", a.js("ptPet('bd').tricks.sit") == "l" and "Learning" in txt(a))
    tap(a, "[data-ptbtrick='sit|done']"); check("knows it: the day is kept and it's a memory", a.js("ptPet('bd').tricks.sit") == "2026-12-16" and a.js("pt().mems.filter(m => m.trick === 'sit').map(m => m.title).join()") == "Learned “Sit”")
    tap(a, "[data-ptbtrick='sit|']"); check("undo takes the memory back out", a.js("pt().mems.filter(m => m.trick === 'sit').length") == 0 and a.js("ptPet('bd').tricks.sit === undefined"))
    go(a, "tricks", "mo"); check("a cat gets its own list", "Happy in the carrier" in txt(a) and "Walk nicely" not in txt(a)); go(a, "health")
    name, raw = saved(a, "[data-ptbshots]", 15000); check("the shot record is one page", name == "Biscuit-shot-record.pdf" and len(pdfium.PdfDocument(raw)) == 1, name)
    check("it says who typed it", a.js("/Typed by the owner[^`]*Not a certificate/.test(ptbShots.toString())")); go(a, "health", "mo"); check("no shots: no button", a.page.locator("#ptSheet [data-ptbshots]").count() == 0)
    go(a, "pack"); check("travel checklist: a dog's list, and what its records say", "0 of 15" in txt(a) and "Poop bags" in txt(a) and "Litter" not in txt(a) and "Rabies shot: May 1, 2026" in txt(a) and "The tag says (555) 010-0199" in txt(a), txt(a)[:1200])
    a.page.check("#ptSheet [data-ptbpack=food]"); a.page.wait_for_timeout(150); a.page.check("#ptSheet [data-ptbpack=tag]"); a.page.wait_for_timeout(150); check("ticks are kept per pet", "2 of 15" in txt(a) and a.js("Object.keys(ptPet('bd').pack).join()") == "food,tag")
    tap(a, "[data-ptbpackclear]"); check("start over for the next trip", "0 of 15" in txt(a) and a.js("ptPet('bd').pack === undefined")); go(a, "pack", "mo"); check("a cat's list has the litter, and says what isn't written down", "Litter" in txt(a) and "Poop bags" not in txt(a) and "No rabies shot written down" in txt(a)); a.close()


def test_cards(b, base):
    print("\n-- The party invitation and the holiday card")
    a = start(b, base); go(a, "card"); check("four kinds of card", a.page.locator("#ptSheet .pt-seg button").count() == 4); tap(a, "[data-ptcardkind=invite]", 500); w = a.js("ptCardWords(ptCur(), 'invite')")
    check("party invitation: the next birthday until you pick a day", w["top"] == "You're invited to" and "Jun 1" in w["chip"], w)
    for k, v in (("d", "2027-06-05"), ("t", "14:00"), ("w", "Our backyard")): put(a, f"[data-ptcardset={k}]", v); a.page.dispatch_event(f"#ptSheet [data-ptcardset={k}]", "change")
    got = a.js("ptCardWords(ptCur(), 'invite').chip + '|' + ptCardOpts().line"); check("your day, time and place are on it", got.startswith("Sat, Jun 5 · 2:00 PM|Our backyard · "), got)
    tap(a, "[data-ptcardkind=hol]", 500); check("holiday card: Happy Holidays in December, the snow look", a.js("ptCardWords(ptCur(), 'hol').top") == "Happy Holidays from" and a.js("ptCardLook('hol')") == "snow" and "Snow day" in txt(a))
    a.page.select_option("#ptSheet [data-ptcardset=hol]", "Happy New Year"); a.page.wait_for_timeout(200); check("New Year says the new year", a.js("ptCardWords(ptCur(), 'hol').chip") == "2027")
    tap(a, "[data-ptcardkind=bday]", 400); check("the birthday card is as it was: no snow, no new boxes", "Snow day" not in txt(a) and a.js("ptCardLook('bday')") == "party" and a.page.locator("#ptSheet [data-ptcardset]").count() == 0); a.close()


def test_safe(b, base):
    print("\n-- Junk, removing a pet, the file missing, the Play app")
    a = start(b, base); a.js("""Object.assign(S.pt, { journal: [1, { id: 'a"b', date: '2026-01-01' }, { id: 'j1', pet: 'bd', date: '2026-12-01', eat: '<b>', en: 5, saw: ['Threw up', '<img>'], note: { a: 1 } }], walks: 'x',
      costs: [{ id: 'c1', date: '2026-12-01', amt: 'lots', cat: 'zz' }, { id: 'c2', pet: 'bd', date: '2026-12-01', amt: 5, cat: 'zz' }, { id: 'c3', pet: 'bd', date: 'no', amt: 5 }],
      supplies: [{ id: 's1', from: '2026-12-01', days: -4, name: 7, kind: 'q' }], walkOn: 'yes' }); Object.assign(S.pt.pets[0], { book: [1], tricks: 'x', poster: 'y' }); 0""")
    k = a.js("(P => [P.journal.length, P.journal[0].eat + P.journal[0].en + P.journal[0].note, P.journal[0].saw.join(), P.walks.length, P.costs.length, P.costs[0].cat, P.supplies[0].days, P.supplies[0].kind, P.walkOn === undefined].join('|'))(pt())")
    check("a backup with junk in it: only known things survive", k == "1||Threw up|0|1|other|1|other|true", k); words = ""
    for t in TABS: go(a, t); words += txt(a)
    check("and every page still opens", not re.search(r"NaN|undefined|\[object", words), re.findall(r".{30}(?:NaN|undefined|\[object).{30}", words))
    a.js("pt().walks.push({ id: 'w9', pet: 'bd', date: '2026-12-01', min: 5 }, { id: 'w8', pet: 'mo', date: '2026-12-01', min: 5 }); ptClick({ ptremove: 'bd' }); ptClick({ ptremove: 'bd' }); 0")
    k = a.js("[pt().walks.map(w => w.id).join(), pt().journal.length, pt().costs.length].join('|')"); check("removing a pet takes its rows with it", k == "w8|0|0", k); a.close()

    n = len(T.ERRORS); a = T.App(b, base, path=PETP, at=AT, look=None); a.page.route("**/petbook.js*", lambda r: r.abort()); a.js("caches.keys().then(k => Promise.all(k.map(c => caches.delete(c))))")
    a.js("navigator.serviceWorker.getRegistrations().then(R => Promise.all(R.map(r => r.unregister()))).then(() => 0)"); a.page.reload(); a.page.wait_for_function("document.querySelector('#hero .greet')"); a.js(SEED); a.page.wait_for_timeout(300)
    check("without petbook.js (no signal the first time) Pet Hub still works", a.js("typeof ptbClick") == "undefined" and "Biscuit" in a.page.inner_text("body")); go(a, "mem")
    check("...with no dead buttons", "Memory Book" not in txt(a) and "First snow day" in txt(a)); go(a, "book"); check("...and the page itself says it's loading", "Loading" in txt(a)); a.close(); del T.ERRORS[n:]

    a = start(WithUA(PLAY_UA), base, query="?src=play"); words = ""
    for t in TABS: go(a, t); words += txt(a)
    bad = re.findall(r"\bPro\b|free trial|\$4\.99|per month|Whop|🖨", words); check("the Play app: no Pro, trial or price words, no Print button", not bad, bad)
    go(a, "book"); drawn(a); check("the Play app: the book saves as a file", saved(a, "[data-ptbsave]")[0] == "Biscuit-memory-book.pdf"); src = a.js("fetch('../dayhub/marvelbar.js').then(r => r.text())")
    check("the Marvel Bar knows the new pages", all(f'mbPt("{t}")' in src for t in TABS)); a.close()


def test_narrow(b, base):
    print("\n-- Narrow phones, Night look")
    for night in ("false", "true"):
        a = start(b, base, width=320); a.js(f"localStorage.setItem(PT_LOOK_KEY, {night} ? 'night' : 'day'); render(); ptNavEnsure(); 0"); check("the look is on", a.js("document.body.classList.contains('ptn')") == (night == "true"))
        a.js("""pt().walks.push({ id: 'w', pet: 'bd', date: '2026-12-16', time: '10:00', min: 125, mi: 12.25, where: 'A very long trail name that goes on and on and on' });
          pt().supplies.push({ id: 's', pet: '', name: 'Super premium grain free salmon kibble', kind: 'food', from: '2026-11-01', days: 30 }); pt().costs.push({ id: 'c', pet: 'bd', date: '2026-12-01', amt: 123456.78, cat: 'ins', what: 'A long note about what this one was' }); 0""")
        for t in TABS + ("card", "mem", "care", "health", "pass", "more"):
            go(a, t); w = a.js("(s => s.scrollWidth - s.clientWidth)(document.querySelector('#ptSheet .sheet-body'))"); check(f"{'night' if night == 'true' else 'day'} {t}: fits 320px", w <= 1, w)
        a.close()


def pics(b, base, out):
    import pypdfium2 as pdfium
    from PIL import Image
    os.makedirs(out, exist_ok=True); a = start(b, base, height=900)
    def sheet(ims, n, path, gap=12):
        w, h = ims[0].size; s = Image.new("RGB", ((w + gap) * n + gap, (h + gap) * -(-len(ims) // n) + gap), "#8a8f9c")
        for i, im in enumerate(ims): s.paste(im, (gap + (i % n) * (w + gap), gap + (i // n) * (h + gap)))
        s.save(path, quality=85)
    for look in ("story", "classic", "night"):
        a.js(f"ptPet('bd').book = {{ look: '{look}' }}; 0"); go(a, "book"); drawn(a); raw = saved(a, "[data-ptbsave]")[1]; open(f"{out}/book_{look}.pdf", "wb").write(raw)
        pdf = pdfium.PdfDocument(raw); sheet([pdf[i].render(scale=.62).to_pil().convert("RGB") for i in range(len(pdf))], 5, f"{out}/book_{look}.jpg"); print(look, len(pdf), "pages", len(raw) // 1024, "KB")
    a.js("""ptPet('bd').book = {}; ptPet('bd').poster = { where: 'Oak St by the park', when: '2026-12-15', say: "Shy - please don't chase, just call", ph: '(555) 010-0199', rew: '$100' };
      pt().walks.push({ id: 'w1', pet: 'bd', date: '2026-12-16', time: '08:10', min: 42, mi: 1.8, where: 'River trail' }, { id: 'w2', pet: 'bd', date: '2026-12-14', time: '17:30', min: 25, mi: 1.1, where: '' });
      pt().supplies.push({ id: 's', pet: 'bd', name: 'Dry food, 30 lb', kind: 'food', from: '2026-11-20', days: 30 }, { id: 's2', pet: 'mo', name: 'Litter', kind: 'litter', from: '2026-12-10', days: 40 });
      pt().costs.push({ id: 'c', pet: 'bd', date: '2026-12-01', amt: 62.25, cat: 'food', what: '30 lb bag' }, { id: 'c2', pet: 'bd', date: '2026-10-03', amt: 45, cat: 'groom', what: 'Bath and nails' });
      pt().journal.push({ id: 'j', pet: 'bd', date: '2026-12-15', eat: 'less', en: 'low', saw: ['Threw up'], note: 'Twice after breakfast, then fine.' }); ptPet('bd').tricks = { sit: '2026-12-01', stay: 'l' }; 0""")
    def canvas(expr, name): open(f"{out}/{name}.png", "wb").write(base64.b64decode(a.js(f"{expr}.then(c => c.toDataURL('image/png'))").split(",")[1]))
    canvas("ptbPosterDraw(ptPet('bd'), .8)", "poster_file"); canvas("ptbShots(ptPet('bd'))", "shots_file")
    for k in ("invite", "hol"): a.js(f"PT_CARD.kind = '{k}'; PT_CARD.look = ''; PT_CARD.d = '2027-06-05'; PT_CARD.t = '14:00'; PT_CARD.w = 'Our backyard'; 0"); canvas("ptCardDraw(ptCardOpts())", f"card_{k}")
    for night in (0, 1):
        a.js(f"localStorage.setItem(PT_LOOK_KEY, '{'night' if night else 'day'}'); render(); ptNavEnsure(); 0"); shots = []
        for t in ("book", "poster", "journal", "walks", "costs", "supplies", "tricks", "pack"):
            go(a, t); a.page.wait_for_timeout(700); p = f"{out}/{'n_' if night else ''}{t}.png"; a.page.screenshot(path=p); shots.append(Image.open(p).convert("RGB"))
        sheet(shots, 4, f"{out}/screens{'_night' if night else ''}.jpg")
    a.close()


def main():
    global T_B
    srv, base = T.serve()
    with sync_playwright() as p:
        b = T_B = p.chromium.launch()
        if len(sys.argv) > 2 and sys.argv[1] == "pics":
            pics(b, base, sys.argv[2]); b.close(); srv.shutdown(); print([e for e in T.ERRORS if "favicon" not in e][:6]); return
        for t in (test_book, test_poster, test_journal, test_walks, test_costs, test_supplies, test_tricks, test_cards, test_safe, test_narrow):
            if len(sys.argv) < 2 or any(x in t.__name__ for x in sys.argv[1:]):
                try: t(b, base)
                except Exception as e: check(f"{t.__name__} ran to the end", False, str(e)[:600])
        b.close()
    srv.shutdown()
    errs = [e for e in T.ERRORS if "favicon" not in e and "ERR_" not in e and "Failed to load" not in e]
    check("no page / console errors anywhere", not errs, errs[:6])
    print(f"\n{OK} passed, {FAIL} failed")
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
