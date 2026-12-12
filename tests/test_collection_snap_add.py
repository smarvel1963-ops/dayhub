"""
SAVE AS: test_collection_snap_add.py   LOCATION: C:/MarvelApps/dayhub/tests/test_collection_snap_add.py

COLLECTION HUB - SNAP -> ADD -> OFF THE NEED LIST (Scott 12/12: "on collectors apps you should be able to take a pic then have it looked up
graded maybel and added to collection and marked off need list"). "Need list" = what's missing from the tracked sets + the Watchlist.
Drives the real Collection Hub page at phone width (375 px) with a FAKE AI relay (no paid call is ever made). Checks: a fairly sure scan
opens the result card (photo, what it is, "Looks like ... (a guess from the photo)", the labeled AI estimate, one need-list line) and
nothing is saved until the tap; one tap saves the piece, fills its set slot and takes the watched piece off; the note that stays on, with
UNDO (the watched piece's saved prices, sales, target and place in the list come back exactly, a hand untick too) and Snap the next one;
only a sure match goes by itself - an unsure one, his own run under a shorter name, and a slot unticked by hand are questions; already have
it; fits a set - track it; not sure (low) = the form first, and saving it marks off the same way; several pieces in one snap (the same line
on each row, the total after); an older relay without gradeRange / gradeWhy; the guessed grade stays out of searches and listing titles;
the Play app; old saved data; Scott's own backup loaded through the real file chooser; backup + restore; odd text from the AI.

RUN:   python tests/test_collection_snap_add.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
       python tests/test_collection_snap_add.py --shots <folder>   also saves the screenshots (made-up pieces).
"""
import json, os, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
import test_collection as TC
from test_collection import jpeg, wait, pane, no_sideways, click, submit, save_item, photos_in_db, phone, relay, member, asks, SCOTT_BK
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
import io

OK = FAIL = 0
SHOTS = sys.argv[sys.argv.index("--shots") + 1] if "--shots" in sys.argv else ""
W = 375
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}")
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}")

def pic(label, color=(120, 70, 40), shape="coin"):
    """A made-up piece drawn for the photo (no real photo, nobody's cover)."""
    im = Image.new("RGB", (900, 1100 if shape == "book" else 900), (34, 40, 58)); d = ImageDraw.Draw(im)
    if shape == "book": d.rectangle((110, 60, 790, 1040), fill=color, outline=(240, 220, 160), width=10); d.rectangle((150, 110, 750, 260), fill=(250, 240, 200))
    else: d.ellipse((90, 90, 810, 810), fill=color, outline=(230, 200, 140), width=16)
    try:
        from PIL import ImageFont; f = ImageFont.truetype("arialbd.ttf", 54)
    except Exception: f = None
    d.text((450, 185 if shape == "book" else 450), label, fill=(20, 20, 30), anchor="mm", font=f)
    b = io.BytesIO(); im.save(b, "JPEG", quality=85); return {"name": "piece.jpg", "mimeType": "image/jpeg", "buffer": b.getvalue()}

def shot(a, name, el="#clSheet .sheet-body"):
    if not SHOTS: return
    os.makedirs(SHOTS, exist_ok=True); a.page.evaluate("document.getElementById('toast') && document.getElementById('toast').classList.remove('show')"); wait(a, 350)
    a.page.screenshot(path=os.path.join(SHOTS, name + ".png"))

# a REAL answer from the live relay (v33, 12/12), word for word
REAL = r'''{"category":"coins","name":"1964 Kennedy Half Dollar","year":"1964","maker":"U.S. Mint","edition":"90% silver, obverse","grade":"about AU-55","gradeRange":"AU 50 to MS 63","gradeWhy":"Bright surfaces with light friction on hair and cheek; only one side shown.","low":15,"high":30,"confidence":"high","note":"Silver content drives value; uncirculated or key varieties would sell higher. Silver spot price moves the range.","search":"1964 Kennedy half dollar 90% silver sold","kind":"one","count":1}'''

def ans(name, cat="comics", conf="high", **k):
    return {"category": cat, "name": name, "year": "", "maker": "", "edition": "", "grade": "", "low": 10, "high": 20, "confidence": conf, "note": "", "search": name, "kind": "one", "count": 1, "items": [], **k}

def snap(a, answer, photos=None, until="snapcard", credits=(90, 100)):
    """One scan with the fake AI's answer, through the real Scan form."""
    relay(a, answer, credits=credits); click(a, {"cltab": "scan", "clroot": "1"})
    a.page.set_input_files("#clSheet form[data-clsnap] input[name=photo]", photos or [jpeg()])
    submit(a, "#clSheet form[data-clsnap]"); a.page.wait_for_function(f"CL_TAB === '{until}' && !CL_BUSY", timeout=8000); wait(a)

def flat(a): return " ".join(pane(a).split())
def need(a): return [" ".join(x.split()) for x in a.js("[...document.querySelectorAll('#clSheet .cls-need')].map(x => x.innerText)")]
def note(a): return " ".join(a.js("(document.querySelector('#clSheet .cl-added') || {}).innerText || ''").split())
def tap(a, sel): a.page.click("#clSheet " + sel); wait(a, 250)
def add(a): a.page.click("#clSheet [data-clsnapadd]"); a.page.wait_for_function("CL_TAB === 'item' && !CL_BUSY"); wait(a, 300)
def undo(a): a.page.click("#clSheet [data-cladded=undo]"); wait(a, 300)
STATE = "JSON.parse(JSON.stringify({ items: cl().items, watch: Object.entries(cl().watch), sets: cl().sets, custom: cl().custom }))"
def state(a): return a.js(STATE)

SEED = """(() => { const C = cl(); C.sets = { asm: { on: true, have: { '#1': 1, '#2': 1 }, not: {}, est: { '#129': { d: '2026-09-01', lo: 900, hi: 1400, src: 'me' } } } };
  C.watch = { w1: { t: '1921 Peace Dollar', cat: 'coins', note: '', at: 1, vals: [], comps: [] },
    'asm|#129': { t: 'Amazing Spider-Man #129', cat: 'comics', note: 'Key issue', at: 2, vals: [{ d: '2026-08-01', lo: 800, hi: 1200, src: 'ai' }, { d: '2026-09-01', lo: 900, hi: 1400, src: 'me' }], target: 950,
      comps: [{ d: '2026-07-04', price: 1010, grade: 'VG 4.0', where: 'a show', url: 'https://example.com/sale' }] },
    w2: { t: 'Wolverine #1', cat: 'comics', note: '', at: 3, vals: [], comps: [], target: 60 } };
  C.items = { i1: { t: 'Amazing Spider-Man #3', cat: 'comics', grade: 'VG 4.0', at: 5 } }; cl(); save(); render(); })(); 0"""

def main():
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()

        print("\n[1. A fairly sure scan: the result card, nothing saved yet]")
        a = phone(b, base, width=W); member(a); a.js(SEED); before = state(a)
        snap(a, ans("Amazing Spider-Man #129", year="1974", maker="Marvel", edition="#129", grade="VG looking", gradeRange="VG 4.0 to FN 6.0", gradeWhy="spine wear and a soft corner", low=900, high=1500,
                    note="The grade moves this one the most"), [pic("MADE-UP #129", (150, 60, 60), "book")])
        t = flat(a)
        check("high confidence: the card comes first, not the long form", a.js("CL_TAB") == "snapcard" and not a.js("!!document.querySelector('#clSheet form[data-clsave]')") and a.js("document.querySelectorAll('#clSheet .cl-resph img').length") == 1)
        check("...what it is, with every field that will be saved", "Amazing Spider-Man #129" in t and "Comic Books · 1974 · Marvel · #129" in t and "high confidence" in t, t[:400])
        check("...how it looks: the range, 'a guess from the photo', and why", "Looks like VG 4.0 to FN 6.0 (a guess from the photo)" in t and "spine wear and a soft corner" in t, t)
        check("...the AI estimate with its label", "$900 – $1,500" in t and "AI estimate - not sold-price evidence" in t, t)
        check("...and never the word 'graded'", "graded" not in t.lower(), t)
        check("the ONE need-list line: marks it off (3 -> 4 of 400) and off the watchlist", need(a) == ["🎯 On your need list - adding it marks it off (Amazing Spider-Man 3 → 4 of 400) and takes it off your watchlist"], need(a))
        check("the key issue is named (the set's own fact)", "♛ Key issue - The first Punisher." in t, t)
        check("the button says what it does", a.js("document.querySelector('#clSheet [data-clsnapadd]').innerText.trim()") == "✓ Add it + mark it off")
        check("nothing is saved until he taps", state(a) == before and photos_in_db(a) == 0)
        check("one scan = one AI request, 1 credit", len(asks(a, "cscan")) == 1 and len([x for x in a.ctx._ai if x["task"] not in ("cscan", "clcredits", "verify", "clcloud")]) == 0 and a.js("clCred().left") == 89, [x["task"] for x in a.ctx._ai])
        check("no sideways scroll at 375 px", no_sideways(a)); shot(a, "01_result_card_on_need_list")

        print("\n[2. One tap: saved, marked off, the note that stays on]")
        a.js("document.querySelector('#clSheet [data-clsnapadd]').click(); document.querySelector('#clSheet [data-clsnapadd]').click()")       # a double tap
        a.page.wait_for_function("CL_TAB === 'item' && !CL_BUSY"); wait(a, 300)
        ids = [k for k in a.js("Object.keys(S.cl.items)") if k != "i1"]; it = a.js("S.cl.items[CL_CUR]")
        check("a double tap adds it once", len(ids) == 1, ids)
        check("the piece: every field, its photo, the value as an AI estimate 'from Snap & Value'", it["t"] == "Amazing Spider-Man #129" and it["cat"] == "comics" and it["year"] == "1974" and it["maker"] == "Marvel" and it["ed"] == "#129"
              and len(it["ph"]) == 1 and photos_in_db(a) == 1 and it["vals"] == [{"d": "2026-10-01", "lo": 900, "hi": 1500, "src": "ai", "note": "from Snap & Value"}], it)
        check("its condition is kept as a guess", it["grade"] == "VG 4.0 to FN 6.0 (photo guess)", it["grade"])
        check("the set slot is filled and the watched piece is off the Watchlist (the other two stay)", a.js("clsHave(clsSet('asm')).has('#129')") and list(a.js("Object.keys(S.cl.watch)")) == ["w1", "w2"] and a.js("clsMissing().every(m => m.slot !== '#129')"))
        check("the sale he had saved for it goes with the piece, not lost", [c["price"] for c in it["comps"]] == [1010], it["comps"])
        check("the note: Added. Marked off your need list: ... (4 of 400)", note(a).startswith("✕ Added. Marked off your need list: ✓ Amazing Spider-Man #129 (4 of 400)") and "Snap the next one" in note(a) and "Undo" in note(a), note(a))
        check("...with what the next scan costs, before it runs", "89 of 100 AI credits left this month · a scan uses 1." in note(a), note(a))
        a.page.wait_for_timeout(2600)
        check("...it stays on after the toast is gone", "Marked off your need list" in note(a) and not a.js("document.getElementById('toast').classList.contains('show')"))
        click(a, {"cltab": "list", "clroot": "1"}); click(a, {"clitem": ids[0]})
        check("...and is still there when he comes back to the piece", "Marked off your need list" in note(a))
        check("no sideways scroll", no_sideways(a)); a.js("document.querySelector('#clSheet .sheet-body').scrollTop = 0"); shot(a, "02_added_marked_off")

        print("\n[3. Undo puts everything back exactly]")
        undo(a); after = state(a)
        check("the piece and its photo are gone", "i1" in after["items"] and len(after["items"]) == 1 and photos_in_db(a) == 0, (list(after["items"]), photos_in_db(a)))
        check("the watched piece is back: both prices, the saved sale, the target $950, and its place in the list", after["watch"] == before["watch"], after["watch"])
        check("the slot is missing again, its own price kept, the sets as they were", after["sets"] == before["sets"] and a.js("clsMissing().some(m => m.slot === '#129' && m.est.lo === 900 && m.watch)"), after["sets"])
        check("he is back on Scan, ready for the next", a.js("CL_TAB") == "scan" and a.js("CL_ADDED") is None)
        snap(a, ans("Amazing Spider-Man #129", year="1974")); add(a)
        a.js("S.cl.watch.w9 = { t: 'Hulk #181', cat: 'comics', note: '', at: 9, vals: [], comps: [] }; save()"); undo(a)
        check("something he put on the watchlist after adding is kept by Undo", a.js("Object.keys(S.cl.watch)") == ["w1", "asm|#129", "w2", "w9"], a.js("Object.keys(S.cl.watch)"))
        snap(a, ans("Amazing Spider-Man #129", year="1974")); add(a); pid = a.js("CL_CUR")
        click(a, {"cledit": pid}); save_item(a, {"cost": "850"})
        check("once he edits the piece the note stays but Undo is gone (his edits are never thrown away)", "Marked off your need list" in note(a) and "Undo" not in note(a), note(a))
        snap(a, ans("Amazing Spider-Man #50", year="1967")); add(a); check("a new piece: Undo is there", "Undo" in note(a))
        n0 = a.js("S.cl.items[CL_CUR].cost = 12; Object.keys(S.cl.items).length"); tap(a, "[data-cladded=undo]")
        check("...changed behind the note's back (a background update): Undo refuses, nothing is lost", a.js("Object.keys(S.cl.items).length") == n0 and a.js("S.cl.items[CL_CUR].cost") == 12 and "Undo" not in note(a), note(a))
        a.js("document.querySelector('#clSheet .clv-cform [name=price]').value = '41'"); submit(a, "#clSheet form.clv-cform"); wait(a, 300)
        check("...he saves a sale on it: Undo goes away, so the sale can't be lost", a.js("S.cl.items[CL_CUR].comps.length") == 1 and "Undo" not in note(a) and "Marked off your need list" in note(a), note(a))
        tap(a, "[data-cladded=x]"); check("✕ closes the note", note(a) == "" and a.js(f"!!S.cl.items['{pid}']"))
        a.close()

        print("\n[4. A watched piece that isn't in a set: sure goes by itself, unsure asks]")
        a = phone(b, base, width=W); member(a); a.js(SEED); before = state(a)
        snap(a, ans("Wolverine #1", year="1982", grade="NM", low=60, high=90))
        check("the same name: 'takes Wolverine #1 off your watchlist'", need(a) == ["🎯 On your need list - adding it takes Wolverine #1 off your watchlist"], need(a))
        check("an older relay (no gradeRange / gradeWhy): 'Looks like NM (a guess from the photo)'", "Looks like NM (a guess from the photo)" in flat(a), flat(a)); add(a)
        check("off the watchlist, and the note names it", "w2" not in a.js("S.cl.watch") and "✓ Wolverine #1 (watchlist)" in note(a), note(a)); undo(a)
        check("Undo: back with its $60 target", state(a) == before)
        snap(a, ans("Wolverine #11", year="1989")); check("#11 is not #1: no line, no question", need(a) == [], need(a))
        check("...and the button just adds it", a.js("document.querySelector('#clSheet [data-clsnapadd]').innerText.trim()") == "Add to my collection"); add(a)
        check("...the note says it wasn't on the need list; the watchlist is whole", "It wasn't on your need list." in note(a) and len(a.js("Object.keys(S.cl.watch)")) == 3, note(a)); undo(a)
        snap(a, ans("Wolverine Limited Series #1", year="1982")); n = need(a)
        check("less sure: it asks, and nothing goes by itself", len(n) == 1 and n[0].startswith("Is this the one on your watchlist: Wolverine #1?") and "Yes, mark it off" in n[0], n); shot(a, "03_asks_when_unsure")
        tap(a, ".cls-nbtn .cl-chip:not(.gold)"); check("No: the question goes away, the button just adds", need(a) == [] and "Add to my collection" in a.js("document.querySelector('#clSheet [data-clsnapadd]').innerText")); add(a)
        check("...added, and Wolverine #1 is still on the watchlist (not asked again)", "w2" in a.js("S.cl.watch") and "Is this the one" not in note(a), note(a)); undo(a)
        snap(a, ans("Wolverine Limited Series #1", year="1982")); tap(a, ".cls-nbtn .cl-chip.gold")
        check("Yes: the line turns into 'adding it takes Wolverine #1 off your watchlist'", need(a) == ["🎯 On your need list - adding it takes Wolverine #1 off your watchlist"], need(a)); add(a)
        check("...and it does", "w2" not in a.js("S.cl.watch")); undo(a); check("...Undo brings it back", state(a) == before)
        snap(a, ans("Wolverine Limited Series #1", year="1982")); add(a)
        check("added without answering: the note asks", "Added. Is this the one on your watchlist: Wolverine #1?" in note(a) and "w2" in a.js("S.cl.watch"), note(a))
        tap(a, ".cl-added .cls-nbtn .cl-chip.gold")
        check("...Yes there marks it off too", "w2" not in a.js("S.cl.watch") and "Marked off your need list: ✓ Wolverine #1 (watchlist)" in note(a), note(a))
        undo(a); check("...and Undo still puts it all back", state(a) == before)
        a.js("S.cl.watch = { g1: { t: '1909-S VDB Lincoln Cent', cat: 'coins', vals: [{ d: '2026-09-01', lo: 700, hi: 900, src: 'me' }], target: 650 } }; cl(); save()")
        snap(a, ans("Lincoln Cent", "coins", conf="medium")); check("'Lincoln Cent' with no date never takes 1909-S VDB off by itself", "w" not in need(a) and all("adding it takes" not in x for x in need(a)), need(a)); add(a)
        check("...it is still watched, price and target too", a.js("S.cl.watch.g1.target") == 650 and a.js("S.cl.watch.g1.vals.length") == 1)
        a.close()

        print("\n[5. The name rules themselves]")
        a = phone(b, base, width=W)
        fit = lambda t, w, cat="comics", wc=None, **k: a.js("([p, w]) => clsNameFit(p, w)", [{"t": t, "cat": cat, "year": k.get("year", ""), "ed": k.get("ed", ""), "maker": k.get("maker", "")}, {"t": w, "cat": wc or cat}])
        table = [("the same words", fit("Hulk #181", "Hulk #181"), "same"), ("more words on the new one", fit("Incredible Hulk #181 (1974)", "Incredible Hulk #181"), "same"),
                 ("another issue", fit("Hulk #180", "Hulk #181"), ""), ("#5 is not #50", fit("Wolverine #5", "Wolverine #50"), ""),
                 ("the year typed apart", fit("Kennedy Half Dollar", "1964 Kennedy Half Dollar", "coins", year="1964"), "same"), ("another year", fit("1921 Peace Dollar", "1922 Peace Dollar", "coins"), ""),
                 ("another mint mark", fit("1914-S Barber Dime", "1914-D Barber Dime", "coins"), ""), ("a mint mark the photo didn't show", fit("1914 Barber Dime", "1914-D Barber Dime", "coins"), "maybe"),
                 ("no number read", fit("Incredible Hulk", "Incredible Hulk #181"), "maybe"), ("a general wish", fit("1881-S Morgan Dollar", "Morgan Dollar", "coins"), "maybe"),
                 ("a reprint", fit("Amazing Fantasy #15 Facsimile Edition", "Amazing Fantasy #15"), "maybe"), ("an annual", fit("X-Men Annual #1", "X-Men #1"), ""),
                 ("'Facsimile' only in the edition", fit("Amazing Fantasy #15", "Amazing Fantasy #15", ed="Facsimile Edition"), "maybe"), ("wanted as a facsimile", fit("Amazing Fantasy #15 Facsimile Edition", "Amazing Fantasy #15 Facsimile Edition"), "same"),
                 ("a different hero", fit("Captain America #100", "Captain Marvel #100"), ""), ("another kind of piece", fit("Hulk #181", "Hulk #181", "cards", "comics"), "maybe"),
                 ("an earlier run's issue", fit("X-Men #1", "X-Men #1 (1991)", year="1963"), "")]
        bad = [x for x in table if x[1] != x[2]]
        check(f"{len(table)} name checks: only the same piece is 'sure', a doubt is a question, another number is a no", not bad, bad)

        print("\n[6. Unticked by hand: his call, always asked]")
        relay(a); member(a); a.js(SEED); a.js("S.cl.sets.asm.not = { '#3': 1, '#40': 1 }; S.cl.watch['asm|#40'] = { t: 'Amazing Spider-Man #40', cat: 'comics', vals: [] }; cl(); save()"); before = state(a)
        snap(a, ans("Amazing Spider-Man #40")); n = need(a)
        check("it asks: 'You unticked Amazing Spider-Man #40 by hand. Is this the one?' - one question, not two", len(n) == 1 and n[0].startswith("You unticked Amazing Spider-Man #40 by hand. Is this the one?"), n); add(a)
        check("added without an answer: the slot stays unticked and the watched piece stays", not a.js("clsHave(clsSet('asm')).has('#40')") and "asm|#40" in a.js("S.cl.watch") and "You unticked" in note(a), note(a)); undo(a)
        snap(a, ans("Amazing Spider-Man #40")); tap(a, ".cls-nbtn .cl-chip.gold"); add(a)
        check("Yes: the slot is filled (3 of 400 now) and it leaves the watchlist", a.js("clsHave(clsSet('asm')).has('#40')") and "asm|#40" not in a.js("S.cl.watch") and "✓ Amazing Spider-Man #40 (3 of 400)" in note(a), note(a))
        undo(a); check("Undo: unticked again, watched again - exactly as before", state(a) == before, state(a)["sets"])
        a.close()

        print("\n[7. His own runs are named by year; a photo says it shorter]")
        a = phone(b, base, width=W, cats=("comics",)); member(a)
        a.js("""(() => { const C = cl(), S20 = Array.from({ length: 20 }, (_, i) => '#' + (i + 1)); C.custom = [{ id: 'xmadeup0001', name: 'Star Ranger (1968)', cat: 'comics', slots: S20, find: 'Star Ranger (1968)' }, { id: 'xmadeup0002', name: 'Star Ranger (2002)', cat: 'comics', slots: S20, find: 'Star Ranger (2002)' }];
          C.sets = { xmadeup0001: { on: true, have: {}, not: {}, est: {} }, xmadeup0002: { on: true, have: {}, not: {}, est: {} } }; C.items = { r1: { t: 'Star Ranger (1968) #4', cat: 'comics', grade: 'VG 4.0' } }; cl(); save(); render(); })(); 0"""); before = state(a)
        snap(a, ans("Star Ranger #17", year="1969", maker="Made-Up Comics")); n = need(a)
        check("'Star Ranger #17' from 1969: 'Is this Star Ranger (1968) #17, missing from your set?' - the 2002 run isn't asked about", len(n) == 1 and n[0].startswith("Is this Star Ranger (1968) #17, missing from your set?"), n)
        tap(a, ".cls-nbtn .cl-chip.gold")
        check("Yes: it takes his set's name and is on the need list (1 -> 2 of 20)", need(a) == ["🎯 On your need list - adding it marks it off (Star Ranger (1968) 1 → 2 of 20)"] and "Star Ranger (1968) #17" in flat(a), need(a)); add(a)
        check("...added and counted in the run, its money too", a.js("S.cl.items[CL_CUR].t") == "Star Ranger (1968) #17" and a.js("clsCopies(clsSet('xmadeup0001')).length") == 2 and "✓ Star Ranger (1968) #17 (2 of 20)" in note(a), note(a))
        undo(a); check("Undo", state(a) == before)
        snap(a, ans("Star Ranger #17", year="1969")); add(a); tap(a, ".cl-added .cls-nbtn .cl-chip.gold")
        check("the same question answered after adding works the same", a.js("S.cl.items[CL_CUR].t") == "Star Ranger (1968) #17" and "✓ Star Ranger (1968) #17 (2 of 20)" in note(a), note(a)); undo(a); check("...and Undo", state(a) == before)
        snap(a, ans("Star Ranger #4", year="1968")); check("a copy he has under the longer name: 'You may already have this one: Star Ranger (1968) #4 (VG 4.0)'", need(a) == ["📚 You may already have this one: Star Ranger (1968) #4 (VG 4.0)"], need(a))
        snap(a, ans("Star Ranger #17", year="1950")); check("a book from 1950 can't be in either run: no question", need(a) == [], need(a))
        a.close()

        print("\n[7b. A set with volumes and annuals (12/05)]")
        a = phone(b, base, width=W, cats=("comics",)); member(a)
        a.js("""(() => { const C = cl(); C.custom = [{ id: 'xvoltest001', name: 'Star Ranger', cat: 'comics', find: 'Star Ranger', slots: ['#1'], run: [{ v: 1, iss: [[1, 25]], a: 1, y: '1976', y2: '1979' }, { v: 2, iss: [[1, 18]], a: 0, y: '1994', y2: '1995' }] }];
          C.sets = { xvoltest001: { on: true } }; C.items = { r1: { t: 'Star Ranger #3', year: '1976', cat: 'comics', grade: 'VG 4.0' } }; C.watch = { 'xvoltest001|Vol. 2 #3': { t: 'Star Ranger Vol. 2 #3', cat: 'comics', target: 8 } }; cl(); save(); render(); })(); 0"""); before = state(a)
        snap(a, ans("Star Ranger #3", year="1994")); check("#3 from 1994: the line names the volume, and the watched one comes off", need(a) == ["🎯 On your need list - adding it marks it off (Star Ranger Vol. 2 #3, 1 → 2 of 44) and takes it off your watchlist"], need(a)); add(a)
        check("...filled in volume 2; his volume 1 copy is untouched", a.js("[...clsHave(clsSet('xvoltest001')).keys()].sort().join()") == "#3,Vol. 2 #3" and "✓ Star Ranger Vol. 2 #3 (2 of 44)" in note(a) and not a.js("Object.keys(S.cl.watch).length"), note(a)); undo(a); check("...Undo", state(a) == before)
        snap(a, ans("Star Ranger #3", year="1976")); check("#3 from 1976: 'You already have 1 copy', the watched volume 2 stays", need(a) == ["📚 You already have 1 copy (VG 4.0)"], need(a))
        snap(a, ans("Star Ranger Annual #1", year="1977")); check("the annual is its own spot", need(a) == ["🎯 On your need list - adding it marks it off (Star Ranger Annual #1, 1 → 2 of 44)"], need(a))
        a.close()

        print("\n[7c. A reprint, a lot or an annual is not the issue itself (12/12)]")
        a = phone(b, base, width=W); member(a); a.js(SEED); before = state(a); FAC = dict(year="2023", maker="Marvel", edition="Facsimile Edition", grade="NM", low=3, high=5)
        Q = "Looks like a facsimile of Amazing Spider-Man #129. Count it for your set? Yes, count it No"; have = lambda: a.js("clsHave(clsSet('asm')).has('#129')")
        snap(a, ans("Amazing Spider-Man #129", **FAC), [pic("MADE-UP #129", (150, 60, 60), "book")])
        check("a $4 facsimile of #129: one question, not 'on your need list', and no 'Key issue'", need(a) == [Q] and "Key issue" not in flat(a) and a.js("document.querySelector('#clSheet [data-clsnapadd]').innerText.trim()") == "Add to my collection", need(a))
        check("no sideways scroll", no_sideways(a)); shot(a, "08_facsimile_asks"); add(a)
        check("added without an answer: #129 is still missing, the watched one keeps its $950 target, the note asks", not have() and a.js("clsProg(clsSet('asm')).have") == 3 and a.js("clsMissing().some(m => m.slot === '#129')") and a.js("S.cl.watch['asm|#129'].target") == 950
              and "Added. Looks like a facsimile of Amazing Spider-Man #129. Count it for your set?" in note(a), note(a))
        check("...and it isn't listed as a key find", a.js("clsKeyItems().map(x => x.it.t)") == ["Amazing Spider-Man #3"], a.js("clsKeyItems().map(x => x.it.t)"))
        tap(a, ".cl-added .cls-nbtn .cl-chip.gold")
        check("Yes in the note: the slot is ticked as his (3 -> 4), the watched original stays watched", have() and a.js("S.cl.sets.asm.have['#129']") == 1 and "✓ Amazing Spider-Man #129 (4 of 400)" in note(a) and "asm|#129" in a.js("S.cl.watch"), note(a))
        undo(a); check("...Undo takes the tick back too: exactly as before", state(a) == before, state(a)["sets"])
        snap(a, ans("Amazing Spider-Man #129", **FAC)); tap(a, ".cls-nbtn .cl-chip.gold")
        check("Yes on the card: 'Counts for your set - adding it ticks it off (3 -> 4 of 400). It stays on your watchlist'", need(a) == ["🎯 Counts for your set - adding it ticks it off (Amazing Spider-Man 3 → 4 of 400). It stays on your watchlist"], need(a)); add(a)
        check("...ticked, named in the note", have() and "Marked off your need list: ✓ Amazing Spider-Man #129 (4 of 400)" in note(a) and "asm|#129" in a.js("S.cl.watch"), note(a)); undo(a); check("...Undo", state(a) == before)
        snap(a, ans("Amazing Spider-Man #129", **FAC)); tap(a, ".cls-nbtn .cl-chip:not(.gold)"); check("No: the question goes away", need(a) == [], need(a)); add(a)
        check("...and isn't asked again after adding; nothing is ticked", "Count it" not in note(a) and not have(), note(a)); fid = a.js("CL_CUR")
        snap(a, ans("Amazing Spider-Man #129", year="1974")); check("then the REAL #129: on the need list as always (the facsimile isn't 'a copy he has')", need(a) == ["🎯 On your need list - adding it marks it off (Amazing Spider-Man 3 → 4 of 400) and takes it off your watchlist"], need(a)); add(a)
        check("...marked off", have() and not a.js("S.cl.sets.asm.have['#129'] || 0") and "asm|#129" not in a.js("S.cl.watch")); undo(a)
        snap(a, ans("Amazing Spider-Man #129", **FAC)); n = need(a); check("a second facsimile: 'You already have 1 copy (NM, photo guess)' - the one like it - and the question", n == ["📚 You already have 1 copy (NM, photo guess)", Q], n)
        a.js(f"delete S.cl.items['{fid}']; save()")
        snap(a, ans("Amazing Spider-Man #129", **FAC)); tap(a, "[data-clsnapfix]"); save_item(a, {"t": "Amazing Spider-Man #121", "ed": "Reprint"})
        check("the form path: saved as a reprint of #121 - not counted, the note asks", not a.js("clsHave(clsSet('asm')).has('#121')") and "Looks like a reprint of Amazing Spider-Man #121. Count it for your set?" in note(a), note(a)); undo(a)
        click(a, {"cladd": "1"}); save_item(a, {"t": "Amazing Spider-Man #14 Replica", "cat": "comics"}); check("typed in with no photo: not counted either (a tap on the grid still can)", not a.js("clsHave(clsSet('asm')).has('#14')") and note(a) == "")
        snap(a, ans("Amazing Spider-Man #200", kind="lot", count=5)); check("a lot the AI names after one issue: it says 'Lot of 5' on the piece, and asks", need(a) == ["Looks like a lot with Amazing Spider-Man #200 in it. Count it for your set? Yes, count it No"] and "Lot of 5" in flat(a), need(a)); add(a)
        check("...saved as 'Lot of 5', #200 still missing", a.js("S.cl.items[CL_CUR].ed") == "Lot of 5" and not a.js("clsHave(clsSet('asm')).has('#200')")); undo(a)
        snap(a, ans("Amazing Spider-Man Annual #1", year="1964")); check("an Annual isn't #1: no question, no line", need(a) == [], need(a)); add(a); check("...added; #129 and the rest as they were", a.js("clsProg(clsSet('asm')).have") == 3 and "It wasn't on your need list." in note(a), note(a)); undo(a)
        a.js("S.cl.sets.asm.on = false; S.cl.watch = { v1: { t: 'Amazing Spider-Man #129', cat: 'comics', target: 950 } }; cl(); save()"); snap(a, ans("Amazing Spider-Man #129", **FAC))
        check("only on the watchlist (no set tracked): asked, with what it looks like - never taken off by itself", need(a) == ["Looks like a facsimile. Is this the one on your watchlist: Amazing Spider-Man #129? Yes, mark it off No"], need(a)); a.close()

        a = phone(b, base, width=W, cats=("comics",)); member(a)
        a.js("""(() => { const C = cl(), N = n => Array.from({ length: n }, (_, i) => '#' + (i + 1));
          C.custom = [{ id: 'xmadeup0001', name: 'Star Ranger', cat: 'comics', find: 'Star Ranger', slots: [...N(20), 'Annual #1'] }, { id: 'xmadeup0002', name: 'Facsimile Editions', cat: 'comics', slots: ['Amazing Fantasy #15', 'Hulk #181'] },
            { id: 'xmadeup0003', name: 'Comet Annual', cat: 'comics', find: 'Comet Annual', slots: N(8) }, { id: 'xmadeup0004', name: 'Moon Tales', cat: 'comics', find: 'Moon Tales', slots: ['#1'], run: [{ v: 1, iss: [[1, 30]], a: 2, y: '1970', y2: '1973' }, { v: 2, iss: [[1, 9]], a: 0, y: '1999', y2: '2000' }] },
            { id: 'xmadeup0005', name: 'Paperbacks', cat: 'comics', slots: ["Salem's Lot", 'Dune'] }];
          C.sets = Object.fromEntries(['xmadeup0001', 'xmadeup0002', 'xmadeup0003', 'xmadeup0004', 'xmadeup0005', 'asm'].map(id => [id, { on: true }])); cl(); save(); })(); 0""")
        fills = lambda sid, name, ed="", year="": a.js("([id, t, ed, year]) => { const m = clsMatcher(clsSet(id)), it = { t, ed, year, maker: 'Made-Up', cat: 'comics' }; return m(it) + '|' + m.like(it); }", [sid, name, ed, year])
        table = [("xmadeup0001", "Star Ranger #4", "", "", "#4|"), ("xmadeup0001", "Star Ranger #4", "2nd printing", "", "#4|"), ("xmadeup0001", "Star Ranger #4 (not a reprint)", "", "", "#4|"), ("xmadeup0001", "Star Ranger #4", "Heritage Lot 4123", "", "#4|"),
                 ("xmadeup0001", "Star Ranger #4 Reprint", "", "", "|#4"), ("xmadeup0001", "Star Ranger #4", "re-print", "", "|#4"), ("xmadeup0001", "Star Ranger #4", "Reproduction", "", "|#4"), ("xmadeup0001", "Star Ranger #4 replica cover", "", "", "|#4"), ("xmadeup0001", "Star Ranger #4 and more, comic lot", "", "", "|#4"),
                 ("xmadeup0001", "Star Ranger Annual #1", "", "", "Annual #1|"), ("xmadeup0001", "Star Ranger Annual #1 Reprint", "", "", "|Annual #1"), ("xmadeup0001", "Star Ranger Annual #2", "", "", "|"), ("xmadeup0001", "Star Ranger #1", "Annual", "", "|"),
                 ("xmadeup0002", "Hulk #181 Facsimile Edition", "", "", "Hulk #181|"), ("xmadeup0003", "Comet Annual #3", "", "", "#3|"), ("xmadeup0003", "Comet Annual #3 facsimile", "", "", "|#3"), ("xmadeup0005", "Salem's Lot", "", "", "Salem's Lot|"),
                 ("xmadeup0001", "Star Ranger #4 (reprints Moon Tales #1)", "", "", "#4|"), ("xmadeup0004", "Star Ranger #1 (reprints Moon Tales #1)", "", "", "|#1"),
                 ("xmadeup0004", "Moon Tales #3", "", "1999", "Vol. 2 #3|"), ("xmadeup0004", "Moon Tales #3", "Facsimile Edition", "2023", "|#3"), ("xmadeup0004", "Moon Tales Annual #2", "", "1972", "Annual #2|"), ("asm", "Amazing Spider-Man Annual #1", "", "1964", "|"), ("asm", "Amazing Spider-Man #1", "", "1963", "#1|")]
        bad = [(x, fills(*x[:4])) for x in table if fills(*x[:4]) != x[4]]
        check(f"{len(table)} names: the issue counts; a reprint, lot or annual doesn't; a set, run or slot that carries the word in its own name is as before", not bad, bad)
        a.js("""(() => { const C = cl(), I = (id, t, cost, ed) => C.items[id] = { t, ed: ed || '', cat: 'comics', cost, at: 1 }; I('s1', 'Star Ranger #4', 10); I('s2', 'Star Ranger #7', 3, 'Facsimile Edition'); I('s3', 'Star Ranger #9 Reprint', 2); I('s4', 'Star Ranger #40', 5); I('s5', 'Star Ranger, lot of 6', 12); I('s6', 'Star Ranger Annual #3', 8);
          C.sets.xmadeup0001 = { on: true, have: { '#9': 1 }, not: {}, est: {} }; cl(); save(); })(); 0""")
        cp = a.js("clsCopies(clsSet('xmadeup0001')).map(x => x.slot + (x.out ? '>' + x.out : '') + ' $' + x.it.cost).sort()")
        check("old saved data: the facsimile stops counting, the reprint he ticked by hand still does, nothing is deleted", a.js("[...clsHave(clsSet('xmadeup0001'))].sort()") == ["#4", "#9"] and len(a.js("Object.keys(S.cl.items)")) == 6 and a.js("S.cl.sets.xmadeup0001.have") == {"#9": 1})
        check("...the run's paid / worth box agrees: not the facsimile; the ticked reprint yes; #40, the lot and Annual #3 named as off its checklist", cp == sorted(["#4 $10", "#9 $2", "#40>#40 $5", "~s5>Star Ranger, lot of 6 $12", "Annual #3>Annual #3 $8"]), cp)
        before = state(a); rows = ["Star Ranger #12", "Star Ranger #12 Facsimile Edition", "Star Ranger #13 Reprint", "Star Ranger Annual #1"]
        snap(a, ans("x", kind="separate", count=4, items=[{"name": n, "category": "comics", "low": 4, "high": 6, "photos": [1]} for n in rows]), until="snapmany"); n = need(a)
        check("several pieces: the real #12 marks off, its facsimile in the same snap isn't asked about, the #13 reprint is, the annual fills its own spot", n == ["🎯 On your need list - adding it marks it off (Star Ranger 2 → 3 of 21)",
              "Looks like a reprint of Star Ranger #13. Count it for your set? Yes, count it No", "🎯 On your need list - adding it marks it off (Star Ranger 3 → 4 of 21)"], n); shot(a, "09_reprint_in_a_stack")
        tap(a, "[data-clneed^='yes:2:']"); n = need(a); check("...Yes on that row", n[1] == "🎯 Counts for your set - adding it ticks it off (Star Ranger 3 → 4 of 21)" and "4 → 5 of 21" in n[2], n)
        a.page.click("#clSheet [data-clmanyadd]"); a.page.wait_for_function("CL_TAB === 'list'"); wait(a, 300)
        check("...Added 4 - 3 marked off; Undo all 4: ticks and all as before", note(a).startswith("✕ Added 4 - 3 marked off your need list") and a.js("[...clsHave(clsSet('xmadeup0001'))].length") == 5, note(a)); undo(a); check("...Undo", state(a) == before, state(a)["sets"])
        a.js("S.cl.custom[0].name = 'Star Ranger (1968)'; S.cl.custom[0].find = 'Star Ranger (1968)'; S.cl.items = {}; S.cl.sets.xmadeup0001.have = {}; cl(); save()"); before = state(a)
        snap(a, ans("Star Ranger #5 Facsimile Edition", year="2024")); check("his run named by year: a facsimile asks to be counted, under the run's name", need(a) == ["Looks like a facsimile of Star Ranger (1968) #5. Count it for your set? Yes, count it No"], need(a))
        tap(a, ".cls-nbtn .cl-chip.gold"); add(a); check("...Yes ticks it and leaves the piece's own name alone", a.js("S.cl.sets.xmadeup0001.have") == {"#5": 1} and a.js("S.cl.items[CL_CUR].t") == "Star Ranger #5 Facsimile Edition", note(a)); undo(a); check("...Undo", state(a) == before)
        a.js("S.cl.custom.push({ id: 'xmadeup0006', name: 'Star Ranger (2002)', cat: 'comics', find: 'Star Ranger (2002)', slots: ['#4', '#5'] }); S.cl.sets.xmadeup0006 = { on: true }; cl(); save()")
        snap(a, ans("Star Ranger #5 Facsimile Edition", year="2024")); check("two runs of one name: the reprint's own year (2024) doesn't send it to the newer run", need(a) == ["Looks like a facsimile of Star Ranger (1968) #5. Count it for your set? Yes, count it No"], need(a))
        a.close()

        print("\n[7d. A real answer from the live relay, word for word]")
        a = phone(b, base, width=W); member(a); K, KD = "{ t: '1964 Kennedy Half Dollar', cat: 'coins', target: 20 }", "{ t: '1964-D Kennedy Half Dollar', cat: 'coins', target: 18 }"
        a.js(f"S.cl.watch = {{ k1: {K} }}; cl(); save()"); snap(a, json.loads(REAL)); t = flat(a)
        check("the card: the name, 'Looks like AU 50 to MS 63 (a guess from the photo)' + why, $15 - $30 as an AI estimate", "1964 Kennedy Half Dollar" in t and "Coins & Currency · 1964 · U.S. Mint · 90% silver, obverse" in t and "Looks like AU 50 to MS 63 (a guess from the photo)" in t
              and "Bright surfaces with light friction on hair and cheek; only one side shown." in t and "$15 – $30" in t and "AI estimate - not sold-price evidence" in t and "graded" not in t.lower(), t)
        check("no sideways scroll", no_sideways(a)); shot(a, "10_real_answer_kennedy")
        check("'1964 Kennedy Half Dollar' on the watchlist: comes off", need(a) == ["🎯 On your need list - adding it takes 1964 Kennedy Half Dollar off your watchlist"], need(a)); add(a)
        check("...added with the guess kept as a guess", a.js("Object.keys(S.cl.watch).length") == 0 and a.js("S.cl.items[CL_CUR].grade") == "AU 50 to MS 63 (photo guess)" and "✓ 1964 Kennedy Half Dollar (watchlist)" in note(a), note(a)); undo(a)
        a.js(f"S.cl.watch = {{ k2: {KD} }}; cl(); save()"); snap(a, json.loads(REAL))
        check("'1964-D Kennedy Half Dollar' on the watchlist: only asked (the photo doesn't show a mint mark)", need(a) == ["Is this the one on your watchlist: 1964-D Kennedy Half Dollar? Yes, mark it off No"], need(a)); add(a); check("...and stays watched", "k2" in a.js("S.cl.watch")); undo(a)
        a.js(f"S.cl.watch = {{ k1: {K}, k2: {KD} }}; cl(); save()"); snap(a, json.loads(REAL)); n = need(a)
        check("both on it: the first comes off, the second is a question", n == ["🎯 On your need list - adding it takes 1964 Kennedy Half Dollar off your watchlist", "Is this the one on your watchlist: 1964-D Kennedy Half Dollar? Yes, mark it off No"], n); add(a)
        check("...after adding: only the 1964-D is left on the watchlist", a.js("Object.keys(S.cl.watch)") == ["k2"]); a.close()

        print("\n[8. Already have it · fits a set · not it · fix the details]")
        a = phone(b, base, width=W); member(a); a.js(SEED); before = state(a)
        snap(a, ans("Amazing Spider-Man #3", year="1963"))
        check("'You already have 1 copy (VG 4.0)'", need(a) == ["📚 You already have 1 copy (VG 4.0)"] and "Add to my collection" in flat(a), need(a)); shot(a, "04_already_have_it")
        snap(a, ans("1914-D Lincoln Cent", "coins", year="1914", grade="F 12 looking", gradeRange="F 12 to VF 20", low=180, high=260), [pic("MADE-UP", (170, 100, 60))]); n = need(a)
        check("a set he doesn't track: 'Fits Lincoln Wheat Cents - track the set?'", n == ["🧩 Fits Lincoln Wheat Cents - track the set? Track it"], n); shot(a, "05_fits_a_set")
        tap(a, ".cls-nbtn .cl-chip.gold")
        check("Track it: tracked, and the card now says it's on the need list (0 -> 1)", a.js("S.cl.sets.lincoln.on") and a.js("CL_TAB") == "snapcard" and need(a)[0].startswith("🎯 On your need list - adding it marks it off (Lincoln Wheat Cents 0 → 1 of "), need(a))
        tap(a, "[data-clsnapno]")
        check("'Not it - try another photo': back on Scan, nothing saved", a.js("CL_TAB") == "scan" and state(a)["items"] == before["items"] and photos_in_db(a) == 0 and a.js("CL_DRAFT") is None)
        snap(a, ans("1914-D Lincoln Cent", "coins", year="1914", grade="F 12 looking", low=180, high=260)); tap(a, "[data-clsnapfix]")
        vals = a.js("['cat', 't', 'year', 'grade', 'lo', 'hi'].map(n => document.querySelector(`#clSheet form[data-clsave] [name=${n}]`).value)")
        check("'Fix the details': today's form, filled in", a.js("CL_TAB") == "edit" and vals == ["coins", "1914-D Lincoln Cent", "1914", "F 12 looking", "180", "260"], vals)
        save_item(a, {"t": "1914-S Lincoln Cent"})
        check("...what he saves is what's marked off: 1914-S, not 1914-D", a.js("clsHave(clsSet('lincoln')).has('1914-S') && !clsHave(clsSet('lincoln')).has('1914-D')") and "✓ 1914-S Lincoln Cent (1 of" in note(a), note(a))
        undo(a); check("...with the same Undo", state(a)["items"] == before["items"] and photos_in_db(a) == 0)

        print("\n[9. Not sure (low), no AI, and what the AI might send]")
        snap(a, ans("Wolverine #1", conf="low"), until="edit")
        check("low confidence: the form first, as before", a.js("!!document.querySelector('#clSheet form[data-clsave]')") and "AI identified (low confidence) - check it" in flat(a)); save_item(a, {})
        check("...saving it takes Wolverine #1 off the watchlist too, with the same note", "w2" not in a.js("S.cl.watch") and "✓ Wolverine #1 (watchlist)" in note(a), note(a)); undo(a); check("...Undo", a.js("S.cl.watch.w2.target") == 60)
        snap(a, ans("", conf="high"), until="edit"); check("no name came back: the form, not an empty card", a.js("CL_TAB") == "edit")
        snap(a, ans("Lot of 5 Wolverine comics", conf="medium", kind="lot", count=5)); check("a lot: 'saved as one piece, valued together', no back-photo hint", "A lot of 5 - saved as one piece, valued together" in flat(a) and not a.js("!!document.querySelector('#clSheet .cl-backnudge')"))
        looks = a.js("""[['VF-20 looking'], ['PCGS graded MS 64'], ['worn'], ['Excellent, small chip'], ['near mint'], ['looks like 6.0'], ['']].map(([g]) => clLookTxt(clLook(g)))""")
        check("the grade words read right, whatever the AI writes - never 'graded'", looks == ["Looks like VF-20 (a guess from the photo)", "Looks like PCGS MS 64 (a guess from the photo)", "Looks worn (a guess from the photo)", "Looks excellent, small chip (a guess from the photo)",
              "Looks like near mint (a guess from the photo)", "Looks like 6.0 (a guess from the photo)", "Can't tell its condition from this photo"], looks)
        g = a.js("[clGuessed('VF 20 to VF 35', 'VF'), clGuessed('Extremely Fine 40 to About Uncirculated 50', 'XF 45 looking'), clGuessed('Extremely Fine 40 to About Uncirculated 50', ''), clGuessed('', '')]")
        check("what's saved as its condition fits its box and says it's a guess", g == ["VF 20 to VF 35 (photo guess)", "XF 45 (photo guess)", "Extremely Fine 40 (photo guess)", ""] and all(len(x) <= 40 for x in g), g)
        snap(a, ans("<img src=x onerror=window.__bad=1>#7", grade="<b>VF</b>", gradeRange="<i>VF</i> 20", gradeWhy="<script>window.__bad=1</script>", note="<img src=x onerror=window.__bad=1>", year="1970"))
        add(a); wait(a, 300); check("odd text from the AI is shown as text, never run", not a.js("window.__bad") and not a.js("!!document.querySelector('#clSheet .cl-added img, #clSheet h2 img')") and "<img src=x" in flat(a)); undo(a)
        snap(a, ans("Hulk #5", low=0, high=0)); check("no value guess: says so, no made-up number", "No value guess - research sold prices after you add it." in flat(a) and "$" not in flat(a)); add(a); check("...saved as not valued", a.js("S.cl.items[CL_CUR].vals") == [])
        a.close()
        a = phone(b, base, width=W); a.js(SEED); click(a, {"cltab": "scan", "clroot": "1"})
        a.page.set_input_files("#clSheet form[data-clsnap] input[name=photo]", jpeg()); submit(a, "#clSheet form[data-clsnap]"); a.page.wait_for_function("CL_TAB === 'edit'"); wait(a)
        save_item(a, {"t": "Wolverine #1", "cat": "comics"}); check("no AI on this phone: the photo goes to the form, and saving it still marks it off", "w2" not in a.js("S.cl.watch") and "✓ Wolverine #1 (watchlist)" in note(a), note(a))
        click(a, {"cladd": "1"}); save_item(a, {"t": "1921 Peace Dollar", "cat": "coins"}); check("a piece typed with no photo works as before (no note, nothing taken off by itself)", note(a) == "" and "w1" in a.js("S.cl.watch"), note(a))
        a.close()

        print("\n[10. Through a box: Snap the next one, the back photo, the guessed grade]")
        a = phone(b, base, width=W); member(a); a.js(SEED)
        snap(a, ans("Amazing Spider-Man #10", gradeRange="VF 8.0 to NM 9.4")); n = len([x for x in a.ctx._ai])
        check("one photo: 'Add a photo of the back', no AI credit", "Add a photo of the back" in flat(a) and "no AI credit" in flat(a))
        a.page.set_input_files("#clSheet [data-clback2]", jpeg(color=(10, 90, 90))); wait(a, 500)
        check("...added to the card without asking the AI again", a.js("document.querySelectorAll('#clSheet .cl-resph img').length") == 2 and len(a.ctx._ai) == n and not a.js("!!document.querySelector('#clSheet .cl-backnudge')")); add(a)
        one = a.js("CL_CUR"); check("...and both photos are saved with the piece", a.js("S.cl.items[CL_CUR].ph.length") == 2 and photos_in_db(a) == 2)
        links = a.js("[...document.querySelectorAll('#clSheet .cl-links a')].map(x => decodeURIComponent(x.href)).join(' ')"); title = a.js(f"clListing(S.cl.items['{one}']).title")
        check("the guessed grade stays out of the sold-price searches, the listing title and the 'Save sale' box", "guess" not in links and "Amazing Spider-Man #10" in links and "guess" not in title and a.js("(document.querySelector('#clSheet .clv-cform [name=grade]') || {}).value") == "", (links[:200], title))
        check("...an honest 'photo guess' in the listing's condition line", "Grade / condition: VF 8.0 to NM 9.4 (photo guess)" in a.js(f"clListing(S.cl.items['{one}']).text"))
        relay(a, ans("Amazing Spider-Man #11"), credits=(50, 100))
        with a.page.expect_file_chooser() as fc: a.page.click("#clSheet .cl-next")
        fc.value.set_files([jpeg(), jpeg(color=(9, 9, 99))]); a.page.wait_for_function("CL_TAB === 'snapcard' && !CL_BUSY"); wait(a)
        check("a REAL tap on 'Snap the next one' -> his camera / photos -> straight to the next card", "Amazing Spider-Man #11" in flat(a) and len(asks(a, "cscan")) == 1 and len(asks(a, "cscan")[0]["images"]) == 2)
        check("...the count has moved on: 4 -> 5", "Amazing Spider-Man 4 → 5 of 400" in need(a)[0], need(a)); add(a)
        check("...added; the note is about this one now", "✓ Amazing Spider-Man #11 (5 of 400)" in note(a) and "#10" not in note(a), note(a)); undo(a)
        check("...and its Undo leaves the first piece alone", a.js("clsHave(clsSet('asm')).has('#10') && !clsHave(clsSet('asm')).has('#11')") and a.js(f"!!S.cl.items['{one}']"))
        snap(a, ans("Amazing Spider-Man #12"), credits=(1, 100)); add(a)
        check("the last credit used: the note says so, the button still works", "You've used this month's AI credits - you can still add the details yourself." in note(a) and a.js("!!document.querySelector('#clSheet .cl-next')"), note(a))
        a.page.reload(); a.page.wait_for_function("typeof clsClick === 'function'"); wait(a, 400)
        check("after the app is closed and opened: the pieces are there, marked off, and no old Undo is left", a.js("clsHave(clsSet('asm')).has('#12')") and a.js("CL_ADDED") is None and len(a.js("Object.keys(S.cl.items)")) == 3)
        a.close()

        print("\n[11. Several pieces in one snap: the line on each row, the total after]")
        a = phone(b, base, width=W); member(a); a.js(SEED); before = state(a)
        rows = [("Amazing Spider-Man #20", "comics"), ("Amazing Spider-Man #21", "comics"), ("Amazing Spider-Man #20", "comics"), ("Wolverine #1", "comics"), ("1921 Peace Dollar", "coins"), ("Amazing Spider-Man #3", "comics"), ("Hulk #9", "comics")]
        snap(a, ans(rows[0][0], kind="separate", count=7, items=[{"name": t, "category": c, "low": 5 + i, "high": 9 + i, "photos": [1 + i % 3]} for i, (t, c) in enumerate(rows)]),
             [pic("BOX 1", (90, 60, 140), "book"), pic("BOX 2", (60, 120, 90), "book"), pic("BOX 3", (150, 110, 50))], until="snapmany")
        L = a.js("[...document.querySelectorAll('#clSheet .cl-list > *')].map(x => (x.matches('.cls-need') ? '  ' : '') + x.innerText.replace(/\\s+/g, ' ').trim())")
        need_after = {}; cur = -1
        for x in L:
            if x.startswith("  "): need_after.setdefault(cur, []).append(x.strip())
            else: cur += 1
        check("each row says what it does: 3 -> 4, then 4 -> 5 of 400", need_after.get(0) == ["🎯 On your need list - adding it marks it off (Amazing Spider-Man 3 → 4 of 400)"] and need_after.get(1) == ["🎯 On your need list - adding it marks it off (Amazing Spider-Man 4 → 5 of 400)"], need_after)
        check("...a second copy in the same snap says so; a watched piece, one he has, and one that's nothing special", need_after.get(2) == ["📚 A second copy - the one above marks it off"] and need_after.get(3) == ["🎯 On your need list - adding it takes Wolverine #1 off your watchlist"]
              and need_after.get(5) == ["📚 You already have 1 copy (VG 4.0)"] and 6 not in need_after, need_after)
        check("no sideways scroll on the rows", no_sideways(a)); shot(a, "06_several_pieces")
        a.page.click("#clSheet [data-clmany='4']"); wait(a)          # the Peace dollar stays home
        a.js("document.querySelector('#clSheet [data-clmanyadd]').click(); document.querySelector('#clSheet [data-clmanyadd]') && document.querySelector('#clSheet [data-clmanyadd]').click()"); a.page.wait_for_function("CL_TAB === 'list'"); wait(a, 300)
        check("the total after: 'Added 6 - 3 marked off your need list' and which", note(a).startswith("✕ Added 6 - 3 marked off your need list ✓ Amazing Spider-Man #20 (4 of 400) ✓ Amazing Spider-Man #21 (5 of 400) ✓ Wolverine #1 (watchlist)"), note(a))
        check("...6 pieces (a double tap adds them once), the unticked row's watched piece still there", len(a.js("Object.keys(S.cl.items)")) == 7 and a.js("Object.keys(S.cl.watch)") == ["w1", "asm|#129"]); shot(a, "07_several_added")
        undo(a); check("Undo all 6: exactly as before", state(a) == before and a.js("CL_TAB") == "list", state(a)["watch"])
        snap(a, ans("x", kind="separate", count=2, items=[{"name": "Wolverine Limited Series #1", "category": "comics", "low": 5, "high": 9, "photos": [1]}, {"name": "1914-D Lincoln Cent", "category": "coins", "low": 5, "high": 9, "photos": [1]}]), until="snapmany")
        tap(a, "[data-clneed^='yes:0:']"); tap(a, "[data-clneed^='track:1:']")
        n = need(a); check("questions and 'track the set' work on a row (and don't untick it)", n[0] == "🎯 On your need list - adding it takes Wolverine #1 off your watchlist" and "Lincoln Wheat Cents 0 → 1 of" in n[1] and a.js("CL_MANY.items.every(x => x.on)"), n)
        a.close()

        print("\n[11b. A big collection: the card and ten rows stay quick]")
        a = phone(b, base, width=W); member(a); a.js(SEED)
        a.js("(() => { const C = cl(), N = ['Nova', 'Iron Man', 'Thor', 'Daredevil', 'Amazing Spider-Man']; for (let i = 0; i < 2000; i++) C.items['b' + i] = { t: N[i % 5] + ' #' + (1 + Math.floor(i / 5)), cat: 'comics', at: i + 1, tags: ['Run ' + i % 12] }; for (let k = 0; k < 60; k++) C.watch['q' + k] = { t: 'Hulk #' + (100 + k), cat: 'comics' }; cl(); save(); })(); 0")
        ms = a.js("(() => { const t = performance.now(); for (let i = 0; i < 10; i++) clsNeed({ t: 'Hulk #' + (110 + i), cat: 'comics', year: '1969', maker: '', ed: '' }); return Math.round(performance.now() - t); })()")
        check("2,000 pieces and 60 watched: the need list for ten rows takes under 1.5 seconds on this PC", ms < 1500, ms); print("        ", ms, "ms")
        a.close()

        print("\n[12. The Play app, old saved data, backup + restore]")
        a = phone(b, base, width=W)
        a.page.goto(base + TC.CLP + "?src=play"); a.page.wait_for_function("typeof clsClick === 'function'"); wait(a, 300)
        a.js("localStorage.setItem('dayhub.aipass', 'test-pass'); render()"); a.js(SEED)
        snap(a, ans("Amazing Spider-Man #30", gradeRange="VF 8.0 to NM 9.4"), credits=None); h1 = a.js("document.querySelector('#clSheet').innerHTML"); add(a); h2 = a.js("document.querySelector('#clSheet').innerHTML")
        check("the Play app: the card and the note work, no Whop, no plan price, no shop link", a.js("STORE_MODE") and "Marked off your need list" in note(a) and all("whop" not in h.lower() and "2.99" not in h for h in (h1, h2)), a.js("STORE_MODE"))
        a.close()
        a = phone(b, base, width=W); member(a)
        a.js("""(() => { S.cl = { setup: true, cats: ['coins'], items: { o1: { t: '1881-S Morgan Dollar', cat: 'coins' } }, sets: { morgan: { on: true } }, watch: { z1: { t: '1893-S Morgan Dollar' }, 'morgan|1889-CC': { t: '1889-CC Morgan Dollar', cat: 'coins' } } }; save(); render(); })(); 0""")
        snap(a, ans("1889-CC Morgan Dollar", "coins", year="1889", low=700, high=1100)); t = need(a)[0]
        check("old saved data (sets and watched pieces with fields missing): the card reads it (1 -> 2)", "Morgan Dollars 1 → 2 of" in t and "off your watchlist" in t, t); add(a)
        check("...and adds, marks off", list(a.js("Object.keys(S.cl.watch)")) == ["z1"] and "✓ 1889-CC Morgan Dollar (2 of" in note(a), note(a))
        tmp = os.path.join(tempfile.mkdtemp(), "backup.json"); want = state(a); click(a, {"clclose": "1"}); wait(a)
        a.page.click(".cl-home .cl-top [data-cltab=more]"); wait(a, 300); a.page.click("#clSheet [data-clsettings]"); wait(a, 400)
        with a.page.expect_download() as dl: a.page.click('#sheet [data-data="export"]')
        dl.value.save_as(tmp); raw = open(tmp, encoding="utf-8").read()
        a.js("(() => { S.cl.items = {}; S.cl.watch = {}; S.cl.sets = {}; save(); render(); })(); 0")
        with a.page.expect_file_chooser() as fc: a.page.click('#sheet [data-data="import"]')
        fc.value.set_files(tmp); wait(a, 700); got = state(a)
        check("a backup made after adding loads back the same: pieces, watchlist, sets", got["items"] == want["items"] and got["watch"] == want["watch"] and got["sets"] == want["sets"], (list(got["items"]), list(want["items"])))
        check("...and it has no new fields an older version wouldn't know", "CL_ADDED" not in raw and "snap" not in json.dumps(list(json.loads(raw).get("cl", json.loads(raw).get("state", {}).get("cl", {})).keys())))
        a.close()

        if os.path.exists(SCOTT_BK):
            print("\n[13. His own 11/30 backup, through the real file chooser]")
            a = phone(b, base, width=W, cats=("comics",)); relay(a); member(a)
            a.page.click(".cl-home .cl-top [data-cltab=more]"); wait(a, 300); a.page.click("#clSheet [data-clsettings]"); wait(a, 400)
            with a.page.expect_file_chooser() as fc: a.page.click('#sheet [data-data="import"]')
            fc.value.set_files(SCOTT_BK); wait(a, 800); a.page.click('[data-close="sheet"]'); wait(a, 200); before = state(a)
            miss = a.js("clsMissing().filter(m => m.s.name.startsWith('Captain Marvel')).map(m => m.slot)"); h = a.js("clsProg(clsSet('xv6rpvfhi')).have")
            snap(a, ans("Captain Marvel " + miss[0], year="1972", maker="Marvel")); n = need(a)
            check(f"a Captain Marvel he's missing ({miss[0]}): asked against his Captain Marvel (1968) run", len(n) == 1 and n[0].startswith(f"Is this Captain Marvel (1968) {miss[0]}, missing from your set?"), n)
            tap(a, ".cls-nbtn .cl-chip.gold"); add(a)
            check(f"...Yes + Add: {h} -> {h + 1} of 62", f"✓ Captain Marvel (1968) {miss[0]} ({h + 1} of 62)" in note(a), note(a)); undo(a)
            check("...Undo: his whole collection exactly as it was", state(a) == before)
            own = a.js("clItems().find(it => /^Nova \\(1976\\) #\\d+$/.test(it.t)).t"); snap(a, ans(own)); check(f"one he has ({own}): 'You already have ...'", need(a) and need(a)[0].startswith("📚 You already have"), need(a))
            a.close()
        b.close()
    srv.shutdown()
    real = [e for e in T.ERRORS if "Failed to load resource" not in e]
    check("no page errors", not real, real[:5])
    print(f"\n{OK} passed, {FAIL} failed")
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
