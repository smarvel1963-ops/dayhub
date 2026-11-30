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

// ------------------------------------------------------------ the person's sets (S.cl.sets / S.cl.custom / S.cl.watch, checked by cl())
const clsCustom = () => (cl().custom || []).map(c => ({ id: c.id, name: c.name, span: c.slots.length + " pieces", cat: c.cat, noun: c.name, custom: true,
  find: c.find ? new RegExp(c.find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") : null, slots: c.slots, keys: {}, vars: [] }));
const clsAll = () => [...CLS_SETS, ...clsCustom()];
const clsSet = id => clsAll().find(s => s.id === id) || null;
function clsSt(id) { const C = cl(); C.sets[id] = C.sets[id] || { on: false, have: {}, not: {}, est: {} }; return C.sets[id]; }
const clsTracked = () => clsAll().filter(s => (cl().sets[s.id] || {}).on);
const clsLabel = (s, slot) => s.cat === "comics" || s.custom ? slot : slot.replace(/-VDB$/, " VDB").replace(/-T([12])$/, " Type $1");
const clsFull = (s, slot) => s.custom ? `${s.name} ${slot}` : s.cat === "comics" ? `${s.noun} ${slot}` : `${clsLabel(s, slot)} ${s.noun}`;
// what a piece says about itself: year, mint mark, VDB, Type 1/2, issue number
const CLS_MINT = { "san francisco": "S", denver: "D", "new orleans": "O", "carson city": "CC", philadelphia: "" };
function clsRead(it) {
  const txt = [it.t, it.ed, it.maker, it.year].join(" "), y = (String(it.year).match(/\b(1[89]\d\d|20\d\d)\b/) || txt.match(/\b(1[89]\d\d|20\d\d)\b/) || [])[1] || "";
  let m = (txt.match(/\b(?:1[89]\d\d|20\d\d)\s*-?\s*(CC|D|S|O|P)\b/) || [])[1] || (String(it.ed).match(/^\s*(CC|D|S|O|P)\b/) || [])[1] || "";
  if (!m) { const mk = String(it.maker || "").toLowerCase(); for (const k in CLS_MINT) if (mk.includes(k)) m = CLS_MINT[k]; }
  if (m === "P") m = "";
  return { y, m, vdb: /\bVDB\b/i.test(txt), type: (txt.match(/type\s*([12])\b|\bT([12])\b/i) || []).slice(1).find(Boolean) || "", issue: (txt.match(/#\s*(\d{1,4})\b/) || String(it.ed).match(/^\s*(?:no\.?\s*)?(\d{1,4})\s*$/i) || [])[1] || "" };
}
function clsAuto(s) {                          // slot -> the piece that fills it (from the pieces' own details)
  const out = {}, slots = new Set(s.slots), pats = s.custom ? s.slots.map(x => [x, new RegExp("(^|[^\\w#])" + x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "($|[^\\w])", "i")]) : null;
  for (const it of clItems()) {
    if (it.cat !== s.cat) continue;
    const txt = [it.t, it.ed, it.maker].join(" ");
    if (s.find && !s.find.test(txt)) continue;
    let slot = "";
    if (s.custom) { const t2 = txt + " " + it.year, hit = pats.find(([, re]) => re.test(t2)); slot = hit ? hit[0] : ""; }
    else if (s.cat === "comics") { const r = clsRead(it); slot = r.issue ? "#" + Number(r.issue) : ""; }
    else { const r = clsRead(it); if (!r.y) continue;
      slot = r.y + (r.m ? "-" + r.m : "") + (r.vdb ? "-VDB" : "") + (s.id === "buffalo" && r.y === "1913" ? (r.type ? "-T" + r.type : "") : ""); }
    if (slot && slots.has(slot) && !out[slot]) out[slot] = it.id;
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
  for (const s of CLS_SETS) { const a = clsAuto(s); for (const slot in a) if (s.keys[slot] && !fact[a[slot]]) fact[a[slot]] = s.keys[slot]; }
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
  return sets + keys;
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
    <form class="cl-box cl-form" data-clsnew="1"><h3>Your Own Set</h3><p class="cl-hint">A run of issues or cards (Wolverine #1-#100), or your own list.</p>
      <label class="field">Name <input name="name" maxlength="60" required placeholder="e.g. Wolverine"></label>
      <label class="field">Kind of item <select name="cat">${CL_CATS.map(([k, n, e]) => `<option value="${k}">${e} ${clsE(n)}</option>`).join("")}</select></label>
      <div class="two"><label class="field">From # <input name="from" inputmode="numeric" placeholder="1"></label><label class="field">To # <input name="to" inputmode="numeric" placeholder="100"></label></div>
      <label class="field">Or a list (commas between) <input name="list" maxlength="2000" placeholder="e.g. Rookie card, Gold parallel, Autograph"></label>
      <button class="cl-cta">${clIco("plus")} Track this set</button></form>`;
}
function clsSetHtml() {
  const s = clsSet(CLS_CUR); if (!s) return `<p class="cl-hint">That set isn't here any more.</p>`;
  const p = clsProg(s), a = clsAuto(s), st = clsSt(s.id), show = s.slots.filter(x => CLS_SV === "have" ? p.h.has(x) : CLS_SV === "missing" ? !p.h.has(x) : true);
  return `<div class="cls-sethead">${clsRing(p.pct, 0, 84)}<span><b>${clsE(s.name)}</b><small>${clsE(s.span)}</small><span>${p.have} of ${p.total} · ${p.total - p.have} missing</span></span></div>
    <div class="cl-chips">${[["all", "All"], ["missing", "Missing"], ["have", "Have"]].map(([k, l]) => `<button class="cl-chip ${CLS_SV === k ? "on" : ""}" data-clssv="${k}">${l}</button>`).join("")}</div>
    <p class="fine">Tap a piece to tick it as yours (or untick it). ✓ = in your collection${Object.keys(s.keys).length ? " · ♛ = a key piece" : ""}.</p>
    <div class="cls-grid">${show.map(x => `<button class="cls-slot ${p.h.has(x) ? "have" : ""} ${s.keys[x] ? "key" : ""}" data-clsslot="${clsE(x)}" title="${clsE(clsFull(s, x))}${a[x] && !st.not[x] ? " - in your collection" : ""}">${s.keys[x] ? "♛ " : ""}${clsE(clsLabel(s, x))}${p.h.has(x) ? " ✓" : ""}</button>`).join("") || `<p class="cl-hint">Nothing here.</p>`}</div>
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
      <p class="fine">${priced.length ? `From ${clPl(priced.length, "priced piece")} of ${all.length.toLocaleString()} (your own estimates and AI estimates - not sold-price evidence).` : "Price pieces to see a budget: type your own, or ask the AI helper below."}</p></div>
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
      <span class="cls-est">${m.est ? `<b>${clsE(clsMoneyR(m.est))}</b><small>${clsE(clsSrc(m.est))}${m.est.src === "ai" ? " - not sold-price evidence" : ""}</small>` : `<small>Not priced</small>`}</span></span>
    <span class="cls-acts"><button class="cl-chip ${m.watch ? "on" : ""}" data-clswatch="${clsE(m.id)}" aria-pressed="${m.watch}">${m.watch ? "★ Watching" : "☆ Watch"}</button>
      <button class="cl-chip" data-clsgot="${clsE(m.id)}">✓ Have it</button>
      <button class="cl-chip" data-clsp="${clsE(m.id)}" aria-expanded="${CLS_PRICE === m.id}">$ ${m.est ? "Change price" : "My price"}</button>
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
      return `<div class="cls-mrow"><span class="cl-thumb cl-cth"><i>${clsCatIco(w.cat)}</i></span><span class="grow"><b>${clsE(w.t)}</b>${w.note ? `<small>${clsE(w.note)}</small>` : ""}
          <span class="cls-est">${v ? `<b>${clsTrend(w.vals)} ${clsE(clsMoneyR(v))}</b><small>${clsE(clsSrc(v))}${v.src === "ai" ? " - not sold-price evidence" : ""}</small>` : `<small>Not priced</small>`}</span></span>
        <span class="cls-acts"><a class="cl-chip" href="${clsE(CLS_SOLD(w.t))}" target="_blank" rel="noopener">Sold prices</a><a class="cl-chip gold" href="${clsE(CLS_USEMART(w.t))}" target="_blank" rel="noopener">Search UseMart</a>
          <button class="cl-chip" data-clswgot="${clsE(id)}">✓ Got it</button><button class="cl-chip" data-clsunwatch="${clsE(id)}">✕</button></span></div>`; }).join("") || `<p class="cl-hint">Nothing on your watchlist yet.</p>`}</div>
    ${ai && un && !clOut() ? `<button class="cl-ghost cls-wide" data-clsest="watch" ${R && R.busy ? "disabled" : ""}>${clIco("spark")} AI estimates for ${clPl(un, "piece")} · ${clPl(Math.ceil(un / 10), "credit")}</button>` : ""}
    <form class="cl-box cl-form" data-clswadd="1"><h3>Watch Something Else</h3><label class="field">What is it? <input name="t" maxlength="90" required placeholder="e.g. 1916-D Mercury Dime"></label>
      <label class="field">Kind of item <select name="cat">${CL_CATS.map(([k, n, e]) => `<option value="${k}">${e} ${clsE(n)}</option>`).join("")}</select></label><button class="cl-ghost">${clIco("star")} Watch it</button></form>`;
}
function clsResearchHtml() {
  const q = CLS_RQ, ai = typeof aiOn === "function" && aiOn(), A = CLS_RAI;
  const links = q ? [["Sold listings (eBay)", CLS_SOLD(q)], ["PriceCharting", `https://www.pricecharting.com/search-products?q=${encodeURIComponent(q)}&type=prices`],
    ["Heritage auction archives", `https://www.ha.com/c/search-results.zx?N=0&Ntt=${encodeURIComponent(q)}`], ["Search UseMart", CLS_USEMART(q)]] : [];
  return `<form class="cl-box cl-form" data-clsrq="1"><h3>What Are You Pricing?</h3><label class="field">Piece <input name="q" maxlength="90" value="${clsE(q)}" required placeholder="e.g. 1909-S VDB Lincoln Cent VF"></label>
      <label class="field">Kind of item <select name="cat">${CL_CATS.map(([k, n, e]) => `<option value="${k}" ${CLS_RCAT === k ? "selected" : ""}>${e} ${clsE(n)}</option>`).join("")}</select></label><button class="cl-cta">${clIco("search")} Research</button></form>
    ${q ? `<div class="cl-box"><h3>Real Sold Prices</h3><p class="cl-hint">Look at what pieces like this actually SOLD for - not asking prices.</p><div class="cl-links">${links.map(([n, u]) => `<a class="cl-ghost" href="${clsE(u)}" target="_blank" rel="noopener">${clIco("link")} ${clsE(n)}</a>`).join("")}</div></div>
      <div class="cl-box"><h3>AI Estimate</h3>${A && A.q === q ? (A.busy ? `<p>✨ Thinking…</p>` : A.err ? `<p class="fine cl-warn">${clsE(A.err)}</p>` : `<div class="cl-vrow"><span>${clsE(q)}</span><b>${clsE(clsMoneyR(A.v))}</b></div><p class="fine">AI estimate - not sold-price evidence.${A.note ? " " + clsE(A.note) : ""}</p>`)
        : ai && !clOut() ? `<button class="cl-ghost cls-wide" data-clsrai="1">${clIco("spark")} Ask the AI helper · 1 credit</button>` : `<p class="fine">${clsE(ai ? "You've used this month's AI credits." : clAiMissing())}</p>`}
        <div class="cl-btns"><button class="cl-ghost" data-clsrwatch="1">${clIco("star")} Watch it</button><button class="cl-ghost" data-clsradd="1">${clIco("plus")} I have it</button></div></div>` : ""}`;
}
function clsSellPickHtml() {
  const L = clItems().sort((a, b) => clVal(b) - clVal(a));
  return `<p class="cl-hint">Pick a piece: Collection Hub writes its listing text, then open UseMart and paste it.</p>
    <div class="cl-list">${L.map(clRowHtml).join("").replace(/data-clitem=/g, "data-clsell=") || `<p class="cl-hint">Add pieces first.</p>`}</div>
    <a class="cl-ghost cls-wide" href="https://usemart.net/" target="_blank" rel="noopener">${clIco("link")} Open UseMart</a>`;
}
function clsNotes() {                          // the bell: what needs the person (their own data only)
  const out = []; if (typeof clPulse === "function") clPulse((w, i, t) => out.push([i, t, "values"]));
  const mk = clsMissing().filter(m => m.key && m.watch).length;
  if (mk) out.push(["♛", `${clPl(mk, "key piece")} you're watching still missing`, "missing"]);
  return out;
}
function clsNoticesHtml() {
  const N = clsNotes();
  return N.length ? `<div class="cls-list">${N.map(([i, t, tab]) => `<button class="cl-row" data-cltab="${tab}"><span class="cls-ni">${clsE(i)}</span><span class="grow"><b>${clsE(t)}</b></span><em>›</em></button>`).join("")}</div>`
    : `<p class="cl-hint">Nothing needs you right now.</p>`;
}
const CLS_PANES = { sets: clsSetsHtml, set: clsSetHtml, missing: clsMissingHtml, keys: clsKeysHtml, rarity: clsRarityHtml, research: clsResearchHtml,
  watch: clsWatchHtml, sellpick: clsSellPickHtml, notices: clsNoticesHtml };

// ------------------------------------------------------------ AI estimates for missing / watched pieces (relay crefresh: 10 a credit)
async function clsEstimate(kind) {
  if (CLS_RUN && CLS_RUN.busy) return;
  const W = cl().watch, list = kind === "watch"
    ? Object.entries(W).filter(([, w]) => !(w.vals || []).length).map(([id, w]) => ({ id, category: clCat(w.cat)[1], name: w.t }))
    : clsMissing().filter(m => !m.est && (CLS_MF === "all" || ({ keys: !!m.key, watch: m.watch, coins: m.s.cat === "coins", comics: m.s.cat === "comics" })[CLS_MF])
        && (!CLS_MQ || m.name.toLowerCase().includes(CLS_MQ.toLowerCase()))).slice(0, 50).map(m => ({ id: m.id, category: clCat(m.s.cat)[1], name: m.name }));
  const R = CLS_RUN = { busy: true, msg: "", done: 0, used: 0, err: "" };
  for (let i = 0; i < list.length; i += 10) {
    if (clOut()) { R.err = "You've used this month's AI credits."; break; }
    const g = list.slice(i, i + 10); R.msg = `Pricing ${i + 1}-${i + g.length} of ${list.length}…`; showCl();
    try {
      const j = await aiCall("crefresh", JSON.stringify({ items: g.map(x => ({ id: x.id, category: x.category, name: x.name, value: "not valued" })) }));
      R.used++; clCredSet(j.cl_left, j.cl_total);
      const a = typeof aiJSON === "function" ? aiJSON(j.text) : null;
      for (const x of (a && Array.isArray(a.items) ? a.items : [])) {
        const lo = clNum(x.low), hi = Math.max(clNum(x.high), lo); if (!lo && !hi) continue;
        const v = { d: today(), lo: lo || hi, hi: hi || lo, src: "ai" }, id = String(x.id);
        if (kind === "watch") { if (W[id]) { W[id].vals = (W[id].vals || []).concat([v]).slice(-12); R.done++; } }
        else { const k = id.indexOf("|"), s = clsSet(id.slice(0, k)); if (s && g.some(y => y.id === id)) { clsSt(s.id).est[id.slice(k + 1)] = v; R.done++; } }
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
  if (ds.clsset) { CLS_CUR = ds.clsset; CLS_SV = "all"; CL_ARM = ""; showCl("set"); return true; }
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
    if (lo || hi) st.est[x] = { d: today(), lo: lo || hi, hi: hi || lo, src: "me" }; else delete st.est[x];
    if (cl().watch[id]) { const w = cl().watch[id]; w.vals = (lo || hi) ? (w.vals || []).concat([st.est[x]]).slice(-12) : w.vals; }
    CLS_PRICE = ""; save(); toast(lo || hi ? "Price saved ✓" : "Price cleared"); showCl(); return true; }
  if (D.clsrq) { CLS_RQ = clTxt(data.q, 90); CLS_RCAT = CL_CATS.some(c => c[0] === data.cat) ? data.cat : ""; showCl(); return true; }
  if (D.clswadd) { const t = clTxt(data.t, 90); if (!t) return true; cl().watch["w" + uid()] = { t, cat: CL_CATS.some(c => c[0] === data.cat) ? data.cat : "antiques", note: "", at: Date.now(), vals: [] }; save(); showCl(); render(); return true; }
  if (D.clsnew) {
    const C = cl(), name = clTxt(data.name, 60); if (!name) { toast("Give the set a name"); return true; }
    const from = Math.max(0, Math.floor(Number(data.from) || 0)), to = Math.floor(Number(data.to) || 0);
    let slots = String(data.list || "").split(",").map(x => clTxt(x, 40)).filter(Boolean);
    if (!slots.length && from && to >= from) slots = Array.from({ length: Math.min(500, to - from + 1) }, (_, i) => "#" + (from + i));
    slots = [...new Set(slots)].slice(0, 500);
    if (!slots.length) { toast("Add a range of numbers or a list"); return true; }
    if (C.custom.length >= 20) { toast("20 of your own sets at most"); return true; }
    const id = "x" + uid(); C.custom.push({ id, name, cat: CL_CATS.some(c => c[0] === data.cat) ? data.cat : "antiques", slots, find: name }); clsSt(id).on = true;
    save(); toast(`🎯 Tracking ${name}`); CLS_CUR = id; showCl("set"); render(); return true;
  }
  return false;
}
if (typeof document !== "undefined") document.addEventListener("change", e => {
  if (typeof MODE === "undefined" || MODE !== "collection" || !e.target || !e.target.dataset) return;
  if (e.target.dataset.clsms) { CLS_MS = ["set", "key", "name", "price"].includes(e.target.value) ? e.target.value : "set"; showCl(); }
});
// Ask: the sets they track, how far along, and the key pieces still missing (facts + their own ticks)
const clsContext = () => clsTracked().map(s => { const p = clsProg(s); return { set: s.name, span: s.span, have: p.have, of: p.total,
  missingKeys: s.slots.filter(x => s.keys[x] && !p.h.has(x)).map(x => clsFull(s, x)) }; });
