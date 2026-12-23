"""
SAVE AS: test_savings.py   LOCATION: C:/MarvelApps/dayhub/tests/test_savings.py

SAVINGS HUB (Scott's design package 12/21/2026, "Sunrise Saver"). The real app, driven like a person would. Every price, store and saving below is
made up for the test (marked TEST); the app itself starts empty and only ever shows what the person typed:
  the first open (empty and honest, no samples), offers and their checks, Grocery Compare per unit (like with like only), "I bought it" -> Record savings,
  a saving counted once (the duplicate question), shopping lists, coupons (used -> record), price alerts (prices the person saw), Bill Watch (a lower bill
  -> record), subscriptions (ended -> record, the person's own cancel note, the app never cancels), goals (kept apart from savings), discounts, cashback
  (confirmed -> added once), reports and the spreadsheet, reminders and the calendar, photos on the phone only, Ask (only the one thing chosen),
  nothing goes online, the phone's Back, Erase with a copy and Undo, the update button, the offline worker - then every page and popup on two phones, at
  the biggest words and on a computer (nothing off the side, buttons 44 px or more, words 13 px or more, contrast 4.5 to 1 or better, one title, Back).

RUN:   python tests/test_savings.py [look]    (from the dayhub folder or a worktree of it; "look" = only the pages)   Exit 0 = all passed.
       SHOTS=<folder> keeps a picture of every page: <folder>/phone, <folder>/computer, <folder>/biggest words.
"""
import functools, http.server, io, json, os, re, sys, threading, urllib.parse
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace("\\", "/")      # this dayhub folder (or a worktree of it)
APPS = "C:/MarvelApps"; SAVINGSHUB = APPS + "/savingshub"
OK = FAIL = 0; ERRORS = []; SHOTS = os.environ.get("SHOTS")
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}", flush=True)
    else: FAIL += 1; print(f"  FAIL  {name}  {str(extra)[:700]}", flush=True)

class Site(http.server.SimpleHTTPRequestHandler):                  # /dayhub/ is this folder; every other app sits beside it, as on the web
    def log_message(self, *a): pass
    def translate_path(self, path):
        p = urllib.parse.unquote(urllib.parse.urlsplit(path).path); top = p.strip("/").split("/")[0]
        return ROOT + p[len("/dayhub"):] if top == "dayhub" else APPS + p
Site.extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".svg": "image/svg+xml"}
def serve():
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Site); threading.Thread(target=s.serve_forever, daemon=True).start(); return s, f"http://127.0.0.1:{s.server_address[1]}"

PNG = bytes.fromhex("89504e470d0a1a0a0000000d4948445200000001000000010806000000" "1f15c4890000000d49444154789c6360f8cfc0f01f0005000201" "a5f6b4c40000000049454e44ae426082")

class Sav:
    """Savings Hub on a phone (touch) or a computer. The internet is shut: only its own files, the update check and the AI helper's relay answer."""
    def __init__(self, b, base, width=390, height=844, at="2026-12-21T10:00:00", phone=True, seed=True):
        self.ctx = b.new_context(viewport={"width": width, "height": height}, timezone_id="America/Chicago", permissions=["notifications", "clipboard-read", "clipboard-write"], accept_downloads=True,
                                 **(dict(is_mobile=True, has_touch=True, device_scale_factor=2) if phone else {}))
        self.relay = []; self.hosts = set(); self.version = {"version": "0"}; self.base = base
        self.ctx.route("**/*", self.net); self.page = self.ctx.new_page()
        self.page.on("pageerror", lambda e: ERRORS.append(f"pageerror: {e}"))
        self.page.on("console", lambda m: ERRORS.append(f"console: {m.text}") if m.type == "error" and "favicon" not in m.text and "ERR_" not in m.text and "net::" not in m.text else None)
        self.page.clock.install(time=at + "-06:00"); self.page.goto(base + "/savingshub/"); self.up()
        if seed: self.js("(() => { const D = sv(); D.set.hi = true; save(); })()"); self.go("home")
    def net(self, r):
        u = urllib.parse.urlsplit(r.request.url); self.hosts.add(u.netloc)
        if r.request.url.startswith(self.base) or u.scheme in ("data", "blob"):
            return r.fulfill(json=self.version) if u.path.endswith("/version.json") else r.continue_()
        if u.netloc == "script.google.com" or u.netloc.endswith("googleusercontent.com"):
            q = json.loads(r.request.post_data or "{}"); self.relay.append(q)
            return r.fulfill(json={"text": "Compare the price per unit with the other store you saw."} if q.get("task") == "ask" else {"ok": True}, headers={"Access-Control-Allow-Origin": "*"})
        return r.abort()
    def up(self): self.page.wait_for_function("typeof svRender === 'function' && document.querySelector('#svApp h1')")
    def js(self, e, arg=None): return self.page.evaluate(e, arg) if arg is not None else self.page.evaluate(e)
    def wait(self, ms=60): self.page.wait_for_timeout(ms)
    def go(self, page, arg=""): self.js(f"svGo({json.dumps(page)}, {json.dumps(arg)})"); self.wait(50)
    def text(self): return self.js("[...document.querySelectorAll('#svApp main, #svApp .sv-pop, #svApp .sv-welcome')].map(x => x.innerText).join(' ')").replace("\n", " ")
    def tap(self, words, pop=False, exact=False):
        loc = self.page.locator("#svApp " + (".sv-pop " if pop else ":is(main, .sv-welcome) ") + ":is(button, a)", has_text=re.compile("^" + re.escape(words) + "$") if exact else words).first
        loc.click(); self.wait(80)
    def fill(self, k, v):
        e = self.page.locator(f"#svApp main [data-svf='{k}']").first
        if e.evaluate("e => e.tagName") == "SELECT": e.select_option(v)
        else: e.fill(v)
        self.wait(20)
    def at(self): return self.js("SV.page + (SV.arg ? ':' + SV.arg : '')")
    def toast(self): return self.js("document.getElementById('toast').innerText")
    def data(self): return self.js("JSON.parse(JSON.stringify(sv()))")
    def reopen(self): self.page.reload(); self.up()
    def close(self): self.ctx.close()
    def offer(self, t, store, price, was="", size="", unit="", cat="Groceries"):
        self.js("SV_ACT.newx('offer')"); self.fill("t", t); self.fill("store", store); self.fill("cat", cat); self.fill("price", price); self.fill("was", was)
        if size: self.fill("size", size); self.fill("unit", unit)
        self.tap("Save", exact=True); return self.js("SV.arg")

# ------------------------------------------------------------ the tests
def first_open(b, base):
    print("\n[the first open]"); a = Sav(b, base, seed=False)
    check("a new phone starts with the welcome, and no tour or other popup", a.at() == "welcome" and not a.js("!!document.querySelector('.sheet:not(.hidden), dialog[open], #tourSheet, #briefSheet:not(.hidden)')"), a.at())
    t = a.text(); check("it says every price comes from the person, and it stays on the phone", "Every price is yours" in t and "doesn't read store prices" in t and "stays on this phone" in t, t[:300])
    check("...with Start and Skip", a.js("[...document.querySelectorAll('#svApp .sv-welcome button')].map(b => b.innerText.trim()).join('|')").count("Start") == 1 and "Skip" in t)
    a.tap("Start", exact=True); t = a.text()
    check("Start: Overview, empty and honest - $0.00 recorded, nothing made up", a.at() == "home" and "$0.00" in t and "Record your first saving" in t and "Nothing recorded yet" in t, t[:400])
    t = re.sub(r"Free for \d+ more days? Then \$[\d.]+/(month|year)[^,]*, cancel any time\.( Already bought it\?)?", "", t)   # v2.35: the free-month line (Scott 12/22 prices) is the one price allowed here
    check("...no sample stores, prices or savings anywhere, no price or Pro words for the app", not re.search(r"\$[1-9]", t) and not re.search(r"\b(Walmart|Kroger|Costco|Rakuten|Ibotta|Amazon|Sunrise Saver|DEMO)\b", t) and not re.search(r"\b(Pro|free trial|subscribe now|upgrade)\b", t, re.I), re.findall(r".{20}\$[1-9].{10}", t)[:3])
    check("...the tip helper shows one small tip, with Next tip and Hide tips", "Tip." in t and "Next tip" in t and "Hide tips" in t)
    first = a.js("document.querySelector('#svApp .sv-tip p').innerText"); a.tap("Next tip"); check("Next tip shows another", a.js("document.querySelector('#svApp .sv-tip p').innerText") != first)
    a.tap("Hide tips"); check("Hide tips: gone, and it says where to turn them on", not a.js("!!document.querySelector('#svApp .sv-tip')") and "Settings" in a.toast(), a.toast())
    for p in ["deals", "grocery", "lists", "coupons", "watch", "bills", "subs", "goals", "cashback", "ledger"]:
        a.go(p); t = a.text()
        if not (a.js("!!document.querySelector('#svApp main .sv-empty')") and not re.search(r"\$[1-9]", t)): check(f"{p}: empty and friendly on a new phone", False, t[:200]); break
    else: check("every page starts empty and friendly, with a button to add the first one", True)
    a.reopen(); check("open again: straight to Overview", a.at() == "home", a.at())
    a.page.wait_for_function("window.appSend && window.__voiceFill", timeout=15000)
    check("the shared engine starts all the way: the mic, the list of our apps, the version line", a.js("!!(window.appSend && window.__voiceFill && document.getElementById('ver'))")); a.close()

def offers(b, base):
    print("\n[Deal Finder, Grocery Compare, Record savings]"); a = Sav(b, base)
    a.js("SV_ACT.newx('offer')"); a.tap("Save", exact=True)
    check("saving an empty offer says what to fill in, beside the box", a.at() == "edit:offer|" and "Fill in “What is it?”." in a.text() and a.js("document.activeElement.id") == "sv_t", a.text()[:200])
    a.fill("t", "Paper towels (TEST)"); a.fill("price", "abc"); a.tap("Save", exact=True); check("a price that isn't a number is caught", "Type a number" in a.text())
    a.fill("price", "12.99"); a.fill("was", "9.99"); a.tap("Save", exact=True); check("a regular price under the price is caught", "regular price is lower" in a.text())
    a.fill("was", "15.99"); a.fill("size", "12"); a.tap("Save", exact=True); check("a size with no unit is caught", "Pick the size unit" in a.text())
    a.fill("store", "Store A (TEST)"); a.fill("cat", "Household"); a.fill("unit", "roll"); a.tap("Save", exact=True); o1 = a.js("SV.arg"); t = a.text()
    check("saved: the offer's page, its price, regular price, percent off and price per roll", a.at().startswith("offer:") and "$12.99" in t and "$15.99" in t and "19% off" in t and "$1.08 each" in t, t[:400])
    check("...says plainly it isn't counted as a saving", "This offer isn't counted as a saving" in t)
    check("...and nothing is recorded yet", a.data()["ledger"] == [] and a.js("svMonthSaved()") == 0)
    o2 = a.offer("Paper towels (TEST)", "Store B (TEST)", "10.99", size="8", unit="roll", cat="Household")
    o3 = a.offer("paper towels (test)", "Store C (TEST)", "9.49", size="40", unit="oz", cat="Household")
    a.go("grocery"); t = a.text()
    check("Grocery Compare: the same item lines up from three stores", t.count("Paper towels (TEST)") + t.count("paper towels (test)") >= 3 and "Store A (TEST)" in t and "Store B (TEST)" in t, t[:500])
    low = a.js("[...document.querySelectorAll('#svApp .sv-table tr')].find(r => r.innerText.includes('Lowest per unit'))?.innerText || ''")
    check("...the lowest per unit is marked, comparing rolls with rolls", "Store A (TEST)" in low and "$1.08" in low, low)
    check("...a different kind of size is not compared", "A different kind of size" in t, t[:600])
    a.go("offer", o1); a.tap("I bought it"); t = a.text()
    check("I bought it: Record savings, filled in from the offer, for the person to check", a.at() == "edit:ledger|" and a.js("SV.f.ref") == "15.99" and a.js("SV.f.paid") == "12.99" and "You saved $3.00" in t, [a.at(), a.js("SV.f")])
    a.fill("paid", "16.00"); check("...the live line says when there is no saving", "No saving" in a.js("document.getElementById('svLiveSave').innerText"))
    a.tap("Record it"); check("...and won't record it", "must be less than" in a.text() and a.data()["ledger"] == [])
    a.fill("paid", "12.99"); a.tap("Record it")
    check("recorded: the ledger, and $3.00 this month", a.at() == "ledger" and "$3.00" in a.text() and a.js("svMonthSaved()") == 300 and "Recorded: $3.00 saved." in a.toast(), [a.at(), a.toast()])
    check("...it remembers where it came from", a.data()["ledger"][0].get("src") == f"offer:{o1}")
    a.go("offer", o1); a.tap("I bought it"); a.tap("Record it")
    check("the same saving again: asked first, not counted twice", a.js("SV.pop && SV.pop.k") == "dup" and len(a.data()["ledger"]) == 1, a.js("SV.pop"))
    a.tap("It's another one", pop=True); check("...“It's another one” records it", len(a.data()["ledger"]) == 2 and a.js("svMonthSaved()") == 600)
    a.go("home"); t = a.text(); check("Overview: $6.00 this month, from the ledger only", "$6.00" in t and "Record savings" in t, t[:300])
    a.go("offer", o2); a.tap("Add to list"); d = a.data()
    check("Add to list with no list yet: makes one called Shopping list", len(d["lists"]) == 1 and d["lists"][0]["t"] == "Shopping list" and d["lists"][0]["items"][0]["offer"] == o2, d["lists"])
    a.tap("Add to list"); check("...again: the same line, one more", a.data()["lists"][0]["items"][0]["qty"] == 2)
    a.tap("Create price alert"); check("Create price alert from an offer: filled in", a.at() == "edit:watch|" and a.js("SV.f.t") == "Paper towels (TEST)" and a.js("SV.f.now") == "10.99", a.js("SV.f"))
    a.go("deals"); a.tap("Household"); check("Deal Finder: a kind chip shows only that kind", a.js("document.querySelectorAll('#svApp .sv-deal').length") == 3)
    a.js("svGo('offer', " + json.dumps(o3) + ")"); a.tap("Delete offer"); a.tap("Yes, delete it", pop=True)
    check("delete asks first, then it's gone, with Undo", len(a.data()["offers"]) == 2 and a.at() == "deals" and a.js("!!document.querySelector('#toast [data-undo]')"))
    a.page.click("#toast [data-undo]"); a.wait(200); check("...Undo brings it back", len(a.data()["offers"]) == 3)
    a.js("sv().offers[0].seen = addDays(today(), -20); save()"); a.go("deals"); check("an offer older than 2 weeks says to check the price again", "Check the price again" in a.text())
    a.close()

def lists(b, base):
    print("\n[Shopping Lists]"); a = Sav(b, base)
    a.js("SV_ACT.newx('list')"); a.fill("t", "Weekly groceries (TEST)"); a.fill("store", "Store A (TEST)"); a.tap("Save", exact=True); lid = a.js("SV.arg")
    check("Create list: its page, empty", a.at() == f"list:{lid}" and "Nothing on this list yet" in a.text())
    a.tap("Add to list"); check("adding with no name asks for one", "Type what to get" in a.toast())
    a.fill("li_t", "Eggs (TEST)"); a.fill("li_qty", "2"); a.fill("li_est", "3.49"); a.page.press("#sv_li_t", "Enter"); a.wait(80)
    a.fill("li_t", "Milk (TEST)"); a.tap("Add to list"); t = a.text()
    check("items added (Enter works), with the estimate", "2 × Eggs (TEST)" in t and "Milk (TEST)" in t and "$6.98" in t, t[:400])
    check("...the box is ready for the next one", a.js("document.activeElement.id") == "sv_li_t")
    a.page.locator("#svApp .sv-tick", has_text="Eggs").click(); a.wait(80)
    check("tick an item: checked, at the bottom, with Record saving", a.js("svGet('lists', SV.arg).items.find(i => i.t === 'Eggs (TEST)').done") and "Record saving" in a.text())
    a.tap("Record saving"); check("Record saving from a ticked item: the form, filled with what's known", a.at() == "edit:ledger|" and a.js("SV.f.t") == "Eggs (TEST)" and a.js("SV.f.paid") == "3.49", a.js("SV.f"))
    a.go("list", lid); a.tap("Clear checked items"); check("Clear checked items, with Undo", len(a.data()["lists"][0]["items"]) == 1 and a.js("!!document.querySelector('#toast [data-undo]')"))
    a.page.click("#toast [data-undo]"); a.wait(200); check("...Undo brings them back", len(a.data()["lists"][0]["items"]) == 2)
    a.go("lists"); t = a.text(); check("Shopping Lists: the list with its count and estimate, called planning only", "Weekly groceries (TEST)" in t and "1/2 checked" in t and "Planning only" in t, t[:300])
    a.close()

def coupons(b, base):
    print("\n[Coupons]"); a = Sav(b, base)
    a.js("SV_ACT.newx('coupon')"); a.fill("t", "Laundry soap (TEST)"); a.fill("kind", "pct"); a.wait(80)
    check("Percent off shows the percent box", a.js("!!document.getElementById('sv_pct') && !document.getElementById('sv_off')"))
    a.fill("pct", "150"); a.tap("Save", exact=True); check("a percent over 100 is caught", "up to 100" in a.text())
    a.fill("pct", "20"); a.fill("exp", "2026-12-24"); a.fill("code", "TEST20"); a.tap("Save", exact=True); t = a.text()
    check("saved: Ready to use, 20% off, ends Dec 24, code shown", a.at() == "coupons" and "20% off" in t and "Ends Dec 24" in t and "TEST20" in t, t[:400])
    a.go("alerts"); check("Alerts: the coupon ends within a week", "Laundry soap (TEST)" in a.text() and "Ends soon" in a.text())
    a.go("coupons"); a.tap("Mark used"); check("Mark used: asks if they want to record what it saved", a.js("SV.pop && SV.pop.k") == "usedask" and a.data()["coupons"][0].get("used") == "2026-12-21")
    a.tap("Record the saving", pop=True); check("...Record the saving: the form, how = coupon, prices for the person to type", a.at() == "edit:ledger|" and a.js("SV.f.how") == "coupon" and a.js("SV.f.ref") == "", a.js("SV.f"))
    a.fill("ref", "11.99"); a.fill("paid", "9.59"); a.tap("Record it"); check("...recorded, with the coupon it came from", a.data()["ledger"][0]["src"].startswith("coupon:") and a.js("svMonthSaved()") == 240)
    a.go("coupons"); t = a.text(); check("the coupon now shows under Used, with Not used", "Used Dec 21" in t and "Not used" in t, t[:300])
    a.js("SV_ACT.newx('coupon')"); a.fill("t", "Old coupon (TEST)"); a.fill("off", "1.00"); a.fill("exp", "2026-12-01"); a.tap("Save", exact=True)
    check("an expired coupon goes under Ended", "Ended Dec 1" in a.text())
    a.close()

def alerts(b, base):
    print("\n[Price Alerts]"); a = Sav(b, base)
    a.js("SV_ACT.newx('watch')"); a.fill("t", "Air fryer (TEST)"); a.fill("target", "50"); a.fill("now", "64.99"); a.tap("Save", exact=True); wid = a.js("SV.arg"); t = a.text()
    check("Create price alert: its page, the target and the price seen", a.at() == f"alert:{wid}" and "$50.00" in t and "$64.99" in t, t[:300])
    a.go("watch"); check("Price Alerts: above target, said in words", "Above target" in a.text())
    a.go("alert", wid); a.tap("Save this price"); check("a price must be typed", "Type the price you saw" in a.toast())
    a.fill("wp_p", "47.50"); a.tap("Save this price"); check("a price at or under the target: said, and marked", "At or under your target!" in a.toast() and "At target" in a.text(), a.toast())
    a.go("home"); check("Overview: 1 target reached, and it's in Savings to explore", "Targets reached" in a.text() and "Target met" in a.text())
    check("...the bell counts it", a.js("document.querySelector('#svApp .sv-dot')?.innerText") == "1")
    a.tap("Air fryer (TEST)"); check("tapping it opens the alert", a.at() == f"alert:{wid}")
    a.page.locator("#svApp main .sv-hist li", has_text="47.50").locator("button").click(); a.wait(80)
    check("a price can be taken off, with Undo", len(a.data()["watch"][0]["hist"]) == 1 and a.js("!!document.querySelector('#toast [data-undo]')"))
    check("the page says plainly it doesn't check stores", True if "doesn't check stores" in (a.go("watch") or a.text()) else False, a.text()[:400])
    a.close()

def bills_subs(b, base):
    print("\n[Bill Watch and Subscriptions]"); a = Sav(b, base)
    a.js("SV_ACT.newx('bill')"); a.fill("t", "Electric (TEST)"); a.fill("amt", "120"); a.fill("prev", "100"); a.fill("due", "2026-12-23"); a.tap("Save", exact=True); t = a.text()
    check("a bill that went up: Up $20.00, Need review", a.at() == "bills" and "Up $20.00" in t and "Need review" in t, t[:400])
    check("...the page says it never connects to a bank", "never connects to a bank" in t)
    a.tap("Mark reviewed"); check("Mark reviewed", a.data()["bills"][0].get("rev") == "2026-12-21" and "Reviewed" in a.text())
    a.go("alerts"); check("Alerts: due within the week", "Electric (TEST)" in a.text() and "Due soon" in a.text())
    bid = a.data()["bills"][0]["id"]; a.go("edit", f"bill|{bid}"); a.fill("amt", "90"); a.tap("Save", exact=True)
    check("a lower bill: offered as a saving, never counted by itself", a.js("SV.pop && SV.pop.k") == "billdown" and a.data()["ledger"] == [] and "$30.00 less" in a.text(), a.text()[:300])
    a.tap("Record the saving", pop=True); check("...Record the saving: $120.00 would have paid, $90.00 paid", a.at() == "edit:ledger|" and a.js("SV.f.ref") == "120.00" and a.js("SV.f.paid") == "90.00")
    a.tap("Record it"); check("...recorded once", len(a.data()["ledger"]) == 1 and a.js("svMonthSaved()") == 3000)
    a.js("SV_ACT.newx('sub')"); a.fill("t", "Streaming plan (TEST)"); a.fill("amt", "15.99"); a.fill("next", "2026-12-23"); a.fill("how", "Account, then Plan, then Cancel (TEST)"); a.tap("Save", exact=True); sid = a.js("SV.arg"); t = a.text()
    check("a subscription: its page, a month and a year, the person's own cancel note", a.at() == f"sub:{sid}" and "$191.88" in t and "Account, then Plan, then Cancel (TEST)" in t and "never cancels anything" in t, t[-500:])
    a.go("alerts"); check("Alerts: renews soon", "Renews soon" in a.text())
    a.go("subs"); check("Subscriptions: $15.99 a month active", "$15.99" in a.text() and "$191.88" in a.text())
    a.go("sub", sid); a.tap("Review", exact=True); check("Review: on the Alerts page until they decide", a.data()["subs"][0]["st"] == "review" and "You marked it to review" in (a.go("alerts") or a.text()))
    a.go("sub", sid); a.tap("Ended", exact=True); check("Ended: offers to record the money no longer paid, counts nothing itself", a.js("SV.pop && SV.pop.k") == "subend" and len(a.data()["ledger"]) == 1 and a.data()["subs"][0]["ended"] == "2026-12-21")
    a.tap("Record a saving now", pop=True); check("...the form, $15.99 would have paid, $0.00 paid", a.js("SV.f.ref") == "15.99" and a.js("SV.f.paid") == "0.00" and a.js("SV.f.how") == "sub")
    a.go("subs"); check("Subscriptions: an ended one no longer counts in the monthly cost", "$0.00" in a.text())
    a.close()

def goals(b, base):
    print("\n[Savings Goals]"); a = Sav(b, base)
    a.js("SV_ACT.newx('goal')"); a.fill("t", "New tires (TEST)"); a.fill("target", "500"); a.fill("start", "100"); a.fill("by", "2027-03-01"); a.tap("Save", exact=True); gid = a.js("SV.arg"); t = a.text()
    check("Create goal: 20% there, $400.00 to go, kept apart from savings", a.at() == f"goal:{gid}" and "20% there" in t and "$400.00" in t and "not a saving" in t, t[:400])
    a.fill("ga_amt", "50"); a.tap("Add it"); check("Add money: 30%", "30% there" in a.text() and "Added to your goal" in a.toast())
    check("...and the recorded savings stay $0.00", a.js("svMonthSaved()") == 0 and a.js("svYearSaved()") == 0)
    a.page.locator("#svApp main .sv-hist li", has_text="$50.00").locator("button").click(); a.wait(80)
    check("an amount can be taken off, with Undo", "20% there" in a.text() and a.js("!!document.querySelector('#toast [data-undo]')"))
    a.fill("ga_amt", "400"); a.tap("Add it"); check("reaching it: said", "Goal reached" in a.toast() and "100% there" in a.text())
    a.close()

def rewards(b, base):
    print("\n[Discounts and Cashback]"); a = Sav(b, base)
    a.go("discounts"); t = a.text(); check("Discounts: kinds to ask about, never a promise", "Senior discount" in t and "Not a verified directory" in t and "The store's own rule decides" in t, t[:300])
    a.page.locator("#svApp main .sv-card", has_text="Senior discount").locator("button").click(); a.wait(80)
    check("Save to my discounts: on the list", any(x["kind"] == "senior" for x in a.data()["disc"]) and "Remove saved kind" in a.text())
    a.js("SV_ACT.newx('cash')"); a.fill("t", "Store rewards card (TEST)"); a.fill("amt", "10"); a.fill("exp", "2026-12-15"); a.tap("Save", exact=True); t = a.text()
    check("a reward: pending, and not a saving", a.at() == "cashback" and "Pending" in t and a.js("svMonthSaved()") == 0, t[:300])
    a.go("alerts"); check("Alerts: a pending reward past its date", "Check on it" in a.text())
    a.go("cashback"); a.tap("Mark confirmed"); check("Mark confirmed: asks to add it once", a.js("SV.pop && SV.pop.k") == "cashled")
    a.tap("Yes, add it once", pop=True); check("...added to the ledger once", len(a.data()["ledger"]) == 1 and a.js("svMonthSaved()") == 1000 and a.data()["ledger"][0]["src"].startswith("cash:"))
    a.tap("Back to pending"); a.tap("Mark confirmed"); check("confirming it again never adds it twice", len(a.data()["ledger"]) == 1 and not a.js("SV.pop"))
    a.close()

def reports_reminders(b, base):
    print("\n[Reports, reminders, the calendar]"); a = Sav(b, base)
    a.js("""(() => { const D = sv(); D.ledger.push({ id: 'x1', at: 1, t: 'Coffee (TEST)', store: 'Store A (TEST)', cat: 'Groceries', ref: 1299, paid: 999, d: '2026-12-05', how: 'sale' },
      { id: 'x2', at: 2, t: '=HYPERLINK("x") (TEST)', store: '', cat: 'Household', ref: 500, paid: 300, d: '2026-11-10', how: 'coupon' });
      D.bills.push({ id: 'b1', t: 'Water (TEST)', amt: 4500, prev: '', due: '2026-12-24', every: 'month' }); D.subs.push({ id: 's1', t: 'Music (TEST)', amt: 999, every: 'month', next: '2026-12-26', st: 'active' });
      D.coupons.push({ id: 'c1', t: 'Soap (TEST)', kind: 'amt', off: 100, exp: '2026-12-28' }); D.goals.push({ id: 'g1', t: 'Trip (TEST)', target: 50000, by: '2027-01-15', adds: [] }); save(); })()""")
    a.go("reports"); t = a.text()
    check("Reports: this month, this year, by kind and how", "$3.00" in t and "$5.00" in t and "Groceries" in t and "Coupon" in t and "Sale price" in t, t[:500])
    with a.page.expect_download() as d: a.tap("Save a spreadsheet")
    csv = open(d.value.path(), encoding="utf-8-sig").read()
    check("the spreadsheet: every saving, and a formula-looking cell is made safe", "Coffee (TEST)" in csv and "'=HYPERLINK" in csv and csv.startswith("Date,Item"), csv[:200])
    R = a.js("svReminders().map(r => r.key + ' ' + new Date(r.at).toISOString().slice(0, 10))")
    check("reminders: a bill 2 days before and on the day, a renewal 3 days before, a coupon 2 days before", any(r.startswith("svb:b1") and "2026-12-22" in r for r in R) and any(r.startswith("svb0:b1") for r in R) and any(r.startswith("svs:s1") and "2026-12-23" in r for r in R) and any(r.startswith("svc:c1") and "2026-12-26" in r for r in R), R)
    a.js("S.remind.on = true"); check("...the phone's reminder list is Savings Hub's own", a.js("reminderList().length") == len(R) and a.js("alarmItems().length") >= 3, a.js("alarmItems().length"))
    a.js("S.remind.on = false")
    a.go("settings"); a.page.locator("#svApp .sv-sw", has_text="Coupons before they end").click(); a.wait(80)
    check("a reminder kind can be turned off", not any(r.startswith("svc:") for r in a.js("svReminders().map(r => r.key)")))
    cal = a.js("(() => { const out = []; BX_OWN.savings('2026-12-01', '2027-01-31', (d, t) => out.push(d + ' ' + t)); return out; })()")
    check("the calendar in Tools shows bills, renewals, coupons and goal dates", any("Water (TEST)" in x for x in cal) and any("Music (TEST) renews" in x for x in cal) and any("Goal: Trip (TEST)" in x for x in cal), cal[:6])
    check("...a bill comes every month", sum("Water (TEST)" in x for x in cal) == 2, cal)
    check("Google Calendar gets the next of each (bill, renewal, coupon)", len(a.js("svGcal()")) == 3, a.js("svGcal()"))
    a.close()

def photos(b, base):
    print("\n[photos stay on the phone]"); a = Sav(b, base)
    oid = a.offer("Cereal (TEST)", "Store A (TEST)", "3.99")
    with a.page.expect_file_chooser() as fc: a.tap("Add a photo")
    fc.value.set_files(files=[{"name": "tag.png", "mimeType": "image/png", "buffer": PNG}]); a.page.wait_for_function("!!svGet('offers', SV.arg).photo"); a.wait(300)
    pid = a.js("svGet('offers', SV.arg).photo")
    check("a photo of the price tag: kept on the phone, shown on the offer", pid and a.js("!!document.querySelector('#svApp img[data-svimg]:not([hidden])')"), pid)
    check("...the photo itself is never in what's saved or backed up", "data:image" not in a.js("JSON.stringify(S)") and a.js(f"svIdb('readonly', s => s.get('{pid}')).then(d => !!d)"))
    a.js("SV_ACT.newx('ledger')"); a.fill("t", "Milk (TEST)"); a.fill("ref", "4.29"); a.fill("paid", "3.49")
    with a.page.expect_file_chooser() as fc: a.tap("Add a photo")
    fc.value.set_files(files=[{"name": "r.png", "mimeType": "image/png", "buffer": PNG}]); a.page.wait_for_function("!!SV.f.photo"); a.wait(150); a.tap("Record it")
    check("a receipt photo picked before the first save stays with the saving", bool(a.data()["ledger"][0].get("photo")))
    a.js("snap()"); check("Undo after a delete keeps the photo", a.js("JSON.parse(UNDO).sv.ledger[0].photo") == a.data()["ledger"][0]["photo"])
    a.js("eraseVault()"); a.wait(400)
    check("Erase empties the photos, and its Undo copy points at none", a.js("JSON.parse(UNDO).sv.ledger[0].photo") == "" and a.js("JSON.parse(UNDO).sv.offers[0].photo") == "" and a.js("svIdb('readonly', s => s.getAllKeys()).then(k => k.length)") == 0)
    a.close()

def ask(b, base):
    print("\n[Ask: only the one thing chosen]"); a = Sav(b, base)
    oid = a.offer("Olive oil (TEST)", "Store A (TEST)", "8.99", was="10.99", size="16.9", unit="floz")
    a.js("S.name = 'Pat Private'; sv().bills.push({ id: 'b9', t: 'Secret bill (TEST)', amt: 999, note: 'Secret note: account 1234' }); sv().ledger.push({ id: 'x9', t: 'Secret saving (TEST)', ref: 500, paid: 100, d: '2026-12-01' }); save()")
    a.go("ask"); check("with the AI helper off it says so", "The AI helper is off" in a.text())
    a.js("localStorage.setItem(AI_KEY, 'test-only-passphrase-x7')"); a.go("offer", oid); a.tap("Ask about this"); t = a.text()
    check("Ask about this: says what is sent - only this one thing, no photos", a.at() == "ask" and "Olive oil (TEST)" in t and "Only this one thing is sent" in t, t[:300])
    a.fill("ask", "Is this a good price per unit?"); a.tap("Ask", exact=True); a.page.wait_for_function("!ASK_BUSY"); a.wait(100)
    q = next((x for x in a.relay if x.get("task") == "ask"), {}); s = json.dumps(q)
    check("Ask sends the offer and its price per fluid ounce", "Olive oil (TEST)" in s and "$8.99" in s and "askedAbout" in s, s[:400])
    check("...and nothing else: no name, no bills, no other savings, no notes", all(x not in s for x in ["Pat Private", "Secret bill", "Secret saving", "Secret note"]), s[:600])
    check("...with the rules: never invent prices, never say a sale is real", "never invent store prices" in s and "never say a sale is real" in s)
    a.js("document.querySelector('[data-askclose]')?.click()"); a.wait(150); a.relay.clear(); a.tap("Ask about something else"); a.fill("ask", "How do I compare unit prices?"); a.tap("Ask", exact=True); a.page.wait_for_function("!ASK_BUSY"); a.wait(100)
    s = json.dumps(next((x for x in a.relay if x.get("task") == "ask"), {})); check("a general question sends nothing they typed", "Olive oil" not in s and "Secret" not in s and "askedAbout" in s, s[:400])
    a.close()

def around(b, base):
    print("\n[getting around, settings, erase, offline, nothing online]"); a = Sav(b, base)
    oid = a.offer("Rice (TEST)", "Store A (TEST)", "5.49"); a.go("deals"); a.go("offer", oid); a.page.go_back(); a.wait(150)
    check("the phone's own Back goes back one page", a.at() == "deals", a.at())
    a.go("offer", oid); a.tap("Delete offer"); a.page.go_back(); a.wait(150); check("Back closes a popup first", a.at() == f"offer:{oid}" and not a.js("!!SV.pop"), a.at())
    a.page.keyboard.press("Escape"); a.wait(80); check("Escape goes back too", a.at() == "deals", a.at())
    a.go("home"); a.page.locator("#svApp .sv-mnav button", has_text="Lists").click(); a.wait(80); check("the bottom bar: Lists", a.at() == "lists")
    a.page.locator("#svApp .sv-mnav button", has_text="More").click(); a.wait(80); t = a.text()
    check("More lists every section and the tools", a.at() == "more" and all(x in t for x in ["Grocery Compare", "Coupons", "Price Alerts", "Bill Watch", "Subscriptions", "Discounts", "Cashback", "Savings Ledger", "Reports", "Calculator", "Share this app"]), t[:500])
    a.go("search", ""); a.page.fill("#sv_q", "ric"); a.wait(120); h = a.js("document.querySelector('#svApp main .sv-hints')?.innerText || ''")
    check("search: hints as you type, their own entries included", "Rice (TEST)" in h and "Price Alerts" in h, h)
    a.page.press("#sv_q", "Enter"); a.wait(100); check("...Enter: the results page", a.at() == "search:ric" and "Rice (TEST)" in a.text(), a.at())
    a.version = {"version": "99.0", "notes": {"99.0": ["💰 Savings Hub: A new thing."]}}; a.go("home"); a.js("checkUpdate()"); a.wait(400)
    r = a.js("(() => { const e = document.getElementById('updBar'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.top, r.width, innerWidth, getComputedStyle(e).display]; })()")
    check("the green update button is across the top", r and abs(r[0]) < 1 and r[1] >= r[2] - 1 and r[3] != "none", r); a.go("new"); check("What's new lists Savings Hub's own notes", "A new thing." in a.text(), a.text()[:300])
    a.go("settings"); t = a.text()
    check("Settings: words, reminders, backup, report, idea, share, send an app, version", all(x in t for x in ["Word size", "Bills before they're due", "Back up", "Report a problem", "Send an idea", "Share this app", "Send an app to someone", "Check for updates", "Erase everything"]), t[:700])
    a.tap("Biggest"); check("Biggest words in one touch", a.js("textSize()") == "max"); a.tap("Normal")
    a.page.wait_for_function("window.appSend"); a.go("send-app"); n = a.js("document.querySelectorAll('#svApp .sv-row.app').length"); check("every one of our apps is on Send an app", n >= 17, n)
    a.js("openSettings()"); a.wait(250); t = a.page.inner_text("#sheet"); check("the engine's own Settings: nothing this Hub doesn't use", "Profession" not in t, t[:300]); a.js("closeSettings()")
    a.go("settings"); a.js("SV_ACT.erase()"); a.wait(300); a.page.click("#dataBox [data-data='erase']"); a.wait(250); ask_ = a.page.inner_text("#eraseAsk")
    check("Erase offers a copy first", "copy" in ask_.lower(), ask_[:200])
    a.page.locator("#eraseAsk button", has_text=re.compile("erase", re.I)).last.click(); a.wait(500)
    check("erased: back to the welcome, nothing left", a.js("!(S.sv && S.sv.offers && S.sv.offers.length)") and a.at() == "welcome", [a.at(), a.js("JSON.stringify(S.sv || {}).slice(0, 80)")])
    if a.js("!!document.querySelector('#toast [data-undo]')"): a.page.click("#toast [data-undo]"); a.wait(300); check("Undo: it is all back", len(a.data()["offers"]) == 1 and a.at() == "home", a.at())
    other = sorted(h for h in a.hosts if h and not a.base.endswith(h) and not h.endswith(".github.io") and h not in ("fonts.googleapis.com", "fonts.gstatic.com", "script.google.com", "usemart.net", "cmmgsports.com"))
    check("no store, coupon or deal site was ever reached (only our own pages and sites - the app list's icons, the visit count - the fonts and the AI relay)", not other, other)
    a.close()
    sw = io.open(SAVINGSHUB + "/sw.js", encoding="utf8").read(); html = io.open(SAVINGSHUB + "/index.html", encoding="utf8").read(); need = re.findall(r'(?:src|href)="(\.\./dayhub/[^"]+)"', html)
    check("the offline worker keeps every file the page uses", need and all(f'"{f}"' in sw for f in need), [f for f in need if f'"{f}"' not in sw])
    check("the page has its own name and no other app's", "<title>Savings Hub</title>" in html and "Grant" not in html and "Sunrise Saver" not in html)

# ------------------------------------------------------------ every page, every popup
PAGES = [("welcome", ""), ("home", ""), ("deals", ""), ("offer", "O"), ("grocery", ""), ("lists", ""), ("list", "L"), ("edit", "list|"), ("coupons", ""), ("watch", ""), ("alert", "W"), ("edit", "watch|"),
    ("bills", ""), ("subs", ""), ("sub", "S"), ("goals", ""), ("goal", "G"), ("edit", "goal|"), ("discounts", ""), ("cashback", ""), ("ledger", ""), ("edit", "ledger|"), ("reports", ""), ("settings", ""), ("alerts", ""),
    ("search", "TEST"), ("more", ""), ("edit", "offer|"), ("edit", "coupon|"), ("edit", "bill|"), ("edit", "sub|"), ("edit", "disc|"), ("edit", "cash|"), ("help", ""), ("new", ""), ("send-app", ""), ("privacy", ""), ("ask", "")]
POPS = [("sure", "offer|O"), ("dup", ""), ("billdown", "B"), ("subend", "S"), ("cashled", "C"), ("usedask", "K"), ("photo", "P")]
NAMES = {"edit:list|": "create_list", "edit:watch|": "create_price_alert", "edit:goal|": "create_goal", "edit:ledger|": "record_savings", "edit:offer|": "add_offer", "edit:coupon|": "save_coupon",
    "edit:bill|": "add_bill", "edit:sub|": "add_subscription", "edit:disc|": "add_discount", "edit:cash|": "track_reward"}
MEASURE = r"""o => { const W = innerWidth, bad = [], see = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('details:not([open]) > :not(summary)'); };
  const root = document.querySelector('#svApp .sv-pop') || document.querySelector('#svApp main') || document.querySelector('#svApp .sv-welcome'), all = [...root.querySelectorAll('*')].filter(e => !e.closest('svg') && see(e)), nm = e => (e.className && e.className.baseVal === undefined ? e.className : e.tagName).toString().slice(0, 30) + ' "' + (e.innerText || '').replace(/\s+/g, ' ').slice(0, 30) + '"';
  if (document.documentElement.scrollWidth > W + 1) bad.push('page is ' + document.documentElement.scrollWidth + ' wide, the screen ' + W);
  for (const e of all) { const r = e.getBoundingClientRect(); if (r.right > W + 1 || r.left < -1) bad.push('off the side: ' + nm(e)); if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && !/INPUT|TEXTAREA|IMG|SELECT|svg/i.test(e.tagName) && getComputedStyle(e).display !== 'inline' && !/auto|scroll/.test(getComputedStyle(e).overflowX)) bad.push('too wide: ' + nm(e));
    if ([...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) { const f = parseFloat(getComputedStyle(e).fontSize); if (f < 13) bad.push('small words ' + f + ': ' + nm(e)); } }
  const B = all.filter(e => e.matches('button, a, input:not([type=file]), textarea, summary, select')); for (const b of B) { const r = b.getBoundingClientRect(); if (r.height < 44 - .6) bad.push('low button ' + Math.round(r.height) + ': ' + nm(b)); if (!((b.innerText || '').trim() || b.getAttribute('aria-label') || b.labels && b.labels.length || b.getAttribute('placeholder'))) bad.push('no name: ' + nm(b)); }
  if (!root.matches('.sv-pop')) { const h = root.querySelectorAll('h1'); if (h.length !== 1) bad.push(h.length + ' titles'); if (!o.root && !document.querySelector('#svApp .sv-top [data-svgo="back"]')) bad.push('no Back'); }
  const T = root.innerText; if (/undefined|NaN|\[object|\bnull\b|Invalid Date/.test(T)) bad.push('odd words: ' + T.match(/.{0,20}(undefined|NaN|\[object|\bnull\b|Invalid Date).{0,20}/)[0]);
  if (o.color) { const L = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, rgb = s => (s.match(/[\d.]+/g) || []).map(Number), bg = e => { while (e) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length === 3 || (c.length === 4 && c[3] > .5)) return c.slice(0, 3); e = e.parentElement; } return [255, 255, 255]; };
    for (const e of all) if ([...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && !e.closest('.sv-hero')) { const a = L(rgb(getComputedStyle(e).color).slice(0, 3)), b = L(bg(e)), c = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); if (c < 4.5) bad.push('contrast ' + c.toFixed(1) + ': ' + nm(e)); } }
  return [...new Set(bad)].slice(0, 6); }"""

def full(a):                                                         # one of everything, for the pictures and the page checks (all TEST)
    return a.js("""(async () => { const D = sv(), P = 'p' + uid(); await svIdb('readwrite', s => s.put({ blob: new Blob([new Uint8Array([137,80,78,71])], { type: 'image/png' }), type: 'image/png' }, P));
      const o = (id, t, store, price, was, size, unit, cat, seen) => ({ id, t, store, price, was, size, unit, cat, seen, at: 1 });
      D.offers.push(o('O', 'Paper towels, 12 rolls (TEST)', 'Store A (TEST)', 1299, 1599, 12, 'roll', 'Household', '2026-12-20'), o('O2', 'Paper towels, 12 rolls (TEST)', 'Store B (TEST)', 1099, '', 8, 'roll', 'Household', '2026-12-18'),
        o('O3', 'Coffee beans (TEST)', 'Store C (TEST)', 899, 1149, 12, 'oz', 'Groceries', '2026-11-20'), o('O4', 'Orange juice (TEST)', 'Store A (TEST)', 399, '', 52, 'floz', 'Groceries', '2026-12-21'));
      D.offers[0].photo = P; D.offers[0].note = 'Shelf tag said ends Sunday (TEST).';
      D.lists.push({ id: 'L', t: 'Weekly groceries (TEST)', store: 'Store A (TEST)', day: '2026-12-22', items: [{ id: 'i1', t: 'Eggs (TEST)', qty: 2, est: 349, done: true }, { id: 'i2', t: 'Paper towels, 12 rolls (TEST)', qty: 1, est: 1299, offer: 'O', done: false }, { id: 'i3', t: 'Bread (TEST)', qty: 1, est: 0, done: false }] });
      D.coupons.push({ id: 'K', t: 'Laundry soap (TEST)', store: 'Store A (TEST)', kind: 'pct', pct: 20, exp: '2026-12-24', code: 'TEST20', min: 1000 }, { id: 'K2', t: 'Toothpaste (TEST)', kind: 'amt', off: 100, exp: '2026-12-01' }, { id: 'K3', t: 'Cereal (TEST)', kind: 'other', deal: 'Buy one, get one free', used: '2026-12-10' });
      D.watch.push({ id: 'W', t: 'Air fryer (TEST)', store: 'Store B (TEST)', target: 5000, hist: [{ d: '2026-12-01', p: 6499 }, { d: '2026-12-15', p: 5499 }, { d: '2026-12-20', p: 4799 }], note: 'For the kitchen (TEST).' }, { id: 'W2', t: 'Winter coat (TEST)', target: 8000, hist: [{ d: '2026-12-12', p: 11999 }] });
      D.bills.push({ id: 'B', t: 'Electric (TEST)', cat: 'Electric', amt: 9000, prev: 12000, due: '2026-12-23', every: 'month' }, { id: 'B2', t: 'Internet (TEST)', cat: 'Internet and TV', amt: 7500, prev: 6500, due: '2027-01-05', every: 'month', rev: '2026-12-01' }, { id: 'B3', t: 'Car insurance (TEST)', cat: 'Insurance', amt: 64000, prev: '', due: '2027-03-01', every: 'year' });
      D.subs.push({ id: 'S', t: 'Streaming plan (TEST)', amt: 1599, every: 'month', next: '2026-12-26', st: 'review', how: 'Account, then Plan, then Cancel. Before the 25th (TEST).', url: 'https://example.com/account' }, { id: 'S2', t: 'Music app (TEST)', amt: 10999, every: 'year', next: '2027-05-02', st: 'active' }, { id: 'S3', t: 'Meal box (TEST)', amt: 5999, every: 'week', next: '2026-11-01', st: 'ended', ended: '2026-11-20' });
      D.goals.push({ id: 'G', t: 'New tires (TEST)', target: 60000, by: '2027-04-01', adds: [{ id: 'a1', d: '2026-11-01', amt: 15000, note: 'Already set aside' }, { id: 'a2', d: '2026-12-15', amt: 5000, note: '' }] }, { id: 'G2', t: 'Rainy day (TEST)', target: 100000, adds: [] });
      D.disc.push({ id: 'D', t: 'Senior discount', kind: 'senior', where: 'Store A (TEST), Tuesdays', need: 'An ID card', from: 'kind' });
      D.cash.push({ id: 'C', t: 'Store rewards card (TEST)', amt: 1250, d: '2026-12-01', exp: '2026-12-31', st: 'confirmed', got: '2026-12-20' }, { id: 'C2', t: 'Mail-in rebate (TEST)', amt: 2000, d: '2026-11-15', exp: '2026-12-15', st: 'pending' });
      const L = (id, t, store, cat, ref, paid, d, how) => ({ id, t, store, cat, ref, paid, d, how, at: 1 });
      D.ledger.push(L('X1', 'Paper towels, 12 rolls (TEST)', 'Store A (TEST)', 'Household', 1599, 1299, '2026-12-20', 'sale'), L('X2', 'Laundry soap (TEST)', 'Store A (TEST)', 'Household', 1199, 959, '2026-12-10', 'coupon'),
        L('X3', 'Electric bill (TEST)', '', 'Other', 12000, 9000, '2026-12-05', 'bill'), L('X4', 'Coffee beans (TEST)', 'Store C (TEST)', 'Groceries', 1149, 899, '2026-11-12', 'sale'), L('X5', 'Winter boots (TEST)', 'Store B (TEST)', 'Clothing', 8999, 5999, '2026-10-03', 'compare'),
        L('X6', 'Groceries (TEST)', 'Store A (TEST)', 'Groceries', 14250, 12890, '2026-09-14', 'compare'), L('X7', 'Gym (TEST)', '', 'Other', 3500, 0, '2026-08-01', 'sub'));
      D.ledger[0].photo = P; SV.ask = { k: 'offer', id: 'O' }; save(); return P; })()""")

def pages(b, base):
    print("\n[every page]"); shot = lambda a, f: a.page.screenshot(path=f, full_page=True) if SHOTS else None
    if SHOTS: [os.makedirs(f"{SHOTS}/{d}", exist_ok=True) for d in ("phone", "computer", "biggest words")]
    for name, w, h, k in [("phone", 390, 844, ""), ("small phone", 360, 720, ""), ("biggest words", 390, 844, "max"), ("computer", 1280, 800, "pc")]:
        a = Sav(b, base, width=w, height=h, phone=k != "pc"); P = full(a); ids = {"O": "O", "L": "L", "W": "W", "S": "S", "G": "G", "B": "B", "C": "C", "K": "K", "P": P}
        if k == "max": a.js("textSizeSet('max')"); a.wait(300); check(f"{name}: the page is laid out narrower, so everything is larger", a.js("innerWidth") < w - 40, a.js("innerWidth"))
        n = 0; off = []; folder = {"": "phone", "pc": "computer", "max": "biggest words"}.get(k)
        for i, (p, arg) in enumerate(PAGES):
            arg = ids.get(arg, arg)
            if p == "welcome": a.js("sv().set.hi = false; SV.page = ''; svRender(true)")
            elif p == "search": a.js("SV.f.q = 'TEST'"); a.go(p, arg)
            else: a.go(p, arg)
            if p == "ask": a.js("SV.ask = { k: 'offer', id: 'O' }; svRender(true)")
            if p == "send-app": a.page.wait_for_function("window.appSend"); a.go(p, arg)
            a.wait(120); got = a.js("SV.page"); bad = a.js(MEASURE, {"root": p in ("welcome", "home", "deals", "grocery", "lists", "coupons", "watch", "bills", "subs", "goals", "discounts", "cashback", "ledger", "reports", "settings", "more"), "color": True})
            if got != p: bad = [f"opened {got}"] + bad
            if bad: off.append(f"{p} {arg}: {bad}")
            else: n += 1
            if folder and name != "small phone": shot(a, f"{SHOTS}/{folder}/{i + 1:02d}_{NAMES.get(p + ':' + arg, p)}.png")
            if p == "welcome": a.js("sv().set.hi = true; save()")
        check(f"{name} ({w} wide): all {len(PAGES)} pages are clean", not off, f"{n} clean. " + " | ".join(off)); n = 0; off = []; a.go("home")
        for i, (q, v) in enumerate(POPS):
            v = "|".join(ids.get(x, x) for x in v.split("|"))
            extra = {"billdown": ", old: 12000"}.get(q, "")
            if q == "dup": a.go("edit", "ledger|")
            a.js(f"svPop('{q}', {{ v: {json.dumps(v)}{extra} }})"); a.wait(120); bad = a.js(MEASURE, {"root": 1, "color": True})
            if bad: off.append(f"{q}: {bad}")
            else: n += 1
            if folder and name != "small phone": shot(a, f"{SHOTS}/{folder}/pop_{i + 1:02d}_{q}.png")
            a.js("svPop(null)")
        check(f"{name}: all {len(POPS)} popups are clean", not off, f"{n} clean. " + " | ".join(off)); a.close()

def main():
    srv, base = serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for f in ([pages] if "look" in sys.argv else [first_open, offers, lists, coupons, alerts, bills_subs, goals, rewards, reports_reminders, photos, ask, around, pages]):
            try: f(b, base)
            except Exception as e: check(f"{f.__name__} ran to the end", False, repr(e)[:900])
        b.close()
    srv.shutdown(); check("no errors in the app's own log", not ERRORS, ERRORS[:6]); print(f"\nSAVINGS HUB: {OK} passed, {FAIL} failed"); sys.exit(1 if FAIL else 0)

if __name__ == "__main__": main()
