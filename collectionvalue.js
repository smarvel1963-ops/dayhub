/* SAVE AS: collectionvalue.js · LOCATION: C:/MarvelApps/dayhub/collectionvalue.js
 * COLLECTION HUB - MONEY + RESEARCH TOOLS (11/30: Scott's competitor study, docs/collectionhub_design_2026-11-29/
 * SCI_MARKET_MOVERS_COMPARISON_2026-11-30.md - "Market Movers + Missing Collection Intelligence"; features learned, never their look,
 * names or data). Fetched once with collectionsets.js (clSetsLoad). Every top-level name is clv / CLV.
 * BUILT ON THE PERSON'S OWN DATA ONLY - no licensed price data exists yet (Scott 11/29: "no spend yet"):
 *  - Value history 7d / 30d / 90d / 1y / All, from the values they recorded (theirs, sales they found, labeled AI estimates).
 *  - Investment dashboard numbers: value, invested (cost + expenses), estimated unsold gain, REALIZED profit kept apart (Mark as sold).
 *  - Your Movers: biggest risers / fallers among THEIR OWN pieces, from their own value history - never "the market".
 *  - Possible grades in the grading calculator (expected value + the risk of coming back lower).
 *  - Should I Buy It?: asking price + shipping vs their saved sales, their own estimates and a labeled AI estimate (1 credit).
 *  - Sold comparables they save per piece (price, date, grade, where, link) - the ONLY sales history shown.
 *  - Sell or hold: their value history + selling fees + shipping. No demand claims, no forecast.
 *  - Variation Finder (built-in sets; mint marks, well-known varieties, printings) and the wanted-piece page (target price, comps).
 *  - 12/01 (Scott: "Yes, build it"): a "good buy?" check for the pieces he's MISSING (he buys them on eBay / Whatnot) - "Check a
 *    price" on each Missing-list row and under a run's grid (collectionsets.js) opens Should I Buy It? with the piece, its kind and the
 *    run's "Price missing pieces in" grade filled in (data-clvdealmiss); the answer is in plain words - "Good buy - under the low end
 *    by $X" / "Fair - inside the range" / "High - over the high end by $X" - and every row keeps its label (an AI estimate still says
 *    "AI estimate - not sold-price evidence"). Matching a name now needs whole words, so #5 never picks up #50's sales or values.
 *    Sell-through is NOT built: no free, allowed source has it.
 *  NOT BUILT (need licensed data - Scott's call): market-wide movers / pulse / volume, a deal finder scanning live listings,
 *  verified multi-marketplace sales, live price alerts. Nothing here may look like market data.
 */
"use strict";
const CLV_RANGES = [["7d", "7 days", 7], ["30d", "30 days", 30], ["90d", "90 days", 90], ["1y", "1 year", 365], ["all", "All", 0]];
let CLV_RANGE = "30d", CLV_SOLDFORM = "", CLV_DEAL = null, CLV_DEALAI = null, CLV_GR = null, CLV_GRAI = null, CLV_VSET = "lincoln", CLV_VYEAR = "", CLV_WP = "";
const clvMoneyR = v => v ? (v.lo === v.hi ? clMoney(v.lo) : `${clMoney(v.lo)} - ${clMoney(v.hi)}`) : "";
const clvSign = n => (n >= 0 ? "+" : "−") + clMoney(Math.abs(n));
const clvPct = (a, b) => a ? Math.round((b - a) / a * 1000) / 10 : null;
const clvAt = (it, d) => { let x = null; for (const v of it.vals || []) if (v.d <= d) x = v; return x; };   // its value on that day (entries are kept in date order)
const clvFirst = () => clAllItems().reduce((m, it) => { const v = (it.vals || [])[0]; return v && (!m || v.d < m) ? v.d : m; }, "") || today();
const clvStart = r => { const R = CLV_RANGES.find(x => x[0] === r) || CLV_RANGES[1]; return R[2] ? addDays(today(), -R[2]) : clvFirst(); };
const clvRangeChips = () => `<div class="cl-chips clv-ranges">${CLV_RANGES.map(([k, l]) => `<button class="cl-chip ${CLV_RANGE === k ? "on" : ""}" data-clvrange="${k}">${l}</button>`).join("")}</div>`;
const clvHeld = (it, d) => !it.sold || it.sold.d > d;           // still in the collection on that day

// ------------------------------------------------------------ VALUE HISTORY (feature 1)
function clvSeries(r) {
  const s = clvStart(r), n = Math.max(1, -daysUntil(s)), step = Math.max(1, Math.ceil(n / 40)), days = [];
  for (let i = 0; i < n; i += step) days.push(addDays(s, i)); days.push(today());
  const L = clAllItems();
  return days.map(d => ({ d, v: L.reduce((t, it) => t + (clvHeld(it, d) ? clMid(clvAt(it, d)) : 0), 0) }));
}
function clvChange(r) {                // like for like: pieces still held that already had a value at the start - adding pieces is not a gain
  const s = clvStart(r), had = clItems().map(it => [clvAt(it, s), clLast(it)]).filter(([a]) => a);
  const then = had.reduce((t, [a]) => t + clMid(a), 0), now = had.reduce((t, [, b]) => t + clMid(b), 0);
  return { then, now, d: now - then, pct: clvPct(then, now), n: had.length, s };
}
function clvChartHtml() {
  const P = clvSeries(CLV_RANGE), vals = P.map(p => p.v), C = clvChange(CLV_RANGE), now = clTotals(clItems()).value;
  const good = new Set(vals.filter(v => v > 0)).size >= 2;
  const W = 300, H = 90, mx = Math.max(...vals), mn = Math.min(...vals.filter(v => v > 0).concat([mx])), span = Math.max(1, mx - mn);
  const xy = P.map((p, i) => [Math.round(i * W / Math.max(1, P.length - 1)), Math.round(H - 8 - (p.v ? (p.v - mn) / span : 0) * (H - 16))]);
  const sd = new Date(C.s + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${clvRangeChips()}
    ${good ? `<div class="clv-chart"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="Collection value, ${esc(CLV_RANGE)}"><polyline points="${xy.map(p => p.join(",")).join(" ")}" fill="none" stroke="#39e07a" stroke-width="2.5"/></svg>
      <div class="clv-axis"><small>${esc(sd)}</small><small>Today</small></div></div>` : `<p class="cl-hint">Your value history fills in as you value pieces over time.</p>`}
    <div class="cl-vrow"><span>Collection value now</span><b>${clMoney(now)}</b></div>
    ${C.n ? `<div class="cl-vrow"><span>Change since ${esc(sd)}</span><b class="${C.d >= 0 ? "up" : "down"}">${clvSign(C.d)}${C.pct != null ? ` (${C.pct >= 0 ? "+" : ""}${C.pct}%)` : ""}</b></div>
      <p class="fine">Like for like: the ${clPl(C.n, "piece")} you'd valued by then. New pieces aren't counted as a gain. From your own values (yours, sales you found, AI estimates).</p>` : `<p class="fine">No piece had a value back then to compare.</p>`}`;
}

// ------------------------------------------------------------ INVESTMENT DASHBOARD: realized profit (feature 2)
function clvRealized() {
  const S = clSoldItems(), net = it => it.sold.price - it.sold.fees - it.sold.ship, withCost = S.filter(it => clInvested(it) > 0);
  return { n: S.length, net: S.reduce((t, it) => t + net(it), 0), profit: withCost.reduce((t, it) => t + net(it) - clInvested(it), 0), noCost: S.length - withCost.length, S };
}
function clvRealizedHtml() {
  const R = clvRealized(); if (!R.n) return `<p class="fine">Sold a piece? Open it and tap <b>Mark as sold</b> - its profit shows here, kept apart from the value of what you still own.</p>`;
  return `<div class="cl-box clv-realized"><h3>Sold Pieces <small>realized</small></h3>
    <div class="cl-vrow"><span>Realized profit</span><b class="${R.profit >= 0 ? "up" : "down"}">${clvSign(R.profit)}</b></div>
    <div class="cl-vrow"><span>Net from sales (after fees + shipping)</span><b>${clMoney(R.net)}</b></div>
    <p class="fine">${clPl(R.n, "sold piece")}.${R.noCost ? ` ${clPl(R.noCost, "piece")} had no cost recorded - left out of the profit.` : ""} Profit = sale price − fees − shipping − what you paid − its expenses.</p>
    <button class="cl-link" data-clcat="all" data-cltag="__sold" data-cltab="list">See sold pieces ›</button></div>`;
}

// ------------------------------------------------------------ YOUR MOVERS (feature 3): their own pieces, their own history
function clvMovers(r) {
  const s = clvStart(r), out = [];
  for (const it of clItems()) { const a = r === "all" ? (it.vals || [])[0] : clvAt(it, s) || (it.vals || []).find(v => v.d > s), b = clLast(it);   // valued later inside the range: from its first value then
    if (!a || !b || a === b) continue; const d = clMid(b) - clMid(a); if (d) out.push({ it, a, b, d, pct: clvPct(clMid(a), clMid(b)) }); }
  return { up: out.filter(x => x.d > 0).sort((x, y) => y.d - x.d).slice(0, 5), down: out.filter(x => x.d < 0).sort((x, y) => x.d - y.d).slice(0, 5) };
}
const clvMoverRow = m => `<button class="cl-row clv-mrow" data-clitem="${esc(m.it.id)}">${clThumb(m.it)}<span class="grow"><b>${esc(m.it.t)}</b><small>${clMoney(clMid(m.a))} → ${clMoney(clMid(m.b))} · ${clSrcShort(m.b.src)}</small></span>
  <span class="cl-rv"><b class="${m.d > 0 ? "up" : "down"}">${clvSign(m.d)}</b><small class="${m.d > 0 ? "up" : "down"}">${m.pct != null ? (m.pct >= 0 ? "+" : "") + m.pct + "%" : ""}</small></span></button>`;
function clvMoversHtml() {
  const M = clvMovers(CLV_RANGE), lab = (CLV_RANGES.find(x => x[0] === CLV_RANGE) || [])[1];
  return `<div class="cl-box clv-movers"><h3>Your Movers <small>${esc(CLV_RANGE === "all" ? "all time" : "last " + lab)}</small></h3>
    <p class="fine">Your own pieces, from the values you've recorded - not the market. A piece first valued inside this time counts from that first value.</p>
    <h4 class="clv-h4">▲ Rising</h4>${M.up.map(clvMoverRow).join("") || `<p class="cl-hint">No piece went up in this time.</p>`}
    <h4 class="clv-h4">▼ Dropping</h4>${M.down.map(clvMoverRow).join("") || `<p class="cl-hint">No piece went down in this time.</p>`}</div>`;
}
function clvHomeMovers() {
  const M = clvMovers("30d"); if (!M.up.length && !M.down.length) return "";
  const one = (m, w) => m ? `<span class="clv-hm"><small>${w}</small><b>${esc(m.it.t)}</b><em class="${m.d > 0 ? "up" : "down"}">${clvSign(m.d)}</em></span>` : "";
  return `<button class="cl-box clv-homemovers" data-cltab="values" data-clvrange="30d"><h3>Your Movers <span class="cl-link">30 days ›</span></h3>
    <span class="clv-hms">${one(M.up[0], "▲ Biggest riser")}${one(M.down[0], "▼ Biggest drop")}</span><small class="fine">Your own pieces - not the market.</small></button>`;
}

// ------------------------------------------------------------ A PIECE: sold banner, costs, sold comparables (features 2 + 6)
function clvSoldBanner(it) {
  if (!it.sold) return "";
  const S = it.sold, net = S.price - S.fees - S.ship, inv = clInvested(it);
  return `<div class="cl-box clv-soldbox"><b>Sold ${esc(prettyD(S.d))} for ${clMoney2(S.price)}${S.to ? " · " + esc(S.to) : ""}</b>
    <div class="cl-vrow"><span>You kept (after ${clMoney2(S.fees)} fees + ${clMoney2(S.ship)} shipping)</span><b>${clMoney2(net)}</b></div>
    ${inv ? `<div class="cl-vrow"><span>Profit vs ${clMoney2(inv)} put in</span><b class="${net - inv >= 0 ? "up" : "down"}">${clvSign(net - inv)}</b></div>` : `<p class="fine">No cost recorded, so no profit figure.</p>`}
    <button class="cl-link danger" data-clvunsold="${esc(it.id)}">${CL_ARM === "unsold:" + it.id ? "Tap again - it goes back into your collection" : "Undo sale"}</button></div>`;
}
const clvCompsOf = key => { if (key.startsWith("i:")) { const it = clItem(key.slice(2)); return it ? it.comps : null; } const w = cl().watch[key.slice(2)]; return w ? (w.comps = w.comps || []) : null; };
const clvMedian = a => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0; };
function clvCompsBox(key, comps, gradeHint) {
  const L = comps.slice().sort((a, b) => (b.d || "").localeCompare(a.d || "")), pr = L.slice(0, 10).map(c => c.price);
  return `<div class="cl-box clv-comps"><h3>Sold Comparables <small>${L.length ? clPl(L.length, "sale") : "none yet"}</small></h3>
    <p class="fine">Sales you found for pieces like this - the only sales history Collection Hub shows. Sold prices, not asking prices.</p>
    ${L.length ? `<div class="cl-vrow"><span>Median of your newest ${Math.min(10, L.length)}</span><b>${clMoney(clvMedian(pr))}</b></div><div class="cl-vrow"><span>Range</span><b>${clMoney(Math.min(...pr))} - ${clMoney(Math.max(...pr))}</b></div>
      <div class="clv-clist">${L.map(c => { const i = comps.indexOf(c); return `<div class="clv-comp"><b>${clMoney2(c.price)}</b><span>${esc([c.grade, c.d ? prettyD(c.d) : "", c.where].filter(Boolean).join(" · ") || "-")}</span>
        ${c.url ? `<a class="cl-photobtn" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">📷 See the auction photos ›</a>` : ""}<button class="clv-x" data-clvcompdel="${esc(key + "|" + i)}" aria-label="Remove this sale">✕</button></div>`; }).join("")}</div>
      ${key.startsWith("i:") ? `<button class="cl-ghost cls-wide" data-clvcompuse="${esc(key)}">${clIco("trend")} Use these sales as my value</button>` : ""}` : ""}
    <form class="clv-cform" data-clvcomp="${esc(key)}"><input name="price" inputmode="decimal" placeholder="Sold for $" aria-label="Sold for" required><input name="d" type="date" value="${today()}" aria-label="Date sold">
      <input name="grade" maxlength="40" placeholder="Grade" aria-label="Grade" value="${esc(gradeHint || "")}"><input name="where" maxlength="60" placeholder="Where (e.g. auction)" aria-label="Where it sold">
      <input name="url" maxlength="300" inputmode="url" placeholder="Link (optional)" aria-label="Link to the sale"><button class="cl-ghost">Save sale</button></form></div>`;
}
function clvItemBoxes(it) {
  const inv = clInvested(it), ex = it.exp || [];
  const costs = `<div class="cl-box clv-costs"><h3>What You've Put In <small>${clMoney2(inv)}</small></h3>
    <div class="cl-vrow"><span>What I paid</span><b>${it.cost ? clMoney2(it.cost) : "-"}</b></div>
    ${ex.map((x, i) => `<div class="cl-vrow"><span>${esc(x.what)}${x.d ? " · " + esc(prettyD(x.d)) : ""}</span><b>${clMoney2(x.amt)} <button class="clv-x" data-clvexpdel="${esc("i:" + it.id + "|" + i)}" aria-label="Remove this cost">✕</button></b></div>`).join("")}
    <form class="clv-eform" data-clvexp="${esc(it.id)}"><select name="what" aria-label="What it was for">${["Grading", "Shipping", "Insurance", "Supplies", "Repair / restoration", "Other"].map(w => `<option>${w}</option>`).join("")}</select>
      <input name="amt" inputmode="decimal" placeholder="$" aria-label="Amount" required><input name="d" type="date" value="${today()}" aria-label="Date"><button class="cl-ghost">Add cost</button></form>
    <p class="fine">Grading, shipping and other costs count toward what you've put in - and toward profit when you sell.</p></div>`;
  const sell = it.sold ? "" : CLV_SOLDFORM === it.id ? `<form class="cl-box cl-form clv-sform" data-clvsold="${esc(it.id)}"><h3>Mark as Sold</h3>
      <div class="two"><label class="field">Sold for $ * <input name="price" inputmode="decimal" required></label><label class="field">Sold on <input name="d" type="date" value="${today()}"></label></div>
      <div class="two"><label class="field">Selling fees $ <input name="fees" inputmode="decimal" placeholder="0"></label><label class="field">Shipping I paid $ <input name="ship" inputmode="decimal" placeholder="0"></label></div>
      <label class="field">Sold where (optional) <input name="to" maxlength="60" placeholder="e.g. UseMart, a show"></label>
      <p class="fine">It leaves your collection value and sets, and its profit shows on the Investment Dashboard. You can undo it.</p>
      <button class="cl-cta">${clIco("tag")} Mark as sold</button></form>` : `<button class="cl-ghost cls-wide" data-clvsoldform="${esc(it.id)}">${clIco("tag")} Mark as sold</button>`;
  return costs + clvCompsBox("i:" + it.id, it.comps || [], clGradeQ(it)) + sell;
}

// ------------------------------------------------------------ SELL OR HOLD (feature 7): their numbers, no forecast
function clvSellHoldHtml(it) {
  const F = cl().fees, v = clLast(it), inv = clInvested(it), keep = x => Math.round((x * (1 - F.pct / 100) - F.ship) * 100) / 100;
  const ch = days => { const a = clvAt(it, addDays(today(), -days)); return a && v && a !== v ? clvPct(clMid(a), clMid(v)) : null; };
  const c90 = ch(90), c365 = ch(365), comps = (it.comps || []).map(c => c.price);
  return `<div class="cl-box clv-sellhold"><h3>Sell or Hold?</h3>
    ${v ? `<div class="cl-vrow"><span>Your latest value (${esc(clSrcShort(v.src))}, ${esc(prettyD(v.d))})</span><b>${clvMoneyR(v)}</b></div>
      <div class="cl-vrow"><span>Your values, last 90 days</span><b class="${c90 == null ? "" : c90 >= 0 ? "up" : "down"}">${c90 == null ? "not enough history" : (c90 >= 0 ? "+" : "") + c90 + "%"}</b></div>
      <div class="cl-vrow"><span>Your values, last year</span><b class="${c365 == null ? "" : c365 >= 0 ? "up" : "down"}">${c365 == null ? "not enough history" : (c365 >= 0 ? "+" : "") + c365 + "%"}</b></div>
      ${comps.length ? `<div class="cl-vrow"><span>Your saved sales (median)</span><b>${clMoney(clvMedian(comps))}</b></div>` : ""}
      ${clTiersHtml(v, "Three asking prices from your latest value - estimates, not a promise of what it sells for.")}
      <div class="cl-vrow"><span>Sell at that value - you'd keep</span><b>${clMoney(keep(v.lo))}${v.hi !== v.lo ? " - " + clMoney(keep(v.hi)) : ""}</b></div>
      ${inv ? `<div class="cl-vrow"><span>Vs ${clMoney2(inv)} you've put in</span><b class="${keep(clMid(v)) - inv >= 0 ? "up" : "down"}">${clvSign(keep(clMid(v)) - inv)}</b></div>` : ""}`
      : `<p class="cl-hint">Add a value first (yours, a sale you found, or an AI estimate) to see what selling would leave you.</p>`}
    <form class="clv-fform" data-clvfees="1"><label>Selling fees % <input name="pct" inputmode="decimal" value="${F.pct}" aria-label="Selling fees percent"></label>
      <label>Shipping $ <input name="ship" inputmode="decimal" value="${F.ship || ""}" placeholder="0" aria-label="Shipping"></label><button class="cl-ghost">Update</button></form>
    <p class="fine">Numbers from your own entries - not a forecast. No one can promise where a price goes next.</p></div>`;
}

// ------------------------------------------------------------ POSSIBLE GRADES in the grading calculator (feature 4)
function clvGradeHtml() {
  const it = CL_CUR ? clItem(CL_CUR) : null, G = CL_GRADE || {}, p = Math.min(50, Math.max(0, Number(G.pct) || 13)) / 100, fee = clNum(G.fee), ship = clNum(G.ship), raw = clNum(G.raw);
  const R = CLV_GR || { name: it ? [it.year, it.t].filter(Boolean).join(" ") : "", rows: [{ g: "", v: "", c: 60 }, { g: "", v: "", c: 30 }, { g: "", v: "", c: 10 }] };
  const rows = R.rows.map(r => ({ ...r, v: clNum(r.v), c: Math.max(0, Math.min(100, Number(r.c) || 0)) })), use = rows.filter(r => r.v && r.c), sc = use.reduce((t, r) => t + r.c, 0);
  const net = v => Math.round((v * (1 - p) - fee - ship) * 100) / 100, netRaw = Math.round(raw * (1 - p) * 100) / 100;
  const exp = sc ? use.reduce((t, r) => t + r.v * r.c, 0) / sc : 0, low = use.length ? use.reduce((m, r) => r.v < m.v ? r : m, use[0]) : null, ai = typeof aiOn === "function" && aiOn(), A = CLV_GRAI;
  return `<form class="cl-box cl-form clv-grades" data-clvgrades="1"><h3>Possible Grades</h3>
    <p class="cl-hint">A grade isn't certain. List the grades it could come back at, what each sells for, and how likely you think each is.</p>
    ${it ? "" : `<label class="field">What is it? <input name="name" maxlength="90" value="${esc(R.name)}" placeholder="e.g. 1916-D Mercury Dime"></label>`}
    ${R.rows.map((r, i) => `<div class="clv-grow"><input name="g${i}" maxlength="30" value="${esc(r.g)}" placeholder="${["e.g. MS 64", "e.g. MS 63", "e.g. MS 62"][i]}" aria-label="Grade ${i + 1}">
      <input name="v${i}" inputmode="decimal" value="${esc(r.v || "")}" placeholder="Sells for $" aria-label="Value at grade ${i + 1}"><input name="c${i}" inputmode="numeric" value="${esc(r.c)}" aria-label="Chance % for grade ${i + 1}"><span>%</span>
      ${r.src === "ai" ? `<em class="clv-ai">AI est.</em>` : ""}</div>`).join("")}
    <div class="cl-btns"><button class="cl-ghost">${clIco("scale")} Work it out</button>${ai && !clOut() ? `<button type="button" class="cl-ghost" data-clvgai="1" ${A && A.busy ? "disabled" : ""}>${clIco("spark")} AI values · 1 credit</button>` : ""}</div>
    ${A && A.err ? `<p class="fine cl-warn">${esc(A.err)}</p>` : A && A.busy ? `<p class="fine">✨ Thinking…</p>` : ""}
    ${use.length ? `<div class="cl-vrow"><span>Expected graded sale (weighted by your chances)</span><b>${clMoney(exp)}</b></div>
      <div class="cl-vrow"><span>Grade it - you'd expect to keep</span><b>${clMoney2(net(exp))}</b></div>
      ${raw ? `<div class="cl-vrow"><span>Sell it raw - you keep</span><b>${clMoney2(netRaw)}</b></div><div class="cl-vrow"><span>Expected difference</span><b class="${net(exp) - netRaw >= 0 ? "up" : "down"}">${clvSign(net(exp) - netRaw)}</b></div>` : `<p class="fine">Put the raw value in the box above to compare.</p>`}
      ${low && use.length > 1 ? `<div class="clv-risk"><b>If it comes back ${esc(low.g || "at the lowest grade")}</b> (${Math.round(low.c / sc * 100)}% by your chances): you'd keep ${clMoney2(net(low.v))}${raw ? ` - ${net(low.v) >= netRaw ? "still more than" : "less than"} selling raw` : ""}.</div>` : ""}`
      : `<p class="fine">Values: use sold prices for each grade, or ask the AI helper (labeled, not sold-price evidence).</p>`}
    <p class="fine">Uses the grading fee, shipping and selling fees from the calculator above.</p></form>`;
}
async function clvGradeAi() {
  const it = CL_CUR ? clItem(CL_CUR) : null, R = CLV_GR, name = it ? [it.year, it.t].filter(Boolean).join(" ") : (R && R.name) || "";
  if (!R || !name) { toast("Say what it is and list the grades first"); return; }
  const rows = R.rows.map((r, i) => ({ r, i })).filter(x => x.r.g); if (!rows.length) { toast("Type the grades first (e.g. MS 64)"); return; }
  CLV_GRAI = { busy: true }; showCl();
  try {
    const j = await aiCall("crefresh", JSON.stringify({ items: rows.map(x => ({ id: "g" + x.i, category: clCat(it ? it.cat : "coins")[1], name, grade: x.r.g, value: "not valued" })) }));
    clCredSet(j.cl_left, j.cl_total);
    const a = typeof aiJSON === "function" ? aiJSON(j.text) : null;
    for (const x of (a && Array.isArray(a.items) ? a.items : [])) { const k = Number(String(x.id).slice(1)), lo = clNum(x.low), hi = Math.max(clNum(x.high), lo);
      if (R.rows[k] && (lo || hi)) { R.rows[k].v = Math.round((lo + (hi || lo)) / 2); R.rows[k].src = "ai"; } }
    CLV_GRAI = null;
  } catch (e) { CLV_GRAI = { err: clIsOutErr(e) ? "You've used this month's AI credits." : "The AI helper stopped (" + (e.message || "try again") + ")." }; if (clIsOutErr(e)) clCredSet(0); }
  showCl();
}

// ------------------------------------------------------------ SHOULD I BUY IT? (feature 5)
const clvNorm = s => String(s || "").toLowerCase().replace(/[^a-z0-9#]+/g, " ").trim();
const clvSame = (a, b) => { a = clvNorm(a); b = clvNorm(b); if (a.length < 6 || b.length < 6) return false; if (a === b) return true;   // whole words only (12/01: #5 is not #50)
  const [sh, lg] = a.length < b.length ? [a, b] : [b, a]; return (" " + lg + " ").includes(" " + sh + " "); };
function clvRefs(t, grade) {
  const comps = [], own = [];
  for (const it of clAllItems()) if (clvSame(it.t, t) || clvSame([it.year, it.t].join(" "), t)) {
    for (const c of it.comps || []) comps.push({ ...c, from: it.t }); const v = clLast(it); if (v && !it.sold) own.push({ v, from: "Your piece: " + it.t }); }
  for (const [, w] of Object.entries(cl().watch)) if (clvSame(w.t, t)) { for (const c of w.comps || []) comps.push({ ...c, from: w.t }); const v = (w.vals || []).slice(-1)[0]; if (v) own.push({ v, from: "Your watchlist: " + w.t }); }
  if (typeof clsMissing === "function") for (const m of clsMissing()) if (m.est && clvSame(m.name, t) && !own.some(o => o.from.endsWith(m.name))) own.push({ v: m.est, from: "Your missing list: " + m.name });
  const g = clvNorm(grade), same = g ? comps.filter(c => clvNorm(c.grade).includes(g) || (g && clvNorm(c.grade) && g.includes(clvNorm(c.grade)))) : [];
  return { comps: (same.length ? same : comps).sort((a, b) => (b.d || "").localeCompare(a.d || "")).slice(0, 8), allGrades: !!g && !same.length && comps.length > 0, own };
}
function clvVerdict(total, lo, hi) {
  if (total < lo) return [`Good buy - under the low end by ${clMoney(lo - total)}`, "up"];     // 12/01 plain words (Scott: "Yes, build it")
  if (total <= hi) return ["Fair - inside the range", ""];
  return [`High - over the high end by ${clMoney(total - hi)}`, "down"];
}
function clvDealHtml() {
  const D = CLV_DEAL || { t: "", cat: "coins", grade: "", ask: "", ship: "", pct: "" }, ai = typeof aiOn === "function" && aiOn();
  const form = `<form class="cl-box cl-form" data-clvdeal="1"><h3>Should I Buy It?</h3><p class="cl-hint">Type what's for sale and its price. Collection Hub compares it with the sales you've saved, your own estimates and (if you ask) an AI estimate.</p>
    <label class="field">What is it? * <input name="t" maxlength="90" required value="${esc(D.t)}" placeholder="e.g. 1914-D Lincoln Cent"></label>
    <div class="two"><label class="field">Kind <select name="cat">${CL_CATS.map(([k, n, e]) => `<option value="${k}" ${D.cat === k ? "selected" : ""}>${e} ${esc(n)}</option>`).join("")}</select></label>
      <label class="field">Grade / condition <input name="grade" maxlength="40" value="${esc(D.grade)}" placeholder="e.g. F 12"></label></div>
    <div class="two"><label class="field">Asking price $ * <input name="ask" inputmode="decimal" required value="${esc(D.ask)}"></label><label class="field">Shipping $ <input name="ship" inputmode="decimal" value="${esc(D.ship)}" placeholder="0"></label></div>
    <label class="field">Buyer's fee or sales tax % <input name="pct" inputmode="decimal" value="${esc(D.pct)}" placeholder="0"></label>
    <button class="cl-cta">${clIco("scale")} Compare</button></form>`;
  if (!CLV_DEAL || !clNum(D.ask)) return form + `<p class="fine">No live listings are scanned - you bring the price, Collection Hub brings your own records.</p>`;
  const total = Math.round((clNum(D.ask) * (1 + Math.min(50, Math.max(0, Number(D.pct) || 0)) / 100) + clNum(D.ship)) * 100) / 100;
  const R = clvRefs(D.t, D.grade), pr = R.comps.map(c => c.price), key = clvNorm(D.t + "|" + D.grade), A = CLV_DEALAI && CLV_DEALAI.key === key ? CLV_DEALAI : null;
  const vrow = (lab, lo, hi, note) => { const [w, c] = clvVerdict(total, lo, hi); return `<div class="clv-ref"><div class="cl-vrow"><span>${esc(lab)}</span><b>${lo === hi ? clMoney(lo) : clMoney(lo) + " - " + clMoney(hi)}</b></div><div class="clv-vd ${c}">${esc(w)}</div>${note ? `<p class="fine">${note}</p>` : ""}</div>`; };
  return form + `<div class="cl-box clv-deal"><div class="cl-vrow clv-total"><span>Your total cost</span><b>${clMoney2(total)}</b></div>
      <h4 class="clv-h4">Your saved sales</h4>${pr.length ? vrow(`${clPl(pr.length, "sale")} (median ${clMoney(clvMedian(pr))})`, Math.min(...pr), Math.max(...pr), R.allGrades ? "No saved sale at that grade - this uses every grade you saved." : "")
        + R.comps.map(c => `<div class="clv-comp"><b>${clMoney2(c.price)}</b><span>${esc([c.grade, c.d ? prettyD(c.d) : "", c.where].filter(Boolean).join(" · "))}</span>${c.url ? `<a class="cl-photobtn" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">📷 See the auction photos ›</a>` : ""}</div>`).join("")
        : `<p class="cl-hint">No saved sales match. Save sold prices on a piece or a watched piece and they show here.</p>`}
      <h4 class="clv-h4">Your own estimates</h4>${R.own.map(o => vrow(o.from + " (" + clSrcShort(o.v.src) + ")", o.v.lo, o.v.hi, "")).join("") || `<p class="cl-hint">None on file for this piece.</p>`}
      <h4 class="clv-h4">AI estimate</h4>${A && A.v ? vrow(`AI estimate${D.grade ? " for " + D.grade : ""}`, A.v.lo, A.v.hi, "AI estimate - not sold-price evidence." + (A.note ? " " + esc(A.note) : ""))
        : A && A.busy ? `<p>✨ Thinking…</p>` : A && A.err ? `<p class="fine cl-warn">${esc(A.err)}</p>`
        : ai && !clOut() ? `<button class="cl-ghost cls-wide" data-clvdealai="1">${clIco("spark")} Ask for an AI estimate · 1 credit</button>` : `<p class="fine">${esc(ai ? "You've used this month's AI credits." : clAiMissing())}</p>`}
      <p class="fine">Compares your numbers only - it doesn't know this seller, the piece's real condition or if it's genuine. Check real sold prices and photos before you pay.</p>
      <div class="cl-btns"><button class="cl-ghost" data-clvdealwatch="1">${clIco("star")} Watch it (target ${clMoney(clNum(D.ask))})</button><a class="cl-ghost" href="${esc("https://www.ebay.com/sch/i.html?_nkw=" + encodeURIComponent(D.t) + "&LH_Sold=1&LH_Complete=1")}" target="_blank" rel="noopener">${clIco("link")} Sold prices</a></div></div>`;
}
async function clvDealAi() {
  const D = CLV_DEAL; if (!D) return;
  const key = clvNorm(D.t + "|" + D.grade); CLV_DEALAI = { key, busy: true }; showCl();
  try {
    const j = await aiCall("crefresh", JSON.stringify({ items: [{ id: "d1", category: clCat(D.cat)[1], name: D.t, grade: D.grade || undefined, value: "not valued" }] }));
    clCredSet(j.cl_left, j.cl_total);
    const a = typeof aiJSON === "function" ? aiJSON(j.text) : null, x = a && Array.isArray(a.items) ? a.items[0] : null, lo = x ? clNum(x.low) : 0, hi = x ? Math.max(clNum(x.high), lo) : 0;
    CLV_DEALAI = lo || hi ? { key, v: { lo: lo || hi, hi: hi || lo }, note: x && x.note ? String(x.note).slice(0, 160) : "" } : { key, err: "Too little to go on - add the year, grade or edition." };
  } catch (e) { CLV_DEALAI = { key, err: clIsOutErr(e) ? "You've used this month's AI credits." : "The AI helper stopped (" + (e.message || "try again") + ")." }; if (clIsOutErr(e)) clCredSet(0); }
  showCl();
}

// ------------------------------------------------------------ WANTED PIECE: target price, own price, comps (features 6 + 10)
const clvAtTarget = w => { const v = (w.vals || []).slice(-1)[0]; return !!(w.target && v && v.lo <= w.target); };
function clvWpHtml() {
  const w = cl().watch[CLV_WP]; if (!w) return `<p class="cl-hint">That piece isn't on your watchlist any more.</p>`;
  const v = (w.vals || []).slice(-1)[0];
  return `<div class="cls-sethead"><span class="cl-thumb"><i>${clCat(w.cat)[2]}</i></span><span><b>${esc(w.t)}</b>${w.note ? `<small>${esc(w.note)}</small>` : ""}</span></div>
    <div class="cl-box"><div class="cl-vrow"><span>Your latest price for it</span><b>${v ? clvMoneyR(v) + " · " + clSrcShort(v.src) : "not priced"}</b></div>
      ${w.target ? `<div class="cl-vrow"><span>Your target</span><b>${clMoney(w.target)}</b></div>${clvAtTarget(w) ? `<div class="clv-vd up">🎯 At or under your target</div>` : `<p class="fine">Not at your target yet.</p>`}` : ""}
      <form class="clv-tform" data-clvtarget="${esc(CLV_WP)}"><label>Target price $ <input name="target" inputmode="decimal" value="${w.target || ""}" aria-label="Target price"></label><button class="cl-ghost">Save</button></form>
      <form class="clv-tform" data-clvwprice="${esc(CLV_WP)}"><label>My price $ <input name="lo" inputmode="decimal" placeholder="low" aria-label="Low price"></label><input name="hi" inputmode="decimal" placeholder="high" aria-label="High price"><button class="cl-ghost">Save</button></form>
      <p class="fine">You'll see a 🎯 note when your own price or an AI estimate for it is at or under your target. No live market feed.</p></div>
    ${clvCompsBox("w:" + CLV_WP, w.comps || [], "")}
    <div class="cl-btns"><button class="cl-cta" data-clvdealfrom="${esc(CLV_WP)}">${clIco("scale")} Should I buy it?</button><a class="cl-ghost" href="${esc("https://usemart.net/#shop?q=" + encodeURIComponent(w.t.slice(0, 90)))}" target="_blank" rel="noopener">Search UseMart</a></div>`;
}

// ------------------------------------------------------------ VARIATION FINDER (feature 8): facts for the built-in sets
const CLV_MINTS = { "": "Philadelphia (no mint mark)", D: "Denver (D)", S: "San Francisco (S)", O: "New Orleans (O)", CC: "Carson City (CC)" };
const CLV_VARS = {   // [year, name, kind, plain why] - well-known varieties only; no prices, no counts
  lincoln: [["1909", "1909 VDB", "Designer's initials", "The first cents carried V.D.B. on the back; they came off within days, so 1909 comes with and without them."],
    ["1917", "1917 Doubled Die Obverse", "Doubled die", "Doubling on IN GOD WE TRUST and the date."],
    ["1922", "1922 No D / Weak D", "Missing mint mark", "Denver made every 1922 cent; worn dies left some with no D or a faint one. Fakes with the D removed are common."],
    ["1936", "1936 Doubled Die Obverse", "Doubled die", "Doubling on the lettering and the date."],
    ["1943", "1943 steel cents", "Wartime metal", "Regular 1943 cents are zinc-coated steel (a magnet sticks). A real 1943 bronze cent is a famous rarity - most 'copper 1943s' are fakes."],
    ["1943", "1943-D/D", "Repunched mint mark", "A second D punched over the first."],
    ["1944", "1944 steel cent", "Off-metal error", "Cents went back to bronze in 1944; a few struck on leftover steel blanks are rare errors."],
    ["1944", "1944-D/S", "Overmintmark", "A D punched over an S."], ["1946", "1946-S/D", "Overmintmark", "An S punched over a D."],
    ["1955", "1955 Doubled Die Obverse", "Doubled die", "Strong doubling on the date and lettering - the best-known Lincoln error."],
    ["1958", "1958 Doubled Die Obverse", "Doubled die", "Only a few are known."]],
  buffalo: [["1913", "Type 1 and Type 2", "Design change", "Type 1: the bison stands on a raised mound. Type 2: on a flat line, made to protect FIVE CENTS from wear."],
    ["1914", "1914/3 overdate", "Overdate", "A 4 punched over a 3."], ["1916", "1916 Doubled Die Obverse", "Doubled die", "Strong doubling on the date - a major rarity."],
    ["1918", "1918/7-D overdate", "Overdate", "An 8 punched over a 7, Denver mint."], ["1935", "1935 Doubled Die Reverse", "Doubled die", "Doubling on FIVE CENTS and E PLURIBUS UNUM."],
    ["1936", "1936-D 3½ legs", "Die polish", "Over-polishing left part of the bison's front leg missing."], ["1937", "1937-D 3-legged", "Die polish", "A die polished too hard left the bison with three legs."],
    ["1938", "1938-D/S and 1938-D/D", "Overmintmark", "A D punched over an S (and over another D)."]],
  morgan: [["1878", "8, 7 and 7-over-8 tail feathers", "Design change", "The first 1878 dollars show 8 tail feathers; the design changed to 7, and some dies show 7 over 8."],
    ["1880", "1880/79-CC", "Overdate", "Carson City dies with 80 over 79."], ["1887", "1887/6 and 1887/6-O", "Overdate", "A 7 punched over a 6."],
    ["1888", "1888-O \"Hot Lips\"", "Doubled die", "Doubling on Liberty's lips and nose."], ["1900", "1900-O/CC", "Overmintmark", "An O over a CC - Carson City dies used at New Orleans."],
    ["1901", "1901 \"Shifted Eagle\"", "Doubled die", "A doubled reverse - the eagle's tail feathers show it."],
    ["1921", "1921 - one more year", "Design note", "Morgan dollars came back for 1921 only, from new, shallower dies."]],
  asm: [["", "Newsstand vs direct-market", "Printing", "From around 1980, comic-shop (direct) copies show a logo or picture in the barcode box; newsstand copies show a barcode."],
    ["", "35¢ price variants (#169-#173)", "Price variant", "In 1977 Marvel tested a 35¢ cover price in some areas; those copies of #169-#173 are scarce."],
    ["", "UK pence copies", "Price variant", "Copies printed with a price in pence for sale in Britain."],
    ["", "Mark Jewelers inserts", "Insert", "Copies sold at military bases with a Mark Jewelers ad insert."],
    ["", "Reprints and facsimiles", "Watch for", "Famous issues have been reprinted - check the indicia inside the cover."]] };
function clvVarsHtml() {
  const sets = typeof CLS_SETS !== "undefined" ? CLS_SETS : []; const s = sets.find(x => x.id === CLV_VSET) || sets[0]; if (!s) return `<p class="cl-hint">Loading…</p>`;
  const V = CLV_VARS[s.id] || [], coin = s.cat === "coins", years = coin ? [...new Set(s.slots.map(x => x.slice(0, 4)))] : [];
  const y = coin ? (years.includes(CLV_VYEAR) ? CLV_VYEAR : "") : "";
  const struck = y ? s.slots.filter(x => x.slice(0, 4) === y) : [], vy = y ? V.filter(v => v[0] === y) : V;
  const mintOf = x => { const m = x.slice(5).replace(/-?(VDB|T[12])$/, "").replace(/-$/, ""); return CLV_MINTS[m] || m; };
  return `<p class="cl-hint">What exists for each date: the mints that struck it and the well-known varieties and errors. Facts only.</p>
    <div class="two"><label class="field">Set <select data-clvvset="1">${sets.map(x => `<option value="${esc(x.id)}" ${x.id === s.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label>
      ${coin ? `<label class="field">Year <select data-clvvyear="1"><option value="">Every year</option>${years.map(x => `<option ${x === y ? "selected" : ""}>${x}</option>`).join("")}</select></label>` : `<span></span>`}</div>
    ${y ? `<div class="cl-box"><h3>${esc(y)} - struck at</h3>${struck.map(x => `<div class="cls-rg"><b>${esc(clsLabel(s, x))}</b><small>${esc(mintOf(x) || "Philadelphia (no mint mark)")}${s.keys[x] ? " · " + esc(s.keys[x][0]) : ""}</small></div>`).join("")}</div>` : ""}
    <div class="cl-box"><h3>${y ? "Varieties for " + esc(y) : coin ? "Varieties and errors" : "Printings and variants"}</h3>${vy.map(([yy, n, k, w]) => `<div class="cls-rg"><b>${esc(n)}</b><span class="cls-badge var">${esc(k)}</span><small>${esc(w)}</small></div>`).join("")
      || `<p class="cl-hint">No well-known variety for ${esc(y)} in this guide.</p>`}</div>`;
}

// ------------------------------------------------------------ clicks + forms (collection.js asks these after collectionsets.js)
function clvClick(ds) {
  if (ds.clvrange) { CLV_RANGE = CLV_RANGES.some(r => r[0] === ds.clvrange) ? ds.clvrange : "30d"; if (ds.cltab) return false; showCl(); return true; }
  if (ds.clvsoldform) { CLV_SOLDFORM = CLV_SOLDFORM === ds.clvsoldform ? "" : ds.clvsoldform; showCl(); return true; }
  if (ds.clvunsold) { const it = clItem(ds.clvunsold); if (!it) return true; if (CL_ARM !== "unsold:" + it.id) { CL_ARM = "unsold:" + it.id; showCl(); return true; }
    delete it.sold; CL_ARM = ""; it.up = Date.now(); save(); toast("Back in your collection"); showCl(); render(); return true; }
  if (ds.clvexpdel || ds.clvcompdel) { const raw = ds.clvexpdel || ds.clvcompdel, k = raw.lastIndexOf("|"), key = raw.slice(0, k), i = Number(raw.slice(k + 1));
    const list = ds.clvexpdel ? (clItem(key.slice(2)) || {}).exp : clvCompsOf(key); if (list && list[i]) { list.splice(i, 1); save(); showCl(); render(); } return true; }
  if (ds.clvcompuse) { const it = clItem(ds.clvcompuse.slice(2)); if (!it || !it.comps.length) return true;
    const pr = it.comps.slice().sort((a, b) => (b.d || "").localeCompare(a.d || "")).slice(0, 10).map(c => c.price);
    it.vals.push({ d: today(), lo: Math.min(...pr), hi: Math.max(...pr), src: "sold", note: `from ${clPl(pr.length, "sale")} you saved` }); it.up = Date.now(); save(); toast("Value added from your sales ✓"); showCl(); render(); return true; }
  if (ds.clvgai) { clvGradeAi(); return true; }
  if (ds.clvdealai) { clvDealAi(); return true; }
  if (ds.clvdealwatch) { const D = CLV_DEAL; if (!D || !D.t) return true; const W = cl().watch, hit = Object.entries(W).find(([, w]) => clvSame(w.t, D.t));
    if (hit) hit[1].target = clNum(D.ask); else W["w" + uid()] = { t: D.t, cat: D.cat, note: D.grade || "", at: Date.now(), vals: [], target: clNum(D.ask), comps: [] };
    save(); toast(`☆ Watching - target ${clMoney(clNum(D.ask))}`); render(); showCl(); return true; }
  if (ds.clvwp) { CLV_WP = ds.clvwp; showCl("wpiece"); return true; }
  if (ds.clvdealmiss) { const id = ds.clvdealmiss, k = id.indexOf("|"), s = k > 0 && typeof clsSet === "function" ? clsSet(id.slice(0, k)) : null; if (!s) return true;   // 12/01 a missing piece
    const x = id.slice(k + 1), st = cl().sets[s.id] || {}, e = (st.est || {})[x];
    CLV_DEAL = { t: clsFull(s, x).slice(0, 90), cat: s.cat, grade: st.g || (e && e.g) || "", ask: "", ship: "", pct: "" }; CLV_DEALAI = null; showCl("deal"); return true; }
  if (ds.clvdealfrom) { const w = cl().watch[ds.clvdealfrom]; CLV_DEAL = w ? { t: w.t, cat: w.cat, grade: "", ask: "", ship: "", pct: "" } : null; CLV_DEALAI = null; showCl("deal"); return true; }
  return false;
}
function clvSubmit(f, data) {
  const D = f.dataset;
  if (D.clvsold) { const it = clItem(D.clvsold), price = clNum(data.price); if (!it) return true; if (!price) { toast("What did it sell for?"); return true; }
    it.sold = { d: clIsD(data.d) ? data.d : today(), price, fees: clNum(data.fees), ship: clNum(data.ship), to: clTxt(data.to, 60) }; it.up = Date.now(); CLV_SOLDFORM = "";
    const net = price - it.sold.fees - it.sold.ship, inv = clInvested(it); save(); toast(inv ? `Sold ✓ ${net - inv >= 0 ? "profit" : "loss"} ${clvSign(net - inv)}` : "Sold ✓"); showCl(); render(); return true; }
  if (D.clvexp) { const it = clItem(D.clvexp), amt = clNum(data.amt); if (!it) return true; if (!amt) { toast("Type the amount"); return true; }
    it.exp.push({ d: clIsD(data.d) ? data.d : "", what: clTxt(data.what, 40) || "Other", amt }); it.up = Date.now(); save(); toast("Cost added ✓"); showCl(); render(); return true; }
  if (D.clvcomp) { const list = clvCompsOf(D.clvcomp), price = clNum(data.price); if (!list) return true; if (!price) { toast("What did it sell for?"); return true; }
    const url = String(data.url || "").trim();
    list.push({ d: clIsD(data.d) ? data.d : "", price, grade: clTxt(data.grade, 40), where: clTxt(data.where, 60), url: /^https?:\/\/[^\s"'<>]{3,290}$/i.test(url) ? url : "" });
    save(); toast(url && !/^https?:\/\//i.test(url) ? "Sale saved (the link needs to start with http)" : "Sale saved ✓"); showCl(); return true; }
  if (D.clvgrades) { CLV_GR = { name: clTxt(data.name, 90), rows: [0, 1, 2].map(i => ({ g: clTxt(data["g" + i], 30), v: clNum(data["v" + i]) || "", c: Math.max(0, Math.min(100, Math.round(Number(data["c" + i]) || 0))),
    src: CLV_GR && CLV_GR.rows[i] && CLV_GR.rows[i].src === "ai" && clNum(data["v" + i]) === clNum(CLV_GR.rows[i].v) ? "ai" : "" })) }; showCl(); return true; }
  if (D.clvdeal) { CLV_DEAL = { t: clTxt(data.t, 90), cat: CL_CATS.some(c => c[0] === data.cat) ? data.cat : "antiques", grade: clTxt(data.grade, 40), ask: clNum(data.ask) || "", ship: clNum(data.ship) || "", pct: Math.min(50, Math.max(0, Number(data.pct) || 0)) || "" };
    if (!CLV_DEAL.t || !CLV_DEAL.ask) toast("Type what it is and its asking price"); showCl(); return true; }
  if (D.clvfees) { const F = cl().fees, p = Number(data.pct); F.pct = Number.isFinite(p) ? Math.min(50, Math.max(0, p)) : 13; F.ship = clNum(data.ship); save(); showCl(); return true; }
  if (D.clvtarget) { const w = cl().watch[D.clvtarget]; if (!w) return true; const t = clNum(data.target); if (t) w.target = t; else delete w.target; save(); toast(t ? `🎯 Target ${clMoney(t)}` : "Target cleared"); showCl(); render(); return true; }
  if (D.clvwprice) { const id = D.clvwprice, w = cl().watch[id], lo = clNum(data.lo), hi = Math.max(clNum(data.hi), lo); if (!w) return true; if (!lo && !hi) { toast("Type a price first"); return true; }
    const v = { d: today(), lo: lo || hi, hi: hi || lo, src: "me" }; w.vals = (w.vals || []).concat([v]).slice(-12);
    const k = id.indexOf("|"), s = k > 0 && typeof clsSet === "function" ? clsSet(id.slice(0, k)) : null; if (s) clsSt(s.id).est[id.slice(k + 1)] = { ...v };   // a set's missing piece: its price on the Missing list too
    save(); toast("Price saved ✓"); showCl(); render(); return true; }
  return false;
}
if (typeof document !== "undefined") document.addEventListener("change", e => {
  if (typeof MODE === "undefined" || MODE !== "collection" || !e.target || !e.target.dataset) return;
  if (e.target.dataset.clvvset) { CLV_VSET = e.target.value; CLV_VYEAR = ""; showCl(); }
  if (e.target.dataset.clvvyear) { CLV_VYEAR = e.target.value; showCl(); }
});
const CLV_PANES = { deal: clvDealHtml, vars: clvVarsHtml, wpiece: clvWpHtml };
// Ask: realized profit + groups (their own numbers)
const clvContext = () => { const R = clvRealized(); return { soldPieces: R.n || undefined, realizedProfit: R.n ? clvSign(R.profit) : undefined, netFromSales: R.n ? clMoney(R.net) : undefined }; };
