"""SAVE AS: test_two_windows.py - LOCATION: C:/MarvelApps/dayhub/tests
12/16: the installed app and a browser tab of the same Hub keep their things in one place. Every save writes everything, so the window opened first used to
write its old copy over what was just typed in the other one. Also: a save that didn't work (the phone is full) now says so.
python tests/test_two_windows.py   (pictures: SHOTS=<folder>)
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T, test_marvelbar as M
from playwright.sync_api import sync_playwright
OK = FAIL = 0; SHOTS = os.environ.get("SHOTS", "")
def check(what, ok, got=""):
    global OK, FAIL
    OK, FAIL = OK + bool(ok), FAIL + (not ok); print(f"  {'PASS' if ok else 'FAIL'}  {what}" + ("" if ok else f"  {str(got)[:500]}"), flush=True)
MERGE = r"""() => { const m = (b, x, y) => JSON.stringify(merge3(b, x, y)), R = {};
  R.both = m({ l: [{ id: "a", t: 1 }] }, { l: [{ id: "a", t: 1 }, { id: "b", t: 2 }] }, { l: [{ id: "a", t: 1 }, { id: "c", t: 3 }] });
  R.del = m({ l: [{ id: "a" }, { id: "b" }] }, { l: [{ id: "a" }] }, { l: [{ id: "a" }, { id: "b" }, { id: "c" }] });
  R.delhis = m({ l: [{ id: "a" }, { id: "b" }] }, { l: [{ id: "a" }, { id: "b" }, { id: "c" }] }, { l: [{ id: "b" }] });
  R.delchg = m({ l: [{ id: "a", t: 1 }] }, { l: [{ id: "a", t: 2 }] }, { l: [] });
  R.field = m({ l: [{ id: "a", t: 1, n: 1 }] }, { l: [{ id: "a", t: 2, n: 1 }] }, { l: [{ id: "a", t: 1, n: 5 }] });
  R.clash = m({ n: "x" }, { n: "mine" }, { n: "his" });
  R.prim = m(["a", "b"], ["a", "b", "c"], ["b", "d"]);
  R.key = m({ a: 1, b: 2 }, { a: 1 }, { a: 1, b: 2, c: 3 });
  R.mixed = m([1, { x: 1 }], [1, { x: 2 }], [1, { x: 3 }]);
  R.dupe = m([{ id: "a" }], [{ id: "a" }, { id: "a" }], [{ id: "a", t: 9 }]);
  R.proto = m({}, JSON.parse('{"__proto__":{"bad":1},"z":1}'), { y: 1 }) + ({}).bad;
  R.same = m({ a: 1 }, { a: 1 }, { a: 1 });
  const keep = { id: "a", t: 1 }, S0 = { l: [keep, { id: "b" }], o: { p: 1 }, gone: 1 }; graft(S0, { l: [{ id: "c" }, { id: "a", t: 7 }], o: { p: 2 }, n: 1 });
  R.graft = JSON.stringify(S0) + (S0.l[1] === keep); return R; }"""
def second(a, look=None):
    """The same app again, in another window of the same phone."""
    p = a.ctx.new_page(); p.on("pageerror", lambda e: M.errors.append(f"second window: {e}")); p.clock.install(time="2026-10-01T08:00:00-05:00")
    p.goto(a.page.url); p.wait_for_function("typeof render === 'function' && document.querySelector('#hero .greet') && window.__marvelBar === true")
    if p.evaluate("typeof briefOpen === 'function' && briefOpen()"): p.click('[data-brief="go"]')
    p.wait_for_timeout(150); return p
ADD = "t => { S.notes = S.notes || []; S.notes.unshift({ id: 'w' + t.replace(/\\W/g, ''), text: t, at: '2026-10-01T08:00:00' }); save(); }"
NOTES = "() => (S.notes || []).map(n => n.text).filter(t => /^two /.test(t)).sort().join('|')"
DISK = "() => (JSON.parse(localStorage.getItem(STORE)).notes || []).map(n => n.text).filter(t => /^two /.test(t)).sort().join('|')"
def main():
    srv, base = T.serve()
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        a = M.app(b, base, "dayhub"); R = a.js(MERGE)
        for k, want, say in (("both", '{"l":[{"id":"a","t":1},{"id":"b","t":2},{"id":"c","t":3}]}', "one new thing in each window: both stay"),
                             ("del", '{"l":[{"id":"a"},{"id":"c"}]}', "taken off here stays off"), ("delhis", '{"l":[{"id":"b"},{"id":"c"}]}', "taken off in the other window stays off"),
                             ("delchg", '{"l":[{"id":"a","t":2}]}', "changed here while the other took it off: it stays"), ("field", '{"l":[{"id":"a","t":2,"n":5}]}', "two different parts of one entry: both kept"),
                             ("clash", '{"n":"mine"}', "the very same thing: the one that saves last wins"), ("prim", '["b","d","c"]', "plain lists join"), ("key", '{"a":1,"c":3}', "a setting taken off stays off"),
                             ("mixed", '[1,{"x":2}]', "a list without names for its entries: the last save, whole"), ("dupe", '[{"id":"a"},{"id":"a"}]', "doubled entries are left as they are"),
                             ("proto", '{"y":1,"z":1}undefined', "odd names can't get in"), ("same", '{"a":1}', "nothing changed"), ("graft", '{"l":[{"id":"c"},{"id":"a","t":7}],"o":{"p":2},"n":1}true', "an open form keeps hold of its entry")):
            check(say, R[k] == want if k != "both" else sorted(R[k]) == sorted(want), R[k])
        a.ctx.close()
        for hid in M.HUBS:
            a = M.app(b, base, hid); p = second(a); errs = len(M.errors)
            p.evaluate(ADD, "two B"); a.page.wait_for_timeout(120)
            check(f"{hid}: what the second window saved is in the first", a.js(f"({NOTES})()") == "two B", a.js(f"({NOTES})()"))
            a.js("t => (%s)(t)" % ADD, "two A"); p.wait_for_timeout(120)
            got = (a.js(f"({DISK})()"), a.js(f"({NOTES})()"), p.evaluate(NOTES)); check(f"{hid}: both windows' things are kept", set(got) == {"two A|two B"}, got)
            n = a.js("() => new Promise(r => { let n = 0; const f = () => n++; window.addEventListener('storage', f); setTimeout(() => { window.removeEventListener('storage', f); r(n); }, 700); })")
            check(f"{hid}: the two windows don't keep answering each other", n == 0, n); check(f"{hid}: no error", len(M.errors) == errs, M.errors[errs:])
            a.ctx.close()
        # both save before either has heard of the other (the message comes later than the tap)
        a = M.app(b, base, "dayhub"); p = second(a)
        raw = a.js("localStorage.getItem(STORE)"); a.js("t => (%s)(t)" % ADD, "two A"); mine = a.js("localStorage.getItem(STORE)")
        p.evaluate("r => { const j = JSON.parse(r); S = normalize(j); SAVED_RAW = r; }", raw); p.evaluate(ADD, "two B"); a.page.wait_for_timeout(150)
        check("saved at the same moment: both kept", a.js(f"({DISK})()") == "two A|two B" and a.js(f"({NOTES})()") == "two A|two B", (a.js(f"({DISK})()"), a.js(f"({NOTES})()")))
        # someone is typing here: what they typed stays
        a.js("() => { const i = document.createElement('input'); i.id = 'typing'; document.getElementById('cards').prepend(i); i.focus(); }"); a.page.keyboard.type("half a wo")
        p.evaluate(ADD, "two C"); a.page.wait_for_timeout(150)
        check("the other window saves while someone types: the box and its words stay", a.js("(document.getElementById('typing') || {}).value") == "half a wo" and "two C" in a.js(f"({NOTES})()"), a.js(f"({NOTES})()"))
        # take one off here, with its Undo: the other window's save may not bring it back, and an old Undo may not wipe the other window's things
        p.evaluate("() => { S.notes = S.notes.filter(n => n.text !== 'two A'); save(); }"); a.page.wait_for_timeout(120); a.js("() => { S.notes[0].text += ' '; S.notes[0].text = S.notes[0].text.trim(); save(); }")
        check("taken off in one window, it doesn't come back from the other", a.js(f"({DISK})()") == "two B|two C", a.js(f"({DISK})()"))
        a.js("() => { document.activeElement.blur(); snap(); S.notes = []; save(); toast('Removed', true); }"); p.evaluate("() => { S.city = 'Conway'; save(); }"); a.page.wait_for_timeout(120)
        check("an old Undo goes away once the other window saved", a.js("UNDO === null && !document.getElementById('toast').classList.contains('show')"))
        # erase in one = erased in the other too
        p.evaluate(ADD, "two D"); a.page.wait_for_timeout(100); a.js("() => { S = blank(); SAVED_RAW = null; saveLocal(); render(); }"); p.wait_for_timeout(150); p.evaluate("() => save()")
        check("Erase in one window isn't undone by the other", a.js(f"({DISK})()") == "" and p.evaluate(NOTES) == "", a.js(f"({DISK})()"))
        # what is there can't be read: no crash, this copy replaces it
        a.js("() => { localStorage.setItem(STORE, '{broken'); }"); a.js("t => (%s)(t)" % ADD, "two E"); check("a save that can't be read is replaced by this copy, no crash", a.js(f"({DISK})()") == "two E")
        a.ctx.close()
        # a brand-new phone, two windows before anything is typed
        a = M.app(b, base, "dayhub", seed=False); p = second(a); p.evaluate(ADD, "two B"); a.page.wait_for_timeout(100); a.js("t => (%s)(t)" % ADD, "two A")
        check("a brand-new phone: both windows' things are kept", a.js(f"({DISK})()") == "two A|two B", a.js(f"({DISK})()")); a.ctx.close()
        # the phone is full
        for size, w in (("", 390), ("max", 360)):
            a = M.app(b, base, "dayhub", width=w, height=740)
            a.js("() => { const real = Storage.prototype.setItem; window.__real = real; Storage.prototype.setItem = function (k, v) { if (k === STORE && window.__full) throw new DOMException('full', 'QuotaExceededError'); return real.call(this, k, v); }; window.__full = true; }")
            if size: a.js("() => { localStorage.setItem(TEXT_KEY, 'max'); textSizeApply(); }")
            a.js("t => (%s)(t)" % ADD, "two full"); t = a.js("(document.getElementById('saveLost') || {}).innerText || ''")
            check(f"the phone is full ({w}): it says so, with Save a copy and Try again", "isn't saved" in t and "Save a copy" in t and "Try again" in t, t)
            r = a.js("[...document.querySelectorAll('#saveLost button')].map(x => { const r = x.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.height), document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === x]; })")
            check(f"...its buttons are on the screen and can be tapped ({w})", len(r) == 3 and all(x[0] >= 0 and x[1] <= w and x[2] >= 44 and x[3] for x in r), r)
            if SHOTS: os.makedirs(SHOTS, exist_ok=True); a.page.screenshot(path=os.path.join(SHOTS, f"save_lost_{w}.png"))
            a.page.click("#saveLost button:nth-of-type(2)"); check("...Try again while still full: it stays", a.js("!!document.getElementById('saveLost')"))
            a.js("window.__full = false"); a.page.click("#saveLost button:nth-of-type(2)"); check("...room again: saved, and the message goes", a.js("!document.getElementById('saveLost')") and "two full" in a.js(f"({DISK})()"), a.js(f"({DISK})()"))
            a.js("window.__full = true; save()"); a.page.click("#saveLost [aria-label=Close]"); a.js("save()"); check("...closed: it doesn't come straight back", a.js("!document.getElementById('saveLost')"))
            a.ctx.close()
        check("no errors", not [e for e in M.errors if "QuotaExceeded" not in e], M.errors[:5])
        b.close()
    print(f"\n{OK} passed, {FAIL} failed"); return 1 if FAIL else 0
if __name__ == "__main__": sys.exit(main())
