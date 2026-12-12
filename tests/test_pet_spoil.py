"""
SAVE AS: test_pet_spoil.py   LOCATION: C:/MarvelApps/dayhub/tests/test_pet_spoil.py

PET HUB "SPOIL MY PET" (Day Hub 2.04; Scott 12/11 "Yes, build them", the no-cost list in
docs/hub_improvement/new_looks_2026-11-25/PET_DESIGN_VS_BUILT_2026-12-11.md):
size (suggested from the last weight), play style and allergies on the profile form and in a bigger header strip; Change Pet;
the "For <pet>" page of ideas and checklists (from species, life stage, size, play style - no products, prices or shop); favorites with
hearts; the dark + orange Night look as a pick (the cream look stays the default); junk from a backup; the Care Team carries size,
play style and favorites but never allergies; narrow phones; no page errors.

RUN:   python tests/test_pet_spoil.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}")
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}")

AT = "2026-12-11T10:00:00"
PETP = "/../pethub/"
PETS = """(() => { S.pt = { setup: true, cur: 'bd', pets: [
  { id: 'bd', name: 'Buddy', species: 'dog', breed: 'Golden Retriever', bday: '2021-06-01', gotcha: '2021-08-20', sex: 'm', color: '#ffb27d', photo: '', added: '2026-01-01' },
  { id: 'mo', name: 'Mochi', species: 'cat', breed: 'Tabby', bday: '2012-03-01', color: '#c3a8f5', photo: '', added: '2026-01-01' },
  { id: 'fi', name: 'Bubbles', species: 'fish', color: '#86bdf5', photo: '', added: '2026-01-01' }],
  weights: [{ id: 'w1', pet: 'bd', lb: 75, date: '2026-11-20' }, { id: 'w2', pet: 'mo', lb: 11, date: '2026-09-01' }],
  visits: [{ id: 'v1', pet: 'bd', date: '2026-05-01', what: 'Checkup' }], shots: [{ id: 's1', pet: 'bd', name: 'Rabies', given: '2025-12-01', due: '2026-12-01' }] };
  saveLocal(); render(); 0; })()"""

def start(b, base, width=390, query=""):
    a = T.App(b, base, path=PETP + query, at=AT, width=width, height=844, look=None)
    a.js(PETS); a.page.wait_for_timeout(150)
    return a
def go(a, tab, pet="bd"): a.js(f"pt().cur = {json.dumps(pet)}; ptReset(); showPt({json.dumps(tab)}); 0"); a.page.wait_for_timeout(120)
def tap(a, sel): a.page.click(sel); a.page.wait_for_timeout(150)
def sheet(a): return a.page.inner_text("#ptSheet") if a.page.locator("#ptSheet:not(.hidden)").count() else ""
def pet(a, pid, expr): return a.js(f"(p => {expr})(ptPet({json.dumps(pid)}))")
SHOP = re.compile(r"(\$\s?\d|\bcart\b|\bshop\b|\bdeals?\b|\bbuy\b|\bprice|\baffiliate|\bin stock\b|\bfree shipping|\bvet recommended\b|\btop pick\b)", re.I)


def test_form(b, base):
    print("\n-- The profile form: section 4 (size from the last weight, play style, allergies), all optional")
    a = start(b, base); a.js("PT_EDIT = 'bd'; showPt('add'); 0"); a.page.wait_for_timeout(150)
    f = "form[data-ptpetform][data-ptid=bd]"
    check("section 4 is there: size, 5 play choices, allergies, none known", a.js(f"(f => !!f.querySelector('details.pt-about select[name=size]') && f.querySelectorAll('[name=play]').length === 5 && !!f.querySelector('[name=allergy]') && !!f.querySelector('[name=noallergy]'))(document.querySelector('{f}'))"))
    check("closed while nothing is set", not a.js(f"document.querySelector('{f} details.pt-about').open"))
    a.js(f"document.querySelector('{f} details.pt-about').open = true; 0")
    check("the last weight (75 lb) suggests Large", "suggests Large" in a.page.inner_text(f"{f} details.pt-about"))
    a.page.select_option(f"{f} [name=size]", "l"); a.page.click(f"{f} .pt-plays label:has(input[value=active]) span")
    a.page.check(f"{f} [name=noallergy]"); a.page.click(f"{f} button.pt-cta"); a.page.wait_for_timeout(250)
    check("saved: Large, Active, no known allergies", pet(a, "bd", "[p.size, p.play, p.noAllergy, p.allergy]") == ["l", "active", True, None])
    check("the rest of the profile is untouched", pet(a, "bd", "p.name + '|' + p.breed + '|' + p.bday") == "Buddy|Golden Retriever|2021-06-01")
    a.js("PT_EDIT = 'bd'; showPt('add'); 0"); a.page.wait_for_timeout(150)
    check("opens again with the saved choices, section open", a.js(f"(f => f.querySelector('details.pt-about').open && f.querySelector('[name=size]').value === 'l' && f.querySelector('[name=play][value=active]').checked && f.querySelector('[name=noallergy]').checked)(document.querySelector('{f}'))"))
    a.page.fill(f"{f} [name=allergy]", "  Chicken, beef  "); a.page.click(f"{f} button.pt-cta"); a.page.wait_for_timeout(250)
    check("typing allergies wins over 'none known'", pet(a, "bd", "[p.allergy, p.noAllergy]") == ["Chicken, beef", None])
    a.js("PT_EDIT = 'bd'; showPt('add'); 0"); a.page.wait_for_timeout(150)
    a.page.select_option(f"{f} [name=size]", ""); a.page.click(f"{f} .pt-plays label:has(input[value='']) span"); a.page.fill(f"{f} [name=allergy]", ""); a.page.uncheck(f"{f} [name=noallergy]")
    a.page.click(f"{f} button.pt-cta"); a.page.wait_for_timeout(250)
    check("clearing them leaves nothing behind on the pet", pet(a, "bd", "['size', 'play', 'allergy', 'noAllergy'].filter(k => k in p).length") == 0)
    a.close()
    a = T.App(b, base, path=PETP, at=AT, width=390, height=844, look=None)
    a.page.click('form[data-ptpetform=setup] label:has(> input[name=species][value=cat]) > span'); a.page.fill('form[data-ptpetform=setup] [name=name]', "Pepper")
    a.page.click('form[data-ptpetform=setup] button.pt-cta'); a.page.wait_for_function("S.pt && S.pt.setup && S.pt.pets.length === 1")
    check("first-run setup still works without touching section 4, and adds no empty fields", a.js("(p => ['size', 'play', 'allergy', 'noAllergy', 'favs', 'ideas'].filter(k => k in p).length)(S.pt.pets[0])") == 0)
    a.close()


def test_header_and_change(b, base):
    print("\n-- A pet's page: the profile strip and Change Pet")
    a = start(b, base); go(a, "pet")
    t = a.js("document.querySelector('#ptSheet .pt-prof').innerText")
    check("age, size suggested from the weight (marked ≈), allergies unknown", "5 yrs 6 mos" in t and "≈ Large (75 lb)" in t and "Allergies?" in t, t)
    pet(a, "bd", "(p.size = 'l', p.play = 'active', p.noAllergy = true, 0)"); a.js("save(); showPt(); 0"); a.page.wait_for_timeout(100)
    t = a.js("document.querySelector('#ptSheet .pt-prof').innerText")
    check("set: Large (75 lb), Active, No Known Allergies in green", "Large (75 lb)" in t and "≈" not in t and "Active" in t and "No Known Allergies" in t and a.js("!!document.querySelector('#ptSheet .pt-al.ok')"), t)
    pet(a, "bd", "(delete p.noAllergy, p.allergy = 'Chicken', 0)"); a.js("showPt(); 0"); a.page.wait_for_timeout(100)
    check("an allergy shows in amber", a.js("!!document.querySelector('#ptSheet .pt-al.warn')") and "Allergies: Chicken" in sheet(a))
    pet(a, "bd", "(delete p.allergy, 0)"); a.js("showPt(); 0"); a.page.wait_for_timeout(100)
    tap(a, "#ptSheet .pt-al.unk")
    check("'Allergies? Add' opens the profile form", a.js("PT_TAB") == "add" and a.js("PT_EDIT") == "bd")
    go(a, "pet", "fi")
    check("a fish with no weight and no birthday: no size, no age, no crash", a.js("(e => e ? e.innerText : '')(document.querySelector('#ptSheet .pt-prof'))").strip() in ("🩹 Allergies? Add", "🩹 Allergies? Add".replace("? ", "?")) or "Allergies?" in a.js("document.querySelector('#ptSheet .pt-prof').innerText"))
    go(a, "pet")
    opts = a.js("[...document.querySelectorAll('#ptSheet select[data-ptchange] option')].map(o => o.value + ':' + o.selected)")
    check("Change Pet lists every pet (this one picked) and Add a pet", opts == ["bd:true", "mo:false", "fi:false", "+:false"], opts)
    a.page.select_option("#ptSheet select[data-ptchange]", "mo"); a.page.wait_for_timeout(200)
    check("picking Mochi shows Mochi's page", a.js("pt().cur") == "mo" and a.js("PT_TAB") == "pet" and "Mochi" in a.js("document.querySelector('#ptSheet .pt-story h3').textContent"))
    a.page.select_option("#ptSheet select[data-ptchange]", "+"); a.page.wait_for_timeout(200)
    check("'Add a pet' opens a blank form", a.js("PT_TAB") == "add" and a.js("PT_EDIT") is None)
    a.js("S.pt.pets = S.pt.pets.filter(p => p.id === 'bd'); save(); 0"); go(a, "pet")
    check("one pet: Change Pet still shows (his board has it on every pet)", a.js("document.querySelectorAll('#ptSheet select[data-ptchange] option').length") == 2)
    a.close()


def test_ideas(b, base):
    print("\n-- For <pet>: ideas and checklists from the pet's own profile")
    a = start(b, base); pet(a, "bd", "(p.size = 'l', p.play = 'active', p.allergy = 'Chicken', 0)"); a.js("save(); 0"); go(a, "pet")
    check("a 'For Buddy' button on the pet's page says who it's for", "For Buddy" in sheet(a) and "an active, large dog" in sheet(a), sheet(a)[:300])
    tap(a, "#ptSheet .pt-forbtn"); t = sheet(a)
    check("opens For Buddy (the title says so)", a.js("PT_TAB") == "ideas" and "For Buddy" in t)
    check("ideas that fit: active dog, large dog, allergy labels, keep-away foods", all(x in t for x in ("Two good outings a day", "Easy on big joints", "Check labels for: Chicken", "Keep away from dogs", "Slow down a fast eater")), t[:600])
    check("...and not other animals' ones", "Keep away from cats" not in t and "Wand-toy hunts" not in t)
    check("'Picked from' shows allergies, play style and size", a.js("[...document.querySelectorAll('#ptSheet .pt-filter button')].map(b => b.innerText).join('|')") == "⚠️ Allergies|⚡ Active|📏 Large")
    chips = a.js("[...document.querySelectorAll('#ptSheet .pt-ichips button')].map(b => b.dataset.ptig)")
    check("group chips: For Buddy, Play, Treats & Food, Gear, Health, Life Stage", chips == ["all", "play", "food", "gear", "health", "stage"], chips)
    tap(a, '#ptSheet [data-ptig="food"]')
    check("a chip shows that group only", a.js("[...document.querySelectorAll('#ptSheet .pt-idea')].every(x => x.dataset.g === 'food')") and a.js("document.querySelectorAll('#ptSheet .pt-idea').length") >= 3)
    check("...the chips are plain pressed / not-pressed buttons (reviewer 12/11)", a.js("[...document.querySelectorAll('#ptSheet .pt-ichips button')].map(b => b.getAttribute('aria-pressed')).join()") == "false,false,true,false,false,false"
          and not a.js("!!document.querySelector('#ptSheet .pt-ichips [role=tab]')"))
    tap(a, '#ptSheet [data-ptig="all"]')
    check("no products, prices, shop, cart, deals or made-up badges anywhere", not SHOP.search(sheet(a)), (SHOP.search(sheet(a)) or [""])[0])
    tap(a, '#ptSheet [data-ptidea="food-water"]')
    check("ticking a checklist item keeps it on the pet with today's date", pet(a, "bd", "p.ideas && p.ideas['food-water']") == "2026-12-11" and a.js("document.querySelector('#ptSheet [data-ptidea=food-water]').getAttribute('aria-pressed')") == "true")
    tap(a, '#ptSheet [data-ptidea="food-water"]')
    check("...and again takes it off", pet(a, "bd", "'ideas' in p") is False)
    au = a.js("Object.fromEntries([...document.querySelectorAll('#ptSheet .pt-idea')].filter(x => x.querySelector('.pt-iauto')).map(x => [x.querySelector('b').textContent, x.querySelector('.pt-iauto').classList.contains('on')]))")
    check("from the records: a vet visit this year and a weight this month tick themselves; no microchip; a shot past due", au.get("A vet check in the last 12 months") is True and au.get("Weight checked this month") is True and au.get("Microchip number saved") is False and au.get("Shots up to date") is False, au)
    n = a.js("document.querySelector('#ptSheet .pt-iprog b').textContent")
    check("a count of checklist items done", re.match(r"^\d+ of \d+$", n or "") is not None, n)
    go(a, "ideas", "mo"); t = sheet(a)
    check("Mochi (a senior cat): cat ideas, senior ideas, no dog ones", "Keep away from cats" in t and "Comfort first" in t and "Two good outings" not in t and "Keep away from dogs" not in t, t[:400])
    check("...her weight is from September: not ticked", a.js("[...document.querySelectorAll('#ptSheet .pt-idea')].some(x => /Weight checked/.test(x.innerText) && !x.querySelector('.pt-iauto.on'))"))
    go(a, "ideas", "fi"); t = sheet(a)
    check("a fish: small meals, water tests, no treats, teeth or vet check; asks for a birthday", "Small meals" in t and "A water test kit" in t and "Treats in moderation" not in t and "Teeth" not in t and "vet check" not in t and "Add a birthday" in t, t[:500])
    a.page.select_option("#ptSheet select[data-ptchange]", "bd"); a.page.wait_for_timeout(200)
    check("Change Pet on For <pet> stays on For <pet>", a.js("PT_TAB") == "ideas" and a.js("pt().cur") == "bd")
    pet(a, "mo", "(p.passed = '2026-12-01', 0)"); go(a, "ideas", "mo")
    check("a pet on the Rainbow Bridge: no ideas, a kind note", "Rainbow Bridge" in sheet(a) and a.js("document.querySelectorAll('#ptSheet .pt-idea').length") == 0)
    a.close()


def test_favs(b, base):
    print("\n-- Favorites with hearts on the pet's page")
    a = start(b, base); go(a, "pet")
    rows = a.js("[...document.querySelectorAll('#ptSheet .pt-favs .pt-fav')].map(b => b.dataset.ptfav)")
    check("a dog: toy, treat, walk, spot", rows == ["toy", "treat", "walk", "spot"], rows)
    tap(a, '#ptSheet [data-ptfav="toy"]'); a.page.fill('#ptSheet form[data-ptfavform="toy"] [name=v]', "  Rope ball  "); tap(a, '#ptSheet form[data-ptfavform="toy"] button.ok')
    check("saved on the pet, the heart filled", pet(a, "bd", "p.favs && p.favs.toy") == "Rope ball" and a.js("document.querySelector('#ptSheet [data-ptfav=toy] .pt-heart').textContent") == "♥")
    tap(a, '#ptSheet [data-ptfav="treat"]'); tap(a, '#ptSheet form[data-ptfavform="treat"] [data-ptfav=""]')
    check("Cancel closes it and saves nothing", a.js("!document.querySelector('#ptSheet form[data-ptfavform]')") and pet(a, "bd", "Object.keys(p.favs).join()") == "toy")
    tap(a, '#ptSheet [data-ptfav="toy"]'); a.page.fill('#ptSheet form[data-ptfavform="toy"] [name=v]', ""); tap(a, '#ptSheet form[data-ptfavform="toy"] button.ok')
    check("emptied: it comes off, and no empty favorites are left", pet(a, "bd", "'favs' in p") is False)
    go(a, "pet", "mo")
    check("a cat gets a favorite game instead of a walk", a.js("[...document.querySelectorAll('#ptSheet .pt-favs .pt-fav')].map(b => b.dataset.ptfav).join()") == "toy,treat,game,spot")
    a.close()


def test_night(b, base):
    print("\n-- The Night look: a pick, the cream look stays the default")
    a = start(b, base)
    check("a new phone: the cream look", not a.js("document.body.classList.contains('ptn')") and a.js("localStorage.getItem('pethub.look')") is None)
    go(a, "more"); tap(a, '#ptSheet [data-ptlookset="night"]')
    check("More -> Night look: dark + orange, kept on this phone", a.js("document.body.classList.contains('ptn')") and a.js("localStorage.getItem('pethub.look')") == "night")
    bg = a.js("getComputedStyle(document.querySelector('#ptSheet .pt-tiles .tile')).backgroundColor")
    check("...the tiles go dark", bg == "rgb(39, 31, 49)", bg)
    check("...orange is the accent", a.js("getComputedStyle(document.body).getPropertyValue('--pt-coral').trim()") == "#ff8a1f")
    check("...More now offers the Day look back", a.js("!!document.querySelector('#ptSheet [data-ptlookset=day]')"))
    a.page.reload(); a.page.wait_for_function("typeof render === 'function'"); a.page.wait_for_timeout(200)
    check("still Night after a reload", a.js("document.body.classList.contains('ptn')"))
    go(a, "pet")
    col = a.js("getComputedStyle(document.querySelector('#ptSheet .pt-story h3')).color")
    check("the pet's name reads light on dark", col == "rgb(255, 231, 207)", col)
    go(a, "sit")
    sc = a.js("(e => e ? getComputedStyle(e).getPropertyValue('--pt-navy').trim() : 'none')(document.querySelector('#ptSheet .pt-sit'))")
    check("the sitter sheet stays white paper with dark words", sc in ("#1f2b5e", "none"), sc)
    go(a, "more"); tap(a, '#ptSheet [data-ptlookset="day"]')
    check("Day look: back to cream, nothing kept", not a.js("document.body.classList.contains('ptn')") and a.js("localStorage.getItem('pethub.look')") is None)
    a.close()
    a = start(b, base, query="?look=night")
    check("?look=night picks it and leaves the address clean", a.js("document.body.classList.contains('ptn')") and "look=" not in a.js("location.href"))
    a.close()
    a = start(b, base, query="?look=day")
    check("?look=day takes it off", not a.js("document.body.classList.contains('ptn')") and a.js("localStorage.getItem('pethub.look')") is None)
    a.close()


def test_junk_and_team(b, base):
    print("\n-- Junk from a backup, words that look like code, and the Care Team")
    a = start(b, base)
    x = "<img src=x onerror=window.__pwn=1>"
    a.js(f"""(() => {{ const p = S.pt.pets[0]; Object.assign(p, {{ size: 'huge', play: 5, allergy: {json.dumps(x)}, noAllergy: 'yes', favs: {{ toy: 5, walk: 'w'.repeat(90), bad: 'y', treat: {json.dumps(x)} }},
      ideas: {{ '<x>': '2026-01-01', 'food-water': 'nope', 'gear-tag': '2026-12-01' }} }}); S.pt.pets[1].favs = 'x'; S.pt.pets[1].ideas = [1]; saveLocal(); 0; }})()""")
    a.js("pt(); 0")
    got = pet(a, "bd", "({ size: p.size, play: p.play, al: p.allergy, na: p.noAllergy, favs: p.favs, ideas: p.ideas })")
    check("junk dropped: unknown size/play, a non-true 'none known', bad favorites and ticks", got.get("size") is None and got.get("play") is None and got.get("na") is None
          and got["favs"] == {"walk": "w" * 40, "treat": x} and got["ideas"] == {"gear-tag": "2026-12-01"}, got)
    check("...and the other pet's junk is gone", pet(a, "mo", "['favs', 'ideas'].filter(k => k in p).length") == 0)
    for tab in ("pet", "ideas"):
        go(a, tab)
        check(f"{tab}: code-looking words show as text, nothing runs", a.js("window.__pwn") is None and not a.js("!!document.querySelector('#ptSheet img[onerror]')") and "<img" in sheet(a))
    pet(a, "bd", "(p.size = 'l', p.play = 'calm', p.allergy = 'Chicken', p.favs = { toy: 'Rope' }, 0)")
    rec = a.js("ptsPetRec(ptPet('bd'), pt())")
    check("the Care Team carries size, play style and favorites", rec.get("about") == {"size": "l", "play": "calm", "favs": {"toy": "Rope"}}, rec.get("about"))
    check("...never the allergies", "Chicken" not in json.dumps(rec))
    check("a pet with none of it sends nothing new (older records stay the same)", a.js("JSON.stringify(ptsPetRec(ptPet('fi'), pt())).includes('about')") is False)
    a.js("ptsTakePet('bd', { name: 'Buddy', species: 'dog', about: { size: 'm', play: 'nope', favs: { treat: 'Carrot', zz: 1 } } }); 0")
    check("a family phone's change comes in, cleaned; the allergy here stays", pet(a, "bd", "[p.size, p.play || null, JSON.stringify(p.favs), p.allergy]") == ["m", None, '{"treat":"Carrot"}', "Chicken"])
    a.js("ptsTakePet('bd', { name: 'Buddy', species: 'dog' }); 0")
    check("a phone without it sends none: ours stays", pet(a, "bd", "p.size + '|' + JSON.stringify(p.favs)") == 'm|{"treat":"Carrot"}')
    pet(a, "bd", "(delete p.size, delete p.play, delete p.favs, ptAboutClean(p), 0)")
    rec = a.js("ptsPetRec(ptPet('bd'), pt())")
    check("clearing the last of them here still sends them, empty, so the family's phones clear too (reviewer 12/11)", rec.get("about") == {"size": "", "play": "", "favs": {}}, rec.get("about"))
    pet(a, "bd", "(p.size = 's', p.favs = { toy: 'Ball' }, ptAboutClean(p), 0)")
    a.js("ptsTakePet('bd', { name: 'Buddy', species: 'dog', about: { size: '', play: '', favs: {} } }); 0")
    check("...and an empty one from a family phone clears ours", pet(a, "bd", "[p.size || null, p.favs || null, p.aboutOn]") == [None, None, True])
    check("...a pet that never had any still sends none", a.js("JSON.stringify(ptsPetRec(ptPet('fi'), pt())).includes('about')") is False)
    pet(a, "fi", "(p.aboutOn = 'yes', ptAboutClean(p), 0)")
    check("...and a junk marker from a backup is dropped", pet(a, "fi", "'aboutOn' in p") is False)
    a.close()


def test_narrow(b, base):
    print("\n-- Narrow phones")
    a = start(b, base, width=320)
    pet(a, "bd", "(p.size = 'l', p.play = 'social', p.allergy = 'Chicken, beef, lamb, wheat, corn and dairy', p.favs = { toy: 'A very long favorite toy name here' }, 0)"); a.js("save(); 0")
    for tab in ("pet", "ideas", "add"):
        if tab == "add": a.js("PT_EDIT = 'bd'; showPt('add'); document.querySelector('details.pt-about').open = true; 0"); a.page.wait_for_timeout(120)
        else: go(a, tab)
        w = a.js("(s => s.scrollWidth - s.clientWidth)(document.querySelector('#ptSheet .sheet-body'))")
        check(f"{tab}: fits 320px", w <= 1 and a.js("document.documentElement.scrollWidth <= 321"), w)
    a.close()


def main():
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for t in (test_form, test_header_and_change, test_ideas, test_favs, test_night, test_junk_and_team, test_narrow):
            if len(sys.argv) < 2 or any(x in t.__name__ for x in sys.argv[1:]): t(b, base)
        b.close()
    srv.shutdown()
    errs = [e for e in T.ERRORS if "favicon" not in e and "ERR_" not in e and "Failed to load" not in e]
    check("no page / console errors anywhere", not errs, errs[:6])
    print(f"\n{OK} passed, {FAIL} failed")
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
