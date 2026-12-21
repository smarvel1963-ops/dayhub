"""
SAVE AS: test_print_buttons.py   LOCATION: C:/MarvelApps/dayhub/tests/test_print_buttons.py

NO BUTTON THAT DOES NOTHING, v2.23 (found 12/16 by the store pictures: "Save as PDF" did nothing in the Google Play apps).
The Play apps have no print screen. So in the Play app (both kinds: ?src=play in Chrome, and the one that says "MarvelHubApp") no page offers to print or
make a PDF, and what stands in its place works: Share sends the same facts as words, or a picture of the pet's tag. The website keeps its print buttons.
Also reads the code: every print() call belongs to a button this test knows, and every one of those buttons asks CAN_PRINT.
12/21 (Scott): the Trip / Cruise wrap-up and the Collection insurance report make a real PDF FILE in the Play app (features.js pdfMake).
There the page may say PDF, never print, and its Save as PDF button must hand over a real PDF (%PDF ... %%EOF) with the right words and no
private ones. The website keeps its print buttons and shows no PDF-file button.

RUN:   python tests/test_print_buttons.py    (from C:/MarvelApps/dayhub)   Exit 0 = all passed.   SHOTS=<folder> keeps pictures.
"""
import glob, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T, test_marvelbar as M
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}", flush=True)
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}", flush=True)

SAYS = re.compile(r"\bprint(?!ing[s ]|s\b)|\bPDF\b", re.I)          # "printings" is a comic-book word
STUB = """(() => { window.__n = { print: 0, open: 0, share: [], down: [] };
  window.print = () => { window.__n.print++; setTimeout(() => window.dispatchEvent(new Event('afterprint')), 0); };
  window.open = () => { window.__n.open++; const d = { write: () => {}, open: () => {}, close: () => {} }; return { document: d, focus: () => {}, print: () => { window.__n.print++; } }; };
  navigator.share = o => { window.__n.share.push({ title: o.title || '', text: o.text || '', files: (o.files || []).length }); return Promise.resolve(); };
  navigator.canShare = o => window.__files !== false;
  HTMLAnchorElement.prototype.click = new Proxy(HTMLAnchorElement.prototype.click, { apply: (f, me, x) => { if (me.download) { window.__n.down.push(me.download); window.__n.href = me.href; return; } return Reflect.apply(f, me, x); } });
  return 1; })()"""
CAR = "Object.assign(garage().cars[0], { body: 'Pickup', engine: '2.3L', price: 15000 }); garage().cars[0].services[0].note = 'Main St Garage'; garage().cars[0].papers[0].paid = '2026-04-01';"
TRIPX = "S.trips[0].diary = { [S.trips[0].start]: { mood: '😍', text: 'We made it', best: 'Sunset on deck' } };"
# Hub, look, what to add, page, how it opens, where it is, the button on the website, the button in the Play app, words the shared text must and must not hold,
# and the Play app's Save as PDF button ("words" = the page only names the PDF the next page makes)
PAGES = [
 ("triphub", None, TRIPX, "wrap-up", "showWrap()", "#wrapSheet", "[data-wrapprint]", "[data-wrapshare]", ["We made it", "Sunset on deck"], ["SECRETBOOK", "SECRETCONF"], "[data-wrappdf]"),
 ("cruisehub", None, TRIPX, "wrap-up", "showWrap()", "#wrapSheet", "[data-wrapprint]", "[data-wrapshare]", ["We made it"], ["SECRETCABIN", "SECRETCONF"], "[data-wrappdf]"),
 ("autohub", None, CAR, "records package", "atGo('records')", "#mvPage, #cards", "[data-atrecords]", "[data-atrecords]", ["Oil change", "Main St Garage", "Owner-entered", "Insurance"], ["SECRETVIN", "SECRETPLATE", "SECRETREF", "Sample Insurance", "18,750"]),
 ("autohub", None, CAR, "seller packet", "showCar('c1', 'packet')", "#mvPage, #cards", "[data-apacket]", "[data-apacket]", ["Oil change", "Main St Garage", "$42"], ["SECRETVIN", "SECRETPLATE", "SECRETREF"]),
 ("autohub", None, CAR, "sell my car", "atGo('sell')", "#mvPage, #cards", "[data-atgo=records]", "[data-atgo=records]", None, None),
 ("autohub", None, CAR, "import and export", "atGo('impex')", "#mvPage, #cards", "[data-atgo=records]", "[data-atgo=records]", None, None),
 ("autohub", "classic", CAR, "car details: PDF", "showCar('c1', 'overview')", "#carSheet, #autoSheet, .sheet:not(.hidden)", "[data-apdf]", "[data-asheet]", ["Oil change"], ["SECRETVIN", "SECRETPLATE"]),
 ("autohub", "classic", CAR, "car details: packet", "showCar('c1', 'overview')", "#carSheet, #autoSheet, .sheet:not(.hidden)", "[data-apacket]", "[data-apacket]", ["Oil change", "Main St Garage"], ["SECRETVIN", "SECRETPLATE", "SECRETREF"]),
 ("collectionhub", None, "", "insurance report", "showCl('report')", "#clSheet", "[data-clprint]", "[data-clrepshare]", ["1964 Kennedy half dollar", "Nova #1", "Total:", "not appraisals"], ["SECRETSAFE", "SECRETSHOP", "SECRETCLNOTE"], "[data-clpdf]"),
 ("collectionhub", None, "", "more", "showCl('more')", "#clSheet", "[data-cltab=report]", "[data-cltab=report]", None, None, "words"),
 ("healthhub", None, "", "visit summary", "showHh('visit')", "#hhSheet", "[data-hhprint]", "[data-hhshare]", ["Lisinopril"], []),
 ("pethub", None, "", "passport", "showPt('pass')", "#ptSheet", "[data-pttab=sit]", "[data-pttab=sit]", None, None),
 ("pethub", None, "", "lost-pet tag", "showPt('tag')", "#ptSheet", "[data-pttagprint]", "[data-pttagsave]", "file", None),
 ("pethub", None, "", "sitter sheet", "showPt('sit')", "#ptSheet", "[data-ptsitprint]", "[data-ptsitshare]", ["Biscuit", "Heartworm chew"], []),
]
VIS = "s => [...document.querySelectorAll(s)].filter(e => e.offsetParent !== null || e.getClientRects().length)"


def phone(b, base, hid, look, more, kind):
    a = M.app(b, base, hid, look, query="" if kind == "web" else "?src=play" if kind == "play" else "", more=more)
    if kind == "app":                                                    # the app itself: it names itself, and src=play is gone after a page inside it opened
        a.ctx.add_init_script("Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (Linux; Android 15) Chrome/130 Mobile Safari/537.36 MarvelHubApp/1' });")
        M.fresh(a)
    a.js(STUB); return a


def t_pages(b, base):
    last = None; a = None
    for kind in ("web", "play", "app"):
        print(f"\n[{dict(web='The website', play='The Play app, the Chrome kind', app='The Play app, the kind that names itself')[kind]}]")
        for hid, look, more, page, go, box, web, play, must, never, *pdf in PAGES:
            pdf = pdf[0] if pdf else None
            if (hid, look, kind) != last:
                if a: a.ctx.close()
                a = phone(b, base, hid, look, more, kind); last = (hid, look, kind)
            nm = f"{M.HUBS[hid]['name']}{' (classic)' if look else ''}, {page}"
            if hid == "autohub" and look is None and not a.js("typeof atOn === 'function' && atOn()"): check(f"{nm}: the new look is on", False); continue
            a.js(go + "; 0"); a.page.wait_for_timeout(400)
            see = lambda s: a.js(f"s => ({VIS})(s).length", s)
            words = a.js("""() => { const t = [...document.querySelectorAll('.sheet:not(.hidden), #mvPage, #cards')].filter(e => e.offsetHeight).map(e => e.innerText).join('\\n'); return t; }""")
            if kind == "web":
                if pdf and pdf != "words": check(f"{nm}: no PDF-file button (the print screen makes the PDF)", see(pdf) == 0)
                check(f"{nm}: its print button is there", see(web) >= 1, words[:300]); a.js("window.__n.print = 0; window.__n.open = 0; 0")
                if must:
                    a.js(f"({VIS})({web!r})[0].click()"); a.page.wait_for_timeout(1100)
                    check(f"{nm}: ... and it prints", a.js("window.__n.print") == 1 or (hid == "healthhub" and "Lisinopril" in a.js("(document.getElementById('hhPrintFrame') || { contentWindow: { document: { body: { innerText: '' } } } }).contentWindow.document.body.innerText")), a.js("window.__n"))   # Health Hub prints a page of its own in a hidden frame
            else:
                hits = [l for l in words.split("\n") if SAYS.search(l) and not (pdf and not re.search(r"\bprint", l, re.I))]   # 12/21: PDF is fine where a PDF file is made
                check(f"{nm}: nothing on the page offers to print{'' if pdf else ' or make a PDF'}", not hits and (web == play or see(web) == 0), hits[:4])
                if pdf and pdf != "words":
                    a.js("window.__n.down = []; window.__n.href = ''; window.__n.print = 0; window.__n.open = 0; 0"); a.js(f"({VIS})({pdf!r})[0].click()"); a.page.wait_for_timeout(700); n = a.js("window.__n")
                    f = a.js("""async w => { if (!window.__n.href) return null; const b = new Uint8Array(await (await fetch(window.__n.href)).arrayBuffer()); let s = ''; for (const c of b) s += String.fromCharCode(c);
                      return { head: s.slice(0, 8), end: s.trimEnd().slice(-5), size: b.length, pages: (s.match(/\\/Type \\/Page\\b/g) || []).length, has: w[0].filter(x => !s.includes(x)), leak: w[1].filter(x => s.includes(x)) }; }""", [[w for w in must if w[0].isalnum()][:1], never])
                    check(f"{nm}: Save as PDF hands over a real PDF file with the right words, no print screen", bool(n["down"]) and n["down"][-1].endswith(".pdf") and bool(f) and f["head"].startswith("%PDF-1.")
                          and f["end"] == "%%EOF" and f["pages"] >= 1 and not f["has"] and not f["leak"] and not n["print"] and not n["open"], (n, f))
                check(f"{nm}: there's a button in its place", see(play) >= 1, words[:300]); a.js("window.__n.share = []; window.__n.print = 0; window.__n.open = 0; 0")
                if must:
                    a.js(f"({VIS})({play!r})[0].click()"); a.page.wait_for_timeout(700); n = a.js("window.__n")
                    if must == "file": check(f"{nm}: it shares a picture", n["share"] and n["share"][-1]["files"] == 1 and not n["print"], n)
                    else:
                        t = (n["share"] or [{"text": ""}])[-1]["text"]
                        check(f"{nm}: it shares the same facts as words, no window, no print", all(w in t for w in must) and not any(w in t for w in never) and not n["open"] and not n["print"], (t[:900], n["open"], n["print"]))
                if must == "file":
                    a.js("window.__files = false; 0"); a.js(f"({VIS})({play!r})[0].click()"); a.page.wait_for_timeout(700)
                    check(f"{nm}: a phone that can't share a file saves it", a.js("window.__n.down") == ["Biscuit-tag.png"], a.js("window.__n"))
            if M.SHOTS and kind != "web" and kind == "play": a.page.screenshot(path=os.path.join(M.SHOTS, f"print_{hid}_{page.replace(' ', '_').replace(':', '')}.png"))
    if a: a.ctx.close()


def t_vin(b, base):
    """The VIN goes in the shared words only when its box is ticked, as on paper."""
    a = phone(b, base, "autohub", None, CAR, "play"); a.js("showCar('c1', 'packet'); 0"); a.page.wait_for_timeout(300); a.js("document.getElementById('aVinPacket').checked = true; document.querySelector('[data-apacket]').click()"); a.page.wait_for_timeout(300)
    check("Auto Hub: ticking Show the VIN puts it in the shared packet", "SECRETVIN" in a.js("window.__n.share.slice(-1)[0].text")); a.ctx.close()


def t_code():
    print("\n[The code]")
    buttons = ("data-wrapprint", "data-apdf", "data-clprint", "data-hhprint", "data-pttagprint", "data-ptsitprint"); js = {os.path.basename(p): open(p, encoding="utf-8").read() for p in glob.glob(os.path.join(T.ROOT, "*.js"))}
    for x in buttons:
        tpl = [m.start() for t in js.values() for m in re.finditer(re.escape(x) + '="', t)]; gated = sum(len(re.findall(r"CAN_PRINT \? `<button[^`]*?" + re.escape(x) + '="', t)) for t in js.values())
        check(f"{x}: drawn only where printing works", tpl and len(tpl) == gated, (len(tpl), gated))
    calls = sorted(f"{f}" for f, t in js.items() for line in t.split("\n") if not line.lstrip().startswith("//") for _ in re.finditer(r"\.print\(\)", line))
    for x in ("data-wrappdf", "data-clpdf"):                         # 12/21: the PDF-file buttons are the other side of the same line
        tpl = [m.start() for t in js.values() for m in re.finditer(re.escape(x) + '="', t)]; gated = sum(len(re.findall(r"CAN_PRINT \? `[^`]*` : `<button[^`]*?" + re.escape(x) + '="', t)) for t in js.values())
        check(f"{x}: drawn only where printing doesn't work (the Play apps)", tpl and len(tpl) == gated, (len(tpl), gated))
    makers = [f for f, t in js.items() for _ in re.finditer(r"^function pdfMake\(", t, re.M)]
    check("one PDF maker, in features.js", makers == ["features.js"], makers)
    check("no new print() call without its button in this test (add it to PAGES)", calls == ["auto.js", "auto.js", "autotiles2.js", "collection.js", "health.js", "pet.js", "trip.js"], calls)


def main():
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for t in (t_pages, t_vin):
            try: t(b, base)
            except Exception as e: check(f"{t.__name__} ran to the end", False, f"{type(e).__name__}: {str(e)[:900]}")
        b.close()
    srv.shutdown(); t_code()
    check("no page errors", not M.errors, M.errors[:4])
    print(f"\n{OK} passed, {FAIL} failed"); sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
