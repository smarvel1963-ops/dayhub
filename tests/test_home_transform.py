"""
SAVE AS: test_home_transform.py   LOCATION: C:/MarvelApps/dayhub/tests/test_home_transform.py

HOME HUB "TRANSFORM MY HOME" (Day Hub 2.05; Scott 12/11 "Yes, build them", the no-cost list in
docs/hub_improvement/new_looks_2026-11-25/HOME_DESIGN_VS_BUILT_2026-12-11.md):
the header bell, "by Marvel Corp" and the tagline; My Rooms (6 picture tiles, the Home Office drawn in code); Transform My Home (a Before/After
slider between the user's own two photos); My Home Projects; the Home Value card; Home Maintenance; the Projects screen (add, edit, done,
remove, photos kept on this phone, the phone's back button); Costs & Budget (projects + the Bills); Try Paint Colors (named colors saved to a
room's notes); three more Upkeep presets; the Night look as a pick; Erase empties the photos; junk from a backup; crafted words run nowhere;
no shop or Pro words in the Play app; narrow phones; no page errors.

RUN:   python tests/test_home_transform.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import os, re, sys, struct, zlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
import test_home_tiles as H
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}")
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}")

def png(w, h, rgb):                       # a real little picture for the file box
    raw = b"".join(b"\x00" + bytes(rgb) * w for _ in range(h))
    chunk = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")
PIC = lambda name, rgb: {"name": name, "mimeType": "image/png", "buffer": png(40, 30, rgb)}

tap, title, cards, shown = H.tap, H.title, H.cards, H.shown
def go(a, sc, pedit=None):
    pe = repr(pedit) if pedit else "null"
    a.js(f"HT_SCREEN = {sc!r}; HT_FROM = null; HT_PEDIT = {pe}; render(); window.scrollTo(0, 0); 0"); a.page.wait_for_timeout(150)
def home_tab(a): H.back_home(a); a.js("window.scrollTo(0, 0)")
def proj(a, expr): return a.js(f"(ps => {expr})(htProjects())")
SHOP = re.compile(r"(\bshop\b|\bcart\b|\bbuy\b|\bdeals?\b|\baffiliate|\bfree shipping|\bin stock\b|\bPro\b|\bprice|\btrial\b|\bWhop\b|\bupgrade to\b)", re.I)


def test_home(b, base):
    print("\n-- Home: the bell, by Marvel Corp, My Rooms, Transform My Home, Projects, Home Value, Home Maintenance")
    a = H.home(b, base)
    top = a.page.inner_text(".ht-hero .ht-top") + " " + a.page.inner_text(".ht-hero .ht-tag")
    check("'by Marvel Corp' under the name, the tagline under it", "by Marvel Corp".upper() in top.upper() and "Transform · Organize · Improve · Enjoy" in top, top)
    bell = a.js("(e => e && e.getAttribute('aria-label'))(document.querySelector('.ht-hero .ht-bell'))")
    check("a bell in the header, with a dot for the late smoke alarm and the HVAC filter due in 3 days", bell == "Reminders, 2 due soon" and a.js("!!document.querySelector('.ht-hero .ht-belldot')"), bell)
    tap(a, ".ht-hero .ht-bell")
    check("the bell opens Reminders in Settings", shown(a, "#sheet") and a.js("!!document.getElementById('remindBox')"))
    a.js("closeSettings(); 0"); a.page.wait_for_timeout(100)
    a.js("shellGo('rooms')"); a.page.wait_for_timeout(150)
    check("the bell is on the other tabs' bar too", a.js("!!document.querySelector('.ht-bar .ht-bell')"))
    home_tab(a)
    rooms = a.js("[...document.querySelectorAll('.ht-rooms6 .ht-room6 b')].map(x => x.textContent)")
    check("My Rooms: his six from the user's own spaces (backyard for Outdoor Living)", rooms == ["Living Room", "Kitchen", "Main Bedroom", "Bathroom", "Backyard", "Laundry Room"], rooms)
    a.js("S.house.spaces.push({ id: 'off1', key: 'office', icon: '💻', name: 'Home Office', area: 'indoor', floor: '', items: [], tasks: [], notes: '' }); save(); render(); 0")
    a.page.wait_for_timeout(150)
    rooms = a.js("[...document.querySelectorAll('.ht-rooms6 .ht-room6 b')].map(x => x.textContent)")
    bg = a.js("(e => e ? e.style.backgroundImage : '')([...document.querySelectorAll('.ht-rooms6 .ht-room6')].find(x => /Office/.test(x.textContent)).querySelector('.ht-r6img'))")
    check("a Home Office takes the sixth tile, with its picture drawn in code (no file to fetch)", rooms[-1] == "Home Office" and bg.startswith('url("data:image/svg+xml'), (rooms, bg[:40]))
    oid = a.js("S.house.spaces.find(s => s.key === 'office').id")
    a.page.click(f'.ht-rooms6 [data-hspace="{oid}"]'); a.page.wait_for_timeout(250)
    check("a room tile opens that room, with the drawn picture across the top", title(a) == "Home Office" and "data:image/svg+xml" in a.js("document.querySelector('.ht-band').style.backgroundImage"))
    home_tab(a); tap(a, ".ht-alllink")
    check("All -> the Rooms tab", a.js("TAB") == "rooms")
    home_tab(a)
    t = a.page.inner_text(".ht-transform")
    check("Transform My Home with no photos yet says how, and offers Start a Project, Try Paint Colors, Costs & Budget", "Snap a Before photo" in t and "Start a Project" in t and "Try Paint Colors" in t and "Costs & Budget" in t and not a.js("!!document.querySelector('.ht-transform .ht-ba')"), t)
    check("My Home Projects: none yet, an Add button", "No projects yet" in a.page.inner_text(".ht-projcard") and a.js("document.querySelector('.ht-projcard .ht-more-link').dataset.htgo") == "projadd")
    v = a.page.inner_text(".ht-valcard")
    check("Home Value Tracker asks for the home first", "What's your home worth?" in v and "free estimate" in v.lower(), v)
    tap(a, ".ht-valcard .ht-valbody")
    check("...and opens Home Value", title(a) == "Home Value")
    home_tab(a)
    a.js("S.house.value = { est: 342500, low: 320000, high: 365000, ppsf: 171, sold: 40, end: '2026-08-31', yoy: 0.058, size: 1, trend: 1, shape: 1, area: false, zip: '83702', sqft: 2000, at: '2026-10-01' }; save(); render(); 0")
    a.page.wait_for_timeout(120); v = a.page.inner_text(".ht-valcard")
    check("with an estimate: the value and the year's change, said as local sales (not his house's history)", "$342,500" in v and "▲ 5.8% vs a year ago (local sales)" in v, v)
    m = a.page.inner_text(".ht-below")
    check("Home Maintenance: the next four with 'in N days' pills", "HOME MAINTENANCE" in m.upper() and a.js("document.querySelectorAll('.ht-below .ht-pill').length") == 4, m[:120])
    check("the twelve tiles stay his twelve, in his order", a.js("[...document.querySelectorAll('.ht-main .ht-tile b')].length") == 12)
    a.ctx.close()


def test_projects(b, base):
    print("\n-- Projects: add, edit, done, remove, Before / After photos, the back button")
    a = H.home(b, base)
    tap(a, '.ht-transform [data-htgo="projadd"]')
    check("Start a Project opens a blank project form", title(a) == "New Project" and a.js("HT_PEDIT") == "new" and a.js("!!document.querySelector('form[data-htprojform=new]')"))
    check("...no photo boxes until it's saved", not a.js("!!document.querySelector('.ht-photos')"))
    f = "form[data-htprojform]"
    tap(a, f"{f} button[type=submit]")
    check("no name, nothing saved", proj(a, "ps.length") == 0)
    kid = H.kid(a)
    a.page.fill(f"{f} [name=name]", "  Kitchen Lighting  "); a.page.select_option(f"{f} [name=room]", kid); a.page.select_option(f"{f} [name=status]", "doing")
    a.page.fill(f"{f} [name=budget]", "$1,200.50"); a.page.fill(f"{f} [name=spent]", "300"); a.page.fill(f"{f} [name=note]", "Pendants over the island")
    tap(a, f"{f} button[type=submit]")
    p = a.js("htProjects()[0]")
    check("saved: name, room, status, budget read from '$1,200.50', spent, note", p and p["name"] == "Kitchen Lighting" and p["room"] == kid and p["status"] == "doing" and p["budget"] == 1200.5 and p["spent"] == 300 and p["note"] == "Pendants over the island" and p["added"] == "2026-10-01", p)
    check("...and it stays open with the Before / After boxes", a.js("HT_PEDIT") == p["id"] and title(a) == "Kitchen Lighting" and a.js("document.querySelectorAll('.ht-photos input[type=file]').length") == 2)
    a.page.set_input_files('.ht-photos input[data-htphoto="before"]', PIC("before.png", (140, 120, 100))); a.page.wait_for_function("htProjects()[0].before")
    a.page.wait_for_timeout(300)
    check("a Before photo: kept on this phone, its id on the project", a.js("!!htProjects()[0].before") and a.js("document.querySelector('.ht-photos img[data-htimg]').src.startsWith('data:image/jpeg')"))
    check("...the photo itself is not in the saved data or the backup", "data:image" not in a.js("JSON.stringify(S)"))
    check("...one photo: no slider yet", not a.js("!!document.querySelector('.ht-baedit .ht-ba')"))
    a.page.set_input_files('.ht-photos input[data-htphoto="after"]', PIC("after.png", (40, 110, 150))); a.page.wait_for_function("htProjects()[0].after"); a.page.wait_for_timeout(300)
    check("both photos: the Before / After slider", a.js("!!document.querySelector('.ht-baedit .ht-ba')") and a.js("[...document.querySelectorAll('.ht-baedit .ht-ba img')].every(i => i.src.startsWith('data:image'))"))
    a.page.locator('.ht-baedit .ht-ba input[type=range]').evaluate("(e) => { e.value = '20'; e.dispatchEvent(new Event('input', { bubbles: true })); }")
    check("sliding moves the line between them", a.js("document.querySelector('.ht-baedit .ht-ba').style.getPropertyValue('--ba')") == "20%")
    old = a.js("htProjects()[0].before")
    a.page.set_input_files('.ht-photos input[data-htphoto="before"]', PIC("before2.png", (90, 90, 90))); a.page.wait_for_function(f"htProjects()[0].before !== {old!r}"); a.page.wait_for_timeout(300)
    check("a new Before replaces the old one, and the old photo is deleted", a.js(f"htIdb('readonly', s => s.get({old!r})).then(x => x === undefined)"))
    a.js("history.back()"); a.page.wait_for_timeout(400)
    check("the phone's back button: from the project to the list", title(a) == "My Projects" and a.js("HT_PEDIT") is None)
    t = cards(a)
    check("the list: stats and the project under In progress", "IN PROGRESS" in t.upper() and "Kitchen Lighting" in t and "$1,200.50" in t and "$300" in t, t[:300])
    a.js("history.back()"); a.page.wait_for_timeout(400)
    check("...again: Home", a.js("HT_SCREEN") is None and a.js("TAB") == "home")
    tf = a.page.inner_text(".ht-transform")
    check("Home's Transform My Home now slides between his two photos", a.js("!!document.querySelector('.ht-transform .ht-ba')") and "Kitchen Lighting" in tf and "My Projects" in tf)
    check("My Home Projects lists it with its room and money", "Kitchen Lighting" in a.page.inner_text(".ht-projcard") and "Kitchen" in a.page.inner_text(".ht-projcard") and "$300 of $1,200.50" in a.page.inner_text(".ht-projcard"))
    tap(a, ".ht-projcard .ht-pchk")
    check("the check marks it done (with the day)", proj(a, "ps[0].status") == "done" and proj(a, "ps[0].doneOn") == "2026-10-01" and a.js("document.querySelector('.ht-projcard .ht-pchk').getAttribute('aria-pressed')") == "true")
    tap(a, ".ht-projcard .ht-pchk")
    check("...again: back in progress, the done day gone", proj(a, "ps[0].status") == "doing" and proj(a, "'doneOn' in ps[0]") is False)
    a.js("(() => { const p = S.house.projects[0]; p.status = 'idea'; save(); render(); })()"); a.page.wait_for_timeout(100)
    tap(a, ".ht-projcard .ht-pchk"); tap(a, ".ht-projcard .ht-pchk")
    check("an Idea ticked done and un-ticked goes back to Idea (reviewer 12/11)", proj(a, "ps[0].status") == "idea" and proj(a, "'was' in ps[0]") is False and "back to idea" in a.page.inner_text("#toast"))
    a.js("(() => { const p = S.house.projects[0]; p.status = 'doing'; p.was = 'done'; save(); htProjects(); })()")
    check("...a stray 'was' on a project that isn't done is dropped", proj(a, "'was' in ps[0]") is False)
    a.js("(() => { const p = S.house.projects[0]; p.status = 'done'; p.was = '<x>'; htProjects(); save(); render(); })()"); a.page.wait_for_timeout(100)
    tap(a, ".ht-projcard .ht-pchk")
    check("...a junk 'was' un-ticks to In progress", proj(a, "ps[0].status") == "doing")
    tap(a, ".ht-projcard [data-htproj]")
    check("a project row opens that project", title(a) == "Kitchen Lighting" and a.js("HT_SCREEN") == "projects")
    a.page.select_option(f"{f} [name=status]", "done"); a.page.fill(f"{f} [name=spent]", ""); tap(a, f"{f} button[type=submit]")
    check("edit + Save: back to the list, done, spent cleared", a.js("HT_PEDIT") is None and proj(a, "ps[0].status") == "done" and proj(a, "'spent' in ps[0]") is False)
    tap(a, ".ht-card [data-htproj]"); a.page.wait_for_timeout(100)
    tap(a, f"{f} [data-htpdel]")
    check("Remove asks first (one tap changes the button)", "Tap again to remove" in a.page.inner_text(f"{f} [data-htpdel]") and proj(a, "ps.length") == 1)
    ids = a.js("[htProjects()[0].before, htProjects()[0].after]")
    tap(a, f"{f} [data-htpdel]")
    check("...the second tap removes it and its photos", proj(a, "ps.length") == 0 and a.js(f"Promise.all({ids!r}.map(id => htIdb('readonly', s => s.get(id)))).then(r => r.every(x => x === undefined))"))
    a.js("S.house.projects = [{ id: 'pp1', name: 'Deck', status: 'planned', room: S.house.spaces.find(s => s.key === 'backyard').id, added: '2026-09-01' }]; save(); 0")
    sid = a.js("S.house.spaces.find(s => s.key === 'backyard').id")
    a.js(f"S.house.spaces = S.house.spaces.filter(s => s.id !== '{sid}'); save(); 0")
    check("a removed room leaves its projects on Whole home", proj(a, "'room' in ps[0]") is False)
    a.ctx.close()


def test_budget_and_more(b, base):
    print("\n-- Costs & Budget, Money, More, Upkeep presets")
    a = H.home(b, base)
    a.js("""S.house.projects = [{ id: 'q1', name: 'Patio', status: 'doing', budget: 4000, spent: 4500, added: '2026-09-01' },
      { id: 'q2', name: 'Lights', status: 'planned', budget: 600, spent: 100, added: '2026-09-02' }, { id: 'q3', name: 'Paint', status: 'done', budget: 300, spent: 280, added: '2026-08-01' },
      { id: 'q4', name: 'Ideas only', status: 'idea', added: '2026-09-03' }];
      S.bills = [{ id: 'b1', name: 'Mortgage', amount: 1450, day: 5 }, { id: 'b2', name: 'Electric', amount: 132.5, day: 18 }]; save(); render(); 0""")
    go(a, "budget"); t = cards(a)
    check("stats: bills a month, project budgets, spent", "$1,582.50" in t and "$4,900" in t and "$4,880" in t, t[:300])
    check("together: bills + what's left on open projects (an over-budget one adds nothing)", "Bills each month" in t and "$500" in t and "$2,082.50" in t and "This month's bills + projects left" in t, t)
    bars = a.js("[...document.querySelectorAll('.ht-brow')].map(r => r.querySelector('b').textContent + ':' + r.querySelector('.ht-pbar i').style.width + ':' + r.querySelector('.ht-pbar i').className)")
    check("a bar per project with money, over budget in red, the idea with no money left off", bars == ["Patio:100%:over", "Lights:17%:", "Paint:93%:"], bars)
    check("...'over budget' said in words", "over budget" in t)
    check("the next bills from Bills Due", a.js("document.querySelectorAll('.ht-card .ht-row[data-htgo=bills]').length") == 2 and "Mortgage" in t)
    tap(a, ".ht-more-link[data-htgo=bills]")
    check("Bills Due opens, and back comes back here", title(a) == "Bills Due")
    tap(a, ".ht-back")
    check("...back on Costs & Budget", title(a) == "Costs & Budget")
    tap(a, '.ht-brow[data-htproj="q2"]')
    check("a project bar opens that project", title(a) == "Lights")
    H.back_home(a); a.js("shellGo('money')"); a.page.wait_for_timeout(150)
    check("Money: Costs & Budget first, then Bills Due and Home Value as before", a.js("document.querySelector('#cards .ht-linkcard').dataset.htgo") == "budget" and a.js("!!document.querySelector('#cards [data-card=\"bills\"]')") and a.js("!!document.getElementById('hpvCard')"))
    a.js("shellGo('more')"); a.page.wait_for_timeout(150)
    more = a.js("[...document.querySelectorAll('.ht-more .ht-tile b')].map(x => x.textContent)")
    check("More: Projects, Paint Colors, Costs & Budget and Night Look", all(x in more for x in ("Projects", "Paint Colors", "Costs & Budget", "Night Look", "Classic Look")), more)
    a.js("shellGo('upkeep')"); a.page.wait_for_timeout(150)
    chips = a.js("[...document.querySelectorAll('[data-card=\"home\"] [data-upreset]')].map(x => x.textContent)")
    check("Upkeep offers roof inspection, gutter cleaning and furnace service", all(any(k in c for c in chips) for k in ("Roof inspection", "Gutter cleaning", "Furnace service")), chips)
    check("...the old presets keep their numbers", a.js("UPKEEP_PRESETS.home[0][0]") == "🗑️ Trash day" and a.js("UPKEEP_PRESETS.home[2][0]") == "🌬️ HVAC filter")
    a.page.locator('[data-card="home"] [data-upreset]', has_text="Roof inspection").first.click(); a.page.wait_for_timeout(200)
    check("...tapping one opens the form filled in", a.js("document.querySelector('#qaForm [name=name]').value") == "🏠 Roof inspection")
    a.page.fill("#qaForm [name=last]", "2026-03-01"); a.page.click("#qaForm > .btn:last-child"); a.page.wait_for_timeout(200)
    check("...saved: once a year, next due a year after the last one", a.js("(x => x && upkeepNext(x))(S.upkeep.find(x => /Roof inspection/.test(x.name)))") == "2027-03-01")
    a.ctx.close()


def test_paint(b, base):
    print("\n-- Try Paint Colors: named colors (no brands), a drawn room, saved to a room's notes")
    a = H.home(b, base)
    tap(a, '.ht-transform [data-htgo="paint"]')
    check("Transform -> Try Paint Colors, on the first room", title(a) == "Try Paint Colors" and a.js("document.querySelector('[data-htpaintroom]').selectedOptions[0].textContent").endswith("Living Room"))
    check("16 plain color names", a.js("document.querySelectorAll('.ht-paints button').length") == 16 and "Sage Green" in cards(a))
    tap(a, '.ht-paints [data-htpaint="5"]')
    check("Sage Green on the drawn walls", a.js("document.querySelector('.ht-paintprev rect').getAttribute('fill')") == "#a3b18a" and a.js("document.querySelector('.ht-paints [data-htpaint=\"5\"]').getAttribute('aria-pressed')") == "true")
    lid = a.js("S.house.spaces.find(s => s.key === 'living').id")
    a.js(f"spaceById('{lid}').notes = 'Ceiling is 9 ft'; save(); 0")
    tap(a, ".ht-paintsave")
    check("Save puts a line in the room's notes, after what was there", a.js(f"spaceById('{lid}').notes") == "Ceiling is 9 ft\n🎨 Paint: Sage Green (#a3b18a)")
    check("...it shows as saved, and the button says it's there", "Saved for Living Room".upper() in cards(a).upper() and a.js("document.querySelector('.ht-paintsave').disabled"))
    a.js("(x => { x.disabled = false; x.click(); })(document.querySelector('.ht-paintsave'))"); a.page.wait_for_timeout(150)
    check("...never twice, even if the button is tapped anyway", a.js(f"spaceById('{lid}').notes.split('Sage Green').length") == 2)
    a.page.locator(".ht-paintown input[type=color]").evaluate("(e) => { e.value = '#336699'; e.dispatchEvent(new Event('change', { bubbles: true })); }"); a.page.wait_for_timeout(150)
    tap(a, ".ht-paintsave")
    check("your own color saves as 'My color'", "🎨 Paint: My color (#336699)" in a.js(f"spaceById('{lid}').notes"))
    kid = H.kid(a)
    a.page.select_option("[data-htpaintroom]", kid); a.page.wait_for_timeout(150)
    check("picking another room changes where it saves", a.js("HT_PAINT_ROOM") == kid and "Kitchen" in a.page.inner_text(".ht-paintsave"))
    a.js(f"showSpace('{lid}', 'notes'); 0"); a.page.wait_for_timeout(250)
    check("the room's Notes tab has the colors in its notes box and the color picker under it", "Sage Green" in a.js(f"document.querySelector('textarea[data-hnotes=\"{lid}\"]').value") and a.js("!!document.querySelector('.ht-pane + .ht-paint')"))
    a.page.fill(f'textarea[data-hnotes="{lid}"]', "Ceiling is 9 ft\nNew trim\n🎨 Paint: Sage Green (#a3b18a)\n🎨 Paint: My color (#336699)"); a.page.wait_for_timeout(100)
    tap(a, '.ht-savedc [data-htpaintdel="#336699"]')
    check("taking a color off keeps what was just typed", a.js(f"spaceById('{lid}').notes") == "Ceiling is 9 ft\nNew trim\n🎨 Paint: Sage Green (#a3b18a)" and a.js(f"document.querySelector('textarea[data-hnotes=\"{lid}\"]').value") == "Ceiling is 9 ft\nNew trim\n🎨 Paint: Sage Green (#a3b18a)")
    hid = a.js("S.house.spaces.find(s => s.area === 'systems').id")
    a.js(f"showSpace('{hid}', 'notes'); 0"); a.page.wait_for_timeout(200)
    check("a whole-home system (HVAC, plumbing...) gets no paint colors", not a.js("!!document.querySelector('.ht-paint')"))
    a.ctx.close()


def test_night(b, base):
    print("\n-- The Night look: a pick; the cream look stays the default")
    a = H.home(b, base)
    check("a new phone: the cream look", not a.js("document.body.classList.contains('htn')"))
    a.js("shellGo('more')"); a.page.wait_for_timeout(150); tap(a, H.tile("Night Look", ".ht-more"))
    check("More -> Night Look: navy and gold, kept on this phone, still the new look", a.js("document.body.classList.contains('htn')") and a.js("localStorage.getItem('homehub.look')") == "night" and a.js("htOn()"))
    bc = a.js("getComputedStyle(document.querySelector('.ht-card, .card')).borderTopColor")
    check("...glowing blue edges", bc == "rgb(61, 143, 224)", bc)
    check("...More offers the Day Look back", a.js("!!document.querySelector('.ht-more [data-htgo=\"look:tiles\"]')"))
    a.page.reload(); a.page.wait_for_function("typeof render === 'function'"); a.page.wait_for_timeout(300)
    if a.js("briefOpen()"): a.page.click('[data-brief="go"]')
    check("still Night after a reload", a.js("document.body.classList.contains('htn')"))
    a.js("HT_SCREEN = null; shellGo('more')"); a.page.wait_for_timeout(150); tap(a, H.tile("Day Look", ".ht-more"))
    check("Day Look: cream again", not a.js("document.body.classList.contains('htn')") and a.js("localStorage.getItem('homehub.look')") == "tiles")
    a.page.goto(base + T.HOMEP + "?look=night"); a.page.wait_for_function("typeof render === 'function'"); a.page.wait_for_timeout(300)
    check("?look=night picks it, the address left clean", a.js("document.body.classList.contains('htn')") and "look=" not in a.js("location.href"))
    a.page.goto(base + T.HOMEP + "?look=day"); a.page.wait_for_function("typeof render === 'function'"); a.page.wait_for_timeout(300)
    check("?look=day takes it off", not a.js("document.body.classList.contains('htn')") and a.js("htOn()"))
    a.js("localStorage.setItem('homehub.look', 'night'); render(); shellGo('more')"); a.page.wait_for_timeout(150); tap(a, H.tile("Classic Look", ".ht-more"))
    check("Classic Look still works from Night", not a.js("htOn()") and not a.js("document.body.classList.contains('ht')"))
    a.ctx.close()


def test_junk_erase_play(b, base):
    print("\n-- Junk from a backup, crafted words, Erase, the Play app")
    a = H.home(b, base)
    x = "<img src=x onerror=window.__pwn=1>"
    a.js(f"""S.house.projects = [5, null, {{ id: 'a b', name: 'bad id' }}, {{ id: 'j1', name: '   ' }}, {{ id: 'j2', name: {x!r}, status: 'zz', budget: -5, spent: 'lots', room: 'nope', before: '../x', after: 'abc', note: 7, added: 'soon' }},
      {{ id: 'j2', name: 'Dup' }}, {{ id: 'j3', name: 'Fine', status: 'done', budget: '250', doneOn: 'x' }}]; save(); 0""")
    got = a.js("htProjects()")
    check("junk dropped, odd values cleaned", len(got) == 2 and got[0] == {"id": "j2", "name": x, "status": "planned", "added": "2026-10-01"} and got[1]["budget"] == 250 and got[1]["doneOn"] == "2026-10-01", got)
    a.js("S.house.projects = 'nope'; save(); 0")
    check("projects that aren't a list become an empty list", a.js("htProjects().length") == 0)
    a.js(f"S.house.projects = [{{ id: 'j2', name: {x!r}, note: {x!r}, status: 'doing', budget: 10 }}]; spaceById(S.house.spaces[0].id).notes = '🎨 Paint: {x[:20]} (#123456)'; save(); render(); 0")
    for sc, pe in ((None, None), ("projects", None), ("projects", "j2"), ("budget", None), ("paint", None)):
        if sc: go(a, sc, pe)
        else: H.back_home(a)
        check(f"{sc or 'home'}{' (open)' if pe else ''}: crafted words show as text, nothing runs", a.js("window.__pwn") is None and not a.js("!!document.querySelector('#cards img[onerror]')"))
    check("the Erase list empties Home Hub's photos", a.js("ERASE_DBS.home") == "homehub.photos")
    a.js("S.house.projects = [{ id: 'e1', name: 'E', status: 'doing', added: '2026-10-01' }]; save(); 0")
    go(a, "projects", "e1")
    a.page.set_input_files('.ht-photos input[data-htphoto="before"]', PIC("b.png", (1, 2, 3))); a.page.wait_for_function("htProjects()[0].before"); a.page.wait_for_timeout(200)
    a.js("eraseVault(); 0"); a.page.wait_for_timeout(600)
    check("...after Erase the photo is gone from this phone", a.js("htIdb('readonly', s => s.count())") == 0)
    a.ctx.close()
    a = H.home(b, base, path=T.HOMEP + "?src=play")
    check("the Play app knows it is the Play app", a.js("STORE_MODE") is True)
    a.js("S.house.projects = [{ id: 'q1', name: 'Patio', status: 'doing', budget: 400, spent: 100, added: '2026-09-01' }]; save(); render(); 0")
    seen = [cards(a)]
    for sc, pe in (("projects", None), ("projects", "q1"), ("budget", None), ("paint", None)):
        go(a, sc, pe); seen.append(cards(a))
    hits = [m.group(0) for t in seen for m in SHOP.finditer(t)]
    check("no shop, cart, deal, Pro, price or trial words on Home or the new screens", not hits, hits[:5])
    a.ctx.close()


def test_narrow(b, base):
    print("\n-- Narrow phones and a tablet")
    for w, h in ((320, 640), (360, 740), (820, 1180)):
        a = H.home(b, base, width=w, height=h)
        a.js("S.house.projects = [{ id: 'n1', name: 'A really long project name for the back garden patio and pergola', status: 'doing', budget: 123456.78, spent: 99999.99, added: '2026-09-01' }]; save(); render(); 0")
        wide = []
        for sc, pe in ((None, None), ("projects", None), ("projects", "n1"), ("budget", None), ("paint", None)):
            if sc: go(a, sc, pe)
            else: H.back_home(a)
            a.page.wait_for_timeout(100)
            if a.js("document.documentElement.scrollWidth > window.innerWidth + 1"): wide.append(sc or "home")
        check(f"{w}x{h}: nothing runs off the side", not wide, wide)
        H.back_home(a); a.js("window.scrollTo(0, 0)")
        r = a.js("(() => { const t = document.querySelector('.ht-hero .ht-top'), bs = [...t.querySelectorAll('button')]; return [Math.round(Math.max(...bs.map(x => x.getBoundingClientRect().right))), Math.round(t.querySelector('.ht-brand b').getBoundingClientRect().right), Math.round(bs[0].getBoundingClientRect().left)]; })()")
        check(f"{w}x{h}: the header fits - the name clear of the bell, the buttons on screen", r[0] <= w and r[1] <= r[2], r)
        a.ctx.close()


def main():
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for t in (test_home, test_projects, test_budget_and_more, test_paint, test_night, test_junk_erase_play, test_narrow):
            if len(sys.argv) < 2 or any(x in t.__name__ for x in sys.argv[1:]): t(b, base)
        b.close()
    srv.shutdown()
    errs = [e for e in T.ERRORS if "favicon" not in e and "ERR_" not in e and "Failed to load" not in e]
    check("no page / console errors anywhere", not errs, errs[:6])
    print(f"\n{OK} passed, {FAIL} failed")
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
