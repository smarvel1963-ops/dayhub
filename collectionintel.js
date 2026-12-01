/* SAVE AS: collectionintel.js · LOCATION: C:/MarvelApps/dayhub/collectionintel.js
 * COLLECTION HUB - COIN INTELLIGENCE REPORT + ANTIQUE INTELLIGENCE (Scott 11/30 research pastes, via UseMart -> Phone apps; "stop
 * suggesting by hand ... we want auto"). Fetched once with collectionsets.js / collectionvalue.js. Every top-level name is cli / CLI.
 *  - COIN: name, year + mint mark, key date (our set facts + the research), original mintage, grade "not verified" unless a PCGS cert
 *    checks out, authentication "not verified" unless PCGS certified it. Recent Sales / Verify Grade / Price History / Missing Sets.
 *    The PCGS cert check runs BY ITSELF when the report opens and the piece has a cert number (relay v30 cpcgs - free, cached; it
 *    switches on once Scott's PCGS_TOKEN exists). Research runs on one tap at the cost shown first: relay v30 cresearch = Claude's web
 *    search on the coin sites Scott named (PCGS CoinFacts, NGC, GreatCollections, Heritage, PriceCharting, USA Coin Book, U.S. Mint),
 *    every fact with the page it came from. Never Numista (Scott 11/29). Nothing is scraped or kept as a database: the pages are cited.
 *  - ANTIQUE: up to 3 of the piece's photos, each marked front / back / underside / maker's mark -> relay v30 cantique: maker's mark
 *    detective, age + origin, reproduction / authenticity warnings, rarity, an AUCTION range and a RESALE range shown apart, comparable
 *    sales found - every value labeled an AI estimate, with the pages it read.
 *  - Values: a research range is never written by itself. "Add as AI estimate" adds one - not when the person valued the piece
 *    themselves in the last 30 days (the rule a value they set is never overwritten).
 */
"use strict";
const CLI_COST = { cresearch: 5, cantique: 6 };             // = relay v30 CL_COST (the relay is the one that counts)
const CLI_STALE_DAYS = 30;
let CLI_BUSY = "", CLI_MSG = "", CLI_SEC = "", CLI_PCGS_TRIED = {}, CLI_PH = {};
const cliUrl = u => /^https?:\/\/[^\s"'<>]{3,400}$/i.test(String(u || "")) ? String(u) : "";
const cliS = (v, n = 300) => typeof v === "string" || typeof v === "number" ? String(v).slice(0, n) : "";
const cliLink = (u, label) => cliUrl(u) ? `<a class="cli-src" href="${esc(cliUrl(u))}" target="_blank" rel="noopener noreferrer">${esc(label || "source")}</a>` : "";
const cliRange = r => r && (clNum(r.low) || clNum(r.high)) ? { lo: clNum(r.low) || clNum(r.high), hi: Math.max(clNum(r.high), clNum(r.low)) } : null;
const cliIsCoin = it => it && it.cat === "coins";
const cliIsAntique = it => it && it.cat === "antiques";
const cliOwnRecent = it => { const v = clLast(it); return !!(v && v.src !== "ai" && v.d >= addDays(today(), -CL_FRESH_DAYS)); };
const cliAiState = () => (typeof aiOn === "function" && aiOn()) ? (clOut() ? "out" : "on") : "off";

// ------------------------------------------------------------ the piece's page: the way in
function cliItemBox(it) {
  if (cliIsCoin(it)) { const I = it.intel && it.intel.kind === "coin" ? it.intel : null;
    return `<button class="cl-box cli-entry" data-cltab="coinintel"><h3>🪙 Coin Intelligence Report <span class="cl-link">Open ›</span></h3>
      <small>Mintage, key date, grade check, recent sales, price history${I ? ` · researched ${esc(prettyD(I.d))}` : ""}${it.pcgs && it.pcgs.found ? " · PCGS cert checked" : ""}</small></button>`; }
  if (cliIsAntique(it)) { const I = it.intel && it.intel.kind === "antique" ? it.intel : null;
    return `<button class="cl-box cli-entry" data-cltab="antintel"><h3>🏺 Antique Intelligence <span class="cl-link">Open ›</span></h3>
      <small>Maker's mark, age + origin, fakes to watch for, auction and resale value${I ? ` · researched ${esc(prettyD(I.d))}` : ""}</small></button>`; }
  return "";
}

// ------------------------------------------------------------ shared bits: run, sources, value
function cliSourcesHtml(I) {
  const S = (I && I.sources) || []; if (!S.length) return "";
  return `<div class="cl-box cli-sources"><h3>Pages the AI Read <small>${clPl(S.length, "page")}${I.searches ? ` · ${I.searches} search${I.searches === 1 ? "" : "es"}` : ""}</small></h3>
    ${S.map(x => `<div class="cli-srow">${x.cited ? "★ " : ""}<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.title || x.url.replace(/^https?:\/\//, "").slice(0, 60))}</a>${x.cited ? `<small>“${esc(x.cited)}”</small>` : ""}</div>`).join("")}
    <p class="fine">★ = quoted in the answer. AI research from these pages - open them to check. Nothing here is an appraisal.</p></div>`;
}
function cliRunBtn(task, label, again) {
  const st = cliAiState(), cost = CLI_COST[task];
  if (CLI_BUSY === task) return `<div class="cl-box cli-busy"><b>✨ ${esc(label)}…</b><p class="cl-hint">Searching the web and reading the pages - about 30 seconds. Keep this page open.</p></div>`;
  if (st === "off") return `<p class="fine">${esc(clAiMissing().replace("Snap & Value's AI helper", "Research").replace("Snap & Value's AI", "Research"))}</p>`;
  if (st === "out") return clOutHtml();
  const c = clCred(), short = clMetered() && c && c.left < cost;
  return `${short ? `<p class="fine cl-warn">This uses ${cost} AI credits - you have ${c.left} left this month.</p>` : ""}
    <button class="cl-cta" data-cli="${task}" ${short ? "disabled" : ""}>${clIco("spark")} ${esc(again ? "Research again" : label)} · ${cost} credits</button>
    <p class="fine">${clMetered() && c ? esc(clCredLine()) + ". " : ""}The AI searches the web and cites every page it uses.</p>`;
}
function cliValueHtml(it, r, label) {
  if (!r) return "";
  return `<div class="cl-vrow"><span>${esc(label)}</span><b>${clMoney(r.lo)}${r.hi !== r.lo ? " - " + clMoney(r.hi) : ""}</b></div>
    <p class="fine">AI estimate from the pages below - not sold-price evidence.</p>
    ${cliOwnRecent(it) ? `<p class="fine">Your own value from ${esc(prettyD(clLast(it).d))} stays - an AI estimate never replaces a value you set in the last ${CL_FRESH_DAYS} days.</p>`
      : `<button class="cl-ghost cls-wide" data-cliuse="${esc(label)}">${clIco("trend")} Add as AI estimate</button>`}`;
}
async function cliRun(task) {
  const id = CL_CUR, it = clItem(id); if (!it || CLI_BUSY) return;
  let input = "", extra = {};
  if (task === "cresearch") {
    const r = typeof clsRead === "function" ? clsRead(it) : { y: it.year, m: "" };
    input = JSON.stringify({ name: it.t, year: it.year || r.y || undefined, mint: r.m || undefined, edition: it.ed || undefined, grade: it.grade || undefined, graded: it.cert ? true : undefined });   // never cost, where it's kept, notes or the cert number
  } else {
    const pick = cliPicked(it); if (!pick.length) { CLI_MSG = "Pick at least one photo"; showCl(); return; }
    const imgs = [];
    for (const p of pick) { let d = CL_IMG[p.id]; try { if (!d) d = CL_IMG[p.id] = await clIdb("readonly", s => s.get(p.id)); if (!d) d = await clPull(p.id); } catch (e) { d = ""; }
      if (d) imgs.push({ d: String(d).split(",")[1] || "", l: p.l }); }
    if (!imgs.length) { CLI_MSG = "Those photos aren't on this phone yet"; showCl(); return; }
    input = JSON.stringify({ name: it.t, maker: it.maker || undefined, year: it.year || undefined, details: it.ed || undefined, photos: imgs.map((x, i) => `photo ${i + 1}: ${x.l}`) });
    extra = { images: imgs.map(x => x.d) };
  }
  CLI_BUSY = task; CLI_MSG = ""; showCl();
  try {
    const j = await aiCall(task, input, undefined, extra);
    clCredSet(j.cl_left, j.cl_total);
    const data = typeof aiJSON === "function" ? aiJSON(j.text) : null;
    const live = clItem(id);
    if (!data || typeof data !== "object") CLI_MSG = "The research came back empty - try again later (no credits are lost when nothing comes back).";
    else if (live) { live.intel = { d: today(), kind: task === "cresearch" ? "coin" : "antique", data, sources: Array.isArray(j.sources) ? j.sources : [], searches: Number(j.searches) || 0 }; live.up = Date.now(); save(); toast("✨ Research done"); }
  } catch (e) {
    const m = String(e && e.message || "");
    CLI_MSG = /unknown task/i.test(m) ? "Research arrives with the next update." : clIsOutErr(e) ? `This needs ${CLI_COST[task]} AI credits - not enough left this month.` : "The research stopped (" + (m || "try again") + ").";
  }
  CLI_BUSY = ""; if (CL_OPEN) showCl(); render();
}

// ------------------------------------------------------------ COIN INTELLIGENCE REPORT
async function cliPcgsCheck(it, force) {                     // by itself when the report opens: free, cached on the relay, PCGS gives 100 a day
  if (!it || !it.cert || !/^\d{5,12}$/.test(it.cert.replace(/[\s-]/g, "")) || cliAiState() === "off") return;
  const fresh = it.pcgs && it.pcgs.cert === it.cert.replace(/[\s-]/g, "") && it.pcgs.d >= addDays(today(), -CLI_STALE_DAYS);
  if ((fresh || CLI_PCGS_TRIED[it.id]) && !force) return;
  CLI_PCGS_TRIED[it.id] = "busy";
  try {
    const j = await aiCall("cpcgs", "", undefined, { cert: it.cert });
    const live = clItem(it.id); if (!live) return;
    if (j.setup === false) CLI_PCGS_TRIED[it.id] = "notyet";
    else { live.pcgs = { ...j, d: today(), cert: j.found ? j.cert : it.cert.replace(/[\s-]/g, "") }; CLI_PCGS_TRIED[it.id] = "done"; save(); }
  } catch (e) { CLI_PCGS_TRIED[it.id] = /unknown task/i.test(String(e && e.message)) ? "notyet" : "err:" + String(e && e.message || "try again").slice(0, 120); }
  if (CL_OPEN && CL_TAB === "coinintel") showCl();
}
function cliKeyOf(it) {
  const hit = typeof clsSlotOf === "function" ? clsSlotOf(it) : null, k = hit && !hit.s.custom ? hit.s.keys[hit.slot] : null;
  return { hit, k };
}
function cliCoinHtml() {
  const it = clItem(CL_CUR); if (!it) return `<p class="cl-hint">That piece isn't here any more.</p>`;
  if (!cliIsCoin(it)) return `<p class="cl-hint">The Coin Intelligence Report is for coins.</p>`;
  setTimeout(() => cliPcgsCheck(clItem(CL_CUR)), 0);
  const I = it.intel && it.intel.kind === "coin" ? it.intel : null, D = (I && I.data) || {}, P = it.pcgs && it.pcgs.found ? it.pcgs : null, st = CLI_PCGS_TRIED[it.id] || "";
  const rd = typeof clsRead === "function" ? clsRead(it) : { y: it.year, m: "" }, ym = [rd.y || it.year, rd.m || (P && P.mint) || ""].filter(Boolean).join("-") || "Not known yet";
  const { hit, k } = cliKeyOf(it), kd = D.keyDate && typeof D.keyDate === "object" ? D.keyDate : null;
  const keyLine = k ? `Yes - ${esc(k[0])}: ${esc(k[1])}` : kd && kd.is === true ? `Yes - ${esc(cliS(kd.why, 160))} ${cliLink(kd.url, "source")}` : kd && kd.is === false ? `No${kd.why ? " - " + esc(cliS(kd.why, 160)) : ""}` : hit ? "No (not a key date in its set)" : "Not known yet";
  const mt = P && P.mintage ? `${esc(P.mintage)} <small class="cli-by">PCGS</small>` : D.mintage && cliS(D.mintage.value, 60) ? `${esc(cliS(D.mintage.value, 60))} ${cliLink(D.mintage.url, "source")}` : "Not found yet";
  const grade = P && P.grade ? `<b class="up">${esc([P.grade, P.designation].filter(Boolean).join(" "))}</b> - verified by PCGS (cert #${esc(P.cert)})` : `${esc(it.grade || "Not set")} - <em>not verified</em>`;
  const auth = P ? `<b class="up">PCGS-certified</b> - cert #${esc(P.cert)} checks out. Make sure the holder in your hand shows the same number.` : "<em>Not verified</em>";
  const secs = [["sales", "Recent Sales"], ["verify", "Verify Grade"], ["history", "Price History"], ["sets", "Missing Sets"]];
  const sec = CLI_SEC || "sales";
  const sales = (Array.isArray(D.sales) ? D.sales : []).filter(x => x && typeof x === "object" && clNum(x.price)).slice(0, 5), psales = P && Array.isArray(P.sales) ? P.sales.filter(x => clNum(x.price)) : [];
  const body = sec === "sales" ? `${sales.length ? sales.map(x => `<div class="clv-comp"><b>${clMoney2(clNum(x.price))}</b><span>${esc([cliS(x.grade, 30), cliS(x.date, 30), cliS(x.where, 60)].filter(Boolean).join(" · "))}</span>${cliLink(x.url, "page")}</div>`).join("")
        + `<p class="fine">Sales the AI found listed on those pages - check each page.</p>` : `<p class="cl-hint">${I ? "The research found no sale listed for this coin." : "Research the coin to find recent sales listed on the coin sites."}</p>`}
      ${psales.length ? `<h4 class="clv-h4">PCGS auction prices realized</h4>${psales.map(x => `<div class="clv-comp"><b>${clMoney2(clNum(x.price))}</b><span>${esc([cliS(x.date, 30), cliS(x.where, 60)].filter(Boolean).join(" · "))}</span>${cliLink(x.url, "lot")}</div>`).join("")}<p class="fine">Data from PCGS.</p>` : ""}
      ${(it.comps || []).length ? `<p class="fine">You've saved ${clPl(it.comps.length, "sale")} on this piece's page too.</p>` : ""}`
    : sec === "verify" ? (it.cert ? (P ? `<div class="cl-vrow"><span>PCGS says</span><b>${esc(P.name || it.t)}</b></div><div class="cl-vrow"><span>Grade</span><b class="up">${esc([P.grade, P.designation].filter(Boolean).join(" "))}</b></div>
          ${P.variety ? `<div class="cl-vrow"><span>Variety</span><b>${esc(P.variety)}</b></div>` : ""}${P.link ? `<p>${cliLink(P.link, "PCGS CoinFacts page")}</p>` : ""}<p class="fine">Checked ${esc(prettyD(it.pcgs.d))} with PCGS. Data from PCGS.</p>`
        : it.pcgs && it.pcgs.found === false ? `<p class="cl-warn">PCGS has no coin for cert #${esc(it.cert)} - check the number on the holder (it may be another grading company's cert).</p>`
        : st === "busy" ? `<p>Checking with PCGS…</p>` : st === "notyet" ? `<p class="cl-hint">The PCGS check switches on soon - it will run by itself here.</p>`
        : st.startsWith("err:") ? `<p class="fine cl-warn">${esc(st.slice(4))}</p><button class="cl-ghost" data-clipcgs="1">Try again</button>` : cliAiState() === "off" ? `<p class="fine">The PCGS check comes with the Collection Hub plan.</p>` : `<p>Checking with PCGS…</p>`)
      : `<p class="cl-hint">A graded coin's cert number is on its holder. Add it (Edit) and the check runs by itself.</p><button class="cl-ghost" data-cledit="${esc(it.id)}">${clIco("edit")} Add the cert number</button>`)
    : sec === "history" ? `${it.vals.length ? `<div class="cl-hist">${it.vals.slice().reverse().map(x => `<div><span>${esc(prettyD(x.d))}</span><b>${clRange(x)}</b><small>${esc(clSrcShort(x.src))}</small></div>`).join("")}</div>` : `<p class="cl-hint">No values recorded yet.</p>`}
      ${cliS(D.trend, 300) ? `<p class="cli-trend">📈 ${esc(cliS(D.trend, 300))}</p><p class="fine">From the pages the AI read.</p>` : ""}
      ${cliValueHtml(it, cliRange(D.range), "AI estimate" + (cliS(D.range && D.range.grade, 30) ? " for " + cliS(D.range.grade, 30) : ""))}`
    : `${hit ? `<p>This coin fills <b>${esc(clsFull(hit.s, hit.slot))}</b> in ${esc(hit.s.name)}.</p><button class="cl-ghost cls-wide" data-clsset="${esc(hit.s.id)}">${clIco("target")} ${(cl().sets[hit.s.id] || {}).on ? "Open the set" : "Track " + esc(hit.s.name)}</button>
        ${(cl().sets[hit.s.id] || {}).on ? `<button class="cl-ghost cls-wide" data-cltab="missing">${clIco("search")} What the set is missing</button>` : ""}` : `<p class="cl-hint">This coin isn't in one of the built-in sets.</p><button class="cl-ghost cls-wide" data-cltab="sets">${clIco("target")} Sets &amp; Progress</button>`}`;
  const facts = [["varieties", "Varieties"], ["fakes", "Fakes to watch for"], ["grading", "What matters for its grade"]].map(([f, l]) => {
    const v = D[f]; if (f === "varieties") { const a = (Array.isArray(v) ? v : []).filter(x => x && cliS(x.name)).slice(0, 6); return a.length ? `<div class="cls-rg"><b>${l}</b>${a.map(x => `<small>${esc(cliS(x.name, 80))}${x.why ? " - " + esc(cliS(x.why, 160)) : ""} ${cliLink(x.url, "source")}</small>`).join("")}</div>` : ""; }
    return cliS(v) ? `<div class="cls-rg"><b>${l}</b><small>${esc(cliS(v, 400))}</small></div>` : ""; }).join("");
  return `<div class="cl-box cli-head"><h3>${esc(it.t)}</h3>
      <div class="cl-vrow"><span>Year + mint mark</span><b>${esc(ym)}</b></div><div class="cli-row"><span>Key date</span><b>${keyLine}</b></div>
      <div class="cli-row"><span>Original mintage</span><b>${mt}</b></div><div class="cli-row"><span>Grade</span><span>${grade}</span></div><div class="cli-row"><span>Authentication</span><span>${auth}</span></div></div>
    <div class="cli-tabs">${secs.map(([kk, l]) => `<button class="cl-chip ${sec === kk ? "on" : ""}" data-clisec="${kk}">${l}</button>`).join("")}</div>
    <div class="cl-box cli-sec">${body}</div>
    ${facts ? `<div class="cl-box"><h3>From the Research</h3>${facts}${cliS(D.note) ? `<p class="fine">${esc(cliS(D.note, 300))}</p>` : ""}</div>` : ""}
    ${CLI_MSG ? `<p class="fine cl-warn">${esc(CLI_MSG)}</p>` : ""}
    ${cliRunBtn("cresearch", "Research this coin", !!I)}
    ${cliSourcesHtml(I)}
    <div class="cl-box"><h3>Coin References</h3><div class="cl-links">${[["PCGS CoinFacts", P && P.link || "https://www.pcgs.com/coinfacts"], ["NGC Coin Explorer", "https://www.ngccoin.com/coin-explorer/"],
      ["GreatCollections", "https://www.greatcollections.com/"], ["Heritage auction archives", `https://www.ha.com/c/search-results.zx?N=0&Ntt=${encodeURIComponent(it.t)}`],
      ["PriceCharting", `https://www.pricecharting.com/search-products?q=${encodeURIComponent(it.t)}&type=prices`], ["USA Coin Book", "https://www.usacoinbook.com/"], ["U.S. Mint", "https://www.usmint.gov/learn"]]
      .map(([n, u]) => `<a class="cl-ghost" href="${esc(u)}" target="_blank" rel="noopener">${clIco("link")} ${esc(n)}</a>`).join("")}</div></div>`;
}

// ------------------------------------------------------------ ANTIQUE INTELLIGENCE
const CLI_LABELS = [["front", "Front"], ["back", "Back"], ["under", "Underside"], ["mark", "Maker's mark"]];
function cliPicked(it) {                                      // [{id, l}] - at most 3, in the order of the piece's photos
  const P = CLI_PH[it.id] || {}, out = [];
  it.ph.forEach((id, i) => { const l = P[id] !== undefined ? P[id] : (i < 3 ? CLI_LABELS[Math.min(i, 2)][0] : ""); if (l && out.length < 3) out.push({ id, l: (CLI_LABELS.find(x => x[0] === l) || [l, l])[1] }); });
  return out;
}
function cliAntiqueHtml() {
  const it = clItem(CL_CUR); if (!it) return `<p class="cl-hint">That piece isn't here any more.</p>`;
  if (!cliIsAntique(it)) return `<p class="cl-hint">Antique Intelligence is for antiques.</p>`;
  const I = it.intel && it.intel.kind === "antique" ? it.intel : null, D = (I && I.data) || {}, P = CLI_PH[it.id] || {}, pick = cliPicked(it);
  setTimeout(() => clPaint(document.getElementById("clSheet")), 0);
  const photos = it.ph.length ? `<div class="cli-photos">${it.ph.map((id, i) => { const l = P[id] !== undefined ? P[id] : (i < 3 ? CLI_LABELS[Math.min(i, 2)][0] : "");
      return `<label class="cli-ph"><span class="cl-thumb"><i>🏺</i><img data-climg="${esc(id)}" alt="Photo ${i + 1}"></span><select data-cliph="${esc(id)}" aria-label="What photo ${i + 1} shows"><option value="">Not used</option>${CLI_LABELS.map(([k, n]) => `<option value="${k}" ${l === k ? "selected" : ""}>${n}</option>`).join("")}</select></label>`; }).join("")}</div>
      <p class="fine">${clPl(pick.length, "photo")} will be studied (3 at most). The maker's mark close up helps the most.</p>`
    : `<p class="cl-hint">Add 1-3 photos first: the front, the back or underside, and the maker's mark close up.</p>`;
  const mark = D.mark && typeof D.mark === "object" ? D.mark : {}, age = D.age && typeof D.age === "object" ? D.age : {}, origin = D.origin && typeof D.origin === "object" ? D.origin : {};
  const warn = (Array.isArray(D.warnings) ? D.warnings : []).map(w => cliS(w, 240)).filter(Boolean).slice(0, 6), sales = (Array.isArray(D.sales) ? D.sales : []).filter(x => x && clNum(x.price)).slice(0, 5);
  const auction = cliRange(D.auction), resale = cliRange(D.resale);
  const res = !I ? "" : `
    ${cliS(D.what) ? `<div class="cl-box"><h3>What It Looks Like</h3><p>${esc(cliS(D.what, 300))}</p>${cliS(D.photoNote) ? `<p class="fine">${esc(cliS(D.photoNote, 240))}</p>` : ""}</div>` : ""}
    <div class="cl-box"><h3>🔍 Maker's Mark Detective</h3>${cliS(mark.reads) || cliS(mark.maker) ? `<div class="cls-rg"><b>The mark reads</b><small>${esc(cliS(mark.reads, 160) || "Not readable")}</small></div>
        <div class="cls-rg"><b>Maker</b><small>${esc(cliS(mark.maker, 160) || "Not matched")}${cliS(mark.years) ? " · mark used " + esc(cliS(mark.years, 60)) : ""} ${cliLink(mark.url, "source")}</small></div>` : `<p class="cl-hint">No maker's mark could be read - a close, sharp photo of the mark helps.</p>`}</div>
    <div class="cl-box"><h3>Age &amp; Origin</h3><div class="cls-rg"><b>Age</b><small>${esc(cliS(age.estimate, 120) || "Not known")}${cliS(age.why) ? " - " + esc(cliS(age.why, 240)) : ""}</small></div>
      <div class="cls-rg"><b>Made in</b><small>${esc(cliS(origin.estimate, 120) || "Not known")}${cliS(origin.why) ? " - " + esc(cliS(origin.why, 240)) : ""}</small></div></div>
    ${warn.length ? `<div class="cl-box cli-warnbox"><h3>⚠️ Reproduction &amp; Authenticity Warnings</h3>${warn.map(w => `<p>• ${esc(w)}</p>`).join("")}</div>` : ""}
    ${cliS(D.rarity) ? `<div class="cl-box"><h3>Why It Is (or Isn't) Rare</h3><p>${esc(cliS(D.rarity, 500))}</p></div>` : ""}
    <div class="cl-box cli-value"><h3>Value Report <small>AI estimates</small></h3>
      <div class="cli-two"><div><small>AUCTION</small><b>${auction ? clMoney(auction.lo) + (auction.hi !== auction.lo ? " - " + clMoney(auction.hi) : "") : "-"}</b><p class="fine">${esc(cliS(D.auction && D.auction.basis, 200) || "What pieces like this hammer for at auction.")}</p></div>
        <div><small>RESALE</small><b>${resale ? clMoney(resale.lo) + (resale.hi !== resale.lo ? " - " + clMoney(resale.hi) : "") : "-"}</b><p class="fine">${esc(cliS(D.resale && D.resale.basis, 200) || "What a shop or private seller typically gets.")}</p></div></div>
      <p class="fine">Both are AI estimates from the photos and the pages below - not an appraisal and not sold-price evidence.</p>
      ${resale ? cliValueHtml(it, resale, "Resale range") : ""}
      ${sales.length ? `<h4 class="clv-h4">Comparable sales found</h4>${sales.map(x => `<div class="clv-comp"><b>${clMoney2(clNum(x.price))}</b><span>${esc([cliS(x.what, 80), cliS(x.date, 30), cliS(x.where, 60)].filter(Boolean).join(" · "))}</span>${cliLink(x.url, "page")}</div>`).join("")}` : ""}</div>`;
  return `<div class="cl-box"><h3>${esc(it.t)}</h3>${photos}<button class="cl-ghost cls-wide" data-cledit="${esc(it.id)}">${clIco("camera")} Add a photo</button></div>
    ${CLI_MSG ? `<p class="fine cl-warn">${esc(CLI_MSG)}</p>` : ""}
    ${it.ph.length ? cliRunBtn("cantique", "Run Antique Intelligence", !!I && !CLI_BUSY) : ""}
    ${res}${cliSourcesHtml(I)}
    <div class="cl-box"><h3>Antique References</h3><div class="cl-links"><a class="cl-ghost" href="${esc("https://www.liveauctioneers.com/search/?keyword=" + encodeURIComponent(it.t))}" target="_blank" rel="noopener">${clIco("link")} LiveAuctioneers</a>
      <a class="cl-ghost" href="https://www.kovels.com/" target="_blank" rel="noopener">${clIco("link")} Kovels</a><a class="cl-ghost" href="${esc("https://www.ha.com/c/search-results.zx?N=0&Ntt=" + encodeURIComponent(it.t))}" target="_blank" rel="noopener">${clIco("link")} Heritage auction archives</a></div></div>`;
}

// ------------------------------------------------------------ clicks
function cliClick(ds) {
  if (ds.cli) { cliRun(ds.cli); return true; }
  if (ds.clisec) { CLI_SEC = ds.clisec; showCl(); return true; }
  if (ds.clipcgs) { const it = clItem(CL_CUR); delete CLI_PCGS_TRIED[CL_CUR]; cliPcgsCheck(it, true); showCl(); return true; }
  if (ds.cliuse) { const it = clItem(CL_CUR); if (!it || !it.intel || cliOwnRecent(it)) return true; const D = it.intel.data || {};
    const r = it.intel.kind === "coin" ? cliRange(D.range) : cliRange(D.resale); if (!r) return true;
    it.vals.push({ d: today(), lo: r.lo, hi: r.hi, src: "ai", note: it.intel.kind === "coin" ? "AI research" : "AI research (resale)" }); it.up = Date.now(); save(); toast("Added as an AI estimate ✓"); showCl(); render(); return true; }
  return false;
}
if (typeof document !== "undefined") document.addEventListener("change", e => {
  if (typeof MODE === "undefined" || MODE !== "collection" || !e.target || !e.target.dataset || !e.target.dataset.cliph) return;
  const id = CL_CUR, P = CLI_PH[id] = CLI_PH[id] || {}, it = clItem(id); if (!it) return;
  it.ph.forEach((p, i) => { if (P[p] === undefined) P[p] = i < 3 ? CLI_LABELS[Math.min(i, 2)][0] : ""; });   // the defaults become real choices
  P[e.target.dataset.cliph] = e.target.value;
  if (cliPicked(it).length > 3 || it.ph.filter(p => P[p]).length > 3) { P[e.target.dataset.cliph] = ""; toast("3 photos at most"); }
  showCl();
});
const CLI_PANES = { coinintel: cliCoinHtml, antintel: cliAntiqueHtml };
