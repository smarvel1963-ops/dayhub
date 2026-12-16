"""
SAVE AS: test_senior.py   LOCATION: C:/MarvelApps/dayhub/tests/test_senior.py

SENIOR HUB (app #14, Scott 12/16/2026 "Yes, build it"). The real app, driven like a person would:
  every page and popup at three word sizes on two phones and a computer (nothing cut off, words 18 px or more, buttons 56 px or more, one number
  per button, words on every button, contrast 7 to 1 in all 8 color sets) - plans, reminders, bills, people, papers and their lock, the letter
  reader and the scam check with a made-up AI answer, offline, Back, the number keys, Start over with Undo - and the 100 messages in
  senior_messages.json (50 tricks, 50 ordinary ones).

RUN:   python tests/test_senior.py [look]    (from C:/MarvelApps/dayhub; "look" = only the pages)   Exit 0 = all passed.   SHOTS=<folder> keeps pictures.
"""
import io, json, os, re, sys
from datetime import datetime, timezone
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
from playwright.sync_api import sync_playwright

if "seniorhub" not in T.HUB_IDS: T.HUB_IDS.append("seniorhub")
OK = FAIL = 0
SHOTS = os.environ.get("SHOTS")
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}", flush=True)
    else: FAIL += 1; print(f"  FAIL  {name}  {str(extra)[:600]}", flush=True)

class Senior(T.App):
    """Senior Hub on a phone (touch, the page's own viewport line counts) or a computer."""
    def __init__(self, b, base, width=390, height=844, at="2026-10-01T08:00:00", phone=True, seed=True, more=""):
        self.ctx = b.new_context(viewport={"width": width, "height": height}, timezone_id="America/Chicago", permissions=["notifications"], **(dict(is_mobile=True, has_touch=True, device_scale_factor=2) if phone else {}))
        self.ctx._at = at; T.route(self.ctx); self.relay = []; self.answer = {}
        self.ctx.route("https://script.google.com/**", self.ai); self.page = self.ctx.new_page(); self.web = at + "-05:00"
        self.ctx.route("**/version.json*", lambda r: r.fulfill(json=getattr(self.ctx, "_version", None) or {"version": "0"}, headers={"date": datetime.fromisoformat(self.web).astimezone(timezone.utc).strftime("%a, %d %b %Y %H:%M:%S GMT")}))   # the web's own clock
        self.page.on("pageerror", lambda e: T.ERRORS.append(f"pageerror: {e}"))
        self.page.on("console", lambda m: T.ERRORS.append(f"console: {m.text} {(m.location or {}).get('url', '')}") if "/places/t/sp" not in str(m.location) and (m.type in ("error", "warning") and "Senior Hub" in m.text or m.type == "error" and "favicon" not in m.text and "ERR_INTERNET" not in m.text) else None)
        self.page.clock.install(time=at + "-05:00"); self.base = base; self.page.goto(base + "/../seniorhub/"); self.up()
        if seed: self.js(f"(() => {{ {SEED} {more} SN.page = 'today'; SN.back = []; save(); render(); }})()"); self.page.wait_for_timeout(60)
    def up(self): self.page.wait_for_function("typeof snRender === 'function' && document.querySelector('#snApp h1')")
    def ai(self, r):
        q = json.loads(r.request.post_data or "{}"); self.relay.append(q); a = self.answer.get(q.get("task"))
        r.fulfill(json={"text": json.dumps(a)} if a else {"error": "unknown task"} if a is None else a, headers={"Access-Control-Allow-Origin": "*"})
    def go(self, page, arg=""): self.js(f"snGo({json.dumps(page)}, {json.dumps(arg)})"); self.page.wait_for_timeout(30)
    def text(self): return self.js("[...document.querySelectorAll('#snApp main, #snApp .sn-pop')].map(x => x.innerText).join(' ')").replace("\n", " ")
    def tap(self, words, pop=False): self.page.locator("#snApp " + (".sn-pop " if pop else "main ") + "button", has_text=words).first.click(); self.page.wait_for_timeout(60)
    def fill(self, k, v): self.page.fill(f"#snApp [data-snf='{k}']", v)
    def at(self): return self.js("SN.page + (SN.arg ? ':' + SN.arg : '')")
    def reopen(self): self.page.reload(); self.up()
    def clock(self, at, web=True): self.page.clock.set_fixed_time(at + "-05:00"); self.web = at + "-05:00" if web else self.web
    def toast(self): return self.js("document.getElementById('toast').innerText")

PIC = "data:image/jpeg;base64," + "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA="
SEED = """S.name = 'Ruth'; const D = sn(); D.set.hi = true; SN_IMG.pic1 = '%s'; SN_IMG.pic2 = SN_IMG.pic1; snIdb('readwrite', s => { s.put(SN_IMG.pic1, 'pic1'); s.put(SN_IMG.pic1, 'pic2'); });
D.people.push({ id: 'p1', n: 'Karen', rel: 'Daughter', tel: '5015550142', main: true }, { id: 'p2', n: 'Tom', rel: 'Son', tel: '501 555 0177' }, { id: 'p3', n: 'Linda next door', rel: 'Neighbor', tel: '' });
S.events.push({ id: 'e1', day: '2026-10-01', time: '10:00', title: 'Hair appointment', where: 'Main Street Salon', who: 'Karen', tel: '5015550188', rep: 'none' }, { id: 'e2', day: '2026-09-24', time: '19:00', title: 'Take out the trash cans', where: '', rep: 'weekly' }, { id: 'e3', day: '2026-10-02', time: '12:00', title: 'Lunch with Linda', where: '', rep: 'none' });
D.bills.push({ id: 'b1', who: 'City Water', amt: 41.5, was: 38.2, due: '2026-10-05', rep: 'monthly', dom: 5, tel: '5015550100', ph: 'pic2', log: [] }, { id: 'b2', who: 'Electric', amt: 84.1, due: '2026-10-12', rep: 'monthly', dom: 12, log: [] }, { id: 'b3', who: 'Property taxes', amt: 612, due: '2026-11-15', rep: '', log: [] }, { id: 'b4', who: 'Phone', amt: 35, due: '2026-11-01', rep: 'monthly', dom: 1, log: [{ on: '2026-10-01', amt: 35, due: '2026-10-01' }] });
D.letters.push({ id: 'l1', at: 1, day: '2026-09-30', who: 'City Water. Your water company.', says: 'Your water bill went up this month. You used a little more water than last month.', want: 'Pay $41.50 by October 5.', by: '2026-10-05', amt: 41.5, unsure: 'The page number at the bottom is cut off.', ph: ['pic1'], scam: '', why: [], do: '' }, { id: 'l2', at: 2, day: '2026-09-28', who: 'National Prize Center.', says: 'It says you won a prize and must send a fee.', want: 'Send $200 in gift cards.', by: '', amt: 200, unsure: '', ph: [], scam: 'stop', why: ['Nobody honest asks for gift cards.'], do: 'Do not pay.' });
D.checks.push({ id: 'c1', at: 1, v: 'stop', text: 'Grandma it is me, I am in jail. Send gift cards.', why: ['Nobody honest asks for gift cards.', 'They want it kept secret.'], do: 'Hang up. Call that person yourself.', src: 'message' }, { id: 'c2', at: 2, v: 'care', text: 'Your parcel is waiting', why: ['I can not tell if it is real.'], do: 'Do not touch the link.', src: 'message' }, { id: 'c3', at: 3, v: 'fine', text: 'See you at church on Sunday', why: ['It does not ask for anything.'], do: '', src: 'message' });
D.papers.push({ id: 'd1', f: 'car', t: 'Car title', where: 'In the blue box in the hall closet', ph: 'pic1', day: '2026-09-20' }, { id: 'd2', f: 'house', t: 'House deed', where: '', ph: '', day: '2026-09-20' });
D.act.push({ at: Date.now() - 3600000, t: 'You paid Phone, $35.00.' }, { at: Date.now() - 864e5, t: 'You called Karen.' }); D.card = { n: 'Ruth Example', addr: '12 Oak Street, Conway', note: 'The key is with Linda next door.' }; S.city = '72032';
SN.spots = [{ id: 'sp1', n: 'Petit Jean State Park', k: 'park', t: 'Morrilton', st: 'AR', mi: 22, w: 'Easy overlooks you can reach by car.', site: 'https://www.arkansasstateparks.com/', ll: [35, -92], ph: { by: 'Someone', lic: 'CC BY 2.0' } }, { id: 'sp2', n: 'Test Diner', k: 'town', eat: 'Southern', t: 'Conway', st: 'AR', mi: 3, w: 'Plate lunches.', ll: [35, -92] }];
""" % PIC

PAGES = [("welcome", ""), ("welcome-size", ""), ("welcome-helper", ""), ("today", ""), ("my-day", ""), ("add", ""), ("add-time", ""), ("add-more", ""), ("plan", "e1|2026-10-01"), ("plan", "e2|2026-10-01"), ("people", ""), ("person", "p1"), ("person", "p3"), ("person-edit", "p1"), ("person-edit", ""),
    ("letter-photo", ""), ("letter", "l1"), ("letter", "l2"), ("see", "pic1"), ("letters", ""), ("scam-ask", ""), ("scam-tell", ""), ("scam-call", ""), ("scam", "c1"), ("scam", "c2"), ("scam", "c3"), ("scam-paid", ""), ("tricks", ""), ("trick", "family"),
    ("bills", ""), ("bill", "b1"), ("bill", "b4"), ("bill-edit", ""), ("calc", ""), ("papers", ""), ("folder", "car"), ("folder", "cards"), ("paper", "d1"), ("paper", "d2"), ("paper-edit", "d1"), ("help", ""), ("near", ""), ("card", ""), ("card-edit", ""), ("helper", ""), ("helper-view", ""), ("activity", ""),
    ("new", ""), ("send-app", ""), ("my-settings", ""), ("fun", ""), ("eat", ""), ("spot", "sp1"), ("savings", "")]
POPS = [("call", "p1"), ("call", "p3"), ("dial", "18006771116|the Eldercare Locator"), ("reading", ""), ("checking", ""), ("cantread:blurry", ""), ("cantread:off", ""), ("cantread:noai", ""), ("cantread:busy", ""), ("cantread:limit", ""), ("often", "l1"), ("papertel", "b1"), ("sure", "e1"), ("cantpic", ""), ("due", ""), ("listen", ""), ("heard", "Buy bird seed"), ("show", "letter:l1"), ("show:ask", "paper:d1"),
    ("send", "dayhub"), ("skip", "e2|2026-10-01"), ("off", "e1|2026-10-01"), ("person", "p1"), ("letter", "l1"), ("paper", "d1"), ("bill", "b1"), ("nomain", ""), ("erase", ""), ("setlock", ""), ("unlock", ""), ("ai", "")]

# What has to hold on every page. px = real size on the screen (Bigger and Biggest lay the page out narrower, the phone scales it up).
MEASURE = r"""o => { const W = innerWidth, bad = [], see = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const root = document.querySelector('#snApp .sn-pop') || document.querySelector('#snApp main'), all = [...root.querySelectorAll('*')].filter(e => !e.closest('svg') && !e.closest('.sn-sheetpic') && see(e)), nm = e => (e.className || e.tagName).toString().slice(0, 30) + ' "' + (e.innerText || '').replace(/\s+/g, ' ').slice(0, 30) + '"';
  if (document.documentElement.scrollWidth > W + 1) bad.push('page is ' + document.documentElement.scrollWidth + ' wide, the phone ' + W);
  for (const e of all) { const r = e.getBoundingClientRect(); if ((r.right > W + 1 || r.left < -1) && !e.closest('.sn-full')) bad.push('off the side: ' + nm(e)); if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && !/INPUT|TEXTAREA|IMG/.test(e.tagName) && !e.matches('.sn-full, i, em') && getComputedStyle(e).display !== 'inline') bad.push('too wide for its box: ' + nm(e));
    const own = [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()); if (own) { const f = parseFloat(getComputedStyle(e).fontSize); if (f < 18) bad.push('small words ' + f + ': ' + nm(e)); } }
  const B = all.filter(e => e.matches('button, a, input:not([type=file]), textarea')); for (const b of B) { const r = b.getBoundingClientRect(); if (r.height < (b.matches('input, textarea') ? 48 : 56) - .6) bad.push('low button ' + Math.round(r.height) + ': ' + nm(b)); if (!(b.innerText || b.getAttribute('aria-label') || b.labels && b.labels.length)) bad.push('no words: ' + nm(b)); }
  const N = B.map(b => b.querySelector('i')).filter(i => i && /^\d+$/.test(i.textContent.trim()) && !i.closest('.sn-sheetpic')).map(i => i.textContent.trim()), twice = N.filter((x, i) => N.indexOf(x) !== i); if (twice.length) bad.push('a number twice: ' + twice);
  if (!root.matches('.sn-pop')) { const h = root.querySelectorAll('h1'); if (h.length !== 1) bad.push(h.length + ' titles'); if (!o.home && !root.querySelector('[data-sngo="back"]')) bad.push('no Back'); }
  const T = root.innerText; if (/undefined|NaN|\[object|null\b|—|Invalid/.test(T)) bad.push('odd words: ' + T.match(/.{0,20}(undefined|NaN|\[object|null\b|—|Invalid).{0,20}/)[0]);
  if (o.color) { const L = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, rgb = s => (s.match(/[\d.]+/g) || []).map(Number), bg = e => { while (e) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length === 3 || c[3] > .95) return c.slice(0, 3); e = e.parentElement; } return [255, 255, 255]; };
    for (const e of all) if ([...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && !e.closest('.sn-spin')) { const a = L(rgb(getComputedStyle(e).color).slice(0, 3)), b = L(bg(e)), c = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); if (c < 7) bad.push('contrast ' + c.toFixed(1) + ': ' + nm(e)); } }
  return [...new Set(bad)].slice(0, 6); }"""

def pages(b, base):
    print("\n[every page]")
    sizes = [("phone", 390, 844, ""), ("small phone", 360, 720, ""), ("bigger words", 390, 844, "big"), ("biggest words", 360, 720, "max"), ("computer", 1280, 800, "pc")]
    for name, w, h, k in sizes:
        a = Senior(b, base, width=w, height=h, phone=k != "pc")
        if k in ("big", "max"): a.js(f"textSizeSet('{k}')"); a.page.wait_for_timeout(300); check(f"{name}: the page is laid out narrower, so everything is larger", a.js("innerWidth") < w - 40, a.js("innerWidth"))
        n = 0; off = []
        for i, (p, arg) in enumerate(PAGES):
            if p.startswith("welcome"): a.js("sn().set.hi = false")
            if p == "add-time": a.js("SN.draft = { id: '', title: 'Call the plumber', day: '2026-10-02', time: '10:00', rep: '', where: '', who: '', tel: '' }")
            if p in ("add-more", "person-edit", "paper-edit", "card-edit", "bill-edit"): a.js("SN.f = {}")
            if p == "person-edit" and arg: a.js("SN_ACT.editperson('p1')")
            if p == "paper-edit": a.js("SN_ACT.editpaper('d1')")
            if p == "card-edit": a.js("SN_ACT.editcard()")
            if p == "send-app": a.page.wait_for_function("window.appSend")
            a.go(p, arg); a.page.wait_for_timeout(40); got = a.at().split(":")[0]; bad = a.js(MEASURE, {"home": p in ("today", "welcome"), "color": k == ""})
            if got != p: bad = [f"opened {got}"] + bad
            if bad: off.append(f"{p} {arg}: {bad}")
            else: n += 1
            if SHOTS and k in ("", "max", "pc"): a.page.screenshot(path=f"{SHOTS}/{name.replace(' ', '_')}_{i:02d}_{p}.png", full_page=True)
            if p.startswith("welcome"): a.js("sn().set.hi = true")
        check(f"{name} ({w} wide): all {len(PAGES)} pages are clean", not off, f"{n} clean. " + " | ".join(off)); n = 0; off = []; a.go("today")
        for i, (p, v) in enumerate(POPS):
            q, _, how = p.partition(":"); a.js(f"SN.why = '{how}'; SN.due = {{ title: 'Time to get ready', body: 'Hair appointment, 10:00, with Karen.' }}; if ('{q}' === 'unlock') sn().lock = {{ salt: 'x', h: 'y' }}; snPop('{q}', {{ v: {json.dumps(v)}, to: '{'p1' if p == 'show' else ''}' }})")
            a.page.wait_for_timeout(40); bad = a.js(MEASURE, {"home": 1, "color": k == ""})
            if bad: off.append(f"{p} {v}: {bad}")
            else: n += 1
            if SHOTS and k in ("", "max"): a.page.screenshot(path=f"{SHOTS}/{name.replace(' ', '_')}_pop_{i:02d}_{q}.png")
            a.js("sn().lock = null; snPop(null)")
        check(f"{name}: all {len(POPS)} popups are clean", not off, f"{n} clean. " + " | ".join(off)); a.close()
    a = Senior(b, base); off = []
    for c in ("sky", "garden", "coastal", "heritage"):
        for dark in (False, True):
            a.js(f"sn().set.color = '{c}'; sn().set.dark = {str(dark).lower()}; snRender(true)")
            for p, arg in (("today", ""), ("letter", "l1"), ("scam", "c1"), ("scam", "c2"), ("scam", "c3"), ("bills", ""), ("help", ""), ("my-settings", ""), ("papers", ""), ("person-edit", "")):
                a.go(p, arg); bad = a.js(MEASURE, {"home": p == "today", "color": True})
                if bad: off.append(f"{c}{' dark' if dark else ''} {p}: {bad}")
            if SHOTS: a.go("today"); a.page.screenshot(path=f"{SHOTS}/color_{c}{'_dark' if dark else ''}.png")
    check("all 4 colors, light and dark: every word at 7 to 1 or better", not off, " | ".join(off)); a.close()

def days(b, base):
    print("\n[the first open]"); a = Senior(b, base, seed=False)
    check("a new phone starts with the welcome, no tour and no other popup", a.at() == "welcome" and not a.js("!!document.querySelector('.sheet:not(.hidden), dialog[open], #tourSheet')"), a.at())
    a.fill("name", "Ruth"); a.tap("Next"); check("it keeps the name", a.js("S.name") == "Ruth" and a.at() == "welcome-size"); a.tap("Bigger"); check("Bigger is one touch", a.js("textSize()") == "big"); a.tap("Like this"); a.tap("Next"); a.tap("Yes, add someone")
    a.fill("pn", "Karen"); a.fill("ptel", "(501) 555-0142"); a.fill("prel", "Daughter"); a.tap("Save"); check("the helper is there, with what is shared in plain sight", a.at() == "helper" and "What I share with Karen" in a.text() and a.js("snMain().n") == "Karen", a.text()[:200])
    a.reopen(); check("opened again: Today, with the name", a.at() == "today" and "Good morning, Ruth" in a.text(), a.text()[:120]); check("an empty day says so", "Nothing planned today" in a.text()); a.close()

    print("\n[plans and reminders]"); a = Senior(b, base); t = a.text()
    check("Today: the next thing, who comes and when to leave", "10:00 Hair appointment" in t and "With Karen. Leave at 9:30." in t, t[:260]); check("...and one thing to tick off under it", "Take out the trash cans" in t)
    a.tap("Done"); check("Done: it says so and offers Undo", "Done" in a.page.inner_text("#snApp .sn-need") and "Undo" in a.page.inner_text("#snApp .sn-need"), a.page.inner_text("#snApp .sn-need")); a.tap("Undo"); check("Undo puts it back", a.js("Object.keys(sn().done).length") == 0)
    a.tap("My day"); a.tap("Add something"); a.fill("what", "Remind me to call the plumber Friday at ten"); a.page.wait_for_timeout(60); check("it hears the day and the time", "Tomorrow at 10:00 AM" in a.page.inner_text("#snWhen"), a.page.inner_text("#snWhen"))
    a.page.click("#snWhen button"); check("the time page shows it all", "Call the plumber" in a.text() and "Friday, October 2" in a.text() and "10:00 AM" in a.text(), a.text()[:200]); a.tap("Later"); a.tap("Every week"); a.tap("Save it")
    e = a.js("S.events.find(e => /plumber/.test(e.title))"); check("saved: Friday 10:30, every week", e and (e["day"], e["time"], e["rep"]) == ("2026-10-02", "10:30", "weekly"), e); check("My day has it under Tomorrow", re.search(r"Tomorrow.*Call the plumber", a.text()) is not None, a.text()[:300])
    R = a.js("snReminders().map(r => [r.key, new Date(r.at).toTimeString().slice(0, 5), r.title, r.body])"); r = {x[0]: x for x in R}
    check("a plan away from home rings an hour before", r.get("sn:ee1:2026-10-0110:00", ["", ""])[1] == "09:00", R); check("a plan at home rings half an hour before", any(x[0].startswith("sn:ee3") and x[1] == "11:30" for x in R), R); check("a bill rings the day before, at 9", a.js("(() => { const b = sn().bills[0], was = b.due; b.due = '2026-10-02'; const r = snReminders().find(x => x.key === 'snb:b1:2026-10-01'); b.due = was; return !!r && new Date(r.at).getHours() === 9 && r.body === 'City Water, $41.50. Pay by tomorrow.'; })()"))
    a.clock("2026-10-01T09:00:30"); a.js("checkReminders()"); a.page.wait_for_timeout(80); check("at 9:00 the reminder comes up big", "Time to get ready" in a.text() and "Hair appointment" in a.text(), a.text()[-200:]); a.tap("Tell me again", pop=True); check("...again in 10 minutes", "9:10 AM" in a.toast(), a.toast())
    check("quiet hours: nothing between 9 at night and 7", a.js("[snQuiet(atMs(today(), '22:00'), 9e15), snQuiet(atMs(today(), '05:00'), 9e15)].map(x => new Date(x).getHours()).join()") == "7,7"); check("...but a 6:30 start still rings", a.js("new Date(snQuiet(atMs(today(), '05:30'), atMs(today(), '06:30'))).getHours()") == 5)
    a.go("plan", "e2|2026-10-01"); a.tap("Take it off"); check("a weekly one asks: only this time, or never again", "Only this time" in a.text() and "Never again" in a.text()); a.tap("Only this time", pop=True); check("off today, still there next week", a.js("!occursOn(S.events.find(e => e.id === 'e2'), '2026-10-01') && occursOn(S.events.find(e => e.id === 'e2'), '2026-10-08')"))
    a.page.click("#toast [data-undo]"); a.page.wait_for_timeout(80); check("Undo brings it back", a.js("occursOn(S.events.find(e => e.id === 'e2'), '2026-10-01')")); a.close()

def money(b, base):
    print("\n[bills]"); a = Senior(b, base); a.go("bills"); t = a.text()
    check("what is left this month, added up", "$125.60" in t and "2 bills left" in t and "1 is paid" in t, t[:200]); check("the far one is under Later", re.search(r"Later.*Property taxes", t) is not None, t)
    a.go("bill", "b1"); check("it says what changed", "$3.30 more than last time." in a.text(), a.text()[:200]); a.tap("I paid it"); b1 = a.js("snBy('bills', 'b1')"); check("paid: it comes back next month, on the 5th", b1["due"] == "2026-11-05" and b1["log"][-1]["amt"] == 41.5, b1); check("...and is ticked this month", "Paid October 1" in a.text(), a.text()[:300])
    a.go("bill", "b1"); a.tap("Not paid after all"); check("taken back: due October 5 again", a.js("snBy('bills', 'b1').due") == "2026-10-05" and a.js("snBy('bills', 'b1').log.length") == 0)
    check("the 31st: February 28, then March 31", a.js("[snNextDue('2027-01-31', 31, 'monthly'), snNextDue('2027-02-28', 31, 'monthly'), snNextDue('2026-12-15', 15, 'monthly')].join()") == "2027-02-28,2027-03-31,2027-01-15")
    a.go("bill", "b3"); a.tap("I paid it"); check("a one-time bill is done for good", a.js("snBy('bills', 'b3').off") is True); a.go("bills"); a.tap("Type a bill"); a.fill("bwho", "Gas company"); a.fill("bamt", "$62.40"); a.fill("bdue", "2026-10-20"); a.tap("Save it"); check("typed by hand", a.js("sn().bills.some(b => b.who === 'Gas company' && b.amt === 62.4 && b.rep === 'monthly')"), a.js("sn().bills.slice(-1)"))
    a.go("calc"); [a.page.click(f"#snApp [data-num='{k}']") for k in ["4", "1", ".", "5", "+", "8", "4", ".", "1", "="]]; check("the calculator: 41.5 + 84.1 = 125.6", a.page.inner_text("#snSum") == "125.6", a.page.inner_text("#snSum")); a.page.click("[data-num='÷']"); a.page.click("[data-num='0']"); a.page.click("[data-num='=']"); check("...divided by nothing: it says so", "Can" in a.page.inner_text("#snSum")); a.close()

    print("\n[people, sending, papers]"); a = Senior(b, base); a.tap("Call my people"); a.tap("Karen"); a.tap("Call Karen"); check("it asks first and shows the number", "Call Karen?" in a.text() and "(501) 555-0142" in a.text()); check("the number dialed is the one shown", "dial:5015550142|Karen" in a.js("document.querySelector('.sn-pop [data-snact^=dial]').dataset.snact")); a.tap("No, go back", pop=True)
    a.tap("Change"); a.fill("pn", "Karen Jones"); a.tap("Save"); check("a name can be changed", a.js("snBy('people', 'p1').n") == "Karen Jones"); a.go("person-edit", "p1"); a.js("SN_ACT.editperson('p1')"); a.tap("Take off my list"); a.tap("Yes, take off", pop=True); check("taken off the list", a.js("sn().people.length") == 2); a.page.click("#toast [data-undo]"); a.page.wait_for_timeout(80); check("Undo brings the person back", a.js("sn().people.length") == 3)
    s = a.js("snShareText()"); check("what goes to the helper: the day and bills, never letters or papers", "Hair appointment 10:00" in s and "City Water by October 5" in s and "Car title" not in s and "Ruth" in s, s); a.go("helper"); a.tap("My bills"); check("a switch takes the bills out", "City Water" not in a.js("snShareText()")); a.tap("Send it to Karen"); check("it shows the words before they go", "Send this to Karen" in a.text() and "Hair appointment" in a.text()); check("...as her own text message", a.js("snSms('5015550142', 'hi there')") == "sms:5015550142?body=hi%20there"); a.js("snPop(null)")
    a.go("my-settings"); a.tap("Lock my papers"); [a.page.keyboard.press(k) for k in "1234"]; a.page.wait_for_timeout(80); check("the lock asks for the 4 numbers twice", "Type them once more" in a.text(), a.text()[-160:]); [a.page.keyboard.press(k) for k in "1234"]; a.page.wait_for_timeout(150)
    check("the code itself is never kept", a.js("!!sn().lock && !JSON.stringify(S).includes('1234')")); a.reopen(); a.go("papers"); check("opened again: locked", "Type your 4 numbers" in a.text() and "Car title" not in a.text()); a.go("letters"); check("the kept letters too", "Type your 4 numbers" in a.text()); a.go("papers")
    [a.page.keyboard.press(k) for k in "9999"]; a.page.wait_for_timeout(120); check("wrong numbers stay out", "That is not it" in a.text()); [a.page.keyboard.press(k) for k in "1234"]; a.page.wait_for_timeout(150); check("the right ones open it", "House" in a.text() and "Letters I kept" in a.text(), a.text()[:160])
    a.reopen(); a.go("papers"); a.tap("I forgot my numbers"); a.page.wait_for_timeout(120); check("forgotten: it opens tomorrow", "It will open tomorrow" in a.text(), a.text()[-120:]); a.go("today"); check("...and Today says so until then", "Somebody asked to open your papers" in a.text()); a.clock("2026-10-02T08:05:00", web=False); a.go("papers"); a.tap("Open it now"); a.page.wait_for_timeout(120); check("putting the phone's clock a day ahead doesn't open it", a.js("!!sn().lock") and "Not yet" in a.toast(), a.toast()); a.clock("2026-10-02T08:05:00"); a.tap("Open it now"); a.page.wait_for_timeout(120); check("a day later it opens", a.js("sn().lock === null") and "Letters I kept" in a.text(), a.text()[:200])
    a.go("folder", "house"); a.tap("Write down where one is"); a.fill("pt", "Spare key"); a.fill("pwhere", "Under the blue pot"); a.tap("Save it"); check("a note without a picture", a.js("sn().papers.some(p => p.t === 'Spare key' && p.f === 'house' && !p.ph)")); a.go("paper", "d1"); a.tap("Throw it away"); a.tap("Yes, throw it away", pop=True); a.page.wait_for_timeout(80); check("thrown away", a.js("sn().papers.every(p => p.id !== 'd1')")); a.close()

def picture():
    from PIL import Image
    f = io.BytesIO(); Image.new("RGB", (900, 1200), "#ffffff").save(f, "PNG"); return {"name": "letter.png", "mimeType": "image/png", "buffer": f.getvalue()}

def letters(b, base):
    print("\n[read my letter]"); a = Senior(b, base); a.go("letter-photo")
    def use(words):
        with a.page.expect_file_chooser() as c: a.tap(words)
        c.value.set_files(picture()); a.page.wait_for_timeout(500)
    use("Use a picture I have"); check("no AI helper on this phone: it says so and offers to keep the picture", "The letter reader is off" in a.text() and "Keep the picture" in a.text() and not a.relay, a.text()[-240:]); a.tap("Keep the picture", pop=True); a.fill("pt", "Letter from the county"); a.tap("Save it"); check("kept with the papers", a.js("sn().papers.some(p => p.t === 'Letter from the county' && p.ph)"))
    a.js(AI_ON); on = a.js("aiOn()")
    check("(the AI helper is switched on for the test)", on)
    a.answer["sread"] = {"who": "County Tax Office. Your county.", "says": "Your property tax is ready to pay. You can pay it in two parts.", "want": "Pay $306.00 by October 15.", "by": "2026-10-15", "amount": 306, "tel": "501-555-0190", "unsure": "I could not read the account line.", "scam": "", "scamwhy": "", "blurry": False}
    a.go("letter-photo"); use("Use a picture I have"); t = a.text(); check("the letter, in plain words", "County Tax Office" in t and "Pay $306.00 by October 15." in t and "Not sure" in t and "Check the paper before you pay or sign" in t, t[:300]); q = a.relay[-1]; check("only the picture and today's date were sent", q["task"] == "sread" and len(q["images"]) == 1 and "Ruth" not in json.dumps({k: v for k, v in q.items() if k not in ("images", "image")}), {k: str(v)[:60] for k, v in q.items()})
    a.tap("Remind me"); check("a reminder the day before, at 9", a.js("sn().again.some(x => new Date(x.at).toString().includes('Oct 14 2026 09:00'))"), a.js("sn().again")); a.tap("Put it in my bills"); check("it asks if the bill comes every month", "Does this bill come every month?" in a.text(), a.text()[-200:]); a.tap("No, just this once", pop=True); b1 = a.js("sn().bills.find(b => b.who === 'County Tax Office')"); check("into the bills, with the day, the amount and the paper, once", b1 and b1["amt"] == 306 and b1["due"] == "2026-10-15" and b1["rep"] == "" and bool(b1["ph"]), b1)
    a.tap("Call them"); check("a number that came off a letter says so before it dials", "came off the paper" in a.text(), a.text()[-260:]); a.js("snPop(null)"); a.page.click("#toast [data-undo]"); a.page.wait_for_timeout(100); check("Undo takes the bill out again", a.js("!sn().bills.some(b => b.who === 'County Tax Office')"))
    a.js("Object.assign(snBy('letters', 'l1'), { amt: 55, by: '2026-10-09', tel: '5015559999' })"); a.go("letter", "l1"); a.tap("Put it in my bills"); b1 = a.js("snBy('bills', 'b1')"); check("a bill that is already there: the new amount and day, never another phone number", (b1["amt"], b1["was"], b1["due"], b1["tel"]) == (55, 41.5, "2026-10-09", "5015550100"), b1); a.page.click("#toast [data-undo]"); a.page.wait_for_timeout(100); check("...and Undo puts the old one back", a.js("snBy('bills', 'b1').amt") == 41.5)
    a.answer["sread"] = {"who": "Prize Center", "says": "You won a prize. Send the fee with gift cards today.", "want": "Buy $200 in gift cards.", "by": "", "amount": 200, "tel": "", "unsure": "", "scam": "", "scamwhy": "", "blurry": False}
    a.go("letter-photo"); use("Use a picture I have"); t = a.text(); check("a trick letter: STOP on top, even when the AI said nothing about it", "Stop. This looks like a scam." in t and "Put it in my bills" not in t and "Remind me" not in t and "Call one of my people" in t, t[:400]); check("...the helper hears it too, and it is read out loud", a.js("snBody('letter:' + SN.arg).includes('STOP, it looks like a scam')") and a.js("snReadOut()").startswith("Stop. This looks like a scam."), a.js("[snBody('letter:' + SN.arg), snReadOut()]"))
    a.answer["sread"] = {"blurry": True}; a.go("letter-photo"); use("Use a picture I have"); check("a blurry picture: it says so, and how to hold the phone", "a little blurry" in a.text() and "Ask Karen to read it" in a.text()); a.js("snPop(null)"); a.answer["sread"] = None; a.go("letter-photo"); use("Use a picture I have"); check("the reader isn't there yet: nothing is lost, the picture can be kept", "Keep the picture" in a.text(), a.text()[-200:]); a.js("snPop(null)")
    n = len(a.relay); a.ctx.set_offline(True); a.page.wait_for_timeout(60); a.go("letter-photo"); use("Use a picture I have"); check("no internet: it says so and keeps the picture", "No internet right now" in a.text() and len(a.relay) == n); a.js("snPop(null)"); a.go("today"); check("...and Today says what still works", "No internet right now" in a.text()); a.ctx.set_offline(False)
    a.go("letter", "l1"); a.tap("Throw it away"); a.tap("Yes, throw it away", pop=True); a.page.wait_for_timeout(150); check("thrown away with its picture... kept, because a paper still uses it", a.js("sn().letters.every(l => l.id !== 'l1')")); a.close()

    print("\n[real letters are not tricks]"); a = Senior(b, base); r = a.js("l => l.map(t => snLetterTricks(t))", REAL); check(f"{len(REAL)} real letters (a court, a tax office, a parking ticket, Medicare...): none is called a trick", not any(x["v"] for x in r), [(REAL[i][:60], x["hits"]) for i, x in enumerate(r) if x["v"]])
    r = a.js("l => l.map(t => snLetterTricks(t).v)", FAKE); check(f"{len(FAKE)} trick letters: every one says stop", all(v == "stop" for v in r), [(FAKE[i][:60], v) for i, v in enumerate(r) if v != "stop"])
    a.js(AI_ON); a.answer["sread"] = {"error": "your daily AI limit is used up — try again tomorrow"}; a.go("letter-photo"); use2(a); check("used up for today is not 'try again in a minute'", "That is all for today" in a.text() and "tomorrow" in a.text() and "minute" not in a.text(), a.text()[-260:]); a.js("snPop(null)")
    a.answer["sread"] = {"who": "County Court. Jury office.", "says": "You are called for jury duty. If you do not answer, the court can fine you.", "want": "Call the court by October 8.", "by": "2026-10-08", "amount": 0, "tel": "", "unsure": "", "scam": "", "scamwhy": "", "blurry": False}; a.go("letter-photo"); use2(a); t = a.text(); check("a jury letter: plain words, no scam warning", "jury duty" in t and "scam" not in t.lower() and "Be careful" not in t, t[:300])
    a.answer["sread"] = {"who": "County Court. Jury office.", "says": "Page two. It looks odd.", "want": "Send gift cards.", "by": "", "amount": 0, "tel": "", "unsure": "", "scam": "stop", "scamwhy": "A court never asks for gift cards.", "blurry": False}; use2(a, "There is another page"); check("a second page can make it worse", "Stop. This looks like a scam." in a.text(), a.text()[:200])
    a.answer["sread"] = {"who": "County Court. Jury office.", "says": "Page three is a map.", "want": "Nothing.", "by": "", "amount": 0, "tel": "", "unsure": "", "scam": "", "scamwhy": "", "blurry": False}; use2(a, "There is another page"); check("...and a third one never makes it better", "Stop. This looks like a scam." in a.text(), a.text()[:200]); a.close()

    print("\n[is this a scam?]"); a = Senior(b, base); m = json.load(io.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "senior_messages.json"), encoding="utf8")); bad, good = m["scam"], m["normal"]
    r = a.js("l => l.map(t => snTricks(t).v)", bad); check(f"{len(bad)} tricks: every one is caught", all(r) and r.count("stop") >= 45, [bad[i] for i, v in enumerate(r) if not v]); r = a.js("l => l.map(t => snTricks(t).v)", good); check(f"{len(good)} ordinary messages: none is called a scam", "stop" not in r and r.count("care") <= 3, [good[i] for i, v in enumerate(r) if v])
    a.go("scam-tell"); a.fill("msg", "Hi Grandma, it's me. I'm in jail, please buy gift cards and don't tell Mom."); a.tap("Check it"); t = a.text(); check("...and it says so out loud first", "Stop. This looks like a scam." in a.js("snReadOut()")); check("the answer is there at once, without the AI", "Stop. This looks like a scam." in t and "Why" in t and "Call my family now" in t and not a.relay, t[:300])
    a.go("scam-tell"); a.fill("msg", "Hello, this is Bill from the garden club."); a.tap("Check it"); check("nothing found and no AI: it never says normal", "Be careful. I can’t be sure." in a.text(), a.text()[:200]); a.js(AI_ON)
    a.answer["sscam"] = {"v": "fine", "why": ["It asks for nothing."], "do": "", "text": ""}; a.go("scam-tell"); a.fill("msg", "Hello, this is Bill from the garden club."); a.tap("Check it"); a.page.wait_for_timeout(200); t = a.text(); check("the AI finds nothing either: normal, and still what to do about money", "This looks normal." in t and "If it ever asks for money, call them on the number you already have." in t, t[:300])
    a.go("scam-tell"); a.fill("msg", "Your parcel is waiting, confirm your address here http://usps-help.example"); a.tap("Check it"); a.page.wait_for_timeout(200); check("the AI can never make the phone's own answer softer", "This looks normal." not in a.text(), a.text()[:200])
    a.answer["sscam"] = {"v": "stop", "why": ["It wants your password."], "do": "Delete it.", "text": ""}; a.go("scam-tell"); a.fill("msg", "Hello, this is Bill from the garden club."); a.tap("Check it"); a.page.wait_for_timeout(200); check("...only more careful", "Stop. This looks like a scam." in a.text())
    a.go("scam-call"); a.tap("Gift cards, cash"); check("somebody called: the answer in one touch", "Stop. This looks like a scam." in a.text() and "Buy or send" not in a.text(), a.text()[:200]); a.go("scam-ask"); a.tap("Something popped up"); check("a pop-up with a number: turn it off", "Turn the computer or phone off" in a.text(), a.text()[:300]); a.go("scam-call"); a.tap("my bank"); check("a bank call: careful, call the number on the card", "Be careful" in a.text() and "back of your card" in a.text()); a.close()

# How a phone gets the AI helper on (ui.js aiPass): the test's own made-up passphrase.
AI_ON = "localStorage.setItem(AI_KEY, 'test-only-passphrase-x7')"

REAL = ["County Circuit Court. Jury summons. You are summoned for jury duty on October 20. Failure to appear may result in a fine or a warrant for your arrest. Call the jury office by October 8.",
    "County Tax Collector. Your property tax of $612.40 is due October 15. Pay by check or money order to the Collector. A penalty is added after that day.",
    "City Police Department. Parking citation. Pay $25 within 14 days or ask for a hearing. If you do not pay, the fine goes up.",
    "Internal Revenue Service. Notice CP14. You owe $218.00 in unpaid taxes. Pay by November 2 to avoid more interest. You can also ask for a payment plan.",
    "Medicare. This is not a bill. It shows what your account was charged last month. If you see something you did not get, call the number on your Medicare card.",
    "Social Security Administration. Your benefit goes up in January. You do not need to do anything.",
    "First Bank. Your account statement is ready. Your account was charged a $12 fee on September 3.",
    "Electric Company. Final notice. Your service will be shut off on October 12 unless we get $84.10. Call us to set up a plan.",
    "State Treasury. You may have unclaimed property. Send the claim form with a copy of your ID. There is no fee.",
    "Example Insurance Company. Your policy renews on November 1. The price is $96 a month.",
    "Law Office of Example and Example. Your aunt left you an inheritance. Please call our office to sign the papers.",
    "Pension Office. Your payments come by wire transfer or by check. Tick the one you want and send the form back."]
FAKE = ["National Sweepstakes. Congratulations, you have won $2,500,000. To claim your prize, send a processing fee of $200 today.",
    "Tax Office. Pay your overdue tax with gift cards and read us the numbers on the back.",
    "Legal Department. Your grandson is in jail and needs bail money. Send cash by courier.",
    "Computer Support. Your computer has a virus. Call this number and let us connect to your computer.",
    "Prize Center. You are a winner. Keep this secret until you pay the tax on your prize.",
    "Final notice from the court. Pay $800 in bitcoin today or you will be arrested."]
def use2(a, words="Use a picture I have"):
    with a.page.expect_file_chooser() as c: a.tap(words)
    c.value.set_files(picture()); a.page.wait_for_timeout(500)

def second(b, base):                                                            # 12/16: the points of the independent read, one check each
    print("\n[said times]"); a = Senior(b, base)                                # Thursday, October 1, 8:00 in the morning
    W = [("call the plumber Friday at ten", "2026-10-02", "10:00"), ("dentist Tuesday at half past two", "2026-10-06", "14:30"), ("lunch tomorrow at twelve thirty", "2026-10-02", "12:30"), ("church Sunday at quarter to ten", "2026-10-04", "09:45"), ("water the plants at five o'clock", "", "17:00"), ("feed the cat at seven in the morning", "2026-10-02", "07:00"), ("call Tom at 7 pm", "", "19:00"), ("bridge club Friday at two", "2026-10-02", "14:00"), ("buy ten apples", "", ""), ("call one of the girls", "", "")]
    got = a.js("l => l.map(t => { const w = snWhen(t); return [t, w.day || '', w.time || '']; })", [w[0] for w in W]); check("the words people say for a time", all(tuple(g) == w for g, w in zip(got, W)), [(g, w[1:]) for g, w in zip(got, W) if tuple(g) != w])
    a.clock("2026-10-01T14:10:00"); r = a.js("(() => { const w = snWhen('call the bank at 10'); return [w.day, w.time]; })()"); check("at ten past two, 'at 10' is tomorrow, never a time that is over", r == ["2026-10-02", "10:00"], r); a.clock("2026-10-01T08:00:00")
    a.js("SN_ACT['add'] && 0; SN.draft = null"); a.go("add"); a.fill("what", "Dentist Friday at two"); a.page.click("#snWhen button"); a.page.wait_for_timeout(60); a.tap("Back"); a.page.wait_for_timeout(60); a.fill("what", "Call the bank"); a.page.wait_for_timeout(60); a.tap("Today"); d = a.js("[SN.draft.title, SN.draft.day, SN.draft.time]"); check("another sentence starts over: nothing left of the first one", d[0] == "Call the bank" and d[1] == "2026-10-01" and d[2] != "14:00", d)
    print("\n[the right day, the right hour]"); a.go("plan", "e2|2026-10-08"); a.tap("It’s done"); check("done belongs to the day of the plan", a.js("Object.keys(sn().done).filter(k => sn().done[k]).join()") == "e2|2026-10-08", a.js("sn().done")); a.js("sn().done = {}")
    a.js("sn().again.push({ id: 'ag1', at: atMs('2026-10-01', '22:05'), t: 'Take out the trash cans', ref: { k: 'plan', id: 'e2', d: '2026-10-01' } })"); R = "snReminders().filter(r => /^sna/.test(r.key)).map(r => new Date(r.at).toTimeString().slice(0, 5)).join()"; check("'tell me again' at night rings at night", a.js(R) == "22:05", a.js("snReminders().map(r => [r.key, new Date(r.at).toString()])")); a.js("sn().done['e2|2026-10-01'] = true"); check("...and stays quiet once it is done", a.js(R) == "", a.js(R))
    a.js("sn().again = [{ id: 'ag2', at: atMs('2026-10-04', '09:00'), t: 'City Water', ref: { k: 'bill', id: 'b1', due: '2026-10-05' } }]"); n = a.js(R); a.js("snBy('bills', 'b1').due = '2026-11-05'"); check("a paid bill doesn't ring again", n == "09:00" and a.js(R) == "", [n, a.js(R)]); a.js("snBy('bills', 'b1').due = '2026-10-05'; sn().again = []")
    a.js("for (let i = 0; i < 20; i++) S.events.push({ id: 'm' + i, day: addDays('2026-10-03', i), time: '11:00', title: 'Visit ' + i, where: '', rep: 'none' }); save()"); a.go("my-day"); check("a full list says there is more", "See later days" in a.text(), a.text()[-300:]); a.tap("See later days"); check("...and shows it", "Visit 19" in a.text(), a.text()[-300:]); check("it is honest about when it rings", "rings while this app is open" in a.text()); a.go("plan", "e1|2026-10-01"); a.tap("Make sure it rings"); check("the phone's own calendar is one touch away", "Put it in my phone" in a.text()); ics = a.js("icsFor('events:e1').text"); check("...and rings an hour before, like the app", "TRIGGER:-PT60M" in ics, ics[-200:]); a.js("snPop(null)"); a.close()
    print("\n[bills of the 31st, numbers, keys]"); a = Senior(b, base); a.js("Object.assign(snBy('bills', 'b1'), { due: '2027-02-28', dom: 31 }); save(); SN_ACT.editbill('b1')"); a.page.wait_for_timeout(60); a.fill("bwho", "City Water Works"); a.tap("Save it"); check("changing the name keeps the 31st", a.js("snBy('bills', 'b1').dom") == 31 and a.js("snBy('bills', 'b1').who") == "City Water Works", a.js("snBy('bills', 'b1')"))
    a.go("calc"); [a.page.keyboard.press(k) for k in ["1", "0", "+", "5", "Enter"]]; check("the calculator takes the computer's keys", a.at() == "calc" and a.page.inner_text("#snSum") == "15", [a.at(), a.page.inner_text("#snSum") if a.at() == "calc" else ""])
    a.go("person", "p1"); a.tap("Call Karen"); check("a popup: the page behind it can't be reached", a.js("document.querySelector('#snApp main').inert") is True and a.js("[...document.querySelectorAll('#snApp nav')].every(n => n.inert)")); a.page.keyboard.press("Escape"); a.page.wait_for_timeout(60); check("...and closing it goes back to the same button", "call:p1" in (a.js("document.activeElement.dataset.snact || ''")), a.js("document.activeElement.outerHTML.slice(0, 120)"))
    a.go("helper"); a.js("sn().people.forEach(p => { p.main = false; }); snGo('helper')"); a.tap("Add someone"); a.page.go_back(); a.page.wait_for_timeout(120); a.go("people"); a.tap("Add someone"); a.fill("pn", "Plumber Pete"); a.fill("ptel", "5015550123"); a.tap("Save"); check("a half-finished 'who helps me' doesn't make the next person the helper", a.js("!snMain()"), a.js("sn().people")); a.close()
    print("\n[private]"); a = Senior(b, base); a.js("S.gcal = Object.assign(S.gcal || {}, { connected: true, events: [{ id: 'g1', day: '2026-10-01', time: '15:00', title: 'Private Google thing' }] }); S.aiCal = false"); c = a.js("JSON.stringify(snContext())"); check("Ask never gets Google's events without the yes for it", "Hair appointment" in c and "Private Google thing" not in c, c[:300]); check("...and they still show in My day", "Private Google thing" in a.js("(snGo('my-day'), document.querySelector('#snApp main').innerText)"))
    a.js("SN_ACT.newpaper && 0; snLog('x')"); a.go("folder", "house"); a.tap("Write down where one is"); a.fill("pt", "Secret will"); a.tap("Save it"); check("what happened never names a paper", a.js("sn().act.slice(-1)[0].t") == "You added a paper.", a.js("sn().act.slice(-2)"))
    a.go("my-settings"); a.tap("Lock my papers"); [a.page.keyboard.press(k) for k in "1234"]; a.page.wait_for_timeout(80); [a.page.keyboard.press(k) for k in "1234"]; a.page.wait_for_timeout(150); a.reopen(); off = [p for p, v in (("letter", "l1"), ("see", "pic1"), ("paper-edit", "d1"), ("letters", ""), ("folder", "car"), ("paper", "d1")) if (a.go(p, v), "Type your 4 numbers" not in a.text())[1]]; check("locked means every way in", not off, off); a.go("see", "pic2"); check("...but a bill's own paper still opens", "Type your 4 numbers" not in a.text()); a.close()

def around(b, base):
    print("\n[getting around]"); a = Senior(b, base); a.page.keyboard.press("4"); check("the 4 key opens My bills", a.at() == "bills"); a.page.keyboard.press("1"); check("1 opens the first bill", a.at() == "bill:b1"); a.page.go_back(); a.page.wait_for_timeout(120); check("the phone's own Back goes back one page", a.at() == "bills", a.at()); a.page.go_back(); a.page.wait_for_timeout(120); check("...and again, to Today", a.at() == "today", a.at())
    a.go("person", "p1"); a.js("snPop('call', { v: 'p1' })"); a.page.go_back(); a.page.wait_for_timeout(120); check("Back closes a popup first", a.at() == "person:p1" and not a.js("!!SN.pop"), a.at()); a.page.keyboard.press("Escape"); check("Escape goes back too", a.at() == "today"); a.page.keyboard.press("0"); check("0 is Help", a.at() == "help")
    C = [("Call Karen", "call"), ("call my daughter", "call"), ("What's next?", "tell"), ("remind me to call Karen at three", "add"), ("read my letter", "go"), ("is this a scam", "go"), ("show me my bills", "go"), ("make the words bigger", "go"), ("where is the car title", "go"), ("the blue parrot sings", "ask"), ("Dentist Tuesday at 2", "add"), ("text Tom", "text")]
    got = [(s, k, list(a.js("s => snSaid(s)", s))) for s, k in C]; check("what can be said to it", all(k in g for s, k, g in got), got); r = a.js("snSaid('remind me to call Karen at three')"); check("“remind me to call Karen at three” is a reminder, not a call", r["add"]["title"] == "Call Karen" and r["add"]["time"] == "15:00", r)
    a.js("snPop('heard', { v: 'the blue parrot sings' })"); a.tap("Look for it", pop=True); a.page.wait_for_timeout(300); check("it can look through the app for words it didn't know", a.js("!!document.querySelector('#mbPanel:not(.hidden) .mb-in')")); a.page.keyboard.press("Escape"); a.page.wait_for_timeout(150)
    a.go("today"); a.ctx._version = {"version": "99.0", "notes": {"99.0": ["🧓 Senior Hub: A new thing."]}}; a.js("checkUpdate()"); a.page.wait_for_timeout(300); r = a.js("(() => { const r = document.getElementById('updBar').getBoundingClientRect(); return [r.top, r.width, innerWidth, r.height]; })()"); check("the big green update button is across the top", abs(r[0]) < 1 and r[1] >= r[2] - 1 and r[3] >= 60, r); a.go("new"); check("What's new lists Senior Hub's own notes", "A new thing." in a.text()); a.close()
    a = Senior(b, base); a.go("my-settings"); a.page.wait_for_function("window.appSend"); a.tap("Send an app to someone"); a.page.wait_for_timeout(80); n = a.js("document.querySelectorAll('.sn-app').length"); check("every one of our apps is on the list", n >= 17, n); a.tap("Day Hub"); check("one touch to send it to someone on the list", "Send Day Hub" in a.text() and "Karen" in a.text() and "Someone else" in a.text()); a.js("snPop(null)")
    a.go("my-settings"); a.tap("Start over"); check("Start over asks, and offers a copy first", "Erase everything?" in a.text() and "Save a copy first" in a.text())
    with a.page.expect_download() as d: a.tap("Save a copy first", pop=True)
    check("...a real file", d.value.suggested_filename.endswith(".json"), d.value.suggested_filename); a.tap("Yes, erase it all", pop=True); a.page.wait_for_timeout(250); check("erased: back to the welcome, nothing left", a.at() == "welcome" and a.js("!S.sn || !sn().people.length && !sn().letters.length && !S.events.length"), a.at()); a.page.click("#toast [data-undo]"); a.page.wait_for_timeout(150); check("Undo: everything typed is back, on Today", a.at() == "today" and a.js("sn().people.length") == 3, a.at()); a.close()
    a = Senior(b, base); a.page.wait_for_timeout(100); a.js("openSettings()"); a.page.wait_for_timeout(200); t = a.page.inner_text("#sheet"); check("the engine's own Settings: backup and data, none of the parts this Hub doesn't use", "Profession" not in t and "Cards" not in a.js("[...document.querySelectorAll('#sheet h3')].filter(h => h.offsetHeight).map(h => h.innerText).join()"), t[:300]); a.close()
    sw = io.open(os.path.join(os.path.dirname(T.ROOT), "seniorhub", "sw.js"), encoding="utf8").read() if os.path.exists(os.path.join(os.path.dirname(T.ROOT), "seniorhub", "sw.js")) else io.open("C:/MarvelApps/seniorhub/sw.js", encoding="utf8").read(); html = io.open("C:/MarvelApps/seniorhub/index.html", encoding="utf8").read()
    need = re.findall(r'(?:src|href)="(\.\./dayhub/[^"]+)"', html); check("the offline worker keeps every file the page uses", all(f'"{f}"' in sw for f in need), [f for f in need if f'"{f}"' not in sw])

def main():
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for f in ([pages] if "look" in sys.argv else [second, days, money, letters, around, pages]):
            try: f(b, base)
            except Exception as e: check(f"{f.__name__} ran to the end", False, repr(e)[:900])
        b.close()
    srv.shutdown(); check("no errors in the app's own log", not T.ERRORS, T.ERRORS[:6]); print(f"\nSENIOR HUB: {OK} passed, {FAIL} failed"); sys.exit(1 if FAIL else 0)

if __name__ == "__main__": main()
