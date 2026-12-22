"""
SAVE AS: test_jobtrash.py   LOCATION: C:/MarvelApps/dayhub/tests/test_jobtrash.py

JOB HUB, THE TRASH CAN BESIDE THE HEART (12/22, job.js jhRowHtml + jobtiles.css). Scott 12/22: "On job hub where you list jobs that fit you
you have heart it also need trash can. Heart means send resume or go fill out one for that job. Trash can mean no and load next offer".
Made-up jobs on a phone-size screen (test_job.py's list); nothing leaves this PC. Checks:
 1 Home: every job row has the heart and the trash can; the trash can hides that job, the next match moves up, Undo brings it back,
   and a hidden job stays hidden when the app is opened again.
 2 Job Radar: the list stays as long, the next job comes in at the end, the count goes down by one; More -> Show Hidden Jobs brings it back.
 3 The heart is as it was: it saves the job and opens its Application Kit, and sends nothing by itself (Scott 12/22: "Open and check").
   The kit's new "Read my resume over first" opens the whole resume, and Back returns to the kit to send it.
 4 Jobs in the pipeline: Saved goes in one tap (with Undo); Applied or later asks for a second tap first.
 5 The job's own page: "Not for me" has the trash can too, and now shows Undo.
 6 Phone sizes and Big / Biggest text: the heart and the trash can sit clear of each other and of the words; nothing goes sideways.

RUN:   python tests/test_jobtrash.py        (from C:/MarvelApps/dayhub, with jobhub beside it)   Exit 0 = all passed.
       python tests/test_jobtrash.py 2 4    only those parts      SHOTS=<folder> also saves pictures of the rows there.
"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
import test_job as J
from test_jobplan import CV                                                       # the made-up resume (Sam Rivers)
from playwright.sync_api import sync_playwright
try: sys.stdout.reconfigure(encoding="utf-8")
except Exception: pass

OK = FAIL = 0
SHOTS = os.environ.get("SHOTS", "")
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}", flush=True)
    else: FAIL += 1; print(f"  FAIL  {name}  {str(extra)[:900]}", flush=True)

def toast(a): return a.js("document.getElementById('toast').innerText")
def undo_on(a): return a.js("!!document.querySelector('#toast.show [data-undo]')")
def home_ids(a): return a.js("[...document.querySelectorAll('#cards .jh-home .jh-rw [data-jhjob]')].map(e => e.dataset.jhjob)")
def sheet_ids(a): return a.js("[...document.querySelectorAll('#jhSheet .jh-rw [data-jhjob]')].map(e => e.dataset.jhjob)")
def hidden(a): return a.js("jh().hide")
def saved(a, id_): return a.js("id => (jh().jobs[id] || {}).st || ''", id_)
def tap(a, sel): a.page.click(sel); a.page.wait_for_timeout(250)
def undo(a): tap(a, "#toast [data-undo]")
def radar(a): a.js("jhClick({ jhtab: 'radar', jhroot: '1' })"); a.page.wait_for_timeout(250)
def shut(a): a.js("JH_OPEN && hideJh(true); render()"); a.page.wait_for_timeout(200)
def num(t): m = re.search(r"[\d,]+", t or ""); return int(m.group(0).replace(",", "")) if m else -1
def shot(a, name, sel=None):
    if not SHOTS: return
    os.makedirs(SHOTS, exist_ok=True)
    if sel: a.js("s => { const e = [...document.querySelectorAll(s)].filter(x => x.offsetParent !== null).pop(); if (e) e.scrollIntoView({ block: 'center' }); }", sel)
    a.js("(() => { const t = document.getElementById('toast'); if (t) t.classList.remove('show'); })()"); a.page.wait_for_timeout(300)
    a.page.screenshot(path=os.path.join(SHOTS, name + ".png"))

# The heart and the trash can: clear of each other, inside the row, clear of the title, company, town, pay and match, big enough to tap.
# where = '#cards' (Home) or '#jhSheet' (Job Radar). The first row gets a long title, company and pay first (as test_job's ROWFIT does).
FIT = """where => { const o = [], R = e => e.getBoundingClientRect(), hit = (p, q) => p.left < q.right - 1 && p.right > q.left + 1 && p.top < q.bottom - 1 && p.bottom > q.top + 1;
  const rows = [...document.querySelectorAll(where + ' .jh-rw')].filter(w => w.offsetParent !== null); if (!rows.length) return ['no job rows'];
  const f = rows[0]; f.querySelector('.grow > b').textContent = 'Staff Product Manager, AI Infrastructure (Fleet Management)'; f.querySelector('.grow > small').textContent = 'Together AI';
  f.querySelector('.jh-pay').textContent = '$260K \\u2013 $300K';
  for (const w of rows) { const h = R(w.querySelector('.jh-heart')), t = R(w.querySelector('.jh-trash')), r = R(w.querySelector('.jh-row'));
    if (hit(h, t)) o.push('heart and trash can overlap');
    if (t.bottom > r.bottom + 1 || t.right > r.right + 1 || t.top < r.top - 1 || h.top < r.top - 1 || h.right > r.right + 1) o.push('a button sticks out of its row');
    if (t.width < 35 || t.height < 35) o.push('trash can too small: ' + Math.round(t.width) + 'x' + Math.round(t.height));
    for (const e of w.querySelectorAll('.grow > b, .grow > small, .jh-pay, .jh-pill')) { const q = R(e); if (q.width && (hit(q, h) || hit(q, t))) o.push('a button covers ' + e.textContent.slice(0, 24)); } }
  if (document.documentElement.scrollWidth > innerWidth + 1) o.push('sideways'); return o; }"""


def part1(b, base):
    print("\n[1. Home: the trash can on Top Job Matches]")
    a = J.phone(b, base); all0 = a.js("jhMatches(0, true).map(j => j.id)")
    check("there are at least 4 matching jobs to test with", len(all0) >= 4, all0)
    check("Home shows the top 3 matches", home_ids(a) == all0[:3], [home_ids(a), all0])
    rows = a.js("[...document.querySelectorAll('#cards .jh-home .jh-rw')].map(r => { const t = r.querySelector('button[data-jhtrash]'); return [!!r.querySelector('button[data-jhheart]'), !!t, t ? t.getAttribute('aria-label') : '', t ? t.querySelector('svg') !== null : false]; })")
    check("every row has the heart and the trash can; the trash can is a real button that says what it does", rows and all(h and t and "Not for me" in l and s for h, t, l, s in rows), rows)
    shot(a, "01_home_rows", "#cards .jh-home .jh-rw")
    tap(a, f'#cards [data-jhtrash="{all0[0]}"]')
    check("the trash can hides that job, and the next match moves up into the list", home_ids(a) == all0[1:4] and all0[0] in hidden(a), [home_ids(a), all0])
    check("it says so, with Undo", "next job moves up" in toast(a) and undo_on(a), toast(a))
    check("nothing went into the pipeline", a.js("Object.keys(jh().jobs).length") == 0)
    undo(a)
    check("Undo brings it back, first again", home_ids(a) == all0[:3] and all0[0] not in hidden(a), [home_ids(a), hidden(a)])
    tap(a, f'#cards [data-jhtrash="{all0[1]}"]'); a.page.reload(); a.page.wait_for_selector("#cards .jh-home .jh-rw"); a.page.wait_for_timeout(300)
    check("a job thrown away stays hidden when the app is opened again", all0[1] not in home_ids(a) and all0[1] in hidden(a), home_ids(a))
    a.close()


def part2(b, base):
    print("\n[2. Job Radar: the next job comes in at the end]")
    a = J.phone(b, base); radar(a); all0 = a.js("jhMatches().map(j => j.id)")
    a.js("JH_N = 2; showJh()"); a.page.wait_for_timeout(200)                 # the list made 2 long, so a next job is waiting (it is 30 long)
    check("Job Radar shows the first 2", sheet_ids(a) == all0[:2] and len(all0) >= 3, [sheet_ids(a), all0])
    res0 = a.js("(document.querySelector('#jhSheet .jh-res') || {}).innerText || ''")
    shot(a, "02_radar_rows", "#jhSheet .jh-rw")
    tap(a, f'#jhSheet [data-jhtrash="{all0[0]}"]')
    check("the job goes, the list stays 2 long, and the next job comes in at the end", sheet_ids(a) == all0[1:3], [sheet_ids(a), all0])
    res1 = a.js("(document.querySelector('#jhSheet .jh-res') || {}).innerText || ''")
    check("the count of results goes down by one", num(res1) == num(res0) - 1, [res0, res1])
    check("Job Radar stays open (the trash can doesn't jump to another page)", a.js("JH_OPEN && JH_TAB") == "radar")
    check("it says so, with Undo", "next job moves up" in toast(a) and undo_on(a), toast(a))
    a.js("jhClick({ jhtab: 'more', jhroot: '1' })"); a.page.wait_for_timeout(200)
    check("More -> Show Hidden Jobs counts it", "1 job you hid" in J.pane(a), J.pane(a)[-400:])
    tap(a, "#jhSheet [data-jhunhide]"); radar(a); a.js("JH_N = 2; showJh()"); a.page.wait_for_timeout(200)
    check("Show Hidden Jobs brings it back", sheet_ids(a) == all0[:2] and not hidden(a), [sheet_ids(a), hidden(a)])
    a.close()


def part3(b, base):
    print("\n[3. The heart is as it was]")
    a = J.phone(b, base); a.js("cv => { S.jh.cv = cv; save(); render(); }", CV); a.page.wait_for_timeout(250)
    id0 = home_ids(a)[0]; url = a.page.url; n = len(a.ctx.pages)
    tap(a, f'#cards [data-jhheart="{id0}"]'); a.page.wait_for_timeout(300)
    check("♥ saves the job and opens its Application Kit (resume, cover letter, how to send it)", saved(a, id0) == "saved" and a.js("JH_OPEN && JH_TAB") == "apply" and "Application" in J.pane(a), [saved(a, id0), a.js("JH_TAB"), J.pane(a)[:200]])
    check("♥ sends nothing by itself: no new window, the app stays where it is", len(a.ctx.pages) == n and a.page.url == url, [a.page.url, len(a.ctx.pages)])
    check("♥ doesn't hide the job", id0 not in hidden(a))
    kit = a.js("document.getElementById('jhSheet').innerText")
    check("the kit has each thing to check and the ways to send it: resume, cover letter Read & Edit, Apply on the employer's site, 'Nothing is sent until you send it'",
          all(w in kit for w in ("Your Resume", "Read my resume over first", "Read & Edit", "Apply on", "Nothing is sent until you send it")), kit[:900])
    shot(a, "07_kit", "#jhSheet [data-jhtab='resume']")
    tap(a, "#jhSheet .jh-kit [data-jhtab='resume']")
    check("'Read my resume over first' opens the whole resume", a.js("JH_TAB") == "resume" and "Sam Rivers" in J.pane(a) and "Dispatch Supervisor" in J.pane(a), [a.js("JH_TAB"), J.pane(a)[:200]])
    tap(a, "#jhSheet [data-jhback]")
    check("Back goes to the kit again, to send it", a.js("JH_TAB") == "apply" and "Send It" in a.js("document.getElementById('jhSheet').innerText"), a.js("JH_TAB"))
    shut(a)
    check("the saved job's heart is gold on Home, its trash can still there", a.js(f"(() => {{ const r = document.querySelector('#cards [data-jhheart=\"{id0}\"]'); return !!r && r.classList.contains('on') && !!r.parentElement.querySelector('[data-jhtrash]'); }})()"))
    a.close()


def part4(b, base):
    print("\n[4. Jobs in the pipeline]")
    a = J.phone(b, base); id0 = home_ids(a)[0]
    a.js("id => { jhSaveJob(jhJob(id)); save(); render(); }", id0); a.page.wait_for_timeout(200)
    tap(a, f'#cards [data-jhtrash="{id0}"]')
    check("Saved: one tap takes it off the pipeline and hides it", saved(a, id0) == "" and id0 in hidden(a), [saved(a, id0), hidden(a)])
    check("it says so, with Undo", "Taken off your pipeline and hidden" in toast(a) and undo_on(a), toast(a))
    undo(a)
    check("Undo puts it back in the pipeline and on the list", saved(a, id0) == "saved" and id0 not in hidden(a) and id0 in home_ids(a), [saved(a, id0), hidden(a)])
    a.js("id => { jhSetStage(jh().jobs[id], 'applied'); save(); render(); }", id0); a.page.wait_for_timeout(200)
    tap(a, f'#cards [data-jhtrash="{id0}"]')
    lbl = a.js(f"(document.querySelector('#cards [data-jhtrash=\"{id0}\"]') || {{}}).getAttribute('aria-label')") if a.js(f"!!document.querySelector('#cards [data-jhtrash=\"{id0}\"]')") else ""
    check("Applied: the first tap only asks - nothing taken off yet", saved(a, id0) == "applied" and id0 not in hidden(a), [saved(a, id0), hidden(a)])
    check("it says why and what to do, and the trash can turns red", "Applied" in toast(a) and "again" in toast(a) and a.js(f"document.querySelector('#cards [data-jhtrash=\"{id0}\"]').classList.contains('arm')") and "Tap again" in (lbl or ""), [toast(a), lbl])
    shot(a, "03_home_asks_again", "#cards .jh-home .jh-rw")
    tap(a, f'#cards [data-jhtrash="{id0}"]')
    check("the second tap takes it off and hides it, with Undo", saved(a, id0) == "" and id0 in hidden(a) and undo_on(a), [saved(a, id0), toast(a)])
    undo(a)
    check("Undo puts it back at Applied", saved(a, id0) == "applied" and id0 not in hidden(a))
    a.close()


def part5(b, base):
    print("\n[5. The job's own page]")
    a = J.phone(b, base); id0 = home_ids(a)[0]; J.openjob(a, id0)
    check("'Not for me - hide this job' has the trash can too", a.js("(() => { const e = document.querySelector('#jhSheet [data-jhhide]'); return !!e && !!e.querySelector('svg') && /Not for me/.test(e.innerText); })()"))
    shot(a, "04_job_page", "#jhSheet [data-jhhide]")
    tap(a, "#jhSheet [data-jhhide]")
    check("it hides the job, and now offers Undo", id0 in hidden(a) and undo_on(a), [hidden(a), toast(a)])
    undo(a)
    check("Undo brings it back", id0 not in hidden(a))
    a.close()


def part6(b, base):
    print("\n[6. Phone sizes and big text]")
    for w in (360, 390, 412):
        for size in ("", "big", "max"):
            a = J.phone(J.Mobile(b), base, width=w)
            if size: a.js(f"textSizeSet('{size}')"); a.page.wait_for_timeout(350)
            how = f"{w} px{', Big' if size == 'big' else ', Biggest' if size == 'max' else ''}"
            o = a.js(FIT, "#cards"); check(f"{how}, Home: the heart and the trash can sit clear of each other and the words", o == [], o)
            if w == 360: shot(a, f"05_home_{w}{'_' + size if size else ''}", "#cards .jh-home .jh-rw")
            radar(a); o = a.js(FIT, "#jhSheet"); check(f"{how}, Job Radar: the same", o == [], o)
            if w == 360: shot(a, f"06_radar_{w}{'_' + size if size else ''}", "#jhSheet .jh-rw")
            a.close()


def main():
    srv, base = T.serve(); want = set(sys.argv[1:])
    with sync_playwright() as p:
        b = p.chromium.launch()
        for n, f in (("1", part1), ("2", part2), ("3", part3), ("4", part4), ("5", part5), ("6", part6)):
            if want and n not in want: continue
            try: f(b, base)
            except Exception as e: check(f"part {n} ran to its end", False, e)
            for c in list(b.contexts): c.close()
        b.close()
    srv.shutdown()
    real = [e for e in T.ERRORS if "Failed to load resource" not in e]; check("no page errors", not real, real[:5])
    print(f"\n{OK} passed, {FAIL} failed"); print("ALL GOOD" if not FAIL else "NOT GOOD"); sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
