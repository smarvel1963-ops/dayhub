"""
SAVE AS: test_jobmatch.py   LOCATION: C:/MarvelApps/dayhub/tests/test_jobmatch.py

JOB HUB - the matching plan's rules, WITHOUT a browser (12/13): jobmatch.js, the share reader and the PDF maker in jobkit.js, and the
morning alert's own run (made-up jobs, made-up people, no network). The screens are in test_job.py and test_jobplan.py.
Needs node on the PC. Checks: the benefit codes, what "not said" does to a score, the needs, reading benefits out of a pasted posting,
which states' federal jobs a person gets, the same job in two states, the alert's pick and words, that nothing private reaches the
alert's words, what LinkedIn / Indeed style shares turn into, and that the PDF is a real one with every word in it.

RUN:   python tests/test_jobmatch.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import json, os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
JS = r"""
const A = process.argv[2], OUT = process.argv[3], fs = require("fs"), path = require("path");
const m = require(path.join(A, "jobmatch.js")), k = require(path.join(A, "jobkit.js"));
let ok = 0, bad = 0; const check = (n, c, x) => { if (c) { ok++; console.log("  PASS  " + n); } else { bad++; console.log("  FAIL  " + n + "  " + (x === undefined ? "" : JSON.stringify(x))); } };
const eq = (n, a, b) => check(n, JSON.stringify(a) === JSON.stringify(b), a);
const C = m.jmCols(["id", "title", "company", "loc", "state", "remote", "min", "max", "period", "posted", "url", "src", "kw", "shard", "ind", "type", "geo", "ben", "close", "day"]);
const job = (o = {}) => m.jmRow([o.id || "a:1", o.t || "Operations Manager", o.co || "Acme", o.loc || "Conway, AR", o.st || "AR", o.rem || 0, o.min || 0, o.max || 0, "year", "2026-12-12", "https://x.example/1", "Greenhouse", o.kw || [], 3, o.ind || "", o.type || "", o.g || 0, o.ben === undefined ? "" : o.ben, o.close || "", o.day || ""], C);
const me = o => ({ titles: ["Operations Manager"], where: "", near: null, miles: 50, work: [], type: "", minPay: 0, yrs: 0, inds: [], w: { ...m.JM_W }, need: m.jmNeed(), ...o });
const score = (j, M, rt = "") => m.jmScore(m.jmFactors(j, M, m.jmEvidence(j, rt), m.jmDist(M.near, j.g)), m.jmTitle(m.jmToks(j.t), M.titles), M);

console.log("\n[1. What a posting says]");
eq("15 days + health + 401(k)", m.jmBen("v15hk"), { v: 15, h: true, k: true, p: false });
eq("unlimited", m.jmVacTxt(m.jmBen("vu")), "unlimited"); eq("mentioned", m.jmVacTxt(m.jmBen("vmp")), "mentioned"); eq("days", m.jmVacTxt(m.jmBen("v15")), "15 days"); eq("not said", m.jmVacTxt(m.jmBen("h")), "not said");
eq("nothing said", m.jmBen(""), { v: null, h: false, k: false, p: false });
check("no benefits column (an older list) or a code we don't know = nothing claimed", m.jmBen(undefined) === null && m.jmBen("v15z9") === null && m.jmBen("<b>") === null);
check("a list without the column gives rows without 'ben'", !("ben" in m.jmRow(["a", "t"], m.jmCols(["id", "title"]))));

console.log("\n[2. What I need, in the score]");
const M0 = me(), N15 = me({ need: m.jmNeed({ v: 15 }) });
check("nothing picked: the benefits change no score at all", ["", "v5", "v25hkp", "vu"].every(b => score(job({ ben: b }), M0) === score(job({ ben: "" }), M0)));
const s = b => score(job({ ben: b }), N15);
check("15 days needed: 20 days and unlimited beat not said, not said beats 5 days", s("v20") > s("") && s("vu") === s("v20") && s("") > s("v5"), [s("v20"), s("vu"), s(""), s("v5")]);
check("...mentioned without a number counts halfway, the same as not said", s("vm") === s(""), [s("vm"), s("")]);
check("...15 and 20 days both meet it", s("v15") === s("v20")); check("...10 days is closer than 5", s("v10") > s("v5"), [s("v10"), s("v5")]);
eq("'any vacation' is met by a mention", m.jmNeedVal(m.jmBen("vm"), m.jmNeed({ v: 1 })), 1);
eq("health picked and not said = not known, never a no", m.jmNeedVal(m.jmBen("k"), m.jmNeed({ h: true })), null);
eq("two picked, one said = three quarters", m.jmNeedVal(m.jmBen("h"), m.jmNeed({ h: true, p: true })), 0.75);
eq("damaged needs are cleaned", m.jmNeed({ v: 99, h: "yes", k: 1, p: true, w: 900 }), { v: 0, h: false, k: false, p: true, w: 100 });
eq("no weight saved yet = 15", m.jmNeed({}).w, 15); eq("a weight of 0 stays 0", m.jmNeed({ w: 0 }).w, 0);
check("weight 0: the needs change nothing", score(job({ ben: "v5" }), me({ need: m.jmNeed({ v: 15, w: 0 }) })) === score(job(), M0));

console.log("\n[3. Benefits in a posting the person pasted]");
eq("the usual list", m.jmBenText("Benefits:\n• 15 days of PTO\n• Medical, dental and vision insurance\n• 401(k) with match\n• Paid parental leave"), "v15hkp");
eq("3 weeks = 15 days", m.jmBenText("You get 3 weeks paid vacation."), "v15"); eq("PTO: 20 days", m.jmBenText("PTO: 20 days"), "v20");
eq("unlimited", m.jmBenText("We offer unlimited PTO and 10 paid holidays"), "vu"); eq("mentioned", m.jmBenText("Paid time off, great team"), "vm");
eq("work about benefits is not an offer", m.jmBenText("Process PTO requests and review health insurance claims. 5 years experience."), "");
[["Interns are not eligible for paid time off or health insurance.", ""], ["We do not offer health insurance", ""], ["42 days of paid time off, including holidays\n15 days of PTO", "v15"], ["2.5 weeks of PTO", "v12"],
  ["10 days of PTO your first year; 25 days of PTO after ten", "v10"], ["2 weeks of paid time off built into the end of the year", "vm"], ["Unlimited sick time, 15 days of PTO", "v15"], ["Unlimited snacks, paid time off", "vm"],
  ["Unlimited vacation depending on the country; paid time off", "vm"], ["401 Bay Street", ""],
  ["Contract role: no PTO, no 401k, no health insurance.", ""], ["No PTO.", ""], ["PTO: none", ""], ["without health insurance", ""], ["Pay does not include health insurance", ""], ["You must provide your own health insurance", ""],
  ["We don't offer health insurance or a 401(k)", ""], ["You won't receive paid time off", ""], ["Health insurance with no premiums, 15 days of PTO with no cap", "v15h"], ["No PTO cap: unlimited PTO", "vu"],
  ["Health, dental, and vision insurance", "h"], ["Health, dental and vision", "h"], ["Health/dental/vision insurance", "h"], ["10 paid vacation days", "v10"], ["15 PTO days a year", "v15"], ["We care about health and safety", ""],
  ["Health insurance: no waiting period", "h"], ["401(k): no vesting period", "k"], ["Paid time off: no blackout dates, 15 days a year", "vm"], ["Don't have every skill? Apply anyway! We offer health insurance, 401(k) and 20 days PTO", "v20hk"],
  ["We offer health insurance, 401(k), and 3 weeks of vacation, but do not offer relocation", "v15hk"], ["You won't have to wait: health insurance and 401(k) start on day one", "hk"], ["Our PTO policy does not have a cap: unlimited PTO", "vu"], ["Health insurance is not available", ""]].forEach(([t, w]) => eq("'" + t.replace(/\n/g, " / ").slice(0, 60) + "' = " + (w || "nothing"), m.jmBenText(t), w));
eq("holidays and 90 days of training aren't vacation", m.jmBenText("10 paid holidays. 90 days of training. 401 Main St"), ""); eq("empty", m.jmBenText(""), "");

console.log("\n[4. Federal jobs: which states]");
const idx = { n: 9, us: 2, st: { AR: [5, 33, -94.6, 36.5, -89.6], TN: [3, 35, -90.3, 36.7, -81.6], CA: [9, 32.5, -124.4, 42, -114.1], DC: [4, 38.8, -77.1, 39, -76.9] } };
const conway = { lat: 35.09, lon: -92.44, st: "AR" };
eq("50 miles from Conway: Arkansas, and the remote ones", m.jmGovFiles(idx, me({ near: conway })), ["AR", "US"]);
eq("250 miles: Tennessee too", m.jmGovFiles(idx, me({ near: conway, miles: 250 })), ["AR", "TN", "US"]);
eq("any distance still downloads only what's within 250 miles", m.jmGovFiles(idx, me({ near: conway, miles: 0 })), ["AR", "TN", "US"]);
eq("a state alone", m.jmGovFiles(idx, me({ where: "CA" })), ["CA", "US"]); eq("no place: only the remote ones", m.jmGovFiles(idx, me()), ["US"]);
eq("on-site only: no remote file", m.jmGovFiles(idx, me({ where: "DC", work: ["onsite"] })), ["DC"]);
eq("damaged index", m.jmGovFiles({ st: { AR: "x", "../x": [1, 0, 0, 1, 1] } }, me({ near: conway, miles: 0 })), []);
const two = m.jmGovMerge([[job({ id: "us:1", g: [[35, -92]] })], [job({ id: "us:1", loc: "Memphis, TN", st: "TN", g: [[35.1, -90]] }), job({ id: "us:2" })]]);
check("one job open in two states is one job with both places, the nearest state's town first", two.length === 2 && two[0].loc === "Conway, AR" && two[0].g.length === 2, two);

console.log("\n[5. The morning alert, on the phone]");
const P = { me: me({ near: conway, minPay: 50000 }), rt: "  excel  logistics  ", hide: ["h:1"], ids: ["seen:1"], follow: ["FleetCo"] };
const good = { kw: ["excel", "logistics"], min: 60000, max: 70000, g: [[35.09, -92.4]] };
const rows = [job({ id: "n:1", ...good }), job({ id: "n:2", t: "Nurse", ...good }), job({ id: "h:1", ...good }), job({ id: "seen:1", ...good }), job({ id: "n:3", t: "Driver", co: "FleetCo" }), job({ id: "n:1", ...good })];
const hit = m.jmAlertPick(rows, P, []); eq("only new, unhidden, unseen strong matches", hit.fit.map(x => x.id), ["n:1"]); eq("a followed employer's opening counts by itself", hit.co.map(x => x.id), ["n:3"]);
check("...with the app's own score", hit.fit[0].s === score(rows[0], P.me, P.rt) && hit.fit[0].s >= m.JM_STRONG, hit.fit);
eq("told once", m.jmAlertPick(rows, P, ["n:1", "n:3"]), { fit: [], co: [] });
const w = m.jmAlertWords(hit, 6); check("the words: how many and the best score, no title, no employer", w.title === "1 new job fits you" && /% fit/.test(w.body) && !/Acme|Operations|FleetCo|Conway/.test(w.title + w.body) && !w.quiet, w);
const q = m.jmAlertWords({ fit: [], co: [] }, 1520); check("a morning with nothing new: one quiet line", q.quiet && q.title === "No new matches this morning" && q.body === "1,520 new jobs checked on your phone.", q);
(async () => {
  // a small stand-in for the phone's IndexedDB and the site
  const box = {}; const req = (fn) => { const r = {}; setTimeout(() => { try { r.result = fn(); r.onsuccess && r.onsuccess(); } catch (e) { r.error = e; r.onerror && r.onerror(); } }, 0); return r; };
  global.indexedDB = { open: () => req(() => ({ close() {}, transaction() { const t = { objectStore: () => ({ get: key => ({ result: box[key] }), put: (v, key) => { box[key] = JSON.parse(JSON.stringify(v)); return {}; } }) }; setTimeout(() => t.oncomplete && t.oncomplete(), 0); return t; } })) };
  const COL = ["id", "title", "company", "loc", "state", "remote", "min", "max", "period", "posted", "kw", "ind", "type", "geo", "ben", "day"];
  const row = (id, t, day) => [id, t, "Acme", "Conway, AR", "AR", 0, 60000, 70000, "year", "2026-12-12", ["excel", "logistics"], "", "", [[35.09, -92.4]], "", day || "2026-12-13"];
  const site = { "jobs/new.json": { made: "2026-12-13T10:50:00Z", fields: COL, m: [row("n:1", "Operations Manager"), row("n:2", "Nurse")] }, "jobs/gov/index.json": { n: 2, us: 0, st: { AR: [2, 33, -94.6, 36.5, -89.6] } },
    "jobs/gov/AR.json": { fields: [...COL, "close"], m: [[...row("us:1", "Operations Manager"), "2026-12-20"], [...row("us:2", "Operations Manager", "2026-12-01"), "2026-12-20"], [...row("us:3", "Operations Manager"), "2026-12-12"]] } };
  const asked = []; let down = false; global.fetch = async u => { asked.push(u); const f = u.replace("https://h/jobhub/", "").replace(/\?.*/, ""); if (down || !site[f]) return { ok: false, status: 404 }; return { ok: true, json: async () => JSON.parse(JSON.stringify(site[f])) }; };
  const shown = [], show = async (t, o) => { shown.push([t, o]); }, now = new Date("2026-12-13T13:05:00Z"), run = () => m.jmAlertRun("https://h/jobhub/", show, now);
  box.me = P; await run(); eq("company + federal jobs near them, counted together", shown[0][0], "2 new jobs fit you");
  check("the sites asked are only Job Hub's own, with nothing about the person in the address", asked.every(u => /^https:\/\/h\/jobhub\/jobs\/(new|gov\/(index|[A-Z]{2}))\.json\?v=2026-12-13$/.test(u)), asked);
  eq("remembered, so they are told once", box.sent, ["n:1", "us:1"]); await run(); check("the next time it's the quiet line", shown[1][0] === "No new matches this morning" && shown[1][1].silent === true, shown[1]);
  down = true; await run(); eq("no signal: it still shows a line, and claims nothing", shown[2][0], "Today's job list is ready");
  down = false; delete box.me; const o = await run(); check("turned off on this phone: says so and asks the worker to stop it", o.off === true && /turned off/.test(shown[3][1].body), shown[3]);
  box.me = P; delete box.sent; m.JM_WAIT.all = 300; const real = global.fetch, hang = re => (u, o) => re.test(u) ? new Promise((ok, no) => o.signal.addEventListener("abort", () => no(new Error("stopped")))) : real(u, o);
  global.fetch = hang(/new\.json/); await run(); eq("a connection that hangs: the plain line after the time limit, never nothing", shown[4][0], "Today's job list is ready");
  m.JM_WAIT.all = 5000; m.JM_WAIT.gov = 200; global.fetch = hang(/gov/); await run(); eq("only the federal list hangs: the company jobs still count", shown[5][0], "1 new job fits you"); global.fetch = real;
  check("every run showed exactly one notification", shown.length === 6 && shown.every(x => x[1].tag === "jobhub-morning" && x[1].data.jh === "alerts"));

  console.log("\n[6. A job shared from another app]");
  const r = (t, x, u) => { const v = k.jkShareRead(t, x, u); return v && [v.t, v.co, v.loc, v.url, v.text]; };
  eq("LinkedIn's app: only a link and the employer", r("", "Check out this job at Acme Logistics: https://www.linkedin.com/jobs/view/123?trk=x", ""), ["", "Acme Logistics", "", "https://www.linkedin.com/jobs/view/123?trk=x", ""]);
  eq("LinkedIn's page in Chrome", r("Acme Logistics hiring Operations Manager in Conway, AR | LinkedIn", "https://www.linkedin.com/jobs/view/123", ""), ["Operations Manager", "Acme Logistics", "Conway, AR", "https://www.linkedin.com/jobs/view/123", ""]);
  eq("Indeed's page", r("Fleet Manager - Little Rock, AR 72201 - Indeed.com", "https://www.indeed.com/viewjob?jk=abc", ""), ["Fleet Manager", "", "Little Rock, AR 72201", "https://www.indeed.com/viewjob?jk=abc", ""]);
  eq("title, employer and place", r("Dispatcher | ShipIt | Remote", "", "https://shipit.example/j/1"), ["Dispatcher", "ShipIt", "Remote", "https://shipit.example/j/1", ""]);
  eq("'Dispatcher at ShipIt'", r("Dispatcher at ShipIt", "https://x.example/a).", ""), ["Dispatcher", "ShipIt", "", "https://x.example/a", ""]);
  const long = "Operations Manager\nConway, AR\n" + "We move freight. ".repeat(40); const L = r("", long + " https://x.example/b", ""); check("a whole posting shared as text stays in the description box", L[0] === "" && L[4].startsWith("Operations Manager\nConway") && L[3] === "https://x.example/b", L && L.slice(0, 4));
  check("nothing usable = nothing opens", k.jkShareRead("", "", "") === null && k.jkShareRead(null, undefined, null) === null);
  const X = k.jkShareRead('<img src=x onerror=alert(1)>', 'javascript:alert(1)', "javascript:alert(2)"); check("only http links are taken", X.url === "", X);

  console.log("\n[7. The PDF]");
  const para = [{ t: "José Núñez-O’Brien", b: true, size: 18, after: 20 }, { t: "Conway, AR · (501) 555-0100 · jose@example.com", size: 10, soft: true, after: 160 }, { t: "EXPERIENCE", b: true, size: 12, gap: 120 }];
  for (let i = 0; i < 60; i++) para.push({ t: `•  Cut costs (line ${i + 1}) by 12% – “on time” \\ every week, and kept the yard safe while the team grew from four people to eleven`, ind: true, after: 30 });
  para.push({ t: "https://example.com/" + "averylongaddress".repeat(12) });
  fs.writeFileSync(path.join(OUT, "resume.pdf"), Buffer.from(k.jkPdf(para, "Resume (José)"))); check("made", fs.statSync(path.join(OUT, "resume.pdf")).size > 3000);
  check("a name the font can't write isn't changed: it goes as text instead", k.jkPdfCan(para) && !k.jkPdfCan([{ t: "Nguyễn Văn" }]) && !k.jkPdfCan([{ t: "王" }]));
  console.log(`\n${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
})();
"""

def main():
    with tempfile.TemporaryDirectory() as tmp:
        js = os.path.join(tmp, "t.js")
        open(js, "w", encoding="utf-8").write(JS)
        p = subprocess.run(["node", js, APP, tmp], capture_output=True, text=True, encoding="utf-8", timeout=120)
        sys.stdout.reconfigure(encoding="utf-8")
        print(p.stdout); print(p.stderr[-3000:], file=sys.stderr)
        bad = p.returncode != 0
        pdf = os.path.join(tmp, "resume.pdf")
        try: import pdfplumber
        except ImportError: pdfplumber = None; print("  SKIP  pdfplumber isn't installed: the PDF was made but not read back")
        if pdfplumber and os.path.exists(pdf):
            with pdfplumber.open(pdf) as d:
                text = "\n".join(pg.extract_text() or "" for pg in d.pages); flat = " ".join(text.split())
                right = max(c["x1"] for pg in d.pages for c in pg.chars); low = max(c["bottom"] for pg in d.pages for c in pg.chars); n = len(d.pages)
            for name, ok in (("a real PDF reader opens it, more than one page", n >= 3), ("accents, curly quotes, dashes and brackets are right", "José Núñez-O’Brien" in flat and "(line 60) by 12% – “on time” \\ every" in flat),
                             ("every line is there", all(f"(line {i})" in flat for i in range(1, 61))), ("nothing runs off the page", right <= 612 - 50 and low <= 792 - 40)):
                print(("  PASS  " if ok else "  FAIL  ") + name, "" if ok else (n, right, low, flat[:200])); bad = bad or not ok
    print("\nALL GOOD" if not bad else "\nSOMETHING FAILED"); return 1 if bad else 0

if __name__ == "__main__": sys.exit(main())
