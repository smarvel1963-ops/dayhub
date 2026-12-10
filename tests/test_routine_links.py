"""
SAVE AS: test_routine_links.py   LOCATION: C:/MarvelApps/dayhub/tests/test_routine_links.py

ROUTINE LINKS, engine 1.97 (AI Projects 8a0406e2, Scott: "Routines: add podcasts or videos - whatever someone wants in their routine").
A routine step can carry a link (a podcast, a YouTube or other video, any web page) and open it with one tap - OUTSIDE the app.
What this proves (Day Hub, classic look and the new look, 390 px):
- The three new ready-made routines (Morning listen, Workout, Wind down) are offered and add with their links; the old five keep their
  places (data-radd 0-4) and still have no links.
- An open routine shows a button on a linked step: "Watch" for YouTube, "Listen" for a podcast address, "Open" for anything else.
  The button is a real link: the step's address, a new tab, noopener + noreferrer. Tapping it opens the page in a new tab, does NOT tick
  the step, and Day Hub stays where it was. Ticking the step still works.
- The editor shows "words + link" on a line; you can add a link to a step (anywhere on the line), change it, or take it off, and the
  tick on an unchanged step is kept. A line that is only a link gets a name ("Video" / "Podcast" / the site).
- Only http(s) links: a javascript: or other address on a line stays plain words, and one already saved is dropped when the phone loads.
- The link is never sent to the AI helper (only the step's words are).
- It fits a 320 px phone. No page errors. No request to any link address unless it is tapped.
Drives the real app with the main suite's helpers (fake network, frozen clock: Thu 2026-10-01 6:30 AM Chicago).

RUN:   python tests/test_routine_links.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}", flush=True)
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}", flush=True)

LINKS = """(sel) => [...document.querySelectorAll(sel + ' a.r-link')].map(a => ({ href: a.getAttribute('href'), target: a.target, rel: a.rel,
  text: a.innerText.trim(), step: a.closest('label').innerText.replace(a.innerText, '').trim() }))"""


def stand_in(a, seen):
    """A tapped link gets a stand-in page; nothing real is ever reached from a test."""
    def h(r):
        seen.append(r.request.url); r.fulfill(status=200, content_type="text/html", body="<p>stand-in</p>")
    for pat in ("https://www.youtube.com/**", "https://open.spotify.com/**", "https://example.org/**", "https://podcasts.apple.com/**"):
        a.ctx.route(pat, h)


def test_presets_and_open(b, base):
    print("\n-- The ready-made routines with links, the buttons, tapping one")
    a = T.App(b, base, at="2026-10-01T06:30:00"); T.setup(a)
    seen = []; stand_in(a, seen)
    T.open_mini(a, "routines")
    c = a.card("routines")
    check("the old five are still offered", all(x in c for x in ["Morning", "Workday shutdown", "Evening", "Weekend reset", "Vacation prep"]), c[:300])
    check("the three new ones are offered", all(x in c for x in ["Morning listen", "Workout", "Wind down"]), c[:400])
    check("the old five keep their places, no links", a.js("ROUTINE_PRESETS.slice(0, 5).map(p => p[0]).join()") == "☀️ Morning,💼 Workday shutdown,🌙 Evening,🧹 Weekend reset,🧳 Vacation prep"
          and a.js("ROUTINE_PRESETS.slice(0, 5).every(p => p[1].every(s => typeof s === 'string'))"))
    check("every preset link is a real https address", a.js("ROUTINE_PRESETS.every(p => p[1].every(s => typeof s === 'string' || rUrlOk(s[1]) && s[1].startsWith('https://')))"))
    i = a.js("ROUTINE_PRESETS.findIndex(p => p[0] === '🏃 Workout')")
    a.page.click(f'[data-card="routines"] [data-radd="{i}"]')
    r = a.js("S.routines.find(r => r.name === '🏃 Workout')")
    check("one tap adds Workout with its steps and links", bool(r) and len(r["steps"]) == 4 and sum(1 for s in r["steps"] if s.get("url")) == 3, r)
    L = a.js(LINKS, '[data-card="routines"] .routine.open')
    check("the open routine shows 3 buttons", len(L) == 3, L)
    if L:
        check("YouTube steps say Watch", all("Watch" in x["text"] for x in L), L)
        check("each is a real link: its address, a new tab, noopener + noreferrer",
              all(x["href"].startswith("https://www.youtube.com/results?search_query=") and x["target"] == "_blank" and "noopener" in x["rel"] and "noreferrer" in x["rel"] for x in L), L)
        check("the step says it opens a search", L[0]["step"].startswith("Find a "), L[0])
    check("nothing was fetched from a link yet", not seen, seen)
    sid = r["id"] + ":" + r["steps"][1]["id"]
    with a.ctx.expect_page() as pg:
        a.page.click('[data-card="routines"] .routine.open a.r-link >> nth=0')
    pg.value.wait_for_load_state()
    check("tapping Watch opens the link in a new tab", pg.value.url == r["steps"][1]["url"], pg.value.url)
    pg.value.close()
    check("tapping the link does not tick the step", a.js(f"!rDone(S.routines.find(r => r.name === '🏃 Workout')).includes('{r['steps'][1]['id']}')"))
    check("Day Hub stays where it was (the routine still open)", a.js("!!document.querySelector('[data-card=routines] .routine.open')"))
    a.page.click(f'[data-rstep="{sid}"]')
    check("ticking the linked step still works", a.js(f"rDone(S.routines.find(r => r.name === '🏃 Workout')).includes('{r['steps'][1]['id']}')"))
    # Morning listen + Wind down add too
    for name in ("🎧 Morning listen", "😴 Wind down"):
        j = a.js(f"ROUTINE_PRESETS.findIndex(p => p[0] === '{name}')")
        a.page.click(f'[data-card="routines"] [data-radd="{j}"]')
        rr = a.js(f"S.routines.find(r => r.name === '{name}')")
        check(f"{name} adds with its links", bool(rr) and any(s.get("url") for s in rr["steps"]), rr)
    check("Morning listen is a weekday 6:30 routine", a.js("(r => r.time === '06:30' && r.days.join() === '1,2,3,4,5')(S.routines.find(r => r.name === '🎧 Morning listen'))"))
    ctx = a.js("aiContext()") or ""
    check("the link never goes to the AI helper (the step's words do)", "youtube.com" not in ctx and "Find a 20-minute workout video" in ctx, ctx[:300])
    a.close()


def test_editor(b, base):
    print("\n-- The editor: add, change and take off a link; only web addresses")
    a = T.App(b, base, at="2026-10-01T06:30:00"); T.setup(a)
    a.js("addRoutine('☀️ Morning', ['Make the bed', 'Meds', 'Coffee'], [1,2,3,4,5], '07:00'); save(); render()")
    rid = a.js("S.routines[0].id"); keep = a.js("S.routines[0].steps[1].id")
    a.js("(r) => { S.rdone[r] = { day: today(), ids: [S.routines[0].steps[1].id] }; save(); render(); }", rid)
    T.open_mini(a, "routines") if a.js("!!document.querySelector('[data-card=routines] .mini-info')") else None
    a.page.click('[data-card="routines"] [data-redit]')
    check("the editor says how to add a link", "Paste its link" in a.page.inner_text("#qaForm"))
    a.page.fill("#qaForm [name=steps]", "Make the bed\nMeds\nMorning news https://open.spotify.com/show/abc123\nhttps://www.youtube.com/watch?v=xyz\nStretch https://example.org/stretch-guide\nBad javascript:alert(1)")
    a.page.click("#qaForm > .btn:last-child")
    st = a.js("S.routines[0].steps")
    check("6 steps saved", len(st) == 6, st)
    check("the tick on an unchanged step is kept", a.js(f"rDone(S.routines[0]).includes('{keep}')"))
    check("a link at the end of a line becomes the step's link", st[2]["text"] == "Morning news" and st[2].get("url") == "https://open.spotify.com/show/abc123", st[2])
    check("a line that is only a link gets a name (Video)", st[3]["text"] == "Video" and st[3].get("url") == "https://www.youtube.com/watch?v=xyz", st[3])
    check("any web page works", st[4]["text"] == "Stretch" and st[4].get("url") == "https://example.org/stretch-guide", st[4])
    check("a javascript: address stays plain words, no link", "url" not in st[5] and "javascript" in st[5]["text"], st[5])
    a.js(f"ROUTINE_OPEN = '{rid}'; render()")
    L = a.js(LINKS, '[data-card="routines"] .routine.open')
    kinds = {x["step"]: x["text"] for x in L}
    check("Spotify says Listen, YouTube Watch, a web page Open", any("Listen" in v for k, v in kinds.items() if "Morning news" in k)
          and any("Watch" in v for k, v in kinds.items() if "Video" in k) and any("Open" in v for k, v in kinds.items() if "Stretch" in k), kinds)
    check("no button on a step without a link", len(L) == 3, L)
    # the editor shows words + link, and taking the link off works
    a.page.click('[data-card="routines"] [data-redit]')
    v = a.page.input_value("#qaForm [name=steps]")
    check("the editor shows words + link on the line", "Morning news https://open.spotify.com/show/abc123" in v, v)
    a.page.fill("#qaForm [name=steps]", v.replace(" https://open.spotify.com/show/abc123", "").replace("https://example.org/stretch-guide", "https://example.org/new-guide"))
    a.page.click("#qaForm > .btn:last-child")
    st2 = a.js("S.routines[0].steps")
    check("taking the link off a line takes it off the step", st2[2]["text"] == "Morning news" and "url" not in st2[2], st2[2])
    check("changing a link keeps the step, new address", st2[4]["text"] == "Stretch" and st2[4].get("url") == "https://example.org/new-guide" and st2[4]["id"] == st[4]["id"], st2[4])
    # a bad link already saved (an old backup, a hand-edited phone) is dropped on load
    a.js("""() => { const s = JSON.parse(localStorage.getItem(STORE)); s.routines[0].steps[0].url = 'javascript:alert(1)'; localStorage.setItem(STORE, JSON.stringify(s)); }""")
    a.page.reload(); a.page.wait_for_function("typeof render === 'function' && document.querySelector('#hero .greet')")
    check("a saved non-web link is dropped when the phone loads", a.js("!('url' in S.routines[0].steps[0])") and a.js("S.routines[0].steps[4].url") == "https://example.org/new-guide")
    a.close()


def test_new_look_and_small(b, base):
    print("\n-- The new look and a 320 px phone")
    a = T.App(b, base, at="2026-10-01T06:30:00", look=None); T.setup(a)
    a.js("addRoutine('🏃 Workout', ['Fill water bottle', ['Find a 20-minute workout video', 'https://www.youtube.com/results?search_query=20+minute+workout']], [], null); save()")
    a.js("ROUTINE_OPEN = S.routines[0].id; render()")
    check("this phone is on the new look", a.js("typeof dtOn === 'function' && dtOn()"))
    a.js("shellGo('tasks')"); a.page.click('.dt-seg [data-dtseg="tasks:routines"]'); a.page.wait_for_timeout(150)
    a.js("ROUTINE_OPEN = S.routines[0].id; render()"); a.page.wait_for_timeout(100)
    L = a.js(LINKS, '[data-card="routines"]')
    check("the new look's Tasks -> Routines shows the link button", len(L) == 1 and "Watch" in L[0]["text"], L)
    a.close()
    a = T.App(b, base, at="2026-10-01T06:30:00", width=320, height=640); T.setup(a)
    a.js("addRoutine('🏃 Workout', ['Fill water bottle', ['Find a 20-minute workout video with a long name', 'https://www.youtube.com/results?search_query=20+minute+workout']], [], null); save()")
    a.js("ROUTINE_OPEN = S.routines[0].id; render()"); a.card("routines")
    w = a.js("(() => { const l = document.querySelector('a.r-link'); if (!l) return null; const r = l.getBoundingClientRect(); return { right: r.right, w: innerWidth, sw: document.documentElement.scrollWidth, h: r.height }; })()")
    check("on a 320 px phone the button is there and fits, nothing sideways", bool(w) and w["right"] <= w["w"] and w["sw"] <= w["w"] + 1 and w["h"] >= 30, w)
    a.close()


def main():
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for t in (test_presets_and_open, test_editor, test_new_look_and_small):
            try: t(b, base)
            except Exception as e: check(f"{t.__name__} ran to the end", False, repr(e)[:400])
        b.close()
    srv.shutdown()
    real = [e for e in T.ERRORS if "ERR_INTERNET_DISCONNECTED" not in e and "Failed to load resource" not in e]
    check("no page / console errors", not real, "\n        " + "\n        ".join(real[:10]))
    print(f"\n{OK} passed, {FAIL} failed")
    return 1 if FAIL else 0


if __name__ == "__main__":
    sys.exit(main())
