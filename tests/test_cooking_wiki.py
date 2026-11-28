"""
SAVE AS: test_cooking_wiki.py   LOCATION: C:/MarvelApps/dayhub/tests/test_cooking_wiki.py

COOKING HUB'S COMMUNITY RECIPES FROM THE WIKIBOOKS COOKBOOK (11/27, Scott: "Yes, use them"; Desktop's library; CC BY-SA 4.0).
Drives the real Cooking Hub page. Checks the licence's duties and the on-demand loading:
  - the title index loads only when asked (the shelf or a search), a recipe's chunk only when it opens - nothing at start;
  - every card shows its title, "From the Wikibooks Cookbook" (its page), "Authors: Wikibooks contributors" (its history), "License:
    CC BY-SA 4.0" (the licence) and what we changed; Copy recipe copies the recipe WITH those credits; Share says the same and never
    "from Cooking Hub"; no Wikibooks photo (our drawn plate); no heart / week / rating (they'd be lost on the next start);
  - kept apart from our own recipes: never in ckAll(), the Dinner Finder or the week's suggestions; their own shelf + search section;
  - no connection: says so with Try again, no error; plus NHLBI's share text carries its credit line, not "Video:".

RUN:   python tests/test_cooking_wiki.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
from playwright.sync_api import sync_playwright
from test_cooking import phone

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}")
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}")

HERE = os.path.dirname(os.path.abspath(__file__))
IDX = json.load(open(os.path.join(HERE, "..", "wikibooks", "index.json"), encoding="utf-8"))
N = IDX["n"]
NH = "Source: National Heart, Lung, and Blood Institute; National Institutes of Health; U.S. Department of Health and Human Services."


def sheet(a): return a.js("(document.querySelector('#ckSheet .ck-pane') || document.querySelector('#ckSheet') || {}).innerText || ''") or ""


def run(b, base):
    a = phone(b, base)
    hits = []
    a.page.on("request", lambda r: hits.append(r.url) if "/wikibooks/" in r.url else None)
    a.page.wait_for_timeout(400)
    check("nothing from the community cookbook loads at start", not hits, hits[:3])
    check("Home has the way in: Community Recipes, 3,000+ from the Wikibooks Cookbook", a.js("!!document.querySelector('[data-ckcat=\"wiki\"]')"))

    a.js("ckClick({ ckcat: 'wiki' })"); a.page.wait_for_function("CK_WB.idx && CK_WB.idx.length > 0", timeout=8000); a.page.wait_for_timeout(300)
    t = sheet(a)
    check(f"the shelf opens with the index ({N:,} recipes) and shows 60 at a time", a.js("CK_WB.idx.length") == N and a.js("document.querySelectorAll('#ckSheet .ck-card').length") == 60, a.js("document.querySelectorAll('#ckSheet .ck-card').length"))
    check("the shelf credits Wikibooks contributors + CC BY-SA 4.0 and says they're kept apart", "Wikibooks contributors" in t and "CC BY-SA 4.0" in t and "apart from Cooking Hub's own recipes" in t, t[:300])
    check("only the index loaded so far - no recipe chunk", any(u.endswith("/index.json") for u in hits) and not any("/c0" in u for u in hits), hits)
    a.js("ckClick({ ckwbmore: '1' })"); a.page.wait_for_timeout(200)
    check("Show more adds 60", a.js("document.querySelectorAll('#ckSheet .ck-card').length") == 120)
    check("the chip row has Community Recipes (Wikibooks)", "Community Recipes (Wikibooks)" in sheet(a))

    first = a.js("CK_WB.idx[0].id")
    a.js(f"ckClick({{ ckrec: '{first}' }})"); a.page.wait_for_function(f"CK_CUR === '{first}'", timeout=8000); a.page.wait_for_timeout(300)
    r = a.js(f"JSON.parse(JSON.stringify(ckRec('{first}')))")
    check("opening one loads just its chunk of 100", any("/c000.json" in u for u in hits) and sum(1 for u in hits if "/c0" in u) == 1, [u for u in hits if "/c0" in u])
    links = a.js("[...document.querySelectorAll('#ckSheet .ck-wb a')].map(x => [x.innerText.trim(), x.getAttribute('href')])") or []
    L = dict(links)
    check("the card: 'From the Wikibooks Cookbook' links to its page", L.get("From the Wikibooks Cookbook") == r["src"]["url"] and r["src"]["url"].startswith("https://en.wikibooks.org/wiki/Cookbook:"), links)
    check("...'Authors: Wikibooks contributors' links to its page history", L.get("Authors: Wikibooks contributors") == r["src"]["hist"] and "action=history" in r["src"]["hist"], links)
    check("...'License: CC BY-SA 4.0' links to the licence", L.get("License: CC BY-SA 4.0") == "https://creativecommons.org/licenses/by-sa/4.0/", links)
    card = sheet(a)
    check("...says what we changed, and shows the title", "Changed: Wiki formatting removed and split into ingredient and step lists for the app." in card and r["t"] in card)
    check("...a drawn plate, no photo, no heart, no 'Add to this week', no 'Rate it'",
          a.js("!document.querySelector('#ckSheet .ck-rhero img') && !document.querySelector('#ckSheet .ck-heart') && !document.querySelector('#ckSheet [data-ckaddwk]') && !document.querySelector('#ckSheet [data-ckrate]')"))
    check("...nothing on it says Wikibooks or Wikimedia backs the app", "endorse" not in card.lower() and "official" not in card.lower() and "partner" not in card.lower())

    a.js("window.__copied = ''; navigator.clipboard.writeText = t => { window.__copied = t; return Promise.resolve(); }")
    a.page.click('#ckSheet [data-ckwbcopy]'); a.page.wait_for_timeout(200)
    cp = a.js("window.__copied") or ""
    check("Copy recipe copies the whole recipe with the licence's credits",
          r["t"] in cp and r["steps"][0][:30] in cp and f"From the Wikibooks Cookbook: {r['src']['url']}" in cp and "Authors: Wikibooks contributors" in cp and "License: CC BY-SA 4.0" in cp and "Changed:" in cp, cp[-300:])
    sh = a.js(f"ckShareText('rec:{first}')") or ""
    check("Share says the same credits and never 'from Cooking Hub'", "License: CC BY-SA 4.0" in sh and "from Cooking Hub" not in sh)
    check("kept apart: never in our own recipes, the Dinner Finder or the week's picks", not a.js("ckAll().some(r => /^wb-/.test(r.id))") and not a.js("ckBook().some(r => /^wb-/.test(r.id))"))
    a.js("hideCk()"); a.page.wait_for_timeout(100)

    a.js("CK_Q = 'lasagna'; CK_CAT = 'all'; showCk('list')"); a.page.wait_for_timeout(400)
    t = sheet(a)
    check("a search shows our own matches first, then a Community Recipes (Wikibooks) section", "Classic Lasagna" in t and "Basic Lasagna" in t and t.index("Classic Lasagna") < t.rindex("Community Recipes (Wikibooks)") < t.index("Basic Lasagna"), t[:400])
    a.js("CK_Q = ''; hideCk()")

    nid = a.js("CK_BOOK.find(r => r.src && r.src.kind === 'pd').id")
    ns = a.js(f"ckShareText('rec:{nid}')") or ""
    check("an NHLBI recipe's share text carries NHLBI's credit line + its page, not 'Video:'", NH in ns and "nhlbi.nih.gov" in ns and "Video:" not in ns, ns[-250:])
    a.ctx.close()

    # Scott 11/27 "Yes, keep them free": after the free trial the Community Recipes stay open; everything else stays locked
    k = phone(b, base)
    k.js("ck().setupDay = addDays(today(), -15); save(); render()"); k.page.wait_for_timeout(200)
    home = k.js("document.getElementById('cards').innerText") or ""
    check("trial over: the lock shows, with 'Community Recipes stay free'", k.js("ckPaused()") and "Keep the good food coming." in home and "Community Recipes stay free" in home, home[:300])
    k.page.click(".ck-lock [data-ckcat='wiki']"); k.page.wait_for_function("CK_WB.idx && CK_WB.idx.length > 0", timeout=8000); k.page.wait_for_timeout(300)
    t = sheet(k)
    check("...tapping it opens the Community shelf (only its own chip, its own search box)",
          k.js("CK_OPEN && CK_TAB === 'list'") and k.js("document.querySelectorAll('#ckSheet .ck-chips button').length") == 1 and k.js("!!document.querySelector('#ckSheet form[data-ckwbsearch]')") and "stay free after your trial" in t, t[:200])
    k.page.fill("#ckSheet form[data-ckwbsearch] input", "lasagna"); k.page.press("#ckSheet form[data-ckwbsearch] input", "Enter"); k.page.wait_for_timeout(300)
    t = sheet(k)
    check("...its search finds community recipes by name", "Basic Lasagna" in t and k.js("document.querySelectorAll('#ckSheet .ck-card').length") >= 1, t[:300])
    wid = k.js("[...document.querySelectorAll('#ckSheet .ck-card')].map(c => c.dataset.ckrec).find(x => /^wb-/.test(x))")
    k.js(f"ckClick({{ ckrec: '{wid}' }})"); k.page.wait_for_function(f"CK_CUR === '{wid}' && CK_OPEN", timeout=8000); k.page.wait_for_timeout(200)
    check("...a community recipe opens, with its credits and Copy recipe, and no 'Missing -> grocery list' (adding still waits)",
          k.js("!!document.querySelector('#ckSheet .ck-wb [data-ckwbcopy]')") and not k.js("!!document.querySelector('#ckSheet [data-ckmissing]')"))
    k.js(f"ckClick({{ ckcook: '{wid}' }})"); k.page.wait_for_timeout(200)
    check("...and its Cook Along opens", k.js("CK_OPEN && CK_TAB === 'cook'"))
    k.js("hideCk(); render()"); k.page.wait_for_timeout(100)
    k.js("ckClick({ ckrec: 'sunday-pasta' })"); k.page.wait_for_timeout(150)
    check("...while Cooking Hub's own recipes stay locked", not k.js("CK_OPEN"))
    k.js("ckClick({ ckcat: 'dinner' })"); k.page.wait_for_timeout(150)
    check("...and so do its other shelves", not k.js("CK_OPEN"))
    k.ctx.close()

    # no connection: the shelf says so, Try again, no error
    o = phone(b, base)
    o.page.route("**/wikibooks/**", lambda route: route.abort())
    before = len(T.ERRORS)
    o.js("ckClick({ ckcat: 'wiki' })"); o.page.wait_for_timeout(1200)
    t = sheet(o)
    check("no connection: 'need a connection the first time' + Try again, no page error",
          "need a connection" in t and o.js("!!document.querySelector('#ckSheet [data-ckwbretry]')") and not [e for e in T.ERRORS[before:] if "pageerror" in e], t[:200])
    o.ctx.close()


def main():
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        before = len(T.ERRORS)
        run(b, base)
        errs = [e for e in T.ERRORS[before:] if "favicon" not in e and "Failed to fetch" not in e and "ERR_FAILED" not in e and "net::" not in e]
        check("no page errors", not errs, errs[:3])
        b.close()
    print(f"\n{OK} passed, {FAIL} failed")
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
