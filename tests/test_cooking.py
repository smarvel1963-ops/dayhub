"""
SAVE AS: test_cooking.py   LOCATION: C:/MarvelApps/dayhub/tests/test_cooking.py

COOKING HUB (app #11, Scott 11/15: his Recipe Hub boards -> "Yes, build it" -> "maybe should be clalled cooking hub"). Drives the real
Cooking Hub page (/cookinghub/, cookbook.js + cooking.js + cookingtiles.css) on a phone-size screen with a frozen clock. Checks: first
run + the two looks, the recipe book (Desktop's video recipes keep their link + credit), Home (greeting, fox, tiles, Tonight, Use it
soon), lists + search, the recipe page (servings scale the amounts, tabs, favorites, Watch the video), Cook Along (steps, timer, the
finish), the Dinner Finder (a plain match, never "AI"), My Pantry (use-by), This Week's Table + the grocery list (skips the pantry),
Write My Recipe (rows, photo of the card, private, draft, edit, delete), ratings + the Blue Ribbon order (review count counts),
Grandma's Recipe Box (gingham, side tabs, Grandma's tip), reminders, what Ask reads (never a private recipe), the engine hooks
(the Hub family list, Erase, update notes) and no sideways scroll.

RUN:   python tests/test_cooking.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import base64, json, os, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}")
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}")

CKP = "/../cookinghub/"
AT = "2026-10-01T08:00:00"          # a Thursday morning
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGP4z8CAFWEXHbQSACj/P8Hr8sCFAAAAAElFTkSuQmCC")

def sheet_text(a): return a.js("(document.querySelector('#ckSheet .ck-pane') || {}).innerText || ''")
def tap(a, sel): a.page.click(sel); a.page.wait_for_timeout(120)
def no_sideways(a): return a.js("document.documentElement.scrollWidth <= innerWidth + 1")
def tap_xy(a, sel):   # 11/29 a finger tap at the element's spot (Playwright's selector click scrolls a snapping reel)
    x, y = a.js("(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })(" + repr(sel) + ")")
    a.page.mouse.click(x, y); a.page.wait_for_timeout(150)
def phone(b, base, look="kitchen", name="Sam", width=390):
    a = T.App(b, base, path=CKP, at=AT, width=width, look=None)
    a.page.wait_for_selector("form[data-cksetup]")
    if look == "vintage": a.page.click('form[data-cksetup] .ck-lookcard.v')
    if name: a.page.fill('form[data-cksetup] [name="name"]', name)
    a.page.click("form[data-cksetup] .ck-cta"); a.page.wait_for_timeout(200)
    return a


def main():
    srv, base = T.serve()
    pic = os.path.join(tempfile.gettempdir(), "ck_card_test.png"); open(pic, "wb").write(PNG)
    with sync_playwright() as p:
        b = p.chromium.launch()

        print("\n[1. first run: pick your kitchen]")
        a = T.App(b, base, path=CKP, at=AT, look=None)
        a.page.wait_for_selector("form[data-cksetup]")
        check("Cooking Hub runs in its own mode with its own name", a.js("MODE === 'cooking' && APP_NAME === 'Cooking Hub' && APP_ID === 'cookinghub'"))
        check("the welcome shows the chef fox and both looks", a.js("!!document.querySelector('.ck-hello .ck-fox') && document.querySelectorAll('.ck-lookcard').length === 2"))
        check("no Day Hub top screen or + button in Cooking Hub", a.js("getComputedStyle(document.getElementById('hero')).display === 'none' && getComputedStyle(document.getElementById('fab')).display === 'none'"))
        # 11/19 (Scott: "fix the cooking hub sideways scroll"): the hidden Grandma's Recipe Box button sat past the right edge (442 px on a 390 px phone)
        check("the welcome screen doesn't scroll sideways (390 px)", no_sideways(a), a.js("document.documentElement.scrollWidth"))
        check("both hidden look buttons sit inside their own cards", a.js("[...document.querySelectorAll('.ck-lookcard')].every(c => { const r = c.getBoundingClientRect(), i = c.querySelector('input').getBoundingClientRect(); return i.left >= r.left - 1 && i.right <= r.right + 1; })"))
        for w, h in ((360, 740), (320, 568)):
            s = T.App(b, base, path=CKP, at=AT, width=w, height=h, look=None); s.page.wait_for_selector("form[data-cksetup]")
            check(f"the welcome screen doesn't scroll sideways ({w} px)", no_sideways(s), s.js("document.documentElement.scrollWidth"))
            s.page.click('form[data-cksetup] .ck-lookcard.v')
            check(f"tapping Grandma's Recipe Box still picks it ({w} px)", s.js("document.querySelector('form[data-cksetup] input[value=vintage]').checked"))
            s.close()
        a.page.fill('form[data-cksetup] [name="name"]', "Sam"); a.page.click("form[data-cksetup] .ck-cta"); a.page.wait_for_timeout(200)
        check("Start cooking opens the kitchen (Magical Kitchen by default)", a.js("ckSet() && S.ck.look === 'kitchen' && document.body.classList.contains('ck-kitchen')"))
        home = a.js("document.getElementById('cards').innerText")
        check("Home greets by name and time of day", "Good Morning" in home and "Sam!" in home, home[:120])
        check("Home has the fox, the search and the four tiles (Dinner, Quick Meals, Healthy, Favorites)",
              a.js("!!document.querySelector('.ck-k .ck-fox') && !!document.querySelector('form[data-cksearch]') && [...document.querySelectorAll('.ck-tile')].map(t => t.innerText.trim().split(/\\n/).pop()).join('|')") == "Dinner|Quick Meals|Healthy|Favorites")
        check("the bottom bar: Home, Finder, Pantry, Week, My Book", a.js("[...document.querySelectorAll('#ckNav button')].map(b => b.innerText.replace(/\\s+/g, ' ').trim().split(' ').pop()).join('|')") in ("Home|Finder|Pantry|Week|Book",), a.js("[...document.querySelectorAll('#ckNav button')].map(b => b.innerText)"))
        check("no sideways scroll on Home (390 px)", no_sideways(a))

        print("\n[2. the recipe book]")
        n = a.js("CK_BOOK.length"); vids = a.js("CK_BOOK.filter(r => r.src && r.src.url && r.src.kind !== 'pd').length")   # creators' videos (NHLBI's pages are counted apart)
        # 11/27: Desktop's library grew to 26 complete write-ups (15 new: stir-fries + slow cooker, Scott's 11/27 links) - 22 classics + 26
        # (later 11/27: +5 Global Taste crockpot recipes; its loaded potato soup skipped - the book already had 2 loaded potato soups)
        # (later 11/27: +5 Easy Dishes Recipes crockpot seafood; its Old Bay shrimp boil skipped - it repeats the Cajun Shrimp Boil)
        # (later 11/27: +4 Scott pasted himself, no link - Lamb Chops with Garlic Shrimp Fettuccine Alfredo, Cheesy Cajun Shrimp and Beef
        #  Nachos, Garlic Parmesan Shrimp with Creamy Fettuccine Alfredo, Creamy Cajun Shrimp and Sausage Ramen Bowl; the half-pasted shrimp spaghetti stays out)
        # (later 11/27: +1 Fridge Raid Vegetable Fritters, serves 2-3; Desktop's CHECK recipes - no amounts / cut short - and IDEA reels stay out: GOOD only)
        # (later 11/27: +26 classics Desktop wrote from scratch, Scott: "write more classic recipes for cooking hub" - no link, not kitchen-tested yet)
        # (later 11/27: classics batch 2, +28 - Scott: "write more classic recipes")
        # (later 11/27: classics batch 3, +30; + 53 NHLBI heart-healthy recipes - public domain, US government work, with NHLBI's exact credit line)
        # (11/28: + 279 VA Healthy Teaching Kitchen recipes - public domain, US government work, with VA's exact credit line; Desktop's batch)
        # (12/09: + 7 of our own versions of dishes from the reels in Scott's 11/26 email "food for recipe apps", ids fb-, AI Projects 1094293b)
        # 12/25: + Desktop's 29 filed 12/12 (never built before) + 12 of our own versions of the dishes in Scott's Facebook Messenger (ids fb-)
        check("552 built-in recipes, 109 of them with their creator's post link (11/29: +25, 12/09: +7 from Scott's reels, 12/25: +29 Desktop, +12 Messenger)", n == 552 and vids == 109, (n, vids))
        # 11/29 Desktop's 25 (Scott: "so get all those into cooking app"): each keeps its reel + creator; the honey garlic chicken from a soup page is a dinner
        check("11/29 batch: Crockpot Honey Garlic Chicken is on Dinner (not Soups), the lamb shanks and the ravioli are in, each with its reel and creator",
              a.js("(() => { const f = id => CK_BOOK.find(r => r.id === id); const h = f('d-65aa0d0917'), l = f('d-187e434023'), v = f('d-7d1d6b7ae3');"
                   " return !!(h && l && v) && h.cat.includes('dinner') && !h.cat.includes('soups') && [h, l, v].every(r => r.src.url.startsWith('https://www.facebook.com/reel/') && r.src.by) })()"))
        # 12/09 Scott's 11/26 email "food for recipe apps" (AI Projects 1094293b): OUR OWN versions of the dishes in his reels - ingredients and
        # steps written fresh, each with its reel link + the page's name; pages Facebook marks "AI content" stay out of the video window
        FBI = ["1139691945689160", "1741763567288165", "1376981877705486", "2305483860404247", "3395173357335065", "1200412888980856", "2480417449382062"]
        check("12/09 batch: 7 recipes from Scott's reels, each with its reel link + creator, not kitchen-tested, on Dinner, steps and amounts",
              a.js(f"(() => {{ const ids = {FBI!r}; const L = CK_BOOK.filter(r => ids.includes(r.id.slice(3))); return L.length === 7 && ids.every(i => L.some(r => r.id === 'fb-' + i))"
                   " && L.every(r => r.src.url === 'https://www.facebook.com/reel/' + r.id.slice(3) && r.src.by && r.tested === false && r.cat.includes('dinner')"
                   " && r.steps.length >= 5 && r.ing.length >= 6 && r.ing.every(x => x.length === 3 && x[1]) && r.serves > 0 && r.min > 0 && r.blurb && r.tip) })()"))
        check("  the creators: Olive Pot Supper, Slow Cooker Kitchen, Sunday Best Recipes, Easy Crockpot Recipes, Weeknight Kitchen, Tasty Home Kitchen, Country Meat Kitchen",
              a.js(f"CK_BOOK.filter(r => {FBI!r}.includes(r.id.slice(3))).map(r => r.src.by).join('|')") == "Olive Pot Supper|Slow Cooker Kitchen|Sunday Best Recipes|Easy Crockpot Recipes|Weeknight Kitchen|Tasty Home Kitchen|Country Meat Kitchen")
        check("  the 5 pages Facebook marks AI content are flagged (out of the video window); the stuffed shrimp can show there, the pork chops reel is gone (12/25)",
              a.js("(() => { const f = i => CK_BOOK.find(r => r.id === 'fb-' + i); const ai = ['1139691945689160', '1376981877705486', '3395173357335065', '1200412888980856', '2480417449382062'];"
                   " return ai.every(i => f(i).ai === true) && !f('1741763567288165').ai && !f('2305483860404247').ai"
                   " && ckVideos().some(r => r.id === 'fb-2305483860404247') && !ckVideos().some(r => r.id === 'fb-1741763567288165') && !ckVideos().some(r => r.id === 'fb-1139691945689160') })()"))
        check("  the reels that showed no recipe or would not open are not in the book (colander ad, 'page isn't available'), nor the plain pot roast the book already has",
              not a.js("CK_BOOK.some(r => r.src && /1460075392206938|1674029131022776|2105412813438319/.test(r.src.url))"))
        check("  safe inside temperatures (USDA): wings + turkey 165°F, Salisbury steak 160°F, pork chops + shrimp 145°F",
              a.js("['1200412888980856:165', '1376981877705486:165', '2480417449382062:160', '1741763567288165:145', '2305483860404247:145'].every(s => { const [i, t] = s.split(':'); return CK_BOOK.find(r => r.id === 'fb-' + i).steps.join(' ').includes(t + '°F'); })"))
        check("  a 'to serve' side (noodles, mashed potatoes) is never something the Dinner Finder needs",
              a.js("CK_BOOK.filter(r => r.id.startsWith('fb-')).every(r => r.ing.filter(x => /to serve/.test(x[1])).every(x => x[2] === ''))"))
        a.js("ckClick({ ckrec: 'fb-1741763567288165' })"); a.page.wait_for_timeout(250)
        card = a.js("(document.querySelector('#ckSheet') || {}).innerText || ''")
        check("  its card (12/25: Slow Cooker Kitchen took the reel off Facebook): our own version from Slow Cooker Kitchen's video, no longer on Facebook, not kitchen-tested yet, no link",
              "Our own version, built from the dish in Slow Cooker Kitchen's video. That video is no longer on Facebook · not kitchen-tested yet" in card
              and a.js("!document.querySelector('#ckSheet .ck-video a')"), card[-300:])
        a.js("hideCk()"); a.page.wait_for_timeout(100)
        check("89 of Desktop's have no link (5 Scott pasted + 84 classics), none kitchen-tested yet", a.js("CK_BOOK.filter(r => r.id.startsWith('d-') && !r.src).length === 89 && CK_BOOK.filter(r => r.id.startsWith('d-') && !r.src).every(r => r.tested === false)"))
        NH = "Source: National Heart, Lung, and Blood Institute; National Institutes of Health; U.S. Department of Health and Human Services."
        check("53 NHLBI recipes: each with NHLBI's exact credit line, its nhlbi.nih.gov page, on the Healthy shelf, with prep + cook times",
              a.js(f"(() => {{ const L = CK_BOOK.filter(r => r.src && r.src.kind === 'pd' && /nhlbi\\.nih\\.gov/.test(r.src.url)); return L.length === 53 && L.every(r => r.src.by === {NH!r} && /^https:\\/\\/www\\.nhlbi\\.nih\\.gov\\//.test(r.src.url) && r.cat.includes('healthy') && r.min > 0); }})()"))
        check("no card summary carries a '(NHLBI...)' note - the credit line says it", not a.js("CK_BOOK.some(r => /\\(NHLBI/.test(r.blurb || ''))"))
        a.js("ckClick({ ckrec: 'd-af51645395' })"); a.page.wait_for_timeout(250)
        card = sheet_text(a) or ""
        check("an NHLBI card shows the credit line exactly + 'See the original recipe', never 'Watch the video', and its serving size",
              NH in card and "See the original recipe" in card and "Watch the video" not in card and "Serving size: 1½ C" in card, card[-400:])
        a.js("ckClick({ ckserv: '1' })"); a.js("ckClick({ ckserv: '1' })"); a.js("ckClick({ ckserv: '1' })"); a.js("ckClick({ ckserv: '1' })"); a.page.wait_for_timeout(200)
        ing = a.js("(document.querySelector('#ckSheet .ck-ing') || {}).innerText || ''") or ""
        check("NHLBI amounts like '1½ C' scale with the servings (4 -> 8: 3 C green bell pepper, 1/2 tsp salt)", "3 C green bell pepper" in ing and "1/2 tsp salt" in ing, ing[:300])
        a.js("hideCk()"); a.page.wait_for_timeout(100)
        hid = a.js("CK_BOOK.find(r => r.t === 'Hawaiian Huli Huli Chicken').id")
        a.js(f"ckClick({{ ckrec: '{hid}' }})"); a.page.wait_for_timeout(250)
        check("'For sauce:' shows as a heading - no tick box, no colon - and never lands on the grocery list",
              a.js("(() => { const h = [...document.querySelectorAll('#ckSheet .ck-ing .ck-inghead')].map(x => x.innerText.trim()); return h.includes('For sauce') && !document.querySelector('#ckSheet .ck-ing .ck-inghead .ck-tick'); })()")
              and a.js(f"CK_BOOK.find(r => r.id === '{hid}').ing.filter(x => ckIsHead(x)).every(x => x[2] === '')"))
        a.js("hideCk()"); a.page.wait_for_timeout(100)
        # 11/28 VA Healthy Teaching Kitchen (Desktop's batch): exact credit line, the card's own "Submitted by" under it, the PDF link,
        # nothing that says VA backs the app, the Healthy shelf; headings, the step title, the NOTE paragraph handled
        VA = "Source: U.S. Department of Veterans Affairs, VA Healthy Teaching Kitchen (nutrition.va.gov)."
        check("279 VA recipes: each with VA's exact credit line, its nutrition.va.gov PDF, on the Healthy shelf, a time, servings + serving size, no summary",
              a.js(f"(() => {{ const L = CK_BOOK.filter(r => r.src && r.src.kind === 'pd' && /nutrition\\.va\\.gov/.test(r.src.url)); return L.length === 279 && L.every(r => r.src.by === {VA!r} && /^https:\\/\\/www\\.nutrition\\.va\\.gov\\/.+\\.pdf$/i.test(r.src.url) && r.cat.includes('healthy') && r.min > 0 && r.serves > 0 && r.ss && !r.blurb && r.nu); }})()"))
        check("no two recipes in the book share a title (VA's 11 renamed ones stay apart)", a.js("new Set(CK_BOOK.map(r => r.t.toLowerCase())).size === CK_BOOK.length"))
        a.js("ckClick({ ckrec: 'd-98ce0de1c8' })"); a.page.wait_for_timeout(250)
        card = sheet_text(a) or ""
        check("a VA card shows the credit line exactly, its 'Submitted by' line, 'See the original recipe' (never 'Watch the video'), its serving size",
              VA in card and "Submitted by Heather Klan RDN, LD, Erie VAMC" in card and "See the original recipe" in card and "Watch the video" not in card and "Serving size: ¼th of the recipe" in card, card[-400:])
        check("nothing on a VA card says VA endorses, approves or partners with the app, and no image is shown for it",
              not any(w in card.lower() for w in ("endorse", "approved by", "partner", "official va")) and not a.js("!!document.querySelector('#ckSheet .ck-video img')"))
        check("the VA link opens the PDF in a new tab", a.js("(() => { const l = document.querySelector('#ckSheet .ck-video a'); return !!l && /nutrition\\.va\\.gov.+\\.pdf$/i.test(l.href) && l.target === '_blank'; })()"))
        a.js("ckClick({ ckrtab: 'tips' })"); a.page.wait_for_timeout(150)
        tip = sheet_text(a) or ""
        check("its Tips tab shows the card's nutrition per serving, as printed, with 'not nutrition or health advice'",
              "Nutrition per serving" in tip and "Calories" in tip and "Not nutrition or health advice" in tip, tip[-300:])
        a.js("ckClick({ ckrtab: 'ing' })"); a.js("hideCk()"); a.page.wait_for_timeout(100)
        a.js("ckClick({ ckrec: 'd-cc823561db' })"); a.page.wait_for_timeout(250)
        check("a VA card's other time ('Chill: 1 hour') shows beside its serving size", "Chill: 1 hour" in (sheet_text(a) or ""), (sheet_text(a) or "")[:300])
        a.js("hideCk()"); a.page.wait_for_timeout(100)
        a.js("ckClick({ ckrec: 'd-10e8399a7b' })"); a.page.wait_for_timeout(250)
        check("VA's plain 'Salad Ingredients' and 'Dressing' lines show as headings, never on the grocery list",
              a.js("(() => { const h = [...document.querySelectorAll('#ckSheet .ck-ing .ck-inghead')].map(x => x.innerText.trim()); return h.includes('Salad Ingredients') && h.includes('Dressing'); })()")
              and a.js("CK_BOOK.find(r => r.id === 'd-10e8399a7b').ing.filter(x => ckIsHead(x)).every(x => x[2] === '')"))
        a.js("hideCk()"); a.page.wait_for_timeout(100)
        check("Ranch: 'Make Dip or Dressing' joins the step after it, so no step is a bare title",
              a.js("(() => { const s = CK_BOOK.find(r => r.id === 'd-cd343b8253').steps; return s.some(x => x.startsWith('Make Dip or Dressing: ')) && !s.includes('Make Dip or Dressing'); })()"))
        check("Pumpkin Chili: its NOTE paragraph moves to the tips; the last step is a cooking step",
              a.js("(() => { const r = CK_BOOK.find(r => r.id === 'd-fd3ce6b3d9'); return !r.steps.some(x => /^note\\b/i.test(x)) && /slow cooker/i.test(r.tip); })()"))
        a.js("ckClick({ ckrec: 'd-fd3ce6b3d9' })"); a.js("ckClick({ ckrtab: 'tips' })"); a.page.wait_for_timeout(200)
        check("a VA note is labelled as the recipe's own words, not our Chef's tip", "From the original recipe" in (sheet_text(a) or "") and "Chef's tip" not in (sheet_text(a) or ""), (sheet_text(a) or "")[-300:])
        a.js("ckClick({ ckrtab: 'ing' })"); a.js("hideCk()"); a.page.wait_for_timeout(100)
        check("'Optional toppings: ...' never counts as a must-have for the pantry finder or the grocery list",
              a.js("CK_BOOK.find(r => r.id === 'd-b2e0268b5f').ing.filter(x => /^optional/i.test(x[1])).every(x => x[2] === '')"))
        check("the About text counts NHLBI and VA apart and says neither endorses Cooking Hub",
              a.js("(() => { const t = ckMoreHtml(); return /53 heart-healthy recipes from the National Heart/.test(t) && /279 recipes from the U\\.S\\. Department of Veterans Affairs/.test(t) && /Neither agency is connected to or endorses Cooking Hub/.test(t); })()"))
        # 11/28 VINTAGE CLASSICS (1910) (Desktop's library, Scott "Yes, do it"): 733 modern rewrites of Fannie Farmer's 1910 cookbook (public
        # domain; the rewrites are our text). Own shelf, loads after the page, never in the Finder / day's ideas; Desktop's 4 card rules.
        a.page.wait_for_function("typeof CK_VINT !== 'undefined'", timeout=15000)
        FF = "Adapted from The Boston Cooking-School Cook Book by Fannie Merritt Farmer (1910 edition, public domain). Modern version by Marvel Desktop kitchen."
        check("733 Vintage Classics load after the page: ids ff-, the credit line exactly, not kitchen-tested, servings + minutes, steps, on their own shelf",
              a.js(f"CK_VINT.length === 733 && CK_VINT.every(r => /^ff-\\d+$/.test(r.id) && r.src.by === {FF!r} && r.tested === false && r.vintage && r.serves > 0 && r.min > 0 && r.ing.length && r.steps.length && r.cat.join() === 'vintage')"))
        check("Vintage Classics stay apart: never in the main list, the Dinner Finder or the day's ideas; the built-in book is still 511",
              a.js("!ckAll().some(r => /^ff-/.test(r.id)) && !ckDaily(50).some(r => /^ff-/.test(r.id)) && CK_BOOK.length === 552"))
        check("no vintage title repeats, and none shows a '(2)' (the second of a shared name reads '... II')",
              a.js("new Set(CK_VINT.map(r => r.t.toLowerCase())).size === 733 && !CK_VINT.some(r => /\\(2\\)/.test(r.t)) && CK_VINT.some(r => r.t === 'Creamy Corn Soup II')"))
        check("Desktop's rule 3: no vintage recipe, card or page names where the old text was found",
              not a.js("/gutenberg/i.test(JSON.stringify(CK_VINT)) || /gutenberg/i.test(document.documentElement.outerHTML)"))
        check("1910 oven temperatures read °F (never '350 F')", a.js("!CK_VINT.some(r => r.steps.some(x => /\\d\\s?F\\b/.test(x))) && CK_VINT.some(r => r.steps.some(x => /\\d°F/.test(x)))"))
        check("1910 pantry words: cream of tartar is not a cream soup, baking chocolate is not chocolate chips, 'Oil for frying' + 'Salt and pepper' never go on the grocery list",
              a.js("(() => { const I = CK_VINT.flatMap(r => r.ing); return I.filter(x => /cream of tartar/i.test(x[1])).every(x => x[2] === 'cream of tartar') && I.filter(x => /unsweetened chocolate/i.test(x[1])).every(x => x[2] === 'baking chocolate') && I.filter(x => /^(oil for frying|salt and pepper)$/i.test(x[1])).every(x => x[2] === ''); })()"))
        a.js("ckClick({ ckcat: 'vintage' })"); a.page.wait_for_timeout(250)
        sh = sheet_text(a) or ""
        check("the Vintage Classics (1910) shelf opens with its credit line, kinds (Desserts...), a search box and 60 recipes + Show more",
              "Vintage Classics (1910)" in sh and FF in sh and "Desserts" in sh and a.js("document.querySelectorAll('#ckSheet .ck-grid .ck-card').length === 60 && !!document.querySelector('#ckSheet [data-ckvmore]') && !!document.querySelector('#ckSheet form[data-ckvsearch]')"), sh[:300])
        a.js("ckClick({ ckvc: 'dessert' })"); a.page.wait_for_timeout(150)
        check("tap Desserts: only vintage desserts (172), 60 at a time", a.js("CK_VINT.filter(r => r.vc === 'dessert').length === 172 && document.querySelectorAll('#ckSheet .ck-grid .ck-card').length === 60 && /112 left/.test(document.querySelector('#ckSheet [data-ckvmore]').innerText)"))
        a.js("ckClick({ ckvc: 'all' })"); a.page.evaluate("() => { const f = document.querySelector('#ckSheet form[data-ckvsearch]'); f.q.value = 'gingerbread'; f.requestSubmit(); }"); a.page.wait_for_timeout(200)
        check("the shelf's own search finds 'gingerbread' among the vintage recipes only", a.js("(() => { const c = [...document.querySelectorAll('#ckSheet .ck-grid .ck-card')]; return c.length > 0 && c.every(b => /^ff-/.test(b.dataset.ckrec)); })()"))
        a.page.evaluate("() => { const f = document.querySelector('#ckSheet form[data-ckvsearch]'); f.q.value = ''; f.requestSubmit(); }"); a.page.wait_for_timeout(100)
        a.js("ckClick({ ckrec: 'ff-0004' })"); a.page.wait_for_timeout(250)
        card = sheet_text(a) or ""
        check("a vintage card: its 1910 name, the credit line exactly, 'Not kitchen-tested yet', never 'Watch the video', no old picture",
              "In the 1910 book: “How to Make Tea”" in card and FF in card and "Not kitchen-tested yet" in card and "Watch the video" not in card
              and not a.js("!!document.querySelector('#ckSheet .ck-vint img, #ckSheet .ck-cardpic')"), card[-400:])
        a.js("ckClick({ ckfav: 'ff-0004' })"); a.page.wait_for_timeout(150)
        a.js("hideCk()"); a.js("ckClick({ ckcat: 'fav' })"); a.page.wait_for_timeout(200)
        check("a hearted vintage recipe shows in Favorites with its 📜", a.js("[...document.querySelectorAll('#ckSheet .ck-grid .ck-card')].some(b => b.dataset.ckrec === 'ff-0004' && /📜/.test(b.innerText))"))
        a.js("ckClick({ ckfav: 'ff-0004' })") if a.js("ckFav('ff-0004')") else None
        check("a copied vintage recipe carries the credit line", FF in (a.js("ckShareText('rec:ff-0004')") or ""), (a.js("ckShareText('rec:ff-0004')") or "")[-200:])
        a.js("hideCk()"); a.page.wait_for_timeout(100)
        a.page.evaluate("() => { CK_Q = 'gingerbread'; CK_CAT = 'all'; showCk('list'); }"); a.page.wait_for_timeout(250)
        check("a search shows our recipes first, then a 📜 Vintage Classics (1910) section", "Vintage Classics (1910)" in (sheet_text(a) or ""), (sheet_text(a) or "")[:300])
        a.js("hideCk()"); a.page.wait_for_timeout(100)
        check("the About text names the Vintage Classics source and says not kitchen-tested yet",
              a.js("(() => { const t = ckMoreHtml(); return /733 recipes adapted from The Boston Cooking-School Cook Book by Fannie Merritt Farmer \\(1910 edition, public domain\\)/.test(t) && /not kitchen-tested yet/.test(t); })()"))
        check("batch 3 shelves: crab cakes = Dinners (not Cakes), cornbread dressing = Dinners (not Breads), quiche + cinnamon rolls = Breakfast, key lime pie = Pies, chocolate pudding = a dessert",
              a.js("(() => { const f = t => CK_BOOK.find(r => r.t === t) || { cat: [] }; return f('Maryland-Style Crab Cakes').cat.includes('dinner') && !f('Maryland-Style Crab Cakes').cat.includes('cakes')"
                   " && f('Southern Cornbread Dressing').cat.includes('dinner') && f('Quiche Lorraine').cat.includes('breakfast') && f('Homemade Cinnamon Rolls').cat.includes('breakfast')"
                   " && f('Key Lime Pie').cat.includes('pies') && ckIsDessert(f('Homemade Chocolate Pudding')); })()"))
        check("no two recipes share a title", a.js("new Set(CK_BOOK.map(r => r.t.toLowerCase())).size === CK_BOOK.length"))
        check("batch 2 shelves: bread pudding = a dessert (not Breads), sweet potato pie = Pies, cheesecake + shortcake = Cakes, lemon bars = Cookies, muffins = Breakfast, clam chowder = Soups",
              a.js("(() => { const f = t => CK_BOOK.find(r => r.t === t) || { cat: [] }; return ckIsDessert(f('Old-Fashioned Bread Pudding')) && !f('Old-Fashioned Bread Pudding').cat.includes('breads')"
                   " && f('Sweet Potato Pie').cat.includes('pies') && f('Classic New York Cheesecake').cat.includes('cakes') && f('Strawberry Shortcake').cat.includes('cakes')"
                   " && f('Lemon Bars').cat.includes('cookies') && f('Blueberry Muffins').cat.includes('breakfast') && f('New England Clam Chowder').cat.includes('soups'); })()"))
        check("the classics land on the right shelves: pancakes + French toast + sausage gravy = Breakfast, snickerdoodles = Cookies, brownies = Cakes, banana pudding = a dessert, chicken pot pie = Dinners",
              a.js("(() => { const c = id => (CK_BOOK.find(r => r.id === id) || { cat: [] }).cat; return c('d-d4775200d1').includes('breakfast') && c('d-2bce117979').includes('breakfast') && c('d-999de60f91').includes('breakfast')"
                   " && c('d-ba4f1ffdb3').includes('cookies') && c('d-95ad8bedab').includes('cakes') && ckIsDessert(CK_BOOK.find(r => r.id === 'd-60ff5210d2')) && c('d-a69cdcd4d6').includes('dinner'); })()"))
        check("every recipe has its own emoji (no plain plate) and temperatures read °F", a.js("CK_BOOK.filter(r => r.id.startsWith('d-')).every(r => r.e !== '🍽️') && !CK_BOOK.some(r => r.steps.some(s => /\\d\\s?F\\b/.test(s)))"))
        check("no recipe card carries Desktop's own credit line", not a.js("CK_BOOK.some(r => /Marvel Desktop/i.test(r.blurb || ''))"))
        check("Desktop's CHECK recipes stay out (Mock Meatballs, Freekeh Salad - the paste had no amounts)", not a.js("CK_BOOK.some(r => ['d-2900695225', 'd-8366c70cc1'].includes(r.id))"))
        check("Fridge Raid Vegetable Fritters: serves 2-3, 30 min", a.js("(() => { const r = CK_BOOK.find(x => x.id === 'd-7e1e51e58a'); return !!r && r.serves === 2 && r.serves2 === 3 && r.min === 30; })()"))
        a.js("ckClick({ ckrec: 'd-32cf77981c' })"); a.page.wait_for_timeout(250)
        card = sheet_text(a) or ""
        check("a recipe Scott pasted with no link: no video line, no 'Video by', no Watch link - 'not kitchen-tested yet' instead; never in the video window",
              a.js("(() => { const r = CK_BOOK.find(x => x.id === 'd-32cf77981c'); return !!r && !r.src && r.serves === 4; })()")
              and "Watch the video" not in card and "Video by" not in card and "pasted by" not in card.lower() and "not kitchen-tested yet" in card
              and not a.js("ckVideos().some(r => r.id === 'd-32cf77981c')"), card[:200])
        # 11/27 Desktop: a post that says "serves 4-6" -> serves 4 + serves2 6: "4-6 servings" until the stepper moves, then the real number
        check("Desktop's 'serves 4-6' recipes carry it (Nachos, Garlic Parmesan Shrimp Fettuccine)",
              a.js("['d-c60442844d', 'd-6194f10c5b'].every(id => { const r = CK_BOOK.find(x => x.id === id); return r && r.serves === 4 && r.serves2 === 6; })"))
        a.js("ckClick({ ckrec: 'd-c60442844d' })"); a.page.wait_for_timeout(250)
        r1 = a.js("(document.querySelector('#ckSheet .ck-serv') || {}).innerText || ''") or ""
        a.js("ckClick({ ckserv: '1' })"); a.page.wait_for_timeout(200)
        r2 = a.js("(document.querySelector('#ckSheet .ck-serv') || {}).innerText || ''") or ""
        check("a 'serves 4-6' recipe shows '4-6 servings', and '5 servings' after +", "4-6 servings" in r1 and "5 servings" in r2, (r1, r2))
        a.js("hideCk()"); a.page.wait_for_timeout(100)
        check("no recipe in the book says who pasted it (Desktop's own note)", not a.js("CK_BOOK.some(r => /pasted by/i.test(JSON.stringify(r)))"))
        # 12/25 Scott's Facebook Messenger (Desktop's library, added 2026-12-25; "in my fb messenber i want place uniquily incorporated into my travel app and
        # recipes and also same use vids as well for that"): 12 of our own versions, each with its reel + the page's name; "AI-made post" pages stay out of the video window
        MSG = {"998783373310308": 1, "1642078420210814": 1, "4732510776977525": 1, "1115299054637596": 0, "1861492414991678": 1, "1712729530275609": 1,
               "1520538726650761": 0, "1512903594066676": 0, "2565335613970025": 0, "10156329930743761": 0, "1806486409604000": 0, "10154742403592437": 0}
        check("12/25 Messenger batch: 12 dishes, each once, with its reel link + the page's name, not kitchen-tested, steps and amounts",
              a.js(f"(() => {{ const M = {json.dumps(MSG)}; const L = CK_BOOK.filter(r => r.id.slice(3) in M && r.id.startsWith('fb-')); return L.length === 12"
                   " && L.every(r => r.src.url === 'https://www.facebook.com/reel/' + r.id.slice(3) && r.src.by && r.tested === false && r.steps.length >= 4 && r.ing.length >= 3 && r.ing.every(x => x.length === 3 && x[1]) && r.min > 0 && r.blurb)"
                   " && new Set(CK_BOOK.map(r => r.t.toLowerCase())).size === CK_BOOK.length })()"))
        check("  the 5 'AI-made' pages keep their link but stay out of the video window; the other 7 are in it",
              a.js(f"(() => {{ const M = {json.dumps(MSG)}; const V = new Set(ckVideos().map(r => r.id)); return Object.entries(M).every(([i, ai]) => !!CK_BOOK.find(r => r.id === 'fb-' + i).ai === !!ai && V.has('fb-' + i) === !ai) }})()"))
        check("the half-pasted 'One-Pan Garlic Shrimp' (no steps yet) is not in the book", not a.js("CK_BOOK.some(r => /One-Pan Garlic Shrimp/.test(r.t))"))
        a.js("hideCk()"); a.page.wait_for_timeout(100)
        check("every Desktop recipe keeps its Facebook link (reel / post / photo); the creator is named when known (78 of 109), never a likes count",
              a.js("CK_BOOK.filter(r => r.src && r.src.kind !== 'pd').every(r => /^https:\\/\\/www\\.facebook\\.com\\/(reel\\/|story\\.php|photo\\/)/.test(r.src.url) && !/likes/i.test(r.src.by || '')) && CK_BOOK.filter(r => r.src && r.src.kind !== 'pd' && r.src.by).length === 78"))
        # 11/27: a recipe whose post does not say how many it serves is serves 0 - no stepper, amounts exactly as written (never a made-up 4)
        a.js("ckClick({ ckrec: 'd-c1ec9d2f0e' })"); a.page.wait_for_timeout(250)
        check("a recipe that doesn't say how many it serves (Crockpot Classic Chili): no servings stepper, amounts as written",
              a.js("(() => { const r = CK_BOOK.find(x => x.id === 'd-c1ec9d2f0e'); const ul = document.querySelector('#ckSheet .ck-ing'); if (!r || !ul) return false; const t = ul.innerText;"
                   " return r.serves === 0 && !document.querySelector('#ckSheet .ck-serv') && r.ing.filter(x => x[0]).every(x => t.includes(x[0])); })()"))
        a.js("hideCk()"); a.page.wait_for_timeout(100)
        check("every recipe has a title, ingredients and steps", a.js("CK_BOOK.every(r => r.t && r.ing.length && r.steps.length && r.ing.every(x => x.length === 3))"))
        check("meats carry USDA safe temperatures (165 chicken, 160 ground beef, 145 pork and fish)",
              a.js("['lemon-herb-chicken:165', 'meatloaf:160', 'pineapple-pork-tacos:145', 'salmon-greens:145'].every(s => { const [id, t] = s.split(':'); return CK_BOOK.find(r => r.id === id).steps.join(' ').includes(t + '°F'); })"))

        print("\n[3. lists + search]")
        tap(a, '.ck-tile[data-ckcat="quick"]')
        check("Quick Meals lists only recipes of 30 minutes or less", a.js("CK_CAT === 'quick' && ckCatList('quick').length > 3 && ckCatList('quick').every(r => ckMin(r) <= 30)"))
        tap(a, '#ckSheet [data-ckclose]')
        check("v2.09: Home's search row steps back while the Marvel Bar is there", a.js("!!document.querySelector('#mbBar') && !document.querySelector('form[data-cksearch]').offsetHeight"))
        a.js("mbWrite({ off: 1 }); render()"); a.page.wait_for_timeout(100)
        a.page.fill("form[data-cksearch] input", "pecan"); a.page.press("form[data-cksearch] input", "Enter"); a.page.wait_for_timeout(150)
        check("search finds a recipe by name or ingredient", "Old-Fashioned Pecan Pie" in sheet_text(a))

        print("\n[4. the recipe page]")
        a.js("ckClick({ ckrec: 'sunday-pasta' })"); a.page.wait_for_timeout(120)
        t = sheet_text(a)
        check("Sunday Pasta opens with time, servings and the three tabs", "Sunday Pasta" in t and "30 min" in t and "4 servings" in t and a.js("document.querySelectorAll('#ckSheet .ck-rtabs button').length") == 3)
        for _ in range(4): tap(a, '#ckSheet [data-ckserv="1"]')
        t = sheet_text(a)
        check("8 servings doubles the amounts (400 g -> 800 g, 1/2 cup basil -> 1 cup)", "8 servings" in t and "800 g (28 oz)" in t and "1 cup fresh basil" in t, t[:400])
        tap(a, '#ckSheet [data-ckrtab="steps"]'); check("Steps tab shows the directions", "salted water" in sheet_text(a))
        tap(a, '#ckSheet [data-ckrtab="tips"]'); check("Chef's Tips tab shows the tip", "pasta water" in sheet_text(a).lower())
        tap(a, '#ckSheet [data-ckfav="sunday-pasta"]'); check("the heart saves it to Favorites", a.js("ckFav('sunday-pasta') && ckCatList('fav').some(r => r.id === 'sunday-pasta')"))
        vid = a.js("CK_BOOK.find(r => r.src && /^https:\\/\\/www\\.facebook\\.com\\/reel\\//.test(r.src.url || '') && !ckVidGone(r)).id")
        a.js(f"ckClick({{ ckrec: '{vid}' }})"); a.page.wait_for_timeout(120)
        # 12/25 (Scott: "it should play in the app that should never leave the app"): the video plays on the recipe page, never a link out
        by = a.js(f"ckRec('{vid}').src.by")
        check("a video recipe has '▶ Watch the video - <creator>' as a button on the page, no link to Facebook, nothing loaded yet",
              f"Watch the video - {by}" in sheet_text(a) and a.js("!!document.querySelector('#ckSheet .ck-video [data-ckwatch]') && !document.querySelector('#ckSheet a[href*=\"facebook.com\"]') && !document.querySelector('#ckSheet iframe')")
              and "not kitchen-tested yet" in sheet_text(a), sheet_text(a)[:300])
        url0 = a.page.url
        tap(a, "#ckSheet .ck-video [data-ckwatch]"); a.page.wait_for_timeout(150)
        src = a.js("(document.querySelector('#ckSheet .ck-watch iframe') || {}).src || ''")
        check("  tapping it plays Facebook's own player right there (that reel), says to tap the video, the page never leaves Cooking Hub",
              "facebook.com/plugins/video.php" in src and a.js(f"ckReelId(ckRec('{vid}').src.url)") in src and "Tap the video to start it" in sheet_text(a)
              and a.page.url == url0 and a.js("CK_TAB === 'rec'"), src[:160])
        tap(a, "#ckSheet [data-ckwatch='-']"); a.page.wait_for_timeout(120)
        check("  ✕ Close the video takes the player away", a.js("!document.querySelector('#ckSheet iframe') && !!document.querySelector('#ckSheet [data-ckwatch]')"))
        tap(a, "#ckSheet .ck-video [data-ckwatch]"); a.page.wait_for_timeout(120)
        a.js("hideCk()"); a.page.wait_for_timeout(100); a.js(f"ckClick({{ ckrec: '{vid}' }})"); a.page.wait_for_timeout(120)
        check("  opening the recipe again starts closed (no player left running)", a.js("!document.querySelector('#ckSheet iframe') && CK_WATCH === ''"))
        post = a.js("(CK_BOOK.find(r => r.src && ckPostId(r.src.url) && !ckVidGone(r)) || {}).id || ''")
        a.js(f"ckClick({{ ckrec: '{post}' }})"); a.page.wait_for_timeout(120)
        tap(a, "#ckSheet .ck-video [data-ckwatch]"); a.page.wait_for_timeout(150)
        psrc = a.js("(document.querySelector('#ckSheet .ck-watch iframe') || {}).src || ''")
        check("  a creator's photo post: 'See the creator's post' shows Facebook's own post viewer on the page",
              bool(post) and "facebook.com/plugins/post.php" in psrc and "%23" not in psrc and a.js("!document.querySelector('#ckSheet a[href*=\"facebook.com\"]')"), (post, psrc[:160]))
        check("  no recipe page anywhere links out to Facebook",
              a.js("ckAll().filter(r => r.src && /facebook\\.com/.test(r.src.url || '')).every(r => !/<a [^>]*facebook\\.com/.test(ckWatchHtml(r)))"))
        # 12/25 (Scott: "Videos not running and cooking hub"): a reel Facebook says is gone gets no dead link, and its share text drops it
        gone = a.js("(CK_BOOK.find(r => ckVidGone(r)) || {}).id || ''")
        a.js(f"ckClick({{ ckrec: '{gone}' }})"); a.page.wait_for_timeout(120)
        check("12/25 a recipe whose video was taken off Facebook says so, with no Watch the video link",
              bool(gone) and a.js("!document.querySelector('#ckSheet .ck-video a')") and "no longer on Facebook" in sheet_text(a), (gone, sheet_text(a)[:200]))
        check("  every reel on the gone / can't-embed lists is one of our recipes (the lists are not stale)",
              a.js("[...CK_VID_GONE, ...CK_VID_NOEMBED].every(id => ckAll().some(r => r.src && ckReelId(r.src.url) === id)) && CK_VID_GONE.size === 7 && CK_VID_NOEMBED.size === 1"))
        check("  the can't-embed reel: no player, no link out, it says the video plays only on Facebook",
              a.js("(() => { const r = ckAll().find(x => x.src && CK_VID_NOEMBED.has(ckReelId(x.src.url))); const h = r ? ckWatchHtml(r) : ''; return !!r && !ckVidGone(r) && /plays only on Facebook/.test(h) && !/data-ckwatch|<a /.test(h); })()"))
        check("  the 2 posts Facebook says are gone say so ('That post is no longer on Facebook'), no viewer",
              a.js("(() => { const L = ckAll().filter(r => r.src && CK_POST_GONE.has(ckPostId(r.src.url))); return L.length >= 2 && L.every(r => /That post is no longer on Facebook/.test(ckWatchHtml(r)) && !/data-ckwatch/.test(ckWatchHtml(r))); })()"))

        print("\n[5. Cook Along]")
        a.js("ckClick({ ckcook: 'lemon-herb-chicken' })"); a.page.wait_for_timeout(150)
        t = sheet_text(a)
        check("Cook Along starts at step 1 with step dots and Voice Mode", "Step" in t and a.js("document.querySelectorAll('#ckSheet .ck-dots span').length") == 4 and "Voice Mode" in t)
        tap(a, '#ckSheet [data-ckstep="1"]'); tap(a, '#ckSheet [data-ckstep="1"]')
        check("step 3 mentions minutes, so a timer is offered", "20-minute timer" in sheet_text(a), sheet_text(a)[:300])
        tap(a, "#ckSheet [data-cktimer]"); check("the timer starts and counts down", a.js("!!CK_TIMER && !!document.getElementById('ckTimeLeft')"))
        tap(a, "#ckSheet [data-cktimer]"); check("tapping it again stops it", a.js("CK_TIMER === null"))
        tap(a, '#ckSheet [data-ckstep="1"]'); tap(a, '#ckSheet [data-ckstep="1"]')
        check("the last Next finishes: Dinner is served, counted as cooked", "Dinner is served" in sheet_text(a) and a.js("ckCooked('lemon-herb-chicken') === 1 && S.ck.lastCook === 'lemon-herb-chicken'"))
        tap(a, '#ckSheet .ck-done [data-ckclose]')

        print("\n[6. Dinner Finder]")
        a.js("ckClick({ cktab: 'finder', ckroot: '1' })"); a.page.wait_for_timeout(120)
        check("the finder never says AI (it's a plain match)", "AI" not in sheet_text(a).replace("ADD", ""), sheet_text(a)[:200])
        for w in ("chicken", "lemon", "garlic"):
            a.page.fill('#ckSheet [name="w"]', w); a.page.press('#ckSheet [name="w"]', "Enter"); a.page.wait_for_timeout(100)
        tap(a, "#ckSheet [data-ckfind]")
        top = a.js("(CK_RESULTS[0] || {r: {}}).r.t")
        check("chicken + lemon + garlic: Lemon Herb Chicken is the best match", top == "Lemon Herb Chicken", top)
        check("each match says what you have and what you need", "You have 3 of 4" in sheet_text(a) and "thyme" in sheet_text(a))

        print("\n[7. My Pantry]")
        a.js("ckClick({ cktab: 'pantry', ckroot: '1' })"); a.page.wait_for_timeout(100)
        tap(a, "#ckSheet [data-ckpnew]")
        a.page.fill('#ckSheet form[data-ckpform] [name="name"]', "Cream"); a.page.fill('#ckSheet form[data-ckpform] [name="qty"]', "1 pint")
        a.page.fill('#ckSheet form[data-ckpform] [name="exp"]', "2026-10-02"); a.page.click("#ckSheet form[data-ckpform] .ck-cta"); a.page.wait_for_timeout(150)
        check("an item with a use-by date shows 'Expires tomorrow'", "Expires tomorrow" in sheet_text(a))
        tap(a, "#ckSheet [data-ckpnew]"); a.page.fill('#ckSheet form[data-ckpform] [name="name"]', "Tomatoes"); a.page.fill('#ckSheet form[data-ckpform] [name="qty"]', "6 left")
        a.page.click("#ckSheet form[data-ckpform] .ck-cta"); a.page.wait_for_timeout(120)
        check("an item without one shows its amount", "6 left" in sheet_text(a))
        tap(a, '#ckSheet [data-ckpcat="spice"]'); check("the Spices group filters the list", "Tomatoes" not in sheet_text(a))
        tap(a, '#ckSheet [data-ckpcat="all"]')
        a.js("hideCk(); render()"); a.page.wait_for_timeout(100)
        check("Home rings the bell and shows Use it soon", a.js("(document.querySelector('.ck-bell em') || {}).textContent") == "1" and "Use it soon" in a.js("document.getElementById('cards').innerText"))

        print("\n[8. This Week's Table + the grocery list]")
        a.js("ckClick({ cktab: 'week', ckroot: '1' })"); a.page.wait_for_timeout(100)
        check("the week shows Monday to Sunday", a.js("[...document.querySelectorAll('#ckSheet .ck-day')].map(d => d.textContent).join(' ')") == "Mon Tue Wed Thu Fri Sat Sun")
        a.js("ckClick({ ckpickday: today() })"); a.page.wait_for_timeout(100)
        check("picking a dinner opens the recipe list in pick mode", a.js("CK_PICK === today()") and "Dinner for Thursday" in sheet_text(a))
        a.js("ckClick({ ckpick: 'sunday-pasta' })"); a.page.wait_for_timeout(120)
        check("the pick lands on today's row", a.js("S.ck.week[today()].r === 'sunday-pasta'") and "Sunday Pasta" in sheet_text(a))
        tap(a, '#ckSheet [data-cktab="groc"]'); tap(a, "#ckSheet [data-ckgrocfill]")
        g = a.js("S.ck.groc.map(x => x.t)")
        check("Fill adds the week's missing ingredients, skipping the pantry and the basics",
              any("pasta" in x for x in g) and not any("tomato" in x.lower() for x in g) and not any("olive oil" in x for x in g), g)
        first = a.js("S.ck.groc[0].id"); a.js(f"ckClick({{ ckgroc: '{first}' }})")
        check("ticking moves an item into the cart", a.js(f"S.ck.groc.find(x => x.id === '{first}').done") and "In the cart" in sheet_text(a))
        a.js("ckClick({ ckgrocclear: '1' })"); check("Clear removes what's in the cart", a.js(f"!S.ck.groc.some(x => x.id === '{first}')"))
        a.js("hideCk(); render()"); a.page.wait_for_timeout(100)
        check("Home shows Tonight's dinner", "tonight's dinner" in a.js("document.getElementById('cards').innerText").lower() and "Sunday Pasta" in a.js("document.querySelector('.ck-tonight').innerText"))

        print("\n[9. Write My Recipe]")
        a.js("ckClick({ ckwrite: '1' })"); a.page.wait_for_timeout(150)
        f = "#ckSheet form[data-ckwrite]"
        check("the form has the board's parts", a.js(f"['t', 'photo', 'card', 'serves', 'prep', 'cook', 'story', 'private'].every(n => document.querySelector('{f} [name=\"' + n + '\"]')) && document.querySelectorAll('{f} [name=cat]').length >= 3"))
        a.page.fill(f + ' [name="t"]', "Grandma's Sunday Biscuits")
        a.page.click(f + ' input[name="cat"][value="breads"] + span')
        amts = a.page.query_selector_all(f + ' [name="amt"]'); items = a.page.query_selector_all(f + ' [name="item"]')
        amts[0].fill("2 cups"); items[0].fill("self-rising flour"); amts[1].fill("1 cup"); items[1].fill("buttermilk")
        tap(a, f + ' [data-ckrow="ing"]'); a.page.query_selector_all(f + ' [name="item"]')[2].fill("butter, cold")
        check("+ Add Ingredient adds a row (3 now)", a.js(f"document.querySelectorAll('{f} [name=item]').length") == 3)
        a.page.query_selector_all(f + ' [name="step"]')[0].fill("Heat the oven to 450°F.")
        tap(a, f + ' [data-ckrow="step"]'); a.page.query_selector_all(f + ' [name="step"]')[1].fill("Bake 10 to 12 minutes.")
        check("+ Add Step numbers the new step 2", a.js(f"[...document.querySelectorAll('{f} .ck-num')].map(x => x.textContent).join(',')") == "1,2")
        a.page.fill(f + ' [name="story"]', "She made these every Sunday after church.")
        a.page.set_input_files(f + ' [name="card"]', pic)
        a.page.click(f + ' .ck-switch [name="private"]')
        a.page.click(f + " .ck-cta.big"); a.page.wait_for_timeout(600)
        mine = a.js("S.ck.mine[0]")
        check("Save to My Cookbook keeps it, with the ingredients and steps", mine and mine["t"] == "Grandma's Sunday Biscuits" and len(mine["ing"]) == 3 and len(mine["steps"]) == 2 and mine["cat"] == ["breads"], mine)
        check("the card's photo is kept on the phone (an id in the data, the picture in the photo store)", bool(mine and mine.get("card")) and a.js(f"ckIdb('readonly', s => s.get('{mine['card']}')).then(d => !!d)"))
        check("it opens on its own recipe page with the family story", "She made these every Sunday" in sheet_text(a) and "Private" in sheet_text(a))
        check("a private recipe never goes in Share or Ask", a.js("ckShareText('book') === '' && !JSON.stringify(ckContext()).includes('Sunday Biscuits')"))
        a.js("ckClick({ ckwrite: '1' })"); a.page.wait_for_timeout(120)
        a.page.fill(f + ' [name="t"]', "Aunt May's chili"); a.js("ckClick({ ckdraft: '1' })"); a.page.wait_for_timeout(400)
        check("Save Draft keeps a draft, listed under Drafts and not in the recipe lists", a.js("S.ck.mine.some(r => r.draft && r.t === \"Aunt May's chili\") && !ckAll().some(r => r.t === \"Aunt May's chili\")") and "Drafts" in sheet_text(a))
        did = a.js("S.ck.mine.find(r => r.draft).id")
        a.js(f"ckClick({{ ckedit: '{did}' }})"); a.page.wait_for_timeout(120)
        a.page.fill(f + ' [name="t"]', "Aunt May's Chili"); a.page.click(f + " .ck-cta.big"); a.page.wait_for_timeout(400)
        check("finishing a draft makes it a real recipe (same one, no copy)", a.js(f"S.ck.mine.filter(r => r.id === '{did}' && !r.draft && r.t === \"Aunt May's Chili\").length === 1 && S.ck.mine.length === 2"))
        check("a non-private family recipe can be shared", "Aunt May's Chili" in a.js("ckShareText('book')"))
        a.js(f"ckClick({{ ckdel: '{did}' }})"); a.page.wait_for_timeout(80)
        check("Delete asks for a second tap", a.js(f"S.ck.mine.some(r => r.id === '{did}')") and "Tap again to delete" in sheet_text(a))
        a.js(f"ckClick({{ ckdel: '{did}' }})"); a.page.wait_for_timeout(120)
        check("the second tap deletes it", a.js(f"!S.ck.mine.some(r => r.id === '{did}')"))

        print("\n[10. ratings + the Blue Ribbon list]")
        a.js("hideCk()")
        a.js("ckClick({ ckrate: 'apple-pie' })"); a.page.wait_for_timeout(120)
        a.page.click('#ckSheet label[for="cks5"]'); a.page.click("#ckSheet form[data-ckrateform] .ck-cta"); a.page.wait_for_timeout(150)
        check("a rating saves and opens the Blue Ribbon list", a.js("ckRates('apple-pie').length === 1") and "Grandma's Apple Pie" in sheet_text(a))
        check("no stars = asks for them", a.js("ckClick({ ckrate: 'meatloaf' }), document.querySelector('#ckSheet form[data-ckrateform] .ck-cta').click(), CK_MSG.includes('stars')"))
        a.js("for (let i = 0; i < 6; i++) S.ck.rate['pot-roast'] = [...(S.ck.rate['pot-roast'] || []), { d: today(), s: 5 }]; save()")
        order = a.js("ckRibbon('all').map(x => x.r.id)")
        check("a recipe rated 5 six times ranks above one rated 5 once", order.index("pot-roast") < order.index("apple-pie"), order)
        check("scores are out of 10", a.js("ckRibbon('all').every(x => x.sc10 > 0 && x.sc10 <= 10)"))

        print("\n[11. reminders + Ask]")
        got = a.js("(() => { const L = []; ckReminders((k, end, at, title, body) => L.push(title), d => true); return L; })()")
        check("reminders: tonight's dinner and the cream's use-by", any("Tonight: Sunday Pasta" in x for x in got) and any("Cream" in x for x in got), got)
        ctx = a.js("JSON.stringify(ckContext())")
        check("Ask reads the pantry, the week and the ratings", "Cream" in ctx and "Sunday Pasta" in ctx and "Grandma's Apple Pie" in ctx)
        print("\n[11b. the independent review's fixes (11/15)]")
        check("scaling leaves the can size alone: 2 cans (28 oz each) x2 = 4 cans (28 oz each)", a.js("ckScale('2 cans (28 oz each)', 2)") == "4 cans (28 oz each)")
        check("a tiny amount never shows as 0", a.js("ckScale('1/4 tsp', 0.25)") == "1/8 tsp")
        check("whole words: butternut squash isn't butter, pineapple isn't apple, egg noodles are noodles",
              a.js("ckKeyOf('1 butternut squash') !== 'butter' && ckKeyOf('1 cup pineapple') !== 'apple' && ckKeyOf('8 oz egg noodles') === 'noodles'"))
        check("pepper jack cheese and oil-packed tomatoes are real ingredients, not basics", a.js("ckKeyOf('pepper jack cheese') !== '' && ckKeyOf('oil-packed tomatoes') !== ''"))
        check("having peanut butter doesn't count as having butter", a.js("!ckHas('butter', ['peanut butter']) && ckHas('butter', ['unsalted butter'])"))
        a.js("(() => { const C = ck(); C.mine.push({ id: 'm-secret', t: 'Secret Gumbo', cat: ['dinner'], serves: 4, prep: 0, cook: 0, ing: [['', 'okra', 'okra']], steps: ['Stir.'], private: true, draft: false });"
             " C.favs.push('m-secret'); C.week[addDays(today(), 1)] = { r: 'm-secret', done: false }; C.rate['m-secret'] = [{ d: today(), s: 5 }]; save(); })()")
        check("a private recipe's name never reaches Ask (favorites, the week, ratings)", "Secret Gumbo" not in a.js("JSON.stringify(ckContext())"))
        a.js("ck().week[today()] = { r: 'meatloaf', done: false }; ck().cooked['meatloaf'] = 0; save(); ckClick({ ckwkdone: today() }); ckClick({ ckwkdone: today() })")
        check("ticking a dinner cooked, then un-ticking it, leaves the count where it was", a.js("ckCooked('meatloaf')") == 0)
        a.js("(() => { const C = ck(); C.mine.push({ id: 'm-draft1', t: 'Half-written pie', cat: ['pies'], serves: 8, prep: 0, cook: 0, ing: [], steps: [], draft: true }); save(); })(); ckClick({ ckedit: 'm-draft1' })")
        a.page.wait_for_timeout(120); a.js("ckClick({ ckdel: 'm-draft1' })"); a.js("ckClick({ ckdel: 'm-draft1' })"); a.page.wait_for_timeout(120)
        check("a draft can be deleted from its Write page", a.js("!ck().mine.some(r => r.id === 'm-draft1')"))
        a.js("hideCk()")
        a.close()

        print("\n[12. Grandma's Recipe Box]")
        a = phone(b, base, look="vintage")
        check("the vintage look: gingham + Grandma's Recipe Box + five side tabs", a.js("document.body.classList.contains('ck-vintage')") and "Grandma's Recipe Box" in a.js("document.getElementById('cards').innerText") and a.js("document.querySelectorAll('.ck-sidetabs button').length") == 5)
        tap(a, '.ck-sidetabs [data-ckvtab="pies"]')
        check("the Pies tab lists the pies", "Grandma's Apple Pie" in a.js("document.querySelector('.ck-page').innerText") and "Pumpkin Pie" in a.js("document.querySelector('.ck-page').innerText"))
        tap(a, '.ck-vrow[data-ckrec="apple-pie"]')
        check("the vintage recipe page: Ingredients, Directions and From Grandma's Kitchen in her hand", "From Grandma's Kitchen" in sheet_text(a) and "sing" in sheet_text(a) and a.js("!!document.querySelector('#ckSheet .ck-tip.hand')"))
        check("no sideways scroll on Grandma's Recipe Box (390 px)", no_sideways(a))
        a.js("hideCk(); ckClick({ cktab: 'more', ckroot: '1' })"); a.page.wait_for_timeout(100)
        a.js("ckClick({ cklook: 'kitchen' })"); a.page.wait_for_timeout(120)
        check("More switches back to the Magical Kitchen", a.js("S.ck.look === 'kitchen' && document.body.classList.contains('ck-kitchen')"))
        a.close()
        a = phone(b, base, width=360); check("no sideways scroll at 360 px", no_sideways(a)); a.close()

        print("\n[12b. holiday window + video window (11/27)]")
        # Scott: "need i window for certain food to be in during certain holiday also need little video window for food to show
        # rotation videos of food we have saved". The phone's clock: Friday 11/20/2026, 6 days before Thanksgiving.
        a = T.App(b, base, path=CKP, at="2026-11-20T08:00:00", look=None)
        a.page.wait_for_selector("form[data-cksetup]"); a.page.fill('form[data-cksetup] [name="name"]', "Sam")
        fb = []; a.page.on("request", lambda r: fb.append(r.url) if "facebook.com" in r.url else None)
        a.page.click("form[data-cksetup] .ck-cta"); a.page.wait_for_timeout(250)
        hol = a.js("(document.querySelector('.ck-hol') || {}).innerText || ''")
        check("6 days before Thanksgiving: Home shows Thanksgiving dishes and when", "Thanksgiving dishes" in hol and "In 6 days" in hol and "Thursday, Nov 26" in hol, hol[:160])
        check("  the dishes fit the day (pumpkin / pecan / apple pie, pot roast, cornbread...)",
              any(x in hol for x in ("Pumpkin Pie", "Pecan Pie", "Apple Pie", "Pot Roast", "Cornbread")), hol[:300])
        check("  the dates are worked out each year", a.js("[ckHolNow('2026-12-24').h.id, ckHolNow('2026-12-28').h.id, ckHolNow('2026-11-27').h.id, ckHolNow('2026-08-15'),"
              " ckHolNow('2027-03-20').h.id, ckHolNow('2027-11-10').day].join(',')") == "christmas,newyear,thanksgiving,,easter,2027-11-25",
              a.js("[ckHolNow('2026-12-24'), ckHolNow('2026-12-28'), ckHolNow('2026-11-27'), ckHolNow('2026-08-15')].map(x => x && x.h.id).join(',')"))
        n_hol = a.js("ckHolList('thanksgiving').length")
        if n_hol > 4:
            tap(a, ".ck-hol [data-ckcat='hol:thanksgiving']"); a.page.wait_for_timeout(200)
            check("  See all -> the Thanksgiving list", "Thanksgiving dishes" in a.js("(document.querySelector('#ckSheet') || {}).innerText || ''"))
            a.js("hideCk()"); a.page.wait_for_timeout(150)
        a.js("ckClick({ ckrec: 'sunday-pasta' })"); a.page.wait_for_timeout(200)
        check("a recipe page has 🎉 Holidays (Sunday Pasta: none yet)", "show it around a holiday" in a.js("(document.querySelector('#ckSheet .ck-holpick summary') || {}).innerText || ''"))
        a.js("ckClick({ ckholtog: 'christmas|sunday-pasta' })"); a.page.wait_for_timeout(150)
        check("  tap Christmas: it shows for Christmas (kept on the phone)", a.js("S.ck.hol.christmas.includes('sunday-pasta') && ckInHol('christmas', ckRec('sunday-pasta'))")
              and "Christmas" in a.js("document.querySelector('#ckSheet .ck-holpick summary').innerText"))
        a.js("ckClick({ ckholtog: 'thanksgiving|pumpkin-pie' })"); a.page.wait_for_timeout(150)
        check("  a dish that fits by name can be taken off (Pumpkin Pie off Thanksgiving)", a.js("!ckInHol('thanksgiving', ckRec('pumpkin-pie')) && S.ck.holOff.thanksgiving.includes('pumpkin-pie')"))
        a.js("ckClick({ ckholtog: 'thanksgiving|pumpkin-pie' })"); a.page.wait_for_timeout(100)
        check("  and put back", a.js("ckInHol('thanksgiving', ckRec('pumpkin-pie'))"))
        a.js("hideCk()"); a.page.wait_for_timeout(150)
        vid = a.js("(document.querySelector('.ck-vid') || {}).innerText || ''")
        nv = a.js("ckVideos().length")
        check(f"the video window: our recipes' creator videos ({nv}), 1 of {nv}, nothing from Facebook loaded yet",
              nv >= 5 and f"1 of {nv}" in vid and a.js("!document.querySelector('.ck-vid iframe')") and not fb, (vid[:120], fb[:2]))
        check("  12/25 the gone and can't-embed reels never show in the window (the old first video, the Cajun shrimp boil, is out)",
              a.js("ckVideos().every(r => !CK_VID_GONE.has(ckReelId(r.src.url)) && !CK_VID_NOEMBED.has(ckReelId(r.src.url))) && !ckVideos().some(r => ckReelId(r.src.url) === '2982064142148693')"))
        check("  a recipe marked AI content never shows in the video window", a.js("(() => { const r = ckVideos()[0]; r.ai = true; const out = !ckVideos().includes(r); delete r.ai; return out; })()"))
        tap(a, ".ck-vid [data-ckvid='play']"); a.page.wait_for_timeout(200)
        src = a.js("(document.querySelector('.ck-vid iframe') || {}).src || ''")
        check("  Play: Facebook's own player with that reel", "facebook.com/plugins/video.php" in src and "reel" in src and "mute=true" in src, src[:140])
        tap(a, ".ck-vid [data-ckvid='next']")
        check("  Next -> 2 of", f"2 of {nv}" in a.js("document.querySelector('.ck-vid').innerText"))
        a.page.clock.run_for(61000); a.page.wait_for_timeout(200)
        check("  a minute later it turns to the next video by itself (3 of)", f"3 of {nv}" in a.js("document.querySelector('.ck-vid').innerText") and a.js("!!document.querySelector('.ck-vid iframe')"))
        check("  12/25 it says to tap the video to start it", "Tap the video to start it" in a.js("document.querySelector('.ck-vid .ck-vidnote').innerText"))
        a.js("document.querySelector('.ck-vid iframe').focus(); window.dispatchEvent(new Event('blur'))"); a.page.clock.run_for(50); a.page.wait_for_timeout(100)
        check("  12/25 tapping into the video holds it (no turning, says it waits for ›)",
              a.js("CK_VIDHOLD && CK_VIDT === null") and "waits until you tap" in a.js("document.querySelector('.ck-vid .ck-vidnote').innerText"))
        a.page.clock.run_for(125000); a.page.wait_for_timeout(200)
        check("  two minutes later it is still the same video, never cut off (3 of)", f"3 of {nv}" in a.js("document.querySelector('.ck-vid').innerText") and a.js("!!document.querySelector('.ck-vid iframe')"))
        tap(a, ".ck-vid [data-ckvid='next']")
        check("  › goes on (4 of) and the minute turning starts again", f"4 of {nv}" in a.js("document.querySelector('.ck-vid').innerText") and a.js("!CK_VIDHOLD && CK_VIDT !== null"))
        a.js("window.dispatchEvent(new Event('blur'))"); a.page.clock.run_for(50); a.page.wait_for_timeout(50)
        check("  leaving the app (not into the video) does not hold it", a.js("!CK_VIDHOLD"))
        tap(a, ".ck-vid [data-ckvid='stop']")
        check("  Stop: the player closes", a.js("!document.querySelector('.ck-vid iframe')"))
        check("  Open the recipe opens ours", (tap(a, ".ck-vid [data-ckrec]") or True) and a.js("CK_TAB === 'rec' && !!ckRec(CK_CUR).src"))
        a.js("hideCk()"); a.page.wait_for_timeout(100)
        check("no sideways scroll with both windows (390 px)", no_sideways(a))
        a.close()
        a = T.App(b, base, path=CKP, at="2026-08-15T08:00:00", look=None)
        a.page.wait_for_selector("form[data-cksetup]"); a.page.click("form[data-cksetup] .ck-cta"); a.page.wait_for_timeout(200)
        check("mid-August (no holiday near): no holiday box; the video window still shows", a.js("!document.querySelector('.ck-hol') && !!document.querySelector('.ck-vid')"))
        a.close()
        a = T.App(b, base, path=CKP, at="2026-12-20T08:00:00", look=None)
        a.page.wait_for_selector("form[data-cksetup]"); a.page.click('form[data-cksetup] .ck-lookcard.v'); a.page.click("form[data-cksetup] .ck-cta"); a.page.wait_for_timeout(200)
        check("Grandma's Recipe Box has them too (Christmas week)", "Christmas dishes" in a.js("(document.querySelector('.ck-hol') || {}).innerText || ''") and a.js("!!document.querySelector('.ck-vid')"))
        check("no sideways scroll on Grandma's Recipe Box with both windows", no_sideways(a))
        a.close()

        print("\n[12b. Recipe Reel + my own photo of any recipe (Scott 11/29: \"easy way to scroll recipes and pics of said recipes\")]")
        a = phone(b, base)
        n_all = a.js("ckAll().length")
        box = a.js("(document.querySelector('.ck-reelbox') || {}).innerText || ''")
        check("Home has the Recipe Reel box with the count", "recipe reel" in box.lower() and f"Swipe through {n_all} recipes" in box, box[:120])
        tap(a, ".ck-reelbox"); a.page.wait_for_timeout(300)
        check("it opens the reel: one frame per recipe", a.js("CK_TAB === 'reel'") and a.js("document.querySelectorAll('#ckReel > .ck-rs').length") == n_all)
        check("  every recipe once, in a mix (not the book's order)", a.js("new Set(CK_REEL.ids).size === ckAll().length && CK_REEL.ids.join() !== ckAll().map(r => r.id).join()"))
        check("  the same mix all day", a.js("ckReelIds('all').join() === CK_REEL.ids.join()"))
        check("  only the slides near the screen are drawn", a.js("document.querySelectorAll('#ckReel > .ck-rs[data-ckfill=\"1\"]').length") <= 7)
        first = a.js("document.querySelector('#ckReel > .ck-rs').innerText"); r0 = a.js("ckRec(CK_REEL.ids[0]).t")
        check("  slide 1: the title, 1 / N, the swipe hint, Open the recipe", r0 in first and f"1 / {n_all}" in first and "Swipe up" in first and "Open the recipe" in first, first[:160])
        check("  each slide is the reel's full height (one recipe per screen)", a.js("(() => { const b = document.getElementById('ckReel'), x = b.children[0]; return Math.abs(x.getBoundingClientRect().height - b.clientHeight) <= 1 && b.clientHeight > 300; })()"),
              a.js("[document.getElementById('ckReel').clientHeight, document.getElementById('ckReel').children[0].getBoundingClientRect().height]"))
        check("  scroll snap is on", a.js("getComputedStyle(document.getElementById('ckReel')).scrollSnapType").startswith("y"))
        check("  the big plate and the buttons fit on the slide", a.js("(() => { const x = document.getElementById('ckReel').children[0].getBoundingClientRect(), o = document.querySelector('#ckReel .ck-rs .ck-rsopen').getBoundingClientRect(); return o.bottom <= x.bottom + 1 && o.top >= x.top; })()"))
        check("no sideways scroll in the reel (390 px)", no_sideways(a))
        a.js("(() => { const x = document.getElementById('ckReel'); x.scrollTop = x.clientHeight * 5; })()"); a.page.wait_for_timeout(400)
        check("swiping to slide 6 draws it and remembers the place", a.js("CK_REEL.i") == 5 and a.js("document.getElementById('ckReel').children[5].dataset.ckfill") == "1", a.js("CK_REEL.i"))
        rid = a.js("CK_REEL.ids[5]")
        tap_xy(a, f"#ckReel [data-ckreelfav='{rid}']")
        check("♡ on a slide saves it to Favorites and the reel stays put", a.js(f"S.ck.favs.includes('{rid}')") and a.js("CK_REEL.i") == 5 and a.js(f"document.querySelector(\"#ckReel [data-ckreelfav='{rid}']\").textContent") == "♥")
        tap_xy(a, "#ckReel .ck-rs:nth-child(6) .ck-rsopen"); a.page.wait_for_timeout(100)
        check("Open the recipe opens that recipe", a.js("CK_TAB === 'rec' ? CK_CUR : ''") == rid)
        tap(a, "#ckSheet [data-ckback]"); a.page.wait_for_timeout(300)
        check("Back returns to the same slide", a.js("CK_TAB") == "reel" and a.js("CK_REEL.i") == 5 and a.js("Math.round(document.getElementById('ckReel').scrollTop / document.getElementById('ckReel').clientHeight)") == 5)
        a.page.set_input_files("#ckReel .ck-rs:nth-child(6) input[data-ckpicfor]", pic); a.page.wait_for_timeout(700)
        check("📷 on a slide keeps my photo of that recipe", a.js(f"!!(S.ck.pics || {{}})['{rid}']"))
        check("  the slide shows my photo", a.js("(() => { const im = document.querySelector('#ckReel .ck-rs:nth-child(6) .ck-rsimg'); return !!im && /^data:image/.test(im.src); })()"))
        check("  the photo is in this phone's photo store, not in the saved data", a.js(f"ckIdb('readonly', x => x.get(S.ck.pics['{rid}'])).then(d => !!d && d.startsWith('data:image'))") and "data:image" not in a.js("JSON.stringify(S.ck)"))
        a.js("hideCk()"); a.page.wait_for_timeout(150)
        a.js(f"ckClick({{ ckrec: '{rid}' }})"); a.page.wait_for_timeout(500)
        check("  the recipe page's picture is my photo", a.js("!!document.querySelector('#ckSheet .ck-rhero .ck-plate.has img[src^=\"data:image\"]')"))
        check("  the recipe page offers Change my photo + Remove my photo", "Change my photo" in sheet_text(a) and "Remove my photo" in sheet_text(a), sheet_text(a)[-300:])
        tap(a, "#ckSheet [data-ckpicdel]"); a.page.wait_for_timeout(300)
        check("Remove my photo takes it off (the drawn plate is back)", a.js(f"!(S.ck.pics || {{}})['{rid}']") and a.js("!document.querySelector('#ckSheet .ck-rhero .ck-plate.has')") and "Add my photo" in sheet_text(a))
        a.js("hideCk()"); a.page.wait_for_timeout(150)
        tap(a, ".ck-tile[data-ckcat='dinner']"); a.page.wait_for_timeout(250)
        nd = a.js("ckCatList('dinner').length"); go = a.js("(document.querySelector('#ckSheet .ck-reelgo') || {}).innerText || ''")
        check("a shelf has Swipe through these N", f"Swipe through these {nd}" in go, go)
        tap(a, "#ckSheet .ck-reelgo"); a.page.wait_for_timeout(300)
        check("  it swipes through that shelf, in the shelf's order", a.js("CK_TAB === 'reel' && CK_REEL.ids.join() === ckCatList('dinner').map(r => r.id).join()"))
        tap(a, "#ckSheet [data-ckback]"); a.page.wait_for_timeout(250)
        check("  Back returns to the shelf", a.js("CK_TAB") == "list")
        check("a bad photo list from a backup file is cleaned", a.js("(() => { S.ck.pics = { 'sunday-pasta': 'abcd1234', bad: '<img onerror=x>', n: 5 }; ck(); const k = Object.keys(S.ck.pics); return k.length === 1 && k[0] === 'sunday-pasta'; })()"))
        a.js("S.ck.pics = {}; save()")
        a.close()
        a = phone(b, base, look="vintage")
        g = a.js("(document.querySelector('.ck-v .ck-reelgo') || {}).innerText || ''")
        check("Grandma's Recipe Box: Swipe through the open shelf", "Swipe through these" in g, g)
        tap(a, ".ck-v .ck-reelgo"); a.page.wait_for_timeout(300)
        check("  the reel opens on that shelf", a.js("CK_TAB === 'reel' && CK_REEL.ids.join() === ckCatList(CK_VTAB).map(r => r.id).join()"))
        check("  no sideways scroll in Grandma's reel", no_sideways(a))
        a.close()
        a = phone(b, base, width=320)
        tap(a, ".ck-reelbox"); a.page.wait_for_timeout(300)
        check("no sideways scroll in the reel at 320 px", no_sideways(a))
        a.close()

        print("\n[13. the engine hooks]")
        a = T.App(b, base, look=None); T.setup(a)
        check("every Hub's family list now has Cooking Hub", a.js("HUBS.some(h => h.id === 'cookinghub' && /cookinghub\\/$/.test(h.url))"))
        check("Erase knows Cooking Hub's photo store", a.js("typeof ERASE_DBS !== 'undefined' ? ERASE_DBS.cooking === 'cookinghub.photos' : true"))
        notes = a.js("fetch('version.json').then(r => r.json())")
        check("the update note for Cooking Hub goes only to Cooking Hub", any(x.startswith("🍳 Cooking Hub:") for v in notes["notes"].values() for x in v) and not a.js("noteForMe('🍳 Cooking Hub: hello')"))
        a.close()
        b.close()
    srv.shutdown()
    print(f"\n{OK} passed, {FAIL} failed")
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
