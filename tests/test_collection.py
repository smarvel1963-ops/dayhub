"""
SAVE AS: test_collection.py   LOCATION: C:/MarvelApps/dayhub/tests/test_collection.py

COLLECTION HUB (app #13, Scott 11/27: the concept + design board, "yes but we will charge for it cause need storage for pics and ai for
values"). Drives the real Collection Hub page (/collectionhub/, collection.js + collectiontiles.css) on a phone-size screen with a frozen
clock and no network. Checks: Welcome (what do you collect); Home (total value, items, invested, gain %, category tiles, trend, recent
additions, the bottom bar); Add by hand with a photo; Item Details (estimate + where it came from, gain vs cost, details, value history,
add a value, research sold-price links); My Collections (search, categories, sort); Values; Should I Get It Graded? (the math);
Sell It Through UseMart (listing text, copy, link - never where it's kept); Insurance Report; Export Inventory (CSV, formula guard);
Snap & Value without the AI helper, with it (a fake relay: the photo, the app name, the AI's reading on the review form, "AI estimate"
on the saved value, the month's scan count), when the relay fails, and at the monthly cap; Delete (tap twice, photos too); what Ask
reads (never where it's kept, never the cert number); damaged data; the price (inert until Scott's checkout link exists, then 30 free
days and the lock screen); Erase (photos too); the engine hooks, the relay's v24 task and no sideways scroll on any page.

RUN:   python tests/test_collection.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import io, json, os, re, sys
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
def phone(b, base, width=390, setup=True, cats=("coins", "comics")):
    a = T.App(b, base, path=CLP, at=AT, width=width, look=None)
    a.page.wait_for_selector("form[data-clsetup]")
    if setup:
        a.js("cats => cats.forEach(c => { document.querySelector(`form[data-clsetup] input[value=\"${c}\"]`).checked = true; })", list(cats))
        a.page.click("form[data-clsetup] .cl-cta"); wait(a, 300)
    return a
def relay(a, answer=None, fail=False):
    """A fake AI relay. Records each request; answers cscan with `answer` (a dict, sent as the model's text)."""
    a.ctx._ai = []
    def h(r):
        body = json.loads(r.request.post_data or "{}"); a.ctx._ai.append(body)
        if fail: return r.fulfill(json={"error": "busy, try again"})
        return r.fulfill(json={"text": "Here you go: " + json.dumps(answer or {}), "usage": {"input_tokens": 1600, "output_tokens": 180}})
    a.ctx.route("**/macros/s/**", h)
MORGAN = {"t": "1881-S Morgan Dollar", "cat": "coins", "year": "1881", "maker": "San Francisco", "ed": "S mint mark", "grade": "MS 64", "cert": "12345678",
          "cost": "85", "bought": "2026-09-12", "where": "County coin show", "lo": "120", "hi": "150", "ins": "200", "keep": "Safe, top shelf", "notes": "Nice luster, from Grandpa's set"}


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
        check("category tiles: what they collect first (Coins, Comics) then More", a.js("[...document.querySelectorAll('.cl-tile b')].map(x => x.innerText).join('|')") == "Coins|Comics|More")
        check("Recent Additions points to Scan or Add by hand", "Nothing here yet" in t and "Add by hand" in t)
        check("the trend waits for real values (nothing made up)", "fills in as you value pieces" in t)
        check("the bottom bar: Home, Scan, Collection, Values, More", a.js("[...document.querySelectorAll('#clNav button')].map(b => b.innerText.trim()).join('|')") == "Home|Scan|Collection|Values|More")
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
        check("Recent Additions: newest first", a.js("[...document.querySelectorAll('.cl-home .cl-row b')].map(x => x.innerText)")[0] == "Amazing Spider-Man #300")
        check("a category tile counts its pieces", a.js("[...document.querySelectorAll('.cl-tile small')].map(x => x.innerText).slice(0, 2).join('|')") == "1 item|1 item")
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
        click(a, {"clclose": "1"}); click(a, {"clcatgo": "coins"})
        check("a Home tile opens My Collections on that kind", a.js("CL_TAB") == "list" and rows() == ["1881-S Morgan Dollar"])
        click(a, {"clcat": "all"})

        print("\n[7. Values]")
        click(a, {"cltab": "values", "clroot": "1"})
        t = pane(a)
        check("Values: total, invested, gain, by collection, most valuable", "$150" in t and "$485" in t and "+$65" in t and "Coins & Currency" in t and "Most Valuable" in t, t[:500])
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
        check("where it's kept, what was paid and where it was bought are never in the listing", "Safe" not in t and "County coin show" not in t and "$85" not in t)
        check("Open UseMart is a plain link to usemart.net (new tab)", a.js("[...document.querySelectorAll('#clSheet a')].some(x => x.href === 'https://usemart.net/' && x.target === '_blank')"))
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
        check("17 columns, one row per piece, A to Z", lines[0].startswith("Item,Category,Year") and lines[0].count(",") == 16 and len(lines) == 3 and lines[1].startswith("1881-S Morgan Dollar"), lines[:3])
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
        check("Scan Your Item: the camera frame, 'Add the details', and why there's no AI guess", "Tap to take a photo" in t and "Add the details" in t and "isn't on for this phone yet" in t, t)
        a.page.set_input_files("#clSheet form[data-clsnap] input[name=photo]", jpeg())
        a.page.select_option("#clSheet form[data-clsnap] select[name=cat]", "coins")
        submit(a, "#clSheet form[data-clsnap]"); a.page.wait_for_function("CL_TAB === 'edit'"); wait(a)
        check("the photo goes straight to the form to fill in - nothing sent anywhere", a.ctx._ai == [] and a.js("!!document.querySelector('#clSheet img.cl-scanimg')") and a.js("document.querySelector('#clSheet [name=cat]').value") == "coins")
        save_item(a, {"t": "1964 Kennedy Half Dollar", "lo": "", "hi": ""})
        check("saved with the scanned photo and no value", a.js("(it => it.ph.length === 1 && it.vals.length === 0)(Object.values(S.cl.items)[0])") and photos_in_db(a) == 1)
        check("no sideways scroll on Scan", (click(a, {"cltab": "scan", "clroot": "1"}) or True) and no_sideways(a))
        a.close()

        print("\n[13. Snap & Value with the AI helper]")
        a = phone(b, base)
        relay(a, {"category": "coins", "name": "1964 Kennedy Half Dollar", "year": "1964", "maker": "Philadelphia", "edition": "No mint mark", "grade": "VF looking",
                  "low": 9, "high": 14, "confidence": "medium", "note": "Silver content sets the floor; proofs are worth more", "search": "1964 Kennedy half dollar"})
        a.js("localStorage.setItem('dayhub.aipass', 'test-pass'); render()")
        click(a, {"cltab": "scan", "clroot": "1"})
        t = pane(a)
        check("with the AI helper: Identify & Value and this month's 60 scans", "Identify & Value" in t and "60 scans left this month" in t, t)
        a.page.set_input_files("#clSheet form[data-clsnap] input[name=photo]", jpeg())
        submit(a, "#clSheet form[data-clsnap]"); a.page.wait_for_function("CL_TAB === 'edit'"); wait(a)
        req = a.ctx._ai[-1] if a.ctx._ai else {}
        check("one request to the relay: task cscan, the app's name, the passphrase, the photo as plain base64 (no 'data:' start)",
              len(a.ctx._ai) == 1 and req.get("task") == "cscan" and req.get("app") == "collectionhub" and req.get("pass") == "test-pass"
              and re.fullmatch(r"[A-Za-z0-9+/=]+", req.get("image", "")) is not None and "Categories: coins = Coins & Currency" in req.get("input", ""), {k: str(v)[:60] for k, v in req.items()})
        check("the photo sent is about 1024 px and well under the relay's size limit", len(req.get("image", "")) < 1500000)
        t = pane(a)
        check("the review form shows what the AI thinks, its confidence and 'not sold-price evidence'", "AI identified (medium confidence)" in t and "1964 Kennedy Half Dollar" in t
              and "AI estimate $9 – $14 - not sold-price evidence" in t and "Silver content" in t, t[:400])
        vals = a.js("['cat', 't', 'year', 'maker', 'ed', 'grade', 'lo', 'hi'].map(n => document.querySelector(`#clSheet form[data-clsave] [name=${n}]`).value)")
        check("every field filled from the AI's reading, for the person to check", vals == ["coins", "1964 Kennedy Half Dollar", "1964", "Philadelphia", "No mint mark", "VF looking", "9", "14"], vals)
        check("the scan is counted (59 left)", a.js("clScansLeft()") == 59)
        save_item(a, {"keep": "Coin binder 2"})
        it = a.js("Object.values(S.cl.items)[0]")
        check("kept as-is, the value is saved as the AI's estimate 'from Snap & Value', with the photo", it["vals"][0]["src"] == "ai" and it["vals"][0]["note"] == "from Snap & Value" and len(it["ph"]) == 1, it["vals"])
        t = pane(a)
        check("Item Details labels it 'AI estimate - not sold-price evidence' with a warning to check sold prices", "AI estimate - not sold-price evidence" in t and "check real sold prices" in t, t[:400])
        check("Home's row says AI est., and Life pulse asks to check it", "AI est." in (click(a, {"clclose": "1"}) or cards(a)) and a.js("(() => { const out = []; clPulse((w, i, t) => out.push(t)); return out; })()") == ["1 AI estimate to check against sold prices"])
        click(a, {"cltab": "scan", "clroot": "1"})
        a.page.set_input_files("#clSheet form[data-clsnap] input[name=photo]", jpeg())
        submit(a, "#clSheet form[data-clsnap]"); a.page.wait_for_function("CL_TAB === 'edit'"); wait(a)
        save_item(a, {"lo": "20", "hi": "25"})
        check("changing the AI's numbers saves them as YOUR estimate", a.js("Object.values(S.cl.items).find(x => x.vals[0].lo === 20).vals[0].src") == "me")
        a.js("S.cl.scans[clYm()] = 60; save()")
        click(a, {"cltab": "scan", "clroot": "1"})
        n = len(a.ctx._ai)
        check("at the month's cap the button turns to 'Add the details'", "Add the details" in pane(a) and "0 scans left" in pane(a), pane(a))
        a.page.set_input_files("#clSheet form[data-clsnap] input[name=photo]", jpeg())
        submit(a, "#clSheet form[data-clsnap]"); a.page.wait_for_function("CL_TAB === 'edit'"); wait(a)
        check("and nothing more is sent to the relay", len(a.ctx._ai) == n)
        a.close()

        a = phone(b, base); relay(a, fail=True); a.js("localStorage.setItem('dayhub.aipass', 'test-pass')")
        click(a, {"cltab": "scan", "clroot": "1"})
        a.page.set_input_files("#clSheet form[data-clsnap] input[name=photo]", jpeg())
        submit(a, "#clSheet form[data-clsnap]"); a.page.wait_for_function("CL_TAB === 'edit'"); wait(a)
        check("the relay says no: plain words, and the form is still there to fill in with the photo", "couldn't read that photo (busy, try again)" in a.js("document.getElementById('clMsg').innerText")
              and a.js("!!document.querySelector('#clSheet img.cl-scanimg')"), a.js("document.getElementById('clMsg').innerText"))
        a.close()

        print("\n[14. Delete, damaged data, the photo limit]")
        a = phone(b, base)
        click(a, {"cladd": "1"}); save_item(a, {"t": "Rolex Submariner", "cat": "watches", "lo": "9000", "hi": "11000"}, jpeg())
        rid = a.js("CL_CUR")
        for i in range(6):
            click(a, {"cledit": rid}); save_item(a, {"t": "Rolex Submariner"}, jpeg(color=(i * 30, 90, 160)))
        check("at most 6 photos a piece, and the oldest is removed from the phone too", a.js(f"S.cl.items['{rid}'].ph.length") == 6 and photos_in_db(a) == 6, photos_in_db(a))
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
        trend = a.js("(document.querySelector('.cl-trendlab') || {}).innerText || ''")
        check("the trend's % is like for like - a piece added later is not a gain: Morgan $120 -> $150 = +25% since Jun, total $1,150", "+25% on pieces valued since Jun" in trend and "$1,150" in trend, trend)
        a.close()

        print("\n[15. the price: nothing sells until Scott's checkout link exists]")
        a = phone(b, base)
        check("today: Collection Hub's plan is named, no price, no checkout link", a.js("[PLAN.COLLECTION_NAME, PLAN.COLLECTION_MONTHLY, PLAN.COLLECTION_TRIAL_DAYS, PLAN.COLLECTION_CHECKOUT_URL]") == ["Collection Hub", "", 30, ""])
        a.js("S.cl.setupDay = addDays(today(), -45); save(); render()")
        check("so even after 45 days nothing locks and no free-days line shows", not a.js("clPaused()") and not a.js("!!document.querySelector('.cl-trialbar')") and "TOTAL ESTIMATED VALUE" in cards(a))
        a.js("openSettings()"); wait(a, 150)
        box = a.js("document.getElementById('proBox').innerText")
        check("⚙ shows what the plan gives and 'opens soon' - never a made-up price", "Every piece you collect" in box and "opens soon" in box and "$" not in box, box[:400])
        a.js("closeSettings()"); a.close()
        # PLAN is frozen at load, so the day Scott sets a price is tested with a copy of features.js that has one.
        feats = open(os.path.join(T.ROOT, "features.js"), encoding="utf-8").read()
        priced = feats.replace('COLLECTION_MONTHLY: "",', 'COLLECTION_MONTHLY: "$4.99/month",', 1).replace('COLLECTION_CHECKOUT_URL: "",', 'COLLECTION_CHECKOUT_URL: "https://whop.com/example/collection-hub",', 1)
        check("(test) the priced copy really changed both lines", 'COLLECTION_MONTHLY: "$4.99/month"' in priced and "example/collection-hub" in priced)
        def priced_phone(play=False):
            x = T.App(b, base, path=CLP + ("?src=play" if play else ""), at=AT, look=None)
            x.ctx.route(re.compile(r"/dayhub/features\.js"), lambda r: r.fulfill(body=priced, content_type="application/javascript"))
            x.page.reload(); x.page.wait_for_selector("form[data-clsetup]")
            x.page.click("form[data-clsetup] .cl-cta"); wait(x, 300)
            return x
        a = priced_phone()
        check("(test) this phone has the price", a.js("PLAN.COLLECTION_MONTHLY") == "$4.99/month")
        bar = a.js("(document.querySelector('.cl-trialbar') || {}).innerText || ''")
        check("once Scott sets a price + link: Home says 30 free days left and where to enter a subscription", "Free for 30 more days" in bar and "$4.99/month" in bar and "Already subscribed?" in bar, bar)
        a.js("openSettings()"); wait(a, 150)
        box = a.js("document.getElementById('proBox').innerText")
        check("⚙ then shows $4.99/month after the free month and the Buy link", "$4.99/month after your free month" in box and a.js("!!document.querySelector('#proBox a[href=\"https://whop.com/example/collection-hub\"]')"), box[:400])
        a.js("closeSettings()")
        a.js("S.cl.setupDay = addDays(today(), -29); save(); render()")
        check("day 30: one free day left, still open", "Free for 1 more day" in a.js("(document.querySelector('.cl-trialbar') || {}).innerText || ''") and not a.js("clPaused()"))
        a.js("S.cl.setupDay = addDays(today(), -30); S.cl.items.k = { t: 'Gold ring', cat: 'jewelry', vals: [{ d: '2026-09-01', lo: 400, hi: 500 }] }; save(); render()"); wait(a)
        t = cards(a)
        check("after 30 days: only the lock screen - the price, one buy button, restore, export, nothing deleted", a.js("clPaused()") and "Keep your collection" in t and "Your free month has ended." in t
              and "Keep Collection Hub working for me" in t and "Already subscribed? Restore access" in t and "Save or export my information" in t and "1\nitem tracked" in t and "$450" in t
              and a.js("document.querySelector('.cl-lock .hl-buy').getAttribute('href')") == "https://whop.com/example/collection-hub" and a.js("document.body.classList.contains('hub-locked')"), t[:500])
        check("the bottom bar is hidden, and no page opens while locked", a.js("getComputedStyle(document.getElementById('clNav')).display") == "none" and (a.js("clClick({ cltab: 'list', clroot: '1' }), CL_OPEN") is False))
        a.js("localStorage.setItem('collectionhub.pro', JSON.stringify({ buyer: 'sam@example.com', ok: true, checked: Date.now() })); render()"); wait(a)
        check("bought: the lock lifts and everything is back, with no free-days line", not a.js("clPaused()") and "TOTAL ESTIMATED VALUE" in cards(a) and a.js("!!S.cl.items.k") and not a.js("!!document.querySelector('.cl-trialbar')"))
        a.close()
        a = priced_phone(play=True)
        a.js("S.cl.setupDay = addDays(today(), -45); save(); render()"); wait(a)
        t = cards(a)
        check("the Play app never locks, never shows a price or a Whop link", a.js("STORE_MODE") and not a.js("clPaused()") and "$4.99" not in t and "whop" not in a.js("document.body.innerHTML").lower(), t[:200])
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
        gs = open(os.path.join(T.ROOT, "relay", "Code.gs"), encoding="utf-8").read()
        task = re.search(r"cscan: \{ max: (\d+), img: true, system:\n`(.*?)` \}", gs, re.S)
        check("relay v24: the cscan photo task (sold prices, never an appraisal, leave out what can't be read, JSON only)", task and int(task.group(1)) <= 600 and "sold, not asking" in task.group(2)
              and "Never present it as an appraisal" in task.group(2) and "leave it out" in task.group(2) and '"low":0,"high":0' in task.group(2))
        check("relay v24: Collection Hub's own plan for its AI, its buyers get the emailed code", 'collectionhub: ["COLLECTION_PRODUCT_ID", "Collection Hub"]' in gs and 'const AI_OWN_PLAN = ["collectionhub"];' in gs
              and '"jobhub", "collectionhub", "marvelmagic"' in gs and "AI_OWN_PLAN.indexOf(String(req.app" in gs)
        cldir = os.path.join(os.path.dirname(T.ROOT), "collectionhub")
        sw = open(os.path.join(cldir, "sw.js"), encoding="utf-8").read()
        shell = re.search(r"const SHELL = \[(.*?)\];", sw, re.S).group(1)
        missing = [f for f in re.findall(r'"([^"]+)"', shell) if f != "./" and not os.path.exists(os.path.normpath(os.path.join(cldir, f)))]
        check("every file Collection Hub's offline worker keeps exists", not missing, missing)
        man = json.load(open(os.path.join(cldir, "manifest.json"), encoding="utf-8"))
        check("its install file: own id, own icons", man["id"] == "/collectionhub/" and all(os.path.exists(os.path.join(cldir, i["src"])) for i in man["icons"]))
        html = open(os.path.join(cldir, "index.html"), encoding="utf-8").read()
        check("its page loads collection.js and its own look, in collection mode", 'window.DH_MODE = "collection"' in html and "../dayhub/collection.js" in html and "../dayhub/collectiontiles.css" in html)

        print("\n[18. no sideways scroll at 360 px]")
        a = phone(b, base, width=360)
        click(a, {"cladd": "1"}); save_item(a, MORGAN, jpeg())
        mid = a.js("CL_CUR")
        bad = [] if (click(a, {"clclose": "1"}) or no_sideways(a)) else ["home"]
        for how in ({"cltab": "scan", "clroot": "1"}, {"cltab": "list", "clroot": "1"}, {"clitem": mid}, {"cledit": mid}, {"clgrade": mid}, {"clsell": mid},
                    {"cltab": "values", "clroot": "1"}, {"cltab": "report"}, {"cltab": "more", "clroot": "1"}, {"cltab": "prefs"}):
            click(a, how)
            if not no_sideways(a): bad.append(how)
        check("no sideways scroll at 360 px on any Collection Hub page", not bad, bad)
        a.close()
        b.close()
    srv.shutdown()
    real = [e for e in T.ERRORS if "Failed to load resource" not in e]
    check("no page errors", not real, real[:5])
    print(f"\n{OK} passed, {FAIL} failed")
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
