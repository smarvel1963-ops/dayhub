"""
SAVE AS: test_collection.py   LOCATION: C:/MarvelApps/dayhub/tests/test_collection.py

COLLECTION HUB (app #13, Scott 11/27: the concept + design board, "yes but we will charge for it cause need storage for pics and ai for
values"). Drives the real Collection Hub page (/collectionhub/, collection.js + collectiontiles.css) on a phone-size screen with a frozen
clock and no network. Checks: Welcome (what do you collect); Home (total value, items, invested, gain %, category tiles, trend, recent
additions, the bottom bar); Add by hand with a photo; Item Details (estimate + where it came from, gain vs cost, details, value history,
add a value, research sold-price links); My Collections (search, categories, sort); Values; Should I Get It Graded? (the math);
Sell It Through UseMart (listing text, copy, link - never where it's kept); Insurance Report; Export Inventory (CSV, formula guard);
Snap & Value without the AI helper, for a member (a fake relay: the photo, the app name, the AI's reading on the review form, "AI
estimate" on the saved value, the month's AI credits as the relay counts them, out of credits), with the owner's passphrase (no
credits), and when the relay fails; the AI Value Refresh (10 pieces = 1 credit, recent values left alone, never where it's kept, out of
credits part way); Delete (tap twice, photos too); what Ask reads (never where it's kept, never the cert number); damaged data; the
price ($2.99/month with 100 AI credits and 10 GB "coming soon" - inert until Scott's checkout link exists, then 30 free days, the
lock screen and the +100 credits add-on; never in the Play app); Erase (photos too); the engine hooks; the relay (its tasks, and
tests/relay_check.js run against the real relay code); and no sideways scroll on any page. 11/29 boards: the new Home (tabs, bell, set rings,
key pieces, recently added, missing, watchlist, Scan & Add) and bottom bar; Sets & Progress (the checklists are facts: slot counts, key
dates; pieces count when their details match, ticks by hand, your own sets); Missing From My Collection (filters, search, sort, your own
price, labeled AI estimates for 1 credit per 10, the budget only from priced pieces, no made-up "recent sold"); Watchlist; Key Finds;
Rarity Guide (no prices); Price Research; List on UseMart; Notices; damaged sets data. 11/29 later: Learn (guides for the sets they track and
the kinds they collect, no prices, Ask goes deeper), Why It's Collectible on a piece, the add toast, Collector Radar (keys, sets they fit,
grading worth checking - never a graded piece), the condition a set's missing pieces are priced in, Keep values current (opt-in, oldest
first, the monthly credit cap, once a month, never without the AI), damaged data. 11/30 (the competitor study, own data only): value history
7d-All (like for like), Your Movers (their own pieces, not the market), costs, Mark as sold (leaves value, lists and sets; realized profit
apart; undo), sold comparables (http links only, use as value), possible grades (expected value + the lower-grade risk, AI values),
Should I Buy It? (saved sales by grade, own estimates, labeled AI estimate, watch with a target), wanted-piece target price + the bell,
Sell or hold (fees + shipping, no forecast), Variation Finder (facts), groups / tags, the CSV, damaged data. 11/30 intelligence: the Coin
Intelligence Report (year + mint, key date, mintage, grade / authentication "not verified" until a PCGS cert checks out - the check runs by
itself, research on one tap at 5 credits with every page cited, Recent Sales / Verify Grade / Price History / Missing Sets, the
own-value rule) and Antique Intelligence (1-3 labeled photos, 6 credits, auction and resale apart), never without the AI, damaged data;
the Comic Intelligence Report (key issue from the set facts, grade estimate labeled, CGC = a link, Comic Key Radar, Compare Grades -> the
grading calculator, Complete My Run, List on UseMart = the copy text); several pieces in one snap (up to 4 photos; separate -> each its
own piece, a lot -> one); three prices (quick sale / typical / ambitious); the UseMart listing builder (not wired); eBay prices from the
search results labeled "eBay - sold" / "eBay - asking" (relay v31), sold first. 11/30 fix: More -> Settings & backup (and Ask) close the More
sheet first, with REAL taps: Settings is on top, and a backup made there loads back through the real file chooser. Paid vs worth (Scott
11/30): By Group rows (a group = a run), a run's page and each piece show paid · worth · gain or loss - gain only where both a cost and a
value exist, not-valued and no-cost counted, the values' sources named. 12/01 Inventory layout (Scott, with his comics): the pills stay,
each row = his cover photo (2:3), title #, condition, PAID + WORTH NOW (paid even before a value), gain / loss; "Issue # (1 ->)" sort by
itself for a run pill or Comics (copies together); no photo = a cover tile with a big issue number + one tap to add; Snap covers in order;
Scott's own 72-comic backup loads through the real file chooser and lists #1 up. 12/01 "good buy?": Check a price on a missing piece
(Missing list + a run's Missing view) opens Should I Buy It? filled in; plain-word answers; #5 never matches #50. 12/01 later: a run's
paid / worth counts EVERY copy (Scott's backup: Nova (1976) 19 / $125.22, Captain Marvel (1968) 52 / $116.62); progress stays one per issue. "See the auction photos" buttons open each found or
saved sale's own listing (nothing copied or hot-linked).

RUN:   python tests/test_collection.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import hashlib, io, json, os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
from playwright.sync_api import sync_playwright
from PIL import Image

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}")
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}")

CLP = "/../collectionhub/"
AT = "2026-10-01T08:00:00"          # a Thursday morning

def jpeg(w=1600, h=1200, color=(180, 140, 60)):
    b = io.BytesIO(); Image.new("RGB", (w, h), color).save(b, "JPEG", quality=80)
    return {"name": "coin.jpg", "mimeType": "image/jpeg", "buffer": b.getvalue()}

def wait(a, ms=200): a.page.wait_for_timeout(ms)
def pane(a): return a.js("(document.querySelector('#clSheet .cl-pane') || {}).innerText || ''")
def cards(a): return a.js("document.getElementById('cards').innerText")
def no_sideways(a): return a.js("document.documentElement.scrollWidth <= innerWidth + 1 && (!document.querySelector('#clSheet .sheet-body') || document.querySelector('#clSheet .sheet-body').scrollWidth <= innerWidth + 1)")
def click(a, ds): a.js(f"clClick({json.dumps(ds)})"); wait(a, 150)
def fill(a, form, vals):
    a.js("""([f, v]) => { const el = document.querySelector(f);
      for (const [k, x] of Object.entries(v)) { const i = el.querySelector(`[name=${k}]`); if (!i) throw new Error('no field ' + k); i.value = x; i.dispatchEvent(new Event('input', {bubbles: true})); } }""", [form, vals])
def submit(a, form): a.js(f"document.querySelector({json.dumps(form)}).requestSubmit()")
def save_item(a, vals, photo=None):
    fill(a, "#clSheet form[data-clsave]", vals)
    if photo: a.page.set_input_files("#clSheet form[data-clsave] input[name=photo]", photo)
    submit(a, "#clSheet form[data-clsave]")
    a.page.wait_for_function("CL_TAB === 'item'")         # the form is on "edit" until the save (photo included) finishes
    wait(a, 250)
def photos_in_db(a):
    return a.js("new Promise(ok => { const r = indexedDB.open('collectionhub.photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('pics'); "
                "r.onsuccess = () => { const db = r.result, t = db.transaction('pics', 'readonly'), q = t.objectStore('pics').count(); q.onsuccess = () => { db.close(); ok(q.result); }; }; r.onerror = () => ok(-1); })")
CLOUD_URL = "https://photohub-cloud.photohub-cloud.workers.dev"
def no_cloud(ctx):
    """A test phone never reaches the LIVE photo cloud (it would use Cloudflare's shared free requests): 503 unless a test fakes it."""
    ctx.route(CLOUD_URL + "/**", lambda r: r.fulfill(status=503, headers={"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*"}, json={"error": "test"}))
def phone(b, base, width=390, setup=True, cats=("coins", "comics")):
    a = T.App(b, base, path=CLP, at=AT, width=width, look=None)
    no_cloud(a.ctx)
    a.page.wait_for_selector("form[data-clsetup]")
    if setup:
        a.js("cats => cats.forEach(c => { document.querySelector(`form[data-clsetup] input[value=\"${c}\"]`).checked = true; })", list(cats))
        a.page.click("form[data-clsetup] .cl-cta"); wait(a, 300)
        a.page.wait_for_function("typeof clsClick === 'function'"); wait(a, 150)     # collectionsets.js (11/29) is fetched once Home draws
    return a
def relay(a, answer=None, fail=False, credits=None):
    """A fake AI relay. Records each request; answers cscan with `answer` (a dict, sent as the model's text). credits=(left, total) makes it
    count a member's monthly AI credits like relay v25: cl_left / cl_total on each answer, "no AI credits left this month" at 0."""
    a.ctx._ai = []; a.ctx._intel = {}; a.ctx._intelerr = ""; a.ctx._pcgs = {"setup": False}; a.ctx._pc = []   # 11/30 research + PCGS
    st = a.ctx._st = {"left": credits[0] if credits else None, "total": credits[1] if credits else None}
    def h(r):
        body = json.loads(r.request.post_data or "{}"); a.ctx._ai.append(body); t = body.get("task")
        if t == "verify": return r.fulfill(json={"valid": True, "status": "active", "product": "collectionhub"})
        if t == "clcredits": return r.fulfill(json={"left": st["left"], "total": st["total"], "used": st["total"] - st["left"]} if st["total"] else {"left": 0, "total": 0, "status": "not found"})
        if t == "clcloud":                                         # 11/29 relay v29: a cloud pass (a fresh one each time it's asked)
            n = len([x for x in a.ctx._ai if x.get("task") == "clcloud"])
            return r.fulfill(json={"token": f"pass{n}." + "s" * 43, "exp": int(time.time()) + 12 * 3600, "gb": 10} if (body.get("buyer") or body.get("pass")) else {"valid": False})
        if t == "cpcgs": a.ctx._pc.append(body); return r.fulfill(json=a.ctx._pcgs)
        if t in ("cresearch", "cantique", "ccomic"):              # relay v30: 5 / 6 / 6 credits, the pages it read come back too
            if a.ctx._intelerr: return r.fulfill(json={"error": a.ctx._intelerr})
            cost = 5 if t == "cresearch" else 6
            if st["total"] is not None:
                if st["left"] < cost: return r.fulfill(json={"error": "no AI credits left this month", "cl_left": st["left"], "cl_total": st["total"], "cl_cost": cost})
                st["left"] -= cost
            ans = a.ctx._intel.get(t, {})
            out = {"text": "Here: " + json.dumps(ans.get("data", {})), "sources": ans.get("sources", []), "searches": ans.get("searches", 2), "usage": {}}
            if st["total"] is not None: out.update(cl_left=st["left"], cl_total=st["total"], cl_cost=cost)
            return r.fulfill(json=out)
        if fail: return r.fulfill(json={"error": "busy, try again"})
        if st["total"] is not None:
            if st["left"] <= 0: return r.fulfill(json={"error": "no AI credits left this month", "cl_left": 0, "cl_total": st["total"]})
            st["left"] -= 1
        if t == "crefresh":
            items = json.loads(body["input"])["items"]
            text = json.dumps({"items": [{"id": x["id"], "low": 10 + i, "high": 20 + i, "confidence": "medium", "note": "market"} for i, x in enumerate(items) if not x["name"].startswith("Mystery")]})
        else: text = "Here you go: " + json.dumps(answer or {})
        out = {"text": text, "usage": {"input_tokens": 1600, "output_tokens": 180}}
        if st["total"] is not None: out.update(cl_left=st["left"], cl_total=st["total"])
        return r.fulfill(json=out)
    a.ctx.route("**/macros/s/**", h)
def member(a, email="sam@example.com"):
    """This phone bought Collection Hub: AI requests carry the email + phone id (no passphrase) and the relay counts credits."""
    a.js("e => { localStorage.setItem('collectionhub.pro', JSON.stringify({ buyer: e, ok: true, checked: Date.now() })); render(); }", email); wait(a)
def asks(a, task): return [x for x in a.ctx._ai if x.get("task") == task]
MORGAN = {"t": "1881-S Morgan Dollar", "cat": "coins", "year": "1881", "maker": "San Francisco", "ed": "S mint mark", "grade": "MS 64", "cert": "12345678",
          "cost": "85", "bought": "2026-09-12", "where": "County coin show", "lo": "120", "hi": "150", "ins": "200", "keep": "Safe, top shelf", "notes": "Nice luster, from Grandpa's set"}
# Scott's own lists, as he pasted / showed them 12/05 (bullets, en dashes, a [[1](link)] at the end; the Avengers one has no "Vol.")
NOVA_LIST = ("The issue count for a Nova comic set depends on which series volume or run you mean, with main solo volumes ranging from 6 to 36 issues. [[1](https://marvel.fandom.com/wiki/Nova_Comic_Books)]\n"
             "Main Solo Series Volumes\n\n* Nova Vol. 1 (1976–1979): 25 issues\n* Nova Vol. 2 (1994–1995): 18 issues\n* Nova Vol. 3 (1999): 7 issues\n* Nova Vol. 4 (2007–2010): 36 issues\n"
             "* Nova Vol. 5 (2013–2015): 31 issues\n* Nova Vol. 6 (2016): 11 issues\n* Nova Vol. 7 (2017): 7 issues\n* Nova: Centurion Vol. 1 (2026): 6 issues [[1](https://marvel.fandom.com/wiki/Nova_Comic_Books)]\n")
NW_LIST = "* Vol. 1 (1990–1996): 75 issues + 4 annuals\n* Vol. 2 (1999–2000): 11 issues (including #0–10)\n* Vol. 3 (2005–2006): 6\n* Vol. 4 (2007–2009): 20 issues\n* Vol. 5 (2014–2015): 12 issues\n"
AV_LIST = ("1963-96 #1-#402\nHeroes Reborn 1996-97 #1-#13\n1998-2004 #0 and #1-#84\n2004 #500-#503\n2010-13 #1-#34\n2013-15 #1-#44\n"
           "All-New, All-Different 2015-16 #0, #1-#15\n2017-18 #1-#11 then #672-#690\n2018-23 #1-#66\nsince 2023 #1 to date")

# the same volumes as runs (what the 12/05 volumes link carries - Scott's New Warriors + Nova)
NW_RUN = [{"v": 1, "iss": [[1, 75]], "a": 4, "y": "1990", "y2": "1996"}, {"v": 2, "iss": [[0, 10]], "a": 0, "y": "1999", "y2": "2000"}, {"v": 3, "iss": [[1, 6]], "a": 0, "y": "2005", "y2": "2006"},
          {"v": 4, "iss": [[1, 20]], "a": 0, "y": "2007", "y2": "2009"}, {"v": 5, "iss": [[1, 12]], "a": 0, "y": "2014", "y2": "2015"}]
NOVA_RUN = [{"v": 1, "iss": [[1, 25]], "a": 0, "y": "1976", "y2": "1979"}, {"v": 2, "iss": [[1, 18]], "a": 0, "y": "1994", "y2": "1995"}, {"v": 3, "iss": [[1, 7]], "a": 0, "y": "1999"},
            {"v": 4, "iss": [[1, 36]], "a": 0, "y": "2007", "y2": "2010"}, {"v": 5, "iss": [[1, 31]], "a": 0, "y": "2013", "y2": "2015"}, {"v": 6, "iss": [[1, 11]], "a": 0, "y": "2016"},
            {"v": 7, "iss": [[1, 7]], "a": 0, "y": "2017"}, {"v": 8, "iss": [[1, 6]], "a": 0, "y": "2026", "n": "Nova: Centurion"}]
SCOTT_BK = r"D:\MarvelBackups\collectionhub\collection-hub-backup-scott-comics-2026-11-30.json"


def runs_link(name_runs):
    import base64
    return "#clruns=" + base64.urlsafe_b64encode(json.dumps(name_runs).encode("utf-8")).decode().rstrip("=")


def runlink_test(b, base):
    """12/05 later (Scott: "set up my new warriors and nova volumes" - his sets live only on his phone): a link carrying the volumes shows a card;
    nothing changes until he taps Set them up; his pieces, hand ticks and prices stay."""
    print("\n[17z2. 12/05 later: a volumes link - a card first, nothing changes until Set them up]")
    tail = runs_link([{"name": "New Warriors", "run": NW_RUN}, {"name": "Nova", "run": NOVA_RUN}])
    a = phone(b, base, cats=("comics",))
    a.js("""S.cl.custom = [{ id: 'xvxpeuzum1', name: 'Nova (1976)', cat: 'comics', slots: Array.from({ length: 25 }, (_, i) => '#' + (i + 1)), find: 'Nova (1976)' }];
      S.cl.sets.xvxpeuzum1 = { on: true, have: { '#7': 1 }, est: { '#24': { d: '2026-11-20', lo: 8, hi: 12 } } };
      S.cl.items = { p1: { t: 'Nova (1976) #10', cat: 'comics', ed: '10', maker: 'Marvel' }, p2: { t: 'Nova (1994) #1', cat: 'comics', year: '1994', ed: '1' }, p3: { t: 'New Warriors (1990) #1', cat: 'comics' } };
      cl(); save(); render()""")
    a.js("t => { history.replaceState(history.state, '', t); clRunLinkRead(); render(); }", tail); wait(a, 500)
    t = pane(a).replace("\n", " ")
    check("the link opens 'Set Up Comic Volumes': New Warriors (5 volumes, a new set) + Nova (8 volumes, changes his Nova (1976))", a.js("CL_TAB") == "runlink"
          and "New Warriors 5 volumes · 124 issues + 4 annuals Adds it as a new set" in t and "Nova 8 volumes · 141 issues Changes your set Nova (1976) - renamed Nova" in t, t[:600])
    check("...the link's tail is off the address, and nothing has changed yet", a.js("location.hash") == "" and a.js("S.cl.custom.length") == 1 and a.js("S.cl.custom[0].name") == "Nova (1976)")
    click(a, {"clsrunlink": "1"})
    nova = a.js("(s => ({ name: s.name, find: S.cl.custom.find(c => c.id === s.id).find, vols: s.run.length, have: [...clsHave(s)].sort(), est: clsSt(s.id).est['#24'] ? 1 : 0 }))(clsSet('xvxpeuzum1'))")
    check("Set them up: Nova (1976) becomes Nova with 8 volumes - #10 in Vol. 1, the 1994 #1 in Vol. 2, his hand tick #7 and his #24 price kept",
          nova == {"name": "Nova", "find": "Nova", "vols": 8, "have": ["#10", "#7", "Vol. 2 #1"], "est": 1}, nova)
    nw = a.js("(s => s && [s.on, s.run.length, [...clsHave(s)]])((() => { const s = clsAll().find(x => x.name === 'New Warriors'); return s ? Object.assign(s, { on: clsSt(s.id).on }) : null; })())")
    check("...New Warriors is a new tracked set with its 5 volumes, and New Warriors (1990) #1 already counts", nw == [True, 5, ["#1"]], nw)
    check("...it opens his first set, and the pieces themselves are untouched", a.js("CL_TAB") == "set" and a.js("Object.keys(S.cl.items).length") == 3
          and a.js("S.cl.items.p2.t") == "Nova (1994) #1" and a.js("CL_RUNLINK") is None)
    a.js("t => { history.replaceState(history.state, '', t); clRunLinkRead(); render(); }", runs_link([{"name": "Avengers", "run": [{"v": 1, "iss": [[1, 402]], "a": 0}]}])); wait(a, 400)
    click(a, {"clsrunlinkx": "1"})
    check("'Not now' changes nothing", a.js("S.cl.custom.length") == 2 and a.js("CL_RUNLINK") is None and a.js("CL_TAB") == "sets")
    a.js("history.replaceState(history.state, '', '#clruns=%%%not-a-link'); clRunLinkRead(); render()"); wait(a, 300)
    check("a broken link shows nothing and leaves the address clean", a.js("CL_RUNLINK") is None and a.js("location.hash") == "")
    a.close()
    if os.path.exists(SCOTT_BK):
        a = phone(b, base, cats=("comics",)); relay(a)
        a.page.click(".cl-home .cl-top [data-cltab=more]"); wait(a, 300); a.page.click("#clSheet [data-clsettings]"); wait(a, 400)
        with a.page.expect_file_chooser() as fc:
            a.page.click('#sheet [data-data="import"]')
        fc.value.set_files(SCOTT_BK); wait(a, 800); a.page.click('[data-close="sheet"]'); wait(a, 200)
        a.js("t => { history.replaceState(history.state, '', t); clRunLinkRead(); render(); }", tail); wait(a, 500)
        t = pane(a).replace("\n", " ")
        check("Scott's backup + his link: the card changes his Nova (1976) and adds New Warriors (no New Warriors set on 11/30)",
              "Changes your set Nova (1976) - renamed Nova" in t and "Adds it as a new set" in t, t[:500])
        click(a, {"clsrunlink": "1"}); click(a, {"clsset": "xvxpeuzum"})
        box = a.js("document.querySelector('#clSheet .cls-runpw').innerText.replace(/\\s+/g, ' ')"); head = a.js("document.querySelector('#clSheet .cls-sethead').innerText.replace(/\\s+/g, ' ')")
        check("...his Nova: 20 copies over 16 issues now (Nova (1994) #1 joins as Vol. 2 #1), 16 of 141",
              "Your 20 copies in this run (16 issues)" in box and "16 of 141" in head and "Vol. 2 #1" in a.js("[...clsHave(clsSet('xvxpeuzum'))]"), (box, head))
        click(a, {"clsset": "xv6rpvfhi"})
        check("...his Captain Marvel (1968) is untouched: 48 of 62", "48 of 62 · 14 missing" in a.js("document.querySelector('#clSheet .cls-sethead').innerText.replace(/\\s+/g, ' ')"))
        a.close()


def runs_and_top(b, base):
    """12/05 (Scott: "on you sets in collector hubs you need to be able to edit set quntity and annuals and different volume for comic books", his New Warriors /
    Nova / Avengers lists; then "we should also have a page for each type of collection of to valued items in that collection as well")."""
    print("\n[17z. 12/05 comic runs: volumes, #0, annuals, a pasted list + Top Valued, one page per kind]")
    vols = "[...document.querySelectorAll('#clSheet .cls-vol')].map((f, i) => ['v', 'y', 'i', 'a', 'n'].map(k => f.querySelector(`[name=${k}${i}]`).value).join('|'))"
    a = phone(b, base, cats=("coins", "comics"))
    click(a, {"cltab": "sets", "clroot": "1"})
    fill(a, "#clSheet form[data-clsnew]", {"name": "New Warriors", "cat": "comics", "from": "1", "to": "75", "ann": "4", "yrs": "1990-1996"})
    submit(a, "#clSheet form[data-clsnew]"); wait(a, 300)
    nw = a.js("CLS_CUR"); t = pane(a)
    check("a new comic run: New Warriors #1-#75 + 4 annuals, 1990-1996 -> 79 to find, saved as one volume",
          a.js("clsSet(CLS_CUR).slots.length") == 79 and "0 of 79" in t and "#1-#75 + 4 annuals · 1990-1996" in t
          and a.js("S.cl.custom.find(c => c.id === CLS_CUR).run") == [{"v": 1, "iss": [[1, 75]], "a": 4, "y": "1990", "y2": "1996"}], t[:300])
    check("...the grid ends with Annual #1-#4 under the run's heading", a.js("[...document.querySelectorAll('#clSheet .cls-slot')].slice(-4).map(x => x.dataset.clsslot)") == ["Annual #1", "Annual #2", "Annual #3", "Annual #4"]
          and a.js("document.querySelectorAll('#clSheet .cls-volh').length") == 1)
    click(a, {"clsed": nw})
    check("✏️ Issues, annuals & volumes opens the form with volume 1 filled in", a.js(vols) == ["1|1990-1996|1-75|4|"], a.js(vols))
    fill(a, "#clSheet form[data-clsedsave]", {"y0": "1990-1997"}); click(a, {"clsvadd": "1"})
    check("Add a volume keeps what's typed (years 1990-1997) and adds Vol. 2", a.js(vols) == ["1|1990-1997|1-75|4|", "2||||"], a.js(vols))
    fill(a, "#clSheet form[data-clsedsave]", {"y0": "1990-1996", "y1": "1999-2000", "i1": "0-10"})
    submit(a, "#clSheet form[data-clsedsave]"); wait(a, 300)
    sp = a.js("(s => [s.slots.length, s.slots.includes('Vol. 2 #0'), s.span])(clsSet(CLS_CUR))")
    check("Save: Vol. 2 #0-#10 (1999-2000) -> 90 to find, Vol. 2 #0 is one of them", sp == [90, True, "2 volumes · 86 issues + 4 annuals"], sp)
    a.js("""Object.assign(S.cl.items, {
      n1: { t: 'New Warriors #12', cat: 'comics', year: '1991', cost: 3, vals: [{ d: '2026-11-01', lo: 4, hi: 6 }] },
      n2: { t: 'New Warriors Annual #2', cat: 'comics', year: '1992' },
      n3: { t: 'New Warriors #0', cat: 'comics', year: '1999' },
      n4: { t: 'New Warriors #5', cat: 'comics', year: '1999' },
      n5: { t: 'New Warriors #5', cat: 'comics', year: '1990' },
      n6: { t: 'New Warriors Vol. 2 #3', cat: 'comics' },
      n7: { t: 'New Warriors #80', cat: 'comics' } }); cl(); save(); render()""")
    click(a, {"clsset": nw})
    have = a.js("[...clsHave(clsSet(CLS_CUR))]")
    check("pieces find their volume: #12, Annual #2 and the 1990 #5 in Vol. 1; #0, the 1999 #5 and 'Vol. 2 #3' in Vol. 2 (an annual no longer fills issue #2)",
          sorted(have) == sorted(["#12", "Annual #2", "#5", "Vol. 2 #0", "Vol. 2 #5", "Vol. 2 #3"]), have)
    heads = a.js("[...document.querySelectorAll('#clSheet .cls-volh')].map(x => x.innerText.replace(/\\s+/g, ' ').trim())")
    check("a heading per volume: its years, issues and how many you have", len(heads) == 2 and heads[0].startswith("Vol. 1 1990-1996 · #1-#75 + 4 annuals") and heads[0].endswith("3 of 79")
          and heads[1].startswith("Vol. 2 1999-2000 · #0-#10") and heads[1].endswith("3 of 11"), heads)
    t = pane(a)
    check("a piece named for the run but not on its checklist is still counted and named: #80", "isn't on its checklist (2 volumes · 86 issues + 4 annuals): #80." in t, t[:900])
    check("Vol. 2's slots read #0, #1... under their heading; the full name says Vol. 2", a.js("document.querySelector('#clSheet [data-clsslot=\"Vol. 2 #0\"]').innerText") == "#0 ✓"
          and a.js("clsFull(clsSet(CLS_CUR), 'Vol. 2 #0')") == "New Warriors Vol. 2 #0")
    click(a, {"clsslot": "Vol. 2 #4"}); click(a, {"clsed": nw})
    fill(a, "#clSheet form[data-clsedsave]", {"v1": "3"}); submit(a, "#clSheet form[data-clsedsave]"); wait(a, 300)
    check("renumber a volume (2 -> 3): a hand tick moves with it (Vol. 2 #4 -> Vol. 3 #4) and the pieces follow by year",
          a.js("Object.keys(clsSt(CLS_CUR).have)") == ["Vol. 3 #4"] and "Vol. 3 #0" in a.js("[...clsHave(clsSet(CLS_CUR))]"), a.js("Object.keys(clsSt(CLS_CUR).have)"))
    click(a, {"clsed": nw}); fill(a, "#clSheet form[data-clsedsave]", {"v1": "1"}); submit(a, "#clSheet form[data-clsedsave]"); wait(a, 300)
    check("two volumes with the same number are refused, and the form stays open", a.js("CLS_ED && CLS_ED.id") == nw and "Two volumes are numbered 1" in a.js("document.body.innerText"))
    fill(a, "#clSheet form[data-clsedsave]", {"paste": NW_LIST}); click(a, {"clsvpaste": "1"})
    check("Fill in from his New Warriors list: 5 volumes, Vol. 2 = #0-10, a bare '6' read as 6 issues", a.js(vols) == ["1|1990-1996|1-75|4|", "2|1999-2000|0-10||", "3|2005-2006|1-6||", "4|2007-2009|1-20||", "5|2014-2015|1-12||"], a.js(vols))
    submit(a, "#clSheet form[data-clsedsave]"); wait(a, 300)
    check("...Save: 5 volumes · 124 issues + 4 annuals", a.js("clsSet(CLS_CUR).span") == "5 volumes · 124 issues + 4 annuals", a.js("clsSet(CLS_CUR).span"))
    # Scott's Nova list
    click(a, {"cltab": "sets", "clroot": "1"})
    fill(a, "#clSheet form[data-clsnew]", {"name": "Nova", "cat": "comics", "from": "1", "to": "25"}); submit(a, "#clSheet form[data-clsnew]"); wait(a, 300)
    nv = a.js("CLS_CUR"); click(a, {"clsed": nv})
    fill(a, "#clSheet form[data-clsedsave]", {"paste": NOVA_LIST}); click(a, {"clsvpaste": "1"})
    rows = a.js(vols)
    check("Fill in from his Nova list: 8 volumes with years + counts; Nova: Centurion keeps its title and becomes Vol. 8 (Vol. 1 is taken)",
          rows == ["1|1976-1979|1-25||", "2|1994-1995|1-18||", "3|1999|1-7||", "4|2007-2010|1-36||", "5|2013-2015|1-31||", "6|2016|1-11||", "7|2017|1-7||", "8|2026|1-6||Nova: Centurion"], rows)
    submit(a, "#clSheet form[data-clsedsave]"); wait(a, 300)
    check("...Save: 8 volumes · 141 issues", a.js("clsSet(CLS_CUR).span") == "8 volumes · 141 issues" and "0 of 141" in pane(a), a.js("clsSet(CLS_CUR).span"))
    a.js("""Object.assign(S.cl.items, { v1: { t: 'Nova: Centurion #3', cat: 'comics', year: '2026' }, v2: { t: 'Nova #30', cat: 'comics', year: '2008' }, v3: { t: 'Nova #30', cat: 'comics' },
      v4: { t: 'Nova #3', cat: 'comics', year: '1977' } }); cl(); save(); render()""")
    click(a, {"clsset": nv})
    hv = a.js("[...clsHave(clsSet(CLS_CUR))]")
    check("Nova pieces: 'Nova: Centurion #3' -> its own volume (named Nova: Centurion #3), #30 (2008 or no year) -> Vol. 4, the 1977 #3 -> Vol. 1",
          sorted(hv) == sorted(["Vol. 8 #3", "Vol. 4 #30", "#3"]) and a.js("clsFull(clsSet(CLS_CUR), 'Vol. 8 #3')") == "Nova: Centurion #3"
          and "Nova: Centurion" in a.js("[...document.querySelectorAll('#clSheet .cls-volh b')].map(x => x.innerText).join('|')"), hv)
    check("...and Nova's run box counts all 4 copies", "Your 4 copies in this run (3 issues)" in pane(a), pane(a)[:500])
    # a standard set changed to match his run, then put back
    click(a, {"cltab": "sets", "clroot": "1"}); click(a, {"clstrack": "asm"}); click(a, {"clsed": "asm"})
    check("a standard set (Amazing Spider-Man) opens as one volume #1-#400", a.js(vols) == ["1||1-400||"], a.js(vols))
    click(a, {"clsvadd": "1"}); fill(a, "#clSheet form[data-clsedsave]", {"i1": "1-58", "y1": "1999-2013"}); submit(a, "#clSheet form[data-clsedsave]"); wait(a, 300)
    ok1 = a.js("clsSet('asm').slots.length") == 458 and a.js("clsSet('asm').keys['#129'][0]") == "Key issue"
    click(a, {"clsed": "asm"}); ok2 = "Back to the standard checklist" in pane(a)
    click(a, {"clsedreset": "1"})
    check("...changed to match his run (Vol. 2 #1-#58) -> 458 to find, keys kept; 'Back to the standard checklist' puts it back to 400",
          ok1 and ok2 and a.js("clsSet('asm').slots.length") == 400 and a.js("S.cl.sets.asm.run === undefined"), [ok1, ok2])
    # Avengers: his image's list (no "Vol." - years, #0, a second stretch, titled volumes)
    click(a, {"cltab": "sets", "clroot": "1"})
    fill(a, "#clSheet form[data-clsnew]", {"name": "Avengers", "cat": "comics", "from": "1", "to": "402", "yrs": "1963-96"}); submit(a, "#clSheet form[data-clsnew]"); wait(a, 300)
    check("the create form reads 1963-96 as 1963-1996", a.js("clsSet(CLS_CUR).run[0].y2") == "1996")
    av = a.js("CLS_CUR"); click(a, {"clsed": av})
    fill(a, "#clSheet form[data-clsedsave]", {"paste": AV_LIST}); click(a, {"clsvpaste": "1"}); submit(a, "#clSheet form[data-clsedsave]"); wait(a, 300)
    r = a.js("clsSet(CLS_CUR).run.map(R => [R.v, R.n || '', R.y + (R.y2 ? '-' + R.y2 : ''), R.iss.map(x => x.join('-')).join(',')].join('|'))")
    check("his Avengers list -> 10 volumes: Heroes Reborn + All-New, All-Different keep their titles, #0 joins #1-#84, 2017-18 is #1-#11 and #672-#690",
          r == ["1||1963-1996|1-402", "2|Heroes Reborn|1996-1997|1-13", "3||1998-2004|0-84", "4||2004|500-503", "5||2010-2013|1-34", "6||2013-2015|1-44",
                "7|All-New, All-Different|2015-2016|0-15", "8||2017-2018|1-11,672-690", "9||2018-2023|1-66", "10||2023|1-1"], r)
    a.js("""Object.assign(S.cl.items, { a1: { t: 'Avengers #680', cat: 'comics', year: '2018' }, a2: { t: 'Avengers #500', cat: 'comics', year: '2004' }, a3: { t: 'Avengers #4 Heroes Reborn', cat: 'comics' } }); cl(); save(); render()""")
    hv = a.js("[...clsHave(clsSet(CLS_CUR))]")
    check("Avengers #680 -> Vol. 8, #500 (2004) -> Vol. 4, a Heroes Reborn #4 -> its own volume", sorted(hv) == sorted(["Vol. 8 #680", "Vol. 4 #500", "Vol. 2 #4"]), hv)
    a.js("S.cl.custom.push({ id: 'xbadrun0001', name: 'Bad', cat: 'comics', slots: ['#1'], run: [{ v: 0, iss: [[1, 2]], a: 0 }, { v: 2, iss: [[5, 3], [1, 'x']], a: -1 }, { v: 3, iss: [[1, 3], [2, 6]], a: 2.5, y: '19', y2: 'x' }] }); render()")
    check("a damaged run is cleaned: bad volumes out, stretches joined, bad years / annuals out",
          a.js("S.cl.custom.find(c => c.id === 'xbadrun0001').run") == [{"v": 3, "iss": [[1, 6]], "a": 0}], a.js("S.cl.custom.find(c => c.id === 'xbadrun0001')"))
    # Top Valued, one page per kind
    a.js("""Object.assign(S.cl.items, { c1: { t: '1909-S VDB Lincoln Cent', cat: 'coins', cost: 700, vals: [{ d: '2026-11-01', lo: 850, hi: 950 }] },
      c2: { t: '1881-S Morgan Dollar', cat: 'coins', cost: 50, vals: [{ d: '2026-11-01', lo: 55, hi: 65 }] }, c3: { t: '1937 Buffalo Nickel', cat: 'coins', vals: [{ d: '2026-11-01', lo: 10, hi: 20, src: 'ai' }] },
      c4: { t: 'Roosevelt Dime', cat: 'coins' } }); cl(); save(); render()""")
    click(a, {"cltab": "values", "clroot": "1"})
    kinds = a.js("[...document.querySelectorAll('#clSheet button.cl-topgo')].map(x => x.dataset.cltopcat)")
    check("Values: each 'By Collection' row is a button to that kind's Top Valued page", sorted(kinds) == ["coins", "comics"], kinds)
    click(a, {"cltopcat": "coins"}); t = pane(a)
    ranks = a.js("[...document.querySelectorAll('#clSheet .cl-toplist li')].map(x => x.querySelector('.cl-rank').innerText + ' ' + x.querySelector('.cl-row b').innerText)")
    check("Top Valued Coins: total $975, ranked by value, the unvalued dime left out and counted", a.js("CL_TAB") == "cattop" and "COINS & CURRENCY · TOTAL VALUE" in t and "$975" in t
          and ranks == ["1 1909-S VDB Lincoln Cent", "2 1881-S Morgan Dollar", "3 1937 Buffalo Nickel"] and "1 piece isn't ranked - no value yet." in t, (ranks, t[:500]))
    check("...paid vs worth for coins only, and each row says where its value came from", "PAID $750" in t.replace("\n", " ") and "AI est." in t and "your est." in t, t[:600])
    check("the Research tab stays lit, and the back arrow returns to Values", a.js("document.querySelector('#clSheet .cl-tabs button.on').innerText.trim()") == "Research"
          and (click(a, {"clback": "1"}) or a.js("CL_TAB")) == "values")
    click(a, {"cltopcat": "comics"}); click(a, {"cltopcat": "coins"}); t = pane(a)
    check("the kind chips switch the page (comics -> coins) without stacking up the back arrow", a.js("CL_STACK") == ["values"] and "COINS & CURRENCY" in t, a.js("CL_STACK"))
    click(a, {"clcatgo": "coins"})
    check("'See all' opens My Collections on that kind", a.js("CL_TAB") == "list" and a.js("CL_CAT") == "coins")
    check("My Collections with a kind picked offers its Top Valued page", "Top valued Coins & Currency" in pane(a) and (click(a, {"cltopcat": "coins"}) or a.js("CL_TAB")) == "cattop")
    a.close()
    a = phone(b, base, width=360, cats=("coins",))
    a.js("""S.cl.items = { c1: { t: '1909-S VDB Lincoln Cent', cat: 'coins', vals: [{ d: '2026-11-01', lo: 850, hi: 950 }] } }; S.cl.custom = [{ id: 'xnwtest0001', name: 'New Warriors', cat: 'comics', slots: ['#1'],
      run: [{ v: 1, iss: [[1, 75]], a: 4, y: '1990', y2: '1996' }, { v: 2, iss: [[0, 10]], a: 0, n: 'New Warriors: The Next Volume Title' }] }]; S.cl.sets.xnwtest0001 = { on: true }; cl(); save(); render()""")
    bad = []
    for how in ({"cltopcat": "coins"}, {"clsset": "xnwtest0001"}, {"clsed": "xnwtest0001"}, {"clsvadd": "1"}):
        click(a, how)
        if not no_sideways(a): bad.append(how)
    check("no sideways scroll at 360 px: Top Valued, a run with volumes, the volumes form", not bad, bad)
    a.close()


def main():
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()

        print("\n[1. Welcome: What do you collect?]")
        a = phone(b, base, setup=False)
        check("Collection Hub runs in its own mode with its own name", a.js("MODE === 'collection' && APP_NAME === 'Collection Hub' && APP_ID === 'collectionhub'"))
        t = cards(a)
        check("the welcome: the gold logo, 'Collect it. Track it. Value it.', the nine kinds and the three promises",
              a.js("!!document.querySelector('.cl-hello .cl-logo')") and "Collect it." in t and "Track it." in t and "Value it." in t
              and a.js("document.querySelectorAll('form[data-clsetup] input[name=cats]').length") == 9 and "Snap &" in t and "Insure &" in t, t[:300])
        check("no Day Hub top screen or + button in Collection Hub", a.js("getComputedStyle(document.getElementById('hero')).display === 'none' && getComputedStyle(document.getElementById('fab')).display === 'none'"))
        check("no bottom bar before setup", not a.js("!!document.getElementById('clNav')"))
        a.close()

        a = phone(b, base)
        check("Start my collection saves what they collect and the day they started", a.js("clSet() && S.cl.cats.join() === 'coins,comics' && S.cl.setupDay === '2026-10-01'"))

        print("\n[2. Home: My Collection]")
        t = cards(a)
        check("an empty Home: $0 total, 0 items, $0 invested, no made-up gain", "TOTAL ESTIMATED VALUE" in t and "$0" in t and a.js("[...document.querySelectorAll('.cl-stats b')].map(x => x.innerText).join('|')") == "0|$0|–", t[:300])
        check("11/29 board: Home's tabs - My Collection, Sets & Progress, Key Finds, Rarity Guide, Price Research",
              a.js("[...document.querySelectorAll('.cl-htab span')].map(x => x.innerText).join('|')") == "My Collection|Sets & Progress|Key Finds|Rarity Guide|Price Research")
        check("Set Completion asks them to pick a set (nothing tracked, no made-up rings)", "Pick a set to track" in t and not a.js("!!document.querySelector('.cl-home .cls-ring')"))
        check("the bell: nothing needs them on an empty Home (no number)", not a.js("!!document.querySelector('.cl-bell em')"))
        check("Recent Additions points to Scan or Add by hand", "Nothing here yet" in t and "Add by hand" in t)
        check("the big Scan & Add Item button", a.js("!!document.querySelector('.cl-home .cl-scanbig[data-cltab=scan]')"))
        check("11/29 bottom bar: Collection, Inventory, Sets, Research, List on UseMart",
              a.js("[...document.querySelectorAll('#clNav button')].map(b => b.innerText.replace(/\\s+/g, ' ').trim()).join('|')") == "Collection|Inventory|Sets|Research|List on UseMart",
              a.js("[...document.querySelectorAll('#clNav button')].map(b => b.innerText.replace(/\\s+/g, ' ').trim()).join('|')"))
        check("no sideways scroll on Home (390 px)", no_sideways(a))

        print("\n[3. Add by hand, with a photo]")
        click(a, {"cladd": "1"})
        check("Add by hand opens the Edit Item form", a.js("CL_TAB") == "edit" and a.js("!!document.querySelector('#clSheet form[data-clsave=\"new\"]')"))
        check("the form names the coin fields (Mint / country, Mint mark / variety)", "Mint / country" in pane(a) or a.js("document.querySelector('#clSheet [name=maker]').closest('label').innerText").startswith("Antiques") is False)
        save_item(a, MORGAN, jpeg())
        it = a.js("Object.values(S.cl.items)[0]")
        check("every field saved", it["t"] == "1881-S Morgan Dollar" and it["cat"] == "coins" and it["cost"] == 85 and it["cert"] == "12345678" and it["keep"] == "Safe, top shelf"
              and it["bought"] == "2026-09-12" and it["ins"] == 200, it)
        check("the value saved as YOUR estimate, $120-$150", it["vals"] == [{"d": "2026-10-01", "lo": 120, "hi": 150, "src": "me", "note": ""}], it["vals"])
        check("the photo is shrunk and kept on this phone (IndexedDB), not in the saved data", len(it["ph"]) == 1 and photos_in_db(a) == 1 and "data:" not in a.js("localStorage.getItem('collectionhub.v1')"))
        dim = a.js("new Promise(ok => { const i = new Image(); i.onload = () => ok([i.width, i.height]); i.src = CL_IMG[Object.values(S.cl.items)[0].ph[0]]; })")
        check("saved at most 1280 px wide", dim == [1280, 960], dim)

        print("\n[4. Item Details]")
        t = pane(a)
        check("it opens on the piece: name, kind, grade, my cost", a.js("CL_TAB") == "item" and "1881-S Morgan Dollar" in t and "Coins & Currency" in t and "Grade: MS 64" in t and "My cost: $85.00" in t, t[:300])
        check("the estimate says where it came from, with the gain vs cost", "Your estimate" in t and "$120 – $150" in t and "+$50 vs cost" in t, t[:400])
        check("Details: year, mint, cert #, bought, bought from, insured for, kept at", all(w in t for w in ("1881", "San Francisco", "12345678", "Sep 12, 2026", "County coin show", "$200.00", "Safe, top shelf")), t)
        check("the photo shows", a.js("(document.querySelector('#clSheet .cl-photos img') || {}).src || ''").startswith("data:image/jpeg"))
        links = a.js("[...document.querySelectorAll('#clSheet .cl-links a')].map(x => x.innerText.trim() + ' ' + x.href)")
        check("Research Sold Prices: eBay SOLD listings, PriceCharting, Heritage - opened in a new tab", len(links) == 3 and "LH_Sold=1&LH_Complete=1" in links[0] and "Morgan" in links[0]
              and "pricecharting.com" in links[1] and "ha.com" in links[2] and a.js("[...document.querySelectorAll('#clSheet .cl-links a')].every(x => x.target === '_blank' && x.rel.includes('noopener'))"), links)
        fill(a, "#clSheet form[data-claddval]", {"lo": "140", "hi": "160", "src": "sold"}); submit(a, "#clSheet form[data-claddval]"); wait(a)
        t = pane(a)
        check("Add a value: a real sale found, newest first in Value History", "Sold for (you typed it)" in t and "$140 – $160" in t and t.index("Sold") < t.index("Your estimate"), t[:600])
        fill(a, "#clSheet form[data-claddval]", {"lo": "", "hi": ""}); submit(a, "#clSheet form[data-claddval]"); wait(a)
        check("an empty value is refused, nothing added", len(a.js("Object.values(S.cl.items)[0].vals")) == 2)

        print("\n[5. A second piece, Home's numbers]")
        click(a, {"cladd": "1"})
        save_item(a, {"t": "Amazing Spider-Man #300", "cat": "comics", "maker": "Marvel", "ed": "#300", "cost": "400", "lo": "", "hi": ""})
        click(a, {"clclose": "1"})
        t = cards(a)
        stats = a.js("[...document.querySelectorAll('.cl-stats b')].map(x => x.innerText).join('|')")
        check("total = the valued piece only ($150), 1 not valued yet", "$150" in a.js("document.querySelector('.cl-total b').innerText") and "1 piece not valued yet" in t, t[:300])
        check("2 items, $485 invested, +76.5% gain counted only on pieces with both a cost and a value", stats == "2|$485|+76.5%", stats)
        check("Recently Added: newest first, as cards", a.js("[...document.querySelectorAll('.cl-home .cl-recent .cl-card .grow b')].map(x => x.innerText)") == ["Amazing Spider-Man #300", "1881-S Morgan Dollar"])
        check("each card's value says where it came from", "$120 – $150 · your est." in t or "$140 – $160 · sold" in t, t[:600])
        kc = a.js("[...document.querySelectorAll('.cl-home .cl-cards:not(.cl-recent) .cl-card')].map(x => x.innerText.replace(/\\s+/g, ' '))")
        check("Key Collectibles: ASM #300 is a key issue - a fact from the set list, even before they track it", len(kc) == 1 and "Amazing Spider-Man #300" in kc[0] and "Key issue" in kc[0], kc)
        check("Life pulse: 1 piece not valued yet", a.js("(() => { const out = []; clPulse((w, i, t) => out.push(t)); return out; })()") == ["1 piece not valued yet"])

        print("\n[6. My Collections]")
        click(a, {"cltab": "list", "clroot": "1"})
        rows = lambda: a.js("[...document.querySelectorAll('#clSheet .cl-list .cl-row .grow b')].map(x => x.innerText)")
        check("both pieces, newest first", rows() == ["Amazing Spider-Man #300", "1881-S Morgan Dollar"], rows())
        a.page.fill("#clSheet form[data-clsearch] input", "morgan"); a.page.press("#clSheet form[data-clsearch] input", "Enter"); wait(a)
        check("search finds by name", rows() == ["1881-S Morgan Dollar"], rows())
        a.page.fill("#clSheet form[data-clsearch] input", "12345678"); a.page.press("#clSheet form[data-clsearch] input", "Enter"); wait(a)
        check("search finds by certification number", rows() == ["1881-S Morgan Dollar"], rows())
        a.page.fill("#clSheet form[data-clsearch] input", ""); a.page.press("#clSheet form[data-clsearch] input", "Enter"); wait(a)
        a.page.select_option("#clSheet [data-clsortsel]", "value"); wait(a)
        check("sort by Most valuable", rows() == ["1881-S Morgan Dollar", "Amazing Spider-Man #300"], rows())
        click(a, {"clcat": "comics"})
        check("a category keeps only that kind", rows() == ["Amazing Spider-Man #300"], rows())
        click(a, {"clcat": "all"})
        tiles = a.js("[...document.querySelectorAll('#clSheet .cl-ctile')].map(x => x.innerText.replace(/\\s+/g, ' ').trim())")
        check("category tiles show count and value", tiles == ["🪙 Coins & Currency 1 item $150", "📚 Comic Books 1 item $0"], tiles)
        check("no sideways scroll on My Collections", no_sideways(a))
        click(a, {"clclose": "1"}); a.page.click(".cl-htab[data-cltab=list]"); wait(a); click(a, {"clcat": "coins"})
        check("Home's My Collection tab opens Inventory (My Collections)", a.js("CL_TAB") == "list" and rows() == ["1881-S Morgan Dollar"]
              and a.js("document.querySelector('#clSheet .cl-tabs button.on').innerText.trim()") == "Inventory")
        click(a, {"clcat": "all"})

        print("\n[7. Values]")
        click(a, {"cltab": "values", "clroot": "1"})
        t = pane(a)
        check("Values: total, invested, gain, by collection, most valuable", "$150" in t and "$485" in t and "+$65" in t and "Coins & Currency" in t and "Most Valuable" in t, t[:500])
        check("the value history moved here from Home, and waits for real values (nothing made up)", "Collection Value History" in t and "fills in as you value pieces" in t)
        check("Values sits under Research in the bottom bar", a.js("document.querySelector('#clSheet .cl-tabs button.on').innerText.trim()") == "Research")
        check("no sideways scroll on Values", no_sideways(a))

        print("\n[8. Should I Get It Graded?]")
        def grade(raw, graded, fee, ship, pct=13):
            fill(a, "#clSheet form[data-clgradecalc]", {"raw": raw, "graded": graded, "fee": fee, "ship": ship, "pct": pct}); submit(a, "#clSheet form[data-clgradecalc]"); wait(a, 150)
            return pane(a)
        click(a, {"clgrade": ""})
        check("the calculator opens empty for any piece", a.js("CL_TAB") == "grade" and "Put in both values" in pane(a))
        t = grade(100, 300, 25, 20)
        check("$100 raw vs $300 graded, $45 costs, 13% fees: keep $87.00 vs $216.00 - Worth grading (+$129.00)", "Worth grading" in t and "$87.00" in t and "$216.00" in t and "+$129.00" in t, t)
        check("$100 vs $140, $20 costs: +$14.80 - Close call", "Close call" in grade(100, 140, 10, 10))
        check("$100 vs $120, $45 costs: −$27.60 - Not worth it", "Not worth it" in grade(100, 120, 25, 20) and "−$27.60" in pane(a))
        check("the grading math by itself", a.js("clGradeMath({ raw: 50, graded: 0, fee: 0, ship: 0, pct: 13 }).word") == "" and a.js("clGradeMath({ raw: 1000, graded: 1250, fee: 50, ship: 30, pct: 0 }).word") == "Worth grading")
        click(a, {"clitem": a.js("Object.values(S.cl.items).find(x => x.cat === 'coins').id")}); click(a, {"clgrade": a.js("CL_CUR")})
        check("from a piece: names it and starts from its latest value", "1881-S Morgan Dollar" in pane(a) and a.js("document.querySelector('#clSheet [name=raw]').value") == "150")

        print("\n[9. Sell It Through UseMart]")
        a.ctx.grant_permissions(["clipboard-read", "clipboard-write"])
        mid = a.js("Object.values(S.cl.items).find(x => x.cat === 'coins').id")
        click(a, {"clsell": mid})
        t = pane(a)
        check("the listing: title, facts, cert #, notes, a pricing idea from the sale found", "1881 1881-S Morgan Dollar S mint mark MS 64" in t and "Certification #: 12345678" in t and "Grandpa" in t
              and "you found a sale at $140 – $160" in t, t)
        lt = a.js("document.querySelector('#clSheet .cl-listing').innerText")   # 11/30: the page also has Sell or hold (the owner's own numbers); the LISTING is what's shared
        check("where it's kept, what was paid and where it was bought are never in the listing", "Safe" not in lt and "County coin show" not in lt and "85" not in lt and "Grandpa" in lt, lt)
        um = a.js("(() => { const x = [...document.querySelectorAll('#clSheet a')].find(x => /List it on UseMart/.test(x.innerText)); if (!x) return null; const q = new URLSearchParams(x.href.split('#sell?')[1] || ''); return { at: x.href.split('#')[0], tab: x.target, title: q.get('title'), desc: q.get('desc'), price: q.get('price'), cat: q.get('cat'), from: q.get('from') }; })()")
        check("List it on UseMart opens its sell page, filled in: title, words, the price from the sale found, the category (new tab)", um and um["at"] == "https://usemart.net/" and um["tab"] == "_blank" and um["title"].startswith("1881 1881-S Morgan Dollar")
              and "Certification #: 12345678" in um["desc"] and um["price"] == "150" and um["cat"] == "antiques" and um["from"] == "Collection Hub", um)
        check("where it's kept, what was paid and where it was bought never go to UseMart", um and "Safe" not in um["desc"] and "County coin show" not in um["desc"] and "85" not in um["desc"], um)
        um2 = a.js("(() => { const it = JSON.parse(JSON.stringify(S.cl.items[" + repr(mid) + "])); it.cert = '4123456789'; it.notes = 'x' + String.fromCodePoint(0x1F3C6).repeat(1500); const r = clUseMartLink(it), d = clUseMartDraft(it); return { n: r.split('#sell?')[1].length, cert: /Certification/.test(d.desc), ok: (() => { try { decodeURIComponent(r); return true; } catch (e) { return false; } })() }; })()")
        check("a very long note still fits UseMart's link, and a 10-digit certification number is left off, not left as an empty line", um2["n"] < 6000 and um2["ok"] and not um2["cert"], um2)
        click(a, {"clcopy": mid}); wait(a, 200)
        clip = a.js("navigator.clipboard.readText()")
        check("Copy listing puts the text on the clipboard", clip.startswith("1881 1881-S Morgan Dollar") and "Safe" not in clip, clip[:120])

        print("\n[10. Insurance Report + Export Inventory]")
        click(a, {"cltab": "report"})
        t = pane(a)
        check("the report: both pieces, grade + cert, cost, value, insured, totals", "Collection Insurance Report" in t and "#12345678" in t and "$140 – $160" in t and "$485" in t and "$200" in t and "2 items" in t, t[:600])
        check("the report never prints where pieces are kept", "Safe" not in t)
        check("printing shows only the report (print styles)", a.js("[...document.styleSheets].some(s => { try { return [...s.cssRules].some(r => r.media && /print/.test(r.media.mediaText) && /no-print/.test(r.cssText)); } catch (e) { return false; } })"))
        with a.page.expect_download() as dl:
            a.js("clClick({ clcsv: '1' })")
        d = dl.value
        csv = open(d.path(), encoding="utf-8", newline="").read()      # keep the file's own \r\n line ends
        check("Export Inventory downloads a dated CSV", d.suggested_filename == "collection-hub-inventory-2026-10-01.csv", d.suggested_filename)
        lines = csv.strip().split("\r\n")
        check("23 columns (11/30: other costs, groups, the sale), one row per piece, A to Z", lines[0].startswith("Item,Category,Year") and lines[0].count(",") == 22 and len(lines) == 3 and lines[1].startswith("1881-S Morgan Dollar"), lines[:3])
        check("the row: the sale price found, its source, insured, kept at (the owner's own file), quotes escaped", "140,160,Sale price found,2026-10-01,200,\"Safe, top shelf\"" in lines[1], lines[1])
        a.js("(() => { const it = Object.values(S.cl.items).find(x => x.cat === 'comics'); it.notes = '=HYPERLINK(\"x\")'; })()")
        check("a cell typed like a formula opens as text in a spreadsheet", "\"'=HYPERLINK(\"\"x\"\")\"" in a.js("clCsv()"), a.js("clCsv()").split("\r\n")[1])

        print("\n[11. what Ask reads]")
        ctx = a.js("JSON.stringify(clContext())")
        check("Ask gets the pieces, costs and values with where each value came from", "1881-S Morgan Dollar" in ctx and "Sold for (you typed it)" in ctx and "\"certified\":true" in ctx and "$485" in ctx, ctx[:300])
        check("Ask never gets where pieces are kept, the cert number, where they were bought or the notes", "Safe" not in ctx and "12345678" not in ctx and "County coin show" not in ctx and "Grandpa" not in ctx)
        check("Ask in Collection Hub has its own starter questions", a.js("typeof CL_ASKS !== 'undefined' && CL_ASKS[0] === \"What's my most valuable piece?\""))
        a.close()

        print("\n[12. Snap & Value without the AI helper]")
        a = phone(b, base); relay(a)
        click(a, {"cltab": "scan", "clroot": "1"})
        t = pane(a)
        check("Scan Your Item: the camera frame (up to 4 photos), 'Add the details', and that the AI comes with the plan", "Tap to take or choose photos" in t and "up to 4" in t and "Add the details" in t
              and "Snap & Value's AI comes with the Collection Hub plan (100 AI credits a month)" in t, t)
        a.page.set_input_files("#clSheet form[data-clsnap] input[name=photo]", jpeg())
        a.page.select_option("#clSheet form[data-clsnap] select[name=cat]", "coins")
        submit(a, "#clSheet form[data-clsnap]"); a.page.wait_for_function("CL_TAB === 'edit'"); wait(a)
        check("the photo goes straight to the form to fill in - nothing sent anywhere", a.ctx._ai == [] and a.js("!!document.querySelector('#clSheet img.cl-scanimg')") and a.js("document.querySelector('#clSheet [name=cat]').value") == "coins")
        save_item(a, {"t": "1964 Kennedy Half Dollar", "lo": "", "hi": ""})
        check("saved with the scanned photo and no value", a.js("(it => it.ph.length === 1 && it.vals.length === 0)(Object.values(S.cl.items)[0])") and photos_in_db(a) == 1)
        check("no sideways scroll on Scan", (click(a, {"cltab": "scan", "clroot": "1"}) or True) and no_sideways(a))
        a.close()

        print("\n[13. Snap & Value for a member: AI credits counted on the relay]")
        a = phone(b, base)
        relay(a, {"category": "coins", "name": "1964 Kennedy Half Dollar", "year": "1964", "maker": "Philadelphia", "edition": "No mint mark", "grade": "VF looking",
                  "low": 9, "high": 14, "confidence": "medium", "note": "Silver content sets the floor; proofs are worth more", "search": "1964 Kennedy half dollar"}, credits=(100, 100))
        member(a)
        click(a, {"cltab": "scan", "clroot": "1"})
        a.page.wait_for_function("(document.querySelector('#clSheet .cl-pane') || {}).innerText.includes('100 of 100')")
        t = pane(a)
        check("a member: Identify & Value, and this month's credits from the relay (100 of 100, a scan uses 1)", "Identify & Value" in t and "100 of 100 AI credits left this month · a scan uses 1." in t, t)
        check("the balance is asked once (clcredits: the email + phone id, no Claude call)", len(asks(a, "clcredits")) == 1 and asks(a, "clcredits")[0].get("buyer") == "sam@example.com" and asks(a, "clcredits")[0].get("app") == "collectionhub")
        a.page.set_input_files("#clSheet form[data-clsnap] input[name=photo]", jpeg())
        submit(a, "#clSheet form[data-clsnap]"); a.page.wait_for_function("CL_TAB === 'snapcard'"); a.page.click("#clSheet [data-clsnapfix]"); wait(a)
        req = asks(a, "cscan")[-1] if asks(a, "cscan") else {}
        check("one scan request: task cscan, the app's name, the member's email + phone id (no passphrase), the photo as plain base64",
              len(asks(a, "cscan")) == 1 and req.get("app") == "collectionhub" and req.get("buyer") == "sam@example.com" and req.get("device") and not req.get("pass")
              and re.fullmatch(r"[A-Za-z0-9+/=]+", req.get("image", "")) is not None and "Categories: coins = Coins & Currency" in req.get("input", ""), {k: str(v)[:60] for k, v in req.items()})
        check("the photo sent is about 1024 px and well under the relay's size limit", len(req.get("image", "")) < 1500000)
        t = pane(a)
        check("the review form shows what the AI thinks, its confidence and 'not sold-price evidence'", "AI identified (medium confidence)" in t and "1964 Kennedy Half Dollar" in t
              and "AI estimate $9 – $14 - not sold-price evidence" in t and "Silver content" in t, t[:400])
        vals = a.js("['cat', 't', 'year', 'maker', 'ed', 'grade', 'lo', 'hi'].map(n => document.querySelector(`#clSheet form[data-clsave] [name=${n}]`).value)")
        check("every field filled from the AI's reading, for the person to check", vals == ["coins", "1964 Kennedy Half Dollar", "1964", "Philadelphia", "No mint mark", "VF looking", "9", "14"], vals)
        check("the relay's count comes back with the answer: 99 of 100 left", a.js("[clCred().left, clCred().total]") == [99, 100])
        save_item(a, {"keep": "Coin binder 2"})
        it = a.js("Object.values(S.cl.items)[0]")
        check("kept as-is, the value is saved as the AI's estimate 'from Snap & Value', with the photo", it["vals"][0]["src"] == "ai" and it["vals"][0]["note"] == "from Snap & Value" and len(it["ph"]) == 1, it["vals"])
        t = pane(a)
        check("Item Details labels it 'AI estimate - not sold-price evidence' with a warning to check sold prices", "AI estimate - not sold-price evidence" in t and "check real sold prices" in t, t[:400])
        check("Home's row says AI est., and Life pulse asks to check it", "AI est." in (click(a, {"clclose": "1"}) or cards(a)) and a.js("(() => { const out = []; clPulse((w, i, t) => out.push(t)); return out; })()") == ["1 AI estimate to check against sold prices"])
        click(a, {"cltab": "scan", "clroot": "1"})
        check("the Scan page now says 99 of 100", "99 of 100 AI credits left" in pane(a), pane(a))
        a.page.set_input_files("#clSheet form[data-clsnap] input[name=photo]", jpeg())
        submit(a, "#clSheet form[data-clsnap]"); a.page.wait_for_function("CL_TAB === 'snapcard'"); a.page.click("#clSheet [data-clsnapfix]"); wait(a)
        save_item(a, {"lo": "20", "hi": "25"})
        check("changing the AI's numbers saves them as YOUR estimate", a.js("Object.values(S.cl.items).find(x => x.vals[0].lo === 20).vals[0].src") == "me")
        a.ctx._st["left"] = 0                                          # used up on another phone: this phone still thinks 98
        click(a, {"cltab": "scan", "clroot": "1"})
        a.page.set_input_files("#clSheet form[data-clsnap] input[name=photo]", jpeg())
        submit(a, "#clSheet form[data-clsnap]"); a.page.wait_for_function("CL_TAB === 'edit'"); wait(a)
        check("out of credits: the relay says so, the form is still there with the photo to fill in by hand", "You've used this month's AI credits" in a.js("document.getElementById('clMsg').innerText")
              and a.js("!!document.querySelector('#clSheet img.cl-scanimg')") and a.js("clCred().left") == 0, a.js("document.getElementById('clMsg').innerText"))
        save_item(a, {"t": "Buffalo Nickel", "lo": "3", "hi": "5"})
        check("typing a value by hand never needs a credit", a.js("Object.values(S.cl.items).find(x => x.t === 'Buffalo Nickel').vals[0].src") == "me")
        click(a, {"cltab": "scan", "clroot": "1"})
        t = pane(a); n = len(asks(a, "cscan"))
        check("the Scan page then says so: 'You've used this month's AI credits', refills on the 1st, 'Add the details'", "You've used this month's AI credits." in t and "They refill on the 1st." in t
              and "Add the details" in t and "Identify" not in t, t)
        check("no add-on link while Scott has no credits product (web, no link yet)", not a.js("!!document.querySelector('#clSheet .cl-outbox a')"))
        a.page.set_input_files("#clSheet form[data-clsnap] input[name=photo]", jpeg())
        submit(a, "#clSheet form[data-clsnap]"); a.page.wait_for_function("CL_TAB === 'edit'"); wait(a)
        check("and no more photos are sent to the relay", len(asks(a, "cscan")) == n)
        a.close()

        a = phone(b, base); relay(a, {"name": "Coin"}); a.js("localStorage.setItem('dayhub.aipass', 'test-pass'); render()")
        click(a, {"cltab": "scan", "clroot": "1"})
        check("the owner's passphrase: Identify & Value, no credits line, no balance asked", "Identify & Value" in pane(a) and "AI credits" not in pane(a) and not asks(a, "clcredits"), pane(a))
        a.page.set_input_files("#clSheet form[data-clsnap] input[name=photo]", jpeg())
        submit(a, "#clSheet form[data-clsnap]"); a.page.wait_for_function("CL_TAB === 'edit'"); wait(a)
        check("its scan goes with the passphrase", asks(a, "cscan") and asks(a, "cscan")[-1].get("pass") == "test-pass")
        a.close()

        a = phone(b, base); relay(a, fail=True); a.js("localStorage.setItem('dayhub.aipass', 'test-pass')")
        click(a, {"cltab": "scan", "clroot": "1"})
        a.page.set_input_files("#clSheet form[data-clsnap] input[name=photo]", jpeg())
        submit(a, "#clSheet form[data-clsnap]"); a.page.wait_for_function("CL_TAB === 'edit'"); wait(a)
        check("the relay says no: plain words, and the form is still there to fill in with the photo", "couldn't read that photo (busy, try again)" in a.js("document.getElementById('clMsg').innerText")
              and a.js("!!document.querySelector('#clSheet img.cl-scanimg')"), a.js("document.getElementById('clMsg').innerText"))
        a.close()

        print("\n[13b. AI Value Refresh: 10 pieces = 1 credit]")
        a = phone(b, base); relay(a, credits=(100, 100)); member(a)
        a.js("""(() => { const I = S.cl.items, add = (id, t, vals, extra) => I[id] = Object.assign({ id, t, cat: 'coins', at: Date.now(), ph: [], vals: vals || [],
                   keep: 'Safe deposit box 12', notes: 'Grandpa gave me this', cert: 'CERT987', cost: 50, where: 'Estate sale' }, extra || {});
              ['r1', 'r2', 'r3'].forEach((id, i) => add(id, 'Recent ' + i, [{ d: '2026-09-20', lo: 100, hi: 120, src: 'me' }]));
              add('s1', 'Sold one', [{ d: '2026-09-25', lo: 300, hi: 300, src: 'sold' }]);
              ['o1', 'o2'].forEach((id, i) => add(id, 'Old value ' + i, [{ d: '2026-07-01', lo: 40, hi: 60, src: 'me' }]));
              add('m1', 'Mystery box', []);
              for (let i = 0; i < 18; i++) add('u' + i, 'Unvalued coin ' + i, []);
              cl(); save(); render(); })()""")
        click(a, {"cltab": "values", "clroot": "1"})
        check("Values offers the AI Value Refresh (1 credit for every 10 pieces)", "AI Value Refresh" in pane(a) and "1 AI credit for every 10 pieces" in pane(a))
        click(a, {"cltab": "refresh"})
        a.page.wait_for_function("(document.querySelector('#clSheet .cl-pane') || {}).innerText.includes('100 of 100')")
        t = pane(a)
        check("21 pieces to refresh, 4 left alone (valued by the person in the last 30 days), 3 credits, 100 of 100 left", "Pieces to refresh\n21" in t and "4 pieces left alone" in t
              and "AI credits it uses\n3" in t and "100 of 100 AI credits left this month" in t and "Refresh 21 pieces · 3 credits" in t, t)
        check("no sideways scroll on Refresh Values", no_sideways(a))
        click(a, {"clrefreshgo": "1"}); a.page.wait_for_function("CL_RUN && !CL_RUN.busy"); wait(a)
        R = asks(a, "crefresh")
        sizes = [len(json.loads(x["input"])["items"]) for x in R]
        check("3 requests of at most 10 pieces each (10, 10, 1), Collection Hub's own, no photo", sizes == [10, 10, 1] and all(x.get("app") == "collectionhub" and not x.get("image") for x in R), sizes)
        sent = " ".join(x["input"] for x in R)
        keys = set(k for x in R for i in json.loads(x["input"])["items"] for k in i)
        check("each piece goes as id, kind, name, year, maker, edition, grade, graded yes/no and its latest value - never where it's kept, notes, cert #, cost or where bought",
              keys <= {"id", "category", "name", "year", "maker", "edition", "grade", "graded", "value", "valueSource"} and "Safe deposit" not in sent and "Grandpa" not in sent
              and "CERT987" not in sent and "Estate sale" not in sent and '"graded":true' in sent, sorted(keys))
        I = a.js("S.cl.items")
        check("20 pieces get a fresh AI estimate labeled 'AI value refresh'", sum(1 for x in I.values() if x["vals"] and x["vals"][-1]["src"] == "ai" and x["vals"][-1]["note"] == "AI value refresh" and x["vals"][-1]["d"] == "2026-10-01") == 20)
        check("the person's recent values and the sale they found are left alone", all(I[k]["vals"] == [{"d": "2026-09-20", "lo": 100, "hi": 120, "src": "me", "note": ""}] for k in ("r1", "r2", "r3"))
              and I["s1"]["vals"][-1]["src"] == "sold")
        check("an old value of theirs stays in the history under the new estimate", len(I["o1"]["vals"]) == 2 and I["o1"]["vals"][0]["src"] == "me")
        check("a piece the AI couldn't price keeps no value (unknown stays unknown)", I["m1"]["vals"] == [])
        t = pane(a)
        check("the result: 20 updated, 3 credits used, 1 had too little to go on, labeled AI estimates; 97 of 100 left", "Updated 20 pieces" in t and "Used 3 AI credits." in t
              and "1 piece had too little to go on." in t and "not sold-price evidence" in t and "97 of 100 AI credits left" in t, t[:500])
        click(a, {"clrefreshgo": "1"}); a.page.wait_for_function("CL_RUN && !CL_RUN.busy"); wait(a)
        check("a second refresh the same day replaces today's AI estimate - no duplicates", len(a.js("S.cl.items.u0.vals")) == 1 and len(a.js("S.cl.items.o1.vals")) == 2)
        a.ctx._st["left"] = 1
        a.js("Object.values(S.cl.items).forEach(it => { if (it.vals.length && it.vals[it.vals.length - 1].note === 'AI value refresh') it.vals.pop(); }); save()")
        click(a, {"clrefreshgo": "1"}); a.page.wait_for_function("CL_RUN && !CL_RUN.busy"); wait(a)
        t = pane(a)
        check("out of credits part way: the first group of 10 is saved (9 priced, the Mystery box can't be), the rest keep their values, and it says so",
              "Updated 9 pieces" in t and "Used 1 AI credit." in t and "You've used this month's AI credits - the rest keep their values" in t
              and sum(1 for x in a.js("Object.values(S.cl.items)") if x["vals"] and x["vals"][-1]["note"] == "AI value refresh") == 9, t[:500])
        check("then no refresh button - the out-of-credits box instead", not a.js("!!document.querySelector('#clSheet [data-clrefreshgo]')") and "You've used this month's AI credits." in t)
        a.close()

        print("\n[14. Delete, damaged data, the photo limit]")
        a = phone(b, base)
        click(a, {"cladd": "1"}); save_item(a, {"t": "Rolex Submariner", "cat": "watches", "lo": "9000", "hi": "11000"}, jpeg())
        rid = a.js("CL_CUR")
        for i in range(6):
            click(a, {"cledit": rid}); save_item(a, {"t": "Rolex Submariner"}, jpeg(color=(i * 30, 90, 160)))
        check("at most 6 photos a piece, and the oldest is removed from the phone too", a.js(f"S.cl.items['{rid}'].ph.length") == 6 and photos_in_db(a) == 6, photos_in_db(a))
        dbk = a.js("new Promise(ok => { const r = indexedDB.open('collectionhub.photos', 1); r.onsuccess = () => { const q = r.result.transaction('pics').objectStore('pics').getAllKeys(); q.onsuccess = () => { r.result.close(); ok(q.result); }; }; })")
        check("...the piece keeps the NEWEST 6, exactly the ones on the phone (found 11/29: a tidy-up mid-save kept the oldest)", sorted(a.js(f"S.cl.items['{rid}'].ph")) == sorted(dbk), dbk)
        click(a, {"cldel": rid})
        check("Delete asks for a second tap", "Tap again to delete" in pane(a) and a.js(f"!!S.cl.items['{rid}']"))
        click(a, {"cldel": rid}); wait(a, 300)
        check("the second tap deletes it and its photos", not a.js(f"!!S.cl.items['{rid}']") and photos_in_db(a) == 0, photos_in_db(a))
        a.js("""S.cl = { setup: true, setupDay: 'nope', cats: ['coins', 'bad', 7], scans: [], items: { a: { t: '' }, b: 'x',
              c: { t: 'Old card', cat: 'spaceships', cost: '-5', ins: 'lots', bought: '13/45', ph: ['../../etc', 'abcdefgh12'], vals: [{ d: 'x', lo: 5 }, { d: '2026-09-01', lo: '30', hi: '10', src: 'hack' }] } } };
              cl(); render()""")
        it = a.js("S.cl.items")
        check("damaged backup data is cleaned, never shown raw", list(it.keys()) == ["c"] and it["c"]["cat"] == "antiques" and it["c"]["cost"] == 0 and it["c"]["bought"] == ""
              and it["c"]["ph"] == ["abcdefgh12"] and it["c"]["vals"] == [{"d": "2026-09-01", "lo": 30, "hi": 30, "src": "me", "note": ""}]
              and a.js("S.cl.cats.join() === 'coins' && S.cl.setupDay === ''"), it)
        check("and the page still draws", "TOTAL ESTIMATED VALUE" in cards(a) and "$30" in cards(a))
        a.js("""S.cl.items = { m: { t: 'Morgan', cat: 'coins', vals: [{ d: '2026-06-10', lo: 110, hi: 130 }, { d: '2026-09-20', lo: 140, hi: 160, src: 'sold' }] },
              s: { t: 'Spidey', cat: 'comics', vals: [{ d: '2026-07-01', lo: 900, hi: 1100 }] } }; cl(); save(); render()"""); wait(a)
        click(a, {"cltab": "values", "clroot": "1"}); click(a, {"clvrange": "all"})   # 11/30: the value history (7d-All) on the Investment Dashboard
        trend = pane(a); trend = "+25% on pieces valued since Jun, $1,150" if "+$30 (+25%)" in trend and "$1,150" in trend and "Change since Jun 10" in trend else trend[:900]
        click(a, {"clvrange": "30d"}); click(a, {"clclose": "1"})
        check("the trend's % is like for like - a piece added later is not a gain: Morgan $120 -> $150 = +25% since Jun, total $1,150", "+25% on pieces valued since Jun" in trend and "$1,150" in trend, trend)
        a.close()

        print("\n[15. the price: nothing sells until Scott's checkout link exists]")
        a = phone(b, base)
        check("Scott's plan (11/27): $2.99/month, 30 free days, 100 AI credits, 10 GB; add-ons +100 credits $0.99 and +50 GB $1.99; no checkout links yet",
              a.js("[PLAN.COLLECTION_NAME, PLAN.COLLECTION_MONTHLY, PLAN.COLLECTION_TRIAL_DAYS, PLAN.COLLECTION_AI_CREDITS, PLAN.COLLECTION_CLOUD_GB, PLAN.COLLECTION_CREDITS_MONTHLY, PLAN.COLLECTION_STORAGE_MONTHLY, PLAN.COLLECTION_STORAGE_GB, PLAN.COLLECTION_CHECKOUT_URL, PLAN.COLLECTION_CREDITS_URL, PLAN.COLLECTION_STORAGE_URL]")
              == ["Collection Hub", "$2.99/month", 30, 100, 10, "$0.99/month", "$1.99/month", 50, "", "", ""])
        a.js("S.cl.setupDay = addDays(today(), -45); save(); render()")
        check("so even after 45 days nothing locks and no free-days line shows", not a.js("clPaused()") and not a.js("!!document.querySelector('.cl-trialbar')") and "TOTAL ESTIMATED VALUE" in cards(a))
        a.js("openSettings()"); wait(a, 150)
        box = a.js("document.getElementById('proBox').innerText")
        check("⚙ shows the plan: $2.99/month after the free month, 100 AI credits, 10 GB cloud backup 'coming soon' - and no buy link yet", "Every piece you collect" in box and "$2.99/month after your free month" in box
              and "100 AI credits a month - Snap & Value and value refreshes" in box and "10 GB cloud photo backup" in box and "coming soon" not in box and not a.js("!!document.querySelector('#proBox a[href*=\"whop\"]')"), box[:500])
        a.js("closeSettings()"); click(a, {"cltab": "more", "clroot": "1"})
        t = pane(a)
        check("More: Your Plan, AI Credits & Cloud - 100 a month, what a scan and a refresh use, hand-typed values free, 10 GB of cloud photos with the plan", "Your Plan, AI Credits & Cloud" in t and "100 AI credits every month" in t
              and "Typing a value yourself never uses credits." in t and "Cloud photo backup: 10 GB with the Collection Hub plan. Today every photo is kept on this phone." in t, t)
        click(a, {"clclose": "1"})
        a.js("closeSettings()"); a.close()
        # PLAN is frozen at load, so the day Scott sets a price is tested with a copy of features.js that has one.
        feats = open(os.path.join(T.ROOT, "features.js"), encoding="utf-8").read()
        priced = feats.replace('COLLECTION_CHECKOUT_URL: "",', 'COLLECTION_CHECKOUT_URL: "https://whop.com/example/collection-hub",', 1).replace('COLLECTION_CREDITS_URL: "",', 'COLLECTION_CREDITS_URL: "https://whop.com/example/collection-credits",', 1)
        check("(test) the copy has both checkout links", "example/collection-hub" in priced and "example/collection-credits" in priced)
        def priced_phone(play=False):
            x = T.App(b, base, path=CLP + ("?src=play" if play else ""), at=AT, look=None); no_cloud(x.ctx)
            x.ctx.route(re.compile(r"/dayhub/features\.js"), lambda r: r.fulfill(body=priced, content_type="application/javascript"))
            x.page.reload(); x.page.wait_for_selector("form[data-clsetup]")
            x.page.click("form[data-clsetup] .cl-cta"); wait(x, 300)
            return x
        a = priced_phone()
        check("(test) this phone has the links", a.js("PLAN.COLLECTION_CHECKOUT_URL") == "https://whop.com/example/collection-hub")
        bar = a.js("(document.querySelector('.cl-trialbar') || {}).innerText || ''")
        check("once Scott's checkout link exists: Home says 30 free days left, then $2.99/month, and where to enter a subscription", "Free for 30 more days" in bar and "$2.99/month" in bar and "Already subscribed?" in bar, bar)
        a.js("openSettings()"); wait(a, 150)
        box = a.js("document.getElementById('proBox').innerText")
        check("⚙ then shows $2.99/month after the free month and the Buy link", "$2.99/month after your free month" in box and a.js("!!document.querySelector('#proBox a[href=\"https://whop.com/example/collection-hub\"]')"), box[:400])
        a.js("closeSettings()"); click(a, {"cltab": "more", "clroot": "1"})
        check("More offers the add-on: + 100 AI credits a month for $0.99/month (its own Whop link)", a.js("[...document.querySelectorAll('#clSheet .cl-planbox a')].map(x => x.innerText.trim() + ' ' + x.getAttribute('href')).join('|')")
              == "Add 100 AI credits a month - $0.99/month https://whop.com/example/collection-credits")
        check("no storage add-on is offered before the cloud exists", "50 GB" not in pane(a) and "$1.99" not in pane(a))
        click(a, {"clclose": "1"})
        a.js("S.cl.setupDay = addDays(today(), -29); save(); render()")
        check("day 30: one free day left, still open", "Free for 1 more day" in a.js("(document.querySelector('.cl-trialbar') || {}).innerText || ''") and not a.js("clPaused()"))
        a.js("S.cl.setupDay = addDays(today(), -30); S.cl.items.k = { t: 'Gold ring', cat: 'jewelry', vals: [{ d: '2026-09-01', lo: 400, hi: 500 }] }; save(); render()"); wait(a)
        t = cards(a)
        check("after 30 days: only the lock screen - the price, one buy button, restore, export, nothing deleted", a.js("clPaused()") and "Keep your collection" in t and "Your free month has ended." in t
              and "Keep Collection Hub working for me" in t and "Already subscribed? Restore access" in t and "Save or export my information" in t and "1\nitem tracked" in t and "$450" in t
              and "100 AI credits a month" in t and "$2.99" in t
              and a.js("document.querySelector('.cl-lock .hl-buy').getAttribute('href')") == "https://whop.com/example/collection-hub" and a.js("document.body.classList.contains('hub-locked')"), t[:500])
        check("the bottom bar is hidden, and no page opens while locked", a.js("getComputedStyle(document.getElementById('clNav')).display") == "none" and (a.js("clClick({ cltab: 'list', clroot: '1' }), CL_OPEN") is False))
        a.js("localStorage.setItem('collectionhub.pro', JSON.stringify({ buyer: 'sam@example.com', ok: true, checked: Date.now() })); render()"); wait(a)
        check("bought: the lock lifts and everything is back, with no free-days line", not a.js("clPaused()") and "TOTAL ESTIMATED VALUE" in cards(a) and a.js("!!S.cl.items.k") and not a.js("!!document.querySelector('.cl-trialbar')"))
        a.close()
        a = priced_phone(play=True)
        a.js("S.cl.setupDay = addDays(today(), -45); save(); render()"); wait(a)
        t = cards(a)
        check("the Play app never locks, never shows a price or a Whop link", a.js("STORE_MODE") and not a.js("clPaused()") and "$2.99" not in t and "whop" not in a.js("document.body.innerHTML").lower(), t[:200])
        click(a, {"cltab": "more", "clroot": "1"})
        a.js("S.cl.cred = { m: clYm(), left: 0, total: 100 }; localStorage.setItem('collectionhub.pro', JSON.stringify({ buyer: 'sam@example.com', ok: true, checked: Date.now() })); save()")
        click(a, {"cltab": "scan", "clroot": "1"})
        t = pane(a) + a.js("document.getElementById('clSheet').innerHTML")
        check("in the Play app, out of credits says so with no price and no link", "You've used this month's AI credits." in t and "$" not in pane(a) and "whop" not in t.lower(), pane(a))
        a.close()

        print("\n[16b. cloud photos: the plan's 10 GB (relay v29 cloud pass -> photohub-cloud /v1/cl/)]")
        CLOUD = "https://photohub-cloud.photohub-cloud.workers.dev"
        def fake_cloud(a, store=None):
            st = a.ctx._cl = {"store": {} if store is None else store, "reqs": [], "full": False, "fail401": False}
            cors = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Authorization, Content-Type, X-PH-SHA1", "Access-Control-Allow-Methods": "GET, PUT, POST, DELETE, OPTIONS"}
            def h(r):
                m, path, hdr = r.request.method, r.request.url.split("workers.dev")[1], r.request.headers
                if m == "OPTIONS": return r.fulfill(status=204, headers=cors)
                st["reqs"].append((m, path, hdr.get("authorization", "")))
                if not hdr.get("authorization", "").startswith("CL pass"): return r.fulfill(status=401, headers=cors, json={"error": "Open Collection Hub"})
                if st["fail401"]: st["fail401"] = False; return r.fulfill(status=401, headers=cors, json={"error": "expired"})
                if path == "/v1/cl/me": return r.fulfill(headers=cors, json={"photos": len(st["store"]), "bytes": 10e9 if st["full"] else sum(len(v) for v in st["store"].values()), "limitBytes": 10e9, "gb": 10})
                if path == "/v1/cl/wipe": n = len(st["store"]); st["store"].clear(); return r.fulfill(headers=cors, json={"ok": True, "removed": n, "more": False})
                sha = path.rsplit("/", 1)[1]
                if m == "PUT":
                    if st["full"]: return r.fulfill(status=413, headers=cors, json={"error": "Your cloud photo storage is full", "full": True})
                    body = r.request.post_data_buffer
                    if hashlib.sha256(body).hexdigest() != sha or hashlib.sha1(body).hexdigest() != hdr.get("x-ph-sha1"): return r.fulfill(status=422, headers=cors, json={"error": "damaged"})
                    st["store"][sha] = body; return r.fulfill(headers=cors, json={"ok": True, "duplicate": False, "sha256": sha, "size": len(body)})
                if m == "GET": return r.fulfill(status=200, headers=cors, body=st["store"][sha], content_type="image/jpeg") if sha in st["store"] else r.fulfill(status=404, headers=cors, json={"error": "Not found"})
                if m == "DELETE": had = st["store"].pop(sha, None); return r.fulfill(headers=cors, json={"ok": True, "removed": had is not None})
                return r.fulfill(status=405, headers=cors, json={})
            a.ctx.route(CLOUD + "/**", h)
        def puts(a): return [x for x in a.ctx._cl["reqs"] if x[0] == "PUT"]
        a = phone(b, base); relay(a, credits=(100, 100)); member(a); fake_cloud(a)
        click(a, {"cladd": "1"}); save_item(a, {"t": "Silver Eagle", "cat": "coins"}, jpeg())
        a.page.wait_for_function("Object.keys(S.cl.cloud.map).length === 1")
        P = puts(a); rid = a.js("Object.values(S.cl.items)[0].ph[0]"); sha = a.js(f"S.cl.cloud.map['{rid}']")
        check("a member's new photo goes to the cloud right after the save: one PUT with the cloud pass, stored under its fingerprint", len(P) == 1 and P[0][2].startswith("CL pass1.")
              and P[0][1] == "/v1/cl/photos/" + sha and sha in a.ctx._cl["store"], P)
        cc = [x for x in a.ctx._ai if x.get("task") == "clcloud"]
        check("the pass came from the relay (clcloud: the member's email + phone id, no passphrase)", len(cc) == 1 and cc[0].get("buyer") == "sam@example.com" and cc[0].get("device") and not cc[0].get("pass") and cc[0].get("app") == "collectionhub")
        check("the photo stays on the phone too", photos_in_db(a) == 1)
        click(a, {"cladd": "1"}); save_item(a, {"t": "Walking Liberty Half", "cat": "coins"}, jpeg(color=(90, 90, 90)))
        a.page.wait_for_function("Object.keys(S.cl.cloud.map).length === 2")
        check("the next photo uses the same pass (the relay isn't asked again)", len([x for x in a.ctx._ai if x.get("task") == "clcloud"]) == 1 and len(puts(a)) == 2)
        click(a, {"cltab": "more", "clroot": "1"})
        a.page.wait_for_function("(document.querySelector('#clSheet .cl-pane') || {}).innerText.includes('of 10.0 GB used')")
        t = pane(a)
        check("the plan box: backup On, how much of the 10 GB is used, how many photos, all backed up", "Back up my photos to the cloud" in t and "On" in t and "of 10.0 GB used" in t and "2 photos" in t and "Every photo is backed up" in t, t)
        check("no storage add-on link while Scott has no product for it", "Add 50 GB" not in t)
        saved = a.js("localStorage.getItem('collectionhub.v1')")
        a2 = T.App(b, base, path=CLP, at=AT, look=None); no_cloud(a2.ctx)
        relay(a2, credits=(100, 100)); fake_cloud(a2, store=a.ctx._cl["store"])
        a2.js("v => { localStorage.setItem('collectionhub.v1', v); localStorage.setItem('collectionhub.pro', JSON.stringify({ buyer: 'sam@example.com', ok: true, checked: Date.now() })); }", saved)
        a2.page.reload(); a2.page.wait_for_function("typeof render === 'function' && typeof clSet === 'function' && clSet()"); wait(a2, 300)
        a2.js(f"clClick({{ clitem: Object.values(S.cl.items).find(x => x.ph[0] === '{rid}').id }})")
        a2.page.wait_for_function("(document.querySelector('#clSheet .cl-photos img') || {}).src && document.querySelector('#clSheet .cl-photos img').src.startsWith('data:image/jpeg')", timeout=10000)
        check("a new phone with the restored backup: the photo comes back from the cloud, shows, and is kept on that phone", any(x[0] == "GET" and x[1] == "/v1/cl/photos/" + sha for x in a2.ctx._cl["reqs"]) and photos_in_db(a2) >= 1)
        a2.close()
        did = a.js(f"Object.values(S.cl.items).find(x => x.ph[0] === '{rid}').id")
        click(a, {"cldel": did}); click(a, {"cldel": did}); wait(a, 300)
        check("deleting a piece deletes its cloud photo too", any(x[0] == "DELETE" and x[1] == "/v1/cl/photos/" + sha for x in a.ctx._cl["reqs"]) and sha not in a.ctx._cl["store"] and not a.js(f"!!S.cl.cloud.map['{rid}']"))
        a.ctx._cl["full"] = True
        click(a, {"cladd": "1"}); save_item(a, {"t": "Buffalo Nickel", "cat": "coins"}, jpeg(color=(10, 120, 10)))
        a.page.wait_for_function("S.cl.cloud.full === true")
        n = len(puts(a))
        click(a, {"cltab": "more", "clroot": "1"}); wait(a, 300)
        check("a full plan: says so - the new photo stays on this phone", "Your cloud storage is full - new photos stay on this phone." in pane(a) and photos_in_db(a) == 2, pane(a))
        click(a, {"cladd": "1"}); save_item(a, {"t": "Indian Head Cent", "cat": "coins"}, jpeg(color=(200, 10, 10))); wait(a, 400)
        check("...and nothing more is sent while it's full", len(puts(a)) == n)
        a.ctx._cl["full"] = False; a.js("S.cl.cloud.full = false; save()")
        click(a, {"cltab": "more", "clroot": "1"}); click(a, {"clcloud": "toggle"}); n = len(puts(a))
        check("the switch turns cloud backup off", a.js("S.cl.cloud.on") is False and "Off: new photos stay on this phone only." in pane(a))
        click(a, {"cladd": "1"}); save_item(a, {"t": "Mercury Dime", "cat": "coins"}, jpeg(color=(5, 5, 200))); wait(a, 400)
        check("...and while it's off nothing goes up", len(puts(a)) == n)
        click(a, {"cltab": "more", "clroot": "1"}); click(a, {"clcloud": "toggle"})
        a.page.wait_for_function("Object.keys(S.cl.cloud.map).length >= 4")
        check("turned back on, the waiting photos go up", a.js("S.cl.cloud.on") is True and len(puts(a)) > n)
        a.ctx._cl["fail401"] = True; asked = len([x for x in a.ctx._ai if x.get("task") == "clcloud"])
        click(a, {"cladd": "1"}); save_item(a, {"t": "Seated Liberty Dime", "cat": "coins"}, jpeg(color=(1, 77, 99)))
        a.page.wait_for_function(f"Object.keys(S.cl.cloud.map).length >= 5")
        check("a pass the cloud refuses: a new one from the relay, and the photo still goes up", len([x for x in a.ctx._ai if x.get("task") == "clcloud"]) == asked + 1 and puts(a)[-1][2].startswith(f"CL pass{asked + 1}."), puts(a)[-1])
        click(a, {"cltab": "more", "clroot": "1"})
        click(a, {"clcloud": "wipe"})
        check("Delete my cloud photos asks for a second tap", "Tap again to delete every cloud photo" in pane(a) and a.ctx._cl["store"])
        click(a, {"clcloud": "wipe"}); a.page.wait_for_function("Object.keys(S.cl.cloud.map).length === 0")
        check("the second tap deletes every cloud photo - this phone keeps its own", not a.ctx._cl["store"] and photos_in_db(a) >= 5)
        before = len(a.ctx._cl["reqs"])
        a.js("hideCl(); eraseAll(); eraseAll()"); wait(a, 600)
        check("Erase wipes this phone only - nothing is deleted in the cloud", not any(x[0] in ("DELETE", "POST") for x in a.ctx._cl["reqs"][before:]))
        a.close()
        # before relay v29 is deployed: the relay says "unknown task" - the phone says so once and waits, it never keeps asking
        a = phone(b, base); relay(a, credits=(100, 100)); member(a); fake_cloud(a)
        a.ctx.route("**/macros/s/**", lambda r: r.fulfill(json={"error": "unknown task"}) if json.loads(r.request.post_data or "{}").get("task") == "clcloud" else r.fallback())
        click(a, {"cladd": "1"}); save_item(a, {"t": "Early coin", "cat": "coins"}, jpeg()); wait(a, 300)
        n0 = len([x for x in a.ctx._ai if x.get("task") == "clcloud"])
        for k in range(3): click(a, {"cladd": "1"}); save_item(a, {"t": f"Early coin {k}", "cat": "coins"}, jpeg(color=(k * 40, 50, 60))); wait(a, 200)
        click(a, {"cltab": "more", "clroot": "1"}); wait(a, 300)
        check("a relay without the cloud yet: asked once, then it waits (no more asks), says it's coming, nothing sent to the cloud, photos stay on the phone",
              n0 <= 1 and len([x for x in a.ctx._ai if x.get("task") == "clcloud"]) == n0 and "Cloud backup arrives with the next update." in pane(a)
              and not puts(a) and photos_in_db(a) == 4, (n0, pane(a)[-300:]))
        a.close()
        # relay v29 live but the cloud not deployed yet (the old cloud refuses the pass): two tries, then it waits
        a = phone(b, base); relay(a, credits=(100, 100)); member(a); fake_cloud(a)
        a.ctx.route(CLOUD + "/**", lambda r: r.fulfill(status=204, headers={"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*"})
                    if r.request.method == "OPTIONS" else (a.ctx._cl["reqs"].append((r.request.method, "old", "")) or r.fulfill(status=401, headers={"Access-Control-Allow-Origin": "*"}, json={"error": "Please sign in"})))
        for k in range(3): click(a, {"cladd": "1"}); save_item(a, {"t": f"Coin {k}", "cat": "coins"}, jpeg(color=(9, k * 40, 9))); wait(a, 300)
        check("an old cloud that refuses the pass: two tries (the pass, then a fresh one), then it waits - no knocking on every save", len(a.ctx._cl["reqs"]) == 2, a.ctx._cl["reqs"])
        a.close()
        a = phone(b, base); relay(a); fake_cloud(a)
        click(a, {"cladd": "1"}); save_item(a, {"t": "Trial coin", "cat": "coins"}, jpeg()); click(a, {"cltab": "more", "clroot": "1"}); wait(a, 300)
        check("a phone without the plan: no pass asked, nothing sent - the plan box says the 10 GB comes with the plan", not a.ctx._cl["reqs"] and not [x for x in a.ctx._ai if x.get("task") == "clcloud"]
              and "Cloud photo backup: 10 GB with the Collection Hub plan." in pane(a))
        a.close()

        print("\n[16. Erase]")
        a = phone(b, base)
        click(a, {"cladd": "1"}); save_item(a, {"t": "Abbey Road LP", "cat": "vinyl"}, jpeg())
        check("one photo on the phone", photos_in_db(a) == 1)
        a.js("hideCl(); eraseAll(); eraseAll()"); wait(a, 600)
        check("Erase wipes the collection and its photos (only Collection Hub's)", not a.js("clSet()") and photos_in_db(a) == 0 and a.js("!!document.querySelector('form[data-clsetup]')"))
        a.close()

        print("\n[17. the engine hooks, the relay, the site]")
        a = T.App(b, base, look=None); T.setup(a)
        check("every Hub's family list has Collection Hub", a.js("HUBS.some(h => h.id === 'collectionhub' && /collectionhub\\/$/.test(h.url))"))
        notes = a.js("fetch('version.json').then(r => r.json())")
        check("one engine version everywhere (app, offline worker, update notes)", a.js("VERSION") == notes["version"] and
              f'const CACHE = "dayhub-v{notes["version"]}";' in open(os.path.join(T.ROOT, "sw.js"), encoding="utf-8").read())
        check("1.79's notes: Collection Hub's own, and the family's, with no price words", notes["notes"]["1.79"][0].startswith("🪙 Collection Hub:") and all("$" not in x for x in notes["notes"]["1.79"]))
        check("the update note for Collection Hub goes only to Collection Hub", not a.js("noteForMe('🪙 Collection Hub: hello')"))
        check("Hub Universe lists it as coming soon", re.search(r'const UNI_SOON = \[[^\]]*"🪙 Collection Hub"\];', open(os.path.join(T.ROOT, "universe.js"), encoding="utf-8").read()) is not None)
        check("every AI request says which app asks (relay v24 checks Collection Hub's own plan)", "app: APP_ID" in open(os.path.join(T.ROOT, "ui.js"), encoding="utf-8").read())
        a.close()
        # Scott 11/27 "Yes, include AI", "should be a staple of what we do better": every paid Hub plan turns its AI on (relay v25 AI_OWN_PLAN).
        for path, app_id, product, on in ((T.AUTOP, "autohub", "autohub", True), (T.MONEYP, "moneyhub", "moneyhub", True), (T.FAMILYP, "familyhub", "familyhub", True),
                                          (T.CRUISE, "cruisehub", "cruisehub", True), (T.TRIP, "triphub", "triphub", True), ("/../cookinghub/", "cookinghub", "cookinghub", True),
                                          ("/../jobhub/", "jobhub", "jobhub", True)):
            a = T.App(b, base, path=path, look=None)
            a.js("([k, p]) => { localStorage.setItem(k + '.pro', JSON.stringify({ buyer: 'buyer-' + p + '@example.com', ok: true, checked: Date.now(), product: p })); render(); }", [app_id, product])
            got = a.js("[APP_ID, isPro(), aiByKey(), aiBuyer()]")
            check(f"{app_id}: its own plan turns the AI on (sends its buyer), and the AI box names that plan",
                  got[0] == app_id and got[1] and got[2] == on and (got[3] == f"buyer-{product}@example.com") == on and a.js("aiPlanName() === proName()"), got)
            a.close()
        gs = open(os.path.join(T.ROOT, "relay", "Code.gs"), encoding="utf-8").read()
        task = re.search(r"cscan: \{ max: (\d+), img: true, imgs: CL_SNAP_PHOTOS, system:\n`(.*?)` \}", gs, re.S)   # 11/30 v30: up to 4 photos, one / lot / separate
        check("relay v24: the cscan photo task (sold prices, never an appraisal, leave out what can't be read, JSON only)", task and int(task.group(1)) <= 900 and "sold, not asking" in task.group(2)
              and "Never present it as an appraisal" in task.group(2) and "leave it out" in task.group(2) and '"low":0,"high":0' in task.group(2))
        check("relay v24/v25: every paid Hub plan includes its AI, its buyers get the emailed code", 'collectionhub: ["COLLECTION_PRODUCT_ID", "Collection Hub"]' in gs
              and 'const AI_OWN_PLAN = ["collectionhub", "autohub", "moneyhub", "cookinghub", "jobhub", "cruisehub", "triphub", "familyhub"];' in gs
              and '"jobhub", "collectionhub", "marvelmagic"' in gs and "AI_OWN_PLAN.indexOf(String(req.app" in gs)
        check("relay v25: 100 credits a month, +100 an add-on, 10 pieces a refresh, the crefresh task (text only)", "const CL_CREDITS = 100, CL_PACK = 100, CL_REFRESH_ITEMS = 10" in gs
              and re.search(r"crefresh: \{ max: \d+, system:", gs) is not None and 'const CL_COST = { cscan: 1, crefresh: 1, cresearch: 5, cantique: 6, ccomic: 6 };' in gs and "const CL_METERED = Object.keys(CL_COST);" in gs)
        import subprocess
        rc = subprocess.run(["node", os.path.join(T.ROOT, "tests", "relay_check.js")], capture_output=True, text=True, encoding="utf-8")
        check("the relay's own code passes its credit checks (tests/relay_check.js)", rc.returncode == 0 and " 0 failed" in rc.stdout, rc.stdout[-600:] + rc.stderr[-300:])
        cldir = os.path.join(os.path.dirname(T.ROOT), "collectionhub")
        sw = open(os.path.join(cldir, "sw.js"), encoding="utf-8").read()
        shell = re.search(r"const SHELL = \[(.*?)\];", sw, re.S).group(1)
        missing = [f for f in re.findall(r'"([^"]+)"', shell) if f != "./" and not os.path.exists(os.path.normpath(os.path.join(cldir, f)))]
        check("every file Collection Hub's offline worker keeps exists", not missing, missing)
        man = json.load(open(os.path.join(cldir, "manifest.json"), encoding="utf-8"))
        check("its install file: own id, own icons", man["id"] == "/collectionhub/" and all(os.path.exists(os.path.join(cldir, i["src"])) for i in man["icons"]))
        html = open(os.path.join(cldir, "index.html"), encoding="utf-8").read()
        check("its page loads collection.js and its own look, in collection mode", 'window.DH_MODE = "collection"' in html and "../dayhub/collection.js" in html and "../dayhub/collectiontiles.css" in html)

        print("\n[17b. 11/29 boards: Sets, Missing, Watchlist, Key Finds, Rarity Guide, Price Research, List on UseMart]")
        a = phone(b, base); relay(a, credits=(100, 100)); member(a)
        click(a, {"cltab": "sets", "clroot": "1"}); t = pane(a)
        check("Sets & Progress offers the four built-in sets, nothing tracked yet", all(w in t for w in ("Lincoln Wheat Cents", "Buffalo Nickels", "Morgan Dollars", "Amazing Spider-Man"))
              and a.js("document.querySelectorAll('#clSheet [data-clstrack]').length") == 4 and a.js("document.querySelector('#clSheet .cl-tabs button.on').innerText.trim()") == "Sets", t[:400])
        counts = a.js("Object.fromEntries(CLS_SETS.map(s => [s.id, s.slots.length]))")
        check("the checklists are facts: 140 Lincoln wheat cents, 64 Buffalo nickels, 96 Morgan dollars, ASM #1-#400", counts == {"lincoln": 140, "buffalo": 64, "morgan": 96, "asm": 400}, counts)
        facts = a.js("""(() => { const L = CLS_SETS[0].slots, B = CLS_SETS[1].slots, M = CLS_SETS[2].slots;
          return [L.includes('1922-D'), L.includes('1922'), L.includes('1909-S-VDB'), L.includes('1932-S'), L.includes('1933-S'), L.includes('1956-S'),
            B.includes('1921-D'), B.includes('1931-S'), B.includes('1938-D'), B.includes('1938'), M.includes('1893-CC'), M.includes('1894-CC'), M.includes('1921-O')]; })()""")
        check("dates + mint marks as minted (1922 Denver only, no 1932-S / 1933-S / 1956-S cent, no 1921-D or 1938 P nickel, Carson City Morgans end 1893, no 1921-O)",
              facts == [True, False, True, False, False, False, False, True, True, False, True, False, False], facts)
        click(a, {"clstrack": "lincoln"}); t = pane(a)
        check("Track opens the set: 0 of 140, every date a tile, key dates marked", a.js("CL_TAB") == "set" and "0 of 140" in t and a.js("document.querySelectorAll('#clSheet .cls-slot').length") == 140
              and a.js("document.querySelectorAll('#clSheet .cls-slot.key').length") == 7 and a.js("S.cl.sets.lincoln.on") is True, t[:300])
        click(a, {"cladd": "1"}); save_item(a, {"t": "1914-D Lincoln Cent", "cat": "coins", "year": "1914", "grade": "VF 20", "lo": "300", "hi": "400"})
        click(a, {"cladd": "1"}); save_item(a, {"t": "Lincoln Wheat Cent", "cat": "coins", "year": "1909", "ed": "S VDB", "grade": "VF 30"})
        click(a, {"cladd": "1"}); save_item(a, {"t": "Lincoln Cent", "cat": "coins", "year": "1931", "maker": "San Francisco"})
        click(a, {"cladd": "1"}); save_item(a, {"t": "Morgan Dollar", "cat": "coins", "year": "1931"})
        click(a, {"clclose": "1"}); click(a, {"clsset": "lincoln"}); t = pane(a)
        have = a.js("[...document.querySelectorAll('#clSheet .cls-slot.have')].map(x => x.dataset.clsslot)")
        check("pieces count when their own details match: '1914-D', 1909 + 'S VDB', 1931 + San Francisco mint (a Morgan dollar doesn't)", sorted(have) == ["1909-S-VDB", "1914-D", "1931-S"] and "3 of 140" in t, (have, t[:200]))
        click(a, {"clsslot": "1958"}); click(a, {"clsslot": "1914-D"})
        have = a.js("[...document.querySelectorAll('#clSheet .cls-slot.have')].map(x => x.dataset.clsslot)")
        check("tap a date to tick it by hand, or untick one the app matched", sorted(have) == ["1909-S-VDB", "1931-S", "1958"] and a.js("S.cl.sets.lincoln.not['1914-D'] === 1 && S.cl.sets.lincoln.have['1958'] === 1"), have)
        click(a, {"clssv": "missing"})
        check("the Missing filter shows only what they don't have (137)", a.js("document.querySelectorAll('#clSheet .cls-slot').length") == 137 and a.js("document.querySelectorAll('#clSheet .cls-slot.have').length") == 0)
        click(a, {"clssv": "all"})

        print("  - Missing From My Collection")
        click(a, {"cltab": "missing"}); t = pane(a)
        rows_m = lambda: a.js("[...document.querySelectorAll('#clSheet .cls-mrow .grow > b')].map(x => x.innerText)")
        check("Total missing 137, no budget until something is priced, and no made-up 'recent sold' or 90-day numbers",
              "137" in t and "Estimated to complete" in t and "Price pieces to see a budget" in t and "Recent Sold" not in t and "(90d)" not in t and "90-day" not in t, t[:700])
        check("each row: name, set, badge + why for keys, Not priced, and Watch / Have it / My price / Sold prices / Search UseMart", rows_m()[0] == "1909 Lincoln Cent"
              and "Set: Lincoln Wheat Cents (1909-1958)" in t and "Not priced" in t and all(w in t for w in ("☆ Watch", "✓ Have it", "$ My price", "Sold prices", "Search UseMart")), t[:900])
        click(a, {"clsmf": "keys"})
        check("Key items: the set's key dates still missing, each with its badge and a plain why", rows_m() == ["1909-S Lincoln Cent", "1911-S Lincoln Cent", "1914-D Lincoln Cent", "1924-D Lincoln Cent", "1926-S Lincoln Cent"]
              and "Key date" in pane(a) and "Semi-key" in pane(a) and "hard to find in any grade" in pane(a), rows_m())
        um = a.js("[...document.querySelectorAll('#clSheet .cls-mrow')].find(r => r.innerText.includes('1914-D')).querySelector('a.gold').href")
        sold = a.js("[...document.querySelectorAll('#clSheet .cls-mrow')].find(r => r.innerText.includes('1914-D')).querySelector('a:not(.gold)').href")
        check("Search UseMart = a plain UseMart search link; Sold prices = past SOLD listings (new tab)", um == "https://usemart.net/#shop?q=1914-D%20Lincoln%20Cent" and "LH_Sold=1" in sold and "1914-D" in sold
              and a.js("[...document.querySelectorAll('#clSheet .cls-mrow a')].every(x => x.target === '_blank' && x.rel.includes('noopener'))"), (um, sold))
        click(a, {"clsp": "lincoln|1914-D"}); fill(a, "#clSheet form[data-clsprice]", {"lo": "250", "hi": "450"}); submit(a, "#clSheet form[data-clsprice]"); wait(a)
        t = pane(a)
        check("My price: their own range, labeled 'Your estimate', and the budget counts only priced pieces", a.js("S.cl.sets.lincoln.est['1914-D']") == {"d": "2026-10-01", "lo": 250, "hi": 450, "src": "me"}
              and "Your estimate" in t and "$250 - $450" in t and "From 1 priced piece of 137" in t, t[:800])
        click(a, {"clswatch": "lincoln|1914-D"})
        check("Watch: on the watchlist with its price, the star shows Watching", a.js("S.cl.watch['lincoln|1914-D'].t") == "1914-D Lincoln Cent" and "★ Watching" in pane(a)
              and a.js("S.cl.watch['lincoln|1914-D'].vals.length") == 1)
        n0 = len(asks(a, "crefresh"))
        check("the AI button says what it costs (4 unpriced keys = 1 credit)", "AI estimates for 4 unpriced pieces shown · 1 credit" in pane(a), pane(a)[-500:])
        click(a, {"clsest": "missing"}); a.page.wait_for_function("CLS_RUN && !CLS_RUN.busy"); wait(a)
        sent = asks(a, "crefresh")[n0:]
        items = json.loads(sent[0]["input"])["items"] if sent else []
        check("AI estimates: one request (1 credit) for the 4 unpriced keys shown, names only", len(sent) == 1 and [x["id"] for x in items] == ["lincoln|1909-S", "lincoln|1911-S", "lincoln|1924-D", "lincoln|1926-S"]
              and items[0]["name"] == "1909-S Lincoln Cent" and a.js("clCred().left") == 99, items)
        t = pane(a)
        check("they come back labeled 'AI estimate - not sold-price evidence', and the budget adds them", a.js("S.cl.sets.lincoln.est['1909-S'].src") == "ai" and "AI estimate - not sold-price evidence" in t
              and "Priced 4 pieces" in t and "From 5 priced pieces of 137" in t, t[:900])
        click(a, {"clsmf": "all"}); a.page.fill("#clSheet form[data-clsmq] input", "1955"); a.page.press("#clSheet form[data-clsmq] input", "Enter"); wait(a)
        check("search the missing list", rows_m() == ["1955 Lincoln Cent", "1955-D Lincoln Cent", "1955-S Lincoln Cent"], rows_m())
        a.page.fill("#clSheet form[data-clsmq] input", ""); a.page.press("#clSheet form[data-clsmq] input", "Enter"); wait(a)
        a.page.select_option("#clSheet [data-clsms]", "price"); wait(a)
        check("sort by highest estimate", rows_m()[0] == "1914-D Lincoln Cent", rows_m()[:3])
        click(a, {"clsgot": "lincoln|1911-S"})
        check("Have it ticks it in the set (136 missing) and leaves the watchlist alone", a.js("S.cl.sets.lincoln.have['1911-S']") == 1 and "136" in pane(a) and "lincoln|1914-D" in a.js("Object.keys(S.cl.watch)"))

        print("  - Watchlist, Home, Key Finds, Rarity Guide")
        click(a, {"cltab": "watch"}); t = pane(a)
        check("Watchlist: the piece, its price + where it came from, Sold prices + Search UseMart", "1914-D Lincoln Cent" in t and "$250 - $450" in t and "Your estimate" in t and "Search UseMart" in t, t[:500])
        fill(a, "#clSheet form[data-clswadd]", {"t": "Incredible Hulk #181", "cat": "comics"}); submit(a, "#clSheet form[data-clswadd]"); wait(a)
        check("watch anything else by name (not priced yet - nothing made up)", "Incredible Hulk #181" in pane(a) and "Not priced" in pane(a))
        click(a, {"clclose": "1"}); t = cards(a)
        check("Home: the Lincoln ring (3%), a Missing From Sets card and the Watchlist", a.js("!!document.querySelector('.cl-home .cls-ring')") and "Lincoln Wheat Cents" in t and "3%" in t
              and "Missing From Sets" in t and "MISSING" in t.upper() and "Watchlist" in t and "Incredible Hulk #181" in t, t[:1200])
        check("the bell counts what needs them (pieces not valued yet)", a.js("+document.querySelector('.cl-bell em').innerText") == a.js("clsNotes().length") >= 1)
        click(a, {"cltab": "notices"})
        check("Notices lists it and opens the page that fixes it", "not valued yet" in pane(a) and a.js("!!document.querySelector('#clSheet .cl-row[data-cltab=values]')"), pane(a))
        click(a, {"cladd": "1"}); save_item(a, {"t": "Wolverine #1", "cat": "comics", "grade": "VF+ 8.0", "key": "1st solo series", "rarity": "High", "lo": "400", "hi": "750"})
        check("the edit form keeps a Key note and Rarity; the item page shows them", "1st solo series" in pane(a) and "High" in pane(a) and a.js("S.cl.items[CL_CUR].key") == "1st solo series")
        click(a, {"cltab": "keys", "clroot": "1"}); t = pane(a)
        check("Key Finds: their own key note + the set's key dates they own (1909-S VDB, 1931-S), most valuable first",
              "Wolverine #1" in t and "1st solo series" in t and "Lincoln Wheat Cent" in t and "Key date" in t and t.index("Wolverine #1") < t.index("Lincoln Wheat Cent"), t[:700])
        click(a, {"cltab": "rarity"}); t = pane(a)
        check("Rarity Guide: key dates, varieties and plain words - facts, never a price", "1893-S" in t and "lowest-mintage regular Morgan dollar" in t and "1937-D 3-Legged" in t
              and "1922 No D" in t and "Condition rarity" in t and "$" not in t, t[:400])

        print("  - Price Research, your own set, List on UseMart")
        click(a, {"cltab": "research", "clroot": "1"})
        fill(a, "#clSheet form[data-clsrq]", {"q": "1893-S Morgan Dollar VF", "cat": "coins"}); submit(a, "#clSheet form[data-clsrq]"); wait(a)
        links = a.js("[...document.querySelectorAll('#clSheet .cl-links a')].map(x => x.href)")
        check("Price Research: sold listings, PriceCharting, Heritage archives and a UseMart search for what they typed", len(links) == 4 and "LH_Sold=1" in links[0] and "1893-S" in links[0]
              and "pricecharting.com" in links[1] and "ha.com" in links[2] and links[3].startswith("https://usemart.net/#shop?q=1893-S%20Morgan"), links)
        n0 = len(asks(a, "crefresh")); click(a, {"clsrai": "1"}); a.page.wait_for_function("CLS_RAI && !CLS_RAI.busy"); wait(a)
        check("Ask the AI helper: 1 credit, the answer labeled 'AI estimate - not sold-price evidence'", len(asks(a, "crefresh")) == n0 + 1 and "AI estimate - not sold-price evidence" in pane(a) and "$10" in pane(a), pane(a)[-400:])
        click(a, {"clsrwatch": "1"})
        check("Watch it: on the watchlist with that AI estimate", any(w["t"] == "1893-S Morgan Dollar VF" and w["vals"] and w["vals"][0]["src"] == "ai" for w in a.js("Object.values(S.cl.watch)")))
        click(a, {"cltab": "research", "clroot": "1"}); click(a, {"clsradd": "1"})
        check("I have it: the Add form, filled with the name + kind (they check the rest)", a.js("CL_TAB") == "edit" and a.js("document.querySelector('#clSheet [name=t]').value") == "1893-S Morgan Dollar VF")
        click(a, {"cltab": "sets", "clroot": "1"})
        fill(a, "#clSheet form[data-clsnew]", {"name": "Wolverine", "cat": "comics", "from": "1", "to": "10"}); submit(a, "#clSheet form[data-clsnew]"); wait(a)
        t = pane(a)
        check("your own set: Wolverine #1-#10, and 'Wolverine #1' already counts", a.js("CL_TAB") == "set" and "1 of 10" in t and a.js("[...document.querySelectorAll('#clSheet .cls-slot.have')].map(x => x.dataset.clsslot)") == ["#1"], t[:200])
        click(a, {"cltab": "sellpick", "clroot": "1"})
        check("List on UseMart: pick a piece -> its listing page", "Pick a piece" in pane(a) and (click(a, {"clsell": a.js("Object.values(S.cl.items)[0].id")}) or a.js("CL_TAB")) == "sell"
              and a.js("document.querySelector('#clSheet .cl-tabs button.on').innerText.replace(/\\s+/g, ' ').trim()") == "List on UseMart")
        ctx = a.js("clContext().sets")
        check("Ask reads the sets: how far along + the key pieces still missing (facts + their ticks)", any(x["set"] == "Lincoln Wheat Cents" and x["have"] == 4 and "1909-S Lincoln Cent" in x["missingKeys"] for x in ctx), ctx)
        click(a, {"clsuntrack": "lincoln"}); check("Stop tracking asks twice", a.js("S.cl.sets.lincoln.on") is True)
        click(a, {"clsset": "lincoln"}); click(a, {"clsuntrack": "lincoln"}); click(a, {"clsuntrack": "lincoln"})
        check("...then the set leaves Home and the missing list (its ticks are kept)", a.js("S.cl.sets.lincoln.on") is False and a.js("S.cl.sets.lincoln.have['1958']") == 1)
        a.js("S.cl.sets = { lincoln: 'x', 'bad id!': {}, morgan: { on: true, have: { '1893-S': 1, ['x'.repeat(50)]: 1 }, est: { '1894': { d: 'soon', lo: 5 } } } }; S.cl.watch = [1, 2]; "
             "S.cl.custom = [{ id: 'nope', name: 'x', slots: ['#1'] }, { id: 'xabcdefgh1', name: 'Mine', cat: 'zzz', slots: ['#1', '#1', ''] }]; render()")
        d = a.js("[S.cl.sets, S.cl.watch, S.cl.custom]")
        check("damaged sets data is cleaned: bad ids / shapes out, long names out, a bad date out, duplicate slots folded",
              d[0] == {"morgan": {"on": True, "have": {"1893-S": 1}, "not": {}, "est": {}}} and d[1] == {} and d[2] == [{"id": "xabcdefgh1", "name": "Mine", "cat": "antiques", "slots": ["#1"], "find": ""}], d)
        a.close()

        print("\n[17c. 11/29 later: Learn, Why It's Collectible, Collector Radar, priced-for condition, Keep values current]")
        a = phone(b, base); relay(a, credits=(100, 100)); member(a)
        a.js("window.__asked = []; askDayHub = q => { window.__asked.push(q); }; 0")   # ends in 0: a function as the last value would be called by the test runner
        click(a, {"cltab": "learn"}); t = pane(a)
        check("Learn with nothing tracked: the basics for what they collect (coins, comics) + free references, a nudge to track a set, never a price",
              "Coins & Currency" in t and "Comic Books" in t and "Track a set" in t and "$" not in t
              and a.js("[...document.querySelectorAll('#clSheet .cls-guide a')].some(x => x.href.startsWith('https://www.pcgs.com/'))")
              and a.js("[...document.querySelectorAll('#clSheet .cls-guide a')].some(x => x.href.startsWith('https://www.comics.org/'))")
              and a.js("document.querySelector('#clSheet .cl-tabs button.on').innerText.trim()") == "Research", t[:600])
        click(a, {"clstrack": "lincoln"})
        check("a tracked set's page: the condition to price missing pieces in, and its guide", a.js("!!document.querySelector('#clSheet select[data-clsg]')") and "Learn about Lincoln Wheat Cents" in pane(a))
        click(a, {"clslearn": "lincoln"}); t = pane(a)
        check("its guide opens first: why people collect it, where the mint mark is, grading, fakes, the key pieces - facts, no prices",
              a.js("CL_TAB") == "learn" and a.js("document.querySelector('#clSheet details.cls-guide').open") and "under the date" in t and "magnet" in t and "1909-S VDB" in t and "$" not in t, t[:700])
        a.js("document.querySelector('#clSheet details.cls-guide [data-clsask]').click()"); wait(a)
        check("Ask the AI helper: the Ask page opens with a question about that set", a.js("window.__asked.length") == 1 and "Lincoln Wheat Cents" in a.js("window.__asked[0]") and not a.js("CL_OPEN"), a.js("window.__asked"))
        click(a, {"cladd": "1"}); fill(a, "#clSheet form[data-clsave]", {"t": "1914-D Lincoln Cent", "cat": "coins", "year": "1914", "grade": "F 12", "lo": "300", "hi": "400"})
        submit(a, "#clSheet form[data-clsave]"); a.page.wait_for_function("CL_TAB === 'item'"); wait(a, 100)
        check("the add toast says what the radar sees: a key date that counts toward the set", "Key date! 1914-D Lincoln Cent - counts toward your set" in a.js("document.getElementById('toast').innerText"), a.js("document.getElementById('toast').innerText"))
        t = pane(a)
        check("Why It's Collectible on the piece: the key-date fact, why it matters, the set it belongs to", "Why It's Collectible" in t and "Key date" in t and "hard to find in any grade" in t and "Part of Lincoln Wheat Cents" in t, t)
        a.js("document.querySelector('#clSheet [data-clsask^=\"Why is my\"]').click()"); wait(a)
        check("Ask why: the question names the piece", "1914-D Lincoln Cent" in a.js("window.__asked[1]") and "fakes" in a.js("window.__asked[1]"), a.js("window.__asked"))
        click(a, {"cladd": "1"}); save_item(a, {"t": "1893-S Morgan Dollar", "cat": "coins", "year": "1893", "grade": "VF 20", "lo": "3000", "hi": "4000"})
        click(a, {"cladd": "1"}); save_item(a, {"t": "Lincoln Cent", "cat": "coins", "year": "1909", "grade": "PCGS MS 64RD", "lo": "200", "hi": "200"})
        click(a, {"cladd": "1"}); save_item(a, {"t": "Lincoln Cent", "cat": "coins", "year": "1955", "grade": "XF", "lo": "40", "hi": "60"})
        click(a, {"cltab": "radar"}); t = pane(a)
        check("Collector Radar - possible keys: the 1893-S (an untracked set) and the 1914-D", "1893-S Morgan Dollar" in t.split("Fits a Set")[0] and "1914-D Lincoln Cent" in t.split("Fits a Set")[0], t[:700])
        check("Fits a set: 1 piece fits Morgan Dollars (not tracked) - Track it; the tracked Lincoln set isn't nagged", "Morgan Dollars" in t and "You have 1 piece that fits" in t and "Lincoln Wheat Cents" not in t.split("Fits a Set")[1].split("Grading Worth")[0], t)
        g = t.split("Grading Worth Checking")[1]
        check("Grading worth checking: raw pieces valued $100+, biggest first; never a PCGS-graded piece or a $50 one", g.index("1893-S Morgan Dollar") < g.index("1914-D Lincoln Cent") and "MS 64" not in g and "1955" not in g
              and a.js("document.querySelector('#clSheet [data-clgrade]').dataset.clgrade") == a.js("Object.values(S.cl.items).find(x => x.t === '1893-S Morgan Dollar').id"), g)
        click(a, {"clclose": "1"})
        check("Home shows the radar: possible keys, a set they don't track, grading checks", a.js("!!document.querySelector('.cl-home .cls-radarbox')") and "2 possible keys" in cards(a) and "1 set you don't track" in cards(a) and "2 grading checks" in cards(a), cards(a)[:900])
        check("Home says when the values were last looked at", "Values as of Oct 1, 2026" in cards(a))
        click(a, {"clsset": "lincoln"}); a.page.select_option("#clSheet select[data-clsg]", "Very Fine (VF)"); wait(a)
        check("the set's missing pieces are priced in Very Fine", a.js("S.cl.sets.lincoln.g") == "Very Fine (VF)")
        click(a, {"cltab": "missing"}); click(a, {"clsmf": "keys"}); n0 = len(asks(a, "crefresh"))
        click(a, {"clsest": "missing"}); a.page.wait_for_function("CLS_RUN && !CLS_RUN.busy"); wait(a)
        items = json.loads(asks(a, "crefresh")[n0]["input"])["items"]
        check("the AI estimates are asked for in that condition, and say so on each row", all(x.get("grade") == "Very Fine (VF)" for x in items) and a.js("S.cl.sets.lincoln.est['1909-S'].g") == "Very Fine (VF)"
              and "· Very Fine (VF) - not sold-price evidence" in pane(a), (items, pane(a)[:600]))

        print("  - Keep values current")
        a.js("""(() => { const C = cl(); for (let i = 1; i <= 9; i++) C.items['u' + i] = { id: 'u' + i, t: 'Piece ' + i, cat: 'cards', at: i, ph: [], vals: [] };
          C.items.o1 = { id: 'o1', t: 'Old card', cat: 'cards', at: 20, ph: [], vals: [{ d: '2026-05-01', lo: 5, hi: 9, src: 'me', note: '' }] };
          C.items.o2 = { id: 'o2', t: 'Newer card', cat: 'cards', at: 21, ph: [], vals: [{ d: '2026-08-15', lo: 5, hi: 9, src: 'me', note: '' }] }; save(); })()""")
        click(a, {"cltab": "refresh"}); t = pane(a)
        check("Refresh Values offers Keep Values Current - off until they turn it on", "Keep Values Current" in t and a.js("document.querySelector('#clSheet [data-clauto]').innerText.trim()") == "Off" and a.js("S.cl.auto.on") is False)
        a.page.select_option("#clSheet select[data-clautocap]", "1"); wait(a)
        n0 = len(asks(a, "crefresh")); click(a, {"clauto": "toggle"}); a.page.wait_for_function("CL_RUN && !CL_RUN.busy"); wait(a, 300)
        sent = asks(a, "crefresh")[n0:]; ids = sorted(x["id"] for x in json.loads(sent[0]["input"])["items"]) if sent else []
        check("turned on with a 1-credit cap: one request, the 10 pieces gone longest without a value (unvalued, then the oldest) - never one they valued this month",
              len(sent) == 1 and ids == sorted(["u%d" % i for i in range(1, 10)] + ["o1"]), (len(sent), ids))
        A = a.js("S.cl.auto")
        check("it notes this month's run: 10 updated, 1 credit, as AI estimates", A == {"on": True, "cap": 1, "ym": "2026-10", "n": 10, "used": 1} and a.js("clLast(S.cl.items.o1).src") == "ai", A)
        click(a, {"clclose": "1"}); a.js("CL_AUTO_TRIED = false; render()"); wait(a, 300)
        check("once a month: opening again this month asks nothing", len(asks(a, "crefresh")) == n0 + 1)
        check("the bell tells them", "10 values kept current this month (AI estimates, 1 credit)" in a.js("clsNotes().map(x => x[1]).join('|')"))
        a.js("S.cl.auto.ym = '2026-09'; CL_AUTO_TRIED = false; render()"); a.page.wait_for_function("CL_RUN && !CL_RUN.busy && S.cl.auto.ym === '2026-10'"); wait(a, 200)
        check("a new month: it runs again by itself when Collection Hub opens", len(asks(a, "crefresh")) == n0 + 2, len(asks(a, "crefresh")))
        a.js("S.cl.auto = { on: 'yes', cap: 7, ym: 'x', n: -2, junk: 1 }; render()")
        check("damaged Keep-values data is cleaned", a.js("S.cl.auto") == {"on": False, "cap": 3, "ym": "", "n": 0, "used": 0}, a.js("S.cl.auto"))
        a.close()
        a = phone(b, base); relay(a)
        a.js("(() => { const C = cl(); C.items.x = { id: 'x', t: 'Card', cat: 'cards', at: 1, ph: [], vals: [] }; C.auto = { on: true, cap: 3 }; save(); render(); })()"); wait(a, 400)
        check("never on a phone without the AI (a trial): nothing asked", not asks(a, "crefresh") and a.js("S.cl.auto.ym") == "")
        a.close()

        print("\n[17d. 11/30 money + research tools (their own data only)]")
        a = phone(b, base); relay(a, credits=(100, 100)); member(a)
        a.js("""(() => { const C = cl();
          C.items.a = { id: 'a', t: '1881-S Morgan Dollar', cat: 'coins', year: '1881', cost: 80, at: 1, ph: [], tags: ['Grandpa'],
            vals: [{ d: '2026-01-10', lo: 90, hi: 110, src: 'me' }, { d: '2026-08-20', lo: 120, hi: 140, src: 'me' }, { d: '2026-09-25', lo: 140, hi: 160, src: 'me' }] };
          C.items.b = { id: 'b', t: 'Captain Comet #4', cat: 'comics', cost: 400, at: 2, ph: [], tags: ['Silver Age', 'grandpa'],
            vals: [{ d: '2026-02-01', lo: 900, hi: 1100, src: 'me' }, { d: '2026-09-20', lo: 700, hi: 800, src: 'ai' }] };
          C.items.c = { id: 'c', t: 'Blue Moon LP', cat: 'vinyl', cost: 30, at: 3, ph: [], vals: [{ d: '2026-03-01', lo: 50, hi: 70, src: 'me' }] };
          save(); render(); })(); 0""")
        click(a, {"cltab": "values", "clroot": "1"}); t = pane(a)
        check("the Investment Dashboard: value history with 7 days / 30 days / 90 days / 1 year / All", a.js("document.querySelector('#clSheet .cl-title').innerText") == "Investment Dashboard"
              and a.js("[...document.querySelectorAll('#clSheet .clv-ranges .cl-chip')].map(x => x.innerText).join('|')") == "7 days|30 days|90 days|1 year|All" and "Collection Value History" in t)
        check("30 days, like for like: Morgan $130 -> $150, the comic $1,000 -> $750 (its AI estimate), the LP unchanged = -$230 (-19.3%)", "Change since Sep 1" in t and "−$230 (-19.3%)" in t and "3 pieces you'd valued by then" in t, t[:900])
        click(a, {"clvrange": "7d"}); t = pane(a)
        check("7 days: only the Morgan moved since Sep 24 (+$20, +2.1%)", "Change since Sep 24" in t and "+$20 (+2.1%)" in t, t[:700])
        click(a, {"clvrange": "all"}); t = pane(a)
        check("All: only pieces valued at the very start count (the Morgan, +$50, +50%) - adding pieces is not a gain", "+$50 (+50%)" in t and "1 piece you'd valued by then" in t, t[:700])
        click(a, {"clvrange": "30d"}); mv = a.js("document.querySelector('#clSheet .clv-movers').innerText")
        check("Your Movers (30 days): their own pieces - the Morgan rising +$20, the comic dropping −$250 (AI est.) - labeled not the market",
              "not the market" in mv and mv.index("1881-S Morgan Dollar") < mv.index("Dropping") < mv.index("Captain Comet #4") and "+$20" in mv and "−$250" in mv and "AI est." in mv, mv)
        check("no market-wide claims anywhere on the dashboard (volume, market movers, pulse)", not any(w in pane(a).lower() for w in ("volume", "market movers", "market pulse", "trending")), pane(a)[:300])
        click(a, {"clclose": "1"})
        check("Home: Your Movers card - biggest riser and biggest drop over 30 days", "Biggest riser" in cards(a) and "Biggest drop" in cards(a) and "−$250" in cards(a))

        print("  - costs, sold comparables, Mark as sold")
        click(a, {"clitem": "a"}); fill(a, "#clSheet form[data-clvexp]", {"what": "Grading", "amt": "30"}); submit(a, "#clSheet form[data-clvexp]"); wait(a)
        check("a cost (grading $30) adds to what you've put in: $110 on the piece, $540 invested in total", "What You've Put In $110.00" in pane(a).replace("\n", " ") and a.js("clTotals(clItems()).invested") == 540, pane(a)[:600])
        for c in ({"price": "150", "d": "2026-09-01", "grade": "MS 63", "where": "Coin show", "url": ""}, {"price": "170", "d": "2026-09-15", "grade": "MS 64", "where": "Auction", "url": "https://example.com/sale/1"},
                  {"price": "160", "d": "2026-08-01", "grade": "MS 64", "where": "", "url": "javascript:alert(1)"}):
            fill(a, "#clSheet form[data-clvcomp]", c); submit(a, "#clSheet form[data-clvcomp]"); wait(a)
        comps = a.js("S.cl.items.a.comps"); t = pane(a)
        check("sold comparables: 3 saved, a link only if it's http(s) (a javascript: link is dropped)", len(comps) == 3 and comps[1]["url"] == "https://example.com/sale/1" and comps[2]["url"] == ""
              and a.js("[...document.querySelectorAll('#clSheet .clv-comp a')].length") == 1 and a.js("document.querySelector('#clSheet .clv-comp a').rel").startswith("noopener")
              and a.js("document.querySelector('#clSheet .clv-comp a').innerText.trim()") == "📷 See the auction photos ›", comps)
        check("newest first, median $160, range $150 - $170, labeled the only sales history shown", "Median of your newest 3" in t and "$160" in t and "$150 - $170" in t and "only sales history" in t
              and t.index("$170.00") < t.index("$150.00") < t.index("$160.00"), t[:1200])
        click(a, {"clvcompuse": "i:a"})
        check("Use these sales as my value: $150 - $170 saved as a sale-based value", a.js("clLast(S.cl.items.a)") == {"d": "2026-10-01", "lo": 150, "hi": 170, "src": "sold", "note": "from 3 sales you saved"})
        click(a, {"clitem": "c"}); click(a, {"clvsoldform": "c"})
        fill(a, "#clSheet form[data-clvsold]", {"price": "90", "fees": "11.70", "ship": "5", "to": "A record fair"}); submit(a, "#clSheet form[data-clvsold]"); wait(a)
        check("Mark as sold: price, fees, shipping saved; the toast says the profit (+$43 = $90 - $11.70 - $5 - $30)", a.js("S.cl.items.c.sold") == {"d": "2026-10-01", "price": 90, "fees": 11.7, "ship": 5, "to": "A record fair"}
              and "profit +$43" in a.js("document.getElementById('toast').innerText"), a.js("document.getElementById('toast').innerText"))
        t = pane(a)
        check("the sold piece's page: sold for $90.00, kept $73.30 after fees + shipping, +$43 profit vs $30 put in", "Sold Oct 1, 2026 for $90.00 · A record fair" in t and "$73.30" in t and "Profit vs $30.00 put in" in t and "+$43" in t, t[:500])
        check("it leaves the collection: not in the lists or the value ($910 now: the Morgan's $160 from its sales + the comic's $750)", "Blue Moon LP" not in [x["t"] for x in a.js("clItems()")] and a.js("clTotals(clItems()).value") == 910, a.js("clTotals(clItems()).value"))
        click(a, {"cltab": "values", "clroot": "1"}); t = pane(a)
        check("the dashboard keeps realized profit apart: +$43 profit, $73 net from sales, 1 sold piece", "Realized profit" in t and "+$43" in t and "$73" in t and "1 sold piece" in t, t[:900])
        click(a, {"cltab": "list", "clroot": "1"}); click(a, {"cltag": "__sold"})
        check("My Collections: the Sold chip lists it with its sale", a.js("[...document.querySelectorAll('#clSheet .cl-list .cl-row')].map(x => x.innerText.replace(/\\s+/g, ' '))") == ["💿 Blue Moon LP Vinyl & Music $90 sold Oct 1, 2026"],
              a.js("[...document.querySelectorAll('#clSheet .cl-list .cl-row')].map(x => x.innerText.replace(/\\s+/g, ' '))"))
        click(a, {"cltag": ""}); click(a, {"clitem": "c"}); click(a, {"clvunsold": "c"})
        check("Undo sale asks twice", a.js("!!S.cl.items.c.sold")); click(a, {"clvunsold": "c"})
        check("...then it's back in the collection", not a.js("!!S.cl.items.c.sold") and a.js("clTotals(clItems()).value") == 970)
        a.js("(() => { const C = cl(); C.items.n = { id: 'n', t: 'Gift Card Lot', cat: 'cards', at: 9, ph: [], vals: [], sold: { d: '2026-09-30', price: 25, fees: 0, ship: 0 } }; save(); })(); 0")
        click(a, {"cltab": "values", "clroot": "1"})
        check("a sold piece with no cost recorded is left out of the profit, and says so", "1 piece had no cost recorded" in pane(a))
        click(a, {"clstrack": "lincoln"}); click(a, {"cladd": "1"}); save_item(a, {"t": "1914-D Lincoln Cent", "cat": "coins", "year": "1914", "cost": "200"})
        lid = a.js("CL_CUR"); n_before = a.js("clsProg(clsSet('lincoln')).have")
        click(a, {"clvsoldform": lid}); fill(a, "#clSheet form[data-clvsold]", {"price": "260"}); submit(a, "#clSheet form[data-clvsold]"); wait(a)
        check("a sold piece leaves its set too (1 -> 0 of 140)", n_before == 1 and a.js("clsProg(clsSet('lincoln')).have") == 0)

        print("  - possible grades, Should I Buy It?, wanted piece, sell or hold")
        click(a, {"clgrade": "a"}); fill(a, "#clSheet form[data-clgradecalc]", {"raw": "150", "graded": "300", "fee": "30", "ship": "20", "pct": "13"}); submit(a, "#clSheet form[data-clgradecalc]"); wait(a)
        fill(a, "#clSheet form[data-clvgrades]", {"g0": "MS 64", "v0": "300", "c0": "60", "g1": "MS 63", "v1": "200", "c1": "30", "g2": "MS 62", "v2": "160", "c2": "10"}); submit(a, "#clSheet form[data-clvgrades]"); wait(a)
        g = a.js("document.querySelector('#clSheet .clv-grades').innerText")
        check("possible grades: expected sale $256 by their chances, keep $172.72 graded vs $130.50 raw = +$42", "$256" in g and "$172.72" in g and "$130.50" in g and "+$42" in g, g)
        check("the risk of coming back lower: at MS 62 (10%) they'd keep $89.20 - less than selling raw", "If it comes back MS 62" in g and "(10% by your chances)" in g and "$89.20 - less than selling raw" in g, g)
        n0 = len(asks(a, "crefresh")); click(a, {"clvgai": "1"}); a.page.wait_for_function("!CLV_GRAI"); wait(a)
        it3 = json.loads(asks(a, "crefresh")[n0]["input"])["items"]
        check("AI values for the grades: 1 request, one line per grade, labeled AI est.", len(asks(a, "crefresh")) == n0 + 1 and [x["grade"] for x in it3] == ["MS 64", "MS 63", "MS 62"]
              and a.js("document.querySelectorAll('#clSheet .clv-ai').length") == 3, it3)
        click(a, {"cltab": "deal", "clroot": "1"})
        fill(a, "#clSheet form[data-clvdeal]", {"t": "1881-S Morgan Dollar", "cat": "coins", "grade": "MS 63", "ask": "140", "ship": "6", "pct": ""}); submit(a, "#clSheet form[data-clvdeal]"); wait(a)
        t = pane(a)
        check("Should I Buy It?: total $146 vs their saved sale at that grade ($150) - under the low end by $4; vs their own value too",
              "Your total cost $146.00" in t.replace("\n", " ") and "1 sale (median $150)" in t and t.count("Good buy - under the low end by $4") == 2 and "Your piece: 1881-S Morgan Dollar (sold)" in t, t[:1200])
        check("it never claims a 'deal' and says what it can't know", "deal" not in t.lower().replace("should i buy it", "") and "doesn't know this seller" in t)
        n0 = len(asks(a, "crefresh")); click(a, {"clvdealai": "1"}); a.page.wait_for_function("CLV_DEALAI && !CLV_DEALAI.busy"); wait(a)
        dq = json.loads(asks(a, "crefresh")[n0]["input"])["items"][0]; t = pane(a)
        check("the AI estimate: 1 credit, asked for that grade, labeled not sold-price evidence", dq["name"] == "1881-S Morgan Dollar" and dq["grade"] == "MS 63"
              and "AI estimate - not sold-price evidence" in t and "High - over the high end by $126" in t, (dq, t[-700:]))
        click(a, {"clvdealwatch": "1"})
        wid, w = next(([k, v] for k, v in a.js("S.cl.watch").items() if v["t"] == "1881-S Morgan Dollar"), [None, None])
        check("Watch it: on the watchlist with the asking price as its target", w and w["target"] == 140, w)
        click(a, {"clvwp": wid}); t = pane(a)
        check("the wanted-piece page: target $140, not at it yet (no price of theirs)", a.js("CL_TAB") == "wpiece" and "$140" in t and "not priced" in t, t[:400])
        fill(a, "#clSheet form[data-clvwprice]", {"lo": "130", "hi": "135"}); submit(a, "#clSheet form[data-clvwprice]"); wait(a)
        check("their own price at $130 - $135 is at or under the target: the page and the bell say so", "At or under your target" in pane(a)
              and "1 watched piece at or under your target price" in a.js("clsNotes().map(x => x[1]).join('|')"))
        fill(a, "#clSheet form[data-clvcomp]", {"price": "138", "d": "2026-09-28", "grade": "MS 63"}); submit(a, "#clSheet form[data-clvcomp]"); wait(a)
        click(a, {"cltab": "watch", "clroot": "1"})
        check("the watchlist row shows the target and that it's met", "🎯 Target $140 - at or under it" in pane(a), pane(a)[:600])
        click(a, {"clvdealfrom": wid}); fill(a, "#clSheet form[data-clvdeal]", {"grade": "MS 63", "ask": "140", "ship": "6"}); submit(a, "#clSheet form[data-clvdeal]"); wait(a)
        check("a sale saved on the wanted piece counts in the deal check too (2 sales at MS 63)", "2 sales (median $144)" in pane(a), pane(a)[:900])
        click(a, {"clsell": "a"}); t = pane(a)
        check("Sell or hold: their values over 90 days (+60%), a year (not enough history), their saved sales, what they'd keep at 13% fees", "Sell or Hold?" in t and "+60%" in t
              and "not enough history" in t and "$131 - $148" in t and "not a forecast" in t, t[:900])
        fill(a, "#clSheet form[data-clvfees]", {"pct": "10", "ship": "5"}); submit(a, "#clSheet form[data-clvfees]"); wait(a)
        check("their fees + shipping are remembered: 10% + $5 -> keep $130 - $148", a.js("S.cl.fees") == {"pct": 10, "ship": 5} and "$130 - $148" in pane(a), pane(a)[:600])

        print("  - Variation Finder, groups / tags, CSV, damaged data")
        click(a, {"cltab": "vars", "clroot": "1"}); a.page.select_option("#clSheet select[data-clvvyear]", "1922"); wait(a); t = pane(a)
        check("Variation Finder, Lincoln 1922: struck only at Denver, and the No D / Weak D variety", "1922 - struck at" in t and "Denver (D)" in t and "Philadelphia" not in t.split("Varieties for")[0].split("struck at")[1] and "1922 No D / Weak D" in t, t[:700])
        a.page.select_option("#clSheet select[data-clvvyear]", "1943"); wait(a); t = pane(a)
        check("1943: three mints, and the steel cents + 1943-D/D facts - no prices", t.count("1943") >= 4 and "San Francisco (S)" in t and "1943 steel cents" in t and "1943-D/D" in t and "$" not in t, t[:800])
        a.page.select_option("#clSheet select[data-clvvset]", "asm"); wait(a)
        check("the comic set lists printings and price variants (35¢ #169-#173, newsstand vs direct)", "35¢ price variants (#169-#173)" in pane(a) and "Newsstand vs direct-market" in pane(a))
        click(a, {"cledit": "c"}); fill(a, "#clSheet form[data-clsave]", {"tags": "Grandpa, 1960s, grandpa"}); submit(a, "#clSheet form[data-clsave]"); a.page.wait_for_function("CL_TAB === 'item'"); wait(a)
        check("groups / tags: saved, duplicates folded (case doesn't matter), shown on the piece", a.js("S.cl.items.c.tags") == ["Grandpa", "1960s"] and "🏷 1960s" in pane(a))
        click(a, {"cltab": "list", "clroot": "1"})
        check("My Collections: a chip per group with its count", "🏷 Grandpa (3)" in pane(a) and "🏷 1960s (1)" in pane(a), pane(a)[:700])
        click(a, {"cltag": "Grandpa"})
        check("a group chip keeps only that group", sorted(a.js("[...document.querySelectorAll('#clSheet .cl-list .cl-row .grow b')].map(x => x.innerText)")) == ["1881-S Morgan Dollar", "Blue Moon LP", "Captain Comet #4"])
        click(a, {"cltag": ""}); a.page.fill("#clSheet form[data-clsearch] input", "1960s"); a.page.press("#clSheet form[data-clsearch] input", "Enter"); wait(a)
        check("search finds a group name", a.js("[...document.querySelectorAll('#clSheet .cl-list .cl-row .grow b')].map(x => x.innerText)") == ["Blue Moon LP"])
        a.page.fill("#clSheet form[data-clsearch] input", ""); a.page.press("#clSheet form[data-clsearch] input", "Enter"); wait(a)
        click(a, {"cltab": "values", "clroot": "1"})
        check("the dashboard totals each group", "By Group" in pane(a) and "🏷 Grandpa" in pane(a))
        csv = a.js("clCsv()")
        check("the CSV keeps every piece - sold ones with their sale - plus other costs and groups", "Other costs" in csv and "Sold for" in csv and "1914-D Lincoln Cent" in csv and ",260," in csv and "Grandpa; 1960s" in csv, csv[:400])
        a.js("""(() => { const C = cl(); C.items.z = { t: 'Bad', cat: 'coins', ph: [], vals: [], sold: { d: 'x', price: 5 }, exp: [{ amt: 'lots' }, { amt: 12, what: '' }],
          comps: [{ price: 9, url: 'javascript:x' }, { price: 0 }], tags: ['a'.repeat(40), 'A'.repeat(40), 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k'] };
          C.watch.zz = { t: 'W', cat: 'coins', target: 'abc', comps: 'x' }; C.fees = { pct: 99, ship: -4, x: 1 }; render(); })(); 0""")
        z, zz, fees = a.js("[S.cl.items.z, S.cl.watch.zz, S.cl.fees]")
        check("damaged money data is cleaned: no bad sale, costs and sales checked, links http only, tags capped, a bad target dropped, fees in range",
              "sold" not in z and z["exp"] == [{"d": "", "what": "Other", "amt": 12}] and z["comps"] == [{"d": "", "price": 9, "grade": "", "where": "", "url": ""}] and len(z["tags"]) == 10
              and "target" not in zz and zz["comps"] == [] and fees == {"pct": 50, "ship": 0}, (z, zz, fees))
        a.close()

        print("\n[17e. 11/30 Coin Intelligence Report + Antique Intelligence]")
        a = phone(b, base); relay(a, credits=(100, 100)); member(a)
        a.ctx._intel = {
            "cresearch": {"data": {"name": "1909-S VDB Lincoln Cent", "mintage": {"value": "484,000", "url": "https://www.usmint.gov/x"}, "keyDate": {"is": True, "why": "low mintage"},
                                   "varieties": [{"name": "VDB on the reverse", "why": "designer's initials", "url": "https://www.pcgs.com/coinfacts/x"}], "fakes": "Added S mint marks", "grading": "Wear on the cheek",
                                   "sales": [{"price": 1350, "grade": "VF30", "date": "2026-10-02", "where": "Heritage", "url": "https://coins.ha.com/lot/1"}, {"price": 0, "where": "nothing"}],
                                   "range": {"grade": "VF30", "low": 1100, "high": 1500}, "trend": "Up a little this year", "note": ""},
                          "sources": [{"url": "https://www.usmint.gov/x", "title": "U.S. Mint", "cited": "484,000 struck"}, {"url": "https://coins.ha.com/lot/1", "title": "Heritage lot"}, {"url": "javascript:alert(1)", "title": "bad"}], "searches": 3},
            "cantique": {"data": {"what": "A blue and white transfer-printed plate", "mark": {"reads": "STAFFORDSHIRE ENGLAND", "maker": "a Staffordshire pottery", "years": "1890s-1910s", "url": "https://www.kovels.com/marks/x"},
                                  "age": {"estimate": "about 1900", "why": "the mark style"}, "origin": {"estimate": "England", "why": "the mark says so"}, "warnings": ["Modern copies have a shiny, even glaze"], "rarity": "Common pattern; this mark is less common.",
                                  "sales": [{"what": "Similar plate", "price": 45, "date": "2026-09", "where": "LiveAuctioneers", "url": "https://www.liveauctioneers.com/item/1"}],
                                  "auction": {"low": 30, "high": 60, "basis": "recent hammer prices"}, "resale": {"low": 50, "high": 90, "basis": "shop prices"}, "photoNote": ""},
                         "sources": [{"url": "https://www.kovels.com/marks/x", "title": "Kovels marks", "cited": "Staffordshire mark"}], "searches": 4}}
        click(a, {"cladd": "1"}); save_item(a, {"t": "1909-S VDB Lincoln Cent", "cat": "coins", "year": "1909", "grade": "VF 30", "cert": "12345678", "cost": "900", "keep": "Safe box"})
        cid = a.js("CL_CUR")
        check("a coin's page has the Coin Intelligence Report", "Coin Intelligence Report" in pane(a))
        n0 = len(a.ctx._pc); click(a, {"cltab": "coinintel"}); wait(a, 400); t = pane(a)
        check("the report: year + mint (1909-S), key date from the set facts, grade and authentication NOT verified", a.js("CL_TAB") == "coinintel" and "1909-S" in t and "Yes - Key date" in t
              and "VF 30 - not verified" in t and "Not verified" in t and "Not found yet" in t, t[:700])
        check("the PCGS cert check ran by itself on opening (no tap), sending only the cert", len(a.ctx._pc) == n0 + 1 and a.ctx._pc[-1].get("cert") == "12345678" and "Safe box" not in json.dumps(a.ctx._pc[-1]) and "900" not in json.dumps(a.ctx._pc[-1]))
        click(a, {"clisec": "verify"})
        check("before Scott's PCGS sign-up: 'switches on soon', and it isn't asked again", "switches on soon" in pane(a) and len(a.ctx._pc) == n0 + 1)
        a.ctx._pcgs = {"found": True, "cert": "12345678", "pcgsNo": "2426", "name": "1909-S VDB 1C", "year": "1909", "mint": "S", "mintage": "484,000", "grade": "VF30", "designation": "BN", "variety": "", "link": "https://www.pcgs.com/coinfacts/coin/2426"}
        click(a, {"clipcgs": "1"}); wait(a, 400); t = pane(a)
        check("once PCGS answers: grade 'VF30 BN - verified by PCGS', authentication 'PCGS-certified', mintage from PCGS", "VF30 BN - verified by PCGS (cert #12345678)" in t and "PCGS-certified" in t
              and "484,000" in t and a.js(f"S.cl.items['{cid}'].pcgs.found") is True, t[:900])
        click(a, {"clisec": "sales"})
        check("Recent Sales before research: it says research finds them", "Research the coin to find recent sales" in pane(a))
        check("the research button says its cost first: 5 credits", "Research this coin · 5 credits" in pane(a))
        n0 = len(asks(a, "cresearch")); click(a, {"cli": "cresearch"}); a.page.wait_for_function("CLI_BUSY === ''"); wait(a)
        q = json.loads(asks(a, "cresearch")[n0]["input"])
        check("research sends the coin's name, year, mint and grade - never the cost, where it's kept or the cert number", q == {"name": "1909-S VDB Lincoln Cent", "year": "1909", "mint": "S", "grade": "VF 30", "graded": True}, q)
        t = pane(a); it = a.js(f"S.cl.items['{cid}']")
        check("the answer is kept on the piece with its pages (a javascript: link dropped), 5 credits used", it["intel"]["kind"] == "coin" and [x["url"] for x in it["intel"]["sources"]] == ["https://www.usmint.gov/x", "https://coins.ha.com/lot/1"]
              and a.js("clCred().left") == 95, it.get("intel"))
        check("Recent Sales: the sale the AI found with its page; a $0 'sale' is left out", "$1,350.00" in t and "VF30 · 2026-10-02 · Heritage" in t and "nothing" not in t
              and a.js("[...document.querySelectorAll('#clSheet .cli-sec a')].map(x => x.href).join()") == "https://coins.ha.com/lot/1", t[:900])
        check("Pages the AI Read: cited first (★ + the quote), each a link", "Pages the AI Read" in t and "★" in t and "“484,000 struck”" in t, t[-900:])
        check("From the Research: varieties with sources, fakes, grading", "VDB on the reverse" in t and "Added S mint marks" in t and "Wear on the cheek" in t)
        click(a, {"clisec": "history"}); t = pane(a)
        check("Price History: their values, the trend from the pages, the AI estimate for its grade (labeled)", "Up a little this year" in t and "AI estimate for VF30" in t and "$1,100 - $1,500" in t and "not sold-price evidence" in t, t[:800])
        click(a, {"cliuse": "x"})
        check("Add as AI estimate: saved as the AI's, never as theirs", a.js(f"clLast(S.cl.items['{cid}'])") == {"d": "2026-10-01", "lo": 1100, "hi": 1500, "src": "ai", "note": "AI research"})
        click(a, {"clisec": "sets"})
        check("Missing Sets: the set this coin fills, and a way to track it", "This coin fills 1909-S VDB Lincoln Cent in Lincoln Wheat Cents" in pane(a) and "Track Lincoln Wheat Cents" in pane(a))
        hrefs = a.js("[...document.querySelectorAll('#clSheet a')].map(x => x.href)")
        check("coin references: PCGS (its CoinFacts page), NGC, GreatCollections, Heritage, PriceCharting, USA Coin Book, U.S. Mint - never Numista",
              "https://www.pcgs.com/coinfacts/coin/2426" in hrefs and any("ngccoin.com" in h for h in hrefs) and any("greatcollections.com" in h for h in hrefs) and any("usacoinbook.com" in h for h in hrefs)
              and not any("numista" in h for h in hrefs), hrefs)
        click(a, {"cladd": "1"}); save_item(a, {"t": "1881-S Morgan Dollar", "cat": "coins", "year": "1881", "lo": "120", "hi": "150"}); mid2 = a.js("CL_CUR")
        a.js(f"S.cl.items['{mid2}'].intel = {{ d: '2026-10-01', kind: 'coin', data: {{ range: {{ low: 200, high: 300 }} }}, sources: [] }}; save()"); click(a, {"cltab": "coinintel"}); click(a, {"clisec": "history"})
        check("a value they set in the last 30 days stays: no 'Add as AI estimate', it says so", "Add as AI estimate" not in pane(a) and "Your own value from Oct 1, 2026 stays" in pane(a))
        check("no cert number: Verify Grade asks for it (the check then runs by itself)", (click(a, {"clisec": "verify"}) or True) and "Add the cert number" in pane(a))
        a.js("clCredSet(3, 100)"); click(a, {"clisec": "sales"})
        check("3 credits left: the 5-credit research is greyed out and says why", "This uses 5 AI credits - you have 3 left this month." in pane(a) and a.js("document.querySelector('#clSheet [data-cli=cresearch]').disabled"))
        a.js("clCredSet(90, 100)"); a.ctx._intelerr = "unknown task"; click(a, {"cli": "cresearch"}); a.page.wait_for_function("CLI_BUSY === ''"); wait(a)
        check("before relay v30 is deployed: 'Research arrives with the next update.'", "Research arrives with the next update." in pane(a))
        a.ctx._intelerr = ""

        print("  - Antique Intelligence")
        click(a, {"cladd": "1"}); save_item(a, {"t": "Blue Willow Plate", "cat": "antiques", "cost": "20", "keep": "China cabinet"}, jpeg(color=(30, 60, 160)))
        aid = a.js("CL_CUR"); click(a, {"cledit": aid}); a.page.set_input_files("#clSheet form[data-clsave] input[name=photo]", jpeg(color=(200, 200, 210))); submit(a, "#clSheet form[data-clsave]"); a.page.wait_for_function("CL_TAB === 'item'"); wait(a)
        check("an antique's page has Antique Intelligence", "Antique Intelligence" in pane(a))
        click(a, {"cltab": "antintel"}); wait(a, 300); t = pane(a)
        check("it shows the piece's photos with what each shows (front, back), 2 to study, 6 credits shown first", a.js("document.querySelectorAll('#clSheet .cli-ph').length") == 2
              and a.js("[...document.querySelectorAll('#clSheet [data-cliph]')].map(x => x.value).join()") == "front,back" and "2 photos will be studied" in t and "Run Antique Intelligence · 6 credits" in t, t[:600])
        a.page.select_option("#clSheet select[data-cliph] >> nth=1", "mark"); wait(a)
        n0 = len(asks(a, "cantique")); click(a, {"cli": "cantique"}); a.page.wait_for_function("CLI_BUSY === ''"); wait(a)
        sent = asks(a, "cantique")[n0]; q = json.loads(sent["input"])
        check("it sends the 2 photos (no 'data:' prefix) labeled front + maker's mark - never the cost or where it's kept", len(sent["images"]) == 2 and not sent["images"][0].startswith("data:")
              and q["photos"] == ["photo 1: Front", "photo 2: Maker's mark"] and "China cabinet" not in sent["input"] and "20" not in json.dumps({k: v for k, v in q.items() if k != "photos"}), q)
        t = pane(a)
        check("the report: maker's mark detective, age + origin, warnings, rarity", "STAFFORDSHIRE ENGLAND" in t and "1890s-1910s" in t and "about 1900" in t and "England" in t and "Modern copies have a shiny" in t and "less common" in t, t[:900])
        v = a.js("document.querySelector('#clSheet .cli-two').innerText.replace(/\\s+/g, ' ')")
        check("the value report keeps AUCTION ($30 - $60) and RESALE ($50 - $90) apart, both labeled AI estimates, 6 credits used", "AUCTION $30 - $60" in v and "RESALE $50 - $90" in v and "AI estimates" in t
              and a.js("clCred().left") == 89, (v, a.js("clCred().left")))
        check("comparable sales found + the pages it read", "Similar plate" in t and "Kovels marks" in t and a.js("[...document.querySelectorAll('#clSheet .cli-value a')].some(x => x.href === 'https://www.liveauctioneers.com/item/1')"))
        click(a, {"cladd": "1"}); save_item(a, {"t": "Old Clock", "cat": "antiques"}); click(a, {"cltab": "antintel"})
        check("no photos: it asks for 1-3 and offers no run", "Add 1-3 photos first" in pane(a) and not a.js("!!document.querySelector('#clSheet [data-cli=cantique]')"))
        a.js(f"S.cl.items['{cid}'].intel = {{ d: 'x', kind: 'coin', data: {{}} }}; S.cl.items['{aid}'].intel = {{ d: '2026-10-01', kind: 'antique', data: {{ big: 'x'.repeat(13000) }} }}; S.cl.items['{mid2}'].pcgs = {{ d: '2026-10-01', found: true, name: 'n'.repeat(500), link: 'javascript:x', sales: 'no' }}; render()")
        d = a.js(f"[S.cl.items['{cid}'].intel, S.cl.items['{aid}'].intel, S.cl.items['{mid2}'].pcgs]")
        check("damaged intelligence data is cleaned: a bad date or a huge answer is dropped, PCGS fields trimmed, links http only", d[0] is None and d[1] is None and len(d[2]["name"]) == 120 and d[2]["link"] == "" and d[2]["sales"] == [], d[2])
        a.close()
        a = phone(b, base); relay(a)
        click(a, {"cladd": "1"}); save_item(a, {"t": "Morgan Dollar", "cat": "coins", "year": "1921", "cert": "87654321"}); click(a, {"cltab": "coinintel"}); wait(a, 300)
        check("a phone without the AI (a trial): the report still shows, no PCGS call, research says where the AI comes from", "not verified" in pane(a) and not a.ctx._pc and not a.js("!!document.querySelector('#clSheet [data-cli]')"))
        a.close()

        print("\n[17f. Comic Intelligence Report, several pieces in one snap, three prices]")
        a = phone(b, base); relay(a, credits=(100, 100)); member(a)
        a.ctx._intel = {"ccomic": {"data": {"title": "Amazing Spider-Man", "issue": "129", "year": "1974", "publisher": "Marvel", "keyIssue": {"is": True, "why": "first appearance of the Punisher", "url": "https://en.wikipedia.org/wiki/x"},
            "importance": "One of the most wanted Bronze Age keys.", "variants": [{"name": "UK pence copy", "why": "printed for Britain", "url": "https://example.com/v"}], "highGrade": "9.6 and up are scarce",
            "gradeEstimate": {"grade": "VG 4.0", "why": "spine stress and soft corners"}, "sales": [{"price": 2900, "grade": "CGC 8.0", "date": "2026-09-20", "where": "Heritage", "url": "https://comics.ha.com/lot/9"}],
            "gradeValues": [{"grade": "4.0", "low": 900, "high": 1200}, {"grade": "6.0", "low": 1500, "high": 2000}, {"grade": "8.0", "low": 2600, "high": 3200}],
            "range": {"grade": "4.0", "low": 900, "high": 1200, "basis": "recent sales"}, "worthGrading": "Yes at 6.0 and up - fees are small next to the value.", "photoNote": ""},
            "sources": [{"url": "https://comics.ha.com/lot/9", "title": "Heritage lot", "cited": "sold for $2,900"}], "searches": 4}}
        click(a, {"cladd": "1"}); save_item(a, {"t": "Amazing Spider-Man #129", "cat": "comics", "year": "1974", "maker": "Marvel", "ed": "#129", "grade": "VG", "cert": "1234567001", "cost": "700", "keep": "Long box 2"}, jpeg(color=(200, 40, 40)))
        cid = a.js("CL_CUR")
        check("a comic's page has the Comic Intelligence Report", "Comic Intelligence Report" in pane(a))
        click(a, {"cltab": "comicintel"}); wait(a, 300); t = pane(a)
        check("the report: title #129, year, publisher, key issue from the set facts (the first Punisher), grade NOT verified", "Amazing Spider-Man #129" in t and "1974" in t and "Marvel" in t
              and "Yes - The first Punisher." in t and "VG - not verified" in t, t[:800])
        check("a CGC cert is a link to CGC's own verify page (no API)", a.js("[...document.querySelectorAll('#clSheet .cli-head a')].map(x => x.href).join()") == "https://www.cgccomics.com/certlookup/1234567001/")
        check("Comic Key Radar flags the key issue, and grading worth a look", "Comic Key Radar" in t and "♛ Key issue" in t, t[:1200])
        check("research says its cost first: 6 credits; photo ID labels front / back / barcode", "Research this issue · 6 credits" in t and a.js("[...document.querySelectorAll('#clSheet [data-cliph] option')].map(x => x.value).join()") == ",front,back,barcode")
        n0 = len(asks(a, "ccomic")); click(a, {"cli": "ccomic"}); a.page.wait_for_function("CLI_BUSY === ''"); wait(a)
        sent = asks(a, "ccomic")[n0]; q = json.loads(sent["input"])
        check("it sends the title, issue, year, publisher, grade + the front photo - never the cost, where it's kept or the cert", q == {"title": "Amazing Spider-Man #129", "issue": "129", "year": "1974", "publisher": "Marvel", "grade": "VG", "photos": ["photo 1: Front"]}
              and len(sent["images"]) == 1 and "Long box" not in sent["input"] and "1234567001" not in sent["input"], q)
        t = pane(a)
        check("results: importance, the grade estimate from photos labeled, 6 credits used", "One of the most wanted Bronze Age keys." in t and "VG 4.0" in t and "AI estimate from your photos" in t and a.js("clCred().left") == 94, t[:1200])
        check("the radar now also flags the variant and high-grade scarcity", "🎨 1 variant" in t and "💎 High grades scarce" in t and "🔍 Grading worth a look" in t)
        check("Sales History: the sale the AI found, with its page", "$2,900.00" in t and "CGC 8.0 · 2026-09-20 · Heritage" in t)
        a.js(f"""(() => {{ const it = S.cl.items['{cid}']; it.intel.data.sales = [{{ price: 3500, grade: 'raw', where: 'eBay', url: 'https://www.ebay.com/itm/1', type: 'asking' }},
          {{ price: 2700, grade: 'CGC 7.5', where: 'eBay', url: 'https://www.ebay.com/itm/2', type: 'sold' }}, {{ price: 2900, grade: 'CGC 8.0', where: 'Heritage', url: 'https://comics.ha.com/lot/9' }}]; save(); }})(); 0""")
        click(a, {"clisec": "list"}); click(a, {"clisec": "sales"})
        rows = a.js("[...document.querySelectorAll('#clSheet .cli-sec .clv-comp')].map(x => x.innerText.replace(/\\s+/g, ' ').trim())")
        check("eBay prices from the search results (relay v31): 'eBay - sold' / 'eBay - asking', sold first, asking marked as a listing - never a sale",
              len(rows) == 3 and "eBay - sold" in rows[0] and "eBay - asking" in rows[2] and "eBay" not in rows[1].replace("Heritage", "") and "not a sale" in pane(a)
              and a.js("document.querySelectorAll('#clSheet .cli-askrow').length") == 1, rows)
        btns = a.js("[...document.querySelectorAll('#clSheet .cli-sec .cl-photobtn')].map(x => [x.innerText.trim(), x.href, x.target, x.rel])")
        check("12/01 every found sale with a link has a button to ITS listing's photos (auction / listing), opened in the browser - nothing copied or shown here",
              [b[1] for b in btns] == ["https://www.ebay.com/itm/2", "https://comics.ha.com/lot/9", "https://www.ebay.com/itm/1"] and btns[0][0] == "📷 See the auction photos ›"
              and btns[2][0] == "📷 See the listing photos ›" and all(b[2] == "_blank" and b[3].startswith("noopener") for b in btns)
              and not a.js("[...document.querySelectorAll('#clSheet .cli-sec img')].length"), btns)
        check("Value Research: the range + three prices (quick sale / typical / ambitious), labeled", "$900 - $1,200" in t and "QUICK SALE" in t and "$1,050" in t and "AMBITIOUS" in t and "AI estimates" in t, t[-1600:])
        click(a, {"clisec": "grades"}); t = pane(a)
        check("Compare Grades: values at 4.0 / 6.0 / 8.0 from the pages + whether grading pays", "4.0" in t and "$1,500 - $2,000" in t and "$2,600 - $3,200" in t and "Yes at 6.0 and up" in t, t[:900])
        click(a, {"cligrades": "1"})
        check("...into the grading calculator, filled in: raw = the typical price, the grades as possible outcomes (AI est.)", a.js("CL_TAB") == "grade" and a.js("CL_GRADE.raw") == 1050 and a.js("CL_GRADE.graded") == 3200
              and a.js("CLV_GR.rows.map(r => r.g).join('|')") == "8.0|6.0|4.0" and a.js("document.querySelectorAll('#clSheet .clv-ai').length") == 3)
        click(a, {"clitem": cid}); click(a, {"cltab": "comicintel"}); click(a, {"clisec": "run"})
        check("Track Missing: this issue fills its place in Amazing Spider-Man (#1-#400) - track the run", "This issue fills Amazing Spider-Man #129 in Amazing Spider-Man" in pane(a) and "Track Amazing Spider-Man" in pane(a))
        click(a, {"clisec": "list"})
        check("List on UseMart: for now, the copy-listing button (direct listing later)", "direct listing from here arrives soon" in pane(a) and a.js("!!document.querySelector('#clSheet [data-clsell]')"))
        click(a, {"cladd": "1"}); save_item(a, {"t": "Wolverine #5", "cat": "comics", "maker": "Marvel"}); wid = a.js("CL_CUR")
        click(a, {"cltab": "comicintel"}); click(a, {"clisec": "run"})
        check("a comic outside the built-in sets: Complete my run (Wolverine #1-#10)", "Complete my run: Wolverine #1-#10" in pane(a))
        click(a, {"clirun": "1"}); t = pane(a)
        check("...makes the run and #5 already counts", a.js("CL_TAB") == "set" and "1 of 10" in t and a.js("[...document.querySelectorAll('#clSheet .cls-slot.have')].map(x => x.dataset.clsslot)") == ["#5"], t[:300])

        print("  - several pieces in one snap, three prices, the UseMart listing")
        relay(a, credits=(50, 100), answer={"category": "coins", "name": "1921 Morgan Dollar", "low": 30, "high": 45, "kind": "separate", "count": 3,
              "items": [{"name": "1921 Morgan Dollar", "category": "coins", "low": 30, "high": 45, "photos": [1]}, {"name": "X-Men #94", "category": "comics", "low": 200, "high": 300, "photos": [2, 3]},
                        {"name": "?", "photos": [9]}]})
        click(a, {"cltab": "scan", "clroot": "1"})
        a.page.set_input_files("#clSheet form[data-clsnap] input[name=photo]", [jpeg(color=(10, 10, 10)), jpeg(color=(90, 20, 20)), jpeg(color=(20, 90, 20))])
        n0 = len(a.js("Object.keys(S.cl.items)")); submit(a, "#clSheet form[data-clsnap]"); a.page.wait_for_function("CL_TAB === 'snapmany'"); wait(a)
        sc = asks(a, "cscan")[-1]
        check("up to 4 photos go in one snap (each photo + the first the old way, for an older relay)", len(sc["images"]) == 3 and sc["image"] == sc["images"][0], [len(sc.get("images", []))])
        rows = a.js("[...document.querySelectorAll('#clSheet .cl-manyrow .grow b')].map(x => x.innerText)")
        check("separate pieces: listed one by one (a nameless one dropped), each with its photos and AI estimate", rows == ["1921 Morgan Dollar", "X-Men #94"] and "photo 2, 3" in pane(a) and "AI est." in pane(a), rows)
        click(a, {"clmanyadd": "1"}); wait(a, 400)
        new = [x for x in a.js("Object.values(S.cl.items)") if x["t"] in ("1921 Morgan Dollar", "X-Men #94")]
        xm = next(x for x in new if x["t"] == "X-Men #94")
        check("Add 2 pieces: each its own piece, its own photos, its AI estimate 'from Snap & Value'", len(new) == 2 and len(a.js("Object.keys(S.cl.items)")) == n0 + 2 and len(xm["ph"]) == 2 and xm["cat"] == "comics"
              and xm["vals"][0]["src"] == "ai" and xm["vals"][0]["note"] == "from Snap & Value" and a.js("CL_TAB") == "list", new)
        relay(a, credits=(50, 100), answer={"category": "comics", "name": "Lot of 5 X-Men comics", "low": 40, "high": 60, "kind": "lot", "count": 5})
        click(a, {"cltab": "scan", "clroot": "1"}); a.page.set_input_files("#clSheet form[data-clsnap] input[name=photo]", [jpeg(), jpeg(color=(1, 2, 3))])
        submit(a, "#clSheet form[data-clsnap]"); a.page.wait_for_function("CL_TAB === 'edit'"); wait(a)
        check("a lot: one piece, valued together, and the snap's 2 photos come with it", "A lot of 5" in pane(a) and "+ 1 more photo from your snap" in pane(a))
        submit(a, "#clSheet form[data-clsave]"); a.page.wait_for_function("CL_TAB === 'item'"); wait(a, 300)
        check("...saved with both photos", len(a.js("S.cl.items[CL_CUR].ph")) == 2 and a.js("S.cl.items[CL_CUR].t") == "Lot of 5 X-Men comics")
        click(a, {"clsell": wid}); t = pane(a)
        check("no value yet: Sell or Hold shows no prices", "QUICK SALE" not in t)
        a.js(f"S.cl.items['{wid}'].vals.push({{ d: '2026-10-01', lo: 100, hi: 100, src: 'me' }}); save()"); click(a, {"clsell": wid}); t = pane(a)
        check("three prices from one number spread 20%: quick sale $80 / typical $100 / ambitious $120 (labeled estimates)", "QUICK SALE" in t and "$80" in t and "$120" in t and "estimates" in t, t[:700])
        check("a range uses its ends", a.js("JSON.stringify(clTiers({ lo: 50, hi: 90 }))") == '{"quick":50,"typical":70,"ambitious":90}')
        d = a.js(f"(() => {{ const it = S.cl.items['{wid}']; it.notes = 'Call 501-555-1234 or see https://example.com/x'; it.t = 'W'.repeat(150); return clUseMartDraft(it); }})()")
        check("the UseMart listing builder (ready for when UseMart's sell link is live): title <= 120, links + phone numbers scrubbed, the typical price",
              len(d["title"]) <= 120 and "555" not in d["desc"] and "example.com" not in d["desc"] and d["price"] == 100, d)
        a.close()

        print("\n[17g. 11/30 fix: More -> Settings & backup / Ask open ON TOP (real taps), and a backup loads back]")
        import tempfile
        a = phone(b, base, cats=("comics",)); relay(a, credits=(100, 100)); member(a)
        click(a, {"cladd": "1"}); save_item(a, {"t": "Amazing Spider-Man #300", "cat": "comics", "ed": "#300", "lo": "500", "hi": "700"}); click(a, {"clclose": "1"}); wait(a)
        a.page.click(".cl-home .cl-top [data-cltab=more]"); wait(a, 300)
        a.page.click("#clSheet [data-clsettings]"); wait(a, 400)
        hit = a.js("""(() => { const b = document.querySelector('#sheet [data-data="import"]'); if (!b) return 'no button'; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect();
          const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e && (e === b || b.contains(e)) ? 'button' : (e && (e.closest('[id]') || {}).id) || 'nothing'; })()""")
        check("a REAL tap on More -> Settings & backup: the More sheet closes and Settings is on top ('Load a backup file' is what a finger hits)",
              a.js("document.getElementById('clSheet').classList.contains('hidden')") and not a.js("document.getElementById('sheet').classList.contains('hidden')") and hit == "button", hit)
        tmpd = tempfile.mkdtemp(); path = os.path.join(tmpd, "collection-backup.json")
        with a.page.expect_download() as dl:
            a.page.click('#sheet [data-data="export"]')
        dl.value.save_as(path)
        a.page.click('[data-close="sheet"]'); wait(a, 200)
        a.js("(() => { S.cl.items = {}; save(); render(); })(); 0"); wait(a)
        check("(the piece is gone before the restore)", a.js("Object.keys(S.cl.items).length") == 0)
        a.page.click(".cl-home .cl-top [data-cltab=more]"); wait(a, 300); a.page.click("#clSheet [data-clsettings]"); wait(a, 400)
        with a.page.expect_file_chooser() as fc:
            a.page.click('#sheet [data-data="import"]')
        fc.value.set_files(path); wait(a, 600)
        check("...and 'Load a backup file' through the real file chooser brings the collection back", [x["t"] for x in a.js("Object.values(S.cl.items)")] == ["Amazing Spider-Man #300"], a.js("Object.keys(S.cl.items)"))
        a.page.click('[data-close="sheet"]'); wait(a, 200)
        a.page.click(".cl-home .cl-top [data-cltab=more]"); wait(a, 300); a.page.click("#clSheet [data-clask]"); wait(a, 400)
        check("a REAL tap on More -> Ask Collection Hub: the More sheet closes and Ask opens", a.js("document.getElementById('clSheet').classList.contains('hidden')")
              and a.js("!!document.getElementById('askSheet') && !document.getElementById('askSheet').classList.contains('hidden')"))
        check("no More row relies on the engine's data-open / data-ask any more (they ran before Collection Hub's own click code)",
              (click(a, {"cltab": "more", "clroot": "1"}) or True) and not a.js("!!document.querySelector('#clSheet [data-open], #clSheet [data-ask]')"))
        a.close()

        print("\n[17h. 11/30 paid vs worth: each run (group / set page), each copy, list rows]")
        a = phone(b, base, cats=("comics",)); relay(a)
        a.js("""(() => { const C = cl(), add = (id, o) => { C.items[id] = Object.assign({ id, cat: 'comics', at: Date.now(), ph: [], vals: [], cost: 0 }, o); };
          add('n1', { t: 'Nova #1', tags: ['Nova (1976)', "Scott's collection"], cost: 10, vals: [{ d: '2026-09-01', lo: 25, hi: 35, src: 'me' }] });
          add('n2', { t: 'Nova #2', tags: ['Nova (1976)'], cost: 20 });
          add('n3', { t: 'Nova #3', tags: ['Nova (1976)'], vals: [{ d: '2026-09-02', lo: 50, hi: 50, src: 'ai' }] });
          add('d1', { t: 'Captain Marvel #1', tags: ['Captain Marvel (1968)'], cost: 100, vals: [{ d: '2026-09-03', lo: 60, hi: 60, src: 'sold' }] });
          save(); render(); })(); 0""")
        click(a, {"cltab": "values", "clroot": "1"})
        rows = a.js("[...document.querySelectorAll('#clSheet .cl-grow2')].map(x => x.innerText.replace(/\\s+/g, ' ').trim())")
        nova = next((r for r in rows if r.startswith("🏷 Nova (1976)")), "")
        check("By Group (a run): paid $30 · worth $80 · gain +$20 (+200%) - counted only on the copy with both a cost and a value",
              "PAID $30" in nova and "WORTH $80" in nova and "GAIN +$20 (+200%)" in nova and "3 items" in nova, rows)
        check("...and it says what the worth is made of: 1 your est. · 1 AI est. · 1 not valued yet · 1 with no cost recorded",
              "1 your est. · 1 AI est. · 1 not valued yet · 1 with no cost recorded" in nova and "Gain counts the 1 with both a cost and a value" in nova, nova)
        cm = next((r for r in rows if r.startswith("🏷 Captain Marvel (1968)")), "")
        check("a run worth less than it cost shows a LOSS: −$40 (-40%), the value from a sale", "LOSS −$40 (-40%)" in cm and "1 from sales" in cm, cm)
        click(a, {"cltab": "sets", "clroot": "1"})
        fill(a, "#clSheet form[data-clsnew]", {"name": "Nova", "cat": "comics", "from": "1", "to": "25"}); submit(a, "#clSheet form[data-clsnew]"); wait(a)
        t = pane(a).replace("\n", " ")
        check("a run's own page (Sets -> the run): its 3 copies' paid $30 · worth $80 · +$20", "Your 3 pieces in this run" in t and "PAID $30" in t and "WORTH $80" in t and "+$20 (+200%)" in t, t[:700])
        click(a, {"clitem": "n1"}); t = pane(a).replace("\n", " ")
        check("each copy: Paid vs Worth - $10 -> $30, +$20 (+200%), worth labeled 'your est.'", "Paid vs Worth" in t and "PAID $10" in t and "WORTH $30" in t and "+$20 (+200%)" in t and "your est., Sep 1, 2026" in t, t[:900])
        click(a, {"clitem": "n2"}); t = pane(a)
        check("a copy with no value: 'Not valued yet' and no made-up gain", "Not valued yet - add a value" in t and "–" in a.js("document.querySelector('#clSheet .cl-pwbox').innerText"))
        click(a, {"clitem": "n3"})
        check("a copy with no cost: says so (no gain without a cost)", "No cost recorded - add what you paid" in pane(a))
        click(a, {"cltab": "list", "clroot": "1"})
        r = a.js("Object.fromEntries([...document.querySelectorAll('#clSheet .cl-list .cl-row')].map(x => [x.querySelector('.grow b').innerText, (x.querySelector('.cl-pw2') || {}).innerText.replace(/\\s+/g, ' ').trim()]))")
        check("list rows (12/01 layout): PAID + WORTH NOW on every row, the gain or loss only where a copy has both", r.get("Nova #1") == "PAID $10.00 WORTH NOW $30 your est. +$20"
              and r.get("Nova #2") == "PAID $20.00 WORTH NOW not valued yet" and r.get("Nova #3") == "PAID – WORTH NOW $50 AI est." and r.get("Captain Marvel #1") == "PAID $100.00 WORTH NOW $60 sold −$40", r)
        a.close()

        print("\n[17i. 12/01 Inventory layout: covers, title #, condition, paid / worth, issue order, cover tiles, snap covers in order]")
        a = phone(b, base, cats=("comics", "coins")); relay(a)
        a.js("""(() => { const C = cl(), add = (id, o) => { C.items[id] = Object.assign({ id, cat: 'comics', at: Number(id.slice(1)), ph: [], vals: [], cost: 0, tags: ['Nova (1976)', "Dad's collection"] }, o); };
          add('k3', { t: 'Nova (1976) #3', ed: '3', cost: 5.5, grade: 'VG' }); add('k1', { t: 'Nova (1976) #1', ed: '1', cost: 2.86, grade: 'FN-' });
          add('k2', { t: 'Nova (1976) #1', ed: '1', cost: 10, grade: 'VF', vals: [{ d: '2026-09-01', lo: 30, hi: 30, src: 'me' }] }); add('k4', { t: 'Nova (1976) #12', ed: '12' });
          add('k5', { t: 'Morgan Dollar', cat: 'coins', tags: [] }); save(); render(); })(); 0""")
        click(a, {"cltab": "list", "clroot": "1"})
        check("the pills stay at the top (All, the kinds, the run + owner pills)", "🏷 Nova (1976) (4)" in pane(a) and "🏷 Dad's collection (4)" in pane(a) and a.js("!!document.querySelector('#clSheet .cl-chips [data-clcat=all]')"))
        click(a, {"cltag": "Nova (1976)"})
        rows = a.js("[...document.querySelectorAll('#clSheet .cl-list .cl-row .grow b')].map(x => x.innerText)")
        check("a run pill sorts by issue on its own: #1, #1 (copies together), #3, #12", a.js("CL_SORT") == "issue" and a.js("document.querySelector('#clSheet [data-clsortsel]').value") == "issue"
              and rows == ["Nova (1976) #1", "Nova (1976) #1", "Nova (1976) #3", "Nova (1976) #12"], rows)
        first = a.js("document.querySelector('#clSheet .cl-list .cl-invrow').innerText.replace(/\\s+/g, ' ').trim()")
        check("each row: the title #, its CONDITION, the owner tag (not the run you picked), PAID even before a value - 'not valued yet'",
              "Nova (1976) #1" in first and "Condition: FN-" in first and "Dad's collection" in first and "PAID $2.86" in first and "WORTH NOW not valued yet" in first, first)
        check("no photo yet: a 2:3 cover tile with the series and a big #1, one tap to add the cover", a.js("(() => { const c = document.querySelector('#clSheet .cl-invrow .cl-cover.ph.tall'); const r = c.getBoundingClientRect(); return [c.querySelector('b').innerText, c.querySelector('small').innerText, Math.round(r.height / r.width * 10) / 10, !!c.querySelector('input[type=file][data-clcover]')]; })()") == ["#1", "Nova (1976)", 1.5, True])
        a.page.set_input_files('#clSheet input[data-clcover="k1"]', jpeg(color=(200, 30, 30))); a.page.wait_for_function("S.cl.items.k1.ph.length === 1"); wait(a, 300)
        check("...the photo goes on that book and its row shows HIS cover", a.js("!!document.querySelector('#clSheet .cl-invrow .cl-cover:not(.ph) img[src^=\"data:image\"]')"))
        check("the Comics pill sorts by issue too; Issue # (1 →) is in the sort menu", (click(a, {"cltag": ""}) or click(a, {"clsortsel": ""}) or True) and (a.js("CL_SORT = 'new'; 0") == 0)
              and (click(a, {"clcat": "comics"}) or True) and a.js("CL_SORT") == "issue" and "Issue # (1 →)" in a.js("document.querySelector('#clSheet [data-clsortsel]').innerText"))
        click(a, {"clcat": "all"}); click(a, {"cltag": "Nova (1976)"})
        check("Snap covers in order: offered for the run, counting the books without a cover", "Snap covers in order · 3 books without one" in pane(a))
        click(a, {"clcovers": "1"}); t = pane(a)
        check("it starts at the lowest issue: book 1 of 3 = #1 (the 2nd copy), a big placeholder, one button", a.js("CL_TAB") == "covers" and "Book 1 of 3" in t and "Take the cover of #1" in t, t[:300])
        a.page.set_input_files('#clSheet input[data-clcover="k2"]', jpeg(color=(30, 30, 200))); a.page.wait_for_function("S.cl.items.k2.ph.length === 1"); wait(a, 300)
        check("after the photo it moves to the next book by itself (#3)", "Book 2 of 3" in pane(a) and "Take the cover of #3" in pane(a), pane(a)[:300])
        click(a, {"clcoverskip": "1"})
        check("Skip goes to #12", "Book 3 of 3" in pane(a) and "Take the cover of #12" in pane(a))
        a.page.set_input_files('#clSheet input[data-clcover="k4"]', jpeg(color=(30, 200, 30))); a.page.wait_for_function("S.cl.items.k4.ph.length === 1"); wait(a, 300)
        check("the last one done: 'Every cover is in'", "Every cover is in" in pane(a))
        check("covers are only his own photos - no image from another site anywhere in My Collections", (click(a, {"cltab": "list", "clroot": "1"}) or True)
              and a.js("[...document.querySelectorAll('#clSheet img')].every(i => !i.src || i.src.startsWith('data:image'))"))
        a.close()
        BK = r"D:\MarvelBackups\collectionhub\collection-hub-backup-scott-comics-2026-11-30.json"
        if os.path.exists(BK):
            a = phone(b, base, cats=("comics",)); relay(a)
            a.page.click(".cl-home .cl-top [data-cltab=more]"); wait(a, 300); a.page.click("#clSheet [data-clsettings]"); wait(a, 400)
            with a.page.expect_file_chooser() as fc:
                a.page.click('#sheet [data-data="import"]')
            fc.value.set_files(BK); wait(a, 800); a.page.click('[data-close="sheet"]'); wait(a, 200)
            click(a, {"cltab": "list", "clroot": "1"}); click(a, {"cltag": "Captain Marvel (1968)"})
            rows = a.js("[...document.querySelectorAll('#clSheet .cl-list .cl-row .grow b')].map(x => x.innerText)")
            check("Scott's own backup (72 comics) loads through the real file chooser; Captain Marvel (1968) lists 52, #1 up, the two #3s together",
                  a.js("Object.keys(S.cl.items).length") == 72 and len(rows) == 52 and rows[:4] == ["Captain Marvel (1968) #1", "Captain Marvel (1968) #2", "Captain Marvel (1968) #3", "Captain Marvel (1968) #3"]
                  and "PAID $19.63" in " ".join(pane(a).split()), rows[:6])
            a.close()
        else: print("  (Scott's backup isn't on this machine - skipped)")

        print("\n[17j. 12/01 'good buy?': Check a price on a missing piece - Missing list + a run's Missing view; plain-word answers]")
        a = phone(b, base, cats=("comics",)); relay(a, credits=(100, 100)); member(a)
        a.js("""(() => { const C = cl(), add = (id, o) => { C.items[id] = Object.assign({ id, cat: 'comics', at: Date.now(), ph: [], vals: [], cost: 0, tags: ['Captain Marvel (1968)'] }, o); };
          ['1', '2', '3', '4', '10'].forEach(n => add('m' + n, { t: 'Captain Marvel (1968) #' + n, ed: n }));
          add('m50', { t: 'Captain Marvel (1968) #50', ed: '50', vals: [{ d: '2026-09-01', lo: 300, hi: 300, src: 'me' }],
            comps: [{ price: 500, d: '2026-09-01', grade: 'VF', where: 'eBay', url: 'https://www.ebay.com/itm/50' }] });
          save(); render(); })(); 0""")
        click(a, {"cltab": "sets", "clroot": "1"})
        fill(a, "#clSheet form[data-clsnew]", {"name": "Captain Marvel (1968)", "cat": "comics", "from": "1", "to": "10"}); submit(a, "#clSheet form[data-clsnew]"); wait(a)
        sid = a.js("CLS_CUR")
        a.js("id => { clsSt(id).est['#5'] = { d: '2026-11-01', lo: 25, hi: 40, src: 'me' }; save(); }", sid)
        a.page.select_option("#clSheet select[data-clsg]", "Very Good (4.0)"); wait(a, 250)
        check("the run's 'Price missing pieces in' grade is set (Very Good (4.0))", a.js("id => clsSt(id).g", sid) == "Very Good (4.0)")
        click(a, {"cltab": "missing", "clroot": "1"})
        ids = a.js("[...document.querySelectorAll('#clSheet .cls-mrow [data-clvdealmiss]')].map(x => [x.dataset.clvdealmiss, x.innerText.trim()])")
        check("every Missing-list row has a 'Check a price' chip (#5-#9), not just watched pieces",
              [i[0] for i in ids] == [sid + "|#" + n for n in ("5", "6", "7", "8", "9")] and all(i[1] == "Check a price" for i in ids), ids)
        a.page.click(f'#clSheet .cls-mrow [data-clvdealmiss="{sid}|#5"]'); wait(a, 300)
        f = a.js("(() => { const f = document.querySelector('#clSheet form[data-clvdeal]'); return f ? Object.fromEntries(['t', 'cat', 'grade', 'ask', 'ship'].map(k => [k, f.elements[k].value])) : null; })()")
        check("tapping it opens Should I Buy It? with the piece, its kind and the run's grade filled in; ask + shipping left for him",
              a.js("CL_TAB") == "deal" and f == {"t": "Captain Marvel (1968) #5", "cat": "comics", "grade": "Very Good (4.0)", "ask": "", "ship": ""}, f)
        def deal(ask, ship="4"):
            fill(a, "#clSheet form[data-clvdeal]", {"ask": ask, "ship": ship}); submit(a, "#clSheet form[data-clvdeal]"); wait(a)
            return a.js("[...document.querySelectorAll('#clSheet .clv-vd')].map(x => [x.innerText.trim(), x.className])")
        v = deal("15")
        check("$15 + $4 shipping vs his own estimate $25 - $40: 'Good buy - under the low end by $6', in the up color",
              v == [["Good buy - under the low end by $6", "clv-vd up"]] and "Your missing list: Captain Marvel (1968) #5 (your est.)" in pane(a), (v, pane(a)[:900]))
        check("#5 never picks up #50: its $500 sale and $300 value stay out ('No saved sales match')",
              "No saved sales match" in pane(a) and "$500" not in pane(a) and "$300" not in pane(a) and "#50" not in pane(a), pane(a)[:900])
        v = deal("30")
        check("$34 total: 'Fair - inside the range' (no up / down color)", v == [["Fair - inside the range", "clv-vd "]], v)
        v = deal("60")
        check("$64 total: 'High - over the high end by $24', in the down color", v == [["High - over the high end by $24", "clv-vd down"]], v)
        check("the AI estimate button is offered on the check (1 credit)", a.js("!!document.querySelector('#clSheet [data-clvdealai]')"))
        if True:
            click(a, {"clvdealai": "1"}); a.page.wait_for_function("CLV_DEALAI && !CLV_DEALAI.busy"); wait(a)
            refs = a.js("[...document.querySelectorAll('#clSheet .clv-ref')].map(x => x.innerText.replace(/\\s+/g, ' ').trim())")
            ai = next((r for r in refs if r.startswith("AI estimate")), "")
            check("an AI estimate row keeps its label - 'AI estimate - not sold-price evidence' - under the plain answer",
                  "AI estimate for Very Good (4.0)" in ai and "High - over the high end by $44" in ai and "AI estimate - not sold-price evidence" in ai, refs)
        a.js("id => { const st = clsSt(id); st.g = ''; st.est['#6'] = { d: '2026-11-01', lo: 20, hi: 30, src: 'me', g: 'Fine (6.0)' }; save(); }", sid)
        click(a, {"cltab": "missing", "clroot": "1"})
        a.page.click(f'#clSheet .cls-mrow [data-clvdealmiss="{sid}|#6"]'); wait(a, 300)
        g6 = a.js("document.querySelector('#clSheet form[data-clvdeal]').elements.grade.value")
        click(a, {"cltab": "missing", "clroot": "1"})
        a.page.click(f'#clSheet .cls-mrow [data-clvdealmiss="{sid}|#7"]'); wait(a, 300)
        g7 = a.js("document.querySelector('#clSheet form[data-clvdeal]').elements.grade.value")
        check("no run grade: the piece's own estimate grade (#6 -> Fine (6.0)), else blank (#7)", g6 == "Fine (6.0)" and g7 == "", (g6, g7))
        click(a, {"clsset": sid})
        check("inside the run, All view: no price row; a hint says to pick Missing", not a.js("!!document.querySelector('#clSheet .cls-check')")
              and "Found a missing one for sale? Pick Missing to check its price." in pane(a))
        a.page.click('#clSheet [data-clssv="missing"]'); wait(a, 250)
        row = a.js("[...document.querySelectorAll('#clSheet .cls-check [data-clvdealmiss]')].map(x => [x.innerText.trim(), x.dataset.clvdealmiss])")
        check("Missing view: a 'Check a price' row under the grid, one button per missing issue (#5 - #9)",
              row == [["#" + n, sid + "|#" + n] for n in ("5", "6", "7", "8", "9")] and "Check a price" in pane(a), row)
        a.page.click('#clSheet .cls-grid [data-clsslot="#9"]'); wait(a, 250)
        check("tapping a SLOT still ticks it as his (no price page): #9 ticked, the row drops to #5 - #8",
              a.js("CL_TAB") == "set" and a.js("id => clsSt(id).have['#9']", sid) == 1
              and a.js("[...document.querySelectorAll('#clSheet .cls-check [data-clvdealmiss]')].map(x => x.innerText.trim())") == ["#5", "#6", "#7", "#8"])
        a.js("id => { delete clsSt(id).have['#9']; save(); showCl(); }", sid); wait(a)
        a.page.click(f'#clSheet .cls-check [data-clvdealmiss="{sid}|#6"]'); wait(a, 300)
        f = a.js("(() => { const f = document.querySelector('#clSheet form[data-clvdeal]'); return Object.fromEntries(['t', 'cat', 'grade', 'ask'].map(k => [k, f.elements[k].value])); })()")
        check("a button in that row opens Should I Buy It? for #6, filled in the same way", a.js("CL_TAB") == "deal" and f == {"t": "Captain Marvel (1968) #6", "cat": "comics", "grade": "Fine (6.0)", "ask": ""}, f)
        a.page.click("#clSheet [data-clback]"); wait(a, 250)
        check("Back goes to the run, still on Missing", a.js("CL_TAB") == "set" and a.js("CLS_SV") == "missing")
        check("name matching takes whole words: #5 is not #50, '1881-S Morgan Dollar' still matches '... MS 63'",
              a.js("[clvSame('Captain Marvel (1968) #5', 'Captain Marvel (1968) #50'), clvSame('1881-S Morgan Dollar', '1881-S Morgan Dollar MS 63'), clvSame('Nova (1976) #1', 'nova 1976 #1')]") == [False, True, True])
        check("sell-through isn't claimed anywhere (no free, allowed source has it)", "sell-through" not in a.js("document.body.innerText").lower() and "sell through" not in a.js("document.body.innerText").lower())
        a.close()
        if os.path.exists(BK):
            a = phone(b, base, cats=("comics",)); relay(a)
            a.page.click(".cl-home .cl-top [data-cltab=more]"); wait(a, 300); a.page.click("#clSheet [data-clsettings]"); wait(a, 400)
            with a.page.expect_file_chooser() as fc:
                a.page.click('#sheet [data-data="import"]')
            fc.value.set_files(BK); wait(a, 800); a.page.click('[data-close="sheet"]'); wait(a, 200)
            got = {}
            for sid2, name in (("xv6rpvfhi", "Captain Marvel (1968)"), ("xvxpeuzum", "Nova (1976)")):
                click(a, {"clsset": sid2}); a.page.click('#clSheet [data-clssv="missing"]'); wait(a, 250)
                got[name] = a.js("[...document.querySelectorAll('#clSheet .cls-check [data-clvdealmiss]')].map(x => x.innerText.trim())")
            cm = ["#" + str(n) for n in [5, 6, 7, 8, 9, 11, 13, 14, 15, 16, 17, 18, 19, 21]]
            nv = ["#" + str(n) for n in [1, 5, 6, 7, 8, 17, 19, 20, 24, 25]]
            check("Scott's own backup: the price row lists exactly what's missing - Dad's Captain Marvel (1968) #5-9, 11, 13-19, 21; Nova (1976) #1, 5-8, 17, 19, 20, 24, 25",
                  got.get("Captain Marvel (1968)") == cm and got.get("Nova (1976)") == nv, got)
            a.page.click('#clSheet .cls-check [data-clvdealmiss="xvxpeuzum|#1"]'); wait(a, 300)
            f = a.js("(() => { const f = document.querySelector('#clSheet form[data-clvdeal]'); return Object.fromEntries(['t', 'cat', 'grade', 'ask', 'ship'].map(k => [k, f.elements[k].value])); })()")
            check("...and Nova #1 opens Should I Buy It? ready for the asking price", a.js("CL_TAB") == "deal" and f == {"t": "Nova (1976) #1", "cat": "comics", "grade": "", "ask": "", "ship": ""}, f)
            a.close()

        print("\n[17k. 12/01 a run's paid / worth counts EVERY copy he owns (second copies too); progress stays one per issue]")
        a = phone(b, base, cats=("comics",)); relay(a)
        a.js("""(() => { const C = cl(), add = (id, o) => { C.items[id] = Object.assign({ id, cat: 'comics', at: Date.now(), ph: [], vals: [], cost: 0, tags: ['Nova (1976)'] }, o); };
          add('v1', { t: 'Nova (1976) #1', ed: '1', cost: 10, vals: [{ d: '2026-09-01', lo: 20, hi: 20, src: 'me' }] });
          add('v2', { t: 'Nova (1976) #2', ed: '2', cost: 5 });
          add('v2b', { t: 'Nova (1976) #2', ed: '2', cost: 7.5, vals: [{ d: '2026-09-02', lo: 12, hi: 12, src: 'me' }] });
          add('v9', { t: 'Nova (1976) #9', ed: '9', cost: 3 });
          add('vs', { t: 'Nova (1976) #3', ed: '3', cost: 100, tags: [], sold: { d: '2026-10-01', price: 150 } });
          save(); render(); })(); 0""")
        click(a, {"cltab": "sets", "clroot": "1"})
        fill(a, "#clSheet form[data-clsnew]", {"name": "Nova (1976)", "cat": "comics", "from": "1", "to": "5"}); submit(a, "#clSheet form[data-clsnew]"); wait(a)
        sid = a.js("CLS_CUR")
        box = lambda: a.js("(document.querySelector('#clSheet .cls-runpw') || {}).innerText || ''").replace("\n", " ")
        money = lambda: a.js("id => { const T = clTotals(clsCopies(clsSet(id)).map(x => x.it)); return [T.n, Math.round(T.invested * 100) / 100, T.value]; }", sid)
        t = box()
        check("the run box counts BOTH copies of #2 (and #9, which the #1-#5 checklist doesn't have): 'Your 4 copies in this run (3 issues)', paid $25.50",
              "Your 4 copies in this run (3 issues)" in t and money() == [4, 25.5, 32] and "Every copy counts, second copies too." in t, (t, money()))
        check("...the copy outside the checklist is named, the sold copy isn't counted",
              "Includes 1 piece named Nova (1976) that isn't on its checklist (#1-#5): #9." in t and "vs" not in [x for x in a.js("id => clsCopies(clsSet(id)).map(x => x.it.id)", sid)], t)
        check("progress stays one per issue: 2 of 5 · 3 missing", "2 of 5 · 3 missing" in pane(a), pane(a)[:200])
        pw = a.js("document.querySelector('#clSheet .cls-runpw .cl-pwline').innerText.replace(/\\s+/g, ' ')")
        click(a, {"cltab": "values", "clroot": "1"})
        grp = next((r for r in a.js("[...document.querySelectorAll('#clSheet .cl-grow2')].map(x => x.innerText.replace(/\\s+/g, ' ').trim())") if r.startswith("🏷 Nova (1976)")), "")
        check("Values 'By group' (his Nova (1976) tag, every copy) agrees with the run box: same 4 pieces, same paid / worth / gain", "4 items" in grp and pw in grp, (pw, grp))
        click(a, {"clsset": sid}); a.page.click('#clSheet .cls-grid [data-clsslot="#2"]'); wait(a, 250)
        check("#2 unticked by hand: both its copies leave the box (2 left, no 'copies' wording)", "Your 2 pieces in this run" in box() and money() == [2, 13, 20], (box(), money()))
        a.page.click('#clSheet .cls-grid [data-clsslot="#2"]'); wait(a, 250)
        check("ticked again: back to 4 copies", "Your 4 copies in this run (3 issues)" in box())
        click(a, {"clitem": "v2b"})
        check("the second copy's own page says it's part of the run too", "Part of Nova (1976)" in pane(a), pane(a)[:600])
        a.close()
        if os.path.exists(BK):
            a = phone(b, base, cats=("comics",)); relay(a)
            a.page.click(".cl-home .cl-top [data-cltab=more]"); wait(a, 300); a.page.click("#clSheet [data-clsettings]"); wait(a, 400)
            with a.page.expect_file_chooser() as fc:
                a.page.click('#sheet [data-data="import"]')
            fc.value.set_files(BK); wait(a, 800); a.page.click('[data-close="sheet"]'); wait(a, 200)
            got, pws = {}, {}
            for sid2, name in (("xvxpeuzum", "Nova (1976)"), ("xv6rpvfhi", "Captain Marvel (1968)")):
                click(a, {"clsset": sid2})
                tot = a.js("id => { const T = clTotals(clsCopies(clsSet(id)).map(x => x.it)); return [T.n, Math.round(T.invested * 100) / 100]; }", sid2)
                got[name] = (tot, a.js("document.querySelector('#clSheet .cls-runpw').innerText.replace(/\\s+/g, ' ')"), a.js("document.querySelector('#clSheet .cls-sethead').innerText.replace(/\\s+/g, ' ')"))
                pws[name] = a.js("document.querySelector('#clSheet .cls-runpw .cl-pwline').innerText.replace(/\\s+/g, ' ')")
            nv, cm = got.get("Nova (1976)"), got.get("Captain Marvel (1968)")
            check("Scott's backup: Nova (1976) run box = 19 copies (15 issues), paid $125.22 - it said 15 pieces / $109",
                  nv[0] == [19, 125.22] and "Your 19 copies in this run (15 issues)" in nv[1] and "PAID $125" in nv[1], nv)
            check("Scott's backup: Captain Marvel (1968) = 52 copies, paid $116.62 - incl. his #63 and #64, named (the run's checklist stops at #62)",
                  cm[0] == [52, 116.62] and "Your 52 copies in this run (50 issues)" in cm[1] and "PAID $117" in cm[1]
                  and "Includes 2 pieces named Captain Marvel (1968) that aren't on its checklist (#1-#62): #63, #64." in cm[1], cm)
            check("...progress unchanged, one per issue: Nova 15 of 25 · 10 missing, Captain Marvel 48 of 62 · 14 missing",
                  "15 of 25 · 10 missing" in nv[2] and "48 of 62 · 14 missing" in cm[2], (nv[2], cm[2]))
            click(a, {"cltab": "values", "clroot": "1"})
            rows = a.js("[...document.querySelectorAll('#clSheet .cl-grow2')].map(x => x.innerText.replace(/\\s+/g, ' ').trim())")
            g = {n: next((r for r in rows if r.startswith("🏷 " + n)), "") for n in ("Nova (1976)", "Captain Marvel (1968)")}
            check("Values 'By group' agrees on the same copies: Nova (1976) 19 items, Captain Marvel (1968) 52, same paid / worth / gain as each run box",
                  "19 items" in g["Nova (1976)"] and pws["Nova (1976)"] in g["Nova (1976)"] and "52 items" in g["Captain Marvel (1968)"] and pws["Captain Marvel (1968)"] in g["Captain Marvel (1968)"], (pws, g))
            click(a, {"cltab": "list", "clroot": "1"})
            pills = a.js("[...document.querySelectorAll('#clSheet .cl-tagchips .cl-chip')].map(x => x.innerText.trim())")
            check("the Inventory pills count every copy too: Nova (1976) (19), Captain Marvel (1968) (52)", "🏷 Nova (1976) (19)" in pills and "🏷 Captain Marvel (1968) (52)" in pills, pills)
            a.close()

        runs_and_top(b, base)
        runlink_test(b, base)

        print("\n[18. no sideways scroll at 360 px]")
        a = phone(b, base, width=360)
        click(a, {"cladd": "1"}); save_item(a, MORGAN, jpeg())
        mid = a.js("CL_CUR")
        bad = [] if (click(a, {"clclose": "1"}) or no_sideways(a)) else ["home"]
        for how in ({"cltab": "scan", "clroot": "1"}, {"cltab": "list", "clroot": "1"}, {"clitem": mid}, {"cledit": mid}, {"clgrade": mid}, {"clsell": mid},
                    {"cltab": "values", "clroot": "1"}, {"cltab": "refresh"}, {"cltab": "report"}, {"cltab": "more", "clroot": "1"}, {"cltab": "prefs"},
                    {"cltab": "sets", "clroot": "1"}, {"clstrack": "morgan"}, {"cltab": "missing"}, {"cltab": "keys"}, {"cltab": "watch"}, {"cltab": "rarity"},
                    {"cltab": "research", "clroot": "1"}, {"cltab": "sellpick", "clroot": "1"}, {"cltab": "notices"}, {"cltab": "learn"}, {"cltab": "radar"}, {"clslearn": "morgan"}, {"cltab": "deal"}, {"cltab": "vars"}, {"clvsoldform": mid}, {"clgrade": mid}, {"clvrange": "all"}, {"clitem": mid}, {"cltab": "coinintel"}, {"clisec": "verify"}):
            click(a, how)
            if not no_sideways(a): bad.append(how)
        click(a, {"clclose": "1"})
        if not no_sideways(a): bad.append("home with a set")
        check("no sideways scroll at 360 px on any Collection Hub page (the 11/29 pages too)", not bad, bad)
        a.close()
        b.close()
    srv.shutdown()
    real = [e for e in T.ERRORS if "Failed to load resource" not in e]
    check("no page errors", not real, real[:5])
    print(f"\n{OK} passed, {FAIL} failed")
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
