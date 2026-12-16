"""
SAVE AS: test_pet.py   LOCATION: C:/MarvelApps/dayhub/tests/test_pet.py

PET HUB (app #10, Scott 11/13: "Pet Hub" -> "Yes, build it"; board 1 = the look). Drives the real Pet Hub page (/pethub/, pet.js +
pettiles.css) with the main suite's helpers and made-up pets (no real animals or people). Checks: its own name, id and data; the
first-run "add your pet" form (species, birthday or estimated age, Gotcha Day, a profile photo kept on the phone); Our Happy Crew;
each pet's page (age, countdowns, milestone, the whole app wearing that pet's colour); the starter routine and ticking care off;
shots, vet visits, medicines (Given takes one off the count), weight + chart; memories (First Day Home, a photo memory, Then & Now,
the slideshow); Birthdays & Ages (alerts, the calendar, upcoming); the passport; reminders and Life pulse; Ask's context;
Rainbow Bridge; removing a pet; Erase knows the photo store; the phone's back button; narrow phones; no page errors.
11/28 (Scott: "just work your way through them"): the QR lost-pet tag (what a finder sees, the link round-trips, Print tag, offline),
pethub/found.html (a made-up hash, plain text only, a broken hash), the sitter sheet (pets ticked, vets / insurance off, Print, Share
as text, nothing online) and the Card Studio (birthday + Gotcha Day, 4 looks, the photo, your line, share sheet or download).
12/05 (Scott's top 6, "Achievements & Adventures (shareable badges)"): badges stamped from the pet's own records with their real days,
quiet on the first look and a toast after; the 7-day streak; lifetime counts kept past the 45-day trim and never counted twice; Add an
adventure + the Adventure log; share a badge as a picture; a cat (no walk badges), an estimated age, junk from a backup, removing a pet,
the Rainbow Bridge (only what was won); 360px.
12/05 (Scott: "Yes, build it" - My Pet's World): each pet's page opens on its world with the photo on top; each animal's own world, personality
and colour (from its profile words); make it (9 worlds, 8 personalities, 12 colours, markings, what it wears - a fish has no collar); what the
pet says (an open care task, all done, its personality, its birthday); share it as a 1080 x 1350 picture; junk dropped; cards without a photo
show the pet in its world; unique ids; Rainbow Bridge; 360px; reduce motion.

RUN:   python tests/test_pet.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import os, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}")
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}")

AT = "2026-11-12T14:00:00"      # Thursday Nov 12 2026, 2 PM
PETP = "/../pethub/"

def photo(color):
    from PIL import Image
    p = os.path.join(tempfile.gettempdir(), f"pethub_test_{color[0]}_{color[1]}.png")
    Image.new("RGB", (800, 600), color).save(p); return p

def tap(a, sel): a.page.click(sel); a.page.wait_for_timeout(250)
def sheet(a): return a.page.inner_text("#ptSheet") if a.page.locator("#ptSheet:not(.hidden)").count() else ""

def start(b, base, width=390, height=844):
    a = T.App(b, base, path=PETP, at=AT, width=width, height=height, look=None)
    return a

def first_pet(a):
    a.page.click('form[data-ptpetform=setup] label:has(> input[name=species][value=dog]) > span')
    a.page.fill('form[data-ptpetform=setup] [name=owner]', "Scott")
    a.page.fill('form[data-ptpetform=setup] [name=name]', "Biscuit")
    a.page.fill('form[data-ptpetform=setup] [name=breed]', "Golden Retriever")
    a.page.fill('form[data-ptpetform=setup] [name=bday]', "2021-11-20")
    a.page.fill('form[data-ptpetform=setup] [name=gotcha]', "2022-01-15")
    a.page.set_input_files('form[data-ptpetform=setup] input[data-ptphoto]', photo((240, 190, 110)))
    a.page.wait_for_function("PT_PENDING && PT_PENDING.startsWith('data:image/jpeg')")
    a.page.click('form[data-ptpetform=setup] button.pt-cta'); a.page.wait_for_function("S.pt && S.pt.setup && S.pt.pets.length === 1")
    a.page.wait_for_timeout(300)


def test_first_run(b, base):
    print("\n[Pet Hub: its own app, the first-run form, Our Happy Crew]")
    a = start(b, base)
    check("its own name, id and data", a.js("[MODE, APP_NAME, APP_ID, STORE, TRAVEL]") == ["pet", "Pet Hub", "pethub", "pethub.v1", False] and a.page.title() == "Pet Hub")
    check("first run is the Add Your Pet form, with all 8 species", a.page.locator("#cards form[data-ptpetform=setup]").count() == 1
          and a.js("document.querySelectorAll('#cards .pt-species input').length") == 8)
    check("the Day Hub hero and ＋ button are hidden in Pet Hub", a.js("getComputedStyle(document.getElementById('hero')).display") == "none"
          and a.js("getComputedStyle(document.getElementById('fab')).display") == "none")
    first_pet(a)
    p = a.js("S.pt.pets[0]")
    check("Biscuit saved: dog, breed, birthday, Gotcha Day, a photo id", p["name"] == "Biscuit" and p["species"] == "dog" and p["breed"] == "Golden Retriever"
          and p["bday"] == "2021-11-20" and p["gotcha"] == "2022-01-15" and bool(p.get("photo")), p)
    check("your first name kept", a.js("S.name") == "Scott")
    check("the starter routine for a dog: breakfast, morning walk, dinner, evening walk", a.js("S.pt.care.map(c => c.title).join()") == "Breakfast,Morning walk,Dinner,Evening walk")
    check("the profile photo became the First Day Home memory", a.js("S.pt.mems.length === 1 && S.pt.mems[0].kind === 'home' && S.pt.mems[0].date === '2022-01-15'"))
    check("the photo lives in this phone's own store (pethub.photos), not in the saved data", a.js("JSON.stringify(S.pt).includes('data:image')") is False
          and a.js("(async () => !!(await ptIdb('readonly', s => s.get(S.pt.pets[0].photo))))()"))
    home = a.page.inner_text("#cards")
    check("home = Our Happy Crew / All My Pets with Biscuit's card", "Our Happy Crew" in home and "All My Pets" in home and a.page.locator("#cards .pt-card").count() == 1 and "Biscuit" in home)
    a.page.wait_for_timeout(300)
    check("Biscuit's card shows his photo", (a.js("document.querySelector('#cards .pt-card img[data-ptimg]').src") or "").startswith("data:image/jpeg"))
    check("the Pet Hub bar: My Pets, Birthdays, Memories, More", a.js("[...document.querySelectorAll('#ptNav button')].map(b => b.textContent.trim()).join('|')") == "🐾My Pets|🎂Birthdays|🖼️Memories|•••More")
    check("on home, the bar lights My Pets", a.js("document.querySelector('#ptNav button.on').textContent.trim()") == "🐾My Pets")
    check("Household Tasks lists today's 4 care items", a.js("document.querySelectorAll('#cards .pt-tasks .pt-task').length") == 4)
    check("Birthday Alerts: Biscuit turns 5 in 8 days (Nov 20)", "Biscuit turns 5 in 8 days!" in home and "Nov 20" in home)
    a.close()


def test_pet_page_and_care(b, base):
    print("\n[One pet's page, a second pet, the colour follows the pet, care]")
    a = start(b, base); first_pet(a)
    check("age: 4 yrs 11 mos (Nov 20 2021 -> Nov 12 2026)", a.js("ptAgeTxt(S.pt.pets[0])") == "4 yrs 11 mos", a.js("ptAgeTxt(S.pt.pets[0])"))
    check("long age: 4 years, 11 months, 23 days", a.js("ptAgeTxt(S.pt.pets[0], 'long')") == "4 years, 11 months, 23 days", a.js("ptAgeTxt(S.pt.pets[0], 'long')"))
    check("next birthday: Nov 20 2026, turns 5, in 8 days", a.js("JSON.stringify(ptNextBday(S.pt.pets[0]))") == '{"date":"2026-11-20","days":8,"turns":5}')
    check("Feb 29 birthdays come round on Feb 28 in other years", a.js("ptNextMD('2024-02-29')") == "2027-02-28")
    tap(a, '#cards .pt-card')
    s = sheet(a)
    check("tapping the card opens Biscuit's page: age, countdowns, Our Memories", "Biscuit" in s and "4 years, 11 months, 23 days" in s and "days to birthday #5" in s and "Our Memories" in s)
    check("the next milestone is his 5th birthday", "5 years old" in s)
    # a second pet: rescue, estimated age
    tap(a, '#ptSheet [data-pttab=more]'); tap(a, '#ptSheet [data-ptnew]')
    a.page.click('#ptSheet label:has(> input[name=species][value=cat]) > span')
    a.page.fill('#ptSheet [name=name]', "Mochi")
    a.page.check('#ptSheet input[name=agehow][value=est]')
    check("choosing 'about how old' swaps the birthday box for years + months", a.page.locator("#ptSheet [name=bday]").is_visible() is False and a.page.locator("#ptSheet [name=ey]").is_visible())
    a.page.fill('#ptSheet [name=ey]', "2"); a.page.fill('#ptSheet [name=em]', "4")
    a.page.click('#ptSheet label:has(> input[name=color][value="#86bdf5"]) > span')
    tap(a, '#ptSheet form[data-ptpetform] button.pt-cta')
    m = a.js("S.pt.pets[1]")
    check("Mochi saved as an estimated age (about 2 yrs 4 mos), current pet", m["name"] == "Mochi" and m["est"] is True and a.js("ptAgeTxt(S.pt.pets[1])") == "about 2 yrs 4 mos" and a.js("S.pt.cur") == m["id"], a.js("ptAgeTxt(S.pt.pets[1])"))
    check("the whole app wears Mochi's colour", a.js("document.body.style.getPropertyValue('--pt-tone')") == "#86bdf5")
    check("a cat's starter routine has the litter box", "Scoop the litter" in a.js("S.pt.care.filter(c => c.pet === S.pt.pets[1].id).map(c => c.title).join()"))
    check("the pet picker shows both pets", a.js("document.querySelectorAll('#ptSheet .pt-picker button').length") == 2)
    tap(a, '#ptSheet .pt-picker [data-ptpick="%s"]' % a.js("S.pt.pets[0].id"))
    check("picking Biscuit turns the app to his colour", a.js("document.body.style.getPropertyValue('--pt-tone')") == a.js("S.pt.pets[0].color"))
    # care
    tap(a, '#ptSheet [data-ptclose]')
    n0 = a.js("document.querySelectorAll('#cards .pt-tasks .pt-check.on').length")
    tap(a, '#cards .pt-tasks .pt-check')
    check("ticking a care item marks it done and saves", a.js("document.querySelectorAll('#cards .pt-tasks .pt-check.on').length") == n0 + 1 and a.js("Object.keys(S.pt.done[today()] || {}).length") == 1)
    a.js("S.pt.cur = S.pt.pets[0].id; save(); showPt('care')")
    a.page.select_option('#ptSheet form[data-ptcare] [name=kind]', "groom"); a.page.fill('#ptSheet form[data-ptcare] [name=title]', "Brush coat")
    a.page.select_option('#ptSheet form[data-ptcare] [name=every]', "weekly"); a.page.select_option('#ptSheet form[data-ptcare] [name=dow]', "6")
    tap(a, '#ptSheet form[data-ptcare] button.pt-cta')
    check("a weekly care item (Saturdays) is added and only falls on Saturdays", a.js("(() => { const c = S.pt.care.find(x => x.title === 'Brush coat'); return [ptCareOn(c, '2026-11-14'), ptCareOn(c, '2026-11-13')]; })()") == [True, False])
    a.close()


def test_health(b, base):
    print("\n[Health & Records: shots, vet, medicines, weight]")
    a = start(b, base); first_pet(a)
    a.js("showPt('health')")
    tap(a, '#ptSheet [data-ptform=shot]')
    a.page.fill('#ptSheet form[data-ptshot] [name=name]', "Rabies"); a.page.fill('#ptSheet form[data-ptshot] [name=due]', "2026-11-17")
    tap(a, '#ptSheet form[data-ptshot] button.pt-cta')
    check("shot saved with its due date and shown as due", a.js("S.pt.shots[0].name") == "Rabies" and "Due in 5 days" in sheet(a))
    tap(a, '#ptSheet [data-ptform=visit]')
    a.page.fill('#ptSheet form[data-ptvisit] [name=date]', "2026-11-13"); a.page.fill('#ptSheet form[data-ptvisit] [name=time]', "10:00")
    a.page.fill('#ptSheet form[data-ptvisit] [name=vet]', "Elm Street Vet"); a.page.fill('#ptSheet form[data-ptvisit] [name=reason]', "Yearly checkup")
    tap(a, '#ptSheet form[data-ptvisit] button.pt-cta')
    check("vet visit saved; the vet becomes Biscuit's regular vet", a.js("S.pt.visits.length") == 1 and a.js("S.pt.pets[0].vet") == "Elm Street Vet")
    tap(a, '#ptSheet [data-ptform=med]')
    a.page.fill('#ptSheet form[data-ptmed] [name=name]', "Joint chew"); a.page.fill('#ptSheet form[data-ptmed] [name=dose]', "1 chew")
    a.page.fill('#ptSheet form[data-ptmed] [name=t1]', "18:00"); a.page.fill('#ptSheet form[data-ptmed] [name=left]', "10")
    tap(a, '#ptSheet form[data-ptmed] button.pt-cta')
    check("medicine saved exactly as typed, with today's 6 PM dose", a.js("S.pt.meds[0].dose") == "1 chew" and a.js("ptDoses(today()).length") == 1)
    tap(a, '#ptSheet [data-ptdose][data-ptst=taken]')
    check("Given logs the dose and takes one off the count (10 -> 9)", a.js("Object.values(S.pt.doses[today()])[0]") == "taken" and a.js("S.pt.meds[0].left") == 9)
    tap(a, '#ptSheet [data-ptform=weight]'); a.page.fill('#ptSheet form[data-ptweight] [name=lb]', "62.5"); a.page.fill('#ptSheet form[data-ptweight] [name=date]', "2026-10-01")
    tap(a, '#ptSheet form[data-ptweight] button.pt-cta')
    tap(a, '#ptSheet [data-ptform=weight]'); a.page.fill('#ptSheet form[data-ptweight] [name=lb]', "64")
    tap(a, '#ptSheet form[data-ptweight] button.pt-cta')
    check("two weigh-ins draw the growth chart", a.js("S.pt.weights.length") == 2 and a.page.locator("#ptSheet svg.pt-chart").count() == 1)
    check("Needs you lists the shot due soon and the vet visit tomorrow", (lambda N: "Rabies" in N and "vet visit" in N)(a.js("ptNeeds().map(x => x.text).join('|')")))
    R = a.js("S.remind.on = true; reminderList().map(r => r.key).join('|')")
    check("reminders: care times, the dose, the vet visit the evening before, the birthday a week ahead", all(k in R for k in ["ptc:", "ptd:", "ptv:", "ptb:"]), R[:300])
    check("Life pulse carries Pet Hub's needs", a.js("pulseItems().some(x => /Rabies|vet visit/.test(x.text))"))
    ctx = a.js("JSON.parse(aiContext()).pets")
    check("Ask reads the pets (name, age, shots, meds as typed) and never a photo", ctx and ctx["pets"][0]["name"] == "Biscuit" and ctx["pets"][0]["shots"][0]["name"] == "Rabies"
          and "data:image" not in str(ctx) and "never give veterinary advice" in ctx["about"].lower())
    a.close()


def test_memories_birthdays_passport(b, base):
    print("\n[Memory Moments, Birthdays & Ages, the passport, the slideshow]")
    a = start(b, base); first_pet(a)
    a.js("showPt('mem')")
    s = sheet(a)
    check("Biscuit's Life Journey starts with First Day Home", "Biscuit's Life Journey" in s and "First Day Home" in s)
    check("his First Birthday is on the timeline (Nov 20 2022)", "First Birthday" in s and "Nov 20, 2022" in s)
    tap(a, '#ptSheet [data-ptmemnew="1"]')
    a.page.click('#ptSheet label:has(> input[name=kind][value=adv]) > span')
    a.page.fill('#ptSheet form[data-ptmem] [name=title]', "Beach Adventure"); a.page.fill('#ptSheet form[data-ptmem] [name=date]', "2024-08-20")
    a.page.set_input_files('#ptSheet input[data-ptmempic]', photo((90, 170, 220)))
    a.page.wait_for_function("PT_MEMPIC && PT_MEMPIC.startsWith('data:image/jpeg')")
    tap(a, '#ptSheet form[data-ptmem] button.pt-cta'); a.page.wait_for_timeout(300)
    s = sheet(a)
    check("the memory is saved with its photo and age at the time", a.js("S.pt.mems.length") == 2 and "Beach Adventure" in s and "age 2 yrs 9 mos" in s, s[:400])
    check("Then & Now appears once there are two photos", "Then & Now" in s and a.page.locator("#ptSheet .pt-thennow figure").count() == 2)
    check("the scrapbook shows both photos", a.page.locator("#ptSheet .pt-scrap figure").count() == 2)
    tap(a, '#ptSheet [data-ptshow]'); a.page.wait_for_timeout(400)
    check("the slideshow plays the photos oldest first and ends with the birthday wish", a.page.locator("#ptShow:not(.hidden) .pt-slides figure").count() == 4
          and "Happy early birthday, Biscuit!" in a.page.inner_text("#ptShow"))
    tap(a, '#ptShow [data-ptshowclose]')
    check("the slideshow closes", a.page.locator("#ptShow.hidden").count() == 1)
    a.js("showPt('bday')")
    s = sheet(a)
    check("Birthdays: 'Biscuit turns 5 in 8 days!' + upcoming list + ages at a glance", "Biscuit turns 5" in s and "in 8 days!" in s and "Upcoming Pet Birthdays" in s and "Pet Ages at a Glance" in s)
    check("the calendar marks Nov 20 with a paw", a.js("[...document.querySelectorAll('#ptSheet .pt-calgrid .mark')].length") == 1)
    tap(a, '#ptSheet [data-ptmonth="1"]')
    check("next month (December) has no marks", "December 2026" in sheet(a) and a.js("document.querySelectorAll('#ptSheet .pt-calgrid .mark').length") == 0)
    a.js("PT_MONTH = 0; showPt('pass')")
    a.page.fill('#ptSheet form[data-ptpass] [name=chip]', "985112003456789"); a.page.fill('#ptSheet form[data-ptpass] [name=evet]', "Night Paws ER")
    a.page.fill('#ptSheet form[data-ptpass] [name=evetPh]', "555-0199")
    tap(a, '#ptSheet form[data-ptpass] button.pt-cta')
    s = sheet(a)
    check("the passport shows the microchip, the emergency vet to call, and poison control", "985112003456789" in s and "Night Paws ER" in s and "ASPCA Animal Poison Control" in s
          and a.page.locator('#ptSheet a[href="tel:5550199"]').count() == 1)
    a.close()


def test_bridge_remove_erase(b, base):
    print("\n[Rainbow Bridge, removing a pet, Erase, the back button, narrow phones]")
    a = start(b, base); first_pet(a)
    a.js("""(() => { const P = pt(); P.pets.push({ id: 'mo', name: 'Mochi', species: 'cat', bday: '2015-03-02', est: false, color: '#c3a8f5', photo: '' });
      P.care.push({ id: 'mc', pet: 'mo', kind: 'feed', title: 'Mochi breakfast', every: 'daily', times: ['07:00'], from: '2026-01-01' }); save(); render(); })()""")
    a.js("PT_EDIT = 'mo'; S.pt.cur = 'mo'; showPt('add')")
    tap(a, '#ptSheet [data-ptbridgeask]')
    a.page.fill('#ptSheet form[data-ptbridge] [name=date]', "2026-11-01"); tap(a, '#ptSheet form[data-ptbridge] button.pt-cta')
    s = sheet(a)
    check("Rainbow Bridge: a gentle memorial page with her dates", "Forever in our hearts" in s and "Mochi" in s and "Nov 1" in s)
    check("her care stops: no task and no reminder for Mochi", "Mochi breakfast" not in a.js("ptCareDue(today()).map(x => x.c.title).join()")
          and "mc|" not in a.js("S.remind.on = true; reminderList().map(r => r.key).join('|')"))
    tap(a, '#ptSheet [data-ptclose]')
    check("home keeps her in 'In loving memory', off the happy-crew grid", "In loving memory" in a.page.inner_text("#cards") and a.page.locator("#cards .pt-grid .pt-card").count() == 1)
    a.js("PT_EDIT = 'mo'; showPt('add')")
    tap(a, '#ptSheet [data-ptremove]')
    check("Remove asks for a second tap first", a.js("S.pt.pets.length") == 2 and "Tap again" in sheet(a))
    tap(a, '#ptSheet [data-ptremove]')
    check("the second tap removes Mochi and everything saved for her", a.js("S.pt.pets.length") == 1 and a.js("S.pt.care.some(c => c.pet === 'mo')") is False)
    check("Erase knows Pet Hub's own photo store (and no other Hub's)", a.js("ERASE_DBS.pet") == "pethub.photos")
    a.js("showPt('pet')"); tap(a, '#ptSheet [data-pttab=health]')
    check("inside a page, ← goes back to the page before", a.page.locator("#ptSheet .pt-back").count() == 1)
    a.page.go_back(); a.page.wait_for_timeout(300)
    check("the phone's back button walks back (health -> Biscuit's page)", a.page.locator("#ptSheet:not(.hidden)").count() == 1 and a.js("PT_TAB") == "pet")
    a.page.go_back(); a.page.wait_for_timeout(300)
    check("and back again closes Pet Hub's page, leaving the app open on home", a.page.locator("#ptSheet.hidden").count() == 1 and "Our Happy Crew" in a.page.inner_text("#cards"))
    a.close()
    for w, h in [(360, 740), (820, 1180)]:
        a = start(b, base, width=w, height=h); first_pet(a)
        wide = a.js("document.documentElement.scrollWidth > innerWidth + 1")
        a.js("showPt('pet')"); a.page.wait_for_timeout(200)
        wide2 = a.js("[...document.querySelectorAll('#ptSheet .sheet-body')].some(b => b.scrollWidth > b.clientWidth + 1)")
        check(f"no sideways scrolling at {w}px (home and a pet's page)", not wide and not wide2)
        a.close()


def test_review_fixes(b, base):
    print("\n[Review fixes 11/13: photos kept apart, estimated ages, ages never negative, dose undo, back button, outside data checked]")
    a = start(b, base); first_pet(a)
    check("the First Day Home memory has its OWN photo copy (deleting it keeps the profile photo)", a.js("S.pt.mems[0].photo !== S.pt.pets[0].photo && !!S.pt.mems[0].photo"))
    a.js("showPt('mem')"); a.page.click(f'#ptSheet [data-ptdel="mems:{a.js("S.pt.mems[0].id")}"]'); a.page.wait_for_timeout(300)
    check("...and after deleting that memory the profile photo is still there", a.js("(async () => !!(await ptIdb('readonly', s => s.get(S.pt.pets[0].photo))))()"))
    check("ages never go negative: Jan 31 -> Mar 1 is 1 month, 1 day", a.js("JSON.stringify(ptAge('2026-01-31', '2026-03-01'))") == '{"y":0,"m":1,"d":1}')
    check("a birthday typed as today is day 0: the first birthday is next year (turns 1)", a.js("(() => { const p = { bday: today() }; const b = ptNextBday(p); return b.turns === 1 && b.days === 365; })()"))
    a.js("""(() => { const P = pt(); P.pets.push({ id: 'r1', name: 'Rex', species: 'dog', bday: '', est: false, color: '#6fd3c1', photo: '' }); save(); PT_EDIT = 'r1'; S.pt.cur = 'r1'; showPt('add'); })()""")
    a.page.check('#ptSheet input[name=agehow][value=est]'); a.page.fill('#ptSheet [name=ey]', "3"); a.page.fill('#ptSheet [name=em]', "0")
    a.page.click('#ptSheet form[data-ptpetform] button.pt-cta'); a.page.wait_for_timeout(300)
    bd = a.js("ptPet('r1').bday")
    check("an estimated age gets no birthday countdown, party or reminder (no 'turns 3 today')", a.js("ptNextBday(ptPet('r1'))") is None and a.js("ptMilestone(ptPet('r1'))") is None
          and "ptb:r1" not in a.js("S.remind.on = true; reminderList().map(r => r.key).join('|')"))
    a.page.clock.fast_forward(9 * 86400000)           # nine days later, open and save again without touching the age
    a.js("PT_EDIT = 'r1'; showPt('add')"); a.page.click('#ptSheet form[data-ptpetform] button.pt-cta'); a.page.wait_for_timeout(300)
    check("saving again with the same years and months keeps the date (the age never slides)", a.js("ptPet('r1').bday") == bd, [bd, a.js("ptPet('r1').bday")])
    a.js("""(() => { const P = pt(); P.meds.push({ id: 'md', pet: S.pt.pets[0].id, name: 'Chew', dose: '1', times: ['23:30'], left: 10, per: 1, start: '2026-01-01', end: '' }); P.cur = P.pets[0].id; save(); showPt('health'); })()""")
    k = "md|23:30"
    a.page.click(f'#ptSheet [data-ptdose="{k}"][data-ptst=taken]'); a.page.wait_for_timeout(150)
    a.page.click(f'#ptSheet [data-ptdose="{k}"][data-ptst=""]'); a.page.wait_for_timeout(150)
    a.page.click(f'#ptSheet [data-ptdose="{k}"][data-ptst=taken]'); a.page.wait_for_timeout(150)
    check("Given -> Undo -> Given takes ONE off the count (10 -> 9), not two", a.js("S.pt.meds.find(m => m.id === 'md').left") == 9)
    a.js("hidePt(); render()"); a.page.wait_for_timeout(300)
    for _ in range(3):
        a.page.click('#cards .pt-card'); a.page.wait_for_timeout(200); a.page.click('#ptSheet .pt-head [aria-label=Close]'); a.page.wait_for_timeout(300)
    check("opening and closing with ✕ leaves no dead back presses (our history step is taken away)", not a.js("history.state && history.state.pt"))
    a.js("""(() => { const P = pt(); P.visits.push({ id: 'ov', pet: 'gone', date: addDays(today(), 1), time: '10:00', vet: 'X', reason: '' }); P.pets[0].color = 'red;background:url(x)';
      P.care[0].times = ['8:00"><b>x</b>']; P.weights.push({ id: 'w9', pet: P.pets[0].id, date: today(), lb: '<b>9</b>' }); save(); })()""")
    check("outside data is checked: a bad colour, time or weight never reaches the page", a.js("pt(), [S.pt.pets[0].color.startsWith('#'), S.pt.care[0].times.length === 0, !S.pt.weights.some(w => w.id === 'w9')]") == [True, True, True])
    check("a vet visit for a pet that no longer exists never breaks the reminders or the home screen", a.js("(() => { try { reminderList(); render(); return true; } catch (e) { return String(e); } })()") is True)
    a.close()


# ---------------------------------------------------------------- 11/28 (Scott: "just work your way through them") - lost-pet tag,
# found.html, the sitter sheet, the Card Studio. qrcodejs is faked here (it records what each code holds), so no test needs the internet.
FAKE_QR = ("window.QRCode = function (el, o) { const c = document.createElement('canvas'); c.width = o.width; c.height = o.height;"
           " const x = c.getContext('2d'); x.fillStyle = o.colorLight; x.fillRect(0, 0, o.width, o.height); x.fillStyle = o.colorDark; x.fillRect(8, 8, 60, 60);"
           " el.appendChild(c); (window.__qr = window.__qr || []).push(o.text); }; window.QRCode.CorrectLevel = { L: 1, M: 0, Q: 3, H: 2 };")
PUBLIC_FOUND = "https://smarvel1963-ops.github.io/pethub/found.html#"
PRINT_STUB = "window.__printed = null; window.print = () => { window.__printed = { html: document.getElementById('ptPrint').innerHTML, on: document.body.classList.contains('pt-printing') }; }; 0"   # "; 0": evaluate() would call a function it gets back
DECODE = ("(link => { const h = link.split('#')[1].replace(/-/g, '+').replace(/_/g, '/'); const b = atob(h + '==='.slice((h.length + 3) % 4));"
          " return JSON.parse(new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0)))); })")

def fake_qr(a, ok=True):
    if ok: a.ctx.route("**/qrcodejs/**", lambda r: r.fulfill(content_type="application/javascript", body=FAKE_QR, headers={"Access-Control-Allow-Origin": "*"}))
    else: a.ctx.route("**/qrcodejs/**", lambda r: r.abort())

def tag_hash(arr):
    import base64, json
    return base64.urlsafe_b64encode(json.dumps(arr, separators=(",", ":"), ensure_ascii=False).encode()).decode().rstrip("=")

def found(b, base, h):
    ctx = b.new_context(viewport={"width": 390, "height": 844}); pg = ctx.new_page(); errs, reqs = [], []
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("request", lambda r: reqs.append(r.url))
    url = base.rsplit("/dayhub", 1)[0] + "/pethub/found.html"
    pg.goto(url + ("#" + h if h else "")); pg.wait_for_timeout(150)
    return ctx, pg, errs, reqs, url

def norm(s): return (s or "").replace(chr(0x202f), " ").replace(chr(0xa0), " ")    # newer Chrome puts a narrow space before AM / PM

def local_only(reqs, base):
    host = base.split("/dayhub")[0]
    return [u for u in reqs if not u.startswith(host) and not u.startswith("data:") and not u.startswith("blob:")]


def test_found_page(b, base):
    print("\n[found.html: the page a lost-pet tag opens - no app, nothing uploaded, a broken tag never breaks it]")
    ctx, pg, errs, reqs, url = found(b, base, tag_hash([1, "Pepper", "cat", "Jamie", "+15550100123", "Shy, needs meds"]))
    t = pg.inner_text("main")
    check("a made-up tag: 'Hi, I'm Pepper! Please help me get home', her human's first name and the note", "Hi, I'm Pepper!" in t and "Please help me get home" in t
          and "My human is Jamie" in t and "Shy, needs meds" in t and pg.locator("#blank").is_hidden(), t[:300])
    check("a big Call button (tel:) and a Text button (sms:) with the number", pg.get_attribute("#call", "href") == "tel:+15550100123"
          and (pg.get_attribute("#text", "href") or "").startswith("sms:+15550100123?&body=Hi!%20I%20found%20Pepper.") and pg.locator("#call").is_visible())
    check("the number shown nicely, the cat face, the page title, 'Made with Pet Hub'", "+1 (555) 010-0123" in t and pg.inner_text("#face") == "🐱"
          and pg.title() == "Please help Pepper get home" and "Made with Pet Hub" in t)
    check("found.html asks nothing of any other site (no fonts, no server, nothing sent)", not local_only(reqs, base), local_only(reqs, base)[:3])
    pg.evaluate("h => { location.hash = h; }", tag_hash([1, "Rex", "dog"])); pg.wait_for_timeout(150)
    check("only the name chosen: no owner line, no buttons, no note (and a new hash updates the page)", "Hi, I'm Rex!" in pg.inner_text("main") and pg.locator("#owner").is_hidden()
          and pg.locator("#btns").is_hidden() and pg.locator("#noteBox").is_hidden() and pg.inner_text("#face") == "🐶")
    pg.evaluate("h => { location.hash = h; }", tag_hash([1, "<img src=x onerror=alert(1)>", "zzz", "<b>Al</b>", "javascript:alert(1)", "<script>x</script>"])); pg.wait_for_timeout(150)
    check("names and notes are plain text (no HTML gets in) and the buttons are built from digits only", pg.inner_text("#name") == "<img src=x onerror=alert(1)>"
          and pg.evaluate("document.querySelectorAll('#found img, #found b b, #found script').length") == 0 and pg.get_attribute("#call", "href") == "tel:1"
          and pg.inner_text("#face") == "🐾")
    ctx.close()
    bad = ["", "!!!", "eyJ", tag_hash({"a": 1}), tag_hash([1, ""]), tag_hash([1, "   "]), "bm90IGpzb24", "A" * 3000, "%%%", tag_hash("just text")]
    ok_all, all_errs = True, []
    for h in bad:
        ctx, pg, errs, reqs, url = found(b, base, h)
        ok_all = ok_all and pg.locator("#blank").is_visible() and pg.locator("#found").is_hidden() and "couldn't be read" in pg.inner_text("main")
        all_errs += errs; ctx.close()
    check("an empty, broken, cut-short or foreign hash shows the friendly 'couldn't be read' card", ok_all)
    check("...and never a page error", not all_errs, all_errs[:3])


def test_lost_tag(b, base):
    print("\n[Lost-pet tag: in the passport, the owner picks what a finder sees, the QR link round-trips, Print tag]")
    a = start(b, base); fake_qr(a); first_pet(a)
    a.js("showPt('pass')")
    check("the passport has 'Lost-pet tag' and 'Sitter sheet'", a.page.locator("#ptSheet .pt-passbtns [data-pttab=tag]").count() == 1 and a.page.locator("#ptSheet .pt-passbtns [data-pttab=sit]").count() == 1)
    tap(a, '#ptSheet .pt-passbtns [data-pttab=tag]')
    s = sheet(a)
    check("the tag page: the name always on it, your first name ready, and the plain note", "What a finder sees" in s and "The name is always on the tag" in s
          and a.page.input_value('#ptSheet form[data-pttag] [name=who]') == "Scott" and "Anyone who scans it sees what you chose above." in s)
    a.page.wait_for_function("document.querySelector('#ptTagQr img') && document.querySelector('#ptTagQr img').src.startsWith('data:image/png')", timeout=8000)
    link0 = a.js("ptTagLink(S.pt.pets[0])")
    check("the QR is drawn big with share.js's own loader (share.js loads when the tag opens) and holds the found.html link",
          a.js("typeof stmQrLib === 'function'") and a.js("window.__qr.slice(-1)[0]") == link0 and link0.startswith(PUBLIC_FOUND), link0)
    a.page.fill('#ptSheet form[data-pttag] [name=ph]', "(555) 010-0199"); a.page.fill('#ptSheet form[data-pttag] [name=note]', "Friendly, needs meds")
    tap(a, '#ptSheet form[data-pttag] button.pt-cta'); a.page.wait_for_timeout(300)
    check("Save keeps the choices on the phone, with the pet", a.js("JSON.stringify(S.pt.pets[0].lost)") == '{"who":"Scott","ph":"(555) 010-0199","note":"Friendly, needs meds"}')
    link = a.js("ptTagLink(S.pt.pets[0])")
    check("the tag's link round-trips the chosen fields: [1, name, species, first name, phone digits, note]",
          a.js(DECODE + "(ptTagLink(S.pt.pets[0]))") == [1, "Biscuit", "dog", "Scott", "5550100199", "Friendly, needs meds"], a.js(DECODE + "(ptTagLink(S.pt.pets[0]))"))
    check("the link stays short so the code stays easy to scan (under 160 characters)", len(link) < 160, len(link))
    a.page.wait_for_function("l => (window.__qr || []).slice(-1)[0] === l", arg=link)
    check("the QR is redrawn with the new link, and 'See the finder's page' opens it", a.js("document.getElementById('ptTagOpen').href") == link)
    ctx, pg, errs, reqs, url = found(b, base, link.split("#")[1])
    t = pg.inner_text("main")
    check("found.html reads the app's own tag: Biscuit, Scott, Call 555-010-0199, the note", "Hi, I'm Biscuit!" in t and "My human is Scott" in t and "(555) 010-0199" in t
          and "Friendly, needs meds" in t and pg.get_attribute("#call", "href") == "tel:5550100199" and pg.inner_text("#face") == "🐶" and not errs)
    ctx.close()
    a.page.fill('#ptSheet form[data-pttag] [name=note]', "Loves cheese"); a.page.wait_for_timeout(700)
    check("typing updates the tag as you go: saved, the finder preview and the code follow the boxes", a.js("S.pt.pets[0].lost.note") == "Loves cheese"
          and "Loves cheese" in a.page.inner_text("#ptTagPrev") and a.js(DECODE + "(window.__qr.slice(-1)[0])")[5] == "Loves cheese")
    a.page.fill('#ptSheet form[data-pttag] [name=who]', ""); a.page.fill('#ptSheet form[data-pttag] [name=note]', "")
    tap(a, '#ptSheet form[data-pttag] button.pt-cta'); a.page.wait_for_timeout(300)
    check("an empty box stays off the tag (no first name, no note)", a.js(DECODE + "(ptTagLink(S.pt.pets[0]))") == [1, "Biscuit", "dog", "", "5550100199"])
    a.js(PRINT_STUB)
    tap(a, '#ptSheet [data-pttagprint]'); a.page.wait_for_function("window.__printed", timeout=5000)
    pr = a.js("window.__printed")
    n = a.js("[document.querySelectorAll('#ptPrint .ptp-wallet').length, document.querySelectorAll('#ptPrint .ptp-collar').length, [...document.querySelectorAll('#ptPrint img')].every(i => i.src.startsWith('data:image/png'))]")
    check("Print tag: 4 wallet cards + 8 collar-tag squares, each with the code", n == [4, 8, True] and pr["on"], n)
    check("the wallet card says 'Hi, I'm Biscuit!' and the number to call or text", "Hi, I'm Biscuit!" in pr["html"] and "Call or text (555) 010-0199" in pr["html"])
    a.page.emulate_media(media="print")
    check("while printing, only the tag sheet shows (the app is hidden)", a.js("getComputedStyle(document.getElementById('ptPrint')).display") == "block"
          and a.js("getComputedStyle(document.getElementById('ptSheet')).display") == "none")
    a.page.emulate_media(media="screen")
    check("on the screen the print copy stays hidden", a.js("getComputedStyle(document.getElementById('ptPrint')).display") == "none")
    a.js("window.dispatchEvent(new Event('afterprint'))")
    check("after printing the app is back as it was", not a.js("document.body.classList.contains('pt-printing')"))
    a.js("S.pt.pets[0].lost = 'junk'; S.pt.pets.push({ id: 'bad', name: 'Odd', species: 'cat', lost: { who: { x: 1 }, ph: 5, note: ['<b>'] } }); pt()")
    check("outside data is checked: a bad tag never reaches the page", a.js("S.pt.pets[0].lost") is None and a.js("JSON.stringify(ptLost(ptPet('bad')))") == '{"who":"","ph":"","note":""}')
    a.close()
    n0 = len(T.ERRORS)
    a = start(b, base); fake_qr(a, ok=False); first_pet(a)
    a.js("showPt('tag')")
    a.page.wait_for_function("document.getElementById('ptTagQr') && /check your connection/.test(document.getElementById('ptTagQr').textContent)", timeout=8000)
    check("offline: the tag page says to check the connection; nothing breaks", "Biscuit" in sheet(a) and a.page.locator("#ptSheet form[data-pttag]").count() == 1)
    a.close()
    T.ERRORS[n0:] = [e for e in T.ERRORS[n0:] if "Failed to load resource" not in e]     # the code library was cut off on purpose


def test_sitter_sheet(b, base):
    print("\n[Sitter sheet: built from what's saved; tick the pets; vets and insurance can stay off; Print + Share as text; nothing online]")
    a = start(b, base); first_pet(a)
    a.js("""(() => { const P = pt(), p = P.pets[0];
      Object.assign(p, { vet: 'Elm Street Vet', vetPh: '555-0100', evet: 'Night Paws ER', evetPh: '555-0199', ins: 'Paws Insurance', insNo: 'PI-778',
        feed: '1 cup kibble morning and night', chip: '985112003456789', chipCo: 'HomeAgain', lost: { who: 'Scott', ph: '555-0101', note: '' } });
      P.meds.push({ id: 'jm', pet: p.id, name: 'Joint chew', dose: '1 chew', times: ['18:00'], left: '', per: 1, start: '2026-01-01', end: '' });
      P.meds.push({ id: 'old', pet: p.id, name: 'Old drops', dose: '2 drops', times: ['09:00'], left: '', per: 1, start: '2026-01-01', end: '2026-02-01' });
      P.pets.push({ id: 'mo', name: 'Mochi', species: 'cat', bday: '2020-05-01', est: false, color: '#c3a8f5', photo: '', vet: 'Elm Street Vet', vetPh: '555-0100' });
      P.care.push({ id: 'mc', pet: 'mo', kind: 'feed', title: 'Mochi breakfast', every: 'daily', times: ['07:00'], from: '2026-01-01' }); P.cur = p.id; save(); render(); })()""")
    a.js("showPt('pet')")
    check("Biscuit's page has Sitter sheet, Lost-pet tag and Make a card", a.js("[...document.querySelectorAll('#ptSheet .pt-quick2 button')].map(b => b.dataset.pttab).join()").startswith("sit,tag,card"))   # 12/16: the Memory Book and the walk log sit beside them
    reqs = []; a.page.on("request", lambda r: reqs.append(r.url))
    tap(a, '#ptSheet .pt-quick2 [data-pttab=sit]')
    s = norm(a.page.inner_text("#ptSitPrev"))
    check("both pets on it by default, with who to call first", "SITTER SHEET" in s and "Biscuit & Mochi" in s and "Who to call" in s)
    check("who to call: you (from the tag), the vets with their phones, ASPCA poison control", all(w in s for w in ["Scott", "555-0101", "Elm Street Vet", "555-0100", "Night Paws ER", "555-0199", "ASPCA Animal Poison Control", "(888) 426-4435"]), s[:500])
    check("a vet both pets share is listed once, with both names", a.js("[...document.querySelectorAll('#ptSitPrev .pt-sitline')].filter(l => /Elm Street Vet/.test(l.textContent)).length") == 1 and "Vet · Biscuit, Mochi" in s)
    check("Biscuit's daily care with times, the food notes, his medicine with dose and time", all(w in s for w in ["7:30 AM", "Breakfast", "Morning walk", "1 cup kibble morning and night", "Joint chew", "1 chew", "6:00 PM", "Exactly as written from the vet"]), s[:900])
    check("a medicine that already ended is left off", "Old drops" not in s)
    check("if he gets lost: the microchip; and the insurance", "985112003456789 (HomeAgain)" in s and "Paws Insurance · policy PI-778" in s)
    check("Mochi's own section: her breakfast at 7:00 AM", "Mochi breakfast" in s and "7:00 AM" in s)
    a.page.uncheck('#ptSheet [data-ptsitpet="mo"]'); a.page.wait_for_timeout(150); s = norm(a.page.inner_text("#ptSitPrev"))
    check("untick Mochi: she's off the sheet", "Mochi breakfast" not in s and "Biscuit & Mochi" not in s and "Biscuit" in s)
    a.page.uncheck('#ptSheet [data-ptsitopt="vet"]'); a.page.uncheck('#ptSheet [data-ptsitopt="ins"]'); a.page.wait_for_timeout(150); s = norm(a.page.inner_text("#ptSitPrev"))
    check("leave the vets and the insurance off: gone; ASPCA poison control stays", "Elm Street Vet" not in s and "Night Paws ER" not in s and "Paws Insurance" not in s and "ASPCA Animal Poison Control" in s)
    a.js(PRINT_STUB)
    tap(a, '#ptSheet [data-ptsitprint]'); a.page.wait_for_function("window.__printed", timeout=5000)
    pr = a.js("window.__printed")
    check("Print / Save as PDF prints exactly that sheet (with Biscuit's photo)", pr["on"] and "Joint chew" in pr["html"] and "Mochi breakfast" not in pr["html"] and "Elm Street Vet" not in pr["html"]
          and a.js("[...document.querySelectorAll('#ptPrint img')].some(i => (i.src || '').startsWith('data:image/jpeg'))"))
    a.js("window.dispatchEvent(new Event('afterprint')); window.__shared = null; navigator.share = d => { window.__shared = d; return Promise.resolve(); }; 0")
    tap(a, '#ptSheet [data-ptsitshare]'); a.page.wait_for_function("window.__shared", timeout=3000)
    tx = norm(a.js("window.__shared.text"))
    check("Share as text: the same sheet in plain words", all(w in tx for w in ["SITTER SHEET - Biscuit", "WHO TO CALL", "7:30 AM Breakfast (every day)", "Joint chew - 1 chew - 6:00 PM",
          "ASPCA Animal Poison Control (24/7, a fee may apply): (888) 426-4435", "Food & notes: 1 cup kibble"]) and "Elm Street Vet" not in tx and "Paws Insurance" not in tx and "Mochi" not in tx, tx[:600])
    a.js("navigator.share = undefined; window.__copied = null; navigator.clipboard.writeText = t => { window.__copied = t; return Promise.resolve(); }; 0")
    tap(a, '#ptSheet [data-ptsitshare]'); a.page.wait_for_function("window.__copied", timeout=3000)
    check("no share menu on this phone: the sheet is copied to paste", norm(a.js("window.__copied")) == tx and "copied" in a.page.inner_text("#toast"))
    a.page.uncheck('#ptSheet [data-ptsitpet="%s"]' % a.js("S.pt.pets[0].id")); a.page.wait_for_timeout(150)
    check("no pet ticked: the sheet says so", "Tick at least one pet" in a.page.inner_text("#ptSitPrev"))
    check("nothing went online making, printing or sharing the sheet", not local_only(reqs, base), local_only(reqs, base)[:3])
    a.close()


def test_card_studio(b, base):
    print("\n[Card Studio: the birthday party card grows Gotcha Day cards, 4 looks, the photo, your own line; saved or shared as a picture]")
    a = start(b, base); first_pet(a)
    a.js("showPt('bday')")
    check("Birthdays: the party card has 'Make the card', and the Card Studio is one tap away", a.page.locator("#ptSheet .pt-party .pt-partycard").count() == 1
          and a.page.locator("#ptSheet .pt-slidebtn[data-pttab=card]").count() == 1)
    reqs = []; a.page.on("request", lambda r: reqs.append(r.url))
    tap(a, '#ptSheet .pt-party .pt-partycard')
    a.page.wait_for_function("(document.getElementById('ptCardImg') || {}).src && document.getElementById('ptCardImg').src.startsWith('data:image/jpeg')", timeout=8000)
    s = sheet(a)
    check("the studio opens on Biscuit's birthday card, Party look, with a ready-made line", a.js("PT_TAB") == "card" and "Card Studio" in s
          and a.js("document.querySelector('#ptSheet .pt-seg .on').dataset.ptcardkind") == "bday" and a.js("document.querySelector('#ptSheet .pt-looks .on').dataset.ptlook") == "party"
          and a.page.input_value('#ptSheet [data-ptcardline]') == "Wishing you treats, toys and belly rubs!")
    check("the words: 'Happy 5th Birthday, Biscuit!' turning 5 on Nov 20", a.js("JSON.stringify(ptCardWords(S.pt.pets[0], 'bday'))") == '{"top":"Happy 5th Birthday,","name":"Biscuit!","chip":"Turning 5 · Nov 20"}')
    check("a Gotcha Day card: 5 years with our family, Jan 15", a.js("JSON.stringify(ptCardWords(S.pt.pets[0], 'gotcha'))") == '{"top":"Happy Gotcha Day,","name":"Biscuit!","chip":"5 years with our family · Jan 15"}')
    check("an estimated age gets a plain 'Happy Birthday' (no made-up number)", a.js("ptCardWords({ name: 'Rex', species: 'dog', bday: '2023-01-01', est: true }, 'bday').top") == "Happy Birthday,")
    check("the pet's photo goes on the card", a.js("(async () => !!(await ptCardPhoto(S.pt.pets[0])))()"))
    check("4 looks to pick from: Party, Simple, Paw prints, Family day", a.js("[...document.querySelectorAll('#ptSheet .pt-looks button')].map(b => b.textContent.trim()).join('|')") == "🎉Party|🤍Simple|🐾Paw prints|🏡Family day")
    pics = {a.js("document.getElementById('ptCardImg').src")}
    for look in ("simple", "paws", "family"):
        tap(a, f'#ptSheet [data-ptlook="{look}"]')
        a.page.wait_for_function("p => document.getElementById('ptCardImg').src.startsWith('data:image/jpeg') && !p.includes(document.getElementById('ptCardImg').src)", arg=list(pics), timeout=8000)
        pics.add(a.js("document.getElementById('ptCardImg').src"))
    check("each look draws a different card", len(pics) == 4 and a.js("PT_CARD.look") == "family")
    tap(a, '#ptSheet [data-ptcardkind="gotcha"]'); a.page.wait_for_timeout(400)
    check("switch to Gotcha Day: the ready-made line follows ('the day you came home')", a.page.input_value('#ptSheet [data-ptcardline]') == "The best day ever was the day you came home."
          and a.js("document.querySelector('#ptSheet .pt-seg .on').dataset.ptcardkind") == "gotcha")
    before = a.js("document.getElementById('ptCardImg').src")
    a.page.fill('#ptSheet [data-ptcardline]', "Five years of zoomies"); a.page.wait_for_function("b => document.getElementById('ptCardImg').src !== b", arg=before, timeout=8000)
    check("your own line goes on the card (redrawn as you type)", a.js("PT_CARD.line") == "Five years of zoomies")
    a.js("window.__shared = null; navigator.canShare = () => true; navigator.share = d => { window.__shared = { n: d.files.length, type: d.files[0].type, name: d.files[0].name, size: d.files[0].size }; return Promise.resolve(); }; 0")
    tap(a, '#ptSheet [data-ptcardsave]'); a.page.wait_for_function("window.__shared", timeout=8000)
    sh = a.js("window.__shared")
    check("Save or share: a PNG picture through the phone's share sheet", sh["n"] == 1 and sh["type"] == "image/png" and sh["name"] == "Biscuit-gotcha-day-card.png" and sh["size"] > 20000, sh)
    a.js("navigator.share = undefined")
    with a.page.expect_download() as dl: tap(a, '#ptSheet [data-ptcardsave]')
    check("no share sheet: the card downloads as a picture instead", dl.value.suggested_filename == "Biscuit-gotcha-day-card.png")
    check("no image from the internet: the card is drawn on the phone", not local_only(reqs, base), local_only(reqs, base)[:3])
    a.js("""(() => { const P = pt(); P.pets.push({ id: 'mo', name: 'Mochi', species: 'cat', bday: '2020-05-01', est: false, color: '#c3a8f5', photo: '' }); save(); showPt(); })()""")
    tap(a, '#ptSheet .pt-picker [data-ptpick="mo"]')
    a.page.wait_for_function("document.getElementById('ptCardImg') && (document.getElementById('ptCardImg').src || '').startsWith('data:image/jpeg')", timeout=8000)
    check("a pet with no photo: her face on her colour, and a nudge to add a photo", a.js("S.pt.cur") == "mo" and "No profile photo yet" in sheet(a))
    tap(a, '#ptSheet [data-pttab=more]')
    check("More has Sitter sheet and Card Studio", "Sitter sheet" in sheet(a) and "Card Studio" in sheet(a))
    a.close()
    a = start(b, base, width=360, height=740); fake_qr(a); first_pet(a)
    wide = []
    for tab in ("tag", "sit", "card", "pass", "bday"):
        a.js(f"showPt('{tab}')"); a.page.wait_for_timeout(400)
        if a.js("[...document.querySelectorAll('#ptSheet .sheet-body')].some(b => b.scrollWidth > b.clientWidth + 1)"): wide.append(tab)
    check("no sideways scrolling at 360px on the tag, sitter sheet, card studio, passport and birthdays", not wide, wide)
    a.close()


def test_achievements(b, base):
    print("\n[Achievements & Adventures (12/05): badges from the pet's own records, lifetime counts past the 45-day trim, adventures, share a badge]")
    a = start(b, base); first_pet(a)
    pid = a.js("S.pt.pets[0].id")
    got = a.js(f"S.pt.badges['{pid}'] || {{}}")
    check("the first look stamps what Biscuit already has, with the real days: Welcome Home, 1 Year Together, First Birthday, First Memory",
          got == {"home": "2022-01-15", "year1": "2023-01-15", "bday1": "2022-11-20", "mem1": "2022-01-15"} and a.js("S.pt.tally.seen") == 1, got)
    a.page.wait_for_timeout(700)
    check("...quietly (no badge toast on the very first look)", "🏅" not in a.page.inner_text("#toast"))
    tap(a, '#cards .pt-card')
    s = sheet(a)
    check("Biscuit's page: the badge line - 4 badges earned, the next one with how far along", a.page.locator("#ptSheet .pt-badgestrip").count() == 1
          and "4 badges earned" in s and a.page.locator("#ptSheet .pt-badgestrip .pt-medals i").count() == 4)
    tap(a, '#ptSheet .pt-badgestrip')
    s = sheet(a)
    check("Achievements: 4 of 28 badges (a dog with walks gets the walk badges)", a.js("PT_TAB") == "ach" and "Achievements" in s and "Adventure log" in s and "Biscuit has 4 of 28 badges" in s)
    check("four groups: Milestones, Adventures & memories, Care, Health & safety", all(g in s for g in ("Milestones", "Adventures & memories", "Care", "Health & safety")))
    check("earned badges are buttons with their day; the rest are greyed with what it takes",
          a.page.locator("#ptSheet .pt-badge.on").count() == 4 and a.page.locator("#ptSheet .pt-badge.off").count() == 24
          and "Jan 15, 2022" in a.page.inner_text('#ptSheet .pt-badge.on[data-ptbadge=home]') and "5 adventures saved" in s)
    check("the Adventure log asks for the first one", "save them as Adventure memories" in s and a.page.locator('#ptSheet .pt-advlog [data-ptmemkind=adv]').count() == 1)
    tap(a, '#ptSheet [data-ptclose]')
    # six days of every task done, then today's ticks by hand -> 7-day streak; 12 walks already -> Out and About
    a.js("""(() => { const P = pt(); P.care.forEach(c => { c.from = addDays(today(), -10); }); for (let i = 1; i <= 6; i++) { const d = addDays(today(), -i); P.done[d] = {};
        P.care.filter(c => c.pet === S.pt.pets[0].id).forEach(c => (c.times.length ? c.times : ['']).forEach(t => { P.done[d][c.id + '|' + t] = 1; })); }
      save(); render(); })()""")
    a.page.wait_for_function("document.getElementById('toast').textContent.includes('🏅')", timeout=4000)
    check("a badge earned later gets a toast: 'Biscuit earned a badge: Out and About!' (12 walks)", "Biscuit earned a badge: Out and About!" in a.page.inner_text("#toast"))
    check("lifetime counts: 24 care tasks, 12 walks, no doses yet", a.js(f"ptCounts(pt(), '{pid}')") == {"c": 24, "w": 12, "d": 0})
    check("the streak counts 6 days (today not done yet doesn't break it)", a.js("ptStreak(pt(), S.pt.pets[0])") == 6)
    for i in range(4):
        a.page.click('#cards .pt-tasks .pt-check:not(.on)'); a.page.wait_for_timeout(150)
    check("ticking today's 4: 'Everyone's taken care of today!' shows first", "Everyone's taken care of today!" in a.page.inner_text("#toast"))
    a.page.wait_for_function("document.getElementById('toast').textContent.includes('7-Day Streak')", timeout=7000)
    check("...then 'Biscuit earned a badge: 7-Day Streak!' (not on top of it)", "Biscuit earned a badge: 7-Day Streak!" in a.page.inner_text("#toast")
          and a.js(f"S.pt.badges['{pid}'].streak7") == "2026-11-12")
    # medicine given counts
    a.js(f"""(() => {{ pt().meds.push({{ id: 'm1', pet: '{pid}', name: 'Heartworm chew', dose: '1 chew', times: ['08:00'], left: 10, per: 1 }}); save(); render(); }})()""")
    tap(a, '#cards .pt-dose [data-ptdose]')
    check("a dose marked Given counts toward Brave Patient", a.js(f"ptCounts(pt(), '{pid}').d") == 1)
    # the 45-day trim: the days it clears are counted first, never twice
    before = a.js(f"ptCounts(pt(), '{pid}')")
    a.js("""(() => { const P = pt(), cut = '2026-11-10'; ptFold(P, cut); ['done', 'doses'].forEach(k => Object.keys(P[k]).forEach(d => { if (d < cut) delete P[k][d]; })); save(); })()""")
    check("days cleared by the trim still count (care 28, walks 14, dose 1)", a.js(f"ptCounts(pt(), '{pid}')") == before == {"c": 28, "w": 14, "d": 1}
          and a.js("S.pt.tally.thru") == "2026-11-09" and not a.js("Object.keys(S.pt.done).some(d => d < '2026-11-10')"), [before, a.js(f"ptCounts(pt(), '{pid}')")])
    a.js("""(() => { const P = pt(); P.done['2026-11-07'] = { [P.care[0].id + '|' + P.care[0].times[0]]: 1 }; ptFold(P, '2026-11-10'); })()""")
    check("a cleared day that comes back (Care Team) is not counted twice", a.js(f"ptCounts(pt(), '{pid}')") == before and a.js("S.pt.tally.thru") == "2026-11-09")
    a.js("ptTrim(); save()")
    check("ptTrim on the real date folds nothing new (all kept days are within 45)", a.js(f"ptCounts(pt(), '{pid}')") == before)
    check("the streak badge stays won after its days are cleared (streak now 3)", a.js("ptStreak(pt(), S.pt.pets[0])") == 3
          and a.js("ptBadges(S.pt.pets[0]).find(x => x.B.id === 'streak7').on") is True)
    # Add an adventure -> the memory form on Adventure -> First Adventure + the log
    a.js("showPt('ach', true)")
    tap(a, '#ptSheet .pt-advlog [data-ptmemkind=adv]')
    check("'Add an adventure' opens Memories with the form on Adventure", a.js("PT_TAB") == "mem" and a.page.locator('#ptSheet form[data-ptmem] input[name=kind][value=adv]:checked').count() == 1)
    a.page.fill('#ptSheet form[data-ptmem] [name=title]', "Beach day at Lake Fun"); a.page.fill('#ptSheet form[data-ptmem] [name=date]', "2026-10-03")
    tap(a, '#ptSheet form[data-ptmem] button.pt-cta')
    check("saved as an Adventure memory", a.js("S.pt.mems.some(m => m.kind === 'adv' && m.title === 'Beach day at Lake Fun')"))
    a.page.wait_for_function("document.getElementById('toast').textContent.includes('First Adventure')", timeout=7000)
    check("'Memory saved' first, then 'Biscuit earned a badge: First Adventure!' dated the adventure's day", a.js(f"S.pt.badges['{pid}'].adv1") == "2026-10-03")
    tap(a, '#ptSheet [data-ptmemnew="1"]')
    check("the plain Add Memory button starts on Photo again (not Adventure)", a.page.locator('#ptSheet form[data-ptmem] input[name=kind][value=photo]:checked').count() == 1)
    a.js("showPt('ach', true)")
    s = sheet(a)
    check("the Adventure log lists it, Explorer is 1 of 5; Almost there leads with 4 of 5 years", "Beach day at Lake Fun" in s and "1 adventure" in s
          and a.js("ptBadges(S.pt.pets[0]).find(x => x.B.id === 'adv5').have") == 1 and "4 of 5" in a.page.inner_text("#ptSheet .pt-next"))
    # share a badge
    reqs = []; a.page.on("request", lambda r: reqs.append(r.url))
    tap(a, '#ptSheet .pt-badge.on[data-ptbadge=home]')
    a.page.wait_for_function("(document.getElementById('ptBadgeImg') || {}).src && document.getElementById('ptBadgeImg').src.startsWith('data:image/jpeg')", timeout=8000)
    check("tapping an earned badge draws its picture: Welcome Home, earned Jan 15, 2022", a.js("PT_TAB") == "badge" and "Welcome Home" in sheet(a) and "earned Jan 15, 2022" in sheet(a))
    a.js("window.__shared = null; navigator.canShare = () => true; navigator.share = d => { window.__shared = { n: d.files.length, type: d.files[0].type, name: d.files[0].name, size: d.files[0].size, title: d.title }; return Promise.resolve(); }; 0")
    tap(a, '#ptSheet [data-ptbadgesave]'); a.page.wait_for_function("window.__shared", timeout=8000)
    sh = a.js("window.__shared")
    check("Save or share: a PNG through the share sheet", sh["n"] == 1 and sh["type"] == "image/png" and sh["name"] == "Biscuit-Welcome-Home-badge.png" and sh["size"] > 20000
          and sh["title"] == "Biscuit earned Welcome Home", sh)
    a.js("navigator.share = undefined")
    with a.page.expect_download() as dl: tap(a, '#ptSheet [data-ptbadgesave]')
    check("no share sheet: the badge downloads as a picture", dl.value.suggested_filename == "Biscuit-Welcome-Home-badge.png")
    check("drawn on the phone - nothing from the internet", not local_only(reqs, base), local_only(reqs, base)[:3])
    tap(a, '#ptSheet [data-ptback]')
    check("back from the badge returns to Achievements", a.js("PT_TAB") == "ach")
    a.js("PT_BADGE = 'mem25'; showPt('badge')")
    check("a badge not earned yet can't be opened to share (Achievements instead)", a.js("PT_TAB") == "ach" and a.page.locator("#ptBadgeImg").count() == 0)
    # a cat with no walks; an estimated age; More; removing a pet
    a.js("""(() => { const P = pt(); P.pets.push({ id: 'mo', name: 'Mochi', species: 'cat', bday: '2024-07-01', est: true, color: '#c3a8f5', photo: '' }); save(); showPt('ach'); })()""")
    tap(a, '#ptSheet .pt-picker [data-ptpick="mo"]')
    s = sheet(a)
    check("a cat with no walks: no walk badges (25 in all)", "Mochi has" in s and "of 25 badges" in s and "Century Walker" not in s, s[:200])
    check("an estimated age still earns First Birthday", a.js("ptBadges(S.pt.pets[1]).find(x => x.B.id === 'bday1').on") is True)
    tap(a, '#ptSheet [data-pttab=more]')
    check("More has Achievements", "Achievements" in sheet(a) and a.page.locator('#ptSheet [data-pttab=ach]').count() >= 1)
    # junk in a backup file: the page still opens
    a.js("""(() => { S.pt.badges = 'x'; S.pt.tally = [1]; pt(); S.pt.badges.mo = { home: '<img src=x onerror=alert(1)>' }; showPt('ach'); })()""")
    check("junk badges / tally from a backup are reset, a bad date is ignored", a.js("typeof S.pt.badges === 'object' && !Array.isArray(S.pt.tally) && typeof S.pt.tally.by === 'object'")
          and a.page.locator("#ptSheet img[src=x]").count() == 0)
    a.js("PT_ARM = 'rm:mo'; ptClick({ ptremove: 'mo' })")
    check("removing a pet takes its badges with it", "mo" not in a.js("Object.keys(S.pt.badges)") and a.js("S.pt.pets.length") == 1)
    a.close()
    # after the Rainbow Bridge: only what was won, nothing new
    a = start(b, base); first_pet(a)
    a.js("""(() => { const p = S.pt.pets[0]; p.passed = '2026-11-01'; save(); showPt('ach'); })()""")
    s = sheet(a)
    check("a pet at the Rainbow Bridge: 'Badges Biscuit earned: 4', no Almost there, no Add an adventure",
          "Badges Biscuit earned: 4" in s and a.page.locator("#ptSheet .pt-badge.off").count() == 0 and a.page.locator("#ptSheet [data-ptmemkind]").count() == 0 and "Almost there" not in s)
    a.close()
    a = start(b, base, width=360, height=740); first_pet(a)
    wide = []
    a.js("showPt('pet')"); a.page.wait_for_timeout(300)
    if a.js("[...document.querySelectorAll('#ptSheet .sheet-body')].some(b => b.scrollWidth > b.clientWidth + 1)"): wide.append("pet")
    a.js("showPt('ach')"); a.page.wait_for_timeout(300)
    if a.js("[...document.querySelectorAll('#ptSheet .sheet-body')].some(b => b.scrollWidth > b.clientWidth + 1)"): wide.append("ach")
    a.js("PT_BADGE = 'home'; showPt('badge')"); a.page.wait_for_timeout(600)
    if a.js("[...document.querySelectorAll('#ptSheet .sheet-body')].some(b => b.scrollWidth > b.clientWidth + 1)"): wide.append("badge")
    check("no sideways scrolling at 360px on the pet page, Achievements and a badge", not wide, wide)
    a.close()


def test_world(b, base):
    print("\n[My Pet's World (12/05): each pet's own world, a cartoon that moves, a personality that sets its face and what it says, make it, share it]")
    a = start(b, base); first_pet(a)
    tap(a, '#cards .pt-card')
    s = sheet(a)
    check("Biscuit's page opens on his world: a dog in the Backyard, Playful, the photo on top, what he says, ✏️ My World",
          a.page.locator("#ptSheet .pt-story .pw-cover .pw-stage svg.pw-live .pw-av.pw-m-playful.pw-s-dog").count() == 1
          and a.page.locator("#ptSheet .pw-cover > .pt-pic.hero img").count() == 1 and a.js("(document.querySelector('#ptSheet .pw-say') || {}).textContent || ''").strip() != ""
          and "My World" in s and "Biscuit" in s)
    check("each animal starts in its own world with its own personality",
          a.js("['dog','cat','bird','rabbit','horse','reptile','fish','other'].map(k => { const w = ptWorld({ species: k }); return k + ':' + w.scene + '/' + w.mood; }).join(' ')")
          == "dog:yard/playful cat:home/sassy bird:sky/silly rabbit:meadow/cuddly horse:meadow/brave reptile:desert/sleepy fish:sea/curious other:meadow/cuddly")
    check("the colour words on a pet's profile set its fur ('black and white' -> black, 'golden' -> golden; nothing -> the species colour)",
          a.js("[ptWorld({ species: 'dog', look: 'black and white' }).fur, ptWorld({ species: 'cat', look: 'Golden tabby' }).fur, ptWorld({ species: 'cat' }).fur].join(' ')") == "#3b3b45 #e0a458 #9aa0a8")
    tap(a, '#ptSheet .pw-edit')
    s = sheet(a)
    check("✏️ My World opens 'My Pet's World': 9 worlds, 8 personalities, 12 colours, 4 markings, 8 things to wear, a share button",
          a.js("PT_TAB") == "world" and "My Pet's World" in s and a.page.locator('#ptSheet [data-ptw^="scene|"]').count() == 9 and a.page.locator('#ptSheet [data-ptw^="mood|"]').count() == 8
          and a.page.locator('#ptSheet [data-ptw^="fur|"]').count() == 12 and a.page.locator('#ptSheet [data-ptw^="mark|"]').count() == 4 and a.page.locator('#ptSheet [data-ptw^="acc|"]').count() == 8
          and "Fur colour" in s and "What Biscuit wears" in s and a.page.locator('#ptSheet [data-ptworldsave]').count() == 1)
    check("today's picks are lit: Backyard, Playful, Golden, Plain, Nothing",
          [a.js(f"(document.querySelector('#ptSheet [data-ptw=\"{k}\"]') || {{}}).className") for k in ("scene|yard", "mood|playful", "fur|#e0a458", "mark|none", "acc|none")] == ["on"] * 5)
    tap(a, '#ptSheet [data-ptw="scene|beach"]'); tap(a, '#ptSheet [data-ptw="mood|sleepy"]'); tap(a, '#ptSheet [data-ptw="fur|#3b3b45"]')
    tap(a, '#ptSheet [data-ptw="mark|spots"]'); tap(a, '#ptSheet [data-ptw="acc|crown"]')
    w = a.js("S.pt.pets[0].world")
    check("taps save on the pet: Beach, Sleepy, Black, Spots, Crown", w == {"scene": "beach", "mood": "sleepy", "fur": "#3b3b45", "mark": "spots", "acc": "crown"}, w)
    big = a.js("document.querySelector('#ptSheet .pw-big svg').outerHTML")
    check("...and the picture changes with them: the beach, a sleeping face with Zzz, black fur, spots, a crown",
          "#f6d79a" in big and "pw-m-sleepy" in big and "pw-zzz" in big and 'fill="#3b3b45"' in big and "#d9a400" in big and "Beach" in sheet(a) and "Sleepy" in sheet(a))
    check("the page stays where you were while you choose (the preview stays on top)",
          a.js("getComputedStyle(document.querySelector('#ptSheet .pw-big')).position") == "sticky")
    saved = a.js("localStorage.getItem(STORE) || ''")
    check("the world is kept with the pet on the phone", '"world":{"scene":"beach"' in saved)
    # what the pet says: its own day first, then its personality
    a.js("""(() => { const P = pt(), p = P.pets[0]; P.care = P.care.filter(c => c.pet !== p.id); P.care.push({ id: 'cw1', pet: p.id, kind: 'feed', title: 'Breakfast', every: 'daily', times: ['00:00'], dow: 0, dom: 1, from: '' }); save(); })()""")
    say1 = a.js("ptWorldSay(S.pt.pets[0])")
    a.js("""(() => { const P = pt(); P.done[today()] = { 'cw1|00:00': 1 }; save(); })()""")
    say2 = a.js("ptWorldSay(S.pt.pets[0])")
    a.js("""(() => { const P = pt(); P.care = []; save(); })()""")
    say3 = a.js("ptWorldSay(S.pt.pets[0])")
    a.js("""(() => { const p = S.pt.pets[0]; p.bday = (Number(today().slice(0, 4)) - 3) + today().slice(4); if (p.bday.endsWith('02-29')) p.bday = '2020-02-29'; save(); })()""")
    say4 = a.js("ptWorldSay(S.pt.pets[0])")
    check("what Biscuit says: a care task still open ('Breakfast? I'm ready! 🍖'), then all done, then his personality, and his birthday beats everything",
          say1 == "Breakfast? I'm ready! 🍖" and say2 == "All my care is done today. Thank you! 💛" and say3 in a.js("PT_MOODS.find(m => m[0] === 'sleepy')[3]") and say4 == "It's my birthday! 🎂",
          [say1, say2, say3, say4])
    # share it as a picture (1080 x 1350, the world drawn in)
    a.js("""window.__sh = null; navigator.canShare = () => true; navigator.share = d => { window.__sh = d; return Promise.resolve(); };""")
    tap(a, '#ptSheet [data-ptworldsave]')
    a.page.wait_for_function("window.__sh", timeout=8000)
    sh = a.js("({ title: __sh.title, n: __sh.files.length, name: __sh.files[0].name, type: __sh.files[0].type, size: __sh.files[0].size })")
    check("Share Biscuit's world: the phone's share sheet gets one picture 'Biscuit-world.png'", sh["n"] == 1 and sh["name"] == "Biscuit-world.png" and sh["type"] == "image/png"
          and sh["title"] == "Biscuit's World" and sh["size"] > 30000, sh)
    px = a.js("""(async () => { const c = await ptWorldDraw(S.pt.pets[0]), x = c.getContext('2d'), d = x.getImageData(273, 640, 1, 1).data, e = x.getImageData(540, 1250, 1, 1).data;
        return { w: c.width, h: c.height, sand: [...d].slice(0, 3), bg: [...e].slice(0, 3) }; })()""")
    check("the picture is 1080 x 1350 with the world drawn in (beach sand at the bottom of the picture, not the plain background)",
          px["w"] == 1080 and px["h"] == 1350 and px["sand"] != px["bg"] and abs(px["sand"][0] - 246) < 25 and abs(px["sand"][1] - 215) < 25, px)
    # junk from a backup or another phone never reaches the page
    check("only known choices survive: a made-up world, a bad colour, a script are dropped",
          a.js("JSON.stringify([ptWorldClean({ scene: 'mars', mood: '<img onerror=x>', fur: 'red', mark: 'spots', acc: 'crown' }), ptWorldClean('beach'), ptWorldClean([1]), ptWorldClean({ scene: 'x' })])")
          == '[{"mark":"spots","acc":"crown"},null,null,null]')
    a.js("""(() => { S.pt.pets[0].world = { scene: 'mars', fur: '#ABCDEF', extra: 1 }; pt(); })()""")
    check("...and loading the data cleans a stored world the same way", a.js("JSON.stringify(S.pt.pets[0].world)") == '{"fur":"#abcdef"}')
    a.js("""(() => { S.pt.pets[0].world = { scene: 'x' }; pt(); })()""")
    check("...a world with nothing usable left is removed", a.js("'world' in S.pt.pets[0]") is False)
    # other animals: a fish has no collar or bandana, says "Colour"; cards without a photo show the pet in its world
    a.js("""(() => { const P = pt(); P.pets.push({ id: 'f1', name: 'Bubbles', species: 'fish', color: '#86bdf5', breed: '', look: 'orange', bday: '', photo: '' });
        P.pets.push({ id: 'l1', name: 'Spike', species: 'reptile', color: '#93dd85', breed: '', look: '', bday: '', photo: '', world: { acc: 'bandana' } }); P.cur = 'f1'; save(); showPt('world'); })()""")
    s = sheet(a)
    check("a fish: 'Colour', nothing to wear around a neck it hasn't got (6 choices), under the sea, Curious, orange from its profile",
          "Colour" in s and "Fur colour" not in s and a.page.locator('#ptSheet [data-ptw^="acc|"]').count() == 6 and a.page.locator('#ptSheet [data-ptw="acc|bandana"]').count() == 0
          and a.page.locator('#ptSheet .pw-big .pw-s-fish.pw-m-curious').count() == 1 and "#4cc2ee" in a.js("document.querySelector('#ptSheet .pw-big svg').outerHTML")
          and a.js("ptWorld(ptPet('f1')).fur") == "#f08a3c")
    check("a lizard told to wear a bandana (from another phone) just doesn't draw one", "#e63946" not in a.js("ptAvatarSvg(ptPet('l1'))"))
    a.js("showPt('all')"); a.page.wait_for_timeout(300)
    check("All my pets: Bubbles and Spike (no photos) show in their worlds; Biscuit keeps his photo",
          a.page.locator('#ptSheet .pt-card[data-ptpick="f1"] .pw-card > svg').count() == 1 and a.page.locator('#ptSheet .pt-card[data-ptpick="l1"] .pw-card > svg').count() == 1
          and a.page.locator(f'#ptSheet .pt-card[data-ptpick="{a.js("S.pt.pets[0].id")}"] .pt-pic img').count() == 1)
    check("every picture on a page has its own colour ids (no two the same)",
          a.js("(() => { const ids = [...document.querySelectorAll('#ptSheet linearGradient')].map(g => g.id); return ids.length >= 2 && new Set(ids).size === ids.length; })()"))
    a.js("showPt('more')")
    check("More has My Pet's World", a.page.locator('#ptSheet [data-pttab="world"]').count() == 1 and "My Pet's World" in sheet(a))
    a.js("""(() => { const p = ptPet('f1'); p.passed = '2026-11-01'; save(); showPt('world'); })()""")
    check("a pet at the Rainbow Bridge has no world to make: a gentle note instead", a.page.locator('#ptSheet [data-ptw]').count() == 0 and "Rainbow Bridge" in sheet(a))
    a.close()
    a = start(b, base, width=360, height=740); first_pet(a)
    a.js("""(() => { const P = pt(); P.pets[0].photo = ''; P.pets[0].world = { scene: 'night', mood: 'silly', acc: 'party' }; save(); showPt('pet'); })()""")
    a.page.wait_for_timeout(300)
    wide = []
    if a.js("[...document.querySelectorAll('#ptSheet .sheet-body')].some(b => b.scrollWidth > b.clientWidth + 1)"): wide.append("pet")
    a.js("showPt('world')"); a.page.wait_for_timeout(300)
    if a.js("[...document.querySelectorAll('#ptSheet .sheet-body')].some(b => b.scrollWidth > b.clientWidth + 1)"): wide.append("world")
    check("no sideways scrolling at 360px on the pet page and My Pet's World", not wide, wide)
    a.page.emulate_media(reduced_motion="reduce")
    check("phones set to reduce motion get a still picture", a.js("getComputedStyle(document.querySelector('#ptSheet .pw-big .pw-bob')).animationName") == "none")
    a.close()


def main():
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        before = len(T.ERRORS)
        for t in (test_first_run, test_pet_page_and_care, test_health, test_memories_birthdays_passport, test_bridge_remove_erase, test_review_fixes,
                  test_found_page, test_lost_tag, test_sitter_sheet, test_card_studio, test_achievements, test_world):
            t(b, base)
        errs = [e for e in T.ERRORS[before:] if "favicon" not in e and "Failed to fetch" not in e]
        check("no page errors anywhere", not errs, errs[:3])
        b.close()
    print(f"\n{OK} passed, {FAIL} failed")
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
