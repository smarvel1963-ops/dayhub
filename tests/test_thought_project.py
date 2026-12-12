"""
SAVE AS: test_thought_project.py   LOCATION: C:/MarvelApps/dayhub/tests/test_thought_project.py

A THOUGHT BECOMES A PROJECT, engine 2.01 (AI Projects adec9680). In the 💡 Ask sheet: type or say a thought, the AI helper
(relay task "xproject", relay v32) answers with a name and steps, the person changes or takes out steps, and only a tap saves it.
What this proves:
- The box shows only where the AI helper is on (the same rule as Ask); without it, nothing new appears.
- Until the relay has the task (the fake relay answers "unknown task"), it says kindly that it arrives with the next AI update,
  and nothing is saved. A network failure says "No connection right now".
- The phone sends only the thought (task xproject, "THOUGHT: ..."), and trusts only what makes sense: words only, at most 10
  steps, empty steps dropped, a "when" kept only when it is a real date from today on.
- Nothing is saved until a tap. A changed step, a changed name and a step taken out (✕) are what gets saved.
- Day Hub: Save as a list (a new list, picked), Save as to-dos (each step a to-do, the project's name after it, its By day when
  the step had a date), Save as a note. Start over clears it. An answer with no steps says so.
- Family Hub: Add to the to-do board (an adult's phone only; a kid's phone doesn't get the button), and a note - no list or
  to-do buttons (Family Hub has its own). Money Hub: list + to-dos.
- 320 px: nothing sideways. No page errors.
Drives the real app with the main suite's helpers (fake network, frozen clock Thu 2026-10-01 8 AM Chicago; Family Hub
Thu 2026-11-12 2 PM).

RUN:   python tests/test_thought_project.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
import test_family_v2 as FV
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}", flush=True)
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}", flush=True)

PASS = "test-only-passphrase-x7"
PLAN = {"name": "Garage clean-out", "steps": [
    {"step": "Empty the shelves onto the driveway", "when": ""},
    {"step": "Sort into keep, sell and toss", "when": ""},
    {"step": "", "when": ""},
    {"step": "List the sell pile online", "when": "2026-10-20"},
    {"step": "Take the toss pile to the dump", "when": "2020-01-01"},
    {"step": "Sweep the floor", "when": "next week"}], "note": "Do it on a dry day."}


def answer(a, text):
    """The relay answers xproject with `text` (None = fall through to the main suite's fake, which says unknown task)."""
    a.page.unroute("https://script.google.com/**")
    if text is None: return
    def h(r):
        body = json.loads(r.request.post_data or "{}")
        if body.get("task") != "xproject": return r.fallback()
        a.ctx._xp = getattr(a.ctx, "_xp", []) + [body]
        if text == "DOWN": return r.abort()
        return r.fulfill(json={"text": text})
    a.page.route("https://script.google.com/**", h)


def ask(a, thought):
    a.page.wait_for_timeout(120)                           # showAsk puts the cursor in its own box after 60 ms: typed before that, the words land there
    a.page.fill("#askSheet [data-bxproj] textarea", thought)
    a.page.click("#askSheet [data-bxproj] button:not([data-bxprojmic])")
    a.page.wait_for_function("!BX_PROJ || !BX_PROJ.busy"); a.page.wait_for_timeout(100)


def out(a): return a.page.inner_text("#bxProjOut")


def test_day_hub(b, base):
    print("\n-- Day Hub: only with the AI helper on; the kind 'not yet'; the preview; list, to-dos, note")
    a = T.App(b, base); T.setup(a)
    a.js("showAsk()")
    check("no AI helper: no project box in the Ask sheet", a.js("!document.querySelector('#askSheet .bx-proj')"))
    a.js(f"localStorage.setItem('dayhub.aipass', '{PASS}'); showAsk()")
    check("AI helper on: the 💭 box is there, under Ask", a.js("!!document.querySelector('#askSheet .bx-proj textarea')") and "Turn a thought into a project" in a.page.inner_text("#askSheet"))
    n0 = a.js("[S.lists.length, S.todos.length, S.notes.length]")
    answer(a, None)
    ask(a, "clean out the garage before Thanksgiving and sell what we don't need")
    sent = [x for x in getattr(a.ctx, "_relay", []) if x.get("task") == "xproject"]
    check("it sends only the thought (task xproject)", len(sent) == 1 and sent[0].get("input") == "THOUGHT: clean out the garage before Thanksgiving and sell what we don't need", sent[-1:])
    check("before the relay has it: 'arrives with the next AI update', nothing saved", "arrives with the next AI update" in out(a)
          and a.js("[S.lists.length, S.todos.length, S.notes.length]") == n0, out(a))
    check("the thought stays in the box to try again", a.js("document.querySelector('#askSheet [data-bxproj] textarea').value").startswith("clean out the garage"))
    answer(a, "DOWN"); ask(a, "clean out the garage")
    check("no connection: says so", "No connection right now" in out(a), out(a))

    answer(a, "Here's a plan: " + json.dumps(PLAN))
    ask(a, "clean out the garage before Thanksgiving")
    steps = a.js("[...document.querySelectorAll('#askSheet [data-bxprojstep]')].map(i => i.value)")
    check("the preview: its name, 5 steps (the empty one dropped)", a.js("document.querySelector('#askSheet [data-bxprojname]').value") == "Garage clean-out"
          and steps == ["Empty the shelves onto the driveway", "Sort into keep, sell and toss", "List the sell pile online", "Take the toss pile to the dump", "Sweep the floor"], steps)
    whens = a.js("BX_PROJ.steps.map(s => s.when)")
    check("a 'when' only when it's a real date from today on (2020 and 'next week' dropped)", whens == ["", "", "2026-10-20", "", ""], whens)
    check("the date shows beside its step; the AI's note shows", "Oct 20" in out(a) and "Do it on a dry day." in out(a), out(a))
    check("Day Hub offers a list, to-dos and a note", all(a.js(f"!!document.querySelector('#askSheet [data-bxprojsave=\"{k}\"]')") for k in ("list", "todos", "note"))
          and a.js("!document.querySelector('#askSheet [data-bxprojsave=\"board\"]')"))
    check("nothing is saved until a tap", a.js("[S.lists.length, S.todos.length, S.notes.length]") == n0)
    a.page.fill("#askSheet [data-bxprojstep='0']", "Empty every shelf")
    a.page.fill("#askSheet [data-bxprojname]", "Garage day")
    a.page.click("#askSheet [data-bxprojdel='4']"); a.page.wait_for_timeout(100)
    check("✕ takes out a step and keeps the changes typed so far", a.js("[...document.querySelectorAll('#askSheet [data-bxprojstep]')].map(i => i.value)")
          == ["Empty every shelf", "Sort into keep, sell and toss", "List the sell pile online", "Take the toss pile to the dump"]
          and a.js("document.querySelector('#askSheet [data-bxprojname]').value") == "Garage day")
    a.page.click("#askSheet [data-bxprojsave='list']"); a.page.wait_for_timeout(150)
    L = a.js("S.lists.find(l => l.name === 'Garage day')")
    check("Save as a list: a new list with the 4 steps, picked", L is not None and [i["text"] for i in L["items"]] ==
          ["Empty every shelf", "Sort into keep, sell and toss", "List the sell pile online - by " + a.js("prettyDate('2026-10-20')"), "Take the toss pile to the dump"]
          and a.js("S.listSel") == L["id"] and not any(i["done"] for i in L["items"]), L)
    check("a toast says so, and the box starts fresh", "saved as a list" in a.page.inner_text("#toast") and a.js("BX_PROJ === null")
          and a.js("!document.querySelector('#askSheet [data-bxprojstep]')"))
    check("it's in the store (saved)", any(l.get("name") == "Garage day" for l in a.js("JSON.parse(localStorage.getItem(STORE)).lists")))

    ask(a, "clean out the garage")
    a.page.click("#askSheet [data-bxprojsave='todos']"); a.page.wait_for_timeout(150)
    td = a.js("S.todos.filter(t => /\\(Garage clean-out\\)$/.test(t.title)).map(t => [t.title, t.due || '', t.rep, t.done])")
    check("Save as to-dos: each step a to-do with the project's name; the dated one has its By day", len(td) == 5
          and td[2] == ["List the sell pile online (Garage clean-out)", "2026-10-20", "none", False] and all(t[1] == "" for i, t in enumerate(td) if i != 2), td)

    ask(a, "clean out the garage")
    a.page.click("#askSheet [data-bxprojsave='note']"); a.page.wait_for_timeout(150)
    nt = a.js("S.notes.length && S.notes[S.notes.length - 1].text")
    check("Save as a note: the name, then the numbered steps", nt and nt.startswith("Garage clean-out\n1. Empty the shelves onto the driveway\n2. Sort") and "3. List the sell pile online - by" in nt, nt)

    ask(a, "clean out the garage")
    a.page.click("#askSheet [data-bxprojno]"); a.page.wait_for_timeout(100)
    check("Start over: the preview goes, nothing saved", a.js("BX_PROJ === null") and a.js("!document.querySelector('#askSheet [data-bxprojstep]')"))
    ask(a, "x")
    for _ in range(5):
        a.page.click("#askSheet [data-bxprojdel='0']"); a.page.wait_for_timeout(60)
    check("take out every step: back to the empty box, the thought kept", a.js("!document.querySelector('#askSheet [data-bxprojstep]')") and a.js("BX_PROJ && BX_PROJ.thought") == "x")
    answer(a, "Sorry, I can't help with that.")
    ask(a, "hmm")
    check("an answer with no steps: 'say a little more'", "say a little more" in out(a), out(a))
    big = {"name": "N" * 200, "steps": [{"step": f"Step {i}", "when": ""} for i in range(25)]}
    answer(a, json.dumps(big)); ask(a, "a big one")
    check("at most 10 steps; a long name is cut to 60", a.js("BX_PROJ.steps.length") == 10 and len(a.js("BX_PROJ.name")) == 60)
    a.page.set_viewport_size({"width": 320, "height": 700}); a.page.wait_for_timeout(150)
    check("320 px: nothing sideways in the Ask sheet", a.js("[...document.querySelectorAll('#askSheet .sheet-body')].every(b => b.scrollWidth <= b.clientWidth + 1) && document.documentElement.scrollWidth <= innerWidth + 1"))
    a.close()


def test_family_money(b, base):
    print("\n-- Family Hub: the to-do board (adults); Money Hub: list + to-dos")
    a = FV.fam(b, base)
    a.js(f"localStorage.setItem(AI_KEY, '{PASS}'); showAsk()")
    has = a.js("!!document.querySelector('#askSheet .bx-proj')")
    if not has:
        check("Family Hub: the AI helper is on for this test", False, a.js("AI_KEY"))
        a.close(); return
    PF = json.loads(json.dumps(PLAN)); PF["steps"][3]["when"] = "2026-11-20"      # Family Hub's clock is Nov 12
    answer(a, json.dumps(PF)); ask(a, "plan the family reunion")
    check("Family Hub (an adult): the to-do board and a note - no list / to-do buttons", a.js("!!document.querySelector('#askSheet [data-bxprojsave=\"board\"]')")
          and a.js("!!document.querySelector('#askSheet [data-bxprojsave=\"note\"]')")
          and a.js("!document.querySelector('#askSheet [data-bxprojsave=\"list\"], #askSheet [data-bxprojsave=\"todos\"]')"))
    n0 = a.js("fh().todos.length")
    a.page.click("#askSheet [data-bxprojsave='board']"); a.page.wait_for_timeout(150)
    J = a.js("fh().todos.slice(" + str(n0) + ").map(t => [t.title, t.due, t.st, t.who, t.by === fhMe().id])")
    check("Add to the to-do board: 5 jobs, open, nobody picked, the dated one due that day, by me", len(J) == 5 and all(j[2] == "todo" and j[3] == "" and j[4] for j in J)
          and J[2][:2] == ["List the sell pile online", "2026-11-20"] and "on the to-do board" in a.page.inner_text("#toast"), J)
    kid = a.js("(fh().members.find(m => m.role === 'child') || {}).id")
    if kid:
        FV.use(a, kid); a.js("showAsk()"); ask(a, "plan the family reunion")
        check("a kid's phone: no to-do board button (adults add jobs), a note still", a.js("!document.querySelector('#askSheet [data-bxprojsave=\"board\"]')")
              and a.js("!!document.querySelector('#askSheet [data-bxprojsave=\"note\"]')"))
    a.close()

    a = T.App(b, base, path=T.MONEYP)
    a.js(f"localStorage.setItem(AI_KEY, '{PASS}'); showAsk()")
    answer(a, json.dumps(PLAN)); ask(a, "pay off the credit card by spring")
    check("Money Hub: a list and to-dos (and a note), no board", all(a.js(f"!!document.querySelector('#askSheet [data-bxprojsave=\"{k}\"]')") for k in ("list", "todos", "note"))
          and a.js("!document.querySelector('#askSheet [data-bxprojsave=\"board\"]')"))
    a.close()


def main():
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for t in (test_day_hub, test_family_money):
            try: t(b, base)
            except Exception as e: check(f"{t.__name__} ran to the end", False, repr(e)[:400])
        b.close()
    srv.shutdown()
    real = [e for e in T.ERRORS if "ERR_INTERNET_DISCONNECTED" not in e and "Failed to load resource" not in e and "ERR_FAILED" not in e]
    check("no page / console errors", not real, "\n        " + "\n        ".join(real[:10]))
    print(f"\n{OK} passed, {FAIL} failed")
    return 1 if FAIL else 0


if __name__ == "__main__":
    sys.exit(main())
