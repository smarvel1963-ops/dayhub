/* SAVE AS: collectionsets.js · LOCATION: C:/MarvelApps/dayhub/collectionsets.js
 * COLLECTION HUB - SETS, KEYS, MISSING, WATCHLIST, RARITY GUIDE, PRICE RESEARCH (Scott 11/29: his two boards, "need to build those";
 * docs/collectionhub_design_2026-11-29/). Fetched once by collection.js (clSetsLoad, like hubai.js) so the site files don't change.
 * RULES:
 *  - Set checklists are FACTS (dates + mint marks, issue numbers), kept here as plain data. Only well-known key dates / issues are
 *    marked, with a plain one-line why. No mintage numbers, no prices.
 *  - No made-up numbers: a missing piece's price is the person's own estimate or the AI helper's (labeled "AI estimate - not sold-price
 *    evidence", 1 credit per 10 pieces, relay task crefresh). "Recent sold" and 90-day changes need a real price source - until Scott
 *    picks one, a "Recent sold prices" link opens past sold listings instead. No alerts without a source.
 *  - The person picks which sets to track. A piece counts toward a set when its own details match a slot (e.g. "1914-D" + "Lincoln");
 *    any slot can be ticked or unticked by hand.
 *  - UseMart: plain links to a UseMart search (usemart.net/#shop?q=...), nothing else.
 * 11/29 later (Scott: "do research on the users specific collection type to help them collect and learn also be beneficial approx price
 * of item doent have and running price of pieces they do"): LEARN (our own plain guides per set + per kind, Ask goes deeper), WHY IT'S
 * COLLECTIBLE on each piece, COLLECTOR RADAR (keys, sets they fit, grading worth checking), a target grade per set for the prices of
 * missing pieces; the running value of owned pieces lives in collection.js (Keep values current). No outside data copied: plain links.
 * 12/01 (Scott: "Yes, build it" - a "good buy?" check for the issues he's missing, bought on eBay / Whatnot): "Check a price" on every
 * Missing-list row and, in a run's Missing view, a row of buttons under the grid (tapping a grid slot still ticks it). Both open Should I
 * Buy It? (collectionvalue.js, data-clvdealmiss) with the piece, its kind and the run's "Price missing pieces in" grade filled in.
 * 12/01 later (Scott: "Yes, fix it"): a run's paid / worth box counts EVERY copy he owns (clsCopies - the same match that puts a piece in
 * a slot), not one per issue: "Your 19 copies in this run (15 issues)". A second copy also says it's part of the run and keeps its key
 * badge. A piece named for his own run on a number its checklist doesn't have (Captain Marvel (1968) #63 in a #1-#62 run) is counted
 * and named in the box's note. The set progress (have / total, rings, the Missing list) stays one per issue. The other run / group
 * money totals - Values "By group" and the Inventory pills - go by his tags and already counted every copy.
 * 12/12 (Scott: "you should be able to take a pic then have it looked up graded maybel and added to collection and marked off need list"):
 * THE NEED LIST AT SNAP TIME. "Need list" = what's missing from the tracked sets + the Watchlist. clsNeed(piece) says, before anything is
 * saved, what adding it would mark off; clsTakeOff does it; clsPutBack (Undo) puts it all back as it was. Only a SURE match goes by
 * itself: the same slot of a tracked set, or a watched piece whose whole name is in the new piece's name. Anything less sure is a
 * question (Yes, mark it off / No), and a slot the person unticked by hand is always a question.
 * 12/12 later: A REPRINT ISN'T THE ISSUE. A piece whose name or edition says reprint / facsimile / replica / reproduction / lot, and an
 * Annual, never fills another slot's spot by itself (clsNotIt, inside clsMatcher - so the count, the Missing list, the key badges, the
 * money box, the card, the rows and the form all agree). A reprint or a lot is a question: "Count it for your set?" - Yes is the same
 * hand tick as a tap on the grid. A set, run or slot that carries the word in its own name (an Annual run, "Facsimile Editions") is as before.
 * Every top-level name is cls / CLS.
 */
"use strict";
// [id, name, span, category, noun (what one piece is called), the words a piece's name carries, slots, keys, varieties]
const CLS_SETS = [
  { id: "lincoln", name: "Lincoln Wheat Cents", span: "1909-1958", cat: "coins", noun: "Lincoln Cent", find: /lincoln|wheat/i,
    slots: ("1909 1909-VDB 1909-S 1909-S-VDB 1910 1910-S 1911 1911-D 1911-S 1912 1912-D 1912-S 1913 1913-D 1913-S 1914 1914-D 1914-S 1915 1915-D 1915-S " +
      "1916 1916-D 1916-S 1917 1917-D 1917-S 1918 1918-D 1918-S 1919 1919-D 1919-S 1920 1920-D 1920-S 1921 1921-S 1922-D 1923 1923-S 1924 1924-D 1924-S " +
      "1925 1925-D 1925-S 1926 1926-D 1926-S 1927 1927-D 1927-S 1928 1928-D 1928-S 1929 1929-D 1929-S 1930 1930-D 1930-S 1931 1931-D 1931-S 1932 1932-D " +
      "1933 1933-D 1934 1934-D 1935 1935-D 1935-S 1936 1936-D 1936-S 1937 1937-D 1937-S 1938 1938-D 1938-S 1939 1939-D 1939-S 1940 1940-D 1940-S " +
      "1941 1941-D 1941-S 1942 1942-D 1942-S 1943 1943-D 1943-S 1944 1944-D 1944-S 1945 1945-D 1945-S 1946 1946-D 1946-S 1947 1947-D 1947-S " +
      "1948 1948-D 1948-S 1949 1949-D 1949-S 1950 1950-D 1950-S 1951 1951-D 1951-S 1952 1952-D 1952-S 1953 1953-D 1953-S 1954 1954-D 1954-S " +
      "1955 1955-D 1955-S 1956 1956-D 1957 1957-D 1958 1958-D").split(" "),
    keys: { "1909-S-VDB": ["Key date", "The first-year San Francisco cent with the designer's initials - the most famous Lincoln cent."],
      "1909-S": ["Semi-key", "A low-mintage first-year San Francisco cent."], "1914-D": ["Key date", "A low-mintage Denver year, hard to find in any grade."],
      "1931-S": ["Key date", "A Depression-era San Francisco cent with a very low mintage."],
      "1911-S": ["Semi-key", "Scarcer than most dates, especially in high grade."], "1924-D": ["Semi-key", "Scarcer than most dates, especially in high grade."],
      "1926-S": ["Semi-key", "Scarcer than most dates, especially in high grade."] },
    vars: [["1922 No D", "Variety", "A 1922 Denver cent with the D missing - Denver was the only mint making cents that year."],
      ["1955 Doubled Die", "Variety", "Strong doubling on the date and the lettering - the best-known Lincoln error."]] },
  { id: "buffalo", name: "Buffalo Nickels", span: "1913-1938", cat: "coins", noun: "Buffalo Nickel", find: /buffalo|indian head nickel/i,
    slots: ("1913-T1 1913-D-T1 1913-S-T1 1913-T2 1913-D-T2 1913-S-T2 1914 1914-D 1914-S 1915 1915-D 1915-S 1916 1916-D 1916-S 1917 1917-D 1917-S " +
      "1918 1918-D 1918-S 1919 1919-D 1919-S 1920 1920-D 1920-S 1921 1921-S 1923 1923-S 1924 1924-D 1924-S 1925 1925-D 1925-S 1926 1926-D 1926-S " +
      "1927 1927-D 1927-S 1928 1928-D 1928-S 1929 1929-D 1929-S 1930 1930-S 1931-S 1934 1934-D 1935 1935-D 1935-S 1936 1936-D 1936-S 1937 1937-D 1937-S 1938-D").split(" "),
    keys: { "1913-S-T2": ["Key date", "One of the scarcest dates of the series."], "1921-S": ["Key date", "One of the scarcest dates of the series."],
      "1924-S": ["Key date", "One of the scarcest dates of the series."], "1926-S": ["Key date", "One of the scarcest dates of the series."] },
    vars: [["1918/7-D", "Variety", "An 8 struck over a 7 in the date - a famous overdate."],
      ["1937-D 3-Legged", "Variety", "A die polished too hard left the bison with three legs."]] },
  { id: "morgan", name: "Morgan Dollars", span: "1878-1921", cat: "coins", noun: "Morgan Dollar", find: /morgan/i,
    slots: ("1878 1878-CC 1878-S 1879 1879-CC 1879-O 1879-S 1880 1880-CC 1880-O 1880-S 1881 1881-CC 1881-O 1881-S 1882 1882-CC 1882-O 1882-S " +
      "1883 1883-CC 1883-O 1883-S 1884 1884-CC 1884-O 1884-S 1885 1885-CC 1885-O 1885-S 1886 1886-O 1886-S 1887 1887-O 1887-S 1888 1888-O 1888-S " +
      "1889 1889-CC 1889-O 1889-S 1890 1890-CC 1890-O 1890-S 1891 1891-CC 1891-O 1891-S 1892 1892-CC 1892-O 1892-S 1893 1893-CC 1893-O 1893-S " +
      "1894 1894-O 1894-S 1895 1895-O 1895-S 1896 1896-O 1896-S 1897 1897-O 1897-S 1898 1898-O 1898-S 1899 1899-O 1899-S 1900 1900-O 1900-S " +
      "1901 1901-O 1901-S 1902 1902-O 1902-S 1903 1903-O 1903-S 1904 1904-O 1904-S 1921 1921-D 1921-S").split(" "),
    keys: { "1893-S": ["Key date", "The lowest-mintage regular Morgan dollar - the series' famous key."],
      "1895": ["Key date", "Known only as proofs - no regular business strikes have been found."], "1889-CC": ["Key date", "A scarce Carson City year."],
      "1893-CC": ["Key date", "The last year Carson City struck Morgan dollars."], "1894": ["Key date", "A low-mintage Philadelphia year."],
      "1884-S": ["Condition rarity", "Common in worn grades, rare in high grade."], "1892-S": ["Condition rarity", "Common in worn grades, rare in high grade."],
      "1901": ["Condition rarity", "Common in worn grades, rare in high grade."] },
    vars: [["1878 8 Tail Feathers", "Variety", "The first-year design, with 8 feathers in the eagle's tail."],
      ["1878 7 Tail Feathers", "Variety", "The first-year design changed to 7 tail feathers."]] },
  { id: "asm", name: "Amazing Spider-Man", span: "#1-#400", cat: "comics", noun: "Amazing Spider-Man", find: /amazing\s+spider[-\s]?man/i,
    slots: Array.from({ length: 400 }, (_, i) => "#" + (i + 1)),
    keys: { "#1": ["Key issue", "The first issue of the series (1963)."], "#3": ["Key issue", "The first Doctor Octopus."], "#14": ["Key issue", "The first Green Goblin."],
      "#50": ["Key issue", "The first Kingpin."], "#121": ["Key issue", "The death of Gwen Stacy."], "#129": ["Key issue", "The first Punisher."],
      "#300": ["Key issue", "The first full Venom."], "#361": ["Key issue", "The first full Carnage."] },
    vars: [] }];
const CLS_TERMS = [["Key date / key issue", "The hardest pieces to find in a set - usually a low mintage or a famous first appearance. They decide what a set costs."],
  ["Semi-key", "Scarcer than most pieces in the set, easier than the keys."],
  ["Condition rarity", "Common in worn condition but rare in high grade."],
  ["Variety", "A known difference on a coin - doubling, an overdate, a missing mint mark - collected on its own."],
  ["Error", "A minting or printing mistake on a single piece."],
  ["Grade", "Condition on a scale: coins 1-70 (60 and up = never circulated), comics 0.5-10."]];
let CLS_PRICE = "", CLS_CUR = "", CLS_SV = "all", CLS_MF = "all", CLS_MQ = "", CLS_MS = "set", CLS_RQ = "", CLS_RCAT = "", CLS_RAI = null, CLS_RUN = null;
const CLS_USEMART = q => "https://usemart.net/#shop?q=" + encodeURIComponent(String(q || "").slice(0, 90));
const CLS_SOLD = q => "https://www.ebay.com/sch/i.html?_nkw=" + encodeURIComponent(String(q || "").slice(0, 90)) + "&LH_Sold=1&LH_Complete=1";
const clsE = v => (typeof esc === "function" ? esc(v) : String(v == null ? "" : v));

// ------------------------------------------------------------ 12/05 COMIC RUNS: volumes, issue numbers, annuals (Scott: "you need to be able to edit set
// quantity and annuals and different volume for comic books", with New Warriors / Nova / Avengers as his examples). A run is a list of volumes
// { v: volume number, n: its own title if it has one (Nova: Centurion), y / y2: years, iss: [[from, to], ...] (#0 allowed, and more than one
// stretch: Avengers 2017 is #1-#11 then #672-#690), a: annuals }. Slot names: volume 1 keeps "#12" / "Annual #2" (what a piece says, and what
// older sets used, so their ticks carry over); later volumes are "Vol. 2 #3" / "Vol. 2 Annual #1". collection.js (clRun) cleans what's saved.
let CLS_ED = null;                             // the set being changed: { id, rows (what's typed, as text), open (the paste box) }
const clsVPre = v => v > 1 ? `Vol. ${v} ` : "";
const clsVSplit = slot => { const m = String(slot).match(/^Vol\. (\d+) (.+)$/); return m ? [Number(m[1]), m[2]] : [1, String(slot)]; };
function clsRunSlots(run) {
  const out = [];
  for (const R of run) { const p = clsVPre(R.v); for (const [f, t] of R.iss) for (let n = f; n <= t; n++) out.push(`${p}#${n}`); for (let n = 1; n <= R.a; n++) out.push(`${p}Annual #${n}`); }
  return [...new Set(out)];
}
const clsRunN = run => run.reduce((n, R) => n + R.iss.reduce((m, [f, t]) => m + t - f + 1, 0), 0);
const clsRunA = run => run.reduce((n, R) => n + R.a, 0);
const clsIssTxt = iss => iss.map(([f, t]) => f === t ? `#${f}` : `#${f}-#${t}`).join(", ");
const clsYrs = R => R.y ? R.y + (R.y2 && R.y2 !== R.y ? "-" + R.y2 : "") : "";
const clsVolTxt = R => [R.iss.length ? clsIssTxt(R.iss) : "", R.a ? clPl(R.a, "annual") : ""].filter(Boolean).join(" + ");
function clsRunSpan(run) {
  if (run.length === 1) return clsVolTxt(run[0]) + (run[0].y ? ` · ${clsYrs(run[0])}` : "");
  const A = clsRunA(run); return `${run.length} volumes · ${clPl(clsRunN(run), "issue")}${A ? ` + ${clPl(A, "annual")}` : ""}`;
}
function clsRunOf(slots) {                     // a run saved before 12/05 as "#1".."#N" -> one volume (stretches kept); null if it isn't issue numbers
  if (!slots.length || !slots.every(x => /^#\d+$/.test(x))) return null;
  const iss = [];
  for (const n of slots.map(x => Number(x.slice(1))).sort((a, b) => a - b)) { const L = iss[iss.length - 1]; if (L && n === L[1] + 1) L[1] = n; else if (!L || n > L[1]) iss.push([n, n]); }
  return iss.length <= 8 ? [{ v: 1, iss, a: 0 }] : null;
}
function clsVolOf(s, it) {                     // piece -> its slot in the run ("" if none): the volume its own title, "Vol. 2" or year points to, else the first with that number
  const txt = [it.t, it.ed, it.maker].join(" "), r = clsRead(it); if (r.issue === "") return "";
  const run = s.run, n = Number(r.issue), low = txt.toLowerCase(), ann = /\bannual\b/i.test(txt) && !/\bannual\b/i.test(s.name);
  const has = R => ann ? n >= 1 && n <= R.a : R.iss.some(([f, t]) => n >= f && n <= t), pick = L => L.find(has) || null, y = Number(r.y) || 0;
  const name = R => `${clsVPre(R.v)}${ann ? "Annual #" : "#"}${n}`;
  let R = pick(run.filter(V => V.n && low.includes(V.n.toLowerCase())).sort((a, b) => b.n.length - a.n.length));
  if (R) return name(R);
  const vm = txt.match(/\bvol(?:ume)?\.?\s*(\d{1,2})\b/i);
  if (vm) { R = run.find(V => V.v === Number(vm[1]) && !V.n) || null; return R && has(R) ? name(R) : ""; }
  if (y) R = pick(run.filter(V => V.y && y >= Number(V.y) && (!V.y2 || y <= Number(V.y2) + 1)).sort((a, b) => b.y - a.y))   // +1: cover dates run ahead
    || pick(run.filter(V => V.y && Number(V.y) <= y).sort((a, b) => b.y - a.y));
  R = R || pick(run.filter(V => !V.n));        // nothing says which: the first volume (without its own title) that has the number
  return R ? name(R) : "";
}
// what's typed in the "Change" form, as text, so a tap on Add / Remove / Fill in never loses it
const clsRowOf = R => ({ v: String(R.v), y: clsYrs(R), i: R.iss.map(([f, t]) => f === t ? String(f) : `${f}-${t}`).join(", "), a: R.a ? String(R.a) : "", n: R.n || "", o: String(R.v) });
function clsRowsRead() {
  const f = document.querySelector("#clSheet form[data-clsedsave]"); if (!f || !CLS_ED) return;
  const d = Object.fromEntries(new FormData(f)); CLS_ED.name = d.name;
  CLS_ED.rows = CLS_ED.rows.map((x, i) => ({ v: d["v" + i] ?? x.v, y: d["y" + i] ?? x.y, i: d["i" + i] ?? x.i, a: d["a" + i] ?? x.a, n: d["n" + i] ?? x.n, o: x.o }));
  CLS_ED.paste = d.paste || "";
}
function clsIssParse(txt) {                    // "1-75", "0-10", "#0 and #1 to #84", "1-11, 672-690" -> [[from, to], ...] (joined where they meet)
  const t = String(txt || "").replace(/#/g, " ").replace(/\b(to|thru|through)\b/gi, "-").replace(/[–—]/g, "-").replace(/\b(and|then|&|plus)\b/gi, ",");
  const out = [];
  for (const part of t.split(/[,;]+/)) { const m = part.match(/^\s*(\d{1,4})\s*(?:-\s*(\d{1,4}))?\s*$/); if (!m) continue;
    const f = Number(m[1]), to = m[2] === undefined ? f : Number(m[2]); if (to >= f) out.push([f, to]); }
  out.sort((a, b) => a[0] - b[0]);
  return out.reduce((L, x) => { const p = L[L.length - 1]; if (p && x[0] <= p[1] + 1) p[1] = Math.max(p[1], x[1]); else L.push(x.slice()); return L; }, []);
}
const clsY2 = (y, e) => { if (!e) return ""; if (e.length === 4) return e > y ? e : ""; let z = Number(y.slice(0, 2) + e); if (z < Number(y)) z += 100; return z > Number(y) && z < 2100 ? String(z) : ""; };   // "1963-96" -> 1996
function clsYrParse(txt) { const m = String(txt || "").match(/(1[89]\d\d|20\d\d)(?:\s*(?:[-–—]|to)\s*(1[89]\d\d|20\d\d|\d\d)(?!\d))?/); return m ? [m[1], clsY2(m[1], m[2])] : ["", ""]; }
// A pasted list of volumes (like the ones Scott pastes: "Vol. 2 (1999–2000): 11 issues (including #0–10)") -> rows to check before saving
function clsPasteRows(txt, setName) {
  const plain = String(txt || "").replace(/\[\[?\d+\]?\]?\([^)]*\)\]?/g, " ").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/https?:\/\/\S+/g, " ");
  const lines = plain.split(/\r?\n/).map(l => l.replace(/^\s*[*•·\-–]\s+/, "").trim()).filter(l => /\d/.test(l));
  const vols = lines.filter(l => /\bvol(?:ume)?\.?\s*\d/i.test(l)), use = (vols.length ? vols : lines.filter(l => /#\s*\d|\d+\s+(?:regular\s+)?issues?\b/i.test(l))).slice(0, 20);
  const same = t => t.toLowerCase().replace(/^the\s+/, "").replace(/\s*\(\d{4}\)\s*$/, "").trim();
  const rows = use.map(l => {
    const vm = l.match(/\bvol(?:ume)?\.?\s*(\d{1,2})\b/i);
    let title = (vm ? l.slice(0, vm.index) : l.split(/:\s|#|\(\d{4}|(?:1[89]|20)\d\d/)[0]).replace(/\b(since|from|starting)\b/gi, " ").replace(/[\s,:–—-]+$/, "").replace(/\s+/g, " ").trim();
    if (!title || same(title) === same(setName)) title = "";
    const ym = l.match(/\((1[89]\d\d|20\d\d)(?:\s*[–—-]\s*(1[89]\d\d|20\d\d|\d\d|present|now))?\)/i) || l.match(/(?<![#\d])(1[89]\d\d|20\d\d)(?:\s*[–—-]\s*(1[89]\d\d|20\d\d|\d\d))?(?![\d#])/);
    const y2 = ym && /^\d+$/.test(ym[2] || "") ? clsY2(ym[1], ym[2]) : "";       // "1963-96" (Avengers) and "(1990–1996)" both work
    const rest = ym ? l.replace(ym[0], " ") : l, ranges = [];
    for (const m of rest.matchAll(/#\s*(\d{1,4})(?:\s*(?:[–—-]|to)\s*#?\s*(\d{1,4}))?/gi)) ranges.push(m[2] ? `${m[1]}-${m[2]}` : m[1]);
    const cnt = rest.match(/(\d{1,4})\s+(?:regular\s+)?issues?\b/i) || (vm ? rest.match(/:\s*(\d{1,4})\b(?!\s*(?:annuals?\b|[-–—]))/i) : null), an = rest.match(/(\d{1,3})\s+annuals?\b/i);   // "Vol. 3 (2005-2006): 6" counts too
    return { vm: vm ? Number(vm[1]) : 0, title, y: ym ? ym[1] + (y2 ? "-" + y2 : "") : "",
      i: ranges.length ? ranges.join(", ") : cnt ? `1-${cnt[1]}` : "", a: an ? an[1] : "" };
  }).filter(x => x.i || x.a);
  const used = new Set();                      // volume numbers: what the line says, unless another volume has it (Nova: Centurion Vol. 1 -> the next free one)
  rows.forEach(x => { if (x.vm && !x.title && !used.has(x.vm)) { x.v = x.vm; used.add(x.vm); } });
  let next = 1; rows.forEach(x => { if (!x.v) { while (used.has(next)) next++; x.v = next; used.add(next); } });
  return rows.map(x => ({ v: String(x.v), y: x.y, i: x.i, a: x.a, n: x.title, o: "" }));
}
function clsEdHtml(s) {                        // the "Change" form: comics -> volumes; your own list -> the list
  const E = CLS_ED, nm = E.name ?? s.name;
  const top = `<form class="cl-box cl-form cls-edform" data-clsedsave="${clsE(s.id)}"><h3>${s.cat === "comics" ? "Issues, annuals & volumes" : "Change this set"}</h3>
    ${s.custom ? `<label class="field">Name <input name="name" maxlength="60" required value="${clsE(nm)}"></label>` : `<p class="cl-hint">${clsE(s.name)} starts from the standard checklist - change it to match your run.</p>`}`;
  if (!E.rows) return `${top}<label class="field">The pieces (commas or one a line)<textarea name="list" rows="6" maxlength="4000">${clsE(s.slots.join(", "))}</textarea></label>
    <div class="cl-btns"><button class="cl-cta">Save</button><button type="button" class="cl-ghost" data-clsedx="1">Cancel</button></div></form>`;
  return `${top}<p class="fine">Each volume: its years, its issue numbers (1-75, or 0-10 for a #0, or 1-11, 672-690 when the numbers jump) and how many annuals. Volume 1 shows as #12; later volumes as Vol. 2 #3. Your pieces find their volume by its title, "Vol. 2" or the year.</p>
    <div class="cls-vols">${E.rows.map((x, i) => `<fieldset class="cls-vol"><legend>${clsE(x.n || "Vol. " + (x.v || i + 1))}</legend>
      <div class="two"><label class="field">Volume # <input name="v${i}" inputmode="numeric" maxlength="2" value="${clsE(x.v)}"></label><label class="field">Years <input name="y${i}" maxlength="20" placeholder="1990-1996" value="${clsE(x.y)}"></label></div>
      <div class="two"><label class="field">Issues <input name="i${i}" maxlength="120" placeholder="1-75" value="${clsE(x.i)}"></label><label class="field">Annuals <input name="a${i}" inputmode="numeric" maxlength="2" placeholder="0" value="${clsE(x.a)}"></label></div>
      <label class="field">Its own title (if it has one) <input name="n${i}" maxlength="60" placeholder="e.g. Nova: Centurion" value="${clsE(x.n)}"></label>
      ${E.rows.length > 1 ? `<button type="button" class="cl-link danger" data-clsvdel="${i}">Remove this volume</button>` : ""}</fieldset>`).join("")}</div>
    ${E.rows.length < 20 ? `<button type="button" class="cl-ghost cls-wide" data-clsvadd="1">${clIco("plus")} Add a volume</button>` : ""}
    <details class="cls-paste"${E.open ? " open" : ""}><summary>Paste a list of volumes</summary><p class="fine">One volume a line, like "Vol. 2 (1999-2000): 11 issues (including #0-10)" or "Vol. 1 (1990-1996): 75 issues + 4 annuals". Check what it fills in, then Save.</p>
      <textarea name="paste" rows="5" maxlength="6000">${clsE(E.paste || "")}</textarea><button type="button" class="cl-ghost" data-clsvpaste="1">Fill in from the list</button></details>
    <div class="cl-btns"><button class="cl-cta">Save</button><button type="button" class="cl-ghost" data-clsedx="1">Cancel</button></div>
    ${!s.custom && (cl().sets[s.id] || {}).run ? `<button type="button" class="cl-link" data-clsedreset="1">Back to the standard checklist</button>` : ""}</form>`;
}
function clsGridHtml(s, show, p, a, st) {      // the slots; a run with volumes or annuals gets a heading per volume
  const btn = (x, lab) => `<button class="cls-slot ${p.h.has(x) ? "have" : ""} ${s.keys[x] ? "key" : ""}" data-clsslot="${clsE(x)}" title="${clsE(clsFull(s, x))}${a[x] && !st.not[x] ? " - in your collection" : ""}">${s.keys[x] ? "♛ " : ""}${clsE(lab)}${p.h.has(x) ? " ✓" : ""}</button>`;
  const run = s.run;
  if (!run || (run.length === 1 && !run[0].a)) return `<div class="cls-grid">${show.map(x => btn(x, clsLabel(s, x))).join("") || `<p class="cl-hint">Nothing here.</p>`}</div>`;
  const on = new Set(show);
  return run.map(R => { const mine = clsRunSlots([R]), vis = mine.filter(x => on.has(x)); if (!vis.length) return "";
    const pre = clsVPre(R.v), h = mine.filter(x => p.h.has(x)).length;
    return `<h4 class="cls-volh"><span><b>${clsE(R.n || (run.length > 1 ? `Vol. ${R.v}` : s.name))}</b><small>${clsE([clsYrs(R), clsVolTxt(R)].filter(Boolean).join(" · "))}</small></span><em>${h} of ${mine.length}</em></h4>
      <div class="cls-grid">${vis.map(x => btn(x, x.slice(pre.length))).join("")}</div>`; }).join("") || `<p class="cl-hint">Nothing here.</p>`;
}

// ------------------------------------------------------------ the person's sets (S.cl.sets / S.cl.custom / S.cl.watch, checked by cl())
const clsCustom = () => (cl().custom || []).map(c => { const run = c.run || null;
  return { id: c.id, name: c.name, span: run ? clsRunSpan(run) : c.slots.length + " pieces", cat: c.cat, noun: c.name, custom: true,
    find: c.find ? new RegExp(c.find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") : null, slots: run ? clsRunSlots(run) : c.slots, keys: {}, vars: [], run }; });
// a standard comics set (Amazing Spider-Man) he changed to match his run: its volumes from S.cl.sets[id].run, its keys (volume 1) kept
const clsBuilt = s => { const run = s.cat === "comics" && (cl().sets[s.id] || {}).run; return run ? { ...s, run, slots: clsRunSlots(run), span: clsRunSpan(run) } : s; };
const clsAll = () => [...CLS_SETS.map(clsBuilt), ...clsCustom()];
// 12/05 later - a volumes link (collection.js CL_RUNLINK): which of his own comic sets each run goes to - same name once "(1976)", "Vol. 2" and
// "The" are left out; with two, the one whose year is the run's first year. None -> a new set.
const clsBase = n => String(n || "").toLowerCase().replace(/^the\s+/, "").replace(/\((1[89]|20)\d\d\)|\bvol(?:ume)?\.?\s*\d+/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
function clsRunLinkMatch(x) { const b = clsBase(x.name), L = clsCustom().filter(s => s.cat === "comics" && clsBase(s.name) === b), y = x.run[0].y;
  return L.find(s => y && s.name.includes(`(${y})`)) || L[0] || null; }
function clsRunLinkHtml() {
  const L = CL_RUNLINK || [];
  if (!L.length) return `<p class="cl-hint">Nothing to set up.</p><button class="cl-cta" data-cltab="sets" data-clroot="1">${clIco("target")} Sets &amp; Progress</button>`;
  return `<div class="cl-box cls-runlink"><h3>📚 Comic volumes to set up</h3><p class="cl-hint">From the link you opened. Nothing changes until you tap Set them up - your pieces, ticks and prices stay as they are.</p>
    ${L.map(x => { const m = clsRunLinkMatch(x);
      return `<div class="cls-setrow"><span class="cl-thumb cl-cth"><i>📚</i></span><span class="grow"><b>${clsE(x.name)}</b><small>${clsE(clsRunSpan(x.run))}</small>
        <small class="cls-rlwhat">${m ? `Changes your set ${clsE(m.name)}${m.name !== x.name ? ` - renamed ${clsE(x.name)}, so every volume's pieces count` : ""}` : "Adds it as a new set"}</small></span></div>`; }).join("")}
    <div class="cl-btns"><button class="cl-cta" data-clsrunlink="1">Set them up</button><button class="cl-ghost" data-clsrunlinkx="1">Not now</button></div></div>`;
}
const clsSet = id => clsAll().find(s => s.id === id) || null;
function clsSt(id) { const C = cl(); C.sets[id] = C.sets[id] || { on: false, have: {}, not: {}, est: {} }; return C.sets[id]; }
const clsTracked = () => clsAll().filter(s => (cl().sets[s.id] || {}).on);
const clsLabel = (s, slot) => s.cat === "comics" || s.custom ? slot : slot.replace(/-VDB$/, " VDB").replace(/-T([12])$/, " Type $1");
const clsFull = (s, slot) => { if (s.run) { const [v, rest] = clsVSplit(slot), R = s.run.find(V => V.v === v); if (R && R.n) return `${R.n} ${rest}`; }   // 12/05 Nova: Centurion #3
  return s.custom ? `${s.name} ${slot}` : s.cat === "comics" ? `${s.noun} ${slot}` : `${clsLabel(s, slot)} ${s.noun}`; };
// what a piece says about itself: year, mint mark, VDB, Type 1/2, issue number
const CLS_MINT = { "san francisco": "S", denver: "D", "new orleans": "O", "carson city": "CC", philadelphia: "" };
function clsRead(it) {
  const txt = [it.t, it.ed, it.maker, it.year].join(" "), y = (String(it.year).match(/\b(1[89]\d\d|20\d\d)\b/) || txt.match(/\b(1[89]\d\d|20\d\d)\b/) || [])[1] || "";
  let m = (txt.match(/\b(?:1[89]\d\d|20\d\d)\s*-?\s*(CC|D|S|O|P)\b/) || [])[1] || (String(it.ed).match(/^\s*(CC|D|S|O|P)\b/) || [])[1] || "";
  if (!m) { const mk = String(it.maker || "").toLowerCase(); for (const k in CLS_MINT) if (mk.includes(k)) m = CLS_MINT[k]; }
  if (m === "P") m = "";
  return { y, m, vdb: /\bVDB\b/i.test(txt), type: (txt.match(/type\s*([12])\b|\bT([12])\b/i) || []).slice(1).find(Boolean) || "", issue: (txt.match(/#\s*(\d{1,4})\b/) || String(it.ed).match(/^\s*(?:no\.?\s*)?(\d{1,4})\s*$/i) || [])[1] || "" };
}
// 12/12 is the piece something ELSE than the slot's own piece? Its own word ("reprint", "facsimile", "replica", "reproduction"), "lot", "annual" - or "".
const CLS_ODD = /re-?print|facsimile|replica|\brepro|\blots?\b|\bannual/i;      // a name with none of these goes the way it always did
const CLS_COPYW = /\b(?:re-?print(?:s|ed|ing)?|facsimiles?|replicas?|reproductions?|repros?)\b/i, CLS_ANNW = /\bannuals?\b/i;
const CLS_LOTW = /\blots?\b(?!\s*(?:#|no\.?\s*)?\d)/i;                          // "Lot of 5", "comic lot" - not "Heritage Lot 4123"
const clsSays = it => [it.t, it.ed].join(" ").replace(/\b(?:not|no|never|non|isn.?t)[\s-]+(?:an?\s+|the\s+)?(?:re-?prints?|facsimiles?|replicas?|reproductions?|repros?)\b/gi, " ");   // "not a reprint"
const clsCopyWord = t => { const w = (String(t).match(CLS_COPYW) || [""])[0].toLowerCase(); return !w ? "" : w[0] === "f" ? "facsimile" : w.startsWith("replica") ? "replica" : w.startsWith("repro") ? "reproduction" : "reprint"; };
// "Marvel Tales #137 (reprints Amazing Fantasy #15)" IS Marvel Tales #137: in its own set, what it reprints is left out
const clsOwnPart = (s, t) => { const h = t.search(/\breprint(?:s|ing)\s+\w/i); return h > 0 && s.find && s.find.test(t.slice(0, h)) ? t.slice(0, h) : t; };
function clsNotIt(s, slot, it) {
  const t = clsOwnPart(s, clsSays(it)); if (!CLS_ODD.test(t)) return "";
  const own = [clsFull(s, slot), slot, s.name, s.find ? s.find.source : ""].join(" ");
  if (/#\s*\d/.test(slot) && CLS_ANNW.test(t) && !CLS_ANNW.test(own)) return "annual";
  const w = clsCopyWord(t); if (w && !CLS_COPYW.test(own)) return w;
  return CLS_LOTW.test(t) && !CLS_LOTW.test(own) ? "lot" : "";
}
// piece -> the slot of set s it fills ("" if none), from the pieces' own details. .like(piece) = the slot a reprint or a lot would stand in for ("" if it isn't one)
function clsMatcher(s) {
  const slots = new Set(s.slots), pats = s.custom && !s.run ? s.slots.map(x => [x, new RegExp("(^|[^\\w#])" + x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "($|[^\\w])", "i")]) : null;
  const raw = it => {
    if (!it || it.cat !== s.cat) return "";
    const txt = [it.t, it.ed, it.maker].join(" ");
    if (s.find && !s.find.test(txt)) return "";
    let slot = "";
    if (s.run) slot = clsVolOf(s, it);          // 12/05 volumes + annuals: the volume its title, "Vol. 2" or year points to
    else if (s.custom) { const t2 = txt + " " + it.year;
      if (!CLS_ODD.test(t2)) { const hit = pats.find(([, re]) => re.test(t2)); slot = hit ? hit[0] : ""; }
      else { const t3 = clsOwnPart(s, t2) + " " + it.year, H = pats.filter(([, re]) => re.test(t3)).map(x => x[0]); slot = H.find(x => !clsNotIt(s, x, it)) || H.find(x => clsNotIt(s, x, it) !== "annual") || ""; } }   // "Annual #1" is its own line, not "#1"
    else if (s.cat === "comics") { const r = clsRead(it); slot = r.issue ? "#" + Number(r.issue) : ""; }
    else { const r = clsRead(it); if (!r.y) return "";
      slot = r.y + (r.m ? "-" + r.m : "") + (r.vdb ? "-VDB" : "") + (s.id === "buffalo" && r.y === "1913" ? (r.type ? "-T" + r.type : "") : ""); }
    return slot && slots.has(slot) ? slot : "";
  };
  const m = it => { const slot = raw(it); return slot && !clsNotIt(s, slot, it) ? slot : ""; };
  m.like = it => { if (!it || it.cat !== s.cat || !CLS_ODD.test(clsSays(it))) return "";
    const a = raw(it), k = clsNotIt(s, a, it); if (!k || k === "annual") return "";
    const b = s.run && k !== "lot" ? raw({ ...it, year: "" }) : a, k2 = b && clsNotIt(s, b, it); return k2 && k2 !== "annual" ? b : ""; };   // a reprint's year is when it was reprinted: it says nothing about the volume
  return m;
}
function clsAuto(s) {                          // slot -> the FIRST piece that fills it (set progress is one per slot)
  const out = {}, m = clsMatcher(s);
  for (const it of clItems()) { const slot = m(it); if (slot && !out[slot]) out[slot] = it.id; }
  return out;
}
function clsCopies(s) {                        // 12/01 money: EVERY unsold piece that fills a slot, second copies included - not slots unticked by hand
  const m = clsMatcher(s), not = (cl().sets[s.id] || {}).not || {}, tick = (cl().sets[s.id] || {}).have || {}, out = [];
  for (const it of clItems()) { const slot = m(it);
    if (slot) { if (!not[slot]) out.push({ it, slot }); continue; }
    const lk = m.like(it); if (lk && tick[lk]) { out.push({ it, slot: lk }); continue; }               // 12/12 a reprint he said counts
    const odd = clsNotIt(s, "", it); if (odd && odd !== "lot") continue;                               // a reprint he didn't: not a copy of the run
    // his own run's name on a number its checklist doesn't have (e.g. #63 in a #1-#62 run): counted, and named in the box's note
    if ((s.custom || s.run) && s.find && it.cat === s.cat && s.find.test([it.t, it.ed, it.maker].join(" "))) { const r = clsRead(it); let n = r.issue && !odd ? "#" + Number(r.issue) : "";   // a lot: counted, named by its own title
      if (n && !s.run && CLS_ANNW.test(clsSays(it)) && !CLS_ANNW.test(s.name)) n = "Annual " + n;
      if (n && s.run) { const t3 = [it.t, it.ed, it.maker].join(" "), vm = t3.match(/\bvol(?:ume)?\.?\s*(\d{1,2})\b/i);   // 12/05 "Vol. 9 #3" / "Annual #7"
        n = (vm && Number(vm[1]) > 1 ? `Vol. ${Number(vm[1])} ` : "") + (/\bannual\b/i.test(t3) && !/\bannual\b/i.test(s.name) ? "Annual " : "") + n; }
      if (n && s.slots.includes(n)) { if (!not[n]) out.push({ it, slot: n }); } else out.push({ it, slot: n || "~" + it.id, out: n || it.t }); }
  }
  return out;
}
function clsHave(s) { const st = clsSt(s.id), a = clsAuto(s); return new Set(s.slots.filter(x => (a[x] && !st.not[x]) || st.have[x])); }
function clsProg(s) { const h = clsHave(s); return { have: h.size, total: s.slots.length, pct: s.slots.length ? Math.round(h.size / s.slots.length * 100) : 0, h }; }
function clsMissing() {                        // every slot not filled in the tracked sets
  const out = [];
  for (const s of clsTracked()) { const h = clsHave(s), st = clsSt(s.id);
    s.slots.forEach((slot, i) => { if (h.has(slot)) return; const k = s.keys[slot], w = cl().watch[s.id + "|" + slot];
      out.push({ s, slot, i, id: s.id + "|" + slot, name: clsFull(s, slot), key: k || null, est: st.est[slot] || null, watch: !!w }); }); }
  return out;
}
function clsKeyItems() {                      // a piece's own key note, or the key date / issue of a set it fills (the set's facts)
  const fact = {};
  for (const s of CLS_SETS.map(clsBuilt)) { const m = clsMatcher(s); for (const it of clItems()) { const slot = m(it); if (slot && s.keys[slot] && !fact[it.id]) fact[it.id] = s.keys[slot]; } }   // every copy of a key
  return clItems().map(it => ({ it, k: it.key ? [it.key, ""] : fact[it.id] || null })).filter(x => x.k).sort((a, b) => clVal(b.it) - clVal(a.it));
}
const clsMoneyR = v => v ? (v.lo === v.hi ? clMoney(v.lo) : `${clMoney(v.lo)} - ${clMoney(v.hi)}`) : "";
const clsSrc = v => v ? (v.src === "ai" ? "AI estimate" : v.src === "sold" ? "Sold" : "Your estimate") : "";
const clsTrend = vals => { if (!vals || vals.length < 2) return ""; const a = clMid(vals[vals.length - 2]), b = clMid(vals[vals.length - 1]);
  return b > a ? `<em class="up" title="Up since your last estimate">▲</em>` : b < a ? `<em class="down" title="Down since your last estimate">▼</em>` : ""; };
const CLS_COLORS = ["#39e07a", "#38b6ff", "#f6a53c", "#e879f9", "#f6c24a"];
function clsRing(pct, i, size = 64) {
  const r = size / 2 - 6, c = 2 * Math.PI * r, col = CLS_COLORS[i % CLS_COLORS.length];
  return `<svg class="cls-ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="6"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${col}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(c * pct / 100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    <text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" fill="#fff" font-size="${size * .24}" font-weight="800">${pct}%</text></svg>`;
}
const clsRings = (sets, cap = 3) => `<div class="cls-ringrow">${sets.slice(0, cap).map((s, i) => { const p = clsProg(s);
  return `<button class="cls-ringb" data-clsset="${clsE(s.id)}">${clsRing(p.pct, i)}<b>${clsE(s.name)}</b><small>${clsE(s.span)}</small></button>`; }).join("")}</div>`;
const clsCatIco = cat => clCat(cat)[2];

// ------------------------------------------------------------ HOME (the board's Set Completion, Key Collectibles, Missing, Watchlist)
function clsHomeTop() {
  const T = clsTracked(), K = clsKeyItems().slice(0, 2);
  const past = T.filter(s => clsProg(s).pct >= 50).length;
  const sets = T.length ? `<div class="cl-box cls-home-rings"><h3>Set Completion <button class="cl-link" data-cltab="sets">All sets ›</button></h3>
      <div class="cls-ringwrap">${clsRings(T)}<div class="cls-ontrack">🏆<b>${past} of ${T.length} ${T.length === 1 ? "set" : "sets"}</b><small>past halfway</small></div></div></div>`
    : `<div class="cl-box"><h3>Set Completion</h3><p class="cl-hint">Track a set and see what you have and what's missing - Lincoln cents, Buffalo nickels, Morgan dollars, Amazing Spider-Man, or your own list.</p>
      <button class="cl-ghost cls-wide" data-cltab="sets">${clIco("target")} Pick a set to track</button></div>`;
  const keys = K.length ? `<div class="cl-box"><h3>Key Collectibles <button class="cl-link" data-cltab="keys">View all ›</button></h3><div class="cl-cards">${K.map(({ it, k }) => clsKeyCard(it, k)).join("")}</div></div>` : "";
  return sets + keys + clsRadarHome();
}
function clsKeyCard(it, k) {
  const v = clLast(it);
  return `<button class="cl-card" data-clitem="${clsE(it.id)}">${clThumb(it, "cl-cth")}<span class="grow"><b>${clsE(it.t)}</b><span class="cls-badge key">${clsE(k[0])}</span>
    ${it.grade ? `<small>Grade: ${clsE(it.grade)}</small>` : ""}${it.rarity ? `<small>Rarity: ${clsE(it.rarity)}</small>` : ""}${v ? `<small class="cls-val">${clsE(clsMoneyR(v))} · ${clSrcShort(v.src)}</small>` : ""}</span></button>`;
}
function clsHomeBottom() {
  const M = clsMissing().sort((a, b) => (!!b.key - !!a.key) || a.i - b.i).slice(0, 2), W = Object.entries(cl().watch).slice(0, 2);
  const miss = clsTracked().length ? `<div class="cl-box"><h3>Missing From Sets <button class="cl-link" data-cltab="missing">View all ›</button></h3>
      ${M.length ? `<div class="cl-cards">${M.map(m => `<button class="cl-card" data-cltab="missing"><span class="cl-thumb cl-cth"><i>${clsCatIco(m.s.cat)}</i></span><span class="grow"><b>${clsE(m.name)}</b>
        <span class="cls-badge miss">Missing</span>${m.key ? `<small>${clsE(m.key[0])}</small>` : ""}</span></button>`).join("")}</div>` : `<p class="cl-hint">Nothing missing - every tracked set is complete. 🏆</p>`}</div>` : "";
  const watch = W.length ? `<div class="cl-box"><h3>Watchlist <button class="cl-link" data-cltab="watch">View all ›</button></h3><div class="cl-cards">${W.map(([id, w]) => { const v = (w.vals || []).slice(-1)[0];
      return `<button class="cl-card" data-cltab="watch"><span class="cl-thumb cl-cth"><i>${clsCatIco(w.cat)}</i></span><span class="grow"><b>${clsE(w.t)}</b>${w.note ? `<small>${clsE(w.note)}</small>` : ""}
        ${v ? `<small class="cls-val">${clsTrend(w.vals)} ${clsE(clsMoneyR(v))} · ${clSrcShort(v.src)}</small>` : `<small>Not priced yet</small>`}</span></button>`; }).join("")}</div></div>` : "";
  return miss + watch;
}

// ------------------------------------------------------------ SETS & PROGRESS + one set
function clsSetsHtml() {
  const T = clsTracked(), rest = clsAll().filter(s => !T.includes(s));
  return `${T.length ? `<div class="cl-box"><h3>Your Sets</h3>${T.map((s, i) => { const p = clsProg(s);
      return `<button class="cls-setrow" data-clsset="${clsE(s.id)}">${clsRing(p.pct, i, 52)}<span class="grow"><b>${clsE(s.name)}</b><small>${clsE(s.span)} · ${p.have} of ${p.total}</small></span><em>›</em></button>`; }).join("")}
      <button class="cl-ghost cls-wide" data-cltab="missing">${clIco("search")} What I'm missing</button></div>` : `<p class="cl-hint">Pick the sets you collect. Your pieces count toward a set when their details match (like "1914-D Lincoln Cent" or "Amazing Spider-Man #129"), and you can tick any piece by hand.</p>`}
    <div class="cl-box"><h3>Sets to Track</h3>${rest.map(s => `<div class="cls-setrow"><span class="cl-thumb cl-cth"><i>${clsCatIco(s.cat)}</i></span><span class="grow"><b>${clsE(s.name)}</b><small>${clsE(s.span)}${s.custom ? " · your own" : ` · ${s.slots.length} pieces`}</small></span>
        <button class="cl-chip" data-clstrack="${clsE(s.id)}">Track</button></div>`).join("") || `<p class="cl-hint">You're tracking every set.</p>`}</div>
    <form class="cl-box cl-form" data-clsnew="1"><h3>Your Own Set</h3><p class="cl-hint">A run of issues or cards (Wolverine #1-#100), or your own list. Comics with more than one volume: start with the first, then add the rest with ✏️ on the set's page.</p>
      <label class="field">Name <input name="name" maxlength="60" required placeholder="e.g. Wolverine"></label>
      <label class="field">Kind of item <select name="cat">${CL_CATS.map(([k, n, e]) => `<option value="${k}">${e} ${clsE(n)}</option>`).join("")}</select></label>
      <div class="two"><label class="field">From # <input name="from" inputmode="numeric" placeholder="1 (or 0)"></label><label class="field">To # <input name="to" inputmode="numeric" placeholder="100"></label></div>
      <div class="two"><label class="field">Annuals (comics) <input name="ann" inputmode="numeric" maxlength="2" placeholder="0"></label><label class="field">Years (comics) <input name="yrs" maxlength="20" placeholder="e.g. 1990-1996"></label></div>
      <label class="field">Or a list (commas between) <input name="list" maxlength="2000" placeholder="e.g. Rookie card, Gold parallel, Autograph"></label>
      <button class="cl-cta">${clIco("plus")} Track this set</button></form>`;
}
function clsSetHtml() {
  const s = clsSet(CLS_CUR); if (!s) return `<p class="cl-hint">That set isn't here any more.</p>`;
  const p = clsProg(s), a = clsAuto(s), st = clsSt(s.id), show = s.slots.filter(x => CLS_SV === "have" ? p.h.has(x) : CLS_SV === "missing" ? !p.h.has(x) : true);
  const cp = clsCopies(s), mine = cp.map(x => x.it), PT = clTotals(mine), nIss = new Set(cp.map(x => x.slot)).size;   // 11/30 paid vs worth for the run - 12/01 every copy
  const outs = [...new Set(cp.filter(x => x.out).map(x => x.out))], rng = s.run ? ` (${s.span})` : s.slots.every(x => /^#\d+$/.test(x)) ? ` (${s.slots[0]}-${s.slots[s.slots.length - 1]})` : "";
  const outNote = outs.length ? ` Includes ${clPl(cp.filter(x => x.out).length, "piece")} named ${clsE(s.name)} that ${cp.filter(x => x.out).length === 1 ? "isn't" : "aren't"} on its checklist${rng}: ${clsE(outs.slice(0, 8).join(", "))}${outs.length > 8 ? "..." : ""}.` : "";
  const canEd = s.cat === "comics" || s.custom, ed = canEd && CLS_ED && CLS_ED.id === s.id;   // 12/05 change the issues, annuals, volumes
  return `<div class="cls-sethead">${clsRing(p.pct, 0, 84)}<span><b>${clsE(s.name)}</b><small>${clsE(s.span)}</small><span>${p.have} of ${p.total} · ${p.total - p.have} missing</span></span></div>
    ${ed ? clsEdHtml(s) : canEd ? `<button class="cl-ghost cls-wide cls-edbtn" data-clsed="${clsE(s.id)}">✏️ ${s.cat === "comics" ? "Issues, annuals &amp; volumes" : "Change this set"}</button>` : ""}
    ${mine.length ? `<div class="cl-box cls-runpw"><h3>${mine.length > nIss ? `Your ${mine.length} copies in this ${s.cat === "comics" ? `run (${clPl(nIss, "issue")})` : `set (${clPl(nIss, "spot")} filled)`}` : `Your ${clPl(mine.length, "piece")} in this ${s.cat === "comics" ? "run" : "set"}`}</h3>${clPwHtml(PT)}<p class="fine">${clPwNote(mine, PT)}${mine.length > nIss ? " Every copy counts, second copies too." : ""}${outNote} Ticks with no piece of yours behind them aren't counted.</p></div>` : ""}
    <div class="cl-chips">${[["all", "All"], ["missing", "Missing"], ["have", "Have"]].map(([k, l]) => `<button class="cl-chip ${CLS_SV === k ? "on" : ""}" data-clssv="${k}">${l}</button>`).join("")}</div>
    <p class="fine">Tap a piece to tick it as yours (or untick it). ✓ = in your collection${Object.keys(s.keys).length ? " · ♛ = a key piece" : ""}.${CLS_SV !== "missing" && p.have < p.total ? " Found a missing one for sale? Pick Missing to check its price." : ""}</p>
    ${clsGridHtml(s, show, p, a, st)}
    <label class="field cls-gsel">Price missing pieces in <select data-clsg="1" aria-label="Condition to price missing pieces in"><option value="">Any condition</option>${clsGrades(s).map(g => `<option ${st.g === g ? "selected" : ""}>${clsE(g)}</option>`).join("")}</select></label>
    ${CLS_SV === "missing" && show.length ? `<div class="cl-box cls-check"><h3>Check a price</h3>
      <p class="fine">Found one for sale (eBay, Whatnot, a show)? Tap its ${s.cat === "comics" ? "issue" : "piece"}, then type the asking price and shipping: Collection Hub says if it's a good buy${st.g ? ` in ${clsE(st.g)}` : ""} against your saved sales and estimates.</p>
      <div class="cls-checkrow">${show.slice(0, 80).map(x => `<button class="cl-chip" data-clvdealmiss="${clsE(s.id + "|" + x)}" aria-label="Check a price for ${clsE(clsFull(s, x))}">${clsE(clsLabel(s, x))}</button>`).join("")}</div>
      ${show.length > 80 ? `<p class="fine">Showing the first 80 - the Missing list has the rest.</p>` : ""}</div>` : ""}
    ${CLS_GUIDES[s.id] ? `<button class="cl-ghost cls-wide" data-clslearn="${clsE(s.id)}">📘 Learn about ${clsE(s.name)}</button>` : ""}
    <div class="cl-btns"><button class="cl-ghost" data-cltab="missing">${clIco("search")} Missing list</button><button class="cl-ghost danger" data-clsuntrack="${clsE(s.id)}">${CL_ARM === "untrack:" + s.id ? "Tap again to stop tracking" : "Stop tracking"}</button></div>
    ${s.custom ? `<button class="cl-link danger" data-clsdelset="${clsE(s.id)}">${CL_ARM === "delset:" + s.id ? "Tap again to delete this set" : "Delete this set"}</button>` : ""}`;
}

// ------------------------------------------------------------ MISSING FROM MY COLLECTION
function clsMissingHtml() {
  const T = clsTracked(); if (!T.length) return `<p class="cl-hint">Track a set first.</p><button class="cl-cta" data-cltab="sets">${clIco("target")} Pick a set</button>`;
  const all = clsMissing(), q = CLS_MQ.toLowerCase(), ai = typeof aiOn === "function" && aiOn();
  const cnt = f => all.filter(f).length, F = { all: () => true, keys: m => !!m.key, watch: m => m.watch, coins: m => m.s.cat === "coins", comics: m => m.s.cat === "comics", priced: m => !!m.est };
  let L = all.filter(F[CLS_MF] || F.all).filter(m => !q || m.name.toLowerCase().includes(q));
  L.sort(CLS_MS === "key" ? (a, b) => (!!b.key - !!a.key) || a.i - b.i : CLS_MS === "name" ? (a, b) => a.name.localeCompare(b.name) : CLS_MS === "price" ? (a, b) => clMid(b.est) - clMid(a.est) : (a, b) => 0);
  const priced = all.filter(m => m.est), lo = priced.reduce((n, m) => n + m.est.lo, 0), hi = priced.reduce((n, m) => n + m.est.hi, 0);
  const unpriced = L.filter(m => !m.est).slice(0, 50), cost = Math.ceil(unpriced.length / 10), R = CLS_RUN;
  return `<div class="cl-box cls-misshead"><div class="cls-ringwrap">${clsRings(T)}</div>
      <div class="cl-vrow"><span>Total missing</span><b>${all.length.toLocaleString()}</b></div>
      <div class="cl-vrow"><span>Estimated to complete</span><b>${priced.length ? `${clMoney(lo)} - ${clMoney(hi)}` : "-"}</b></div>
      <p class="fine">${priced.length ? `From ${clPl(priced.length, "priced piece")} of ${all.length.toLocaleString()} (your own estimates and AI estimates - not sold-price evidence).` : `Price pieces to see a budget: ${ai ? "type your own, or ask the AI helper below." : "tap “$ My price” on any piece."}`}</p></div>
    <div class="cl-chips">${[["all", "All missing"], ["keys", "Key items"], ["watch", "Watching"], ["coins", "Coins"], ["comics", "Comics"], ["priced", "Priced"]].filter(([k]) => k === "all" || cnt(F[k]))
      .map(([k, l]) => `<button class="cl-chip ${CLS_MF === k ? "on" : ""}" data-clsmf="${k}">${l} (${cnt(F[k]).toLocaleString()})</button>`).join("")}</div>
    <form class="cl-search" data-clsmq="1"><label class="cl-inp">${clIco("search")}<input name="q" value="${clsE(CLS_MQ)}" placeholder="Search missing pieces..." aria-label="Search missing pieces"></label><button class="cl-ghost">Search</button></form>
    <div class="cls-sortrow"><select class="cl-sort" data-clsms="1" aria-label="Sort">${[["set", "Set order"], ["key", "Keys first"], ["name", "A to Z"], ["price", "Highest estimate"]].map(([k, l]) => `<option value="${k}" ${CLS_MS === k ? "selected" : ""}>${l}</option>`).join("")}</select>
      <small>${clPl(L.length, "missing piece")}</small></div>
    ${R ? `<div class="cl-box">${R.busy ? `<b>${clsE(R.msg)}</b>` : `<b>${R.done ? `Priced ${clPl(R.done, "piece")}` : "No prices came back"}</b><p class="fine">${R.used ? `Used ${clPl(R.used, "AI credit")}. ` : ""}AI estimates - not sold-price evidence.${R.err ? " " + clsE(R.err) : ""}</p>`}</div>` : ""}
    <div class="cls-list">${L.slice(0, 60).map(clsMissRow).join("") || `<p class="cl-hint">Nothing matches.</p>`}</div>
    ${L.length > 60 ? `<p class="fine">Showing the first 60 - search or pick a filter to see the rest.</p>` : ""}
    ${ai && unpriced.length && !clOut() ? `<button class="cl-ghost cls-wide" data-clsest="missing" ${R && R.busy ? "disabled" : ""}>${clIco("spark")} AI estimates for ${clPl(unpriced.length, "unpriced piece")} shown · ${clPl(cost, "credit")}</button>` : ""}
    <p class="fine">Recent sold prices and price alerts need a price source - for now "Sold prices" opens past sold listings for each piece.</p>`;
}
function clsMissRow(m) {
  return `<div class="cls-mrow"><span class="cl-thumb cl-cth"><i>${clsCatIco(m.s.cat)}</i></span>
    <span class="grow"><b>${clsE(m.name)}</b><small>Set: ${clsE(m.s.name)} (${clsE(m.s.span)})</small>${m.key ? `<span class="cls-badge key">${clsE(m.key[0])}</span><small class="cls-why">${clsE(m.key[1])}</small>` : ""}
      <span class="cls-est">${m.est ? `<b>${clsE(clsMoneyR(m.est))}</b><small>${clsE(clsSrc(m.est))}${m.est.g ? " · " + clsE(m.est.g) : ""}${m.est.src === "ai" ? " - not sold-price evidence" : ""}</small>` : `<small>Not priced</small>`}</span></span>
    <span class="cls-acts"><button class="cl-chip ${m.watch ? "on" : ""}" data-clswatch="${clsE(m.id)}" aria-pressed="${m.watch}">${m.watch ? "★ Watching" : "☆ Watch"}</button>
      <button class="cl-chip" data-clsgot="${clsE(m.id)}">✓ Have it</button>
      <button class="cl-chip" data-clsp="${clsE(m.id)}" aria-expanded="${CLS_PRICE === m.id}">$ ${m.est ? "Change price" : "My price"}</button>
      <button class="cl-chip" data-clvdealmiss="${clsE(m.id)}">Check a price</button>
      <a class="cl-chip" href="${clsE(CLS_SOLD(m.name))}" target="_blank" rel="noopener">Sold prices</a>
      <a class="cl-chip gold" href="${clsE(CLS_USEMART(m.name))}" target="_blank" rel="noopener">Search UseMart</a></span>
    ${CLS_PRICE === m.id ? `<form class="cls-pform" data-clsprice="${clsE(m.id)}"><input name="lo" inputmode="decimal" placeholder="Low $" aria-label="Low price" value="${m.est ? m.est.lo : ""}">
      <input name="hi" inputmode="decimal" placeholder="High $" aria-label="High price" value="${m.est ? m.est.hi : ""}"><button class="cl-ghost">Save</button></form>` : ""}</div>`;
}

// ------------------------------------------------------------ KEY FINDS, RARITY GUIDE, WATCHLIST, PRICE RESEARCH, LIST ON USEMART, NOTICES
function clsKeysHtml() {
  const K = clsKeyItems(), mk = clsMissing().filter(m => m.key);
  return `<p class="cl-hint">Your key pieces: the ones you marked as key, and the key dates and issues of the sets in this app.</p>
    ${K.length ? `<div class="cl-cards col">${K.map(({ it, k }) => clsKeyCard(it, k)).join("")}</div>` : `<p class="cl-hint">No key pieces yet. Open a piece → Edit → "Key note" to mark one (e.g. KEY DATE, 1st appearance).</p>`}
    ${mk.length ? `<button class="cl-ghost cls-wide" data-clsmissing="keys">${clIco("search")} ${clPl(mk.length, "key piece")} missing from your sets</button>` : ""}`;
}
function clsRarityHtml() {
  return CLS_SETS.map(s => `<div class="cl-box"><h3>${clsCatIco(s.cat)} ${clsE(s.name)} <small>${clsE(s.span)}</small></h3>
      ${Object.entries(s.keys).map(([slot, [b, w]]) => `<div class="cls-rg"><b>${clsE(clsLabel(s, slot))}</b><span class="cls-badge key">${clsE(b)}</span><small>${clsE(w)}</small></div>`).join("")}
      ${s.vars.map(([n, b, w]) => `<div class="cls-rg"><b>${clsE(n)}</b><span class="cls-badge var">${clsE(b)}</span><small>${clsE(w)}</small></div>`).join("")}
      ${(cl().sets[s.id] || {}).on ? "" : `<button class="cl-chip" data-clstrack="${clsE(s.id)}">Track this set</button>`}</div>`).join("")
    + `<div class="cl-box"><h3>What the Words Mean</h3>${CLS_TERMS.map(([t, d]) => `<div class="cls-rg"><b>${clsE(t)}</b><small>${clsE(d)}</small></div>`).join("")}</div>`;
}
function clsWatchHtml() {
  const W = Object.entries(cl().watch), ai = typeof aiOn === "function" && aiOn(), un = W.filter(([, w]) => !(w.vals || []).length).length, R = CLS_RUN;
  return `<p class="cl-hint">Pieces you want. Watch them from your Missing list or Price Research.</p>
    ${R ? `<div class="cl-box">${R.busy ? `<b>${clsE(R.msg)}</b>` : `<b>${R.done ? `Priced ${clPl(R.done, "piece")}` : "No prices came back"}</b><p class="fine">AI estimates - not sold-price evidence.${R.err ? " " + clsE(R.err) : ""}</p>`}</div>` : ""}
    <div class="cls-list">${W.map(([id, w]) => { const v = (w.vals || []).slice(-1)[0];
      return `<div class="cls-mrow"><span class="cl-thumb cl-cth"><i>${clsCatIco(w.cat)}</i></span><span class="grow"><button class="cls-wplink" data-clvwp="${clsE(id)}"><b>${clsE(w.t)}</b></button>${w.note ? `<small>${clsE(w.note)}</small>` : ""}
          ${w.target ? `<small class="${typeof clvAtTarget === "function" && clvAtTarget(w) ? "up" : ""}">🎯 Target ${clMoney(w.target)}${typeof clvAtTarget === "function" && clvAtTarget(w) ? " - at or under it" : ""}</small>` : ""}
          <span class="cls-est">${v ? `<b>${clsTrend(w.vals)} ${clsE(clsMoneyR(v))}</b><small>${clsE(clsSrc(v))}${v.src === "ai" ? " - not sold-price evidence" : ""}</small>` : `<small>Not priced</small>`}</span></span>
        <span class="cls-acts"><button class="cl-chip" data-clvwp="${clsE(id)}">🎯 Target + sales</button><button class="cl-chip" data-clvdealfrom="${clsE(id)}">Check a price</button><a class="cl-chip" href="${clsE(CLS_SOLD(w.t))}" target="_blank" rel="noopener">Sold prices</a><a class="cl-chip gold" href="${clsE(CLS_USEMART(w.t))}" target="_blank" rel="noopener">Search UseMart</a>
          <button class="cl-chip" data-clswgot="${clsE(id)}">✓ Got it</button><button class="cl-chip" data-clsunwatch="${clsE(id)}">✕</button></span></div>`; }).join("") || `<p class="cl-hint">Nothing on your watchlist yet.</p>`}</div>
    ${ai && un && !clOut() ? `<button class="cl-ghost cls-wide" data-clsest="watch" ${R && R.busy ? "disabled" : ""}>${clIco("spark")} AI estimates for ${clPl(un, "piece")} · ${clPl(Math.ceil(un / 10), "credit")}</button>` : ""}
    <form class="cl-box cl-form" data-clswadd="1"><h3>Watch Something Else</h3><label class="field">What is it? <input name="t" maxlength="90" required placeholder="e.g. 1916-D Mercury Dime"></label>
      <label class="field">Kind of item <select name="cat">${CL_CATS.map(([k, n, e]) => `<option value="${k}">${e} ${clsE(n)}</option>`).join("")}</select></label><button class="cl-ghost">${clIco("star")} Watch it</button></form>`;
}
function clsResearchHtml() {
  const q = CLS_RQ, ai = typeof aiOn === "function" && aiOn(), A = CLS_RAI;
  const links = q ? [["Sold listings (eBay)", CLS_SOLD(q)], ["PriceCharting", `https://www.pricecharting.com/search-products?q=${encodeURIComponent(q)}&type=prices`],
    ["Heritage auction archives", `https://www.ha.com/c/search-results.zx?N=0&Ntt=${encodeURIComponent(q)}`], ["Search UseMart", CLS_USEMART(q)]] : [];
  return `<div class="cl-btns"><button class="cl-ghost" data-cltab="learn">📘 Learn</button><button class="cl-ghost" data-cltab="radar">📡 Collector Radar</button>
      <button class="cl-ghost" data-cltab="deal">${clIco("scale")} Should I Buy It?</button><button class="cl-ghost" data-cltab="vars">${clIco("layers")} Variation Finder</button>
      <button class="cl-ghost" data-cltab="values">${clIco("chart")} Investment Dashboard</button><button class="cl-ghost" data-clgrade="">${clIco("scale")} Grading calculator</button></div>
    <form class="cl-box cl-form" data-clsrq="1"><h3>What Are You Pricing?</h3><label class="field">Piece <input name="q" maxlength="90" value="${clsE(q)}" required placeholder="e.g. 1909-S VDB Lincoln Cent VF"></label>
      <label class="field">Kind of item <select name="cat">${CL_CATS.map(([k, n, e]) => `<option value="${k}" ${CLS_RCAT === k ? "selected" : ""}>${e} ${clsE(n)}</option>`).join("")}</select></label><button class="cl-cta">${clIco("search")} Research</button></form>
    ${q ? `<div class="cl-box"><h3>Real Sold Prices</h3><p class="cl-hint">Look at what pieces like this actually SOLD for - not asking prices.</p><div class="cl-links">${links.map(([n, u]) => `<a class="cl-ghost" href="${clsE(u)}" target="_blank" rel="noopener">${clIco("link")} ${clsE(n)}</a>`).join("")}</div></div>
      <div class="cl-box"><h3>AI Estimate</h3>${A && A.q === q ? (A.busy ? `<p>✨ Thinking…</p>` : A.err ? `<p class="fine cl-warn">${clsE(A.err)}</p>` : `<div class="cl-vrow"><span>${clsE(q)}</span><b>${clsE(clsMoneyR(A.v))}</b></div><p class="fine">AI estimate - not sold-price evidence.${A.note ? " " + clsE(A.note) : ""}</p>`)
        : ai && !clOut() ? `<button class="cl-ghost cls-wide" data-clsrai="1">${clIco("spark")} Ask the AI helper · 1 credit</button>` : `<p class="fine">${clsE(ai ? "You've used this month's AI credits." : clAiMissing())}</p>`}
        <div class="cl-btns"><button class="cl-ghost" data-clsrwatch="1">${clIco("star")} Watch it</button><button class="cl-ghost" data-clsradd="1">${clIco("plus")} I have it</button></div></div>` : ""}`;
}
function clsSellPickHtml() {
  const L = clItems().sort((a, b) => clVal(b) - clVal(a));
  return `<p class="cl-hint">Pick a piece: Collection Hub writes its listing and opens UseMart's form with it filled in.</p>
    <div class="cl-list">${L.map(clRowHtml).join("").replace(/data-clitem=/g, "data-clsell=") || `<p class="cl-hint">Add pieces first.</p>`}</div>
    <a class="cl-ghost cls-wide" href="https://usemart.net/" target="_blank" rel="noopener">${clIco("link")} Open UseMart</a>`;
}
function clsNotes() {                          // the bell: what needs the person (their own data only)
  const out = []; if (typeof clPulse === "function") clPulse((w, i, t) => out.push([i, t, "values"]));
  const mk = clsMissing().filter(m => m.key && m.watch).length;
  if (mk) out.push(["♛", `${clPl(mk, "key piece")} you're watching still missing`, "missing"]);
  const tg = typeof clvAtTarget === "function" ? Object.values(cl().watch).filter(clvAtTarget).length : 0;
  if (tg) out.push(["🎯", `${clPl(tg, "watched piece")} at or under your target price`, "watch"]);
  const A = cl().auto; if (A && A.on && A.ym === clYm() && A.n) out.push(["🔄", `${clPl(A.n, "value")} kept current this month (AI estimates, ${clPl(A.used, "credit")})`, "values"]);
  return out;
}
function clsNoticesHtml() {
  const N = clsNotes();
  return N.length ? `<div class="cls-list">${N.map(([i, t, tab]) => `<button class="cl-row" data-cltab="${tab}"><span class="cls-ni">${clsE(i)}</span><span class="grow"><b>${clsE(t)}</b></span><em>›</em></button>`).join("")}</div>`
    : `<p class="cl-hint">Nothing needs you right now.</p>`;
}

// ------------------------------------------------------------ LEARN (11/29 Scott: "do research on the users specific collection type to help them collect
// and learn"): our own plain-words guides - facts only, no prices, no mintage figures until a checked source (U.S. Mint, with credit) is wired.
// Each guide: [heading, text]. The AI helper (Ask) goes deeper on request - the person's own Ask, never a price as fact.
const CLS_GUIDES = {
  lincoln: [["Why people collect it", "The first U.S. cent to show a real person - Abraham Lincoln, for his 100th birthday in 1909. Almost every date from 1909 to 1958 is easy to find, with a handful of famous keys, so it's the classic first set."],
    ["Where to look", "The mint mark is under the date: no letter = Philadelphia, D = Denver, S = San Francisco. On 1909 \"VDB\" cents the designer's initials sit at the bottom of the back; from 1918 they're tiny, on Lincoln's shoulder."],
    ["Grading in a sentence", "Wear shows first on Lincoln's cheek and jaw and on the wheat lines on the back. For never-circulated cents the color matters a lot: red (RD), red-brown (RB) or brown (BN)."],
    ["Fakes to watch for", "Key dates get faked by adding a mint mark (1909-S VDB, 1914-D) or removing one (1922 \"No D\"). 1943 cents are steel: a \"copper 1943\" is almost always plated steel or an altered 1948, and a magnet sticks to steel. Have a key date graded before paying key-date money."]],
  buffalo: [["Why people collect it", "James Earle Fraser's Native American portrait and bison (1913-1938) is one of the best-loved U.S. designs - a short set with real keys."],
    ["Where to look", "The mint mark is on the back, under the words FIVE CENTS. 1913 comes in Type 1 (the bison stands on a raised mound) and Type 2 (on a flat line)."],
    ["Grading in a sentence", "The date sits on the highest point and wears away fast - a full, clear date adds a lot. Check the horn, the hair braid and the bison's head and shoulder."],
    ["Fakes to watch for", "\"3-legged\" 1937-D fakes are normal coins with a leg scraped off - look for tool marks. Mint marks get added to the S-mint keys, and dates \"restored\" with acid are worth far less than a coin with a natural date."]],
  morgan: [["Why people collect it", "George T. Morgan's big silver dollar, struck 1878-1904 and again in 1921 - 90% silver, with famous Carson City (CC) coins from the Old West."],
    ["Where to look", "The mint mark is on the back, under the wreath, above the letters \"DO\" in DOLLAR: no letter = Philadelphia, O = New Orleans, S = San Francisco, CC = Carson City, D = Denver (1921 only)."],
    ["Grading in a sentence", "Wear shows first on the hair above Liberty's ear, her cheek and the eagle's breast. \"Prooflike\" coins (PL / DMPL) with mirror-like fields are collected on their own."],
    ["Fakes to watch for", "Morgans are among the most-faked U.S. coins. A real one weighs 26.73 grams. Be careful with key dates, CC coins and coins in look-alike holders - buy keys graded by PCGS or NGC."]],
  asm: [["Why people collect it", "Spider-Man's own series, started in 1963 by Stan Lee and Steve Ditko, the year after his first appearance in Amazing Fantasy #15. First appearances of villains and landmark stories drive the run."],
    ["Where to look", "Check the issue number, the cover and the fine print (indicia) inside. From around 1980, newsstand copies (with a barcode) and direct-market copies (a logo or picture in the barcode box) can sell differently."],
    ["Grading in a sentence", "Comics are graded 0.5 to 10. Spine stress, creases, corner wear and page color matter most. CGC and CBCS are the main grading companies."],
    ["Fakes to watch for", "Reprints and facsimile editions of famous issues look like the original - read the indicia. Restoration (color touch, trimming, added paper) lowers value; CGC marks restored books with a purple label."]] };
const CLS_KIND = {   // what every kind of collecting turns on - [what raises value, grading, care, fakes]
  coins: ["Date and mint mark, condition (graded 1-70), eye appeal and demand.", "PCGS and NGC grade coins; a graded coin sells with less doubt.", "Hold coins by the edge and never clean them - cleaning cuts the value.", "Added or removed mint marks, altered dates and cast copies; weigh and measure anything pricey."],
  comics: ["First appearances and landmark stories, grade (0.5-10), page quality and demand.", "CGC and CBCS grade comics.", "Bags and boards, stored upright, away from sunlight and damp.", "Reprints that look original, and restoration (color touch, trimming) passed off as untouched."],
  cards: ["The player or character, rookie cards, short prints, parallels, autographs and condition (centering, corners, edges, surface).", "PSA, BGS (Beckett) and SGC grade cards.", "Penny sleeves and top loaders; keep them flat and dry.", "Trimmed edges, re-colored corners and counterfeit autographs."],
  games: ["Complete in box (CIB) vs loose, sealed copies, label and manual condition, and region.", "WATA and VGA grade sealed games.", "Keep boxes out of sunlight; protect labels.", "Reproduction cartridges and resealed boxes."],
  toys: ["Original packaging and its condition, every accessory, and the line or wave.", "AFA grades carded figures.", "Keep packaging out of sunlight and crush-free.", "Reproduction parts and figures put back on cards."],
  watches: ["Brand and reference, condition, original parts, service history, and box and papers.", "No grading scale - documents and a watchmaker's check matter most.", "Service on schedule; keep the papers with the watch.", "Replicas and swapped dials, hands or movements - ask for serial numbers and papers."],
  jewelry: ["Metal and purity marks (14k, 925...), stones and their grading reports, the maker and condition.", "Diamonds and gems get lab reports (GIA is the best known).", "Store pieces apart so they don't scratch each other.", "Plated metal sold as solid, and lab-made stones sold as natural - get a written appraisal for insurance."],
  vinyl: ["The pressing (first press, label, country), the numbers in the run-out groove, and the condition of record and sleeve.", "Records and sleeves are graded by eye (M, NM, VG+, VG...).", "Stand records upright in inner sleeves, away from heat.", "Counterfeit and bootleg pressings of famous albums."],
  antiques: ["Maker's marks, age, rarity, original finish, provenance (where it came from) and condition.", "No single scale - an appraiser's written opinion carries weight.", "Keep pieces out of direct sun and damp; don't refinish.", "Reproductions and \"married\" pieces made from parts of others; restoration usually lowers value."] };
const CLS_REFS = { coins: [["PCGS CoinFacts", "https://www.pcgs.com/coinfacts"], ["NGC Coin Explorer", "https://www.ngccoin.com/coin-explorer/"], ["U.S. Mint - learn", "https://www.usmint.gov/learn"]],
  comics: [["Grand Comics Database", "https://www.comics.org/"], ["Metron", "https://metron.cloud/"]], cards: [["PSA population report", "https://www.psacard.com/pop"]],
  games: [["PriceCharting", "https://www.pricecharting.com/"]], vinyl: [["Discogs", "https://www.discogs.com/"]] };
const CLS_KIND_ROWS = ["What raises value", "Grading", "Care", "Fakes to watch for"];
let CLS_LEARN = "";
function clsAskBtn(q, label = "Ask the AI helper") { return `<button class="cl-ghost cls-wide" data-clsask="${clsE(q)}">${clIco("spark")} ${clsE(label)}</button>`; }
function clsAsk(q) {
  if (!(typeof aiOn === "function" && aiOn()) || typeof askDayHub !== "function") { toast(clAiMissing().replace("Snap & Value's AI helper", "The AI helper").replace("Snap & Value's AI", "The AI helper")); return; }
  hideCl(); askDayHub(q);
}
function clsLearnHtml() {
  const T = clsTracked().filter(s => CLS_GUIDES[s.id]), kinds = [...new Set([...cl().cats, ...clItems().map(it => it.cat)])].filter(k => CLS_KIND[k]);
  const order = CLS_LEARN ? [...T.filter(s => s.id === CLS_LEARN), ...T.filter(s => s.id !== CLS_LEARN)] : T;
  const guide = (s, open) => `<details class="cl-box cls-guide" ${open ? "open" : ""}><summary><b>${clsCatIco(s.cat)} ${clsE(s.name)}</b><small>${clsE(s.span)}</small></summary>
      ${CLS_GUIDES[s.id].map(([h, t]) => `<div class="cls-rg"><b>${clsE(h)}</b><small>${clsE(t)}</small></div>`).join("")}
      <div class="cls-rg"><b>Key pieces</b><small>${Object.keys(s.keys).map(x => clsE(clsLabel(s, x))).join(" · ")}</small></div>
      ${clsAskBtn(`Teach me more about collecting ${s.name} (${s.span}): how to spot the key pieces, which varieties matter, the fakes to avoid and how to judge condition.`)}</details>`;
  const kind = k => `<details class="cl-box cls-guide"><summary><b>${clCat(k)[2]} ${clsE(clCat(k)[1])}</b><small>the basics</small></summary>
      ${CLS_KIND[k].map((t, i) => `<div class="cls-rg"><b>${CLS_KIND_ROWS[i]}</b><small>${clsE(t)}</small></div>`).join("")}
      ${(CLS_REFS[k] || []).length ? `<div class="cl-links">${CLS_REFS[k].map(([n, u]) => `<a class="cl-ghost" href="${clsE(u)}" target="_blank" rel="noopener">${clIco("link")} ${clsE(n)}</a>`).join("")}</div>` : ""}
      ${clsAskBtn(`What should I know about collecting ${clCat(k)[1].toLowerCase()}? What raises value, how is condition judged, and which fakes should I watch for?`)}</details>`;
  return `<p class="cl-hint">Plain guides for what you collect - the sets you track and the kinds of pieces you keep. Facts only; the AI helper goes deeper when you ask.</p>
    ${order.map((s, i) => guide(s, i === 0)).join("")}
    ${!T.length ? `<div class="cl-box"><p class="cl-hint">Track a set (Lincoln cents, Buffalo nickels, Morgan dollars, Amazing Spider-Man) to get its guide here.</p><button class="cl-ghost cls-wide" data-cltab="sets">${clIco("target")} Pick a set</button></div>` : ""}
    ${kinds.map(kind).join("")}
    <div class="cl-box"><h3>Why Pieces Get Valuable</h3>${CLS_TERMS.map(([t, d]) => `<div class="cls-rg"><b>${clsE(t)}</b><small>${clsE(d)}</small></div>`).join("")}
      <div class="cls-rg"><b>Survival and high grades</b><small>A piece can be common worn but scarce in top condition - few survive untouched, and that's where prices jump.</small></div></div>`;
}
// "Why it's collectible" on a piece's page: the set facts it matches (our data), its own notes, and the AI helper on request
function clsSlotOf(it) { if (!it || it.sold) return null; for (const s of clsAll()) { const slot = clsMatcher(s)(it); if (slot) return { s, slot }; } return null; }   // any copy (12/01)
function clsWhyHtml(it) {
  const hit = clsSlotOf(it), k = hit && hit.s.keys[hit.slot], st = hit ? cl().sets[hit.s.id] : null;
  const lines = [];
  if (k) lines.push(`<div class="cls-rg"><span class="cls-badge key">${clsE(k[0])}</span><small>${clsE(k[1])}</small></div>`);
  if (it.key && (!k || it.key !== k[0])) lines.push(`<div class="cls-rg"><span class="cls-badge key">${clsE(it.key)}</span><small>Your key note.</small></div>`);
  if (hit) lines.push(`<div class="cls-rg"><b>Part of ${clsE(hit.s.name)} (${clsE(hit.s.span)})</b><small>${CLS_GUIDES[hit.s.id] ? clsE(CLS_GUIDES[hit.s.id][0][1]) : "Your own set."}</small></div>`);
  if (it.rarity) lines.push(`<div class="cls-rg"><b>Rarity</b><small>${clsE(it.rarity)}</small></div>`);
  const q = `Why is my ${[it.year, it.t, it.ed, it.grade].filter(Boolean).join(" ")} collectible? What makes it scarce or wanted, which varieties exist, and what fakes should I watch for?`;
  return `<div class="cl-box"><h3>Why It's Collectible</h3>${lines.join("") || `<p class="cl-hint">Nothing on file for this piece yet.</p>`}
    <div class="cl-btns">${hit && !(st && st.on) && !hit.s.custom ? `<button class="cl-ghost" data-clstrack="${clsE(hit.s.id)}">${clIco("target")} Track ${clsE(hit.s.name)}</button>` : hit && CLS_GUIDES[hit.s.id] ? `<button class="cl-ghost" data-clslearn="${clsE(hit.s.id)}">📘 Learn about this set</button>` : ""}
      <button class="cl-ghost" data-clsask="${clsE(q)}">${clIco("spark")} Ask why</button></div></div>`;
}

// ------------------------------------------------------------ COLLECTOR RADAR (Scott's note: flag keys, gaps and grading chances in what they have)
const CLS_GRADED = /\b(PCGS|NGC|ANACS|ICG|CAC|CGC|CBCS|PSA|BGS|BECKETT|SGC|WATA|VGA|AFA)\b/i;
const CLS_GRADE_AT = 100;          // a raw piece valued at $100+ is worth running through the grading calculator (the person types the real fees)
function clsRadar() {
  const keys = clsKeyItems(), fits = [], grade = clItems().filter(it => !it.cert && !CLS_GRADED.test(it.grade) && clVal(it) >= CLS_GRADE_AT).sort((a, b) => clVal(b) - clVal(a));
  for (const s of CLS_SETS) { const n = Object.keys(clsAuto(s)).length; if (n && !(cl().sets[s.id] || {}).on) fits.push({ s, n }); }
  return { keys, fits, grade, n: keys.length + fits.length + grade.length };
}
function clsRadarHtml() {
  const R = clsRadar();
  return `<p class="cl-hint">What in your collection deserves a closer look - from the pieces you've added and the sets in this app.</p>
    <div class="cl-box"><h3>♛ Possible Keys <small>review</small></h3>${R.keys.length ? R.keys.map(({ it, k }) => `<button class="cl-row" data-clitem="${clsE(it.id)}">${clThumb(it)}<span class="grow"><b>${clsE(it.t)}</b><small>${clsE(k[0])}${k[1] ? " - " + clsE(k[1]) : ""}</small></span><em>›</em></button>`).join("")
      : `<p class="cl-hint">No key pieces spotted yet.</p>`}</div>
    <div class="cl-box"><h3>🧩 Fits a Set <small>wanted</small></h3>${R.fits.length ? R.fits.map(({ s, n }) => `<div class="cls-setrow"><span class="cl-thumb"><i>${clsCatIco(s.cat)}</i></span><span class="grow"><b>${clsE(s.name)}</b><small>You have ${clPl(n, "piece")} that ${n === 1 ? "fits" : "fit"} - see what's missing</small></span><button class="cl-chip" data-clstrack="${clsE(s.id)}">Track</button></div>`).join("")
      : `<p class="cl-hint">${clsTracked().length ? "Your pieces already count toward the sets you track." : "No pieces match a built-in set yet."}</p>`}</div>
    <div class="cl-box"><h3>🔍 Grading Worth Checking <small>analyze</small></h3><p class="fine">Not graded and valued at ${clMoney(CLS_GRADE_AT)} or more. The calculator weighs a graded price against the fees you type.</p>
      ${R.grade.length ? R.grade.map(it => `<button class="cl-row" data-clgrade="${clsE(it.id)}">${clThumb(it)}<span class="grow"><b>${clsE(it.t)}</b><small>${clsE(clRange(clLast(it)))} · ${clSrcShort(clLast(it).src)}</small></span><em>›</em></button>`).join("") : `<p class="cl-hint">Nothing to check right now.</p>`}</div>`;
}
function clsRadarHome() {
  const R = clsRadar(); if (!R.n) return "";
  const bit = (n, i, w) => n ? `<span>${i} <b>${n}</b> ${w}</span>` : "";
  return `<button class="cl-box cls-radarbox" data-cltab="radar"><h3>📡 Collector Radar <span class="cl-link">Open ›</span></h3><span class="cls-radarbits">${bit(R.keys.length, "♛", R.keys.length === 1 ? "possible key" : "possible keys")}
    ${bit(R.fits.length, "🧩", R.fits.length === 1 ? "set you don't track" : "sets you don't track")}${bit(R.grade.length, "🔍", "grading check" + (R.grade.length === 1 ? "" : "s"))}</span></button>`;
}
function clsRadarNote(it) {        // the toast after adding a piece: what the radar sees in it
  const hit = clsSlotOf(it); if (!hit) return it.key ? `♛ Added - marked as a key: ${it.key}` : "";
  const k = hit.s.keys[hit.slot], on = (cl().sets[hit.s.id] || {}).on;
  if (k) return `♛ ${k[0]}! ${clsFull(hit.s, hit.slot)} - ${on ? "counts toward your set" : "track " + hit.s.name + " on Sets"}`;
  if (on) { const p = clsProg(hit.s); return `🧩 Counts toward ${hit.s.name} (${p.have} of ${p.total})`; }
  return hit.s.custom ? "" : `🧩 Fits ${hit.s.name} - track the set to see what's missing`;
}
// ------------------------------------------------------------ 12/12 THE NEED LIST AT SNAP TIME (what's missing from the tracked sets + the Watchlist)
const CLS_FAKE = /\b(copy of|fake|counterfeit)\b/i;
const clsOddTxt = it => { const t = clsSays(it); return clsCopyWord(t) ? "copy" : CLS_LOTW.test(t) ? "lot" : CLS_FAKE.test(t) ? "fake" : ""; };   // in one name and not the other: never "sure"
const CLS_FILLER = ["the", "a", "an", "of", "and", "in", "with", "comic", "comics", "coin", "coins", "card", "cards", "vol", "volume", "no"];
const clsWordSet = t => new Set(clvNorm(t).split(" ").filter(z => z && !/\d/.test(z) && !CLS_FILLER.includes(z) && (z.length > 1 || z === "x")));
// Is the new piece `p` the one named `w.t`? "same" = sure, "maybe" = ask, "" = no. Numbers decide: another issue, year or mint mark is another piece.
function clsNameFit(p, w) {
  const a = clsRead(p), b = clsRead({ t: w.t, ed: w.ed || "", maker: w.maker || "", year: w.year || "" }), coin = p.cat === "coins", ya = Number(a.y), yb = Number(b.y);
  if (a.issue && b.issue && Number(a.issue) !== Number(b.issue)) return "";
  if (ya && yb && (coin ? ya !== yb : p.cat === "comics" && !(w.year && p.year) ? ya < yb - 1 : Math.abs(ya - yb) > 1)) return "";   // a comic's "(1976)" is the year its run began
  if (coin && a.m && b.m && a.m !== b.m) return "";
  if (a.issue && b.issue && CLS_ANNW.test(clsSays(p)) !== CLS_ANNW.test(clsSays(w))) return "";      // Annual #1 isn't #1
  const x = clvNorm(w.t), names = [p.t, `${p.year || ""} ${p.t}`, `${p.t} ${p.year || ""}`].map(clvNorm), cats = !w.cat || w.cat === p.cat || w.cat === "antiques";   // "antiques" = no kind picked
  const soft = (coin && (a.m !== b.m || a.vdb !== b.vdb)) || (a.issue && !b.issue) || clsOddTxt(p) !== clsOddTxt(w);
  if (x.length >= 6 && (names.includes(x) || (/\d/.test(x) && names.some(n => (" " + n + " ").includes(" " + x + " "))))) return cats && !soft ? "same" : "maybe";
  if (!cats) return "";
  if (names.some(n => clvSame(n, w.t))) return "maybe";         // the photo says less than the wanted piece ("Amazing Spider-Man", no number)
  const A = clsWordSet(p.t), B = clsWordSet(w.t), both = [...A].filter(z => B.has(z));
  return both.some(z => z.length >= 3) && both.length / Math.min(A.size, B.size) >= 0.75 ? "maybe" : "";
}
const clsByNumber = s => !s.custom || !!s.run || s.slots.every(x => /^(?:Annual )?#\d+$/i.test(x));   // a slot is ONE piece (an issue, a date) - not "Rookie card"
/* What adding the piece `p` ({ t, cat, year, maker, ed } - or a saved piece: it never counts itself) would do to the need list:
 * marks = missing slots of tracked sets it fills · watch = watched pieces it is · asks = the less sure ones (how: "unticked" by hand, "set" =
 * his own run's number under a shorter name, "like" = a reprint or a lot: count it?, "watch") · have / maybe = copies already here · tick = ticked by hand, no piece behind it ·
 * fit = a set in this app he doesn't track · key = why it's a key piece (the set's facts). `yes` / `no` = the questions already answered, by id. */
function clsNeed(p, yes, no) {
  yes = yes || {}; no = no || {};
  const C = cl(), N = { marks: [], watch: [], asks: [], have: [], maybe: [], tick: "", fit: null, key: null, stays: false };
  if (!p || !clTxt(p.t)) return N;
  const L = clItems().filter(it => it.id !== p.id), slots = {}, ms = {}, sets = {}, have = new Map(), all = clsAll(), liked = new Map();
  // a reprint / facsimile / lot of a missing slot: counts only if he says so (the hand tick). The watched original stays watched either way.
  const like = (s, slot, real) => { const id = s.id + "|" + slot, t = clsFull(s, slot), st = C.sets[s.id] || {}; liked.set(id, t); if (real) return;
    if ((st.have || {})[slot]) N.tick = t;
    else if (yes[id]) { N.marks.push({ s, slot, id, name: t, tick: true }); if (C.watch[id]) N.stays = true; }
    else if (!no[id]) N.asks.push({ id, t, how: "like", word: clsNotIt(s, slot, p), n: 1 }); };
  for (const s of all) {
    const m = clsMatcher(s), slot = m(p), st = C.sets[s.id] || {}; sets[s.id] = s;
    if (!slot) { const lk = st.on === true ? m.like(p) : ""; if (lk) like(s, lk, L.some(it => m(it) === lk)); continue; }
    slots[s.id] = slot; ms[s.id] = m;
    const id = s.id + "|" + slot, mine = L.filter(it => m(it) === slot), name = clsFull(s, slot);
    if (clsByNumber(s)) mine.forEach(it => have.set(it.id, it));
    if (s.keys[slot]) N.key = s.keys[slot];
    if (st.on !== true) { if (!N.fit && !s.custom && !mine.length) N.fit = s; continue; }
    if ((st.not || {})[slot]) { if (yes[id]) N.marks.push({ s, slot, id, name, untick: true }); else if (!no[id]) N.asks.push({ id, t: name, how: "unticked", n: 1 }); }
    else if (!mine.length && !(st.have || {})[slot]) N.marks.push({ s, slot, id, name });
    else if (!mine.length) N.tick = name;
  }
  // His own runs are often named by year - "Captain Marvel (1968)" - and a photo says "Captain Marvel #17": the number fits, the name is shorter. Ask.
  const r = clsRead(p), base = clsBase(clSeriesOf(p).replace(CLS_COPYW, " ")), asks0 = [...liked.keys()]; let near = [];
  if (r.issue && base) for (const s of all) {
    if ((C.sets[s.id] || {}).on !== true || slots[s.id] || asks0.some(id => id.startsWith(s.id + "|")) || !s.custom || s.cat !== p.cat || !clsByNumber(s) || clsBase(s.name) !== base) continue;
    const m = clsMatcher(s), ann = /\bannual\b/i.test(p.t) && !/\bannual\b/i.test(s.name) ? "Annual " : "", y0 = Number((s.name.match(/\b(1[89]\d\d|20\d\d)\b/) || [])[1]) || 0, y = Number(r.y) || 0;
    const at = t => m({ ...p, t }) || m.like({ ...p, t }), slot = at(`${s.name} ${ann}#${Number(r.issue)}`); if (!slot || (y0 && y && y < y0 - 1)) continue;
    const t = clsFull(s, slot); if (at(t) !== slot) continue;
    near.push({ s, slot, t, y0, id: s.id + "|" + slot, mine: L.filter(it => m(it) === slot) });
  }
  const again = !!clsCopyWord(clsSays(p));                      // two runs of one name: the one its year points to - a reprint's year says nothing, so the first run
  if (near.length > 1 && (again || Number(r.y))) near = near.filter(x => x.y0 === Math[again ? "min" : "max"](...near.map(z => z.y0)));
  for (const x of near) { const st = C.sets[x.s.id] || {}, w = clsNotIt(x.s, x.slot, p); if (w) { if (w !== "annual") like(x.s, x.slot, x.mine.length); continue; }
    if (x.mine.length) N.maybe.push(...x.mine); else if (!(st.have || {})[x.slot] && !no[x.id]) N.asks.push({ id: x.id, t: x.t, how: "set", n: 1 }); }
  const asked = new Set(N.asks.map(x => x.id));
  for (const [id, w] of Object.entries(C.watch)) {
    if (liked.has(id) || [...liked.values()].some(t => clsNameFit({ t, cat: p.cat, year: "", ed: "", maker: "" }, w) === "same")) continue;   // he's watching for the real one
    const k = id.indexOf("|"), s = k > 0 ? sets[id.slice(0, k)] : null, slot = s ? id.slice(k + 1) : ""; let fit = "";
    if (s && slots[s.id]) { if (slots[s.id] !== slot) continue; fit = ((C.sets[s.id] || {}).not || {})[slot] ? "maybe" : "same"; } else fit = clsNameFit(p, w);
    if (fit === "same" || (fit && yes[id])) N.watch.push({ id, t: w.t });
    else if (fit && !no[id] && !asked.has(id)) { const b = clsRead({ t: w.t, ed: "", maker: "", year: "" }); N.asks.push({ id, t: w.t, how: "watch", word: clsCopyWord(clsSays(w)) ? "" : clsCopyWord(clsSays(p)), n: (r.issue && b.issue) || (r.y && b.y) ? 1 : 0 }); }
  }
  if (N.asks.length > 2) N.asks = N.asks.filter(x => x.n).slice(0, 2);                     // too little to go on: no guessing game
  for (const it of L) {
    if (have.has(it.id) || it.cat !== p.cat || clsOddTxt(it) !== clsOddTxt(p) || Object.keys(slots).some(id => { const z = ms[id](it); return z && z !== slots[id]; })) continue;
    const fit = clsNameFit(p, it); if (!fit) continue; const b = clsRead(it);
    if (fit === "same" && (/\d/.test(it.t) || it.year)) have.set(it.id, it); else if (((r.issue && b.issue) || (r.y && b.y)) && !N.maybe.includes(it)) N.maybe.push(it);
  }
  N.have = [...have.values()]; if (N.have.length) N.maybe = [];
  return N;
}
// The marking off itself, as the piece is saved. U remembers what it changed (the watched pieces whole, their order, the hand unticks) for Undo.
function clsTakeOff(p, yes, no, U) {
  const N = clsNeed(p, yes, no), W = cl().watch;
  if (!U.order) U.order = Object.keys(W);
  for (const m of N.marks) { const st = clsSt(m.s.id); if ((m.untick || m.tick) && st.not[m.slot]) { delete st.not[m.slot]; U.not.push([m.s.id, m.slot]); }
    if (m.tick) { st.have[m.slot] = 1; U.have.push([m.s.id, m.slot]); } }
  for (const x of N.watch) { const w = W[x.id]; if (!w) continue; U.watch[x.id] = JSON.parse(JSON.stringify(w));
    if ((w.comps || []).length) p.comps = clComps([...w.comps, ...(p.comps || [])]);          // the sales he saved for it stay with the piece
    delete W[x.id]; }
  return N;
}
const clsOffNames = N => [...N.marks.map(m => { const p = clsProg(clsSet(m.s.id) || m.s); return `${m.name} (${p.have} of ${p.total})`; }),
  ...N.watch.filter(x => !N.marks.some(m => m.id === x.id)).map(x => `${x.t} (watchlist)`)];
function clsPutBack(U) {
  const W = cl().watch, now = { ...W };
  for (const [sid, slot] of U.have) if (clsSet(sid)) delete clsSt(sid).have[slot];
  for (const [sid, slot] of U.not) if (clsSet(sid)) clsSt(sid).not[slot] = 1;
  if (!Object.keys(U.watch).length) return;
  for (const k of Object.keys(W)) delete W[k];                  // in place, in the order it had; what he added since goes after
  for (const k of U.order) { const w = U.watch[k] || now[k]; if (w) W[k] = w; }
  for (const [k, w] of Object.entries(now)) if (!W[k]) W[k] = w;
}
const clsGradeTxt = g => String(g || "").replace(/ \(photo guess\)$/, ", photo guess");
const clsCopiesTxt = L => { const g = [...new Set(L.map(it => clsGradeTxt(it.grade)).filter(Boolean))].slice(0, 3); return `${L.length === 1 ? "1 copy" : L.length + " copies"}${g.length ? ` (${g.join(", ")})` : ""}`; };
// The ONE need-list line + its questions. row = "" (the result card), a row number (several pieces), or "@<piece id>" (already added: only the
// questions). run = { n: { set id: pieces already counted }, ids } - rows above this one in the same snap.
function clsAsksHtml(asks, row) {
  return asks.map(a => `<div class="cls-need ask"><span>${a.how === "unticked" ? `You unticked <b>${clsE(a.t)}</b> by hand. Is this the one?` : a.how === "set" ? `Is this <b>${clsE(a.t)}</b>, missing from your set?`
    : a.how === "like" ? `Looks like a ${a.word === "lot" ? `lot with <b>${clsE(a.t)}</b> in it` : `${a.word} of <b>${clsE(a.t)}</b>`}. Count it for your set?`
    : `${a.word ? `Looks like a ${a.word}. ` : ""}Is this the one on your watchlist: <b>${clsE(a.t)}</b>?`}</span><span class="cls-nbtn"><button type="button" class="cl-chip gold" data-clneed="${clsE(`yes:${row}:${a.id}`)}">Yes, ${a.how === "like" ? "count it" : "mark it off"}</button>
      <button type="button" class="cl-chip" data-clneed="${clsE(`no:${row}:${a.id}`)}">No</button></span></div>`).join("");
}
function clsNeedHtml(N, row, run) {
  const ids = [...N.marks, ...N.watch].map(x => x.id), twin = run && ids.length && ids.every(id => run.ids.has(id)); let line = "", cls = "have", ico = "📚";
  if (twin) line = "A second copy - the one above marks it off";
  else if (N.marks.length || N.watch.length) { cls = "yes"; ico = "🎯";
    const bits = N.marks.map(m => { const p = clsProg(m.s), h = p.have + (run ? run.n[m.s.id] || 0 : 0); return `${clsE(m.s.run && m.s.run.length > 1 ? m.name + "," : m.s.name)} ${h} → ${h + 1} of ${p.total}`; });   // several volumes: say which one
    line = N.marks.length && N.marks.every(m => m.tick) && !N.watch.length ? `<b>Counts for your set</b> - adding it ticks it off (${bits.join("; ")})${N.stays ? ". It stays on your watchlist" : ""}`
      : `<b>On your need list</b> - adding it ${N.marks.length ? `marks it off (${bits.join("; ")})${N.watch.length ? " and takes it off your watchlist" : ""}` : `takes ${N.watch.map(x => clsE(x.t)).join(" and ")} off your watchlist`}`
      + (N.have.length ? `. You already have ${clsE(clsCopiesTxt(N.have))}` : ""); }
  else if (N.have.length) line = `You already have ${clsE(clsCopiesTxt(N.have))}`;
  else if (!N.asks.length) {
    if (N.maybe.length) line = `You may already have this one: ${N.maybe.slice(0, 2).map(it => clsE(it.t + (it.grade ? ` (${clsGradeTxt(it.grade)})` : ""))).join(", ")}`;
    else if (N.tick) line = `You already ticked ${clsE(N.tick)} as yours`;
    else if (N.fit) { cls = "fit"; ico = "🧩"; line = `Fits ${clsE(N.fit.name)} - track the set?</span><span class="cls-nbtn"><button type="button" class="cl-chip gold" data-clneed="${clsE(`track:${row}:${N.fit.id}`)}">Track it</button>`; }
  }
  if (run && !twin) { ids.forEach(id => run.ids.add(id)); N.marks.forEach(m => { run.n[m.s.id] = (run.n[m.s.id] || 0) + 1; }); }
  const asks = run ? N.asks.filter(a => a.how !== "like" || !run.ids.has(a.id)) : N.asks;      // the real one is in this same snap: nothing to ask
  return (line ? `<div class="cls-need ${cls}"><i aria-hidden="true">${ico}</i><span>${line}</span></div>` : "") + clsAsksHtml(asks, row);
}
// ------------------------------------------------------------ the grade a set's missing pieces are priced for (11/29: approximate prices for what they don't have)
const CLS_GRADES = { coins: ["Good (G)", "Fine (F)", "Very Fine (VF)", "Extremely Fine (XF)", "About Uncirculated (AU)", "Uncirculated (MS 60-63)", "Choice Uncirculated (MS 64-65)"],
  comics: ["Good (2.0)", "Very Good (4.0)", "Fine (6.0)", "Very Fine (8.0)", "Near Mint (9.4)"] };
const clsGrades = s => CLS_GRADES[s.cat] || ["Fair", "Good", "Excellent", "Mint"];

const CLS_PANES = { runlink: clsRunLinkHtml, sets: clsSetsHtml, set: clsSetHtml, missing: clsMissingHtml, keys: clsKeysHtml, rarity: clsRarityHtml, research: clsResearchHtml,
  watch: clsWatchHtml, sellpick: clsSellPickHtml, notices: clsNoticesHtml, learn: clsLearnHtml, radar: clsRadarHtml };

// ------------------------------------------------------------ AI estimates for missing / watched pieces (relay crefresh: 10 a credit)
async function clsEstimate(kind) {
  if (CLS_RUN && CLS_RUN.busy) return;
  const W = cl().watch, list = kind === "watch"
    ? Object.entries(W).filter(([, w]) => !(w.vals || []).length).map(([id, w]) => ({ id, category: clCat(w.cat)[1], name: w.t }))
    : clsMissing().filter(m => !m.est && (CLS_MF === "all" || ({ keys: !!m.key, watch: m.watch, coins: m.s.cat === "coins", comics: m.s.cat === "comics" })[CLS_MF])
        && (!CLS_MQ || m.name.toLowerCase().includes(CLS_MQ.toLowerCase()))).slice(0, 50).map(m => ({ id: m.id, category: clCat(m.s.cat)[1], name: m.name, grade: clsSt(m.s.id).g || "" }));
  const R = CLS_RUN = { busy: true, msg: "", done: 0, used: 0, err: "" };
  for (let i = 0; i < list.length; i += 10) {
    if (clOut()) { R.err = "You've used this month's AI credits."; break; }
    const g = list.slice(i, i + 10); R.msg = `Pricing ${i + 1}-${i + g.length} of ${list.length}…`; showCl();
    try {
      const j = await aiCall("crefresh", JSON.stringify({ items: g.map(x => ({ id: x.id, category: x.category, name: x.name, grade: x.grade || undefined, value: "not valued" })) }));
      R.used++; clCredSet(j.cl_left, j.cl_total);
      const a = typeof aiJSON === "function" ? aiJSON(j.text) : null;
      for (const x of (a && Array.isArray(a.items) ? a.items : [])) {
        const lo = clNum(x.low), hi = Math.max(clNum(x.high), lo); if (!lo && !hi) continue;
        const v = { d: today(), lo: lo || hi, hi: hi || lo, src: "ai" }, id = String(x.id);
        if (kind === "watch") { if (W[id]) { W[id].vals = (W[id].vals || []).concat([v]).slice(-12); R.done++; } }
        else { const k = id.indexOf("|"), s = clsSet(id.slice(0, k)), y = g.find(z => z.id === id); if (s && y) { if (y.grade) v.g = y.grade; clsSt(s.id).est[id.slice(k + 1)] = v; R.done++; } }
      }
      save();
    } catch (e) { R.err = clIsOutErr(e) ? "You've used this month's AI credits." : "The AI helper stopped (" + (e.message || "try again") + ")."; if (clIsOutErr(e)) clCredSet(0); break; }
  }
  R.busy = false; showCl(); render();
}
async function clsResearchAi() {
  const q = CLS_RQ; if (!q) return;
  CLS_RAI = { q, busy: true }; showCl();
  try {
    const j = await aiCall("crefresh", JSON.stringify({ items: [{ id: "r1", category: clCat(CLS_RCAT || "antiques")[1], name: q, value: "not valued" }] }));
    clCredSet(j.cl_left, j.cl_total);
    const a = typeof aiJSON === "function" ? aiJSON(j.text) : null, x = a && Array.isArray(a.items) ? a.items[0] : null;
    const lo = x ? clNum(x.low) : 0, hi = x ? Math.max(clNum(x.high), lo) : 0;
    CLS_RAI = lo || hi ? { q, v: { d: today(), lo: lo || hi, hi: hi || lo, src: "ai" }, note: x && x.note ? String(x.note).slice(0, 160) : "" } : { q, err: "Too little to go on - try adding the year, grade or edition." };
  } catch (e) { CLS_RAI = { q, err: clIsOutErr(e) ? "You've used this month's AI credits." : "The AI helper stopped (" + (e.message || "try again") + ")." }; if (clIsOutErr(e)) clCredSet(0); }
  showCl();
}

// ------------------------------------------------------------ clicks + forms (collection.js asks these first)
function clsClick(ds) {
  if (ds.clsset) { CLS_CUR = ds.clsset; CLS_SV = "all"; CL_ARM = ""; CLS_ED = null; showCl("set"); return true; }
  if (ds.clsed) { const s = clsSet(ds.clsed); if (!s || !(s.cat === "comics" || s.custom)) return true;             // 12/05 the Change form: comics -> volumes, your own list -> the list
    const run = s.cat === "comics" ? s.run || clsRunOf(s.slots) || (s.custom ? null : [{ v: 1, iss: [], a: 0 }]) : null;
    CLS_ED = { id: s.id, rows: run ? run.map(clsRowOf) : null, open: false, paste: "" }; showCl(); return true; }
  if (ds.clsedx) { CLS_ED = null; showCl(); return true; }
  if (ds.clsrunlink) { const L = CL_RUNLINK || []; let n = 0, first = "", full = 0;   // 12/05 later: the volumes link, after his tap
    for (const x of L) { const m = clsRunLinkMatch(x); let id = m ? m.id : "";
      if (!id) { const C = cl(); if (C.custom.length >= 20) { full++; continue; } id = "x" + uid(); C.custom.push({ id, name: x.name, cat: "comics", slots: clsRunSlots(x.run), find: x.name, run: x.run }); }
      clsSt(id).on = true; const c = cl().custom.find(z => z.id === id); if (!c) continue;            // cl() rebuilds the list - find it after
      c.name = x.name; c.find = x.name; c.run = x.run; c.slots = clsRunSlots(x.run); n++; first = first || id; }
    CL_RUNLINK = null; save(); toast(n ? `📚 ${clPl(n, "set")} set up with ${n === 1 ? "its" : "their"} volumes${full ? ` - ${full} left out (20 sets at most)` : ""}` : "20 of your own sets at most");
    CL_STACK = []; if (first) { CLS_CUR = first; CLS_SV = "all"; showCl("set", false); } else showCl("sets", false); render(); return true; }
  if (ds.clsrunlinkx) { CL_RUNLINK = null; CL_STACK = []; showCl("sets", false); return true; }
  if (ds.clsvadd) { if (!CLS_ED || !CLS_ED.rows) return true; clsRowsRead();
    if (CLS_ED.rows.length < 20) { const used = new Set(CLS_ED.rows.map(x => Number(x.v))); let v = 1; while (used.has(v)) v++; CLS_ED.rows.push({ v: String(v), y: "", i: "", a: "", n: "", o: "" }); }
    showCl(); return true; }
  if (ds.clsvdel !== undefined) { if (!CLS_ED || !CLS_ED.rows) return true; clsRowsRead(); CLS_ED.rows.splice(Number(ds.clsvdel), 1); if (!CLS_ED.rows.length) CLS_ED.rows.push({ v: "1", y: "", i: "", a: "", n: "", o: "" }); showCl(); return true; }
  if (ds.clsvpaste) { if (!CLS_ED || !CLS_ED.rows) return true; clsRowsRead(); const s = clsSet(CLS_ED.id); if (!s) return true;
    const rows = clsPasteRows(CLS_ED.paste, CLS_ED.name || s.name);
    if (!rows.length) { CLS_ED.open = true; showCl(); toast("No volumes found in that list - one volume a line, like Vol. 2 (1999-2000): 11 issues"); return true; }
    CLS_ED.rows = rows; CLS_ED.open = false; CLS_ED.paste = ""; showCl(); toast(`Filled in ${clPl(rows.length, "volume")} - check them, then Save`); return true; }
  if (ds.clsedreset) { const s = CLS_ED && clsSet(CLS_ED.id); if (!s || s.custom) return true;
    delete clsSt(s.id).run; CLS_ED = null; save(); toast(`${s.name}: back to the standard checklist`); showCl(); render(); return true; }
  if (ds.clstrack) { const s = clsSet(ds.clstrack); if (s) { clsSt(s.id).on = true; save(); toast(`🎯 Tracking ${s.name}`); CLS_CUR = s.id; showCl("set"); render(); } return true; }
  if (ds.clsuntrack) { if (CL_ARM !== "untrack:" + ds.clsuntrack) { CL_ARM = "untrack:" + ds.clsuntrack; showCl(); return true; }
    clsSt(ds.clsuntrack).on = false; CL_ARM = ""; save(); CL_STACK = []; showCl("sets", false); render(); return true; }
  if (ds.clsdelset) { if (CL_ARM !== "delset:" + ds.clsdelset) { CL_ARM = "delset:" + ds.clsdelset; showCl(); return true; }
    const C = cl(); C.custom = C.custom.filter(c => c.id !== ds.clsdelset); delete C.sets[ds.clsdelset]; CL_ARM = ""; save(); CL_STACK = []; showCl("sets", false); render(); return true; }
  if (ds.clssv) { CLS_SV = ds.clssv; showCl(); return true; }
  if (ds.clsslot) { const s = clsSet(CLS_CUR); if (!s) return true; const st = clsSt(s.id), x = ds.clsslot, auto = clsAuto(s)[x], had = (auto && !st.not[x]) || st.have[x];
    if (had) { delete st.have[x]; if (auto) st.not[x] = 1; } else { delete st.not[x]; if (!auto) st.have[x] = 1; }
    save(); showCl(); render(); return true; }
  if (ds.clsmf) { CLS_MF = ds.clsmf; showCl(); return true; }
  if (ds.clsp) { CLS_PRICE = CLS_PRICE === ds.clsp ? "" : ds.clsp; showCl(); return true; }
  if (ds.clsmissing) { CLS_MF = ds.clsmissing; CLS_MQ = ""; showCl("missing"); return true; }
  if (ds.clswatch) { const W = cl().watch, id = ds.clswatch;
    if (W[id]) delete W[id]; else { const m = clsMissing().find(x => x.id === id); if (m) W[id] = { t: m.name, cat: m.s.cat, note: m.key ? m.key[0] + " · " + m.s.name : m.s.name, at: Date.now(), vals: m.est ? [m.est] : [] }; }
    save(); showCl(); render(); return true; }
  if (ds.clsgot) { const k = ds.clsgot.indexOf("|"), s = clsSet(ds.clsgot.slice(0, k)), x = ds.clsgot.slice(k + 1); if (s) { const st = clsSt(s.id); delete st.not[x]; st.have[x] = 1; delete cl().watch[ds.clsgot]; save(); toast(`✓ ${clsFull(s, x)}`); showCl(); render(); } return true; }
  if (ds.clsunwatch) { delete cl().watch[ds.clsunwatch]; save(); showCl(); render(); return true; }
  if (ds.clswgot) { const id = ds.clswgot, w = cl().watch[id]; if (!w) return true; const k = id.indexOf("|"), s = k > 0 ? clsSet(id.slice(0, k)) : null;
    if (s) { const st = clsSt(s.id); st.have[id.slice(k + 1)] = 1; delete cl().watch[id]; save(); toast(`✓ ${w.t}`); showCl(); render(); }
    else { delete cl().watch[id]; save(); CL_DRAFT = { img: "", f: { cat: w.cat, t: w.t }, ai: null }; CL_CUR = ""; showCl("edit"); }
    return true; }
  if (ds.clsest) { clsEstimate(ds.clsest); return true; }
  if (ds.clsask) { clsAsk(ds.clsask); return true; }
  if (ds.clslearn) { CLS_LEARN = ds.clslearn; showCl("learn"); return true; }
  if (ds.clsrai) { clsResearchAi(); return true; }
  if (ds.clsrwatch) { if (!CLS_RQ) return true; const id = "w" + uid(); cl().watch[id] = { t: CLS_RQ, cat: CLS_RCAT || "antiques", note: "", at: Date.now(), vals: CLS_RAI && CLS_RAI.q === CLS_RQ && CLS_RAI.v ? [CLS_RAI.v] : [] };
    save(); toast("☆ On your watchlist"); showCl("watch"); render(); return true; }
  if (ds.clsradd) { if (!CLS_RQ) return true; const A = CLS_RAI && CLS_RAI.q === CLS_RQ && CLS_RAI.v ? CLS_RAI : null;
    CL_DRAFT = { img: "", f: { cat: CLS_RCAT || "antiques", t: CLS_RQ }, ai: A ? { f: { cat: CLS_RCAT || "antiques", t: CLS_RQ }, lo: A.v.lo, hi: A.v.hi, conf: "low", note: A.note || "", search: CLS_RQ } : null };
    CL_CUR = ""; showCl("edit"); return true; }
  return false;
}
function clsSubmit(f, data) {
  const D = f.dataset;
  if (D.clsmq) { CLS_MQ = clTxt(data.q, 60); showCl(); return true; }
  if (D.clsprice) { const id = D.clsprice, k = id.indexOf("|"), s = k > 0 ? clsSet(id.slice(0, k)) : null; if (!s) return true;
    const st = clsSt(s.id), x = id.slice(k + 1), lo = clNum(data.lo), hi = Math.max(clNum(data.hi), lo);
    if (lo || hi) { st.est[x] = { d: today(), lo: lo || hi, hi: hi || lo, src: "me" }; if (st.g) st.est[x].g = st.g; } else delete st.est[x];
    if (cl().watch[id]) { const w = cl().watch[id]; w.vals = (lo || hi) ? (w.vals || []).concat([st.est[x]]).slice(-12) : w.vals; }
    CLS_PRICE = ""; save(); toast(lo || hi ? "Price saved ✓" : "Price cleared"); showCl(); return true; }
  if (D.clsrq) { CLS_RQ = clTxt(data.q, 90); CLS_RCAT = CL_CATS.some(c => c[0] === data.cat) ? data.cat : ""; showCl(); return true; }
  if (D.clswadd) { const t = clTxt(data.t, 90); if (!t) return true; cl().watch["w" + uid()] = { t, cat: CL_CATS.some(c => c[0] === data.cat) ? data.cat : "antiques", note: "", at: Date.now(), vals: [] }; save(); showCl(); render(); return true; }
  if (D.clsnew) {
    const C = cl(), name = clTxt(data.name, 60); if (!name) { toast("Give the set a name"); return true; }
    const cat = CL_CATS.some(c => c[0] === data.cat) ? data.cat : "antiques", fromT = String(data.from ?? "").trim(), to = Math.floor(Number(data.to) || 0);
    const from = fromT === "" ? 1 : Math.max(0, Math.floor(Number(fromT) || 0)), ann = cat === "comics" ? Math.min(99, Math.max(0, Math.floor(Number(data.ann) || 0))) : 0;   // 12/05 #0 allowed
    let slots = String(data.list || "").split(",").map(x => clTxt(x, 40)).filter(Boolean), run = null;
    if (!slots.length && cat === "comics" && ((to && to >= from) || ann)) {     // 12/05 a comic run: issues + annuals + years, more volumes from ✏️
      const [y, y2] = clsYrParse(data.yrs); run = [{ v: 1, iss: to && to >= from ? [[from, Math.min(to, from + 1999 - ann)]] : [], a: ann }];
      if (y) run[0].y = y; if (y2) run[0].y2 = y2; slots = clsRunSlots(run);
    } else if (!slots.length && to && to >= from) slots = Array.from({ length: Math.min(500, to - from + 1) }, (_, i) => "#" + (from + i));
    slots = [...new Set(slots)].slice(0, run ? 2000 : 500);
    if (!slots.length) { toast("Add a range of numbers or a list"); return true; }
    if (C.custom.length >= 20) { toast("20 of your own sets at most"); return true; }
    const id = "x" + uid(), rec = { id, name, cat, slots, find: name }; if (run) rec.run = run; C.custom.push(rec); clsSt(id).on = true;
    save(); toast(`🎯 Tracking ${name}`); CLS_CUR = id; showCl("set"); render(); return true;
  }
  if (D.clsedsave) { const s = clsSet(D.clsedsave); if (!s || !CLS_ED || CLS_ED.id !== s.id) return true;
    clsRowsRead(); const C = cl(), c = s.custom ? C.custom.find(x => x.id === s.id) : null; if (s.custom && !c) return true;
    const name = s.custom ? clTxt(data.name, 60) : s.name; if (!name) { toast("Give the set a name"); return true; }
    const rename = () => { if (c) { if (!c.find || c.find === c.name) c.find = name; c.name = name; } };   // its pieces are found by its name - unless he set something else
    if (!CLS_ED.rows) {                        // your own list
      const slots = [...new Set(String(data.list || "").split(/[,\n]/).map(x => clTxt(x, 40)).filter(Boolean))].slice(0, 500);
      if (!slots.length) { toast("Add at least one piece"); return true; }
      rename(); c.slots = slots; delete c.run; CLS_ED = null; save(); toast("Saved ✓"); showCl(); render(); return true;
    }
    const run = [], seen = new Set(), moves = []; let bad = "";
    for (const x of CLS_ED.rows) {
      const v = Math.floor(Number(x.v)), iss = clsIssParse(x.i).slice(0, 8), a = Math.min(99, Math.max(0, Math.floor(Number(x.a)) || 0)), [y, y2] = clsYrParse(x.y), n = clTxt(x.n, 60);
      if (!iss.length && !a) { if (String(x.i || "").trim()) { bad = `Vol. ${x.v || "?"}: write its issues like 1-75, or 0-10, or 1-11, 672-690`; break; } continue; }
      if (!(v >= 1 && v <= 99)) { bad = "Each volume needs a number from 1 to 99"; break; }
      if (seen.has(v)) { bad = `Two volumes are numbered ${v} - give each its own number`; break; }
      seen.add(v); const R = { v, iss, a }; if (n && n.toLowerCase() !== name.toLowerCase()) R.n = n; if (y) R.y = y; if (y2) R.y2 = y2; run.push(R);
      if (x.o && Number(x.o) !== v) moves.push([Number(x.o), v]);
    }
    if (!bad && !run.length) bad = "Add the issue numbers (like 1-75) or the annuals";
    if (!bad && clsRunN(run) + clsRunA(run) > 2000) bad = "2,000 issues and annuals at most in one set";
    if (bad) { toast(bad); return true; }
    run.sort((p, q) => p.v - q.v);
    if (moves.length) {                         // a volume renumbered: its ticks, prices and watched pieces move with it
      const st = clsSt(s.id), mv = key => { const [kv, rest] = clsVSplit(key), m = moves.find(([o]) => o === kv); return m ? clsVPre(m[1]) + rest : null; };
      for (const k of ["have", "not", "est"]) { const M = st[k], snap = Object.entries(M); for (const [key] of snap) if (mv(key) !== null) delete M[key]; for (const [key, val] of snap) { const nk = mv(key); if (nk !== null) M[nk] = val; } }
      const W = C.watch, pre = s.id + "|", snapW = Object.entries(W).filter(([key]) => key.startsWith(pre));
      for (const [key] of snapW) if (mv(key.slice(pre.length)) !== null) delete W[key];
      for (const [key, w] of snapW) { const nk = mv(key.slice(pre.length)); if (nk !== null) { W[pre + nk] = w; w.t = clsFull({ ...s, run }, nk); } }
    }
    const cc = s.custom ? cl().custom.find(x => x.id === s.id) : null;     // cl() (clsSt above) rebuilds the list of his own sets - find it again
    if (cc) { if (!cc.find || cc.find === cc.name) cc.find = name; cc.name = name; cc.run = run; cc.slots = clsRunSlots(run); } else if (!s.custom) clsSt(s.id).run = run;
    CLS_ED = null; save(); toast(`Saved ✓ ${clsRunSpan(run)}`); showCl(); render(); return true;
  }
  return false;
}
if (typeof document !== "undefined") document.addEventListener("change", e => {
  if (typeof MODE === "undefined" || MODE !== "collection" || !e.target || !e.target.dataset) return;
  if (e.target.dataset.clsms) { CLS_MS = ["set", "key", "name", "price"].includes(e.target.value) ? e.target.value : "set"; showCl(); }
  if (e.target.dataset.clsg) { const s = clsSet(CLS_CUR); if (s) { const v = e.target.value; clsSt(s.id).g = clsGrades(s).includes(v) ? v : ""; save(); showCl(); } }
});
// Ask: the sets they track, how far along, and the key pieces still missing (facts + their own ticks)
const clsContext = () => clsTracked().map(s => { const p = clsProg(s); return { set: s.name, span: s.span, have: p.have, of: p.total,
  missingKeys: s.slots.filter(x => s.keys[x] && !p.h.has(x)).map(x => clsFull(s, x)), pricedFor: clsSt(s.id).g || undefined }; });
